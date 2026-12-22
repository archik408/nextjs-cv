---
title: Raster is back in fashion. Part 3: Scaling, vector and SVG
description: A historical engineering essay about raster images. Part three covers why a raster picture can't simply be stretched, how pixel density differs from resolution, and how vector graphics, SVG and Flash answered that challenge.
date: 2026-12-20
tags: [graphics, history, web]
shelf: thinking
---

> **This is part three of four:**
> [Raster is back in fashion. Part 1: How pictures got into the computer](/garden/raster-part-1_en)
> [Raster is back in fashion. Part 2: GIF, JPEG and PNG](/garden/raster-part-2_en)
> Raster is back in fashion. Part 3: Scaling, vector and SVG
> [TODO] Raster is back in fashion. Part 4: UI, new formats and generative AI

## The scaling problem of raster graphics

At this moment, it would seem, everything is great: the whole trio from part two (GIF, JPEG, PNG) is in place, archaic BMPs are still floating around somewhere — and life goes on. But raster graphics as such, regardless of the format, have a fundamental problem — scaling.

As I said in part one, at the heart of any raster format lies a two-dimensional matrix of numbers — pixels. However many of them there are in it, that's how many will be drawn on the screen. A 300×300 pixel illustration contains only 90,000 dots — no more, no less. Draw it in a 300×300 window and everything is fine. But what about a 1000×1000 screen?

Here we have to go back to the hardware a little. In the late 1980s, monitors with an SVGA video controller had a resolution of 800×600 pixels, and the next generation, **XGA** (Extended Graphics Array), had 1024×768. This is exactly the time when I myself was actively starting to communicate with computers: these are the resolutions I often encountered in the computer science classroom and at friends' homes. Conventionally, these sizes can be labeled **SD** (Standard Definition) — by analogy with the television scale.

From there the resolution only grew: 1280×1024, 1280×768, **HD** (High Definition, 1280×720), **Full HD** (1920×1080). Most popular monitors stopped at that, but in the case of TVs the order of the numbers goes further: QHD/2K, 4K UHD and so on. Right now my MacBook Pro with its Liquid Retina XDR (Extreme Dynamic Range) has a resolution of 3456×2234.

If you take an illustration created for Full HD and open it on a screen with a lower resolution, there will be no problem: there are even too many pixels — we simply recalculate them, discard the excess, and draw the picture. But what if it's the other way around? How do you draw a picture with a 1024×768 matrix on a Full HD monitor?

### Interpolation

The brute-force approach is to stretch the raster grid and lay it over a larger matrix. A multitude of empty cells will inevitably end up between the filled pixels:

```text
RasterData = [
  [R, R, R, G, G, B],
  [R, R, R, G, G, B],
  [B, B, W, W, W, W],
  [B, B, W, W, W, W],
]
```

Stretching it by a factor of two:

```text
UpscaleData = [
  [R, x, R, x, R, x, G, x, G, x, B, x],   // x — an empty cell
  [x, x, x, x, x, x, x, x, x, x, x, x],
  [R, x, R, x, R, x, G, x, G, x, B, x],
  [x, x, x, x, x, x, x, x, x, x, x, x],
  [B, x, B, x, W, x, W, x, W, x, W, x],
  [x, x, x, x, x, x, x, x, x, x, x, x],
  [B, x, B, x, W, x, W, x, W, x, W, x],
  [x, x, x, x, x, x, x, x, x, x, x, x],
]
```

The empty cells need to be filled somehow, and the most logical thing is to take the values of the filled neighbors. This process is called **interpolation**, and our first example is its simplest form, the **Nearest Neighbor** approach. It's exactly what gives rise to the ugly artifacts of a small raster image stretched to a large size. On smooth transitions of halftones, the familiar banding appears — something like a square staircase. And where the transition is contrasting, at the edge of text for example, neighboring identical pixels merge into big squares — this is **pixelation**.

![Two Preview windows side by side with a photo of a girl in a feathered hat: on the left the shot is greatly enlarged and has broken up into large square pixels, on the right is the original](/garden/raster/lenna-pixelisation.webp)

