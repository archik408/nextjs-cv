---
title: Recovery и observability для PWA/WebView после сбоя загрузки
description: Что делать, когда code splitting и Service Worker встречаются с новым деплоем — static fallback до React, аккуратный reload при битых чанках и ранняя диагностика offline-shell
date: 2026-07-05
tags: [pwa, service-worker, offline, vite, observability, recovery, webview, mobile]
---

Самая неприятная ошибка в PWA с ленивой подгрузкой — не падение внутри React. Это белый экран ещё до того, как приложение успело загрузиться. Entry-скрипт не доехал после релиза, динамический `import()` получил 404 по старому hash, Service Worker отдал устаревший `index.html` или CDN закэшировала — и пользователь смотрит в пустоту. В Sentry тишина: до вашего `ErrorBoundary` дело просто не дошло.

С code splitting и hashed-чанками это не редкость, а ожидаемый сценарий после релиза. Особенно в WebView, где вкладка может жить сутками. Без static fallback пользователь видит либо системную ошибку WebView `net::ERR_FAILED`, либо «белый экран смерти» — нативная обертка с таббаром уже есть, а контент так и не приехал:

![Белый экран и системная ошибка WebView без static fallback](/garden/pwa-recovery-observability/white-screen-without-fallback.webp)

Ниже — три слоя, которые я собираю вокруг такого приложения:

- Fallback, который работает без бандла;
- Механизм, который ловит version skew уже внутри приложения;
- Телеметрия и диагностика SW, без которой recovery превращается в магию.

## Сначала — страница, которая умеет упасть красиво

Пока не загрузился JS-бандл, из вашего React-стека не поможет ничего. Поэтому минимальный «спасательный круг» живёт прямо в `index.html`: inline-стили, простой текст и крошечный скрипт без зависимостей.

Два обработчика обычно хватает. Первый — `onerror` на entry-скрипт `<script type="module">`: офлайн, сеть, VPN, CDN, битый URL.

Второй — короткий таймер (у меня эмпирически около трёх секунд) на пустой `#root`. Если за это время React так и не примонтировался, считаем старт проваленным. Глобальный `window.onerror` на все скрипты я сознательно не вешаю: в WebView слишком много чужого шума.

Поведение простое. Несколько раз пробуем обычный `reload`. Если лимит исчерпан — показываем статичный экран с понятным текстом и действием «закрыть / повторить». Счётчик попыток кладём в `sessionStorage` под нейтральным ключом вроде `boot-retry-count` и **тем же ключом** пользуемся в JS-recovery ниже. Иначе HTML и бандл будут крутить reload независимо друг от друга, и пользователь получит карусель обновлений вместо одного осмысленного цикла.

Здесь есть соблазнительный короткий путь, который тихо ломает этот цикл: обнулить счётчик, как только React примонтировался. Mount — не доказательство того, что reload помог. После мягкого reload из JS-recovery приложение спокойно поднимается из того же устаревшего shell, счётчик уже снова равен нулю, и следующий отсутствующий чанк выглядит как первая попытка — эскалация ниже так и не начинается. Счётчик, который вообще никогда не сбрасывается, не лучше: первый релиз потратит лимит, и каждый следующий релиз в этой сессии будет сразу показывать экран ошибки. Пусть счётчик истекает по времени. Каждая попытка рядом со счётчиком кладёт метку времени, а попытки старше окна игнорируются. Окно должно переживать один медленный старт в WebView и при этом быть достаточно коротким, чтобы следующий релиз начинал с полного лимита; 30 секунд — разумная отправная точка. Поэтому наблюдатель ниже только прячет fallback. Счётчик сбрасывает кнопка на финальном экране: клик — это осознанная новая попытка, а не часть автоматического цикла.

```html
<main id="boot-fallback" hidden aria-live="polite">
  <h1>Не удалось загрузить приложение</h1>
  <p>Проверьте соединение и попробуйте ещё раз.</p>
  <button type="button" id="boot-fallback-close">Закрыть</button>
</main>

<div id="root"></div>
<script type="module" src="/assets/index.js" onerror="window.__bootFail?.()"></script>
```

