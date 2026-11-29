(() => {
  const form = document.querySelector('#google-form');
  const audio = document.querySelector('#google-audio');
  const download = document.querySelector('#google-download');
  const message = document.querySelector('#google-status');
  const sample = 'नमस्ते! यह वॉइसफोल्ड की हिंदी आवाज़ का एक नमूना है।';
  let audioUrl;

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = event.submitter?.value === 'sample' ? sample : script.value.trim();
    if (!text) {
      message.textContent = 'Enter a script in the Studio first.';
      script.focus();
      return;
    }
    if (new TextEncoder().encode(text).length > 5000) {
      message.textContent = 'This script exceeds Google’s 5,000-byte limit. Generate it in shorter sections.';
      return;
    }
    const buttons = [...form.querySelectorAll('button')];
    buttons.forEach(button => { button.disabled = true; });
    message.textContent = 'Generating Hindi audio…';
    try {
      const token = document.querySelector('#google-token').value.trim();
      const response = await fetch('/api/google-tts', {
        method: 'POST',
        headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'},
        body: JSON.stringify({
          projectId: document.querySelector('#google-project').value.trim(),
          voice: document.querySelector('#google-voice').value,
          text,
        }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'The Google TTS service is unavailable.');
      }
      const blob = await response.blob();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioUrl = URL.createObjectURL(blob);
      audio.src = audioUrl;
      download.href = audioUrl;
      audio.hidden = false;
      download.hidden = false;
      message.textContent = 'Your Hindi audio is ready to play or download.';
    } catch (error) {
      message.textContent = error.message;
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  });
})();