_Pixelation: on the left a small image stretched to a large size, on the right — the original._

At the same time, the problem of changing the matrix size reared its head in the opposite direction as well. From the early 2000s, mobile devices with a small matrix were developing — the most popular variants were 128×128 and 128×160 pixels. And in 2005, with the arrival of Opera Mini, the full-fledged web came to them.

![Two Opera Mini screens on a phone: on the left the home page with a list of sites — The New York Times, YouTube and Facebook, on the right the Speed Dial panel with tiles for Google, Gmail, Facebook and Amazon](/garden/raster/opera-mini.webp)

_Opera Mini on a phone with a small screen: the home page and Speed Dial._

It would seem, what's the problem: drawing a large image on a small screen isn't difficult, there are no gaps in the data here. But one mustn't forget the weak mobile network and the modest resources of the devices of that time. It turns out that mobile devices need small pictures, large monitors need large ones, and medium ones need medium ones.

Despite the terrible mobile internet of that time — 2G, E (EDGE) and 3G — as well as the small screen of my Nokia of the 66xx series, and later of the Sony Ericsson Walkman W800i, I, like everyone around me, was an active user of mobile sites. Even then, before smartphones, it was clear that this technological segment would cannibalize the audience of the familiar desktop and big computers with an Ethernet connection.

### Pixel density: PPI and DPI

But besides the incomparable matrix sizes, there's also pixel density. The matrix size speaks only of the number of pixels, not of the physical area on which the image is drawn. You can't convert 10 pixels into millimeters without knowing the density of the screen.

Honestly, it annoys me incredibly that Americans measure everything in their own units — inches and miles: for people who grew up on centimeters and millimeters, it's always cognitively difficult. But it's precisely **PPI** (Pixels Per Inch) that is the characteristic that determines the density of the raster.

Typical old monitors had a density of about 60–70 PPI, the better models — about 72. In printing, on the other hand, dots per inch are counted — **DPI** (Dots Per Inch). It's important to pin this down: DPI is not equal to PPI. In the first case we're talking about dots when printing, in the second — about pixels on a monitor. When printing, one pixel can be drawn by several dots at once, so the print density can be higher than the screen density. DPI is a characteristic of printing equipment, not of a monitor.

At some point Microsoft introduced into Windows, for typography, GUI and images, a standard of 96 DPI — a nominal density. That's why many people still confuse DPI and PPI and talk about dots while meaning pixels. The density of 96 long remained the standard and behaved equally well both on a monitor with different resolutions and when printing on paper.

And what's amusing, the web, represented by the W3C, adopted exactly the same density for the **CSS pixel** (the unit in which a web browser displays graphics): one inch (2.54 centimeters) holds 96 CSS pixels, i.e. almost 4 pixels per millimeter.

For a long time, unlike resolution, density wasn't a problem for the raster. But in 2010 Apple changed everything: the iPhone 4 with its **Retina** screen and a density of 326 PPI gave birth to a new industry standard. High-density screens had existed before, but they weren't popular. And now, for a picture to be displayed beautifully, a large pixel matrix was needed not only on screens with a large resolution, but also on screens with a high density. Such high-density displays got the name **HiDPI** (High Dots Per Inch); for Apple, these displays were manufactured by Samsung, LG Display and Sharp, which had their own product lines. The companies started to mimic one another, and the popularity of HiDPI grew; with smartphones, even at a low resolution, HiDPI screens demanded higher-quality images.

### Bilinear interpolation

People tried to solve these scaling problems in different ways. One of the ways is **bilinear interpolation**. If any of the colleagues I pestered with the question of what bicubic interpolation is are reading this text — here it is, the moment when I finally tell it myself. Many years ago it was my favorite question for putting a smart person at work in an awkward position and making it look as if I was smarter than them in something. I myself learned this term from a Photoshop tutorial video that talked about the blur filter.

