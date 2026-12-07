# Տոհմածառ · Tohmatsar

**An interactive family tree: 267 people, eight generations, five branches, from Shahbaz (1780) to today.**

🌳 **Live site:** https://arsen-nazaryan.github.io/tohmacar/

> Մեր տոհմը՝ մեկ ծառի վրա։ Գտեք ձեր անունը, տեսեք ձեր արմատները՝ մինչև Շահբազ պապը, և կիսվեք հարազատների հետ։

![Home page](docs/home.png)

## The story

Samvel Nazaryan spent years collecting this tree by hand, with paper and pen, from the memories of relatives.
His son Arsen Nazaryan digitised it, first as an AutoCAD drawing and now as this website, so the whole family can find themselves in it, from a phone or a computer, in Armenian or in English.

## Features

| | |
|---|---|
| **Radial tree** | The whole family on one zoomable, pannable canvas. Each of the five branches has its own colour, with rings for generations. |
| **Search that understands Armenian names** | Type `Արսեն Սամվելի`, `Նազարյան Արսեն` or `arsen samvel`. Extra words are matched against the father and older ancestors. Patronymic and surname endings (‑ի, ‑յան, ‑yan) are understood. Latin spellings are phonetic (`Haroutioun` = `Harutyun`). Small typos are forgiven. |
| **"This is me"** | Mark yourself once. Your line to Shahbaz is drawn in gold, and every other person shows how they are related to you ("your grandfather", "your second cousin"). |
| **Person card** | Generation, sons, number of descendants, the full lineage (father, grandfather, 3rd grandfather…), brothers, and a share link. |
| **List view** | A collapsible outline of the whole family, plus a "by generation" view with branch and generation filters. |
| **Mobile first** | Bottom sheet, bottom navigation and touch gestures (pinch and drag). Works the same on a phone as on a desktop. |
| **Bilingual** | Armenian by default, with full English and automatic transliteration of every name. |
| **Light and dark themes** | Both palettes are checked for colour-blind safety and contrast. |
| **Printable poster** | An A0 vector poster (PDF and PNG) to print and hang at home. |
| **Accessible** | Keyboard navigation (⌘/Ctrl K or `/` opens search), ARIA combobox and tree roles, respects reduced motion, and a data table under each chart. |

<p>
  <img src="docs/tree.png" width="66%" alt="Tree view with a person card">
  <img src="docs/mobile.png" width="30%" alt="Mobile view">
</p>

![List view](docs/list.png)

## Stack

- **React 19 + TypeScript** with **Vite**. No UI framework; the design system is hand-written CSS with tokens for both themes.
- **d3-zoom** for pan and zoom. The tree itself is plain SVG rendered by React.
- **Vitest** for unit tests covering the data, search, kinship and layout.
- **Noto Sans / Serif Armenian**, self-hosted.
- Deployed to **GitHub Pages** by GitHub Actions on every push to `main`.

## Data

The single source of truth is [`data/people.tsv`](data/people.tsv), one row per person (`id`, `name`, `year`, `parent_id`, plus the position columns `gen_row_top` and `x` from the original drawing, which set the order of siblings).
`npm run data` turns it into `src/data/family.json`. Everything else is computed in the browser: generations, branches, descendants, the radial layout and search keys.

To add or correct a person, edit `people.tsv` and push. The site rebuilds itself.

## Development

```bash
npm install
npm run dev      # http://localhost:5173/tohmacar/
npm test
npm run build    # production build in dist/
```

## Credits

- **Collected by** Samvel Nazaryan, by hand, over many years.
- **Digitised and built by** Arsen Nazaryan.

If you find a mistake or a missing name, please get in touch. The tree grows with every correction.
