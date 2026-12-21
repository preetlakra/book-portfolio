# book-portfolio

A portfolio laid out as a book you can leaf through. Plain HTML, CSS and JavaScript, with no build step.

## Run

Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

## Turning pages

Drag a page, click near its outer edge, use the arrow keys (Home and End jump to the covers),
the arrow buttons, the slider, the chapter tabs or the contents page.

## The robot and background

The robot walks along the bottom of the screen. One click says hi; a double click offers your WhatsApp chat.
Paste your link into `data-whatsapp` in `index.html`, in the form `https://wa.me/` followed by your country code
and number, digits only. The link is visible to anyone who views the site.

The code-and-gears background is in `js/backdrop.js`; the robot is in `js/bot.js`.

## Make it yours

All content is in the `#pages` block of `index.html`; the text there is placeholder.

- Keep an even number of pages (the first is the front cover, the last the back cover).
- `data-label` is the name shown under the book; `data-tab` adds a chapter tab.
- `data-go="3"` jumps to page 3 (the cover is 0). Update these if you reorder pages.
- Replace `href="#" data-placeholder` with real links (remove `data-placeholder`).
- Colours are variables at the top of `css/style.css`.

Font: [Martian Mono](https://github.com/evilmartians/mono), under the SIL Open Font License.
