# Amharic Hangman — የአማርኛ ቃላት ጨዋታ

An Amharic adaptation of [NarrowPath20/Hangman](https://github.com/NarrowPath20/Hangman).

## Start playing
Download this repository, extract the ZIP, and open `index.html` in a modern browser. No installation or server is required.

Three starter words: **እንጀራ**, **ቡና**, **ኢትዮጵያ**. The preset menu shows round numbers and categories so the answer is not shown on the projector.

1. Choose a round or enter a custom Amharic word before sharing your screen.
2. Click **Start game**.
3. Select a fidel family (for example በ), then click the exact character called out (for example ቡ). Each fidel character is one guess; vowel forms are distinct.
4. Correct guesses reveal every matching position. Six different wrong guesses complete the stickman. Repeated guesses do not use a chance.
5. Click **New game** for the next round. Keep team scores separately; judge whole-word guesses verbally and reveal the remaining letters if correct.

Amharic keyboard events are also accepted. The on-screen keyboard needs no Amharic input setup. English letters are rejected in custom words. Spaces, numbers, and punctuation are displayed automatically. Custom words are not saved.

## Add words
Edit the options inside `#phrase-select` in `index.html`. The `value` is the answer; the option label is the public round/category label:

```html
<option value="እንጀራ">ዙር 1 — ምግብ</option>
```

Appearance controls from the original are retained, including dark mode, stickman color and optional face image. Images remain in the browser tab.

## GitHub Pages
To publish, select **Settings → Pages → Deploy from a branch → master → / (root)**. The downloadable game works without publishing.
