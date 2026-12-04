import '@testing-library/jest-dom/vitest';

// jsdom lacks pointer-capture APIs that bits-ui (Select trigger) calls
// on pointerdown. Minimal no-op coverage so custom controls can open
// under jsdom; real pointer behavior is a browser concern, not ours.
if (typeof Element !== 'undefined') {
	Element.prototype.hasPointerCapture ??= () => false;
	Element.prototype.setPointerCapture ??= () => {};
	Element.prototype.releasePointerCapture ??= () => {};
}
