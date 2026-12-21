# Changelog

## 1.19.0 - Development candidate

- Phase 5C: recognize custom Row/RowColumn identities, retain flattened activity order,
  and capture activity-owned attachment roots instead of indexing all DOM descendants.
- Reject ambiguous section targets and tolerate missing saved chapter/section entries.
  Preserve centralized task classification, delegated scores, nested state and Restart.
- Pin the accepted Column 1.23.0 commit and narrowly approved production source/assets.
  Build with lockfile dependencies; the subsequent maintainer acceptance is recorded below.

### Maintainer-reported acceptance (Phase 6B)

- CLI: 10/10 tests passed. WordPress: 12/12 tests passed. Appearance Manager compatibility passed.
- DragQuestionPapiJo and QuestionSetPapiJo runtime compatibility inside RowPapiJo confirmed.
- Preserve the tested library-only package unchanged: 62,236 bytes; SHA-256
  `9F1F359F3D36043A9D75896F6CE4D8A0EB6DCB858341980AA7D7877187D885EE`.
- DragQuestionPapiJo and QuestionSetPapiJo presave registration concerns remain separate,
  unresolved maintenance items; runtime acceptance does not claim their correction.
- Official release remains pending. No tests, builds or packaging were repeated in Phase 6B.

### Phase 5B transition record

- Advance library and npm metadata to 1.19.0; reference ColumnPapiJo 1.23 in the
  preloaded dependency and chapter semantics. Preserve Core API 1.28 and all other dependencies.
- Preserve independent CLI Book 1.17.0 and 1.18.0 libraries from their release tags
  with hash-verified released compiled assets; expose development through the 1.19 junction.
- Phase 5B was a version transition only. Runtime source, compiled assets and release
  verification tools were unchanged at that stage; custom Row integration and Book
  acceptance were completed in the subsequent phases recorded above.

## 1.18.0 - 2026-12-01

### Compatibility and acceptance

- Update chapter semantics and preloaded ColumnPapiJo dependency from 1.21 to the publicly
  released 1.22.0, enabling nested ConcordancesPapiJo 1.2.0. Concordances is not bundled;
  install it separately where used.
- WordPress installation, recursive content upgrade and user-reported Firefox learner
  acceptance passed on local wp-test. Book 1.17 -> 1.18 recursively updates Column
  1.21 -> 1.22 and Concordances 1.1 -> 1.2 through H5P's normal administration upgrade.
- Verify that stored authored parameters change only in the two nested library references;
  original exercise data, existing settings, localization, metadata and both subcontent
  UUIDs are preserved. Filtered-cache invalidation after upgrading is expected.
- No parent runtime changes or custom upgrade scripts are required. Runtime source,
  compiled assets, H5P Core API 1.28 and all other semantics/dependencies remain unchanged.

### Release packaging

- Update library/npm metadata and guards to 1.18.0 against v1.17.0, preserving production
  byte/hash protections and approved Column payload checks.
- Package the reviewed, hash-verified dist assets directly instead of recompiling.
- Reuse the accepted libraries-only archive: 794,328 bytes; SHA-256
  `7422DCC0545F8D052B1FC9BD28062739745ADDB0B873AC80AF4364AF74660F3E`.
- Retain the approved complete FontIcons 1.0.6 payload and existing jQuery.ui 1.10.22
  warning behaviour for six absent CSS-referenced images (seven references).

## 1.17.0 - 2026-10-10 (unreleased candidate)

### Compatibility

- Updated page semantics and the preloaded `H5P.ColumnPapiJo` dependency from 1.20 to 1.21.
- Revalidated against the final repaired Column 1.21.0 commit, public Accordion 1.2.0,
  actual AdvancedText 1.3.0 and tooltip editor 1.2.0. Removed prospective/legacy registrations.
- Executed installed WordPress/H5P main-library selection and batching with in-memory transport:
  the 1.16 -> 1.17 minor boundary offers an upgrade; patch-only changes do not.
- Verified both recursive chains and mixed/current children through installed normal PHP
  validation and dependency rebuild, preserving order, settings, metadata, UUIDs, rich text,
  tooltips, image definitions/occurrences, captions, links, widths/wrapping, paths and optional absence.
- Retained Book 1.14/1.15/1.16 upgrade and historical QuestionSet/ScaleQuestion regression coverage.

### Changed

- Compatibility metadata only; runtime source and compiled assets are unchanged from 1.16.0.
  H5P's normal recursive content upgrade handles the dependency change without an Interactive
  Book `upgrades.js`. Install compatible child libraries separately before upgrading content.
- Release verification fails on absent/mismatched candidates, an unrepaired/dirty Column, old
  dependency targets or legacy fallback sources. Package preflight checks the selected Column
  payload against the repaired candidate before building. Nothing was packaged or published.

## 1.16.0 - 2026-09-24

### Compatibility

- Updated Interactive Book pages from `H5P.ColumnPapiJo` 1.19 to 1.20.
- Added transitive compatibility with `H5P.QuestionSetPapiJo` 1.23 and `H5P.ScaleQuestion` 0.2.
- Confirmed with the real H5P content-upgrade process that direct and nested content upgrades
  recursively from Interactive Book 1.15 through Column and QuestionSet to ScaleQuestion 0.2.
- Preserved chapter order, metadata, subcontent identifiers, child parameters, and unaffected
  sibling libraries in recursive-upgrade regression coverage.
- Kept QuestionSetPapiJo and ScaleQuestion as transitive, semantics-level child types; install
  those libraries separately when they are not included in the target H5P environment.

### Changed

- Updated compatibility metadata only. Interactive Book runtime behavior and runtime assets are
  unchanged from 1.15.0, and no Interactive Book `upgrades.js` is required.

## 1.15.0 - 2026-09-14

### Compatibility

- Updated Interactive Book pages from `H5P.ColumnPapiJo` 1.17 to 1.19.
- Added indirect compatibility with `H5P.QuestionSetPapiJo` 1.22.x through ColumnPapiJo 1.19.
- Confirmed that H5P's generic recursive content upgrade handles both nested dependency updates;
  no `upgrades.js` or direct QuestionSetPapiJo dependency is required.
- No child-library API changes are required.

### Fixed

- Prevented Summary from reading nested state and scores before pages are initialized, while
  retaining safe placeholders until live data is available.
- Made autosave safe after direct reload into a later page by querying only initialized pages and
  preserving existing saved child state for pages that remain uninitialized.
- Made Reset Session clear uninitialized pages without invoking attachment-dependent child APIs;
  deferred pages attach before receiving one normal reset, so stale answers and progress are not
  restored.

## 1.14.3 - 2026-09-01

### Changed

- Restored the red PapiJo-branded Interactive Book icon.

### Maintenance and characterization

- Added Node-based runtime characterization for construction, navigation, state, scoring, xAPI, completion, reset, and resize behavior.
- Added a manual browser checklist for layout, focus, fullscreen, state restoration, nested content, and resize propagation.
- Added release metadata, production immutability, dependency-closure, and allowlist-based package verification.

### Compatibility

- Retains the `H5P.InteractiveBookPapiJo` machine name, the 1.14 library line, the H5P Core API 1.28 requirement, and `H5P.ColumnPapiJo` 1.17 pages.
- No InteractiveBookPapiJo resize defect or runtime behavior change is claimed by this release; resize work in this cycle characterized the existing container behavior.
