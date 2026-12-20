---
title: Raster is back in fashion. Part 2: GIF, JPEG and PNG
description: A historical engineering essay about raster images. Part two covers how GIF, JPEG and PNG divided the web between them, how lossy compression differs from lossless, and what the patent wars have to do with it.
date: 2026-12-14
tags: [graphics, images, history, web]
shelf: thinking
---

> **This is part two of four:**
> [Raster is back in fashion. Part 1: How pictures got into the computer](/garden/raster-part-1_en)
> Raster is back in fashion. Part 2: GIF, JPEG and PNG
> [Raster is back in fashion. Part 3: Scaling, vector and SVG](/garden/raster-part-3_en)
> [TODO] Raster is back in fashion. Part 4: UI, new formats and generative AI

## GIF and the early web

In 1987 the company CompuServe created the **GIF** format (Graphics Interchange Format). At the time CompuServe provided access to its own network through slow telephone modems. The web as we know it didn't exist yet: there were two years to go before Tim Berners-Lee would invent it at CERN, and far more before it spread to the masses. But the task of transmitting pictures over a network was already there.

![CompuServe Information Manager: the program window with the Services menu open and tiles for the sections — Internet, News, Finance, Shopping](/garden/raster/WinCIM.webp)

_CompuServe Information Manager — the CompuServe network client for Windows._

First, a universal format was needed, one that could be rendered on any computer — IBM PC, Apple or Atari. Second, the existing zoo of formats was too heavy for transmission over a network, so the picture had to be compressed properly. That's how GIF appeared, with lossless LZW compression.

The GIF standard was simple and open, so software for different computers and operating systems didn't take long to show up.

The first version couldn't yet store animation frames or a transparency bit. In 1989 the **GIF89a** standard came out — the very one everyone knows from the contrasting and sometimes absurd moving pictures of the 1990s and 2000s internet.

Animation worked on the slideshow principle: one picture replaced another. At the same time, frames could be layered on top of each other — with transparency. In terms of storage it was still the same raster and the same pixels, only with control information added to them: delay, frame offset, layering method and so on.

```text
// Frame 1
Frame1 = {
  GraphicControl: { DelayTime: 50 },   // show for 0.5 seconds
  ImageDescriptor: {
    ImageLeft: 10,
    ImageTop: 10,
    ImageWidth: 50,
    ImageHeight: 50,
  },
  RasterData: [            // after LZW decompression
    [R, R, R, ...],
    ...
  ],
}

// Frame 2
Frame2 = {
  GraphicControl: { DelayTime: 50 },
  ImageDescriptor: {
    ImageLeft: 10,
    ImageTop: 10,
    ImageWidth: 50,
    ImageHeight: 50,
  },
  RasterData: [
    [G, G, G, ...],
    ...
  ],
}
```

A special bit in the pixel was responsible for frame transparency; its value was binary, 0 or 1 — enable transparency or not. The format at the time didn't support semi-transparency.

GIF turned out to be ideal for the web: it was compressed and optimized for transmission over a network, and it supported animation too. The first web developers didn't have many ways to make a site lively and memorable, and the moving pictures stuck in the memory. And transparency made it possible to put nicely styled text or a logo right on the page background.

### The img tag that wasn't in the standard

Interestingly, HTML originally didn't support images. In 1993 a discussion flared up on the developers' mailing list about how to add pictures to the markup language. Marc Andreessen from the Mosaic team proposed an extremely simple `<img>` tag, and in response ideas for more universal multimedia containers like `<include>` and `<embed>` poured in. But Mosaic needed to ship graphics display as soon as possible, and there was no time to wait for a standard.

That's how the `<img>` tag appeared in Mosaic as a non-standardized HTML extension. In the original proposal it had a single attribute — src. The alt attribute, so important for web accessibility, caught up with it a few months later: in the 1993 draft specification known as HTML 1.2, it's described as a replacement for the picture in text browsers. And it became an official standard together with HTML 2.0.

![NCSA Mosaic for Windows: a browser window with the NCSA home page and the MOSAIC logo](/garden/raster/ncsa-mosaic.webp)

_NCSA Mosaic — the browser that first made the web truly mainstream._

Mosaic supported GIF and **XBM** (X Bitmap) — a format popular in Unix-like systems for icons and cursors. But the other popular formats didn't take long either.

![An X Window System desktop: xman and xset man page windows, a clock and a terminal emulator over a pattern with the X logo](/garden/raster/x-window-system.webp)

_X Window System — the windowing system of Unix, for which XBM was the native format for icons and cursors._

