// Writes quotes.json from the MINE and QUOTES arrays in widget.js, so the copy page and the widget never drift.
// Run after any change to the lines: node widgets/daily-principle/quotes.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, "widget.js"), "utf8");
const { MINE, QUOTES } = new Function("var widget;\n" + source + "\nreturn { MINE, QUOTES };")();
const all = [...MINE.map(text => ({ text, author: "af" })), ...QUOTES.map(([text, author]) => ({ text, author }))];
writeFileSync(join(here, "quotes.json"), JSON.stringify(all, null, 1) + "\n");
console.log(all.length + " lines written to quotes.json");
