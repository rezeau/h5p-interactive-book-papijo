# H5P Interactive Book PapiJo

Interactive Book PapiJo is an H5P component that presents interactive content in pages and sections. It uses the `H5P.InteractiveBookPapiJo` machine name and `H5P.ColumnPapiJo` pages.

Current release: **1.18.0** (prepared for release)

This metadata-only compatibility release updates chapter semantics and the preloaded dependency
from ColumnPapiJo 1.21 to **1.22**. Column 1.22 permits ConcordancesPapiJo 1.2, which must be
installed separately where used. AdvancedTextPapiJo 1.3, AccordionPapiJo 1.2, QuestionSetPapiJo
1.23 and ScaleQuestion 0.2 remain transitive child types; no direct Book dependencies were added.
Runtime source, compiled assets and H5P Core API 1.28 are unchanged from 1.17.0.

As established in approved Phase 3A, the Book 1.17 -> 1.18 and Column 1.21 -> 1.22 minor
boundaries support H5P's normal recursive content upgrade, including Concordances 1.1 -> 1.2.
No parent runtime changes or custom upgrade scripts are required. Install compatible libraries,
then run the normal content upgrade before saving older content against the new semantics.
Installation alone does not upgrade content. H5P skips recursion through unchanged library
references, so already-current containers must already have valid current descendants.

WordPress installation, recursive content upgrade and Firefox learner acceptance have passed
on local `wp-test`. Content ID 8 upgraded from Book 1.17 to 1.18, with nested Column 1.21 ->
1.22 and Concordances 1.1 -> 1.2. The stored authored parameters changed only in those two
nested library references; both original subcontent UUIDs, authored data, existing behaviour
settings and localization values were preserved. Manual Firefox learner acceptance was
reported by the user. Upgrade-related invalidation of the derived filtered cache is expected
H5P behaviour and does not remove authored parameters.

The [1.17 revalidation report](tests/REVALIDATION-1.17.0.md) and
[1.17 integration checklist](tests/browser/interactivebook-1.17-column-1.21.md) remain historical
records; the 1.18 acceptance results are described above.

## Getting started

Grab all the modules:

```bash
npm install
```

Build project:

```bash
npm run build
```

For this release, run the essential release and production checks:

```bash
npm run verify:release
npm run verify:production
git diff --check
```

Run lint separately as a diagnostic check:

```bash
npm run lint:js
```

Build an allowlist-based H5P release package with the required libraries from the local H5P development environment:

```powershell
pwsh -NoProfile -File tools/build-release-package.ps1 -LibraryRoot <isolated-library-root> -OutputDirectory <output-directory>
```

The release package is a libraries-only archive intended for installation through the H5P library administration page.
Its preflight pins the approved Column 1.22.0 manifest, semantics and declared runtime assets
by SHA-256. Column 1.22.0 is now publicly released. The selected packaging source
`H5P.ColumnPapiJo-1.22` must match those bytes. The builder packages the already reviewed,
hash-verified `dist` assets without recompiling. It follows manifest dependencies;
**ConcordancesPapiJo 1.2.0 is not bundled and must be installed separately where used**.

Reuse the accepted `H5P.InteractiveBookPapiJo-1.18.0.h5p` for public release without rebuilding:
**794,328 bytes**, SHA-256:

```text
7422DCC0545F8D052B1FC9BD28062739745ADDB0B873AC80AF4364AF74660F3E
```

The archive contains Book 1.18.0, Column 1.22.0, FontAwesome 4.5.6, Components 1.0.99,
FontIcons 1.0.6, JoubelUI 1.3.46, Transition 1.0.4, ColorSelector 1.3.1, ShowWhen 1.0.9,
VerticalTabs 1.3.16 and jQuery.ui 1.10.22. The complete FontIcons 1.0.6 library is the approved
packaging source; H5P retains an already installed newer patch such as wp-test's 1.0.11.
The six missing jQuery.ui CSS-referenced icon images are an accepted existing limitation:
the builder reports seven references (one repeated) and retains its existing warning behaviour.
This does not block this accepted release. The command above documents future builds;
use the existing verified archive for this release.
