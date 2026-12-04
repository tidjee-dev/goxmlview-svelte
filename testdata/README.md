# Conformance fixtures (vendored)

Byte-identical copies of the upstream compiled views, synced 2026-12-04:

- https://github.com/tidjee-dev/goxmlview/blob/main/testdata/compiled/list.json
- https://github.com/tidjee-dev/goxmlview/blob/main/testdata/compiled/form.json
- https://github.com/tidjee-dev/goxmlview/blob/main/testdata/compiled/detail.json

Tests assert *behavior* (rows rendered, bindings round-trip, actions
dispatched), not byte-identical HTML. Re-sync when the
upstream fixtures change; `renderer.test.ts` validates the envelope
with `isRuntimeView` so drift fails loudly.
