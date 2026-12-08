# Joel Montgomery Graphics

[joelmontgomery.graphics](https://joelmontgomery.graphics/) is home to design utilities, games and other personal projects.

## Design utilities

[Design Utilities](https://joelmontgomery.graphics/tools/) is a collection of tools for design and print production, including Easil and InDesign workflows.

| Tool | What it does |
| --- | --- |
| [Shape Mask Converter](https://joelmontgomery.graphics/tools/shape-mask/) | Creates image masks from vector shapes, with options for multiple mask areas and a matching thumbnail. |
| [Stretch & Repeat Converter](https://joelmontgomery.graphics/tools/stretch-repeat/) | Creates elements with a repeating centre and fixed endcaps. |
| [Repeating Shape Converter](https://joelmontgomery.graphics/tools/repeat/) | Turns artwork into a horizontally repeating element. |
| [Stretchable Shape Converter](https://joelmontgomery.graphics/tools/stretchable/) | Splits artwork into sections for horizontal, vertical or both-direction stretching. |
| [Trim SVG Contents](https://joelmontgomery.graphics/tools/trim/) | Removes transparent space around artwork, including clipped and masked shapes. Drop multiple SVGs to trim and download them automatically. |
| [Barcode Data Merge](https://joelmontgomery.graphics/tools/barcode/) | Prepares Code 128B barcodes for InDesign Data Merge, retaining the original columns and adding a formatted barcode column. |
| [Bulk QR Code Generator](https://joelmontgomery.graphics/tools/qr/) | Creates PNG or SVG QR codes in bulk from pasted lists or spreadsheets, with custom filenames and a ZIP download. |
| [Image Reference Grid](https://joelmontgomery.graphics/tools/image-grid/) | Collects Easil image links and arranges them in a compact grid for screenshots. |
| [PDF Inspector](https://joelmontgomery.graphics/tools/pdf-inspector/) | Checks PDF page dimensions, trim and bleed. |
| [Ask JoelGPT](https://joelmontgomery.graphics/tools/chat/) | Chat and file-based design assistance. |

Each tool includes its own usage instructions.

## Local development

The frontend uses HTML, CSS and JavaScript without a build step. From the repository root, run:

```sh
python3 -m http.server 8765
```

Open [localhost:8765/tools/](http://localhost:8765/tools/) to use the client-side utilities. Server-backed features require the Cloudflare Worker; see [the worker documentation](workers/site/README.md) and [JoelGPT documentation](tools/chat/README.md).

Each utility has its own directory under `tools/`. Shared navigation and styling live in `tools/shared/`.

For regression tests and browser test setup, see [tests/README.md](tests/README.md).

## Other projects

The site also includes [Joeldle](https://joelmontgomery.graphics/joeldle/), [Joelculator](https://joelmontgomery.graphics/calculator/) and [Joelport Lab](https://joelmontgomery.graphics/iphone-duo/), a window diagnostic tool for the iPhone Duo.