In 1995 the img tag made it into the HTML 2.0 specification. The same year saw Netscape Navigator 2.0, written by the same team as Mosaic — it learned to loop GIF animation. Since then animated GIFs have been everywhere: from "under construction" signs to dancing babies and spinning skulls. That was the main entertainment content of the early web.

![A flashing yellow and black UNDER CONSTRUCTION sign](/garden/raster/flashing-construction-sign.gif)

![A dancing baby](/garden/raster/21-baby-custom1.gif)

![A spinning skull](/garden/raster/smallerskull.gif)

_The classics of the genre: "under construction", a dancing baby and a spinning skull._

To many designers today the GIFs of that time look like an eyesore, but I lived through that era, and they evoke nostalgia and warm memories in me. It's probably a distortion of perception: today's interfaces, correct from a UX standpoint and drawn according to the canons of flat Material Design, seem a bit boring to me. Perhaps precisely because standards and rules keep everyone within the same frame — hence the feeling that everything new is created "from the same template".

And square 256-color raster animations still seem bold, anarchic and interesting to me. It's probably the feeling of freedom of the web of that era — before ubiquitous advertising, the corporations' monopoly on traffic and total surveillance of every user through analytics.

![A Catscape Navigator 2.0 browser window with a page on GeoCities: separate pictures scattered on a black background — roads with lane markings, a bus, a truck, Upcoming Shows in NYC, Band Links and Skate Or Die! signs, an Email Me!! envelope](/garden/raster/gif-epoch.webp)

_A typical page of the GIF era on GeoCities: dozens of separate pictures laid right on the page background._

## Photographs and JPEG

GIF wasn't the only popular format on the network. A little later, a place of honor next to it was taken by **JPEG** (Joint Photographic Experts Group, named after the committee that developed it), also known as JPG. And at some point, if it was a static picture without transparency or a photograph, there was nothing to think about — JPEG, without a doubt.

Work on the format began back in 1986: specialists from ISO (International Organization for Standardization) and other interested organizations joined forces for it. They worked on the standard for six years and published it in 1992.

Today that seems monstrously long: nowadays in six years you can found a company, raise millions of dollars in investment and have time to go bankrupt after releasing a dozen digital products along the way — and here we're talking about a single image format. But that was the price of universality and truly brilliant engineering. Not without bureaucracy, of course, but that's exactly why JPEG is alive and kicking more than thirty years later.

The main task was a standard that would make it possible to store colorful photographs and compress them optimally for transmission over a network.

GIF was good for illustrations and logos, but a bit weak for multicolored photographs: because of the limited palette, smooth transitions and gradients suffered from **banding** — visible stepping. JPEG, on the other hand, supported 8 bits and 256 values per channel — just what color-rich shots need. With three channels that gave 16.7 million colors — the top of the line for the screens of that time.

Another important feature of the new format was a fundamentally new type of compression, **lossy compression**: it irreversibly discards part of the information, and repeated compression (even a few "empty" openings of the file for editing and re-saves) degrades the quality. But it's the price of an incredibly optimal output file size.

### How JPEG throws out the excess

Let's take a raster like this one as an example:

```text
// 10 — closer to black, 200 — closer to white
RasterData = [
  [ 10,  10,  10,  10],
  [ 10,  10,  10,  10],
  [200, 200, 200, 200],
  [200, 200, 200, 200],
]
```

This is a block with a sharp horizontal boundary: the top half is dark, the bottom is light. RLE, calculated by rows, would compress it like this:

```text
RLE_Data = [
  [(4, 10)],
  [(4, 10)],
  [(4, 200)],
  [(4, 200)],
]
```

Already not bad, because the rows are uniform. But JPEG compression is far more complex and multi-stage. It's built on the way our vision works. The human eye isn't a photodetector with uniform sensitivity: we distinguish brightness much better than color, and we see smooth transitions worse than contrasting edges.

The first stage of the JPEG compression process is converting the raster values **from RGB to YCbCr** and **chroma subsampling** — to put these complicated terms simply, we just throw out part of the color information, since it isn't that important to the eye. Here Y is brightness (luma), Cb and Cr are the blue and red color-difference components (chroma). Y matters to us — it's what the eye sees — so the luma channel stays at full resolution to keep the edges sharp. Cb and Cr, on the other hand, are thinned out: only the color channels get averaged, and this is the first point where information is lost.

Next comes the **discrete cosine transform**, **DCT** (Discrete Cosine Transform). Pixel values turn into frequency coefficients. A simple analogy is breaking sound down into frequencies, as in an equalizer. You don't collapse the sound into a single bar, but split it into "bass", "mids" and "highs", and each coefficient tells you how loud that frequency sounds. How bright and contrasty is the color in this spot? The analogy is the same.

