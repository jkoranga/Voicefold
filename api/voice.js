const PROVIDER = 'https://api.elevenlabs.io/v1';
const MAX_BODY = 4_000_000;
const MAX_SAMPLE = 3_500_000;

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({error: 'Use POST.'});
  }

  const key = req.headers['x-voice-provider-key'];
  if (typeof key !== 'string' || !/^[a-zA-Z0-9_-]{16,256}$/.test(key)) {
    return res.status(401).json({error: 'Enter your ElevenLabs API key.'});
  }

  try {
    let endpoint;
    let options;
    if ((req.headers['content-type'] || '').startsWith('multipart/form-data;')) {
      const chunks = [];
      let length = 0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > MAX_BODY) return res.status(413).json({error: 'The sample is too large.'});
        chunks.push(chunk);
      }
      const submitted = await new Response(Buffer.concat(chunks), {
        headers: {'Content-Type': req.headers['content-type']},
      }).formData();
      const sample = submitted.get('sample');
      const name = submitted.get('name');
      if (submitted.get('consent') !== 'yes' || typeof name !== 'string' ||
          !name.trim() || name.length > 80 || !sample?.size || sample.size > MAX_SAMPLE ||
          !/\.(mp3|wav|m4a|webm)$/i.test(sample.name || '')) {
        return res.status(400).json({error: 'Add a name, confirm permission, and upload an MP3, WAV, M4A, or WebM sample under 3.5 MB.'});
      }
      const data = new FormData();
      data.set('name', name.trim());
      data.append('files', sample, sample.name);
      endpoint = '/voices/add';
      options = {body: data};
    } else {
      const {voiceId, text, language, rate} = req.body || {};
      if (typeof voiceId !== 'string' || !/^[a-zA-Z0-9]{8,64}$/.test(voiceId) ||
          typeof text !== 'string' || !text.trim() || text.length > 5000 ||
          !['en', 'hi'].includes(language) || !Number.isFinite(rate) || rate < .7 || rate > 1.2) {
        return res.status(400).json({error: 'Check the voice, script, language, and speaking speed.'});
      }
      endpoint = '/text-to-speech/' + voiceId + '?output_format=mp3_44100_128';
      options = {
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({text, model_id: 'eleven_multilingual_v2', language_code: language, voice_settings: {speed: rate}}),
      };
    }

    const response = await fetch(PROVIDER + endpoint, {
      method: 'POST',
      ...options,
      headers: {...options.headers, 'xi-api-key': key},
      signal: AbortSignal.timeout(45000),
    });
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        return res.status(response.status).json({error: 'Check your API key, permissions, and ElevenLabs plan.'});
      }
      if (response.status === 429) return res.status(429).json({error: 'ElevenLabs rate limit reached. Try again shortly.'});
      return res.status(422).json({error: 'ElevenLabs could not process this request. Check the sample or voice and your account quota.'});
    }

    if (endpoint === '/voices/add') {
      const result = await response.json();
      if (!result.voice_id) return res.status(502).json({error: 'ElevenLabs did not return a voice ID.'});
      return res.json({voiceId: result.voice_id, requiresVerification: Boolean(result.requires_verification)});
    }
    res.setHeader('Content-Type', 'audio/mpeg');
    return res.send(Buffer.from(await response.arrayBuffer()));
  } catch {
    return res.status(502).json({error: 'Could not complete the request. Check the sample or try again.'});
  }
};
