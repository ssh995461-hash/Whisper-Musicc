# Whisper Music

A responsive music-discovery web app built with React + Vite.

## YouTube playback (current integration)

- When `VITE_YOUTUBE_API_KEY` is configured, search YouTube's Music video category first for matching songs and artists.
- Display YouTube's returned video title, channel name (clearly labelled as a channel, not guaranteed artist metadata), and the best available video thumbnail.
- Play selected videos inside Whisper using YouTube's official embedded player.
- Keep YouTube's own player controls and branding visible.
- Link listeners to the matching YouTube Music search.

### Configure YouTube search

1. In a Google Cloud project, enable **YouTube Data API v3**.
2. Create an API key for that project.
3. Restrict the key to the YouTube Data API v3 and to the web origins where Whisper runs (HTTP referrer restrictions).
4. Add this Vite environment variable in StackBlitz's environment/secrets settings, or in a local `.env` file:

```env
VITE_YOUTUBE_API_KEY=YOUR_RESTRICTED_YOUTUBE_DATA_API_KEY
```

5. Restart the Vite dev server and refresh Whisper.

Without a YouTube API key, Whisper continues to use its existing Audius catalogue fallback. The key is used by the browser for public video search, so it is visible in client-side requests. Restrict it in Google Cloud; never use a service-account secret or private credential here. YouTube search requires API quota. The embedded player can only play videos that are available for embedding and in the viewer's region. Some uploads may be blocked, removed, age-restricted, or unavailable.

**Important:** This is YouTube video playback, not a YouTube Music SDK. YouTube Music does not provide a public API that transfers Premium entitlements or lets Whisper stream its catalogue as native audio. Attribution does not grant streaming rights. Keep the official YouTube player visible and unmodified, and do not extract its audio, hide its controls, or re-host its content.

Official documentation:
- YouTube IFrame Player API: https://developers.google.com/youtube/iframe_api_reference
- YouTube Data API search: https://developers.google.com/youtube/v3/docs/search/list
- Embedded player requirements: https://developers.google.com/youtube/terms/required-minimum-functionality

## Other existing features

- Like songs, create playlists, and discover music by mood.
- Existing Apple Music MusicKit integration remains available if separately configured.

## Legacy Apple Music setup

Full-track playback through Apple's official MusicKit on the Web requires a developer token, MusicKit configuration, listener authorization, and an eligible active Apple Music subscription.

Add the public developer token as:

```env
VITE_APPLE_MUSIC_DEVELOPER_TOKEN=YOUR_SIGNED_APPLE_MUSIC_DEVELOPER_TOKEN
```

Never put the MusicKit private key (.p8) or its signing secret in browser code or commit it to GitHub. Review Apple's current developer agreement before adding monetization.

Official documentation:
- https://developer.apple.com/musickit/
- https://developer.apple.com/documentation/applemusicapi/generating-developer-tokens

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

This is a web app starter. Whisper user accounts, cloud-synced playlists, a production backend, and native Android/iOS packaging require additional work.


## FLOW AI assistant

WHISPER includes a chat panel called **Flow**. It can answer general questions and suggest music based on a mood, artist, or listening request. The browser calls the serverless endpoint at `/api/flow`; the AI credential stays on the server and is never bundled into the frontend.

### Deploy and connect Flow

1. Import this GitHub repository into Vercel and deploy it as a Vite project.
2. In Vercel, open **Project Settings → Environment Variables**.
3. Add `OPENAI_API_KEY` with an API key created in the OpenAI Platform. Do not put this key in a `VITE_*` variable, source file, or GitHub commit.
4. Optionally add `FLOW_MODEL` to choose a model available to your API project. The default is `gpt-6.3-astra` (choose a model enabled for your API project).
5. Redeploy after adding the environment variable. Open the deployed WHISPER site and tap **Ask Flow**.

The OpenAI API is a separate service from a ChatGPT subscription and may incur usage charges. Get a parent or guardian's permission before creating or using an API account if you are under 18, and set a low usage budget. Flow's responses can be inaccurate; verify important information.

For local development, use Vercel's local development command so the `/api/flow` serverless function is available; plain `vite` alone only serves the frontend.


## CREATE upload studio (current stage)

The Create tab lets a listener enter a title and creator name, choose an audio or video file, preview it, confirm they have the right to share it, and add it to the current browser session's local catalogue. Local audio can play in the app; local video can be previewed in the player. A local upload can appear in search on the same device while this page remains open.

**Community-wide publishing is not enabled yet.** The current implementation does not upload files to a server or share them with other listeners. Before enabling public sharing, Whisper needs authenticated user accounts, durable object storage, a database for track metadata, file-size/type limits, abuse reporting and copyright takedown/moderation. Only content the uploader owns or is authorized to distribute should be approved for public playback.


## Google Play Android release preparation

The repository now includes a Capacitor app configuration, an in-app link to `/privacy.html`, a draft privacy-policy page, and a GitHub Actions workflow at `.github/workflows/android-release.yml`.

### Before producing a Play Store AAB

1. Deploy the site so `https://YOUR-APP-DOMAIN/privacy.html` is publicly accessible over HTTPS. Replace the publisher-contact placeholder in `public/privacy.html` with a monitored support/privacy email, and review every statement against the final app and every enabled provider.
2. Have the adult who will legally own and publish the app create/manage the Google Play Console account. Google requires Play Console account holders to be at least 18.
3. Have that account owner create and securely preserve an Android upload keystore. Never commit the keystore or send its passwords in chat.
4. In the GitHub repository's Actions secrets, configure `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD`. Then run the **Android release** workflow from the Actions tab. It is configured to build a signed release AAB and upload it as a workflow artifact.
5. Before Play submission, verify that the generated Android project targets API 36 or higher, test the release on real Android devices, and review all Play Console declarations (Data safety, content rating, target audience, ads, app access, and privacy policy).

For personal Play Console accounts created after 13 November 2023, Google currently requires a closed test with at least 12 testers opted in continuously for 14 days before applying for production access.

**Important:** This is release scaffolding, not a completed or verified Play Store build. The Android workflow has not yet been run, the AAB has not been produced or tested, and the privacy policy still needs a real publisher contact and final verification. The app's Create uploads are local-only; do not advertise public uploads. Music rights and each provider's current terms must be cleared before distribution.
