# goxmlview-svelte (Phase 6.1: adapter core)

TypeScript runtime support for [GXV](https://github.com/tidjee-dev/goxmlview) compiled definitions. No `.svelte`
files yet — components land in 6.2, which will add the `svelte`
dependency. This package is pure logic and runs anywhere (browser,
SSR, tests).

Normative references (in the `goxmlview` repo):
- [GXV specification](https://github.com/tidjee-dev/goxmlview/blob/main/docs/GXV-SPEC.md)
- [Runtime contract for adapter authors](https://github.com/tidjee-dev/goxmlview/blob/main/docs/RUNTIME-CONTRACT.md)
- [Conformance fixtures](https://github.com/tidjee-dev/goxmlview/tree/main/testdata/compiled)

- `src/types.ts` — runtime JSON shapes + `isRuntimeView` guard.
- `src/expression.ts` — lexer/parser/evaluator mirroring Go semantics
  byte-for-byte where it matters (truthiness, totality, short-circuit).
- `src/i18n.ts` — translation resolution over an app dictionary.
- `src/events.ts` — action dispatch registry (transport-agnostic).

```bash
npm install
npm test    # vitest run
npm run check  # tsc --noEmit
```
