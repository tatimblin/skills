// Lets `node --test scripts/test` (a directory, which node 22+ does not glob) run every *.test.mjs here.
// `node --test scripts/test/*.test.mjs` runs the same tests, one process per file.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
for (const f of fs.readdirSync(__dirname).filter((f) => f.endsWith('.test.mjs')).sort()) {
  import(pathToFileURL(path.join(__dirname, f)).href);
}
