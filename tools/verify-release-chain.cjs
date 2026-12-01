'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
// Approved Phase 3B working-tree payload; no clean-commit requirement for this candidate.
const reviewedColumnSha256 = {
  "library.json": "d8c37f4af10827939a3e7ee7e139668c9de6fedfe1ca4eb0ee0f0190b1c0fb8d",
  "semantics.json": "5bd2b23cbf55b21d917bd173d070cd136b9b20f33963b86a3d0cc831592387e2",
  "scripts/h5p-column.js": "6bcf0be18e24a36c62f93c4e9b152279111a42d42fcd532cc8dc0bcc8b535680",
  "styles/h5p-column.css": "e98012034c79733c1d969bc343e3794788f6eaffd242b55ab6fac3785a9bb701"
};
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const identity = (manifest) => [manifest.machineName, manifest.majorVersion,
  manifest.minorVersion, manifest.patchVersion];
const options = (semantics) => semantics.flatMap(function visit(field) {
  return [...(field.type === 'library' ? field.options : []),
    ...(field.fields || []).flatMap(visit), ...(field.field ? visit(field.field) : [])];
});

function candidate(directory, name, version, hasSemantics = true) {
  // One explicit source, read verbatim. Missing/mismatched sources fail; no discovery,
  // version rewriting, historical snapshots, or installed-library fallback.
  const manifest = readJson(path.join(directory, 'library.json'));
  assert.deepEqual(identity(manifest), [name, ...version], `Actual candidate required: ${directory}`);
  for (const asset of [...(manifest.preloadedJs || []), ...(manifest.preloadedCss || [])]) {
    assert.ok(fs.existsSync(path.join(directory, asset.path)), `Missing candidate asset: ${asset.path}`);
  }
  return { directory, manifest,
    semantics: hasSemantics ? readJson(path.join(directory, 'semantics.json')) : [] };
}

function assertChain(chain) {
  for (const [key, name, version] of [
    ['book', 'H5P.InteractiveBookPapiJo', [1, 18, 0]],
    ['column', 'H5P.ColumnPapiJo', [1, 22, 0]],
    ['accordion', 'H5P.AccordionPapiJo', [1, 2, 0]],
    ['advanced', 'H5P.AdvancedTextPapiJo', [1, 3, 0]],
    ['editor', 'H5PEditor.AdvancedTextPapiJoTooltip', [1, 2, 0]],
  ]) assert.deepEqual(identity(chain[key].manifest), [name, ...version], key);
  for (const [file, hash] of Object.entries(reviewedColumnSha256)) {
    assert.equal(crypto.createHash('sha256')
      .update(fs.readFileSync(path.join(chain.column.directory, file))).digest('hex'), hash,
    `Column differs from the approved Phase 3B payload: ${file}`);
  }
  assert.deepEqual(options(chain.book.semantics).filter((v) => v.startsWith('H5P.ColumnPapiJo ')),
    ['H5P.ColumnPapiJo 1.22']);
  assert.deepEqual(chain.book.manifest.preloadedDependencies.find((d) => d.machineName === 'H5P.ColumnPapiJo'),
    { machineName: 'H5P.ColumnPapiJo', majorVersion: 1, minorVersion: 22 });
  const columnOptions = options(chain.column.semantics);
  assert.deepEqual(columnOptions.filter((v) => v.startsWith('H5P.ConcordancesPapiJo ')),
    ['H5P.ConcordancesPapiJo 1.2']);
  for (const [name, minor] of [['H5P.AdvancedTextPapiJo', 3], ['H5P.AccordionPapiJo', 2]]) {
    assert.deepEqual(columnOptions.filter((v) => v.startsWith(`${name} `)), [`${name} 1.${minor}`]);
  }
  assert.deepEqual(options(chain.accordion.semantics).filter((v) => v.startsWith('H5P.AdvancedTextPapiJo ')),
    ['H5P.AdvancedTextPapiJo 1.3']);
  assert.deepEqual(chain.advanced.manifest.editorDependencies, [{
    machineName: 'H5PEditor.AdvancedTextPapiJoTooltip', majorVersion: 1, minorVersion: 2,
  }]);
  for (const name of ['H5P.AccordionPapiJo', 'H5P.AdvancedTextPapiJo', 'H5P.ConcordancesPapiJo', 'H5P.QuestionSetPapiJo', 'H5P.ScaleQuestion']) {
    for (const section of ['preloadedDependencies', 'editorDependencies', 'dynamicDependencies']) {
      assert.ok(!(chain.book.manifest[section] || []).some((d) => d.machineName === name),
        `Unexpected direct Book dependency: ${name}`);
    }
  }
  for (const { directory } of Object.values(chain)) {
    assert.equal(fs.existsSync(path.join(directory, 'upgrades.js')), false,
      `A new upgrade script requires explicit audit/loading: ${directory}`);
  }
  return chain;
}

function loadCandidates() {
  const book = candidate(root, 'H5P.InteractiveBookPapiJo', [1, 18, 0]);
  const column = candidate(process.env.H5P_COLUMN_PAPIJO_122_PATH ||
    path.resolve(root, '../papi-jo-h5p-column'), 'H5P.ColumnPapiJo', [1, 22, 0]);
  const accordion = candidate(process.env.H5P_ACCORDION_PAPIJO_12_PATH ||
    path.resolve(root, '../papi-jo-h5p-accordion'), 'H5P.AccordionPapiJo', [1, 2, 0]);
  const advanced = candidate(process.env.H5P_ADVANCEDTEXT_PAPIJO_13_PATH ||
    path.resolve(root, '../papi-jo-h5p-advancedtext'), 'H5P.AdvancedTextPapiJo', [1, 3, 0]);
  const editor = candidate(process.env.H5P_ADVANCEDTEXT_PAPIJO_EDITOR_12_PATH ||
    path.join(advanced.directory, 'editor'), 'H5PEditor.AdvancedTextPapiJoTooltip', [1, 2, 0], false);
  return assertChain({ book, column, accordion, advanced, editor });
}

function assertPackageColumn(directory, chain) {
  const files = ['library.json', 'semantics.json',
    ...(chain.column.manifest.preloadedJs || []).map((a) => a.path),
    ...(chain.column.manifest.preloadedCss || []).map((a) => a.path)];
  for (const file of files) {
    assert.ok(fs.readFileSync(path.join(directory, file)).equals(
      fs.readFileSync(path.join(chain.column.directory, file))),
    `Packaging source differs from the approved Column 1.22 candidate: ${file}`);
  }
}

if (require.main === module) {
  const chain = loadCandidates();
  const args = process.argv.slice(2);
  if (args.length) {
    assert.equal(args.length, 2);
    assert.equal(args[0], '--library-root');
    assertPackageColumn(path.join(args[1], 'H5P.ColumnPapiJo-1.22'), chain);
  }
  console.log(`Actual release chain verified; approved Column 1.22.0 payload; no fallback sources.`);
}
module.exports = { root, reviewedColumnSha256, readJson, candidate, assertChain, loadCandidates, assertPackageColumn };
