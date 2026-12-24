# SMARTRIVIA Lab V6.11 — QA

**Release:** V6.11 (next release name requested; not V6.1.1).  
**Baseline:** V6.1.0 FULL, 215 files byte-verified against the previous release archive.  
**Scope:** News Editor / import and packaging, with legacy V6.0.3 fixes and V6.1.0 public News preserved.

## Acceptance

| Requirement | Result |
|---|---|
| Dedicated authoring tool, unchanged public five-group navigation | PASS |
| Raw notice import, WCSC example, duplication of pasted notice | PASS |
| Accurate acceptance status; no invented date/source or claim of publication/indexing | PASS |
| EN/VI preview and validation, plain text rather than executing HTML | PASS |
| Copyable ChatGPT prompt and validated JSON input (manual AI round trip) | PASS |
| 7 categories, stable article ID, existing record edit and search | PASS |
| Approval gate and source/date validation, unsafe URLs rejected | PASS |
| New draft excluded from public export, 4 existing original records retained | PASS |
| New validated image included with CSV in ZIP, CRC and binary verification | PASS |
| Export readable by existing public News parser (synthetic fifth article in test only) | PASS |
| Private JSON workspace restoration with attached image | PASS |
| Stale live CSV detection and malformed CSV protection | PASS |
| Offline file:// mode with manual CSV input | PASS |
| Responsive 320/390/768/1280/1920 editor, visually checked desktop/mobile | PASS |
| Existing public site regression suite | PASS |

## Results

- Core browser regression: 58 passed / 0 failed.
- Supplementary visual regression: 5 passed / 0 failed.
- Public News regression: 22 passed / 0 failed.
- Editor browser regression: 14 passed / 0 failed (including 5 layout widths, duplicate pasted WCSC sample, draft isolation, bilingual preview, AI copy/import, validation, update ZIP, private session, stale live CSV, offline file open, malformed CSV, edit and five-menu check).
- **Total: 99 passed / 0 failed**.
- Static: 21 HTML entry points (20 public + editor), no duplicate IDs or missing relative href/src, root and editor JS syntax checks passed; all 51 existing CSVs and 35 files under assets verified unchanged. Offline news validator passes.
- All tests use local HTTP/file servers, headless Chromium 158 and Playwright. No repository write, external AI request, real article publication or account action performed. Synthetic test article and image never enter release content.
- Raw JSON test reports: `tests/qa-results-v611.json`, `tests/qa-visual-results-v611.json`, `tests/qa-news-results-v611.json`, `tests/qa-editor-results-v611.json`.

## Delivery boundaries

The local rule-based import is not a general translation model. For supported acceptance messages it generates a grounded bilingual template; for other topics it preserves source text and offers the ChatGPT prompt/JSON workflow or manual editing. No API call, embedded credentials, automated GitHub commit, or private CMS. Source/date verification and approval remain human responsibilities. The public site only changes after GitHub deployment. WCSC sample is an unverified user-provided notice; the tool does not treat it as a published Scopus paper. No actual WCSC article is added to news.csv. Browser tests do not cover real Safari/iOS; file:// manual import cannot verify live CSV freshness, so use latest source.

## Reproduce

```bash
python tests/validate-news.py
python -m pip install playwright
python -m playwright install chromium
python tests/regression.py
python tests/visual-regression.py
python tests/news-regression.py
python tests/news-editor-regression.py
```

Use `CHROMIUM_EXECUTABLE` if using an existing Chromium binary. For local offline use, open `management/news-editor.html` and manually select repository `data/news.csv`.
