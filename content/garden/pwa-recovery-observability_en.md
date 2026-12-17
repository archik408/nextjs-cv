---
title: Recovery and observability for a PWA that fails before it starts
description: When code splitting meets a fresh deploy — a static fallback that runs without the bundle, careful reloads for missing chunks, and the Service Worker telemetry that makes recovery something other than guesswork.
date: 2026-07-05
tags: [pwa, service-worker, offline, vite, observability, recovery, webview, mobile]
---

The nastiest failure in a lazy-loaded PWA is not a crash inside React. It is the blank screen that appears before the app has even loaded. After a release the entry script never arrived, a dynamic `import()` returned 404 for a hash that no longer exists, the Service Worker handed back a stale `index.html`, or the CDN served a cached copy — and the user is looking at nothing. Sentry is silent, because execution never reached your `ErrorBoundary`.

With code splitting and content-hashed chunks, this is not an exotic edge case. It is the expected state of the world right after a release, and it lasts longer than you think in a WebView, where a tab can stay alive for days. Without a static fallback the user gets either the system WebView error `net::ERR_FAILED` or a white screen of death — the native wrapper with its tab bar is already there, but the content never arrives:

![White screen and system WebView error with no static fallback](/garden/pwa-recovery-observability/white-screen-without-fallback.webp)

Three layers go around every app like this:

- a fallback that works with no bundle at all;
- runtime recovery that catches version skew once the app is running;
- telemetry for the Service Worker, without which recovery turns into magic.

## First, a page that knows how to fail well

Until the JS bundle loads, nothing in your React stack can help you. So the lifeline lives directly in `index.html`: inline styles, plain text, and a tiny script with no dependencies.

Two hooks are usually enough. The first is `onerror` on the entry `<script type="module">` — it covers being offline, flaky networks, VPNs, CDN trouble, and plain broken URLs.

The second is a short timer against an empty `#root`. Three seconds works well in the apps I run. If React has not mounted by then, treat the boot as failed. I deliberately avoid a global `window.onerror` across every script: a WebView generates far too much noise from code that isn't yours.

The behavior is deliberately dumb. Try a plain `reload` a few times. Once the budget is spent, show a static screen with honest copy and a single action — close or retry. Keep the attempt counter in `sessionStorage` under a neutral key like `boot-retry-count`, and use **that same key** in the in-app recovery path below. Otherwise the HTML and the bundle each run their own reload loop, and the user gets a refresh carousel instead of one coherent recovery cycle.

One shortcut looks obvious here and quietly breaks that cycle: clearing the counter as soon as React mounts. A mount is not proof that the reload helped. After the soft reload from the in-app path the app boots perfectly from the same stale shell, the counter is already back to zero, and the next missing chunk looks like a first attempt again, so the escalation below never starts. A counter that is never cleared is no better: the first release would spend the budget, and every later release in that session would go straight to the error screen. Let the counter expire by time instead. Every attempt stores a timestamp next to it, and attempts older than the window are ignored. The window has to outlast one slow boot in a WebView and still be short enough for the next release to start with a full budget; 30 seconds is a sane starting point. The observer below therefore only hides the fallback. It is the button on the final screen that clears the counter: a click is a deliberate new attempt, not part of an automatic cycle.

