---
title: Raster is back in fashion. Part 1: How pictures got into the computer
description: A historical engineering essay about raster images. Part one covers video adapters, the structure of a pixel and the first formats: PCX, BMP, PICT and TIFF.
date: 2026-12-13
tags: [graphics, images, history, web]
shelf: thinking
---

> **This is part one of four:**
> Raster is back in fashion. Part 1: How pictures got into the computer
> [Raster is back in fashion. Part 2: GIF, JPEG and PNG](/garden/raster-part-2_en)
> [Raster is back in fashion. Part 3: Scaling, vector and SVG](/garden/raster-part-3_en)
> [TODO] Raster is back in fashion. Part 4: UI, new formats and generative AI

Recently, in the product I work on, we completely refreshed our illustrations and graphics. Not a single large picture in SVG format is left (well, except for the icons). As part of a redesign and the move to our own color theme for the design system, we replaced it all with raster images. It makes sense: AI has touched more than just development. Designers aren't far behind either — diffusion models let them experiment with images more boldly.

![Illustrations from a mobile app in a unified purple palette: state screens and user avatars](/garden/raster/product-illustrations.webp)

_New raster illustrations in our product: state screens and avatars._

It used to be that for tasks like this you had to look for a designer-illustrator — someone who can actually draw — and they most often drew in a vector format. Now anyone can play the artist: an AI model will create a drawing from a description. This naturally pushes teams, and designers in particular, to experiment. On the one hand, there's the hype — you have to keep up with the market. On the other, specialists want to master new tools and impress their colleagues and users.

For me as a web engineer, watching all this is fairly amusing: both historically and technically, it looks like a chronological rollback. Over the past few years, vector graphics and SVG have become the de facto standard of web development.

I love recalling one story from 2011 and jokingly calling it real fullstack development. At the time I was working on a system for keeping track of users in a project for Daimler AG. A stack typical for that era: Java with Spring, a DB2 database, DHTML and JSP on the client, plus the full jQuery set (jQuery UI, jQuery Mobile, QUnit and so on). I handled the backend, the frontend and even automated tests (Selenium RC, JMeter) — it was actually thanks to them that I got onto that project, because I already had some experience.

Back then, all of the web project's graphics, right down to the user action icons, were raster. I remember a trivial task well: we needed to add a new action to one of the tables. The actions were displayed in the last column as a strip of PNG icons. An action can be inactive, so every colored icon was duplicated with a black-and-white version — the standard CSS `grayscale()` filter didn't exist yet. The task seems minor, but nobody gave me the new icon. I asked where I could get one. The answer: draw it yourself or find something similar in style on the internet. Did I draw it?

I had to not only write the code and the server logic with tests, but also do some drawing in Photoshop, creating the colorless state of the picture there as well. Now that's what I call real fullstack!

Something tells me we've rolled back to that era, and any day now raster icons will start showing up in interfaces again — thanks to designers playing with diffusion AI models. I wanted to reflect on this moment: why raster is a stage the industry has already been through, how it developed, where its weak spots were, why vector replaced it and why it was vector that became the choice of illustrators in recent years — as well as how the modern raster world is built, primarily on the web, and why AI can change everything.

## Pictures before the web era

As computers went mainstream, one of their fundamental tasks was to display images. The IBM PC, which set the industry standard, was — like other machines of that era — essentially text-based: it could only output characters to the screen.

If you needed to draw something, you had to use the characters themselves. That's how **ASCII art** was born: pictures drawn with letters and symbols.

