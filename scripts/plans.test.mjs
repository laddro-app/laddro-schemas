// The generated plan constants must match plans/prices.v1.json and
// plans/features.v1.json: a hand edit to a generated file, or a change to the
// source without regenerating, fails here. The feature rules (every locale,
// no dashes, only listed icons) are proven by breaking a copy once each.
// Run: node --test scripts/plans.test.mjs   (or `npm test` in ts/)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validatePlanFeatures } from "./validate-plan-features.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PRICE_FILES = [
  "ts/src/plans/prices.gen.ts",
  "go/plans/prices.gen.go",
  "kotlin/src/main/kotlin/com/laddro/schemas/plans/Prices.kt",
];
const FEATURE_FILES = [
  "ts/src/plans/features.gen.ts",
  "go/plans/features.gen.go",
  "kotlin/src/main/kotlin/com/laddro/schemas/plans/Features.kt",
];
const GENERATED = [...PRICE_FILES, ...FEATURE_FILES];

test("generated plan files are up to date with plans/*.v1.json", () => {
  const before = GENERATED.map((f) => readFileSync(resolve(root, f), "utf8"));
  execFileSync(process.execPath, [resolve(root, "scripts/generate-plans.mjs")], { stdio: "pipe" });
  GENERATED.forEach((f, i) => {
    assert.equal(readFileSync(resolve(root, f), "utf8"), before[i], `${f} was stale; regenerated it, commit the result`);
  });
});

test("every generated language carries every price", () => {
  const src = JSON.parse(readFileSync(resolve(root, "plans/prices.v1.json"), "utf8"));
  const files = PRICE_FILES.map((f) => readFileSync(resolve(root, f), "utf8"));
  for (const plan of src.plans) {
    for (const [currency, amount] of Object.entries(plan.prices)) {
      for (const [i, text] of files.entries()) {
        assert.ok(text.includes(String(amount)), `${PRICE_FILES[i]} misses ${plan.id} ${currency} ${amount}`);
      }
    }
  }
});

const features = () => JSON.parse(readFileSync(resolve(root, "plans/features.v1.json"), "utf8"));

test("plans/features.v1.json passes every feature rule", () => {
  assert.deepEqual(validatePlanFeatures(features()), []);
});

test("a feature line missing a locale fails", () => {
  const src = features();
  delete src.plus[1].text.uk;
  assert.ok(validatePlanFeatures(src).some((p) => p.includes("missing uk")));
});

test("a dash in feature text fails", () => {
  for (const dash of ["Agents \u2014 more", "Agents \u2013 more", "Agents - more"]) {
    const src = features();
    src.free[0].text.de = dash;
    assert.ok(validatePlanFeatures(src).some((p) => p.includes("dash")), dash);
  }
  const ok = features();
  ok.free[0].text.de = "50-mal mehr";
  assert.deepEqual(validatePlanFeatures(ok), []);
});

test("an icon outside the icons list fails", () => {
  const src = features();
  src.plus[2].icon = "rocket-duo";
  assert.ok(validatePlanFeatures(src).some((p) => p.includes("icon rocket-duo is not in icons")));
});

test("a placeholder left in feature text fails", () => {
  const src = features();
  src.plus[1].text.en = "Download as {{formats}}";
  assert.ok(validatePlanFeatures(src).some((p) => p.includes("placeholder")));
});

test("every generated language carries every feature line", () => {
  const src = features();
  const files = FEATURE_FILES.map((f) => [f, readFileSync(resolve(root, f), "utf8")]);
  for (const line of [...src.free, ...src.plus]) {
    for (const [f, text] of files) {
      assert.ok(text.includes(JSON.stringify(line.text.en)), `${f} misses ${line.id}`);
      assert.ok(text.includes(JSON.stringify(line.icon)), `${f} misses icon ${line.icon}`);
    }
  }
});