As a matter of fact, bilinear interpolation is precisely the blur effect! It's the same interpolation I wrote about above: we're likewise trying to stretch the small raster grid over a large one, but we fill the gaps more sensibly — with a smooth halftone transition rather than with the neighbors' colors — and, as it were, smooth out the banding and pixelation. The little squares are still there, but they're less noticeable, and you have to really peer into the picture to make them out, while the picture itself seems a bit blurred. But more often than not this is better than harsh transitions. And that very **bicubic interpolation** develops the idea of bilinear: it also fills the gaps with smooth transitions, but preserves contrast better, so the blur is not as noticeable.

![A page with a photo of motorcycle racers at the start: a fragment with a gloved hand on the handlebar is outlined with a red frame, on the right the same fragment is enlarged many times over — smooth, but blurry](/garden/raster/bicubic-interpolation.webp)

_On the right — the fragment of the shot from the red frame, enlarged with bilinear interpolation: the little squares are almost invisible, but the picture has blurred._

In fact, on the web, you can even control this behavior using CSS:

```css
// the browser decides which interpolation method to use (typically bilinear or bicubic)
image-rendering: auto;

// forces the use of the nearest-neighbor interpolation method (can be useful for pixel art and QR codes)
image-rendering: crisp-edges;

// combines interpolation methods: applies blurring at smaller scales and switches to nearest-neighbor interpolation at larger scales
image-rendering: pixelated;
```

### A picture of the right size for every screen

As for the web, another option is to load a picture of the right size depending on the resolution and pixel density of the screen. That's exactly what the `<picture>` container and media queries were invented for in HTML. In the example below, we load an image of a certain size depending on the viewport width:

```html
<picture>
  <source srcset="large.jpg" media="(min-width: 1200px)" />
  <source srcset="medium.jpg" media="(min-width: 800px)" />
  <img src="small.jpg" alt="Image description" width="400" height="400" />
</picture>
```

As for density, the web standards introduced the concept of **DPR** (Device Pixel Ratio) — the ratio of the physical pixels of the screen to the logical CSS pixels that the layout operates with. Simply put, how many real screen dots there are per one "conventional" pixel in CSS. The CSS pixel is equal neither to a raster pixel nor to a monitor pixel.

Since the CSS pixel is tied to 96 dots per inch, the screen density can be roughly converted into DPR:

```text
DPR ≈ screen PPI / 96 // the CSS pixel has 96 DPI
```

This is precisely an approximation: the real DPR is chosen by the operating system, and on high-density screens it usually turns out to be lower than this estimate. On smartphones, which we hold closer to our eyes, the difference is especially noticeable: on the iPhone 4, with its 326 PPI, it equals two, not three and a half.

This mechanism makes it possible to specify which picture to load depending on the pixel density through the srcset attribute of the `<img>` tag:

```html
<img
  src="small.png"
  alt="Image description"
  width="300"
  height="200"
  srcset="small.png 1x, medium.png 2x, large.png 3x"
/>
```

The counterpart of srcset in pure CSS is the image-set() function. Old monitors would load the 1x picture, Retina — already 2x, and so on. Today this technique is less significant: there are very few screens left that 1x would be enough for, even among mobile ones. You can find out the ratio from JavaScript through the window.devicePixelRatio property:

```js
console.log(window.devicePixelRatio);
// 2
```

But all of this looks like half-solutions. In one case the scaled image seems blurry, in the other — we store the same picture in several sizes and eat up a ton of space, and all these descriptions of the forks seem like a roundabout way. Naturally, in some cases there's no escaping such duplication: it won't work to have an optimal photo both for the wide TV format with high-speed internet and for a mobile network and the screen of an average smartphone.

In general, all these media mechanisms fit perfectly into the paradigm of **RWD** (Responsive Web Design), **Mobile-First** and adaptive layout, where applications started to be made with their possible use on different screens and devices in mind. Along with the restructuring of the interface, different pictures were requested as well. Mobile screens are not only a small resolution, but also a different **Ratio** (the aspect ratio of the screen). Simply shrinking a picture for a phone is not always the solution.

That's how the **Art Direction** approach began to develop, which implied loading not only an image of a smaller size, but also one with a different aspect ratio or even a different perspective.

![Four devices on a green background — a monitor, a laptop, a tablet and a smartphone; all the screens show the same illustration of a rower in a boat on a lake at sunset, but it is cropped differently: on the wide screens the sky and the far shore are visible, on the smartphone — a narrow vertical frame](/garden/raster/art-direction.webp)