```text
  (O_/ __ \_O)
  / (o)__(o) \
 (__.--\/--.__)
====(__/\__)====
      `--'
      _||_
    /'....'\
   | :    : |
   ||:    :||
   ||:    :||
   ||:    :||
   ||:    :||
   ||:    :||
   ||:    :||
   ||:    :||
   || `..' ||
   ( | || | )
    \| || |/
     | || |
     | || |
     | || |
     | || |
     | || |
 __,-' || '-,__
(___,--'`--,___)
```

![A photo from a machine room: a terminal on a desk, its screen showing an image assembled from colored characters; behind it — tape drives, a System/370 console and a rotary telephone](/garden/raster/nasa-ascii-computer-1981.webp)

_ASCII art in color: an image assembled from characters on a terminal screen. The photo is known online as a 1981 NASA shot._

![A monochrome IBM 5151 monitor with Tetris drawn in characters on its screen; a keyboard in front of the monitor](/garden/raster/ibm-tetris.webp)

_Tetris made of characters on a monochrome IBM 5151 monitor._

Solving the problem of displaying — or **rendering** — a picture would pull its derivatives along: drawing and creating illustrations on a computer, printing them on paper, the evolution of text interfaces into graphical ones. And further on — animation, cartoons, game development, photo processing and cinema.

### Video adapters

The 1980s were the era of advancing video adapters — display controllers for what were then exclusively CRT monitors (cathode ray tubes). These were boards with hard-wired logic and no way to reflash them: programmable graphics cards came later, together with the GPU (Graphics Processing Unit). And it was video adapters that were destined to solve the problem of getting pictures onto the screen.

Amusingly, printing images on a plotter (a graph plotter, to be formal) was something people knew how to do back in the 1960s. But there was no way to see on a monitor what you were printing: a picture could only be described in code. That's why the results were typically simple geometric shapes, graphs and diagrams, rather than full-fledged images.

![A drawing printed on a plotter: horizontal stripes, jagged lines and circles](/garden/raster/plotter-first-image.webp)

_Plotter graphics of the 1960s. The inscription in the bottom left was drawn by the same pen._

The main engine of progress was IBM — back then also the leading manufacturer of personal computers. The corporation went from the monochrome **MDA** (Monochrome Display Adapter), which was text-only, through the first color **CGA** (Color Graphics Adapter) with a limit of just four colors for graphics and sixteen for text, then **EGA** (Enhanced Graphics Adapter) and finally to the truly mass-market and revolutionary **VGA** (Video Graphics Array), which laid a solid foundation for computer graphics.

![Three IBM monitors on a shelf: one monochrome and two color](/garden/raster/ibm-monitors-5151-5153-5154.webp)

_IBM 5151, 5153 and 5154 monitors — for the same trio of adapters: MDA, CGA and EGA._

Plenty of other companies contributed to the progress of graphics too, successfully copying IBM components or using the openness of its technology to develop their own analogs.

### What raster is made of

And of course I'm talking about **raster images**: the name itself holds the essence of how pictures are stored. A **raster** is a way of organizing and storing multicolored dots; structurally, it's a two-dimensional array, a matrix or simply a grid. The word itself comes from the Latin rastrum — "rake". The electron beam in a CRT combs the screen line by line, like a rake. Every colored dot in this grid is the **pixel** everyone knows.

```text
RasterData = [
  [Pixel1, Pixel2, Pixel3, Pixel4, ...],
  [Pixel11, Pixel12, Pixel13, Pixel14, ...],
  [Pixel21, Pixel22, Pixel23, Pixel24, ...],
  …
]
```

Each pixel, in turn, consists of channels — usually three, one for each primary color of the **RGB** model (Red, Green, Blue).

```text
Pixel1 = (1, 20, 15) ⚫ // something closer to black
```

Today we're used to each channel taking values from 0 to 255, that is, 8 bits, or 1 byte. That means a pixel made of three channels is 24 bits, or 3 bytes.

But with the first video adapters everything was less colorful. This is the answer to why there were several of them and why they evolved: the challenge was to show as many colors on the screen as possible.

CGA didn't yet have the familiar channels: a pixel was described by four binary signals — intensity, red, green and blue. Each was either on or off, so there were 16 rigidly defined colors in total, and in graphics mode only four of them at once.

```text
CGARedPixel   = (1, 1, 0, 0) // red 🔴
CGAGreenPixel = (1, 0, 1, 0) // green 🟢
CGABrownPixel = (0, 1, 1, 0) // brown 🟤
CGAWhitePixel = (1, 1, 1, 1) // white ⚪
```

In EGA the familiar RGB channels already appeared, but only 2 bits were allocated per channel: each could take just four values, from 0 to 3, which gave 64 colors in total, of which only 16 could be on screen at the same time. In VGA there were already 6 bits per channel and values from 0 to 63 — more than 200 thousand colors. But despite that palette, due to hardware limitations, VGA could display a maximum of 256 colors on screen at the same time (in 320×200 mode) or 16 colors (in 640×480).

```text
EGARedPixel   = (3, 0, 0)    // red 🔴
EGAWhitePixel = (3, 3, 3)    // white ⚪
VGARedPixel   = (63, 0, 0)   // red 🔴
VGAWhitePixel = (63, 63, 63) // white ⚪
```

The now-familiar ceiling of 255 per channel appeared later — together with **SVGA** (Super VGA, an extension of the standard) and True Color modes in the mid-1990s.

![The same photo of three parrots on a fence: on the left in a limited palette with coarse dithering, on the right with smooth colors](/garden/raster/ega-vs-vga.webp)

_The same photo in the EGA (left) and VGA (right) palettes._

As a developer, I find it unusual to realize this. I'm used to CSS having 256 values per channel. Even as a beginner I did a bit of graphics in Pascal, C++ and Java — and there it was the same full spectrum. Yet at one point a programmer was limited to 64 colors, or even four.

```text
CSSRedPixel = (255, 0, 0) // red 🔴
```

### PCX, BMP and Paint

Naturally, alongside video adapters the software for creating and displaying graphics evolved too — including, in particular, the first image file formats.

A company called ZSoft created one of the first popular painting editors — PC Paintbrush — and with it one of the first mass-market raster graphics formats, **PCX** (PiCture eXchange).

Paintbrush was written for MS-DOS, and for the first versions of Windows it came out under license as the built-in editor — released by Microsoft itself. That's why PCX is rightly considered the first truly mass-market raster graphics format: even Word for DOS could import its pictures.

![PC Paintbrush for Microsoft Windows: an About dialog over a drawing of the American flag](/garden/raster/pc-paintbrush-windows-1987.webp)

_PC Paintbrush for Microsoft Windows, 1987._

There were competitors, of course: GEM Paint from Digital Research with the **IMG** (short for image) and **XIMG** (eXtended IMG) formats, and MacPaint from Apple with the **MAC** (from MacPaint) format for black-and-white raster images and **PIC** (from picture) for universal graphics exchange between different programs. But they stayed less noticeable — because of my age, I've never laid eyes on any of them.

![GEM Paint: an About window with the name, version 1.0 dated July 18, 1985 and a list of authors over a color palette](/garden/raster/gem-paint-1-0.webp)

_GEM Paint from Digital Research, 1985._

![MacPaint: a working window with a drawn Macintosh computer, keyboard and mouse](/garden/raster/macpaint.webp)

_The classic MacPaint and its signature demo picture._

![PC Paintbrush: a working window with a drawing of a castle and the Page menu open](/garden/raster/pc-paintbrush-1984.webp)

_PC Paintbrush under MS-DOS, 1984. The "Page" menu shows items for working with the competitors: import and export of .IMG from the GEM world and merging with .PIC from MacPaint._

True, a raster image file is not only a matrix of pixels. It's a container that holds other information too: the width and height of the picture, color depth, compression type, palette, color profile and other service blocks. PCX was good for Paintbrush and MS-DOS and was tailored to EGA and VGA, but for the new versions of Windows and the IBM PC it was no longer so optimal.

PCX used **RLE** compression (Run-Length Encoding): identical adjacent colors were collapsed into a short entry.

```text
// R — red (255, 0, 0), G — green (0, 255, 0), B — blue (0, 0, 255), W — white (255, 255, 255)
RasterData = [
  [R, R, R, G, G, B],
  [R, R, R, G, G, B],
  [B, B, W, W, W, W],
  [B, B, W, W, W, W],
]

