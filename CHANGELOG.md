# Changelog

All notable changes to this project are listed here, newest first. Versions use the `YY.MM.DD.N` form.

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
- No `LICENSE` file has been added yet. This decision belongs to the project owner.

## Earlier releases

- **26.12.11.11:** service worker update flow, forced-update dialog, files page, and admin tabs.
- **26.12.10:** files page.
- **26.12.04:** gen timetable page and site redesign.
- **26.11.23:** first release on `post.rmsup.site`.
