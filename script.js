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
const turnDurationMs = 40000;
let turnDeadline = 0;
let turnTimer = null;
const turnClock = document.createElement('div');
turnClock.id = 'turn-clock';
turnClock.setAttribute('role', 'timer');
turnClock.setAttribute('aria-label', 'Time remaining this turn');
turnClock.style.cssText = 'font-size:48px;font-weight:700;text-align:center;font-variant-numeric:tabular-nums;color:var(--green);padding:12px;margin:8px 0;border:2px solid currentColor;border-radius:14px';
document.querySelector('#turn').before(turnClock);
function stopTurnTimer() {
  clearInterval(turnTimer);
  turnTimer = null;
}
function updateTurnClock() {
  const seconds = Math.max(0, Math.ceil((turnDeadline - Date.now()) / 1000));
  turnClock.textContent = `⏱ ${seconds} seconds`;
  turnClock.style.color = seconds <= 10 ? '#d85a44' : 'var(--green)';
  if (playing && seconds === 0) finishWord(false);
}
function beginTurnTimer() {
  stopTurnTimer();
  turnDeadline = Date.now() + turnDurationMs;
  updateTurnClock();
  turnTimer = setInterval(updateTurnClock, 100);
}
document.addEventListener('visibilitychange', () => {
  if (playing) updateTurnClock();
});

// Approved host word lists. Teams take turns in numerical order.
const teamWords = {
  2: ['አክሱም', 'ሳምቡሳ', 'ጥምቀት', 'ተራራ', 'እስክስታ'],
  1: ['ማሲንቆ', 'ፏፏቴ', 'በርበሬ', 'ላሊበላ', 'መስቀል'],
  3: ['ኮረብታ', 'ቴዎድሮስ', 'መዝሙር', 'ሽመና', 'እንጀራ'],
  4: ['እጣን', 'ውዝዋዜ', 'ውቅያኖስ', 'አምባሻ', 'ሳንቲም'],
  5: ['ምስር', 'እንቁጣጣሽ', 'ሐረር', 'ክራር', 'ሐውልት']
};