```html
<main id="boot-fallback" hidden aria-live="polite">
  <h1>Couldn't load the app</h1>
  <p>Check your connection and try again.</p>
  <button type="button" id="boot-fallback-close">Close</button>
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
      // attempts older than the window belong to an earlier failure — start over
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

  // A mount only hides the fallback; the counter is left alone, it expires on its own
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

Inside a mobile WebView, the close button usually maps to a deeplink back into the host shell. The exact scheme depends on the app and its architecture; what matters is that this action also lives in the HTML rather than in the bundle that just failed to load. Instead of emptiness, the user gets a clear screen with retry or close:

![Static fallback: general error and network error with Retry / Close actions](/garden/pwa-recovery-observability/static-fallback.webp)

And I am convinced the feedback has to be direct, not veiled. Network trouble, something failed to load? Say exactly that — not the generic `ErrorBoundary` hook of "Something went wrong."

## Then, recovery for when React is alive but the chunk is not

The classic post-deploy situation: the shell came up, the user clicked into a lazy route, and `chunks/Feature-abcd.js` is no longer on the CDN. Vite dispatches `vite:preloadError`, the `import()` promise rejects with something like `Failed to fetch dynamically imported module`, and sometimes preloaded CSS fails alongside it.

The cheapest recovery is a chunk nobody deleted. When the files of the previous release stay on the server for a while, an old tab simply loads them and never notices the release. If you build in place, that means `emptyOutDir: false` and pruning old files on your own schedule, because Vite empties the output folder by default only when it sits inside the project root. If a platform replaces the assets on every deploy, retention is its setting, not Vite's. Either way, think in days rather than minutes, and treat it as a complement to the reloads below: a WebView tab can outlive any window.

There is a helpful asymmetry in this: a deleted chunk only breaks a tab that has not loaded it yet. Once a module is in the page's module map, importing it again costs no request at all, and a chunk that already sits in the HTTP cache or in `CacheStorage` keeps being served from there. The runtime chunk cache from the [note on offline support and lazy loading](/garden/offline-vs-lazy-loading_en) leans on exactly that, which is why it softens the update race as well as offline.

Here you can work from inside the bundle. Same idea as the static fallback, but with more judgment:

1. First attempt is a soft `location.reload()`. That is often enough when it was just a cache race.
2. If that didn't help, check whether the origin or CDN is actually reachable — not via `navigator.onLine`, which lies, but with a real network probe. Only then cache-bust: force a fresh document with a query parameter like `?fresh=<timestamp>`.
3. If there is no network at all, do another soft reload and **absolutely no** wholesale wipe of `CacheStorage`. Clearing caches "just in case" is the surest way to destroy offline support for someone who is already on a bad signal.

One platform detail belongs before the first reload: what a second `import()` can and cannot do. The HTML spec used to keep a failed module fetch in the page's module map, so importing the same URL again rejected without a single request — [whatwg/html#6768](https://github.com/whatwg/html/issues/6768) sat open for five years over it. [PR 10327](https://github.com/whatwg/html/pull/10327) closed it in July 2026 by taking HTTP errors out of the module map, and the [Vite build guide](https://vite.dev/guide/build#load-error-handling) now says it plainly: browsers that support retriable module loading can retry the import, older ones need a reload. Per [MDN's compat data](https://github.com/mdn/browser-compat-data/blob/main/javascript/operators/import.json) that is Chrome 156 and Firefox 155; Safari is at preview only, so do not count on it inside an iOS WebView.

A retry is the right answer to a flaky connection or a 503: nothing in memory is lost and no reload is needed. It does nothing for a release, because the retried URL is still the chunk that was deleted. So the order is one in-place retry where the browser has it, then the reloads. With `React.lazy` the retry belongs in the loader — `() => import('./Feature').catch(() => import('./Feature'))` — because React caches the rejected promise. And the first failure must not reach `recover()`, or the reload wins before the retry has a chance: start recovery from the second one.

Worth knowing: Firefox once shipped a [`forceGet`](https://developer.mozilla.org/en-US/docs/Web/API/Location/reload#forceget) argument to `location.reload()` for exactly this, but nothing else supports it. A `location.replace()` with a changed query string is the portable answer.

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
    // attempts older than the window belong to an earlier failure — start over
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

Wiring it up is the boring part, but it has to cover both the Vite-specific event and rejected imports that never reach a `catch`. The `ErrorBoundary` also needs to know how recovery ended, so the outcome goes into a small store it can subscribe to:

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
  // false means the budget is spent: the boundary swaps the loader for a screen with a reload button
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

Two details I learned the hard way.

First: do **not** call `preventDefault` on [`vite:preloadError`](https://vite.dev/guide/build#load-error-handling). In Vite that produces secondary failures along the lines of "cannot read property `default` of undefined" — the module error looks swallowed, while every importer is still sitting there waiting for an export. Let the error propagate; recovery only needs to kick off a reload.

Second: the Service Worker has to understand your cache-bust parameter. If the navigation handler always serves `index.html` from precache, `?fresh=…` refreshes precisely nothing. Exclude the parameter both from `ignoreURLParametersMatching`, so precache doesn't collapse it back onto the plain URL, and from the SPA navigation fallback:

```js
precacheAndRoute(self.__WB_MANIFEST, {
  // strip every query param except fresh — fresh has to change the match key
  ignoreURLParametersMatching: [/^(?!fresh$).+/],
});

