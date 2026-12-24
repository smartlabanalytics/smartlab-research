# SMARTRIVIA Lab V6.11 — News Editor & Publishing Workspace

Development baseline: V6.1.0 FULL (215 files). This is the next supplied release named **V6.11**, not V6.1.1. Cumulative PATCH compatible with V6.0.2, V6.0.3 and V6.1.0.

- New dedicated `management/news-editor.html` with responsive Vietnamese authoring workspace (not a sixth public menu).
- Raw notification import using local rule-based recognition; WCSC 2027 example, classification, documented acceptance status and duplicate detection.
- Copy AI editing prompt and import validated bilingual JSON; no external AI network call from this static app, no API secret.
- EN/VI article and card previews, editable full CSV schema, stable article IDs, review gate, local-image upload and validation.
- Load current live CSV or manual CSV offline; edit existing records, search, save/restore private JSON session.
- Export a ZIP with repository-relative CSV and referenced new images plus CSV-only export. New draft records stay out of public output; existing draft values are retained when still draft. Prevent export while unsaved and block stale live CSV.
- WCSC sample is included only as editor input; no new news published. Original 51 CSVs and existing assets unchanged, all previous bug fixes retained.

See `NEWS_EDITOR_GUIDE_V6.11.md` and `QA_REPORT_V6.11.md` for operation, tests, and limitations. Actual deployment requires an authorized GitHub commit; no backend auto-publishing or authentication is included.
