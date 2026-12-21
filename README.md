# abhitay.me

Abhitay Shinde's portfolio. A static site with no build step for the pages themselves: GitHub Pages serves the `docs/` folder as it is.

## Layout

| Path | What it is |
|---|---|
| `docs/index.html` | The homepage. Edited by hand. |
| `docs/<project>.html` | The three case studies. **Generated**, so edit `diagrams/pages.py`, not these files. |
| `docs/404.html` | Shown by GitHub Pages for any missing address. |
| `docs/styles/main.css` | The one stylesheet. Tokens (colours, type scale, page width) are at the top. |
| `docs/scripts/main.js` | Page behaviour: nav, hero scroll snap, earlier-roles toggle, fade-in, case-study index. |
| `docs/scripts/ga.js` | Google Analytics events. See `ANALYTICS.md`. |
| `docs/scripts/view-toggle.js` | Plain and technical reading modes on case studies. |
| `docs/figures/`, `docs/og/` | Drawings and social preview images. Generated, see below. |
| `docs/*-harness.html` and the other four small pages | Redirects from retired case-study addresses. Resumes already sent link to them, so keep them. |
| `diagrams/` | Everything that generates files in `docs/`. |

## Preview

```bash
python3 -m http.server 4599 --directory docs
```

Then open http://localhost:4599. Add `?ga=off` once so your own visits are not counted.

## Regenerating

Case-study pages, after editing the copy in `diagrams/pages.py`. Also run it after **any** CSS or JS edit: it stamps the file links so browsers load the new version.

```bash
python3 diagrams/pages.py
```

Drawings (hero, project thumbnails, case-study figures). These need Node:

```bash
node diagrams/nyc/build.mjs
node diagrams/blocks/build.mjs
```

The hero drawing comes out at 1.5 MB. Compress it after every rebuild (this keeps the animation and cuts the download by about 40%):

```bash
npx svgo --config diagrams/svgo.config.mjs -i docs/figures/nyc-hero.svg -o docs/figures/nyc-hero.svg
```

The figure in the reading-mode popup:

```bash
python3 diagrams/view_choice.py
```

Social preview images are 1200x630 screenshots of `diagrams/og.html?fig=<figure>&title=<title>`, saved as `docs/og/<page>.png`. Redo one when a case study's title or thumbnail changes.

## Publishing

Push to `master`. GitHub Pages rebuilds in about a minute.
