const script = document.querySelector('#script');
const language = document.querySelector('#language');
const voice = document.querySelector('#voice');
const speed = document.querySelector('#speed');
const character = document.querySelector('#character');
const characterPitch = {natural: 1, warm: .82, bright: 1.2};
const play = document.querySelector('#play');
const status = document.querySelector('#status');
const wave = document.querySelector('.wave');
const engine = window.speechSynthesis;
const idleMessage = 'Uses the voices available in your browser.';
let voices = [];
let currentSpeech;

const draftKey = 'voicefold-draft';
const historyKey = 'voicefold-history';
const exportScript = document.querySelector('#export');
const draftState = document.querySelector('#draft-state');
const historyList = document.querySelector('#history-list');
let historyEntries = readStorage(historyKey, []);

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function renderHistory() {
  historyList.replaceChildren();
  document.querySelector('#history-empty').hidden = historyEntries.length > 0;
  for (const entry of historyEntries) {
    const item = document.createElement('li');
    const content = document.createElement('div');
    const title = document.createElement('p');
    const details = document.createElement('p');
    const reopen = document.createElement('button');
    title.className = 'history-title';
    title.textContent = entry.text;
    details.className = 'history-details';
    details.textContent = entry.languageLabel + ' · ' + entry.rate + '× · ' +
      new Date(entry.playedAt).toLocaleString(undefined, {dateStyle: 'medium', timeStyle: 'short'});
    reopen.type = 'button';
    reopen.className = 'text-button';
    reopen.textContent = 'Load script';
    reopen.addEventListener('click', () => {
      script.value = entry.text;
      language.value = entry.language;
      loadVoices();
      voice.value = [...voice.options].some(option => option.value === entry.voice) ? entry.voice : '';
      character.value = entry.character || 'natural';
      speed.value = entry.rate;
      speed.dispatchEvent(new Event('input'));
      script.dispatchEvent(new Event('input'));
      script.focus();
    });
    content.append(title, details);
    item.append(content, reopen);
    historyList.append(item);
  }
}

const samples = {
  'en-US': 'Every story starts with a single line. Give yourself a moment, take a breath, and see where the next sentence takes you.',
  'en-IN': 'Good morning. Today we are taking a short walk through the old city, where every street has a story of its own.',
  'hi-IN': 'नमस्ते! आज हम पुराने शहर की सैर करेंगे। यहाँ की हर गली की अपनी एक कहानी है।',
};

[12, 18, 34, 25, 51, 74, 46, 101, 138, 92, 158, 121, 74, 108, 65, 85, 43, 57, 29, 42, 20, 11].forEach((height, index) => {
  const bar = document.createElement('span');
  bar.style.setProperty('--height', height + 'px');
  bar.style.setProperty('--delay', -(index % 7) / 10 + 's');
  wave.append(bar);
});

function updateCount() {
  exportScript.disabled = !script.value.trim();
  document.querySelector('#count').textContent = script.value.length.toLocaleString() + ' / 5,000 characters';
}

function loadVoices() {
  if (!engine) return;
  const previous = voice.value;
  const prefix = language.value.split('-')[0];
  voices = engine.getVoices()
    .filter(item => item.lang.toLowerCase().split(/[-_]/)[0] === prefix)
    .sort((a, b) => Number(b.lang === language.value) - Number(a.lang === language.value));
  voice.replaceChildren(new Option(voices.length ? 'Automatic' : 'Browser default', ''));
  voices.forEach(item => voice.add(new Option(item.name + ' (' + item.lang + ')', item.voiceURI)));
  if (voices.some(item => item.voiceURI === previous)) voice.value = previous;
}

function showPlayback(active, message) {
  document.querySelector('#play-label').textContent = active ? 'Stop voiceover' : 'Play voiceover';
  document.querySelector('#play-icon').textContent = active ? '■' : '▶';
  wave.classList.toggle('playing', active);
  status.textContent = message;
}

script.addEventListener('input', () => {
  script.setCustomValidity('');
  updateCount();
  const saved = writeStorage(draftKey, script.value);
  draftState.textContent = saved && script.value ? 'Draft saved on this device' : '';
});
document.querySelector('#sample').addEventListener('click', () => {
  script.setRangeText(samples[language.value], script.value.length ? script.selectionStart : 0, script.value.length ? script.selectionEnd : 0, 'end');
  if (script.value.length > script.maxLength) script.value = script.value.slice(0, script.maxLength);
  script.dispatchEvent(new Event('input'));
  script.focus();
});
document.querySelector('#clear').addEventListener('click', () => {
  script.value = '';
  script.dispatchEvent(new Event('input'));
  script.focus();
});
speed.addEventListener('input', () => {
  document.querySelector('#speed-value').textContent = speed.value + '×';
});
language.addEventListener('change', loadVoices);

script.value = readStorage(draftKey, '');
updateCount();
if (script.value) draftState.textContent = 'Draft saved on this device';
renderHistory();

exportScript.addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([script.value], {type: 'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'voicefold-script.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

const navigationLinks = [...document.querySelectorAll('.nav a')];
function updateNavigation() {
  const current = navigationLinks.find(link => link.hash === location.hash) || navigationLinks[0];
  navigationLinks.forEach(link => {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange', updateNavigation);
updateNavigation();

if (engine && 'SpeechSynthesisUtterance' in window) {
  loadVoices();
  engine.addEventListener('voiceschanged', loadVoices);
} else {
  play.disabled = true;
  status.textContent = 'Speech playback is unavailable in this browser.';
}

document.querySelector('#studio').addEventListener('submit', event => {
  event.preventDefault();
  if (!engine || play.disabled) return;
  const text = script.value.trim();
  if (!text) {
    script.setCustomValidity('Enter a script to play.');
    script.reportValidity();
    return;
  }
  const speech = new SpeechSynthesisUtterance(text);
  const selected = voices.find(item => item.voiceURI === voice.value) || voices[0];
  speech.lang = selected?.lang || language.value;
  if (selected) speech.voice = selected;
  speech.rate = Number(speed.value);
  speech.pitch = characterPitch[character.value];
  const entry = {
    text,
    language: language.value,
    languageLabel: language.selectedOptions[0].textContent,
    voice: selected?.voiceURI || '',
    rate: speech.rate,
    character: character.value,
  };
  currentSpeech = speech;
  const finish = message => {
    if (currentSpeech !== speech) return;
    currentSpeech = undefined;
    play.type = 'submit';
    showPlayback(false, message);
  };
  speech.onstart = () => {
    if (currentSpeech !== speech) return;
    showPlayback(true, 'Playing your script…');
    entry.playedAt = Date.now();
    historyEntries = [entry, ...historyEntries].slice(0, 10);
    writeStorage(historyKey, historyEntries);
    renderHistory();
  };
  speech.onend = () => finish(idleMessage);
  speech.onerror = () => finish('Playback failed. Try a different voice or browser.');
  play.type = 'button';
  showPlayback(true, 'Starting playback…');
  engine.speak(speech);
});

play.addEventListener('click', event => {
  if (!currentSpeech) return;
  event.preventDefault();
  currentSpeech = undefined;
  engine.cancel();
  showPlayback(false, idleMessage);
  play.type = 'submit';
});
