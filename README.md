# book-portfolio

Preet Lakra's portfolio, laid out as a book you can leaf through.

**Live site:** https://preetlakra.github.io/book-portfolio/

Plain HTML, CSS and JavaScript, with no build step. GitHub Pages publishes the site.

## Features

- Turn pages by swiping, dragging, clicking near the outer edge, or using the arrow keys and buttons
- Jump with the slider, chapter tabs or contents page (Home and End go to the covers)
- A two-page spread on wide screens; one page on phones and upright tablets
- A code-and-gears background that reacts to the pointer and to taps
- A robot that walks along the bottom: one click says hi, a double click offers a WhatsApp chat
- Monospace type throughout

## Run it locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000, or just open `index.html`.

## Make it yours

The page content is in the `#pages` block of `index.html`. Apart from the name, it is still placeholder text.

- Keep an even number of pages (the first is the front cover, the last the back cover).
- `data-label` is the name shown with the slider; `data-tab` adds a chapter tab.
- `data-go="3"` jumps to page 3 (the cover is 0). Update these if you reorder pages.
- Replace `href="#" data-placeholder` with real links (remove `data-placeholder`).
- Replace `you@example.com` in both places it appears.
- Paste your WhatsApp link into `data-whatsapp`, as `https://wa.me/` followed by your country code and number,
  digits only. Anyone who views the site can see it.
- Colours are variables at the top of `css/style.css`.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page content |
| `css/style.css` | Layout, colours and page art |
| `js/book.js` | Page turning, swiping and controls |
| `js/backdrop.js` | Background |
| `js/bot.js` | Robot |
| `fonts/` | [Martian Mono](https://github.com/evilmartians/mono), SIL Open Font License |
