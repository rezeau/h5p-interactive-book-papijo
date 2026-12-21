# H5P Interactive Book PapiJo

Interactive Book PapiJo is an H5P component that presents interactive content in pages and sections. It uses the `H5P.InteractiveBookPapiJo` machine name and `H5P.ColumnPapiJo` pages.

Current release: [**1.18.0**](https://github.com/rezeau/h5p-interactive-book-papijo/releases/tag/v1.18.0)

Development candidate: **1.19.0**, referencing **ColumnPapiJo 1.23**. Phase 5C adds
custom Row section discovery and maps actual activity instances to their owning DOM
containers during chapter attachment. Structural Row wrappers and internal containers
of compound activities receive no Book section IDs. RowColumn parameters remain flattened.
Temporary activity attach hooks preserve arguments, return values and receiver, and are
restored even when attachment fails. Missing saved chapters/sections default to unfinished.

Activities are matched to authored entries by UUID and machine name. Empty entries are
skipped; legacy entries without an authored UUID use compact order and the instance UUID.
Mismatched or ambiguous authored identities are omitted from Book sections. Missing roots,
duplicate section UUIDs, conflicting DOM IDs or shared roots never borrow another target.
These defensive omissions do not alter delegated activity scoring or nested activity state.
The saved-state schema, centralized Column task classification and delegated score/reset
contracts remain unchanged. Historical official Row content still requires separate migration review.

The production build uses the installed lockfile versions. Release guards permit only
one pinned production source change (`pagecontent.js`), pin all seven compiled assets,
and require the clean accepted ColumnPapiJo 1.23.0 commit
`63a98959a532178ee0b769edf8231abb3e449afc`. Core API remains 1.28.
RowPapiJo 1.0 and RowColumnPapiJo 1.0 must be installed separately where used.

Book 1.19.0 is the accepted development candidate; official release remains pending.
The maintainer reports **10/10 CLI tests** and **12/12 WordPress tests** passed, including
Appearance Manager compatibility. DragQuestionPapiJo and QuestionSetPapiJo runtime
compatibility inside RowPapiJo is confirmed. These are maintainer-reported acceptance
results, separate from the earlier focused Node checks; no tests were repeated in Phase 6B.
See the [1.19 acceptance record](tests/browser/interactivebook-1.19-row.md), including two
separate outstanding presave registration maintenance items. Runtime acceptance does not
establish that those editor-side registration concerns have been corrected.

The following compatibility and acceptance results describe the published **1.18.0** release.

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

For the current 1.19.0 candidate, run the focused regression command documented in
[tests/README.md](tests/README.md), followed by the release and production checks below.
The broad historical upgrade matrix targets older versions and is not 1.19 acceptance.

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

The accepted local library-only test package is `H5P.InteractiveBookPapiJo-1.19.0.h5p`: **62,236 bytes**, SHA-256 `9F1F359F3D36043A9D75896F6CE4D8A0EB6DCB858341980AA7D7877187D885EE`. It contains Book 1.19 only; Column 1.23 and other dependencies must be installed separately. The tested package is unchanged and has not been published.

The following published archive details describe 1.18.0, not the 1.19.0 test package.

Install the published libraries-only archive through the H5P library administration page.
The tagged 1.18.0 preflight pins the approved Column 1.22.0 manifest, semantics and declared runtime assets
by SHA-256. Column 1.22.0 is now publicly released. The selected packaging source
`H5P.ColumnPapiJo-1.22` must match those bytes. The builder packages the already reviewed,
hash-verified `dist` assets without recompiling. It follows manifest dependencies;
**ConcordancesPapiJo 1.2.0 is not bundled and must be installed separately where used**.

Download the published `H5P.InteractiveBookPapiJo-1.18.0.h5p` from the release page.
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
The command above documents future builds.

