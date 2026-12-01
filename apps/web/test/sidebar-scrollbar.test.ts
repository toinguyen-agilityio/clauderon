import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "../src/app/globals.css"), "utf8");

describe("sidebar scrollbar", () => {
  it("is thin and takes its colours from the theme variables", () => {
    expect(css).toMatch(/\.side \{ scrollbar-width: thin; scrollbar-color: var\(--side-line\) transparent; \}/);
    expect(css).toMatch(/\.side::-webkit-scrollbar-thumb \{ background: var\(--side-line\)/);
  });

  it("has no arrow buttons and stays scrollable", () => {
    expect(css).toMatch(/\.side::-webkit-scrollbar-button \{ display: none/);
    expect(css).toMatch(/^\.side \{[^}]*overflow-y: auto/m);
  });

  it("uses variables that are defined for both the light and the dark theme", () => {
    expect(css).toMatch(/--side-line: rgba\(224, 224, 224, 0\.14\)/);
    expect(css).toMatch(/--side-bg: #0a1520; --side-line: rgba\(224, 224, 224, 0\.08\)/);
  });
});
