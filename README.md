# goxmlview-svelte

TypeScript runtime support for [GXV](https://github.com/tidjee-dev/goxmlview) compiled definitions. No `.svelte`
files yet — the renderer components land later in 6.2. The pure-TS core
runs anywhere (browser, SSR, tests); the `svelte` + shadcn-svelte
toolchain is already installed for the upcoming components.

Normative references (in the `goxmlview` repo):
- [GXV specification](https://github.com/tidjee-dev/goxmlview/blob/main/docs/GXV-SPEC.md)
- [Runtime contract for adapter authors](https://github.com/tidjee-dev/goxmlview/blob/main/docs/RUNTIME-CONTRACT.md)
- [Conformance fixtures](https://github.com/tidjee-dev/goxmlview/tree/main/testdata/compiled)

- `src/types.ts` — runtime JSON shapes + `isRuntimeView` guard.
- `src/expression.ts` — lexer/parser/evaluator mirroring Go semantics
  byte-for-byte where it matters (truthiness, totality, short-circuit).
- `src/i18n.ts` — translation resolution over an app dictionary.
- `src/events.ts` — action dispatch registry (transport-agnostic).
- `src/resolve.ts` — property/binding/visibility resolution over live
  scope objects (the single `kind`-switch; unknown kinds warn + ignore).
- `src/context.ts` — ambient `GxvContext` (`setContext`/`getContext`;
  row scope travels as props, not context).
- `src/gxv/` — renderer: `GxvView` (owns `ui`/`state`, publishes context),
  `GxvNode` (recursive switch + `visible` gate + unknown-type fallback),
  and leaf components for all 16 runtime types (`flex`, `grid`, `card`,
  `section`, `divider`, `heading`, `text`, `button`, `input`, `textarea`,
  `select`, `option`, `checkbox`, `table`, `column`, `field`), shadcn-backed
  where a primitive exists (`select` is pinned `type="single"`; `section`
  renders as a card — visual treatment is the adapter's choice).
- `src/gxv/layout.ts` — static Tailwind class maps (`gap-*`, `grid-cols-*`,
  `col-span-*`) so the scanner sees complete literals; unknown values
  yield no class (never an adapter default).
- `testdata/compiled/` — vendored upstream fixtures (`list`/`form`/`detail`);
  behavior tests live in `src/gxv/renderer.test.ts`.

```bash
npm install
npm test    # vitest run
npm run check  # svelte-check (covers .ts + .svelte; plain tsc cannot
               # resolve .svelte module exports, so it is not used)
```