registerRoute(({ request, url }) => {
  if (request.mode !== 'navigate') return false;
  if (url.searchParams.has('fresh')) return false; // go to the network for a new shell
  return true;
}, createHandlerBoundToURL('/index.html'));
```

Give the origin probe its own NetworkOnly route in the Service Worker: a short path like `/__connectivity-check__`, never cached. Keep `navigator.onLine` only as a cheap guard meaning "definitely offline, don't get aggressive."

While recovery is running, show a loader in your `ErrorBoundary` rather than an error screen, and don't report it to Sentry as a crash — it's a reload. Otherwise the dashboard fills with phantom failures every time you deploy. `useSyncExternalStore(subscribeToRecovery, isRecoveryPending)` tells the boundary which of the two it is.

The loader needs an end. When `recover()` resolves to `false`, the budget is spent, and that is the moment to swap the loader for an honest screen with a single action: reload the page. A boundary reset is not that action. React [caches the rejected promise](https://react.dev/reference/react/lazy) and `will not call load more than once`, so rendering the same `lazy()` component again throws the same error. The button should also clear the counter, as described above; without that, a person pressing Reload gets the same screen back until the window expires.

With this setup in place, Sentry shows post-release lazy-chunk errors dropping — both the secondary crashes from calling `preventDefault` on `vite:preloadError`, and the `Failed to fetch dynamically imported module` ones themselves:

![Sentry: drop in vite:preloadError and secondary "Cannot read properties of undefined (reading 'default')" after a release](/garden/pwa-recovery-observability/sentry-vite-preload-errors.webp)

![Sentry: drop in Chunk load error / Failed to fetch dynamically imported module](/garden/pwa-recovery-observability/sentry-chunk-load-errors.webp)

**CDN configuration stays critically important here:** do not cache files like the service worker, HTML, and the manifest — give them `no-cache` and `must-revalidate`. No reload can pick up new chunk names from an HTML document that is itself served from a cache.

Two server-side rules belong to the same list.

A missing chunk has to be a real `404`. A single-page-app fallback that answers every unknown path with `index.html` and status 200 hands the browser a deleted chunk as `text/html`. The import still fails, with the same message, so the hints above keep working. But your server and CDN logs now show a 200 exactly where the problem is, and a runtime cache route like the one for chunks in the offline note will happily store that HTML in `CacheStorage` under the chunk's URL. Let the fallback cover navigations only.

Beware `add_header` in nginx. A `location` inherits the `add_header` directives of its `server` block only while it has none of its own, so the obvious block below silently drops your CSP and everything else set one level up. Repeat them inside, or switch to `add_header_inherit merge;` (nginx 1.29.3 and later):

```nginx
location /chunks/ {
    try_files $uri =404; # a deleted chunk is a 404, not index.html
}