All of this happens not to the whole shot at once, but to small blocks of 8×8 pixels — for simplicity I'm calculating on a 4×4 block. And here's what we get for our block:

```text
DCTData = [
  [ 105,   0,   0,   0],
  [ -88,   0,   0,   0],
  [   0,   0,   0,   0],
  [  36,   0,   0,   0],
]
```

I simplified the calculation a bit: I divided the result by the block size, so that the numbers stay close to the original brightness values. The first number is the average brightness of the block. And the point is that out of 16 numbers, only three remain significant. Almost all of the picture's color "energy" gathers in a few coefficients, while the rest are close to zero or equal to it.

DCT in itself is a reversible operation: the pixels can be restored exactly from the coefficients. But it's the next stage — **quantization** — that leads to the second loss. We divide the coefficients by numbers from a **quantization table** (examples of such tables are right there in the standard) and round the result. For our three coefficients the divisors are 16, 12 and 14, so 105 turns into 7, and 36 into 3:

```text
QuantizedData = [
  [ 7,  0,  0,  0],
  [-7,  0,  0,  0],
  [ 0,  0,  0,  0],
  [ 3,  0,  0,  0],
]
```

In our block all the coefficients are large and survived the rounding. But imagine a block with a smooth transition or slight noise: its small coefficients, after being divided by a large divisor, will be rounded to zero. That's exactly how fine details disappear.

Then the matrix is laid out in a single line in a **zigzag**, along the diagonals. This isn't for beauty: the zigzag gathers the zeros into long tails, which are convenient to compress.

```text
ZData = [7, 0, -7, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0]
```

And now — the same RLE compression, only on linear data.

```text
RLE_Data = [7, (1, 0), -7, (6, 0), 3, (6, 0)]
```

The last stage is **Huffman coding**: frequently occurring sequences are written with short codes, rare ones with long codes. After it, the image gets an extremely optimal size for transmission over a network compared to the preceding formats.

And even today, from my experience as a web engineer, I can say: sometimes small illustrations or photographs weigh less in JPEG than their own conversion to modern WebP or AVIF. More than once I've run into this: trying to optimize something already optimal, I ended up with a slightly larger size in the new format.

The thing is that, as with TIFF from part one, the container holds service information besides the pixels themselves, and in modern formats this "packaging" is more complex. On a large picture its contribution is unnoticeable, but on a small one it's tangible — hence the superiority of JPEG in size. The second factor is the picture itself. For small fragments of data this entire multi-stage algorithm can be incredibly efficient even compared to more modern ones.

I think this is the best indicator of how fundamentally well JPEG was worked out, and why it's still going strong after so many years.

## Patent wars and PNG

JPEG was ideal for photographs, GIF for transparency, animation and illustrations with text. Everything lived in harmony, but not for long.

The LZW algorithm that GIF rested on turned out to have an owner: the patent for it had belonged to the company Unisys since 1985. For a long time the company was unaware of its use in GIF, and in 1993 it began negotiations with CompuServe about royalties — collecting a fee for the patent.

At the end of 1994 the companies reached an agreement, and right before New Year, on December 29, CompuServe made a "gift": it sent out a notice to developers that from then on everyone who used LZW (which meant everyone who implemented GIF support, including browsers) had to pay 1.5% of the product's per-copy price or at least $0.15 per copy — whichever was greater.

For developers — especially of free and non-commercial software — the situation turned out to be extremely unpleasant, and the need to create a format to replace GIF ripened in the community.

The community's reaction was lightning fast. The idea of a new format appeared as early as January 1995, and three weeks later — the first drafts.

That's how **PNG** (Portable Network Graphics) appeared — a lossless format, free of patents, using the **Deflate** algorithm instead of LZW and a far better fit for the web than GIF.

Deflate — the very one inside ZIP archives — is a combination of **LZ77** (the Lempel–Ziv algorithm of 1977) and the Huffman coding already familiar from JPEG. LZ77 is a step forward compared to RLE: it collapses not chains of identical symbols in a row, but whole "words" — repeated substrings — remembering their offset. Deflate carried no patent burden, which is why Adobe later added it to TIFF as a companion to LZW.

What's even more interesting, LZW was also used in the early web to compress static files. The Content-Encoding header in HTTP/1.1 allowed several values:

```text
Content-Encoding: gzip     // the gzip format
Content-Encoding: compress // compression by the compress utility
Content-Encoding: deflate  // zlib with a Deflate stream inside
```

