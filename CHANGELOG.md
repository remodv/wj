# Changelog

All notable changes to this project are listed here, newest first. Versions use the `YY.MM.DD.N` form.

## 26.12.18.23 (stable)

### Summary
First stable release. It includes the fixes below and a cleaned-up repository.

### Changed
- Repository cleanup: removed the optional Lighthouse audit (`lighthouse.yml`, `lighthouserc.json`).
- Documentation revised for a public audience; the README, CONTRIBUTING and this changelog name the project owner and the programmer.
- Version bumped to `26.12.18.23` in the footer, every `?v=` query, the service worker cache (`wj-v26.12.18.23-r1`), `pyproject.toml`, README and SECURITY.
- Sitemap `lastmod` updated for the home and files pages.

### Fixed
- Timetable print fits on one A4 page, and hidden page content no longer adds a blank first page.
- First visit no longer reloads the page after the service worker takes control, so the timetable tab stays open.
- Pages deploy uses the default `github-pages` artifact name, so a re-run deploy finds its artifact.
- Timetable saving: `save_schedule` inserts a missing day row (`supabase/008_fix_save_schedule.sql`, applied to the live database).

## 26.12.18.20

### Fixed
- `save_schedule` now inserts the day row when it is missing, instead of reporting success without writing. The fix is in `supabase/008_fix_save_schedule.sql`; apply it once to the live database after a backup.
- The Playwright timetable test clicks the real tab button and checks that the view becomes active.
- The staging test sets the JWT claims the way `auth.uid()` reads them.
- Added `supabase/checks/03_no_placeholder_admin.sql`, which fails if `is_admin()` still uses the placeholder UUID.
- README and SECURITY now state PDF.js 4.10.38.
- Timetable print: fits on one A4 page with visible margins; print styles for `@page` moved to `assets/css/print.css`.
- Touch targets on touch screens are at least 44 by 44 px (`assets/css/touch.css`).
- First visit no longer reloads the page: the service worker's first activation fired `controllerchange`, which reloaded the page and returned it to the home tab. Reload now happens only when an existing worker is replaced by an update.
- Timetable print: the sheet is 270 mm high so it stays on one A4 page, and only the timetable is visible while printing.
- Service worker cache name is `wj-v26.12.18.23-r1`.
- Timetable print: other page content is hidden with `display: none`, so the printed PDF no longer starts with a blank page.
- Pages deploy: the artifact is named with the default `github-pages` instead of one containing the run attempt, which failed when the workflow was re-run.

## 26.12.18.18

### Changed
- Version bump across the whole project.
- Service worker cache renamed to `wj-v26.12.18.18-r1` so that browsers pick up the embedded timetable.

## 26.12.17.20

### Changed
- The timetable tab is now part of the home page itself, not a separate page inside a frame. The old print page and its script were removed.
- The offline fallback of the service worker ignores the query string when reading the cache.

## 26.12.17.19

### Changed
- Version bump across the whole project. No change to the site, the files page, the admin area or the bot.

## 26.12.15.11

### Changed
- Version bump. Includes the 26.12.14.10 fixes (home appointment order and admin save result) and the formatting of the minified CSS files and the service worker. No behaviour change in this release.

## 26.12.14.10

### Fixed
- Home page: appointments are now sorted by date before the five nearest are shown. Previously the first five stored items were shown and sorted afterwards, which could hide upcoming appointments.
- Admin page: editing or adding an appointment now reports success only when the database returns `saved`. Other results (`wrong`, `locked`, `bad_data`) show the matching error message.

## 26.12.12.21

This release is a quality and documentation pass. The look and layout are unchanged.

### Security
- Added response headers on the live site: `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`, applied in Cloudflare (Response Header Transform Rules).
- Added `Content-Security-Policy-Report-Only` in Cloudflare. It logs violations without blocking anything. It is not enforced yet.
- The CI pipeline now runs `pip-audit` against the bot's runtime dependencies.

### Quality
- Added a visible keyboard focus style (`:focus-visible`) to all interactive elements.
- Added Open Graph and Twitter card tags to the files page.