const wordCategories = {
  "አክሱም": "History",
  "ሳምቡሳ": "Food",
  "ጥምቀት": "Culture",
  "ተራራ": "Landscape",
  "እስክስታ": "Dance & Music",
  "ማሲንቆ": "Dance & Music",
  "ፏፏቴ": "Landscape",
  "በርበሬ": "Food",
  "ላሊበላ": "History",
  "መስቀል": "Culture",
  "ኮረብታ": "Landscape",
  "ቴዎድሮስ": "History",
  "መዝሙር": "Dance & Music",
  "ሽመና": "Culture",
  "እንጀራ": "Food",
  "እጣን": "Culture",
  "ውዝዋዜ": "Dance & Music",
  "ውቅያኖስ": "Landscape",
  "አምባሻ": "Food",
  "ሳንቲም": "Culture",
  "ምስር": "Food",
  "እንቁጣጣሽ": "Culture",
  "ሐረር": "History",
  "ክራር": "Dance & Music",
  "ሐውልት": "History"
};
const teamOrder = [1, 2, 3, 4, 5];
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
  stopTurnTimer();
  const entry = rounds[roundIndex];
  phrase = entry.word;
  const hint = document.querySelector('#category-hint');
  if (hint) hint.textContent = `Hint: ${wordCategories[phrase]}`;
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
  beginTurnTimer();
}
function finishWord(won) {
  if (!playing) return;
  const timedOut = Date.now() >= turnDeadline;
  if (timedOut) won = false;
  stopTurnTimer();
  playing = false;
  updateTurnClock();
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
const colorPicker = document.querySelector('#hangman-color');
const faceSelect = document.querySelector('#face-select');
const faceFile = document.querySelector('#face-file');
const imageStatus = document.querySelector('#face-image-status');
const facePreview = document.querySelector('#face-preview');
let faceImageUrl = '';
let imageLoadVersion = 0;
const faces = {
  none: '',
  smile: '<path d="M147 60 v2 M163 60 v2 M145 70 Q155 82 165 70"/>',
  wink: '<path d="M144 61 l6 2 M162 60 v2 M146 71 Q156 80 165 69"/>',
  surprised: '<circle cx="147" cy="61" r="2"/><circle cx="163" cy="61" r="2"/><ellipse cx="155" cy="74" rx="4" ry="5"/>',
  cool: '<path d="M137 59 H173 M141 59 v7 h10 v-7 M159 59 v7 h10 v-7 M151 62 h8 M148 74 Q155 79 163 72"/>',
  tongue: '<path d="M146 59 v3 M164 59 v3 M144 69 Q155 76 167 69 M154 73 v5 Q159 84 163 78 v-6 M159 75 v3"/>'
};
const faceDrawing = document.createElementNS('http://www.w3.org/2000/svg', 'g');
faceDrawing.classList.add('face');
document.querySelector('.person').append(faceDrawing);
let preferences = {};
try { preferences = JSON.parse(localStorage.getItem('hangman-appearance')) || {}; } catch { /* Storage may be unavailable for local files. */ }
if (!preferences || typeof preferences !== 'object') preferences = {};
let darkMode = typeof preferences.dark === 'boolean' ? preferences.dark : window.matchMedia('(prefers-color-scheme: dark)').matches;
if (/^#[0-9a-f]{6}$/i.test(preferences.color)) colorPicker.value = preferences.color;
if (Object.hasOwn(faces, preferences.face)) faceSelect.value = preferences.face;

function updateFace() {
  faceDrawing.innerHTML = faces[faceSelect.value] || '';
  if (faceSelect.value === 'image' && faceImageUrl) {
    const clip = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
    clip.setAttribute('id', 'face-image-clip');
    clip.setAttribute('clipPathUnits', 'userSpaceOnUse');
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '155');
    circle.setAttribute('cy', '66');
    circle.setAttribute('r', '18');
    clip.append(circle);
    faceDrawing.append(clip);
    const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
    image.setAttribute('href', faceImageUrl);
    image.setAttribute('x', '137');
    image.setAttribute('y', '48');
    image.setAttribute('width', '36');
    image.setAttribute('height', '36');
    image.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    image.setAttribute('clip-path', 'url(#face-image-clip)');
    faceDrawing.append(image);
  }
  faceDrawing.toggleAttribute('hidden', faceSelect.value === 'none');
}

function applyAppearance() {
  document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
  document.documentElement.style.setProperty('--hangman-color', colorPicker.value);
  const themeAction = darkMode ? 'Switch to light mode' : 'Switch to dark mode';
  themeToggle.setAttribute('aria-label', themeAction);
  themeToggle.title = themeAction;
  document.querySelector('#sun-icon').toggleAttribute('hidden', !darkMode);
  document.querySelector('#moon-icon').toggleAttribute('hidden', darkMode);
  updateFace();
}

function saveAppearance() {
  applyAppearance();
  try { localStorage.setItem('hangman-appearance', JSON.stringify({ dark: darkMode, color: colorPicker.value, face: faceSelect.value })); } catch { /* Keep controls working without storage. */ }
}

themeToggle.addEventListener('click', () => { darkMode = !darkMode; saveAppearance(); });
colorPicker.addEventListener('input', saveAppearance);
faceSelect.addEventListener('change', () => {
  document.querySelector('#face-upload').hidden = faceSelect.value !== 'image';
  document.querySelector('#form-error').textContent = '';
  saveAppearance();
});

function clearFaceImage() {
  if (faceImageUrl) URL.revokeObjectURL(faceImageUrl);
  faceImageUrl = '';
  facePreview.removeAttribute('src');
  document.querySelector('#face-preview-row').hidden = true;
  updateFace();
}

faceFile.addEventListener('change', async () => {
  const version = ++imageLoadVersion;
  const file = faceFile.files[0];
  clearFaceImage();
  imageStatus.textContent = '';
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    imageStatus.textContent = 'Choose a JPG, PNG, WebP, or GIF image no larger than 5 MB.';
    faceFile.value = '';
    return;
  }
  const url = URL.createObjectURL(file);
  imageStatus.textContent = 'Loading your face image...';
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (version !== imageLoadVersion) { URL.revokeObjectURL(url); return; }
    faceImageUrl = url;
    facePreview.src = url;
    document.querySelector('#face-preview-row').hidden = false;
    imageStatus.textContent = 'Your face image is ready!';
    document.querySelector('#form-error').textContent = '';
    updateFace();
  } catch {
    URL.revokeObjectURL(url);
    if (version !== imageLoadVersion) return;
    imageStatus.textContent = 'This image could not be opened. Please choose another image.';
    faceFile.value = '';
  }
});

document.querySelector('#remove-face').addEventListener('click', () => {
  imageLoadVersion++;
  clearFaceImage();
  faceFile.value = '';
  imageStatus.textContent = 'Image removed. Choose another image or a different face style.';
});
applyAppearance();

form.addEventListener('submit', event => {
  event.preventDefault();
  if (faceSelect.value === 'image' && !faceImageUrl) {
    document.querySelector('#form-error').textContent = 'Choose a face image and wait for its preview, or select a different face style.';
    faceFile.focus();
    return;
  }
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
  updateFace();
  document.querySelector('#drawing-title').textContent = `Stick figure sinking: ${mistakes} of ${maxMistakes} incorrect guesses`;
  document.querySelector('#sinking-figure').style.transform = `translateY(${(mistakes / maxMistakes) * 156}px)`;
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
  if (Date.now() >= turnDeadline) { finishWord(false); return; }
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
