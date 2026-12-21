# InteractiveBookPapiJo 1.19 Row acceptance — maintainer confirmed

Candidate: Book 1.19.0, accepted Column 1.23.0 at
`63a98959a532178ee0b769edf8231abb3e449afc`, RowPapiJo 1.0 and RowColumnPapiJo 1.0.
Phase 6B records the maintainer-reported results: **CLI 10/10 passed**,
**WordPress 12/12 passed**, and **Appearance Manager compatibility passed**.
DragQuestionPapiJo and QuestionSetPapiJo runtime compatibility inside RowPapiJo is confirmed.
These results are reported by the maintainer, not independently rerun in Phase 6B.
The earlier Node coverage remains separate evidence. Official release is pending.

Tested package: `H5P.InteractiveBookPapiJo-1.19.0.h5p`, **62,236 bytes**, SHA-256:

```text
9F1F359F3D36043A9D75896F6CE4D8A0EB6DCB858341980AA7D7877187D885EE
```

The package contains only Book 1.19; declared dependencies, including Column 1.23,
are installed separately. Its production source and compiled assets remain unchanged.

The integration checklist below is retained as scope reference; historical official Row
conversion remains a separate migration review, not an automatic conversion claim.

1. Author and reopen a Book with ordinary activities before and after a Row, two
   RowColumns with several mixed task/text activities, and a compound activity.
   Verify authored UUIDs survive save/reopen and compatible copy/paste.
2. Verify each activity root has its own matching section ID. Row wrappers and
   compound internals have none. Sidebar, summary, URL/deep links and header links
   must scroll/focus the intended activity, including later lazy chapters.
3. Answer tasks independently. Check task counts, progress, summary and xAPI reports;
   totals must equal the activities exactly once and omit structural wrappers.
4. Reload from saved answers on a later chapter. Visit all chapters, including ones
   not initialized at reload. Restart from the summary and verify answers, scores,
   completion, progress markers and saved state clear, including deferred resets.
5. Verify the ordinary no-Row Book path, manual progress mode and summary navigation.
   Exercise malformed/skipped entries in controlled fixtures; no other activity
   may acquire a mismatched or duplicate section target.
6. Check narrow widths with sidebar open, responsive stacking, activity expansion,
   focus, clipping, fullscreen and inherited Appearance Manager styling.
7. Separately validate the normal Book 1.18 -> 1.19 / Column 1.22 -> 1.23 upgrade
   with compatible existing content. Historical official Row conversion is outside
   this candidate's automatic migration scope; preserve originals for separate review.

Existing container limitation observed while creating defensive fixtures: Column's
separator path can fail for a Row with a trailing empty child and no `useSeparator`
value. The focused real-container fixture uses the editor's `auto` value. No sibling
code was changed; verify normal authored separator values and incomplete editor entries.

## Separate outstanding maintenance items

- **DragQuestionPapiJo presave registration:** the earlier investigation identified
  the installed `H5P.DragQuestionPapiJo 1.14` handler registering `H5P.DragQuestion`
  rather than the customized machine name. Verify and correct its registration in
  that child library under a separate maintenance task, then verify editor-side
  maximum-score delegation through RowColumn and Row. No correction is claimed here.
- **QuestionSetPapiJo presave registration:** the earlier investigation identified
  the installed `H5P.QuestionSetPapiJo 1.23` handler registering `H5P.QuestionSet`
  rather than the customized machine name. Verify and correct its registration in
  that child library under a separate maintenance task, then verify editor-side
  maximum-score delegation through RowColumn and Row. No correction is claimed here.

A missing correctly named handler can leave editor-side presave maximum scores at zero.
The confirmed runtime compatibility of these activities does not resolve or validate
their presave registrations. Neither child library was modified by this integration.
