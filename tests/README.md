# Interactive Book PapiJo characterization tests

Phase 5C candidate: InteractiveBookPapiJo **1.19.0** / ColumnPapiJo **1.23.0**.

Essential current checks (one focused regression run):

```powershell
node --test tests/runtime/pagecontent-runtime.test.cjs tests/runtime/app-runtime.test.cjs tests/runtime/contracts.test.cjs tests/runtime/reset-session-lifecycle.test.cjs
npm run verify:release
npm run verify:production
git diff --check
```

Phase 5C result: **37 passed, 0 failed, 0 skipped**; focused source lint and production
build passed. All 233 installed dependency versions matched `package-lock.json`.
Only the JavaScript bundle changed; CSS, fonts and the license asset remain byte-identical.

New coverage executes the actual sibling Column, Row and RowColumn sources with stub
activities, existing H5P services and lightweight DOM primitives. It checks activities
before/after a two-column Row, skipped entries, compound internals, section IDs, sidebar
and summary targets, task counts, single score aggregation, nested restoration and Restart.
It also checks missing saved chapters/sections, inconsistent UUIDs, duplicate identifiers,
missing roots and restoration of temporary attachment hooks on failure.

The release guard uses `H5P_COLUMN_PAPIJO_123_PATH` (default: sibling Column repository),
requires clean commit `63a98959a532178ee0b769edf8231abb3e449afc`, and pins its manifest,
semantics, presave, icon and declared assets. The production guard permits only the
pinned `pagecontent.js` change against v1.18.0 and pins the complete compiled asset set.

The historical 1.17/Column 1.21 upgrade matrix has not been migrated or rerun.
The broad `npm test` / `npm run verify` commands include that matrix; they are not
claimed as passing 1.19 checks. No packaging or deployment was performed in Phase 5C.

Phase 6B acceptance record: the maintainer reports **10/10 CLI** and **12/12 WordPress**
acceptance tests passed, including Appearance Manager compatibility. DragQuestionPapiJo
and QuestionSetPapiJo runtime compatibility inside RowPapiJo is confirmed. These manual
results are recorded without repeating tests. The Phase 5E library-only test package
remains unchanged: 62,236 bytes; SHA-256
`9F1F359F3D36043A9D75896F6CE4D8A0EB6DCB858341980AA7D7877187D885EE`.
The two presave registration concerns remain separate unresolved maintenance items,
not corrected by this runtime integration. See the [acceptance record and maintenance items](browser/interactivebook-1.19-row.md).
Official release is pending.

The historical descriptions below apply to 1.17, not the current candidate.

These tests cover the observable contracts and page-lifecycle regressions of
`H5P.InteractiveBookPapiJo` 1.17.0.

Run the runtime and required local integration suite with:

```powershell
node --test tests/runtime/*.test.cjs
```

The runtime harness executes the current production source unchanged. It stubs only imported collaborators, H5P core services, and browser DOM primitives.

The browser checklists in `tests/browser/` cover behaviors that cannot be established reliably
with the lightweight Node harness: rendered layout, focus, fullscreen, clipping, actual
iframe/core propagation, timing-sensitive resize behavior, passive autosave, and Reset Session
across partially initialized pages.

Use `tests/browser/interactivebook-1.17-column-1.21.md` for the historical 1.17 compatibility candidate.
The other versioned browser documents are retained as historical verification records.

`column-1.21-compatibility.test.cjs` requires the actual final candidates: clean Column 1.21.0 at
`dd1f5596063127e493494102606d97f0065ef1bf`, public Accordion 1.2.0, AdvancedText 1.3.0 and tooltip
editor 1.2.0. It executes the installed `getUpgrades` selection, upgrade UI click/batch path and
recursive engine with in-memory transport, then the installed PHP validator/dependency traversal.
Cases cover direct/nested chains, a mixed three-chapter book, current valid descendants, normal
filtering, preserved data/optional absence and old-semantics rejection. Negative gates reject
old targets, broken/private Accordion versions, an unrepaired/dirty Column and missing sources.
No target candidate is version-rewritten, fabricated, loaded from a tag, or silently skipped.

Default sources are the sibling Column, Accordion and AdvancedText repositories (editor in `editor/`)
and `C:/wamp64/www/wp-h5p/wp-content/plugins/h5p/h5p-php-library`. Overrides:
`H5P_COLUMN_PAPIJO_121_PATH`, `H5P_ACCORDION_PAPIJO_12_PATH`, `H5P_ADVANCEDTEXT_PAPIJO_13_PATH`,
`H5P_ADVANCEDTEXT_PAPIJO_EDITOR_12_PATH`, `H5P_PLUGIN_ROOT`, `H5P_CORE_PHP_PATH`, `H5P_CORE_JS_PATH`,
`H5P_PHP_BINARY`, and `H5P_LIBRARY_ROOT`. An explicit missing/wrong source fails without fallback.
`H5P_LIBRARY_ROOT` supplies unrelated utility/sibling libraries only, never the candidate chain.
The PHP helper supplies storage and registers actual manifests/semantics verbatim; validation, semantics loading,
and dependency traversal use the original installed H5P classes. Historical 1.16 upgrade coverage
loads that version's manifest and semantics from the `v1.16.0` Git tag. When current sibling
checkouts have moved on, it loads actual Column 1.20.0 and ScaleQuestion 0.2.1 sources from
their release tags into temporary snapshots, retaining the original version assertions.

`npm run verify` enforces production immutability, metadata, the actual release chain and all tests.
Package source preflight is tested without creating an H5P release. The established archive regression
creates and removes tiny synthetic ZIP fixtures only. See [revalidation results](REVALIDATION-1.17.0.md).
