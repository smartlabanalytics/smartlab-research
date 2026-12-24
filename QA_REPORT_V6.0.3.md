# SMARTRIVIA Lab V6.0.3 — Release QA report

**Date:** 24 December 2026  
**Baseline:** the saved V6.0.0 full package plus V6.0.1 and V6.0.2 patches was compared byte-for-byte with the current GitHub repository checkout (commit `3ecca145fdeae8078b1c2894f4d960315962f68f`); no differences were found.  
**Review scope:** Both supplied QA documents (DOC 01 and DOC 02) and their supporting evidence.  
**Result:** 61 automated browser checks passed; 0 failed. Static checks also passed. Release remains local until the repository owner deploys it.

## DOC 02 — issue-by-issue disposition

| Issue | Risk | Revised behaviour | Validation |
|---|---|---|---|
| BUG-01 | P1 | VI hero uses a system font stack supporting Vietnamese, not Georgia. | VI screenshot and computed-font assertion. |
| BUG-02 | P1 | SVG search control inside a consistent single-row header; remains clickable with mobile menu expanded. | Live baseline header observed at ~116 px; corrected desktop header ~68 px. Tested hit point and Escape. |
| BUG-03 | P2 | Homepage contains usable static hero/content and navigation without JS. | Disabled-JS browser test. Data/search interactivity remains JS-dependent. |
| BUG-04 | P2 | Unified header, menu, controls and links on all 19 entry points. | 19 pages × mobile and desktop; nested path test. |
| BUG-05 | P2 | Reported hero eyebrow, metadata and shared accessible labels localized. Locale persists. | VI strings, titles, metadata and cross-page switch checked. |
| BUG-06 | P3 | Card arrows consistently positioned at bottom right. | Bounds checked at 768 px. |
| BUG-07 | P3 | Larger navigation, text-link and footer tap targets. | Text link heights >=24 px; controls gain larger hit area. |
| BUG-08 | P3 | Landscape co-founder photo displayed with containment instead of destructive crop. | CSS fit assertion; existing photo retained. |
| BUG-09 | P3 | Hash-route titles/descriptions change for About, Research, Academy, Consulting and Join. | Five VI route/meta assertions. |
| BUG-10 | P3 | Disabled historical ticker is no longer injected or requested. | DOM and network assertion. Legacy unreferenced files retained. |

## DOC 01 — additional and overlapping issues

| Report item | Revised behaviour | Evidence |
|---|---|---|
| White-on-white mentor/inquiry banner | Readable headings and banner styling. | Visible H1 and background checks. |
| Data directory/catalogue blank | Populated live CSV results; functional module, year, status and query controls. | Directory 107; Achievements 6; Academy 20; no-match and intentionally empty module states. |
| Search placed below/inside banner | Fixed shared header search across the site. | 38 route/viewport checks; mobile expanded-menu hit test. |
| Desktop hamburger / duplicate Overview / overlap | Inline desktop nav; distinct About links; layer-safe mobile dropdown. | 1280/1920 layout and menu click tests. |
| Academy header and footer | Title integrated into hero; footer readable/full width. | Page checks. |
| Vietnamese font & missed text | Fixed reported hero strings and control labels. | VI checks. |
| Escape / permanent Loading | Correct modal lifecycle and status, focus returned on closing. | Search interaction test. |
| Floating button overlaps SDG/footer | Button disappears when footer enters viewport; anchored right. | Scroll and focus/return test. |
| Different headers/language or missing toggles | Shared navigation controls; localization for verify/inquiry. | Layout, locale, bilingual form and verification tests. |
| CTA alignment | Centered multiline labels. | CSS change; narrow layout verified. |
| Admissions orphan card / footer | 13 cards with responsive grid and full-width last card on 3-column layout. One footer. | Count and footer assertions, mobile and desktop overflow tests. |
| Empty mentor img sources | No empty `src` attributes; proper loading/failure handling. | All route checks; mentor filtering. |
| Old mug and co-founder unavailable | Existing hero image cropped to avoid old logo; corrected co-founder dataset join. | Screenshot; four co-founder profiles and recognition evidence modal. |

## Automated results

- Main suite: **56 passed, 0 failed** — 8 home layout widths (320, 360, 390, 653, 768, 1024, 1280, 1920), 38 production route layouts (19 × 390/1280), 10 functional scenarios.
- Supplementary suite: **5 passed, 0 failed** — cards/tap size/portrait/ticker, GitHub Pages-style subdirectory URLs, banners/footer, mentor filtering, consulting filtering.
- Static checks: 19 HTML entry points, zero duplicate IDs, zero missing static relative href/src paths, all 50 CSV files parse and match the baseline bytes, all root JavaScript files pass Node syntax checks.
- Testing platform: local HTTP server; headless Chromium 158; Playwright; Node 24.24.0. No external forms submitted.
- Raw reports: `tests/qa-results.json` and `tests/qa-visual-results.json`.
- Reproduction: `python tests/regression.py` and `python tests/visual-regression.py` after Playwright and Chromium installation.

## Data, design and deployment notes

- Members, achievements, publications, credentials and programme files were not changed. No invented records were inserted into genuinely empty modules (Events, Insights and Gallery).
- Credential SL-RC-2026-0001 is revoked in the original source data; tests confirm the true status and its translation.
- Original landscape co-founder photo retained; replacement portrait requires a supplied asset. Existing hero illustration retained and cropped to exclude legacy branding.
- Remaining limitation: a full language review of every legacy article or data record, real Windows/macOS/Safari/iOS browser checks, and external submission/delivery integrations were not performed. Layout/behavior was validated locally, not against the yet-to-be-deployed release. No changes have been pushed to GitHub.

## Release acceptance after deployment

1. Confirm the GitHub Pages deployment completed successfully and hard-refresh.
2. Open the live site on desktop and a real mobile device; check EN/VI including navigation.
3. Verify all catalog filters and genuine empty module statuses.
4. Confirm the original credential status and open the inquiry form without submitting a test application.
5. Keep a V6.0.2 backup or revert the release commit if issues arise.
