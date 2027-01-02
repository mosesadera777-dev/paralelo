# Paralelo

A language course in two inks. The language you know is always coral, the one you are learning is always blue.

Eight languages (English, Russian, Spanish, French, German, Chinese, Arabic, Portuguese), any of them from any other: 56 courses out of one set of lessons, from A1 to C2. Free, without an account. Progress stays in the browser.

Made by [mosesadera777-dev](https://github.com/mosesadera777-dev).

## What is in it

- **48 units** with words, conversations and stories, a goal and a test for every unit and an exam for every level. Every line stands beside its translation, every word can be tapped, and "Why?" explains how a sentence is built.
- **Verbs:** 751 verbs with every tense and mood, each form with a sentence to hear. A rule-based engine conjugates any other verb that is typed in.
- **Grammar:** 50 to 62 rules for each language, explained in the other seven, with examples and exercises from the course.
- **Sounds and writing:** letters, stress, melody, and a pad to trace Cyrillic, Arabic and Chinese characters.
- **Dictionary:** about 3,600 entries by theme, and words that belong together.
- **20 conversations with choices**, 48 writing tasks with model answers, flashcards with spaced repetition, and a library of tales, traditional songs with their melodies, poems, proverbs and tongue twisters.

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
| `js/views/` | One file per screen: start, path, lesson, sounds, verbs, role-play, practise, library, reference book, dialogs |
| `js/verbs/` | The conjugation engine, one file per language |
| `js/word.js` | What opens when a word is tapped, and "Why?" |
| `js/quiz.js` | Writes and plays every kind of question, and the placement test |
| `js/content.js` | Loads the languages and hands out texts |
| `js/store.js` | Progress, streak, spaced repetition, backup (localStorage) |
| `js/voice.js` `js/music.js` | Reading aloud, listening to the learner, melodies |
| `js/motion.js` | All GSAP movement |
| `js/ai.js` `js/config.js` | Optional answers to free questions |
| `css/app.css` | The whole look; colours are at the top |
| `content/` | The lessons as plain text. Edit these; [content/README.md](content/README.md) explains the format |
| `data/` | Built from `content/`. Don't edit these |
| `tools/` | The builder |

## Change a lesson

Edit the text in `content/`, then build:

```bash
python3 tools/build.py
```

The builder names every line with a missing language, every broken reference and every rule without examples. New sentences also need a grammar analysis, so that their words can be tapped:

```bash
python3 tools/parse.py
```

Then build once more.

The builder needs `pip install pypinyin jieba silero-stress pymorphy3` and the program `espeak-ng` for the pronunciation. The analysis needs spaCy with its large models and CAMeL Tools (the top of `tools/parse.py` lists them). The finished files are in `data/`, so the site itself needs none of this.

## Free questions

"How do I say …?", verbs that no rule covers, and feedback on writing work with the app's own dictionary, rules and model answers. If you want Claude to answer them, put the small service in `tools/worker.js` online. It keeps your key secret: the key never reaches the page or this repository.

1. Write the name of a current Claude model into `MODEL` in `tools/worker.jsonc` ([list of models](https://platform.claude.com/docs/en/about-claude/models/overview)).
2. Store your API key from the Claude Console with the service:

   ```bash
   npx wrangler secret put ANTHROPIC_API_KEY --config tools/worker.jsonc
   ```

3. Put it online (Wrangler 4.36 or newer):

   ```bash
   npx wrangler deploy --config tools/worker.jsonc
   ```

4. Copy the address that Wrangler prints into `AI_URL` in `js/config.js`.

Every answer costs a little money. The service only answers your own website and about ten questions a minute per visitor, but that count is approximate, so also set a monthly spend limit in the Claude Console.

## More languages

Every line in `content/` has one column per language. A new language needs that column everywhere, its own files in `content/grammar/` and `content/sounds/`, and its own conjugation rules in `js/verbs/`.

## Fonts and libraries

- Rubik, Noto Naskh Arabic and Noto Sans SC come from Google Fonts.
- `vendor/fonts/` holds a small part of Noto Sans with the phonetic signs, under the SIL Open Font License (`OFL.txt`).
- `vendor/gsap/` is [GSAP](https://gsap.com) 3.13, free to use under its own licence.