// after compression
RLE_Data = [
  [(3, R), (2, G), (1, B)],
  [(3, R), (2, G), (1, B)],
  [(2, B), (4, W)],
  [(2, B), (4, W)],
]
```

Thanks to compression the file weighed less, but to display the picture it had to be unpacked. Computers of the 1980s weren't particularly quick, so Microsoft went a different way: no compression at all, and load the pixels onto the screen directly, in the very form in which they lie in the file. This gave the maximum drawing speed.

That's how **BMP** (from bitmap) appeared — a format that fit the Windows software-and-hardware combination perfectly. It became the main format in the editor that replaced Paintbrush and that I think of as legendary — Paint.

Oh yes, Paint and BMP are my first graphics editor and my first format. My history with digital images began exactly with them. I remember saving my drawings as BMP files on the hard drive as a kid. I remember how at school, after lessons, we'd forge tickets to the local disco in Paint in the computer science classroom, then print them on a dot-matrix printer through blue carbon paper slipped between the sheets. Paint was such a simple and intuitive tool, and at the same time incredibly powerful for its time! That default palette of 28 colors still stands before my eyes.

![The classic Paint: an empty canvas with the transparency checkerboard and a palette of 28 colors](/garden/raster/ms-paint.webp)

_The classic Paint with its famous palette of 28 colors._

BMP had no compression (or rather, it was disabled by default), but it didn't depend on a specific video adapter — exactly what Windows needed. Curiously, browsers later supported BMP too, and that support is alive to this day.

![A drawing of a snail with a striped shell on a branch](/garden/raster/bmp-example.bmp)

_An example of a BMP illustration. This is a real `.bmp`: it has four bytes per pixel, so a 256×256 file weighs almost exactly 256 KB (in theory, it should still render in all browsers)._

### TIFF and the world of print

At the same time, others had formats of their own. As I mentioned above, Apple created PICT, or PIC and PCT — the internal image format for Macintosh with PackBits compression, similar in principle to RLE. Such algorithms are called **lossless compression**: no matter how much you pack and unpack such a picture, not a single pixel suffers.

The printing industry, in turn, created its own — **TIFF** (Tagged Image File Format): a format for print production, faxes and scanners, focused on print quality. It was developed by Aldus Corporation in collaboration with Microsoft.

The thing is, for quality printing it's critical to support not only the familiar RGB, but also **CMYK** (Cyan, Magenta, Yellow, Key). A picture can look great on a monitor, but after printing you're disappointed: the colors aren't the same. To keep this from happening, the image has to be prepared — converted to CMYK. Unlike RGB, where the primary colors are red, green and blue, here they are cyan, magenta and yellow, and black is added separately, because mixing three inks can hardly produce it. The CMYK model, together with a specified color profile, describes the mixing of inks on paper, not the glow of the screen's little lights.

```text
GreenRGB  = (0, 255, 0)      🟢 // green on screen

