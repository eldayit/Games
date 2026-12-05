# Amharic Word Rescue — team game

[Play the game](https://eldayit.github.io/Games/)

25 approved words, five teams, five rounds. Turns rotate **1 → 3 → 4 → 5 → 2**, beginning with ማሲንቆ. Each team's word order is stored in `teamWords` in `script.js`; categories are mixed and never displayed.

Click Start game once. ማሲንቆ starts with ን revealed. Other words start with exactly one random character position revealed, including when that character occurs more than once. A correct letter guess reveals all matching positions. The stick figure sinks farther into the water with each wrong guess and is fully submerged after five. Correct guesses leave its position unchanged. Each new word resets the figure. Five different wrong guesses end that word. Repeated guesses do not cost a chance.

Choose a fidel family and then a character. When a team calls out the whole correct word, the host clicks **Team guessed the word ✓**. **Team passes ✕** ends the word as missed. After a win or loss, click **→** for the next team and word. The final arrow opens the completion screen. Play again restarts the 25 words with fresh random clues.

Each team receives five words. The top scoreboard awards one point per solved word, whether solved by letters or the host button. A loss or pass earns zero. The active team is highlighted, final scores remain visible, and Play again resets all scores. Reloading the page returns to setup. To change words, edit `teamWords`; keep five words in each team list. GitHub Pages deploys commits on `master` automatically.

Original game: [NarrowPath20/Hangman](https://github.com/NarrowPath20/Hangman). Appearance controls are retained. To run locally, download the files together and open `index.html`.

Team names 1 and 2 are swapped, preserving the established word sequence. Team 1 now starts with ማሲንቆ.
