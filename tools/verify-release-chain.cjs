'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
// Accepted Column integration baseline; manifest, semantics, presave, icon and declared assets are pinned.
const reviewedColumnCommit = '63a98959a532178ee0b769edf8231abb3e449afc';
const reviewedColumnSha256 = {
  "icon.svg": "63f6707f90475378848e8b40ee121d482b56172c77a917ab8cde1d3fa95d72ea",
  "library.json": "ce32b1f19159c80ccdb79fa9f818804e98fa8b3f8fbb714cd422382ff011169c",
  "presave.js": "124d6387f440126ffcdfbd01bb86468b8066cb4b63a746c7562841f1ca9e9943",
  "scripts/h5p-column.js": "b9ee316157b080bda8cc19ee4154f104f9e472e0ee28b3aa6a888f09e371de33",
  "semantics.json": "7fef59457ccb1e36ec2d2cb521af1c8b86db867edb2e467f7ea7651de9c5a625",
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
    ['book', 'H5P.InteractiveBookPapiJo', [1, 19, 0]],
    ['column', 'H5P.ColumnPapiJo', [1, 23, 0]],
    ['accordion', 'H5P.AccordionPapiJo', [1, 2, 0]],
    ['advanced', 'H5P.AdvancedTextPapiJo', [1, 3, 0]],
    ['editor', 'H5PEditor.AdvancedTextPapiJoTooltip', [1, 2, 0]],
  ]) assert.deepEqual(identity(chain[key].manifest), [name, ...version], key);
  for (const [file, hash] of Object.entries(reviewedColumnSha256)) {
    assert.equal(crypto.createHash('sha256')
      .update(fs.readFileSync(path.join(chain.column.directory, file))).digest('hex'), hash,
    `Column differs from the accepted 1.23.0 payload: ${file}`);
  }
  assert.deepEqual(options(chain.book.semantics).filter((v) => v.startsWith('H5P.ColumnPapiJo ')),
    ['H5P.ColumnPapiJo 1.23']);
  assert.deepEqual(chain.book.manifest.preloadedDependencies.find((d) => d.machineName === 'H5P.ColumnPapiJo'),
    { machineName: 'H5P.ColumnPapiJo', majorVersion: 1, minorVersion: 23 });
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
  const book = candidate(root, 'H5P.InteractiveBookPapiJo', [1, 19, 0]);
  const column = candidate(process.env.H5P_COLUMN_PAPIJO_123_PATH ||
    path.resolve(root, '../papi-jo-h5p-column'), 'H5P.ColumnPapiJo', [1, 23, 0]);
  const accordion = candidate(process.env.H5P_ACCORDION_PAPIJO_12_PATH ||
    path.resolve(root, '../papi-jo-h5p-accordion'), 'H5P.AccordionPapiJo', [1, 2, 0]);
  const advanced = candidate(process.env.H5P_ADVANCEDTEXT_PAPIJO_13_PATH ||
    path.resolve(root, '../papi-jo-h5p-advancedtext'), 'H5P.AdvancedTextPapiJo', [1, 3, 0]);
  const editor = candidate(process.env.H5P_ADVANCEDTEXT_PAPIJO_EDITOR_12_PATH ||
    path.join(advanced.directory, 'editor'), 'H5PEditor.AdvancedTextPapiJoTooltip', [1, 2, 0], false);
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: column.directory, encoding: 'utf8' }).trim();
  assert.equal(head, reviewedColumnCommit, 'Column must be the accepted commit');
  assert.equal(execFileSync('git', ['status', '--porcelain', '--untracked-files=all'],
    { cwd: column.directory, encoding: 'utf8' }).trim(), '', 'Column checkout must be clean');
  assert.deepEqual(options(column.semantics).filter((v) => /^H5P.Row(?:PapiJo)? /.test(v)),
    ['H5P.RowPapiJo 1.0']);
  return assertChain({ book, column, accordion, advanced, editor });
}

function assertPackageColumn(directory, chain) {
  const files = Object.keys(reviewedColumnSha256);
  for (const file of files) {
    assert.ok(fs.readFileSync(path.join(directory, file)).equals(
      fs.readFileSync(path.join(chain.column.directory, file))),
    `Packaging source differs from the approved Column 1.23 candidate: ${file}`);
  }
}

if (require.main === module) {
  const chain = loadCandidates();
  const args = process.argv.slice(2);
  if (args.length) {
    assert.equal(args.length, 2);
    assert.equal(args[0], '--library-root');
    assertPackageColumn(path.join(args[1], 'H5P.ColumnPapiJo-1.23'), chain);
  }
  console.log(`Actual release chain verified; approved Column 1.23.0 payload; no fallback sources.`);
}
module.exports = { root, reviewedColumnCommit, reviewedColumnSha256, readJson, candidate, assertChain, loadCandidates, assertPackageColumn };
