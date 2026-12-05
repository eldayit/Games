const form = document.querySelector('#setup-form');
const setup = document.querySelector('.setup');
const game = document.querySelector('#game');
const phraseDisplay = document.querySelector('#phrase');
const keyboard = document.querySelector('#keyboard');
const status = document.querySelector('#status');
const maxMistakes = 5;
const familyBases = [...'ሀለሐመሠረሰሸቀቐበቨተቸኀነኘአከኸወዐዘዠየደጀገጠጨጰጸፀፈፐ'];
const isFidel = character => /^[\u1200-\u135A]$/u.test(character) && /^\p{L}$/u.test(character);
const fidelLetters = Array.from({length: 0x135B - 0x1200}, (_, i) => String.fromCodePoint(0x1200 + i)).filter(isFidel);
const familySelect = document.querySelector('#fidel-family');
for (const base of familyBases) {
  const option = document.createElement('option');
  option.value = base;
  option.textContent = base;
  familySelect.append(option);
}
function buildKeyboard() {
  keyboard.replaceChildren();
  const start = familySelect.value.codePointAt(0);
  const next = familyBases.map(c => c.codePointAt(0)).find(c => c > start) || 0x135B;
  for (const letter of fidelLetters.filter(c => c.codePointAt(0) >= start && c.codePointAt(0) < next)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'key';
    button.textContent = letter;
    button.addEventListener('click', () => guess(letter));
    keyboard.append(button);
  }
}
familySelect.addEventListener('change', () => { buildKeyboard(); render(); });
let phrase = '';
let guesses = new Set();
let mistakes = 0;
let playing = false;
let timerId = null;
let deadline = 0;
const wordSeconds = 20;
function stopTimer() { clearInterval(timerId); timerId = null; }
function tickTimer() {
  const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const display = document.querySelector('#countdown');
  display.textContent = seconds;
  display.classList.toggle('urgent', seconds <= 5);
  if (seconds === 0 && playing) finishWord(false);
}
function startTimer() {
  stopTimer();
  deadline = Date.now() + wordSeconds * 1000;
  tickTimer();
  timerId = setInterval(tickTimer, 100);
}

// Approved host word lists. Team names 1 and 2 have been exchanged; word sequence is preserved.
const teamWords = {
  2: ['አክሱም', 'ሳምቡሳ', 'ጥምቀት', 'ተራራ', 'እስክስታ'],
  1: ['ማሲንቆ', 'ፏፏቴ', 'በርበሬ', 'ላሊበላ', 'መስቀል'],
  3: ['ኮረብታ', 'ቴዎድሮስ', 'መዝሙር', 'ሽመና', 'እንጀራ'],
  4: ['እጣን', 'ውዝዋዜ', 'ውቅያኖስ', 'አምባሻ', 'ሳንቲም'],
  5: ['ምስር', 'እንቁጣጣሽ', 'ሐረር', 'ክራር', 'ሐውልት']
};

const teamOrder = [1, 3, 4, 5, 2];
const rounds = Array.from({length: 5}, (_, round) =>
  teamOrder.map(team => ({team, round: round + 1, word: teamWords[team][round]}))).flat();
let roundIndex = 0;
let clueIndex = -1;
let scores = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0};
function renderScores() {
  const board = document.querySelector('#team-scores');
  board.replaceChildren();
  for (const team of [1, 2, 3, 4, 5]) {
    const tile = document.createElement('div');
    tile.className = 'team-score' + (roundIndex < rounds.length && rounds[roundIndex].team === team ? ' active-team' : '');
    tile.dataset.team = team;
    const name = document.createElement('span');
    name.textContent = `Team ${team}`;
    const score = document.createElement('strong');
    score.textContent = scores[team];
    tile.append(name, score);
    board.append(tile);
  }
}
function resetScores() {
  scores = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0};
}
const nextButton = document.querySelector('#next-word');
function isRevealed(character, index) {
  return index === clueIndex || guesses.has(character);
}
function startWord() {
  stopTimer();
  const entry = rounds[roundIndex];
  phrase = entry.word;
  // Reveal a position, not every occurrence of the chosen character.
  const positions = [...phrase].map((c, i) => isFidel(c) ? i : -1).filter(i => i >= 0);
  clueIndex = phrase === 'ማሲንቆ' ? [...phrase].indexOf('ን') : positions[Math.floor(Math.random() * positions.length)];
  guesses = new Set();
  mistakes = 0;
  playing = true;
  setup.hidden = true;
  document.querySelector('#scoreboard').hidden = false;
  renderScores();
  game.hidden = false;
  document.querySelector('#finish').hidden = true;
  document.querySelector('#turn').textContent = `Team ${entry.team} · Round ${entry.round} of 5`;
  document.querySelector('#progress').textContent = `Word ${roundIndex + 1} of ${rounds.length}`;
  familySelect.selectedIndex = 0;
  buildKeyboard();
  status.className = '';
  status.textContent = '';
  render();
  familySelect.focus();
  startTimer();
}
function finishWord(won) {
  if (!playing) return;
  const timedOut = Date.now() >= deadline;
  if (timedOut) won = false;
  stopTimer();
  if (timedOut) document.querySelector('#countdown').textContent = '0';
  playing = false;
  if (won) scores[rounds[roundIndex].team]++;
  renderScores();
  if (!won) mistakes = maxMistakes;
  status.className = won ? 'win' : 'loss';
  status.textContent = won ? `Correct! ${phrase}` : `${timedOut ? "Time’s up! " : ""}The word was “${phrase}”.`;
  render();
  nextButton.focus();
}
nextButton.addEventListener('click', () => {
  if (playing) return;
  roundIndex++;
  if (roundIndex < rounds.length) startWord();
  else {
    game.hidden = true;
    renderScores();
    document.querySelector('#finish').hidden = false;
    document.querySelector('#restart').focus();
  }
});
document.querySelector('#solved').addEventListener('click', () => finishWord(true));
document.querySelector('#missed').addEventListener('click', () => finishWord(false));
document.querySelector('#restart').addEventListener('click', () => { roundIndex = 0; resetScores(); startWord(); });