`compress` was in fact LZW, so because of patent risks it was `gzip` and `deflate` that caught on in the web. True, there was confusion with `deflate`, possibly because of the name itself. The HTTP specification meant by it not the "raw" algorithm, but zlib — the packaged version: a container where compressed Deflate data is stored together with service information.

Browsers expected zlib, while some popular web servers served static files compressed into literally raw Deflate — and such responses weren't unpacked. This quirk led to gzip becoming the de facto standard — a related container with the same Deflate inside, but with its own header. The `deflate` and `compress` values were used less often. And in 2016 gzip got a modern competitor — **Brotli** (`br`).

The W3C played its part too — a non-profit consortium that develops web standards. In 1996 it made PNG its **Recommendation** for images on the World Wide Web, and that helped a lot in popularizing the format.

### Alpha channel

Another important PNG capability that made it a more interesting replacement for GIF was transparency. Not binary, as in GIF, but a full-fledged fourth pixel channel — the **alpha channel**, responsible for semi-transparency.

```text
PixelDataRGBA = (255, 0, 0, 128) 🔴 // red, 50% transparency
```

The alpha channel has the same 8 bits, but in **CSS** (Cascading Style Sheets) and web specifications it's written not as a number from 0 to 255, but as a fraction from 0 to 1. That's why working with transparency looks different in different languages:

```css
color: rgba(255, 0, 0, 0.5); /* red, 50% transparency in CSS */
```

```javascript
// Integer alpha value (0–255) in java.awt.Color
color = new Color(255, 0, 0, 128); /* red, 50% transparency in Java */
```

### Animation: MNG and APNG

There was just one catch with PNG: the original version didn't support frames and animation, and here GIF had it beat. The creators of PNG (the PNG Group) presented an extension, **MNG** (Multiple-image Network Graphics), with animation support. But the format turned out to be cumbersome and difficult to implement: the support library alone weighed about 300 KB. So it didn't become popular, although Mozilla tried for a long time to support it in its browser.

In 2004 Mozilla developers working with MNG proposed a lighter extension — **APNG** (Animated Portable Network Graphics). But the PNG Group rejected the idea: the original format, they said, was strictly about the static image, and MNG already existed for animation. This lack of unity led to neither MNG nor APNG being able to go mainstream for a long time, and neither appeared in popular browsers.

![Animation: a bouncing colored ball with a reflection on a black background](/garden/raster/apng.png)

_This is an APNG — a perfectly ordinary PNG file with extra frames inside._

In my entire career as a web engineer I've never come across either MNG or APNG. Mozilla added APNG to its browser back in 2008, Chrome only in 2017, and it only made it into the PNG specification in the third edition, published by the W3C in 2025. Today all the major browsers support APNG, but historical disagreements and the force of inertia did their job: it's a rare tool in the hands of developers and designers, who prefer the alternatives we'll talk about later.

### Legacy

Amusingly, the LZW patent didn't last long and expired for USA in June 2003, after year for other countries — since 2006 GIF has been completely free. And JPEG, PNG and GIF are still relevant and popular to this day.

GIF got a second life thanks to the Giphy project, social networks and messengers like Telegram. And PNG became the dominant format of the web: almost three quarters of all websites use it.

![W3Techs chart: PNG is used by 74.3% of sites, JPEG by 68.1%, BMP by 0.1%](/garden/raster/image-format-usage-w3techs.webp)

_Share of sites using different image formats. Data from W3Techs._

JPEG isn't far behind — thanks to its compactness and the cases when you need to show exactly a color-rich photo.

At the same time, the format itself kept evolving. **JPEG2000**, which had even more optimal compression, didn't take long to appear. But among browsers only Safari supported it for a while. It was extremely resource-intensive and complex. **JPEG XR** tried to fix that and targeted mobile devices, but got support only in IE. There was also **JPEG-LS**, which used lossless compression algorithms.

But on the web these formats didn't become popular; no modern browser supports them at the moment — again, because of implementation complexity and inertia. So to many people they sound exotic.

These formats settled into niches in specific areas such as the film industry, medical software, satellite imagery, embedded equipment and professional printing.

Among the recent developments is **JPEG AI** (Artificial Intelligence) — an image format standard for machine vision, cloud storage and video surveillance. Its key feature is the ability to work efficiently with compressed data directly, without fully unpacking the image, which speeds up computer vision tasks (for example, classification or segmentation). But for now this is more the future than the present; whether it will take root in browsers and on the web is unclear.