_I couldn't help but include this popular picture, which clearly explains Art Direction: the same photograph is cropped in different ways and gets different aspect ratios._

In HTML this is done by the same `<picture>` — only now what's loaded by the media query is not a reduced copy but a separate crop (putting it all together with DPR):

```html
<picture>
  <source
    media="(min-width: 2400px)"
    srcset="images/rowing-2400.jpg 1x, images/rowing-4800.jpg 2x"
    type="image/jpeg"
  />
  <source
    media="(min-width: 1280px)"
    srcset="images/rowing-1400.jpg 1x, images/rowing-2800.jpg 2x"
    type="image/jpeg"
  />
  <source
    media="(min-width: 640px) and (max-width: 1279px)"
    srcset="images/rowing-1200.jpg 1x, images/rowing-2400.jpg 2x"
    type="image/jpeg"
  />
  <img
    src="images/rowing-1200.jpg"
    srcset="images/rowing-2400.jpg 2x"
    alt="A person rowing a boat on a lake"
    width="1200"
    height="800"
  />
</picture>
```

There's one more option — neural networks: when enlarging a small image, AI (artificial intelligence) draws in the missing pixels itself. At one point I used such tools, Topaz Gigapixel in particular, to enlarge my illustrations. Originally I drew them on a Samsung Galaxy S21 smartphone with an S Pen at a mobile resolution, and when printing in a large format the originals would blur, of course. Naturally, it's expensive, slow and resource-intensive — not for mass use, but at that moment it solved the problem.

At the same time, in **vector** graphics there's no scaling problem as such.

## Vector graphics and SVG

### The idea of the vector

Vector graphics have always developed in parallel with raster graphics, and possibly appeared even earlier. If we talk about the most famous editors, the vector Adobe Illustrator and CorelDraw appeared in 1987 and 1989, while the raster Photoshop 1.0 — only in 1990. Remember the plotter printing of the 1960s from part one? That's it too — vector.

The idea of the vector is simple. Instead of describing the physical properties of an illustration — colored dots — and storing all these arrays of data, we describe the mathematical ones. Vector graphics are pure mathematics, programming and geometry. We put the pen down at the point (x1, y1) and lead it to the point (x2, y2): we don't store all the points in between; all we have is the start, the end of the route, the thickness of the line and its color. That's all there is to it. Vector graphics are pictures described by formulas: Bézier curves, splines, coordinates on a plane, angles and rotations.

A vector file doesn't store image data — it stores a declarative description, instructions for the computer on how to draw this illustration on the screen. There are no arrays of numbers with color channels here: these are text files with standardized code, which means they weigh little and don't require compression. When scaling there are no losses whatsoever and no interpolation is needed: we simply draw the same line between (x1, y1) and (x2, y2) on a larger coordinate field — it's enough to specify the scale and size.

Here's an example of the same line, drawn on a 100×100 field and stretched to 1000×1000, in two vector graphics languages:

```html
<!-- SVG -->
<svg viewBox="0 0 100 100" width="1000" height="1000">
  <line x1="10" y1="10" x2="90" y2="90" stroke="black" stroke-width="2" />
</svg>

<!-- VML -->
<v:line
  style="width:1000px;height:1000px"
  from="10,10"
  to="90,90"
  coordsize="100,100"
  coordorigin="0,0"
  strokecolor="black"
  strokeweight="2pt"
>
</v:line>
```

The calculations happen in relative units, and then comes the context within which the display takes place. If we're talking about the browser, the relative units will turn into CSS pixels.

Scalability and a small weight made vector images a very tempting alternative to the raster in many fields. The vector keeps perfect quality at any size, and thanks to its declarative nature it integrates beautifully into any programming language — it can be computed and generated by code.

### SVG

For a long time vector editors were used for logos, fonts, strict geometric graphics and data visualization, but the result was invariably exported to the raster — in the same web there was no other way. No one was going to install professional editors or plugins en masse just to view such graphics in the browser.

