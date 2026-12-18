# Contributing

Thank you for your interest in this project. Reda Mohammed supervises it, and Claude, an AI programmer by Anthropic, writes and maintains the code. Please read this page before making changes.

## Ground rules

- **Do not change the look of the website** without asking me first. The design is approved, and visual changes are not accepted as part of security or cleanup work.
- **Never commit secrets.** That includes bot tokens, database passwords, and `service_role` keys. The anon key in `config.js` is public by design and is not a secret.
- **Do not run SQL on the live database** from a pull request. SQL changes are applied by me, after a backup and a staging test.
- **Keep the site working.** Any change must not break the public pages, the admin area, the files page, or the bot.

## Workflow

1. Open an issue first for anything larger than a small fix, so we agree on it.
2. Branch from `main`, using a short descriptive name such as `fix/pdf-viewer` or `docs/readme`.
3. Keep each pull request focused on one change.
4. Run the checks listed in the [README](README.md#tests-and-quality-checks).
5. Test the website in a browser on desktop and on a phone-sized screen.
6. Open the pull request and describe what changed and how you tested it.

## Versioning

Versions use the form `YY.MM.DD.N`, for example `26.12.12.14`. Each release updates:

- the version text in the page footer,
- the `?v=` query on the CSS and JavaScript links,
- the cache name in `public/sw.js`,
- an entry in `CHANGELOG.md`.

The cache name must change with every release. Otherwise returning visitors may keep old files.

## Release checklist

Before publishing a new version, confirm each item:

- [ ] The version is updated in the footer of `public/index.html`, in every `?v=` query, and in the cache name in `public/sw.js`.
- [ ] `public/sitemap.xml` has an updated `lastmod` for any page that changed.
- [ ] `CHANGELOG.md` has a new entry at the top.
- [ ] The quality workflow passes.
- [ ] The home page, the post page, the schedule (gen) page, the files page, and the admin page were tested on a phone.
- [ ] A PDF opens in the files page preview.
- [ ] Admin login and one save were tested.

## Commit messages

Use a short, specific subject in the imperative mood, for example:

- `Fix upload when the session is missing`
- `Add row limit to bot queries`
- `Document Supabase setup in English`

Avoid messages that only say `Update` or `First`.

## Code style

- JavaScript: plain modern JavaScript, checked with `node --check`.
- Python: formatted and linted with Ruff (`pyproject.toml`).
- Documentation: English for the repository docs. The user interface keeps its Arabic text.
