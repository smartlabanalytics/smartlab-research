# SMARTRIVIA Lab — V6.1.0 News & Academic Updates QA

**Date:** 24 December 2026  
**Implementation baseline:** V6.0.3 FULL, 201 files extracted from the verified release ZIP. The cumulative PATCH also includes the V6.0.3 fixes relative to the earlier V6.0.2 source (GitHub commit `3ecca145fdeae8078b1c2894f4d960315962f68f`).

## Acceptance matrix

| Requirement | Implementation | QA |
|---|---|---|
| Keep navigation simple | Five main groups unchanged; one News item in existing About dropdown; existing homepage footer News link repointed | Passed |
| Natural homepage integration | A compact 3-card editorial preview below capabilities, before people; no ticker, carousel or popup | Passed |
| One page, seven categories | `news.html` plus native category selector with all 7 groups; direct article view uses the same page | Passed |
| Research and achievement storytelling | Bilingual title, brief, text, optional evidence image, source link and direct shareable URL | Passed |
| Single data source | `data/news.csv`, validated loader reused by news, preview and global search | Passed |
| Bilingual search | EN/VI locale, accent-insensitive search, combination of category and text; reset and URL persistence | Passed |
| Accurate empty states | Missing records, unmatched queries, invalid IDs and fetch error/retry states | Passed |
| Editorial control | Published records only in UI and global search; draft status explicitly not a security boundary | Passed |
| Safe content | Plain text rendering, rejects unsafe source URL and image paths | Passed |
| Responsive design | News archive at 320/390/768/1280/1920 px; article at 320/390/1280; thumbnail fit check prevents text/image overlap | Passed |
| Subdirectory deployment | Tested under a GitHub Pages-like path, including nested Student Services navigation | Passed |
| Existing stability | V6.0.3 tests re-run, including existing directory, search, verify, mentorship and admissions | Passed |
| Existing data integrity | All 50 pre-existing CSV files match baseline bytes; no existing assets or credentials changed | Passed |

## Results

- **Main browser regression:** 58 passed / 0 failed (20 production entry points, two viewport widths, plus eight homepage sizes and ten functional checks).
- **Supplementary visual regression:** 5 passed / 0 failed.
- **News-specific browser regression:** 22 passed / 0 failed, including viewport and non-overlap checks, home/card updates, menus, all categories, Vietnamese search, filters/URL state, individual article and source, copy-link, global search, draft visibility, auto-updates from a newly published CSV row, malicious markup/URL rejection, retry and JS-disabled fallback.
- **Total:** 85 passed / 0 failed.
- **Offline validation:** 20 HTML entry points, zero duplicate IDs, zero missing relative static links, all root JavaScript syntax checks passed. 50 existing CSV files unchanged and 1 new CSV validated using the Python editor tool.
- **Visual review:** rendered Home News preview, desktop News archive, mobile Vietnamese archive, and desktop article. Initial thumbnail overlap found and corrected; checks were re-run on corrected layout.
- **Raw JSON reports:** `tests/qa-results-v610.json`, `tests/qa-visual-results-v610.json`, `tests/qa-news-results-v610.json`.

## Initial News catalogue

Four articles sourced from the existing `data/achievements.csv`, its linked evidence images, and `data/admissions.json`/calendar:

| Category | Count |
|---|---:|
| Awards & Recognition | 3 |
| Events & Announcements | 1 |
| Research Highlights | 0 |
| Academic Engagement | 0 |
| Partnerships | 0 |
| Member Achievements | 0 |
| Research & Innovation | 0 |

The initial records describe individual recognition as such, not institutional ranking. The admissions notice is explicitly planned, not admission confirmation. Exact article dates were not provided in the underlying source, so only the known year is displayed. No candidate/provisional publication converted into a confirmed publication news story. Five categories are operational but not populated until approved factual news is supplied.

## Release limitations

Testing used local headless Chromium 158 with a local HTTP server, including a repository-like path. Safari/iOS and real-device screenshots were not tested. Social media crawlers without JavaScript may display the page-level metadata rather than article-specific metadata. The feature is CSV-backed/static on GitHub Pages; no backend admin, private drafts, live auto-posting, account authentication or submission service is included. No repository push has been performed.

## Reproduce

```bash
python tests/validate-news.py
python -m pip install playwright
python -m playwright install chromium
python tests/regression.py
python tests/visual-regression.py
python tests/news-regression.py
```

See `NEWS_EDITOR_GUIDE.md` for the category codes, CSV schema, authoring and review workflow.