GreenCMYK = (100, 0, 100, 0) 🟢 // green on paper, the values are ink percentages
```

I myself didn't know much about these nuances until I ran into them while getting my art book with illustrations printed. And with CMYK it's all the other way around: on a monitor screen the colors are distorted, the palette comes out different. Different worlds need different color models: one for pixels on a monitor, another for paper.

TIFF supported **LZW** compression (Lempel–Ziv–Welch), which is lossless — no longer about runs of identical pixels, as in RLE, but about repeating sequences. But it still remained cumbersome — the price to pay for the focus on quality and color depth. And compatibility limped: printing equipment manufacturers customized the format for themselves and added proprietary metadata.

An interesting fact: when Steve Jobs was fired from Apple and founded NeXT, he set out to build both a computer and software for high-quality work with images. TIFF became the main image format in NeXTSTEP, the operating system of NeXT computers — thanks to its flexibility and closeness to the world of print production.

This choice, and then the turn of history — Jobs returning to Apple — led to PICT giving way to TIFF inside Apple: Mac OS X inherited a lot from the Unix-like NeXTSTEP.

This legacy is alive to this day. Open a picture in a modern format in Preview on macOS and try to edit it — the system will offer to convert it to TIFF first.

![Preview dialog box: "The file meme-karl-1.webp does not support editing. Duplicate as TIFF"](/garden/raster/macos-preview-tiff.webp)

_macOS offers to duplicate a WebP file as TIFF before editing._

In 1994 Adobe acquired Aldus, and with it the rights to TIFF. The corporation wanted to strengthen its position in print production and desktop publishing systems. Since then the format's specification has been maintained and controlled by Adobe.

As you've probably gathered, neither BMP nor TIFF was a good candidate for file formats that had to be sent over a network, because of their bulk. Their popularity was already starting to fall in the 1990s, and by the early 2000s it had faded away completely. BMP nearly died for everyone except the Windows ecosystem, TIFF stayed in narrow areas of print production and archiving, and new formats came to replace them.

But that doesn't concern their contemporary, which fit organically into the era of the internet revolution and is alive and kicking to this day. [Part two](/garden/raster-part-2_en) begins with it.