In the second half of the 1990s the W3C realized the need for a vector format for the web, and several candidates were submitted for consideration at once — from Adobe, Microsoft, Sun and other corporations. But the consortium rejected all the proposals and created a new format on the foundation of an already existing one. That's how the **SVG** (Scalable Vector Graphics) 1.0 standard appeared in 2001. It inherited a lot from the declarative predecessor languages — **VML** (Vector Markup Language) and **PGML** (Precision Graphics Markup Language) — which were precisely the ones aiming for its place.

![Two variants of the SVG logo — a dark blue letter S on a blue-violet gradient: on the left the raster one, with jagged pixel edges, — "Raster, GIF, JPEG, PNG"; on the right the vector one, with smooth edges, — "Vector, SVG"](/garden/raster/svg-logo-raster-vs-vector.webp)

_The same logo in the raster and in the vector: on the left a pixel staircase along the edges, on the right — smooth lines._

Alas, at the time the new format didn't become popular: it wasn't supported by the mainstream browsers. The market was then dominated by Internet Explorer, and Microsoft was interested in promoting its own VML, which was already in use, rather than implementing someone else's standard. This slowed down the competitors too. SVG was adopted in fits and starts, and such fragmentation greatly hindered it from becoming a single mass tool.

### Flash

But vector graphics lived not only in formats based on markup languages. Back in 1996 the FutureSplash Animator editor appeared, later renamed Macromedia Flash. It made it possible to create vector animation by means of **morphing**. The analogy with the line is the same: the animation stores the state of the first and the last frame, while all the intermediate transformations are calculated by the computer itself. This is the key difference from GIF, which stores all the frames and switches them like slides with a certain delay.

Flash became very popular for creating cartoons, and its built-in language ActionScript made it possible to make games with it too. Flash Player almost immediately came out as a plugin for browsers, so animations, graphics and games could be run right on the page. By the end of the decade almost all browsers supported such integration. All the logic fit into **SWF** (Shockwave Flash, later Small Web Format) — a file format for flash animation, vector graphics, video and audio on the network, which could be played back by the Flash player.

SWF files were binary containers into which ActionScript code was compiled and assembled:

```javascript
// Frame 1
var bg:MovieClip = createEmptyMovieClip("bg", 1);
bg.beginFill(0x0000FF);
bg.moveTo(0, 0);
bg.lineTo(550, 0);
bg.lineTo(550, 550);
bg.lineTo(0, 550);
bg.lineTo(0, 0);
bg.endFill();

var circle:MovieClip = createEmptyMovieClip("circle", 2);
circle.lineStyle(2, 0x000000);
circle.beginFill(0xFF0000);
circle.moveTo(375, 275);
circle.curveTo(375, 330, 275, 330);
circle.curveTo(175, 330, 175, 275);
circle.curveTo(175, 220, 275, 220);
circle.curveTo(375, 220, 375, 275);
circle.endFill();
```

A little later, thanks to Apache Flex, it became possible to describe a vector drawing declaratively, through the **MXML** language (Macromedia FleX Markup Language), but the logic was still kept in ActionScript code:

```xml
<?xml version="1.0" encoding="utf-8"?>
<s:Application xmlns:fx="http://ns.adobe.com/mxml/2009"
               xmlns:s="library://ns.adobe.com/flex/spark"
               width="550" height="550">
    <s:Group>
        <s:Rect width="550" height="550">
            <s:fill><s:SolidColor color="0x0000FF"/></s:fill>
        </s:Rect>
        <s:Ellipse x="175" y="175" width="200" height="200">
            <s:fill><s:SolidColor color="0xFF0000"/></s:fill>
            <s:stroke><s:SolidColorStroke color="0x000000" weight="2"/></s:stroke>
        </s:Ellipse>
    </s:Group>
</s:Application>
```

![Macromedia Flash 5: when browser intros looked like the future of the web](/garden/real-programmers-dont-use-ai/flash.webp)

For a long time Flash held a monopoly on such vector interactivity. At the same time, raster graphics could be mixed into it too — that's how game sprites of a photographic style appeared.

