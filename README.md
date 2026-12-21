# LENSA Live

[Open LENSA Live](https://reezal87.github.io/lensa-live/)

An English-language PWA for live, on-device observation of face, body and voice. No analysis backend, telemetry, media uploads or server-side session database. Recording is off by default. Only application and model files are cached; session statistics and optional recordings stay in memory until exported, discarded or cleared.

## Features and limits

- Rear/front camera, camera-only or microphone-only input.
- MediaPipe Face Landmarker: 478 landmarks when returned by the model, eye aspect ratio (EAR), blink candidates, lip opening and 2D head tilt. Tap a face to select a target; no identity recognition.
- Optional Pose Landmarker Lite: body skeleton and shoulder tilt when the nose position matches the selected face.
- Digital audio level in RMS dBFS and filtered autocorrelation pitch at 65–450 Hz. No speaker separation.
- Four heuristic indices with a 15-second warm-up and cumulative session baseline: editorial delivery confidence, vocal stability, audio continuity as a fluency proxy, and facial geometry deviation. These are not validated psychological assessments and do not determine lying, emotions or intent.
- PNG screenshots with video and measurements; optional recordings with graphs and original audio where canvas capture is supported, otherwise original video. MP4 or WebM is selected using actual browser support.
- English CSV headers, JSON caveats and event markers, and printable reports that can be saved as PDF.
- Pause and backgrounding stop inputs. End session clears temporary session data. Optional recordings are limited to approximately 3 minutes or 64 MB; active session time is limited to 30 minutes. Files deliberately saved by the user remain in their chosen location.

Transcription, subtitles, words per minute and speaker separation are not implemented. Missing measurements show N/A. Audio activity uses energy and is affected by noise; a pause does not establish hesitation. Visual baselines reset when the target changes. Audio baselines describe the mixed session audio.

## Run and verify

The app is buildless; `dist/` is the static site. HTTPS or localhost is required for media capture and service workers.

```sh
python3 scripts/prepare-assets.py
node --check dist/app.mjs
node --check dist/capture.mjs
node --check dist/sw.js
node checks/metrics.test.mjs
node checks/capture.test.mjs
node checks/github-pages.test.mjs
python3 -m http.server --directory dist 8080
```

MediaPipe Web is pinned to `0.10.22-rc.20250304`. Runtime assets are self-hosted. Models are downloaded from Google's official MediaPipe model storage and verified against `checks/assets.sha256.json` before deployment. Application/model requests are ordinary asset downloads; no session media is sent to GitHub or Google for analysis. Hosting providers may retain ordinary access logs.

## Deployment

GitHub Pages uses **Settings → Pages → Source: GitHub Actions**. `.github/workflows/pages.yml` validates JavaScript and measurements, prepares checksum-pinned models/runtime, and publishes `dist/`. Pushes to `main` publish automatically. The application supports project subpaths such as `/lensa-live/`; cache clearing is limited to this app's scope.

## Version 0.3 (English interface)

The interface, accessibility labels, permission diagnostics, notifications, screenshot/recording overlays, exports and reports use English. The HTML and PWA manifest declare English. A new service-worker cache version replaces the previous interface after the browser updates and reloads it.

Camera preview starts without waiting for analysis models or AudioContext. Manual preview/audio buttons support browser autoplay restrictions. Permission denials are not retried automatically; a camera-only option is available. Unit tests verify startup while models/autoplay are pending and cleanup on pause/end.

Browser UI and deployment can be checked remotely. Real iPhone/Android camera, microphone, model performance, installation and offline operation still require testing on the target device. No API keys, credentials, user recordings or session datasets are included in this repository.

## Version 0.4: device video and iris geometry

Select **Analysis source → Analyse video from device**, choose a downloaded video, wait for metadata/models and tap **Start analysis**. No upload endpoint or camera/microphone permission is involved. A temporary blob URL references the file; the app does not read it into a whole-file JavaScript buffer or save it in IndexedDB, localStorage or Cache Storage. End session/page exit revokes the URL, closes the audio graph and clears temporary results. The original video is never deleted.

This version imposes a 250 MB / 30-minute clip limit as an application resource guard, not a guarantee of phone performance. Codec support depends on the browser; MP4 H.264/AAC is recommended. Analysis proceeds at normal playback speed with no seeking. Keep the app in the foreground. Pause retains the selected video and results; End releases them. File audio is routed through Web Audio for measurements and original playback; unsupported or blocked audio analysis is marked unavailable. Silent/absent audio does not produce a fabricated pitch. Recording remains a live-mode feature; device videos support screenshots, CSV/JSON and printable report exports.

Timestamps use video position, not wall-clock time. Stalled playback and insufficiently decoded frames do not create repeated samples. Sample intervals may be longer than 0.5 seconds on slow devices. Baselines accumulate over analysed samples; earlier scores are not retrospectively rescored with future data. Exports identify video time and partial/completed playback; completed playback does not guarantee successful detection in every frame. JSON schema is `lensa-live/2`; CSV appends iris offsets and source/time/playback-status columns. File names are displayed as text on the device and are not included in reports or uploads.

The two iris centres are highlighted when 478 landmarks and sufficiently open eyes are available. Iris horizontal/vertical offsets are the mean of both iris centres relative to their eye-corner midpoints, expressed as a percentage of eye width. The calculation follows each eye axis, reducing in-plane head-tilt effects; head pose, glasses, lighting and model error can still affect it. This is not pupil diameter, calibrated gaze or eye contact, and is not used in the heuristic scores or to infer personality, deception, secrecy or guilt. Missing/closed-eye data stays N/A.

`node checks/local-video.test.mjs` covers limits, media-time sampling, audio measurement routing, pause/resume, stalled/decode gaps, completion/partial exports, resource cancellation/cleanup and iris-coordinate transformations. Physical iPhone/Android video/audio and model performance still need device testing.
