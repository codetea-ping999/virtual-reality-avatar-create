# Live2D-oriented architecture — Phase 2

This is a **2D performance prototype**, not a Live2D Cubism model generator. The app currently renders a procedural SVG character. Cubism Core, `.moc3`, `.model3.json`, deformers, authored textures, and face-camera tracking are **not included**.

## System boundaries

```mermaid
flowchart TD
  A[Chat & style controls] --> B[Avatar schema]
  C[Pose sliders & microphone] --> D[Rig parameter schema]
  B --> E[SVG renderer]
  D --> F[SVG rig adapter]
  E --> G[Editor preview]
  F --> G
  B --> H[Local HTTP bridge]
  D --> H
  H --> I[Server-sent events]
  I --> J[Transparent OBS browser source]
```

All processes run locally. The editor publishes validated avatar and rig snapshots with `POST /api/state`. The Node server keeps the latest state in memory and streams changes through `GET /api/events` to `/perform.html` (SSE). This avoids assuming OBS's embedded browser shares cookies/localStorage or BroadcastChannel with the editor's browser.

The server listens on `127.0.0.1` by default. POST requires JSON, a custom header, and a matching local Origin when provided. It does not grant CORS access to arbitrary sites. Local machine processes can still access the service; this is **not** an authenticated remote streaming API. Do not expose it to the internet.

## Parameter contract

The `src/rig.js` allowlist mirrors commonly used Cubism standard parameter IDs. Values are clamped before use.

| ID | Default | Range | Current SVG effect |
|---|---:|---|---|
| `ParamAngleX` | 0 | −30…30 | Subtle head translation (2D approximation) |
| `ParamAngleY` | 0 | −30…30 | Subtle head vertical translation |
| `ParamAngleZ` | 0 | −30…30 | Head rotation |
| `ParamEyeLOpen` | 1 | 0…1 | Left eye openness |
| `ParamEyeROpen` | 1 | 0…1 | Right eye openness |
| `ParamMouthOpenY` | 0 | 0…1 | Open/closed mouth drawing + scaling |
| `ParamMouthForm` | 0 | −1…1 | Reserved for a future mouth-form morph; validated only |
| `ParamBodyAngleX` | 0 | −10…10 | Body translation |

Reference: [Live2D Cubism standard parameter list](https://docs.live2d.com/en/cubism-editor-manual/standard-parameter-list/).

`ParamAngleX` and `ParamAngleY` are **not** real parallax/deformation on the SVG. The deformation needed for convincing VTuber head turns must be authored in Cubism Editor or a sufficiently sophisticated custom mesh rig.

Example snapshot:

```json
{
  "avatar": { "name": "LUNA", "hairStyle": "long", "hairColor": "#9284ff" },
  "rig": { "ParamAngleX": 12, "ParamEyeLOpen": 1, "ParamMouthOpenY": 0.6 }
}
```

The server fills omitted avatar/rig fields with validated defaults. This payload intentionally contains no raw photo, webcam frames, audio recording, API secrets, or scripting code.

## Adapter path to real Cubism models

1. **Art production**: Produce original, rights-cleared character artwork separated into face, hair (front/back/side), brows, eyes, pupils, mouth, neck, torso, sleeves, and accessories. The current SVG export is an illustration, **not** a ready-to-rig PSD.
2. **Author the model**: Import layered artwork into Cubism Editor; build meshes, deformers, physics, expressions and parameter curves; export valid `.moc3` plus `.model3.json` and texture atlas.
3. **Introduce a licensed Cubism runtime adapter**: Map validated `Param*` values to the model's supported parameters. The existing `SVG rig adapter` remains a fallback renderer when a Cubism model isn't available. Validate support/model IDs rather than assuming all models use the same names.
4. **Face tracking**: Add an opt-in provider (e.g., MediaPipe Face Landmarker) with explicit camera consent, user calibration, smoothing, dropped-frame fallback, and device-local frame processing. Tracking is **not implemented in Phase 2**.
5. **Production streaming**: Add configuration UI, model rights metadata, hotkeys, emotion presets, recording-free tracking policies, QA on OBS/Windows/macOS, and an accessible troubleshooting flow.

Official SDK reference: [Cubism SDK for Web](https://docs.live2d.com/en/cubism-sdk-manual/cubism-sdk-for-web/).

### Licensing checkpoint

The Cubism Core package is not hosted on GitHub and its licenses must be accepted before use. The SDK's **Expandable Application** classification may apply to avatar-making software and may require a special publication agreement even for individuals/small developers. Before adding the Cubism runtime to a publicly distributed or monetized app, review the current [Live2D SDK license](https://www.live2d.com/en/sdk/license/) and confirm classification with Live2D. Do not commit proprietary SDK files or third-party model assets without permission.

## Phase gates

| Milestone | Done when |
|---|---|
| Phase 2 (this PR) | UI sliders and mic update a transparent OBS source through localhost; normalized parameter schema and tests exist |
| Phase 3 | Consent-based face tracking, calibrations, stability metrics, failure recovery and actual browser QA on Windows/macOS |
| Phase 4 | User-supplied licensed Cubism model loads with a Web SDK adapter, parameter mapping test suite and rights checks |
| Phase 5 | Optional assisted artwork layer workflow and paid creator product, with licensing/commercial-use review |

Production readiness is not claimed for Phase 2. In particular, microphone sync and rendering in OBS's CEF browser still require on-device validation.
