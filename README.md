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

```bash
npm install
npm test    # vitest run
npm run check  # tsc --noEmit + svelte-check
```
