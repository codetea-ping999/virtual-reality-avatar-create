# OBS transparent avatar — setup and checks

## Start

1. On the same PC as OBS, run `npm run dev` from this repository.
2. Open <http://127.0.0.1:4173> in your normal browser. Customize your character.
3. Click **配信用ビュー** to inspect the transparent avatar view. You can append `?debug=1` to show connection information.
4. In OBS Studio, add a **Browser** source and enter:

   `http://127.0.0.1:4173/perform.html`

5. Suggested initial source dimensions: **720 × 900** (portrait). Set its position and size in your scene as desired. The URL source background is transparent by design. Leave the Node server running during the stream.
6. Change a pose slider or the avatar design in the editor. The OBS source should update without a browser refresh. The mic button asks permission before audio-driven lip-sync; turn it off when finished.

OBS officially supports webpage URLs in its [Browser Source](https://obsproject.com/kb/browser-source). This app streams to the OBS embedded browser over local HTTP and server-sent events, not through a native OBS plugin.

## What should work

- Transparent character rendering over games or video scenes
- Character appearance updates from the editor
- Head turn/tilt, mouth and eye openness via manual controls
- Small idle breathing and blinks (automatically disabled by reduced-motion preference)
- Mouth openness from mic **when explicitly enabled in the editor**
- Reconnecting the OBS source after it loses its server connection (SSE retries)

## Troubleshooting

| Symptom | Check |
|---|---|
| Blank browser source | Can a browser open `http://127.0.0.1:4173/perform.html?debug=1`? Is Node still running? |
| Black or colored background | Confirm you used `perform.html`, not the studio's `index.html`, and remove conflicting OBS custom CSS |
| Appearance doesn't update | Keep the editor and OBS on the same computer/port; refresh the OBS source; check `http://127.0.0.1:4173/api/state` for the most recent validated state |
| Microphone doesn't move mouth | Grant permission in the editor's browser and verify its MIC ON indicator; test the mouth slider independently |
| Head movement is subtle | The current SVG uses simple 2D transforms; real 3D-like parallax requires Cubism deformers/meshes |

## Privacy and security

- The app defaults to listening only on loopback `127.0.0.1`.
- The server only relays avatar **configuration and numerical rig parameters**; it never receives microphone audio.
- The latest live snapshot is held in server memory, so a server restart forgets the live state until the editor reconnects. The editor separately saves the project in its browser.
- Do not set `HOST=0.0.0.0` on an untrusted network. This local bridge has no login or remote authorization.
- OBS testing is still recommended before live use, especially in the particular OBS version and OS you'll stream with.