### Documentation
- Added a `LICENSE` file (MIT).
- Added `README.ar.md`, an Arabic overview of the project.
- Added a release checklist to `CONTRIBUTING.md`.

### Changed in code
- PDF.js upgraded from 3.11.174 to 4.10.38, loaded as an ES module from jsDelivr on the first preview. This removes the old CVE-2024-4367 exposure in the bundled version.
- Inline `onclick`, `onchange`, and `onkeydown` handlers were replaced with `data-*` attributes and one delegated listener in `assets/js/click-actions.js`.
- The inline scripts in the files page and the print page were moved to `assets/js/files-mount.js` and `assets/js/print.js`. (The print page and `print.js` were removed later, when the timetable was embedded in the home page.)
- The new files are in the service worker precache list.

### Testing
- Added Playwright smoke tests in `e2e/` (home, files, timetable tab, PDF.js module), run by `.github/workflows/e2e.yml` on every pull request.
- Added Lighthouse CI (`lighthouserc.json`, `.github/workflows/lighthouse.yml`) on the live site, weekly and on demand. Accessibility and SEO are errors; performance and best practices are warnings.
- Added `.github/workflows/db-checks.yml`, a manual workflow that runs the Supabase permission checks against a staging project, using the `staging` environment secrets.

### Still open
- `public/assets/js/app.js` (about 1,500 lines) is kept as one file for now. It is planned to be split later, in small steps.
- The Content-Security-Policy can be tightened after this release. Scripts no longer need `'unsafe-inline'` or `'unsafe-eval'`. Styles still need `'unsafe-inline'` because of inline style attributes. `worker-src` must include `https://cdn.jsdelivr.net` for PDF.js.

## 26.12.12.14

This release is a security, quality, and documentation pass. The look and layout of the website are unchanged.

### Security
- The PDF viewer now disables eval in PDF.js (`isEvalSupported: false`). This is the mitigation for CVE-2024-4367. The full upgrade to a patched PDF.js release is still planned.
- The admin upload now checks that a session exists before uploading. A missing session shows an error instead of hanging.
- The bot ignores callback data that is not a valid UUID.
- The bot limits list queries to 200 rows and refuses files over 40 MB.
- The bot streams file downloads to disk above 5 MB instead of holding them in memory.
- Added `supabase/007_hardening.sql` (not applied yet) to remove public `EXECUTE` on admin functions, plus a read-only permission check and a staging test.

### Fixed
- Removed a duplicated `pointerdown` listener that created two ripple effects.
- Removed a duplicated icon from the service worker precache list.
- `app.js` is reformatted from a single line. The program's behavior is the same; I checked that the syntax trees match.

### Changed
- Version bumped to `26.12.12.14` in the footer, asset links, and service worker cache name.
- The sitemap now includes the files page, and its date is updated.
- GitHub Actions are pinned to commit SHAs. The site now deploys only after the quality checks pass.
- Bot dependencies are pinned to the tested versions.

### Added
- English documentation: `README.md`, `bot/README.md`, `supabase/README.md`, `CONTRIBUTING.md`, `SECURITY.md`, and this changelog.
- Quality workflow (`.github/workflows/quality.yml`) with JavaScript syntax checks, Ruff lint and format checks, and bot unit tests.
- Bot unit tests (`bot/tests/`).
- `.gitignore` with secret, Python, and editor rules.
- `pyproject.toml` with Ruff and pytest settings.

### Not changed on purpose
- `supabase/001_auth_admin.sql` still contains the placeholder admin UUID. The live database already has the correct value, so the file is kept as a template for fresh projects.
- The PDF.js version was not upgraded in this release, because a new version needs full testing of PDF viewing.

## Earlier releases

- **26.12.11.11:** service worker update flow, forced-update dialog, files page, and admin tabs.
- **26.12.10:** files page.
- **26.12.04:** gen timetable page and site redesign.
- **26.11.23:** first release on `post.rmsup.site`.
