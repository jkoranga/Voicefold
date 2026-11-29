const voices = new Set([
  'hi-IN-Standard-A', 'hi-IN-Standard-B', 'hi-IN-Standard-C', 'hi-IN-Standard-D',
  'hi-IN-Chirp3-HD-Achernar', 'hi-IN-Chirp3-HD-Charon',
]);

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({error: 'Use POST.'});
  }

  const authorization = req.headers.authorization;
  const {projectId, voice, text} = req.body || {};
  if (typeof authorization !== 'string' || !/^Bearer [A-Za-z0-9._~+/-]{20,4096}={0,2}$/.test(authorization)) {
    return res.status(401).json({error: 'Enter a Google Cloud access token.'});
  }
  if (typeof projectId !== 'string' || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId)) {
    return res.status(400).json({error: 'Enter your Google Cloud project ID.'});
  }
  if (!voices.has(voice) || typeof text !== 'string' || !text.trim() || Buffer.byteLength(text, 'utf8') > 5000) {
    return res.status(400).json({error: 'Select a Hindi voice and enter a script of up to 5,000 UTF-8 bytes.'});
  }

  try {
    const upstream = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
      method: 'POST',
      headers: {
        Authorization: authorization,
        'x-goog-user-project': projectId,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: {text},
        voice: {languageCode: 'hi-IN', name: voice},
        audioConfig: {audioEncoding: 'MP3'},
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (upstream.status === 401) return res.status(401).json({error: 'Google rejected the token. Generate a fresh one in Cloud Shell.'});
    if (upstream.status === 403) return res.status(403).json({error: 'Check that billing and Cloud Text-to-Speech are enabled and your Google account can use this project.'});
    if (upstream.status === 429) return res.status(429).json({error: 'Google’s usage limit was reached. Check your project quotas.'});
    if (!upstream.ok) return res.status(502).json({error: 'Google could not generate this voiceover.'});
    const {audioContent} = await upstream.json();
    if (typeof audioContent !== 'string' || !audioContent.length) {
      return res.status(502).json({error: 'Google returned no audio.'});
    }
    res.setHeader('Content-Type', 'audio/mpeg');
    return res.send(Buffer.from(audioContent, 'base64'));
  } catch {
    return res.status(502).json({error: 'Could not reach Google Text-to-Speech. Try again.'});
  }
};
