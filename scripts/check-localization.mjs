// Checks that every language in js/localization/ua.js has exactly the same keys
// as the English block (countries, capitals and UI strings). Missing keys render
// as "undefined" in the UI because most lookups have no English fallback.
//
// Usage: npm run check:i18n   (exits with code 1 if anything is missing)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(here, "..", "js", "localization", "ua.js");

// The package is not "type": "module", so import a copy with an .mjs extension.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-check-"));
const copy = path.join(dir, "localization.mjs");
fs.copyFileSync(source, copy);
const { localization } = await import(pathToFileURL(copy).href);
fs.rmSync(dir, { recursive: true, force: true });

const reference = "en";
const preview = (key) => (key.length > 70 ? key.slice(0, 70) + "…" : key);
let failed = false;

for (const [language, data] of Object.entries(localization)) {
  if (language === reference) continue;
  const missing = [];
  const extra = [];
  const compare = (name, expected, actual) => {
    for (const key of Object.keys(expected))
      if (!(key in actual)) missing.push(`${name}${preview(key)}`);
    for (const key of Object.keys(actual))
      if (!(key in expected)) extra.push(`${name}${preview(key)}`);
  };
  compare("", omit(localization[reference]), omit(data));
  compare("countries.", localization[reference].countries, data.countries ?? {});
  compare("capitals.", localization[reference].capitals, data.capitals ?? {});

  // Extra keys are harmless (e.g. Ukrainian has its own "day few" plural form),
  // so only missing keys fail the check.
  if (missing.length) failed = true;
  console.log(
    `${language}: ${missing.length ? "missing " + missing.length : "ok"}` +
      (extra.length ? `, extra ${extra.length}` : ""),
  );
  for (const key of missing) console.log(`  - missing ${key}`);
  for (const key of extra) console.log(`  - extra   ${key}`);
}

function omit(block) {
  const { countries, capitals, ...rest } = block;
  return rest;
}

process.exit(failed ? 1 : 0);