location = /index.html {
    add_header Cache-Control "no-cache";
    add_header_inherit merge; # keep the CSP and friends from the server block
}
```

The import error itself will not tell you which of these you are looking at — it carries the URL, not the status or the content type. The 404-versus-HTML distinction has to come from server or CDN logs, which is one more reason not to blur it with a fallback.

And if the app is Next.js rather than Vite, the same skew arrives as `ChunkLoadError` — that is why the hint is in the list above — and it is better left to the framework: with [`deploymentId`](https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId) the client compares its id with the one the server returns and performs a hard navigation when they differ.

For the Vite-only side of all this — `React.lazy`, `emptyOutDir` and a tested nginx config — Mahdi Ben Rhouma's [write-up](https://www.iloveblogs.blog/post/failed-to-fetch-dynamically-imported-module) goes deeper than this note does.

## And separately, proof that the Service Worker is actually there

Recovery without observability treats symptoms you never see. The most useful sensor I add after SW registration runs a few seconds into the session — not immediately, or cold starts will produce false positives — and checks two things.

Is `navigator.serviceWorker.controller` present? If this isn't the user's first visit and there's still no controller, they are almost certainly living without the offline shell.

Is the shell document sitting in Cache Storage — say `/index.html`? Precache may have failed to install, the manifest may have filtered it out, or a quota eviction may have thrown the entry away.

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

In Sentry this shows up as a dedicated diagnostics transaction — `Offline shell is missing in cache` and `Service worker controller missing after startup`:

![Sentry: Service Worker diagnostics — missing offline shell and missing controller](/garden/pwa-recovery-observability/sentry-sw-diagnostics.webp)

Attach the same context to lazy-route warmup errors and to SW registration failures: is there a controller, is the device online, what pathname, which recovery attempt. With that, your logs can tell apart "the network died," "the Service Worker hasn't claimed the page yet," and "the CDN is already serving a different version."

One caveat on that five-second timeout: it's an empirical number that comes from your own users, and it scales directly with what you put in precache. If the manifest covers the entire app and every chunk, the Service Worker may take 10 or 15 seconds to take control of the page.

I wrap SW registration itself in a small retry with exponential pauses and log only the final failure. Intermediate attempts are ordinary mobile-network weather, not an incident. After careful lazy-loading of Workbox and registration retries, errors like `Cannot destructure property 'Workbox'` go to zero:

![Sentry: SW Registration / Workbox lazy loading errors flatlining after the fix](/garden/pwa-recovery-observability/sentry-workbox-lazy-loading.webp)

## Rehearse it without a real deploy

A mistake in the guard stays invisible until a real release, and the whole chain is cheap to rehearse locally:

1. Build and serve the app the way production does, with HTML as `no-cache`. Open a tab and make sure it has not loaded the lazy route yet. Disable the HTTP cache in DevTools: a chunk the browser has already cached with a long `max-age` is still served from the disk cache after it was deleted, and then there is no error to recover from.
2. Change the lazy component and rebuild into the same folder, so the old chunk is gone. Leave the tab open.
3. Trigger the route in the old tab. In the Network panel: a `404` for the old chunk, a new document request, then the route rendering from the new one.

Then run it again with the Service Worker in charge. While the navigation fallback keeps serving the old `index.html` from precache, a soft reload changes nothing, so this is the pass that exercises the cache-bust. To see the stop condition as well, delete the new chunk from the build by hand before you retry: `boot-retry-count` in Session Storage has to climb to three and hold, with the final screen in place of another reload.

## How it all fits together

First the entry fails or hangs, and the HTML answers before React ever runs. Then the app is alive but trips over a chunk that a release removed, and runtime recovery answers with a careful cache-bust of the shell. Running alongside both, once per session, you check whether the Service Worker has quietly gone missing and whether the offline shell is still in the cache.

And before any of that has to run, a retention window for the files of the previous release means most old tabs never notice the release at all.

None of these layers replace precaching the critical chunks described in the [note on offline support and lazy loading](/garden/offline-vs-lazy-loading_en). They cover something else: what happens once the ideal path has already broken.

---

### Related notes

- [When offline support collides with lazy loading](/garden/offline-vs-lazy-loading_en)
- [Workbox Background Sync that survives iOS Safari and Android WebView](/garden/workbox-background-sync_en)
- [Deep linking from the web](/garden/deeplink-web)
- [Measuring the visible part of the viewport](/garden/viewport_en)
- [View Transitions in React — a year in production](/garden/view-transitions_en)
