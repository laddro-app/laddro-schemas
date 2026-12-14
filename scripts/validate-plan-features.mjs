// Rules for plans/features.v1.json, shared by generate-plans.mjs (refuses to
// generate) and plans.test.mjs (proves each rule fails on a broken copy).
// Returns a list of problems; empty means the file is valid.

const ID = /^[a-z][a-z0-9-]*$/;
// Dash punctuation is not allowed in user-facing text (em dash, en dash, a
// hyphen used as a dash between spaces). Hyphens inside words stay legal
// ("50-mal", "CV-er", "Claude-ból").
const DASH = /[‒–—―]|\s-\s|^-|-$/;

function checkText(text, locales, where, problems) {
  if (!text || typeof text !== "object") {
    problems.push(`${where}: text is missing`);
    return;
  }
  for (const locale of locales) {
    const value = text[locale];
    if (typeof value !== "string" || value.trim() === "") {
      problems.push(`${where}: missing ${locale}`);
      continue;
    }
    if (value !== value.trim()) problems.push(`${where}.${locale}: leading or trailing space`);
    if (DASH.test(value)) problems.push(`${where}.${locale}: dash in "${value}"`);
    if (/\{\{|\}\}/.test(value)) problems.push(`${where}.${locale}: placeholder in "${value}"`);
  }
  for (const key of Object.keys(text)) {
    if (!locales.includes(key)) problems.push(`${where}: ${key} is not in locales`);
  }
}

export function validatePlanFeatures(src) {
  const problems = [];
  const locales = src.locales;
  if (!Array.isArray(locales) || locales.length === 0) return ["locales is empty"];
  if (!locales.includes("en")) problems.push("locales must include en (the fallback)");
  if (new Set(locales).size !== locales.length) problems.push("duplicate locale");
  const icons = src.icons;
  if (!Array.isArray(icons) || icons.length === 0) problems.push("icons is empty");

  checkText(src.plusIntro, locales, "plusIntro", problems);

  for (const tier of ["free", "plus"]) {
    const lines = src[tier];
    if (!Array.isArray(lines) || lines.length === 0) {
      problems.push(`${tier} has no lines`);
      continue;
    }
    const ids = lines.map((l) => l.id);
    if (new Set(ids).size !== ids.length) problems.push(`${tier}: duplicate id`);
    for (const line of lines) {
      const where = `${tier}.${line.id}`;
      if (!ID.test(line.id ?? "")) problems.push(`${tier}: bad id ${line.id}`);
      if (!icons?.includes(line.icon)) problems.push(`${where}: icon ${line.icon} is not in icons`);
      if (line.emailBullet !== undefined && typeof line.emailBullet !== "boolean") {
        problems.push(`${where}: emailBullet must be true or false`);
      }
      checkText(line.text, locales, where, problems);
    }
  }
  const used = new Set([...(src.free ?? []), ...(src.plus ?? [])].map((l) => l.icon));
  for (const icon of icons ?? []) {
    if (!used.has(icon)) problems.push(`icon ${icon} is listed but no line uses it`);
  }
  return problems;
}
