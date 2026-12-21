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

## Version 0.5: preliminary media authenticity review

The **Authenticity** tab accepts local images (20 MB / 40 MP guard) and videos (250 MB / 30-minute guard). It is a separate review from delivery analysis; end the delivery session first. No image/video/file-name upload is implemented. Media is held through temporary object URLs and preview canvases; Clear review/page exit releases them, results and the model worker. Downloaded application/model assets may remain in normal browser caches.

The optional model is [onnx-community/Deep-Fake-Detector-v2-Model-ONNX](https://huggingface.co/onnx-community/Deep-Fake-Detector-v2-Model-ONNX), revision `4ea3d66dfb1bedca29727c6a0c6fa061d5f3f9c9`, uint8 `model_quantized.onnx`. Assets are self-hosted after a checksum-pinned build with ONNX Runtime Web 1.22.0. `scripts/prepare-auth-assets.py` installs runtime, model, configs, model card and licenses from the URLs/hashes in `checks/auth-assets.json`. The model weighs 87,333,629 bytes; model plus runtime is approximately 99 MB before browser working memory. These assets download only when the optional model is requested, not in the default service-worker precache.

Model input: RGB, browser-canvas resizing to 224×224, NCHW, rescale by 1/255 and normalize with mean/std 0.5. Browser resizing can differ from the model's reference Pillow preprocessing. Labels are `Realism` and `Deepfake`; outputs are raw softmax class scores, not calibrated probabilities of authenticity or wrongdoing. The 0.80 Deepfake interface threshold is unvalidated. Below it the result is **Inconclusive**, never **Authentic**. Failed or unrequested inference is **Check unavailable**.

The source model card describes specific image training data including human faces and explicitly says it does not detect deepfake videos directly. The video workflow only samples images at 10%, 50% and 90% of the duration. It does not inspect every frame, temporal consistency or audio spoofing. Other scenes, graphics, newer generators, heavy compression and domain shifts can produce false positives/negatives. No accuracy claim has been independently validated for LENSA or phones.

This classifier does **not** localise altered pixels. The interface/report explicitly says **Region cannot be localised**. Reviewers may draw up to three yellow boxes per evidence image, add observations and alternative explanations, and capture up to six timestamped video evidence frames. The PDF includes whole previews and actual cropped details; all boxes/notes are labelled unverified reviewer annotations. Running video sampling reuses matching existing frames so their annotations are retained.

The optional pixel comparison measures absolute RGB differences between a scaled preview and its JPEG-90 recompression, displayed at gain ×8. This is compression sensitivity, not an AI/manipulation heatmap. It never affects the model decision. Original edges, noise, resizing or ordinary compression can explain bright regions.

Header inspection is bounded to the first 4 MiB and supports format identification, EXIF Software, selected XMP software declarations and uncompressed PNG Software text. Such metadata is editable and is not proof of AI or a pixel edit. A JUMBF/C2PA marker scan does not verify signatures, trust, assertions or marker absence. C2PA verification, reverse search, general Photoshop/edit detection, pixel localisation, full-video detection and audio-spoof detection are unavailable.

Reports include actual selected-media evidence, timestamps, coordinates, preview dimensions, model revision/raw outputs, partial coverage, missing checks, limitations and follow-up actions. PDF generation uses the browser Print / Save PDF flow; JSON exports contain structured findings and reviewer regions, without original file names or media bytes. A preliminary report is not a forensic certificate and must not be used alone to accuse anyone.

Validation: syntax checks, all existing camera/video/metric/subpath checks, `node checks/authenticity.test.mjs`, `node checks/auth-report.test.mjs` (real report handler with crop coordinates, escaped reviewer notes and cleanup), and a real WASM inference smoke test with the pinned model. Browser navigation/UI was inspected; the remote file-chooser connection failed during end-to-end media selection, so image annotation, printable-report layout and model execution on physical iPhone/Android remain to be validated. The runtime smoke test establishes functional inference only, not detector accuracy.
