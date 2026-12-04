# goxmlview-svelte

Svelte renderer for [GXV](https://github.com/tidjee-dev/goxmlview) compiled definitions: the pure-TS core
(`src/lib/core`) runs anywhere (browser, SSR, tests); the renderer
(`src/lib/gxv`, Svelte 5 + shadcn-svelte) maps all 16 runtime types to
components. Styling is the consumer's job: functionality works without
Tailwind, and the look comes from the consuming app's own Tailwind v4 +
shadcn-compatible theme (`src/app.css` is this repo's dev-only theme).

Normative references (in the `goxmlview` repo):
- [GXV specification](https://github.com/tidjee-dev/goxmlview/blob/main/docs/GXV-SPEC.md)
- [Runtime contract for adapter authors](https://github.com/tidjee-dev/goxmlview/blob/main/docs/RUNTIME-CONTRACT.md)
- [Conformance fixtures](https://github.com/tidjee-dev/goxmlview/tree/main/testdata/compiled)

- `src/lib/core/` — `types` (runtime JSON shapes + `isRuntimeView` guard),
  `expression` (lexer/parser/evaluator mirroring Go semantics byte-for-byte
  where it matters: truthiness, totality, short-circuit), `i18n`
  (translation resolution over an app dictionary), `events` (action
  dispatch registry, transport-agnostic), `resolve` (property/binding/
  visibility resolution over live scope objects — the single `kind`-switch;
  unknown kinds warn + ignore), `context` (ambient `GxvContext`
  via `setContext`/`getContext`; row scope travels as props, not context).
- `src/lib/gxv/` — renderer: `GxvView` (owns `ui`/`state`, publishes context),
  `GxvNode` (recursive switch + `visible` gate + unknown-type fallback),
  and leaf components for all 16 runtime types (`flex`, `grid`, `card`,
  `section`, `divider`, `heading`, `text`, `button`, `input`, `textarea`,
  `select`, `option`, `checkbox`, `table`, `column`, `field`), shadcn-backed
  where a primitive exists (`select` is pinned `type="single"`; `section`
  renders as a card — visual treatment is the adapter's choice).
  `layout.ts` holds the static Tailwind class maps (`gap-*`, `grid-cols-*`,
  `col-span-*`) so the scanner sees complete literals; unknown values
  yield no class (never an adapter default).
- `src/lib/index.ts` — public barrel (`GxvView`, `GxvNode`, core re-exports).
- `testdata/compiled/` — vendored upstream fixtures (`list`/`form`/`detail`);
  behavior tests live in `src/lib/gxv/renderer.test.ts`.

## Demo preview app

`demo/` is a plain-Vite preview (never published) importing the library
source directly, so iteration needs no build. Fixture switcher
(`list`/`form`/`detail`), EN/FR locale switcher (a fresh Translator over
the same JSON — no recompilation, no refetch), live action log, reset.
`demo/src/demo-data.test.ts` guards that every fixture action routes
through the demo dispatcher. Language switches remount (fresh `ui`/`state`);
a state-preserving switch is a follow-up.

## Packaging

Published surface is `dist/` built by `svelte-package` (`npm run package`):
`exports["."]` serves `./dist/index.js` with the `svelte` condition and
`./dist/index.d.ts` types; `svelte` is a peer dependency. `publint --strict`
is clean. Known wart: colocated `*.test.*` files ship inside `dist/`
(svelte-package has no exclude) — harmless (never imported by consumers)
but listed here until a `prepack` strip lands.

```bash
npm install
npm test    # vitest run
npm run check  # svelte-check (covers .ts + .svelte; plain tsc cannot
               # resolve .svelte module exports, so it is not used)
npm run dev    # preview app with hot reload (demo/, never published)
```
