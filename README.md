# ShotFlow

Plan a film, an animation or a product video shot by shot. ShotFlow runs in your browser. There is no account and no server, and your projects stay on your device.

**[Try it online](https://shot-flow-snowy.vercel.app)**

[![CI](https://github.com/atharvayadav7/ShotFlow/actions/workflows/ci.yml/badge.svg)](https://github.com/atharvayadav7/ShotFlow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

![Six shots of the sample project as cards, with the timeline below](docs/grid.png)

## What it does

- **Shot cards** with reference images or video, shot type, camera movement, lens, aperture, lighting, notes, dialogue, sound and VFX.
- **Four views** of the same project: grid, list, storyboard and timeline.
- **Presentation mode** plays the shots with their real durations, full screen.
- **Status and priority** for every shot, from idea to final.
- **Version history** with up to 20 saved versions per project.
- **Export** to PDF, CSV, PNG and an open JSON file that you can import again.

![Storyboard view](docs/storyboard.png)

## Run it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/atharvayadav7/ShotFlow.git
cd ShotFlow
npm install
npm run dev
```

Open the address that the terminal shows. To look around with something on screen, choose **Import** and open [`examples/last-light.shotflow.json`](examples/last-light.shotflow.json).

## Keyboard shortcuts

On a Mac, use Cmd instead of Ctrl.

| Key | Action |
|---|---|
| `Ctrl K` or `/` | Search actions, shots and projects |
| `Ctrl S` | Save a version |
| `Ctrl N` | Add a shot (many browsers keep this one for a new window) |
| `Ctrl P` | Present |
| `Ctrl E` | Export as PDF |
| `G` `L` `S` `T` | Grid, list, storyboard, timeline |

## Where your data is

Projects are stored in your browser's IndexedDB. Clearing the site data deletes them, and they don't move to another browser by themselves. Export a JSON file as a backup.

## Known limits

- One person at a time: there is no sharing and no sync.
- Large videos make a project slow, because media is stored inside it.
- Long notes can run past the end of a PDF page.
- It's designed for desktop screens.

## Development

```bash
npm run lint
npm test
npm run build
```

Built with React, TypeScript, Vite, Tailwind CSS, Zustand and Dexie. Bug reports and pull requests are welcome. For a larger change, please open an issue first.

## License

[MIT](LICENSE)
