# Paralelo

A language course in two inks. The language you know is always coral, the one you are learning is always blue.

Eight languages (English, Russian, Spanish, French, German, Chinese, Arabic, Portuguese), any of them from any other: 56 courses out of one set of lessons. 45 lessons from A1 to C2, each with a quiz.

Made by [mosesadera777-dev](https://github.com/mosesadera777-dev).

## Run it

The page loads its lessons as files, so it needs a small web server. From this folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. There is nothing to compile.

## Put it online

GitHub Pages serves this repository as it is: Settings → Pages → Deploy from a branch → `main`, `/ (root)`. Every push to `main` then goes live. The address is https://mosesadera777-dev.github.io/paralelo/.

It is ready for Cloudflare Workers as well (`npx wrangler deploy`); `.assetsignore` keeps the lesson sources off that site. Any other static host works too: upload `index.html`, `icon.svg`, `css`, `js`, `data` and `vendor`.

## What is where

| Path | What it does |
|---|---|
| `js/app.js` | Starts the app and switches screens |
| `js/views/` | One file per screen: start, path, lesson, cards, practise/words/verbs, dialogs |
| `js/quiz.js` | Writes and plays the four kinds of question, the verb drill and the placement test |
| `js/motion.js` | All GSAP movement |
| `js/voice.js` | Reading aloud and listening |
| `js/store.js` | Progress, streak, spaced repetition, backup (localStorage) |
| `js/content.js` | Loads the languages and hands out texts |
| `js/phrases.js` | "How do I say…?": finds the closest lesson phrases, or uses an AI answer where the page has one |
| `css/app.css` | The whole look; colours are at the top |
| `content/` | The lessons as plain text. Edit these |
| `data/` | Built from `content/`. Don't edit these |

## Add a language each month

1. Make the worksheet, for example for Italian:

   ```bash
   python3 tools/build.py --sheet it Italiano
   ```

2. Fill in the third column of `content/add/it.txt` (641 lines, tab-separated). For a language written right to left, change `ltr` to `rtl` in the first line. Keep `{x}`, the `[brackets]` round verb forms and the numbers in the stories: the numbers link words that mean the same.

3. Build:

   ```bash
   python3 tools/build.py
   ```

   It names every missing line and every broken link. A language that isn't finished stays out of the site, so a half-done sheet does no harm.

The new language then shows up in both lists on the first screen.

## Build tools

`pip install jieba pypinyin silero-stress` and the `espeak-ng` program make the pronunciation guides. The finished files are in `data/`, so the site itself needs none of these.
