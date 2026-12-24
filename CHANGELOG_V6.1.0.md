# SMARTRIVIA Lab V6.1.0 — News & Academic Updates
**Release date:** 24 December 2026  
**Baseline:** V6.0.3 FULL (201 files). All previous fixes retained. The cumulative PATCH is compatible with both the verified V6.0.2 baseline and V6.0.3.

## New functionality
- One unified bilingual News archive with the seven user-defined categories and one category selector.
- About dropdown contains a single News link. The existing five main menu groups are unchanged. Home footer's former News & Events link now opens News; About overview also links to it.
- Home displays a compact three-item Latest updates block after research capabilities. No carousel, ticker or popup.
- All cards and individual articles read one CSV (`data/news.csv`), with responsive text/thumbnail layouts, direct article links, share/copy, translated labels, empty/loading/retry states, and accent-insensitive bilingual keyword search.
- URL state preserves category and keyword filters when navigating back from an article. Global Search indexes only published articles; no draft content is displayed there.
- Four initial articles reproduce source evidence already in the website: three recognition stories and one planned admissions notice. Entries use known year only when exact dates were unavailable. No fabricated research, partnerships, events or members' achievements.
- CSV validation, editor guide and expanded regression suite.

## Compatibility & limitations
No existing CSV, image, credential, member, programme or publication data was edited. The News archive is a static GitHub Pages feature, not a backend CMS. CSV and images remain public if committed; draft status hides the article in UI only. Exact dates and news records should be reviewed by Lab before publication; social link previews for client-rendered article URLs may use the page-level metadata in crawlers without JavaScript. Use the previous release if rollback is required.
