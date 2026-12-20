# Whisper Music

A responsive music-discovery web app built with React + Vite.

## Features
- Search the Apple Music catalogue when MusicKit is configured
- Connect an Apple Music subscriber account
- Play full Apple Music tracks inside Whisper for eligible subscribers
- Play short catalogue previews when MusicKit is not configured
- Like songs, create playlists, and discover music by mood

## Apple Music setup

Full-track playback is provided by Apple's official MusicKit on the Web. It requires:
- An Apple Music developer token created by the app's Apple Developer account holder.
- MusicKit on the Web enabled and configured for Whisper.
- Each listener to authorize their own Apple Music account.
- An active Apple Music subscription for full-song playback.

Add the public developer token to the Vite environment as:

```env
VITE_APPLE_MUSIC_DEVELOPER_TOKEN=YOUR_SIGNED_APPLE_MUSIC_DEVELOPER_TOKEN
```

Restart the Vite dev server after setting the variable. Never put the MusicKit private key (.p8) or its signing secret in browser code or commit it to GitHub. The developer token must be generated and signed securely by the account holder or a backend service.

If no developer token is configured, Whisper continues to use the limited iTunes preview catalogue. Search Apple Music tracks after MusicKit has initialized, then press **Connect Apple Music** and authorize your account before playing a full track.

## Important Apple Music requirements

- Full playback is available only to listeners with an eligible active Apple Music subscription.
- Users must start playback themselves and retain standard playback controls.
- MusicKit content must be rendered through Apple's MusicKit player; do not download or re-host Apple Music tracks.
- Apple's MusicKit terms restrict monetizing access to Apple Music through the integration. Review Apple's current developer agreement before adding ads, paid access, or other monetization.

Official documentation:
- https://developer.apple.com/musickit/
- https://js-cdn.music.apple.com/musickit/v3/docs/iframe.html?path=%2Fstory%2Fget-started--page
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

This is a web app starter. A native Android/iOS app, Whisper user accounts, cloud-synced playlists, and server-side token generation require additional backend and app packaging work.
