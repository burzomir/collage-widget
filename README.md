# Collage Widget

A framework-free `<collage-widget>` custom element: browse a pool of images, pick a
handful, arrange them, and export the result as a single collage PNG.

No runtime dependencies — just TypeScript + native Web Components, built with Vite.

**Live demo:** https://burzomir.github.io/collage-widget

![Collage widget screenshot](widget.png)

## Quick start

```bash
npm install
npm run dev       # start Vite dev server
npm run build     # tsc typecheck + production build
npm run preview   # preview the production build
```

Open the dev server URL; `index.html` mounts `<collage-widget>` and feeds it the
sample image pool from `src/data.ts`.

## Mental model: Elm-style architecture

This is the one thing worth understanding before touching the code — everything
else follows from it.

```
DOM event → CollageWidgetEvent ("collagewidgetmsg", bubbles)
          → CollageWidgetElement catches it
          → update(model, msg)   // pure reducer
          → new Model
          → re-render all child elements (model setter)
```

- **`src/model.ts`** — the single source of truth. `Model` is the whole widget
  state; `Msg` is the closed set of things that can happen; `update()` is a pure
  `(Model, Msg) => Model` reducer. Read this file first — it's the spec.
- **`src/event.ts`** — typed `CustomEvent` wrappers (one constructor per `Msg`
  variant) plus helper functions to create them. Child elements dispatch these;
  they bubble up to `<collage-widget>`.
- **`src/collage-widget.ts`** — the root element. Owns the `Model`, listens for
  `collagewidgetmsg`, runs `update`, and pushes the new model into every child
  view via a `.model = ...` setter. No child talks to another child directly —
  everything flows back through this loop.

Each view element is "dumb": it renders whatever `Model` it's given and emits
`Msg`-shaped events on interaction. It never mutates state itself.

## Public API

```ts
const widget = document.querySelector<CollageWidgetElement>("collage-widget");
widget.images = images;           // seed the available image pool (Image[])
widget.selected = ["aa", "bc"];   // seed the current selection (string[] of ids)
widget.selected;                  // read the current selection
widget.addEventListener("collagewidgetmsg", () => { ... }); // fires on every state change
```

`src/main.ts` also shows the intended integration pattern: selection state is
mirrored to the `?selected=` URL query param on every change, so selections are
shareable/bookmarkable.

## Feature tour

| Feature | Where |
|---|---|
| Gallery grid, multi-select with a configurable limit (default 5) | `view/gallery.ts` |
| Selection tray: swap / reorder / remove selected images | `view/selection.ts` |
| Gallery ↔ Preview tabs | `view/appbar.ts` |
| Collage compositing (images drawn side-by-side onto a `<canvas>`, scaled to a common height) | `view/preview-renderer.ts` |
| Collage preview image | `view/preview.ts` |
| PNG download of the rendered collage | `view/download-button.ts` |
| Shared checkbox-tile rendering used by the gallery | `view/tile.ts` |

**Swap** and **reorder** are the two stateful interaction modes worth knowing
about, since they temporarily change what other elements mean:

- *Swap* (`model.swapping`): started from a selection item, forces the tab back
  to Gallery, and the next gallery tile you pick replaces that item instead of
  adding a new one.
- *Reorder* (`model.reordering`): the selection item you're moving is tracked by
  id; arrow keys / drag re-run `ReorderingStopped` with a target index.

Both are cancellable (`Escape`) and drive the accessibility announcements below.

## Accessibility

This is not an afterthought in this codebase — expect it in every view file:

- Roving tabindex + arrow-key grid navigation in the gallery (`ArrowUp/Down/Left/Right`
  wrap by computed column count).
- ARIA roles: `grid`/`checkbox` in the gallery, `list`/`listitem` in the selection
  tray, `tooltip` for image descriptions.
- `aria-live="assertive"` regions announce selection, swap, reorder, and
  "selection limit reached" events — see the `announce*` methods in
  `gallery.ts` and `selection.ts`.
- Swap and reorder are fully keyboard-operable, not just mouse/drag.

If you're modifying interaction logic, check whether an announcement needs to
change too — it's easy to update the model and forget the screen-reader copy.

## Project layout

```
src/
  model.ts               Model / Msg / update() — the reducer, read this first
  event.ts                CollageWidgetEvent + Msg constructors
  collage-widget.ts        root element: owns Model, wires the update loop
  data.ts                  sample image pool (~60 picsum.photos entries)
  main.ts                  demo entry point + URL query-param sync
  view/
    gallery.ts             selectable image grid
    selection.ts            selection tray: swap / reorder / remove
    tile.ts                 shared checkbox-tile factory used by the gallery
    appbar.ts               Gallery/Preview tab switcher + download button host
    download-button.ts      PNG download button
    preview.ts               <img> showing the rendered collage
    preview-renderer.ts      headless element: composites selected images to canvas → dataURL
scripts/
  generate-alts.mjs        offline tool: fills in label/description in data.ts via a local Ollama vision model
```

## Conventions

- No `_`-prefixed private fields — use TypeScript's `private` keyword instead.
- Keep changes scoped: `AGENTS.md` says "only do what's asked for, ignore files
  unrelated to a task" — this applies to AI agents and humans alike.
