const cloneForm = document.querySelector('#clone-form');
const savedClone = document.querySelector('#saved-clone');
const createClone = document.querySelector('#create-clone');
const generateClone = document.querySelector('#generate-clone');
const cloneStatus = document.querySelector('#clone-status');
const cloneAudio = document.querySelector('#clone-audio');
const cloneDownload = document.querySelector('#clone-download');
const keyInput = document.querySelector('#provider-key');
const cloneStorage = 'voicefold-clones';
let savedClones = readStorage(cloneStorage, []);
let audioUrl;

function updateClones(selectedId) {
  savedClone.replaceChildren(new Option('Choose a saved clone', ''));
  savedClones.forEach(item => savedClone.add(new Option(item.name, item.voiceId)));
  savedClone.value = selectedId || '';
  generateClone.disabled = !savedClone.value;
}
updateClones(savedClones[0]?.voiceId);

savedClone.addEventListener('change', () => {
  generateClone.disabled = !savedClone.value;
});

async function requestVoice(body, isJson = false) {
  const key = keyInput.value.trim();
  if (!key) {
    keyInput.focus();
    throw new Error('Enter your ElevenLabs API key.');
  }
  const headers = {'x-voice-provider-key': key};
  if (isJson) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/voice', {method: 'POST', headers, body});
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || 'The voice service is unavailable.');
  }
  return response;
}

cloneForm.addEventListener('submit', async event => {
  event.preventDefault();
  const sample = document.querySelector('#clone-sample').files[0];
  const name = document.querySelector('#clone-name').value.trim();
  if (!name || !sample || sample.size > 3_500_000 || !document.querySelector('#clone-consent').checked) {
    cloneStatus.textContent = 'Enter a voice name, choose a sample under 3.5 MB, and confirm permission.';
    return;
  }
  const body = new FormData();
  body.set('name', name);
  body.set('sample', sample);
  body.set('consent', 'yes');
  createClone.disabled = true;
  cloneStatus.textContent = 'Creating your voice clone…';
  try {
    const result = await (await requestVoice(body)).json();
    savedClones = [{name, voiceId: result.voiceId}, ...savedClones];
    const saved = writeStorage(cloneStorage, savedClones);
    updateClones(result.voiceId);
    cloneForm.reset();
    cloneStatus.textContent = result.requiresVerification
      ? 'Clone created. Complete voice verification in ElevenLabs before generating audio.'
      : saved ? 'Voice clone created and saved on this device.' : 'Voice clone created for this session.';
  } catch (error) {
    cloneStatus.textContent = error.message;
  } finally {
    createClone.disabled = false;
  }
});

generateClone.addEventListener('click', async () => {
  const text = script.value.trim();
  if (!text) {
    cloneStatus.textContent = 'Enter a script in the studio first.';
    script.focus();
    return;
  }
  const body = JSON.stringify({
    voiceId: savedClone.value,
    text,
    language: language.value.split('-')[0],
    rate: Math.max(.7, Math.min(1.2, Number(speed.value))),
  });
  savedClone.disabled = true;
  generateClone.disabled = true;
  cloneStatus.textContent = 'Generating your MP3…';
  try {
    const audio = await (await requestVoice(body, true)).blob();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = URL.createObjectURL(audio);
    cloneAudio.src = audioUrl;
    cloneDownload.href = audioUrl;
    cloneAudio.hidden = false;
    cloneDownload.hidden = false;
    cloneStatus.textContent = 'Your voiceover is ready to play or download.';
  } catch (error) {
    cloneStatus.textContent = error.message;
  } finally {
    savedClone.disabled = false;
    generateClone.disabled = !savedClone.value;
  }
});