```js
(function () {
  const RETRY_KEY = 'boot-retry-count';
  const RETRY_AT_KEY = 'boot-retry-at';
  const MAX_TRIES = 3;
  const WAIT_MS = 3000;
  const WINDOW_MS = 30000;

  function tries() {
    try {
      const count = Number(sessionStorage.getItem(RETRY_KEY) || 0);
      const at = Number(sessionStorage.getItem(RETRY_AT_KEY) || 0);
      // попытки старше окна относятся к прошлому сбою — начинаем заново
      return Date.now() - at > WINDOW_MS ? 0 : count;
    } catch {
      return 0;
    }
  }

  function fail() {
    if (tries() < MAX_TRIES) {
      const next = tries() + 1;
      try {
        sessionStorage.setItem(RETRY_KEY, String(next));
        sessionStorage.setItem(RETRY_AT_KEY, String(Date.now()));
      } catch {}
      location.reload();
      return;
    }
    document.getElementById('boot-fallback')?.removeAttribute('hidden');
  }

  window.__bootFail = fail;

  setTimeout(() => {
    const root = document.getElementById('root');
    if (root && !root.firstChild) fail();
  }, WAIT_MS);

  // Mount только прячет fallback; счётчик не трогаем — он истечёт сам
  const root = document.getElementById('root');
  if (root && 'MutationObserver' in window) {
    const observer = new MutationObserver(() => {
      if (!root.firstChild) return;
      document.getElementById('boot-fallback')?.setAttribute('hidden', '');
      observer.disconnect();
    });
    observer.observe(root, { childList: true });
  }
})();
```

В мобильном WebView кнопку «Закрыть» обычно вешают на deeplink оболочки приложения. Конкретная схема зависит от приложения и его архитектуры; важно лишь, что это действие тоже живёт в HTML, а не в бандле, который как раз не загрузился. Вместо пустоты пользователь получает понятный экран с retry или закрытием:

![Static fallback: «Что-то пошло не так» и сетевая ошибка с кнопками «Повторить» / «Закрыть»](/garden/pwa-recovery-observability/static-fallback.webp)

При чем я убежден, что пользователю надо давать прямую, а не завуалированную обратную связь. Проблемы с сетью и что-то не загрузилось? Значит так и пишем, а не стандартный хук «Что-то пошло не так» из `ErrorBoundary`.

## Потом — recovery, когда React уже жив, а чанк — нет

Классическая ситуация после деплоя: основа поднялась, пользователь кликнул в ленивый маршрут, а нужного `chunks/Feature-abcd.js` на CDN уже нет. Vite шлёт `vite:preloadError`, промис `import()` падает с текстом вроде `Failed to fetch dynamically imported module`, иногда сыпется preload CSS.

Самое дешёвое recovery — чанк, который никто не удалял. Если файлы предыдущего релиза ещё какое-то время лежат на сервере, старая вкладка просто загружает их и вообще не замечает релиза. Когда вы собираете прямо на месте, это `emptyOutDir: false` и чистка старых файлов по своему расписанию, потому что Vite по умолчанию опустошает выходную папку, только если она лежит внутри корня проекта. Если платформа заменяет ассеты при каждом деплое, срок их хранения — её настройка, а не Vite. В любом случае думайте днями, а не минутами, и считайте это дополнением к reload ниже: вкладка WebView может пережить любое окно.

В этом есть полезная асимметрия: удалённый чанк ломает только ту вкладку, которая его ещё не загружала. Как только модуль оказался в module map страницы, его повторный import не стоит ни одного запроса, а чанк, который уже лежит в HTTP-кэше или в `CacheStorage`, продолжает отдаваться оттуда. Runtime-кэш чанков из [заметки про offline и lazy loading](/garden/offline-vs-lazy-loading) держится именно на этом — поэтому смягчает и гонку обновлений, а не только offline.