Even I managed to make something in Flash in computer science lessons in 2005–2006 — right around the time Adobe bought it. The enormous number of "junk" flash games of that time reminds me of today's mobile app stores, stuffed with the same kind of quick makeshift creations. True, those weren't awash with constantly popping-up advertising and were spread mainly by copying from a friend's floppy disk or over a local network. But there were cult projects too. My brightest association with Flash is the cartoons "Masyanya" and "Smeshariki", made with this technology.

![A frame from the cartoon "Masyanya": the characters at a computer — Masyanya in a red top sits on a chair, hiding a pencil behind their back and smiling slyly, while Hryundel in overalls, with round eyes, stares at the monitor](/garden/raster/masanya.webp)

_A frame from "Masyanya" — a cartoon drawn in Flash._

Those who lived through that time surely remember widgets like these: placeholders saying that you need to install or activate the Flash player to view the interactive content, that the current version of the player has vulnerabilities and is blocked, or that the plugin has crashed.

![Four Flash Player placeholders on a dark gray striped background: top left a sad gray LEGO brick and the inscription "The Adobe Flash plugin has crashed", on the right twice a red prohibition sign with the inscription "This plugin is vulnerable and should be updated", bottom left a gray puzzle piece with the inscription "Click to run Adobe Flash Player"](/garden/raster/flash-player.webp)

_Typical Flash Player placeholders: the plugin has crashed, is blocked because of vulnerabilities, or is waiting for the user to allow it to run._

On some sites such gray placeholders could take up to 50% of the space: interactive advertising banners, video players, games, 360 photos — sometimes even interface elements were made in Flash.

Many programmers worked with ActionScript, but professionally I touched it only once — and even then as a fallback solution for modern web APIs. My team and I were working on an application for tablets installed at the reception desk of a hospital. It had a webcam feature with detection of a human face in the frame via Tracking.js. Since not all browsers supported the new MediaDevices API, we used an SWF script and the Flash player as an alternative.

It can definitely be said that this technology is now dead forever, and native web standards have completely replaced it.

At various times, attempts were made to push Flash aside: Microsoft with its Silverlight on the .NET platform, Sun with JavaFX (after the acquisition of Sun, development was continued by Oracle), and before that — the technology of Java applets. But for a long time no one could so much as partially outdo its popularity. The trouble was elsewhere: Flash Player had a multitude of problems, above all with security — vulnerabilities were found regularly. And the technology itself never became part of the browsers and always lived in the form of a separate player that had to be installed. Nevertheless, the monstrous amount of interactive content created with it kept Flash afloat right up to 2020, although the decline had begun much earlier.

In 2014 HTML5 finally received the status of a W3C Recommendation, and as part of it **Canvas API** was standardized — a powerful modern tool for built-in work with graphics right in the browser, without additional plugins and integrations. The **HTMLMediaElement** interface with the `<video>` and `<audio>` tags was called upon to replace the zoo of flash players for multimedia. Almost everything Flash was used for could now be replaced by the trio of HTML, CSS and JavaScript. And in 2016 SVG 2 came out as a W3C Candidate Recommendation, supplementing the previous standards, including SVG Tiny for mobile devices.

Back then I really sensed that incredible opportunities were opening up for web technologies: around the same time the notion of "frontend" was born, complex "fat" clients in the form of **SPA** applications (Single Page Application) began to appear, along with the first frontend frameworks. For myself I definitely decided to dive headfirst into exactly what happens in the web on the browser side, and forever forgot how to write server-side code in Java.

SVG got good support in all browsers, and many of its features, such as animations via **SMIL** (Synchronized Multimedia Integration Language — a declarative animation mechanism built into SVG: the `<animate>` tag and others) and filters, later migrated to pure CSS in the form of their own syntactic constructs.

The ability to embed SVG code as valid HTML code inside a web document and to freely work with the elements right in JavaScript made this entire native bundle of web standards the most powerful and dominant tool of web developers.

Later, already on the basis of this foundation, modern animation tools appeared, such as Framer Motion, GSAP (GreenSock Animation Platform) and Lottie.

**Part 4 explores how vector graphics came to dominate UI, the emergence of new raster formats, and the role that AI plays coming soon...**
