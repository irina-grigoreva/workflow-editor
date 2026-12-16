# Workflow Editor

A draggable workflow editor as a hero scene: branching automation with live connections, light comets and a run log.

![Workflow Editor preview](preview.gif)

| Dark | Light |
|---|---|
| ![Dark theme](preview.png) | ![Light theme](preview-light.png) |

![GSAP](https://img.shields.io/badge/GSAP-0b1d3a?style=flat-square) ![SVG](https://img.shields.io/badge/SVG-0b1d3a?style=flat-square) ![TypeScript](https://img.shields.io/badge/TypeScript-0b1d3a?style=flat-square) ![MIT](https://img.shields.io/badge/MIT-eef84b?style=flat-square)

**[Live demo →](https://irina-grigoreva.github.io/workflow-editor/)**

Eight blocks form a branching scenario: a website request is validated and routed to email, report, CRM, payment and notifications. The data on screen is illustrative.

## Features

- Blocks can be dragged with the pointer or moved with arrow keys; connections re-route live
- A light comet runs along each connection, the running block gets a travelling border
- Progress bar, status and a one-line run log
- Dark and light themes, switched live with `setTheme()`
- Phones get the same blocks as a static two-column list
- A finished, motionless state for `prefers-reduced-motion`

## Quick start

```bash
npm install
npm run dev      # demo at http://localhost:5173
npm run build    # type-check + production build
```

## Usage

```ts
import { createWorkflowEditor } from './workflowEditor'

const host = document.getElementById('editor') as HTMLElement // needs a size
const editor = createWorkflowEditor(host, {
  still: matchMedia('(prefers-reduced-motion: reduce)').matches,
  theme: 'dark', // or 'light'
})
editor.play()
```

No framework needed: it works in Vue, React, Svelte or plain HTML.

## Options

| Option | Type | Description |
|---|---|---|
| `theme` | `'dark' \| 'light'` | Colour set, default dark |
| `still` | `boolean` | Show the finished state without animation |
| `fileName` | `string` | Title in the window bar |
| `nodes` | `WorkflowNode[]` | Your own blocks: texts, icon, tone and position in percent |
| `links` | `[from, to][]` | Connections between block ids |
| `steps` | `string[][]` | Run order; blocks in one step run at the same time |

**API:** `play()`, `pause()`, `run()`, `resetLayout()`, `setTheme(theme)`, `dispose()`

## Project structure

- `src/workflowEditor.ts`, `src/workflowEditor.scss`: the component
- `src/main.ts`: minimal integration
- `index.html`, `vite.config.ts`, `tsconfig.json`: demo setup

## License

[MIT](LICENSE) © Irina Grigoreva.

More work: [irina-grigoreva.dev](https://irina-grigoreva.dev)
