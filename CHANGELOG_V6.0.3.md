# SMARTRIVIA Lab — V6.0.3
**Release date:** 24 December 2026  
**Release type:** QA and stability patch  
**Baseline:** V6.0.2, GitHub commit `3ecca145fdeae8078b1c2894f4d960315962f68f`

## Changes

- Shared responsive navigation, search and language controls across all 19 live HTML entry points; duplicate Overview links removed. Mobile navigation is scrollable and no longer covers the search control.
- Restored readable mentors, mentorship and inquiry titles/banners; consistent full-width, high-contrast footer; back-to-top avoids footer content.
- Replaced Vietnamese hero font fallback with a system font stack; translated the reported hero strings, route metadata, shared controls, certificate verification and mentorship enquiry fields. Language preference persists across pages.
- Added a usable static homepage and navigation fallback when JavaScript is blocked. Interactive data modules still require JavaScript.
- Repaired directory/catalogue data ingestion and filters with explicit loading, missing-data, empty and error states; retained actual published CSV records.
- Repaired co-founder/profile joins and image handling; preserved all original profile records, images and credentials.
- Improved card arrows, hit areas, CTA text alignment, admissions grid and portrait presentation. Cropped legacy branding out of the existing hero photograph instead of replacing it.
- Fixed search Escape handling, loading status, focus restoration and predictable fetch timeouts.
- Prevented loading the disabled admissions ticker from the homepage.
- Added a repeatable Playwright regression suite and versioned script/style URLs to aid deployment cache invalidation.

## Data integrity

No publication, membership, credential, programme or other source CSV was modified. Directory reads 107 records in this release snapshot; the Achievements and Academy modules contain 6 and 20 records respectively. Events, Insights and Gallery have header-only source files: the corrected UI reports no published records rather than inventing content. The supplied certificate test code SL-RC-2026-0001 is revoked in the source and correctly remains revoked.

## Deployment

Use the incremental PATCH archive on a repository already on V6.0.2, or the FULL archive for a clean repository snapshot. Extract locally; commit and push the **contents**, not the ZIP itself. The archives have repository-root-relative paths. Review the changes before deploying to GitHub Pages. See `UPDATE_V6.0.3.txt` and the QA report for the validation procedure.

## Known limitations

The existing landscape portrait is retained and displayed without destructive cropping. Full translation of every legacy article or data record is outside the reported defect scope. External submissions, email delivery and third-party services were not exercised. Local browser tests use Chromium; real iOS/Safari and Windows font rendering still warrant a post-deployment check. No public deployment or repository push is performed by this release preparation.