const themeToggle = document.querySelector('#theme-toggle');
let preferences = {};
try { preferences = JSON.parse(localStorage.getItem('hangman-appearance')) || {}; } catch {}
let darkMode = typeof preferences?.dark === 'boolean' ? preferences.dark : window.matchMedia('(prefers-color-scheme: dark)').matches;
function applyAppearance() {
  document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
  const label = darkMode ? 'Switch to light mode' : 'Switch to dark mode';
  themeToggle.setAttribute('aria-label', label);
  themeToggle.title = label;
  document.querySelector('#sun-icon').toggleAttribute('hidden', !darkMode);
  document.querySelector('#moon-icon').toggleAttribute('hidden', darkMode);
}
themeToggle.addEventListener('click', () => {
  darkMode = !darkMode;
  applyAppearance();
  try { localStorage.setItem('hangman-appearance', JSON.stringify({dark: darkMode})); } catch {}
});
applyAppearance();
form.addEventListener('submit', event => {
  event.preventDefault();
  roundIndex = 0;
  resetScores();
  startWord();
});

function render() {
  nextButton.hidden = playing;
  nextButton.setAttribute('aria-label', roundIndex === rounds.length - 1 ? 'Finish game' : 'Next word');
  nextButton.title = roundIndex === rounds.length - 1 ? 'Finish game' : 'Next word';
  document.querySelector('#solved').hidden = !playing;
  document.querySelector('#missed').hidden = !playing;
  familySelect.disabled = !playing;
  phraseDisplay.replaceChildren();
  const accessibleWords = [];
  let position = 0;
  for (const word of phrase.split(' ')) {
    const group = document.createElement('span');
    group.className = 'word';
    const accessibleLetters = [];
    for (const character of word) {
      const isLetter = isFidel(character);
      const visible = !isLetter || isRevealed(character, position) || !playing;
      const tile = document.createElement('span');
      tile.className = 'letter' + (!isLetter ? ' punctuation' : '') + (!playing && isLetter && !isRevealed(character, position) ? ' revealed' : '');
      tile.textContent = visible ? character : '';
      tile.setAttribute('aria-hidden', 'true');
      accessibleLetters.push(visible ? character : 'blank');
      group.append(tile);
      position++;
    }
    accessibleWords.push(accessibleLetters.join(' '));
    phraseDisplay.append(group);
    position++; // Space between words.
  }
  phraseDisplay.setAttribute('aria-label', accessibleWords.join(', next word, '));
  document.querySelector('#remaining').textContent = maxMistakes - mistakes;
  const dots = document.querySelector('#chance-dots');
  dots.replaceChildren();
  for (let i = 0; i < maxMistakes; i++) {
    const dot = document.createElement('span');
    if (i >= maxMistakes - mistakes) dot.className = 'spent';
    dots.append(dot);
  }
  for (const button of keyboard.children) {
    const letter = button.textContent;
    button.disabled = guesses.has(letter) || !playing;
    button.className = 'key' + (guesses.has(letter) ? phrase.includes(letter) ? ' correct' : ' wrong' : '');
    button.setAttribute('aria-label', letter + (guesses.has(letter) ? phrase.includes(letter) ? ', in the phrase' : ', not in the phrase' : ''));
  }
}

function guess(letter) {
  if (!playing || !isFidel(letter) || guesses.has(letter)) return;
  if (Date.now() >= deadline) { tickTimer(); return; }
  guesses.add(letter);
  const correct = phrase.includes(letter);
  if (!correct) mistakes++;
  const won = [...phrase].every((character, index) => !isFidel(character) || isRevealed(character, index));
  if (won || mistakes >= maxMistakes) { finishWord(won); return; }
  status.textContent = correct ? `Good guess! ${letter} is in the word.` : `${letter} is not in the word. ${maxMistakes - mistakes} incorrect guesses left.`;
  render();
}

document.addEventListener('keydown', (event) => {
  if (!playing || event.ctrlKey || event.altKey || event.metaKey || event.repeat || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
  if (isFidel(event.key)) {
    event.preventDefault();
    guess(event.key);
  }
});
