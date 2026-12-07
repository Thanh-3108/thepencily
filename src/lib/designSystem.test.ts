import test from "node:test";
import assert from "node:assert/strict";
import {
  PENCILY_COLOR_TOKENS,
  PENCILY_ASSET_PLATES,
  computeContrastRatio,
  getWcagGrade,
  buildCssTokensExport,
  buildJsonTokensExport,
} from "./designSystem";

test("computeContrastRatio calculates accurate WCAG contrast and grades", () => {
  const navyOnCream = computeContrastRatio("#0F2747", "#FAF7EE");
  assert.ok(navyOnCream >= 13, `Expected Navy on Cream >= 13, got ${navyOnCream}`);
  assert.equal(getWcagGrade(navyOnCream), "AAA");

  const navyOnGold = computeContrastRatio("#0F2747", "#F7C644");
  assert.ok(navyOnGold >= 9, `Expected Navy on Marigold >= 9, got ${navyOnGold}`);
  assert.equal(getWcagGrade(navyOnGold), "AAA");

  const whiteOnBlue = computeContrastRatio("#FFFFFF", "#4F7ECB");
  assert.ok(whiteOnBlue >= 3.5, `Expected White on Cobalt >= 3.5, got ${whiteOnBlue}`);
});

test("all primary text-on-surface color tokens pass at least WCAG AA Large", () => {
  for (const token of PENCILY_COLOR_TOKENS) {
    const ratio = computeContrastRatio(token.hex, token.recommendedTextHex);
    assert.notEqual(
      getWcagGrade(ratio),
      "Fail",
      `Token ${token.id} (${token.hex} / ${token.recommendedTextHex}) failed contrast: ${ratio}`
    );
  }
});

test("token exporters produce valid CSS custom properties and parseable JSON", () => {
  const css = buildCssTokensExport();
  assert.match(css, /--navy:\s*#0F2747;/);
  assert.match(css, /--canvas:\s*#FAF7EE;/);
  assert.match(css, /--gold:\s*#F7C644;/);

  const parsed = JSON.parse(buildJsonTokensExport()) as {
    brand: string;
    colors: Record<string, { hex: string }>;
    assets: Array<{ path: string }>;
  };
  assert.equal(parsed.brand, "The Pencily");
  assert.equal(parsed.colors.navy.hex, "#0F2747");
  assert.equal(parsed.assets.length, PENCILY_ASSET_PLATES.length);
});
