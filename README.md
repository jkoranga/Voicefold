# Voicefold

Voicefold is a static text-to-speech dashboard. It uses the voices exposed by the browser and supports Hindi, US English, and Indian English when the device provides compatible voices.

## Run locally

Run `python3 -m http.server 8000` in the project directory and open `http://localhost:8000`. Try a sample and play it in a browser with speech synthesis support.

## Deploy to Vercel

1. Add the project files to the top level of your GitHub repository.
2. Import the repository in Vercel and choose **Other** as the framework preset.
3. Leave build and output overrides disabled, then deploy.

The project has no build step. Browser playback needs no API key. Drafts and playback history are stored in the current browser. The download button exports the script as a text file. Browser playback uses device voices. Cloned voiceovers can be exported as MP3.

## Voice characters and cloning

The Studio offers Natural, Warm narrator, and Bright presenter pitch presets for browser voices. Use **Voice cloning** with your own scoped ElevenLabs API key and an authorized recording. The key is used for requests and is not saved by Voicefold. ElevenLabs stores the clone in your account, and Voicefold saves its name and ID in your browser.

Select the saved clone and generate an MP3 from the current Studio script. This uses the text and language from Studio and a speaking speed within the provider's supported range. An eligible ElevenLabs plan is required. ElevenLabs may require verification and applies its own usage limits and billing.

The clone API runs on Vercel. Use Vercel Dev for local API testing. A plain static server only runs the browser TTS workflow.

## Google Hindi TTS

In Google Cloud, create a project, link billing, and enable Cloud Text-to-Speech. Open Google Cloud Shell and run `gcloud auth print-access-token`. Enter your project ID and short-lived access token in **Google Hindi voices**. Choose a voice, generate a sample or use the current Studio script, then play or download the MP3. Voicefold forwards the token to Google and does not store it. Each request supports up to 5,000 UTF-8 bytes, and synthesis consumes the selected voice's Google Cloud quota.