Тут уже можно работать из бандла. Идея та же, что у static fallback, только умнее:

1. Первая попытка — мягкий `location.reload()`. Часто хватает, если просто гонка кэша.
2. Если не получилось, то следующий шаг — проверить, достижим ли origin / CDN (не путать с `navigator.onLine`, нужно сделать реальную пробу по сети), и только тогда cache-bust: форсировать свежий документ через query-параметр вроде `?fresh=<timestamp>`.
3. Если сети нет — снова мягкий reload и **никакой** массовой чистки `CacheStorage`. Снести кэш «на всякий случай» — лучший способ сломать офлайн человеку, у которого как раз сейчас плохой сигнал.

Одна платформенная деталь должна идти до первого reload: что может, а что не может второй `import()`. Спецификация HTML раньше держала неудачный fetch модуля в module map страницы, поэтому повторный import того же URL отклонялся без единого запроса — [whatwg/html#6768](https://github.com/whatwg/html/issues/6768) провисел из-за этого пять лет. [PR 10327](https://github.com/whatwg/html/pull/10327) закрыл его в июле 2026, убрав HTTP-ошибки из module map, а в [доках Vite про сборку](https://vite.dev/guide/build#load-error-handling) теперь написано прямо: браузеры с поддержкой retriable module loading могут повторить import, старым нужен reload. По [данным совместимости MDN](https://github.com/mdn/browser-compat-data/blob/main/javascript/operators/import.json) это Chrome 156 и Firefox 155; в Safari — только preview, так что внутри iOS WebView на это рассчитывать не стоит.

Повтор — правильный ответ на нестабильную сеть или 503: ничего в памяти не теряется и reload не нужен. Для релиза он бесполезен, потому что URL тот же — по-прежнему удалённый чанк. Поэтому порядок такой: один повтор на месте там, где браузер это умеет, потом reload. С `React.lazy` повтор должен жить в loader'е — `() => import('./Feature').catch(() => import('./Feature'))` — потому что React кэширует отклонённый промис. И первый сбой не должен доходить до `recover()`, иначе reload победит раньше, чем повтор успеет сработать: recovery запускается со второго.

Интересный момент, что для cache-bust в Firefox `location.reload()` был введен флаг [`forceGet`](https://developer.mozilla.org/en-US/docs/Web/API/Location/reload#forceget), но больше он нигде не поддерживается, поэтому `location.replace()` с параметром это целевое решение.

```ts
const RETRY_KEY = 'boot-retry-count';
const RETRY_AT_KEY = 'boot-retry-at';
const FRESH_PARAM = 'fresh';
const MAX_TRIES = 3;
const WINDOW_MS = 30_000;

const CHUNK_HINTS = [
  'Failed to fetch dynamically imported module',
  'Importing a module script failed',
  'ChunkLoadError',
  'Unable to preload CSS for',
];

function looksLikeChunkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return CHUNK_HINTS.some((hint) => message.includes(hint));
}

function tries(): number {
  try {
    const count = Number(sessionStorage.getItem(RETRY_KEY) || 0);
    const at = Number(sessionStorage.getItem(RETRY_AT_KEY) || 0);
    // попытки старше окна относятся к прошлому сбою — начинаем заново
    return Date.now() - at > WINDOW_MS ? 0 : count;
  } catch {
    return 0;
  }
}

function bumpTries(next: number): void {
  try {
    sessionStorage.setItem(RETRY_KEY, String(next));
    sessionStorage.setItem(RETRY_AT_KEY, String(Date.now()));
  } catch {}
}

async function originLooksReachable(): Promise<boolean> {
  if (!navigator.onLine) return false;

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 3000);

  try {
    await fetch('/__connectivity-check__', {
      cache: 'no-store',
      signal: ctrl.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

function reloadWithFreshShell(): void {
  const url = new URL(location.href);
  url.searchParams.set(FRESH_PARAM, String(Date.now()));
  location.replace(url.toString());
}

async function recover(): Promise<boolean> {
  const next = tries() + 1;
  if (next > MAX_TRIES) return false;
  bumpTries(next);

  if (next === 1) {
    location.reload();
    return true;
  }

  if (await originLooksReachable()) reloadWithFreshShell();
  else location.reload();
  return true;
}
```

Подключить это — рутинная часть, но покрыть нужно и Vite-специфичное событие, и отклонённые import, которые не доходят до `catch`. `ErrorBoundary` тоже должен знать, чем закончилось recovery, поэтому результат кладётся в маленький store, на который можно подписаться:

```ts
let recoveryPending = false;
const recoveryListeners = new Set<() => void>();

export function subscribeToRecovery(listener: () => void): () => void {
  recoveryListeners.add(listener);
  return () => {
    recoveryListeners.delete(listener);
  };
}

export function isRecoveryPending(): boolean {
  return recoveryPending;
}

function setRecoveryPending(pending: boolean): void {
  recoveryPending = pending;
  recoveryListeners.forEach((listener) => listener());
}

function startRecovery(): void {
  setRecoveryPending(true);
  // false означает, что лимит исчерпан: граница меняет лоадер на экран с кнопкой перезагрузки
  void recover().then((reload) => {
    if (!reload) setRecoveryPending(false);
  });
}

window.addEventListener('vite:preloadError', (event) => {
  if (looksLikeChunkError(event.payload)) startRecovery();
});

window.addEventListener('unhandledrejection', (event) => {
  if (looksLikeChunkError(event.reason)) startRecovery();
});
```

Два нюанса, которые я выучил болезненно.

Первый: на [`vite:preloadError`](https://vite.dev/guide/build#load-error-handling) **не** вызывайте `preventDefault`. В Vite это приводит к вторичным падениям вида «cannot read property `default` of undefined» — модуль как будто «проглотили», а потребители всё равно ждут экспорт. Пусть ошибка живёт своей жизнью, а recovery просто инициирует перезагрузку.

Второй: Service Worker обязан понимать ваш cache-bust параметр. Если navigate-handler всегда отдаёт `index.html` из precache, `?fresh=…` ничего не свежит. Параметр нужно исключить и из `ignoreURLParametersMatching` (чтобы precache не склеивал его с обычным URL), и из SPA-fallback navigate:

```js
precacheAndRoute(self.__WB_MANIFEST, {
  // любые query, кроме fresh — как обычно; fresh должен менять ключ матчинга
  ignoreURLParametersMatching: [/^(?!fresh$).+/],
});

registerRoute(({ request, url }) => {
  if (request.mode !== 'navigate') return false;
  if (url.searchParams.has('fresh')) return false; // идём в сеть за новым shell
  return true;
}, createHandlerBoundToURL('/index.html'));
```

Пробу origin/CDN лучше оформить отдельным NetworkOnly-маршрутом в SW: короткий путь вроде `/__connectivity-check__`, без кэша. `navigator.onLine` оставляем лишь как предохранитель «точно offline — не надо агрессивничать».

В `ErrorBoundary` на время recovery показывайте лоадер, а не экран ошибки, и не пишите это в Sentry как crash: reload. Иначе дашборд забьётся ложными падениями в момент каждого деплоя. `useSyncExternalStore(subscribeToRecovery, isRecoveryPending)` подсказывает границе, что именно из этого показывать.

У лоадера должен быть конец. Когда `recover()` возвращает `false`, лимит исчерпан — это момент заменить лоадер честным экраном с одним действием: перезагрузить страницу. Reset границы — не это действие. React [кэширует отклонённый промис](https://react.dev/reference/react/lazy) и `will not call load more than once`, поэтому повторный рендер того же `lazy()`-компонента бросит ту же ошибку. Кнопка заодно должна сбрасывать счётчик, как описано выше; без этого человек, нажимающий «Перезагрузить», будет получать тот же экран, пока не истечёт окно.

После такой настройки в Sentry видно, как проседают пострелизные ошибки ленивых чанков — и вторичные падения от `preventDefault` на `vite:preloadError`, и сами `Failed to fetch dynamically imported module`:

![Sentry: снижение vite:preloadError и вторичных «Cannot read properties of undefined (reading 'default')» после релиза](/garden/pwa-recovery-observability/sentry-vite-preload-errors.webp)

![Sentry: снижение Chunk load error / Failed to fetch dynamically imported module](/garden/pwa-recovery-observability/sentry-chunk-load-errors.webp)

**При этом настройка самой CDN остается критично важной:** мы не кэшируем файлы вроде service-worker, html и manifest, выставляем им обязательно `no-cache`, `must-revalidate`. Никакой reload не увидит новые имена чанков в HTML, который сам отдан из кэша.

В этот же список входят два серверных правила.

Отсутствующий чанк должен давать настоящий `404`. SPA-fallback, отвечающий на любой неизвестный путь `index.html` со статусом 200, отдаёт браузеру удалённый чанк как `text/html`. Import всё так же падает, с тем же сообщением, так что подсказки выше продолжают работать. Но в логах сервера и CDN теперь стоит 200 ровно там, где проблема, а runtime-кэш маршрут для чанков вроде того, что в заметке про offline, спокойно положит этот HTML в `CacheStorage` под URL чанка. Пусть fallback покрывает только навигацию.

Осторожнее с `add_header` в nginx. `location` наследует директивы `add_header` блока `server`, только пока в нём нет своих, поэтому очевидный блок ниже молча выбрасывает ваш CSP и всё остальное, заданное уровнем выше. Повторите их внутри или включите `add_header_inherit merge;` (nginx 1.29.3 и новее):

```nginx
location /chunks/ {
    try_files $uri =404; # удалённый чанк — это 404, а не index.html
}

location = /index.html {
    add_header Cache-Control "no-cache";
    add_header_inherit merge; # сохранить CSP и остальное из блока server
}
```

Сама ошибка import не скажет, на что вы смотрите: в ней есть URL, но нет ни статуса, ни content type. Различие между 404 и HTML придётся брать из логов сервера или CDN — ещё одна причина не размывать его fallback'ом.

А если приложение на Next.js, а не на Vite, тот же version skew приходит как `ChunkLoadError` — отсюда и подсказка в списке выше — и его лучше оставить фреймворку: с [`deploymentId`](https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId) клиент сравнивает свой идентификатор с тем, что вернул сервер, и при несовпадении делает hard navigation.

Про чисто Vite-часть всего этого — `React.lazy`, `emptyOutDir` и проверенный конфиг nginx — глубже, чем эта заметка, разбирает [статья](https://www.iloveblogs.blog/post/failed-to-fetch-dynamically-imported-module) Mahdi Ben Rhouma.

## И отдельно — чтобы видеть, что SW вообще на месте

Recovery без наблюдаемости лечит симптомы, которые вы не замечаете. Самый полезный «датчик», который я добавляю после регистрации SW: через несколько секунд после старта (не сразу — иначе ложные срабатывания на cold start) проверить две вещи.

Есть ли `navigator.serviceWorker.controller`? Если страница уже не первый заход, а контроллера нет — пользователь, скорее всего, живёт без offline-оболочки.

Лежит ли в Cache Storage документ shell, например `/index.html`? Precache мог не установиться, манифест мог отфильтроваться, квота могла выкинуть запись.

```ts
window.setTimeout(async () => {
  const controlled = Boolean(navigator.serviceWorker?.controller);

  if (!controlled) {
    reportWarning('sw-missing-controller', { online: navigator.onLine });
  }

  if (!('caches' in window)) return;

  try {
    const shell = await caches.match('/index.html', { ignoreSearch: true });
    if (!shell) {
      reportWarning('sw-missing-offline-shell', { controlled });
    }
  } catch (error) {
    reportWarning('sw-cache-check-failed', { error });
  }
}, 5_000);
```

В Sentry это выглядит как отдельная транзакция диагностики — `Offline shell is missing in cache` и `Service worker controller missing after startup`:

![Sentry: диагностика Service Worker — missing offline shell и missing controller](/garden/pwa-recovery-observability/sentry-sw-diagnostics.webp)

К ошибкам warmup ленивых маршрутов и к фейлам регистрации SW полезно прикладывать тот же контекст: есть ли controller, online ли устройство, какой pathname, какая попытка recovery. Тогда в логах видно разницу между «сеть умерла», «SW ещё не перехватил страницу» и «на CDN уже другая версия».

Важно дополнить, что таймаут 5 секунд это эмпирическое время полученное от ваших пользователей и оно прямопропорционально тому, что мы кладем в precache. Если в manifest будет все приложение и все чанки, то SW возьмет под контроль страницу и через 10, и через 15 секунд.

Регистрацию SW я оборачиваю в небольшой retry с экспоненциальной паузой и логирую только финальный провал. Промежуточные попытки — нормальная жизнь мобильной сети, не инцидент. После аккуратной ленивой загрузки Workbox и retry регистрации ошибки вида `Cannot destructure property 'Workbox'` уходят в ноль:

![Sentry: обнуление ошибок SW Registration / Workbox lazy loading после настройки](/garden/pwa-recovery-observability/sentry-workbox-lazy-loading.webp)

## Репетиция без настоящего деплоя

Ошибка в защите остаётся невидимой до настоящего релиза, а всю цепочку дёшево отрепетировать локально:

1. Соберите приложение и раздавайте его так, как в продакшене, с HTML под `no-cache`. Откройте вкладку и убедитесь, что ленивый маршрут в ней ещё не загружался. Отключите HTTP-кэш в DevTools: чанк, который браузер уже закэшировал с длинным `max-age`, продолжит отдаваться из дискового кэша и после удаления — и ошибки, которую нужно лечить, просто не будет.
2. Измените ленивый компонент и пересоберите в ту же папку, чтобы старый чанк исчез. Вкладку не закрывайте.
3. Откройте маршрут в старой вкладке. В Network должно быть: `404` на старый чанк, запрос нового документа, затем маршрут рендерится из нового чанка.

Потом повторите то же самое с активным Service Worker. Пока navigate-handler отдаёт старый `index.html` из precache, мягкий reload ничего не меняет — именно этот проход проверяет cache-bust. А чтобы увидеть и остановку, перед повтором удалите новый чанк из сборки руками: `boot-retry-count` в Session Storage должен дойти до трёх и замереть, а вместо очередного reload появиться финальный экран.

## Как это складывается в одну историю

Сначала падает или зависает вход — отвечает HTML, ещё до React. Потом приложение живёт, но спотыкается об отсутствующий чанк после релиза — отвечает runtime recovery и бережный cache-bust shell. Параллельно раз в сессию вы смотрите, не «отвалился» ли Service Worker и не исчез ли offline-shell из кэша.

При этом ещё до того, как хоть один из них запустится, окно хранения файлов предыдущего релиза означает, что большинство старых вкладок релиза вообще не заметят.

Ни один из слоёв не заменяет кэширование критических чанков из [заметки про offline и lazy loading](/garden/offline-vs-lazy-loading). Они про другое: что происходит, когда идеальный сценарий уже сломался.

---

### Связанные заметки

- [[Конфликт оффлайн функциональности и ленивой подгрузки](/garden/offline-vs-lazy-loading)]
- [[Настройка Workbox Background Sync для совместимости с iOS и Android WebView](/garden/workbox-background-sync)]
- [[Переход по DeepLink из Web](/garden/deeplink-web)]
- [[Вычисление видимой части viewport](/garden/viewport)]
- [[View Transitions в React — рабочий инструмент, который уже год в продакшене](/garden/view-transitions)]
