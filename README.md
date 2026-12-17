# Wajibat Bacher (واجبات باچر)

**Wajibat Bacher** is a static website and Telegram bot I built for my class group. It helps students see the daily timetable, write the daily homework post, check appointments, and download lesson files. The live site is **https://wj.rmsup.site**.

I am **Reda Mohammed (رضا محمد)**, the mentor and supervisor of this project. I design the features and decide what the project needs. **Claude** (an AI model by Anthropic) is the programmer who wrote and maintains the code in this repository.

Version: **26.12.17.19**

---

## What it does

- **Post generator.** Builds the daily homework post in the Telegram message style, with the timetable, homework, exams, and contact details.
- **Printable timetable.** A weekly timetable page that prints on one A4 page.
- **Appointments.** Lists upcoming and past appointments.
- **Files page.** Public list of lesson files in folders, with a PDF preview.
- **Admin area.** A protected page where I manage the schedule, subjects, roles, supervisors, appointments, and files. Only one admin account can write data.
- **Telegram files bot.** Lets students browse folders and receive files in Telegram.

## Repository layout

```
.
├── .github/workflows/   Deployment (GitHub Pages) and quality checks
├── bot/                 Telegram files bot, its tests, and Python requirements
├── public/              The static website published to GitHub Pages
│   ├── admin/           Admin area
│   ├── assets/          CSS, JavaScript, and the printable timetable
│   ├── files/           Public files page
│   ├── fonts/           Self-hosted fonts
│   └── images/          Icons and logo
├── supabase/            SQL migrations and database setup notes
│   └── checks/          Read-only and staging-only checks
├── CHANGELOG.md         What changed in each version
├── CONTRIBUTING.md      How to propose and test changes
├── SECURITY.md          How to report a security problem
└── pyproject.toml       Python lint and test settings
```

## Running the website locally

The website is plain HTML, CSS, and JavaScript. It has no build step. Serve the `public/` folder with any static HTTP server, for example:

```bash
python3 -m http.server 8000 --directory public
```

Then open `http://localhost:8000/`. Do not open the files with `file://`, because the browser blocks some features in that mode.

The website reads and writes data through Supabase. To use your own project, follow [`supabase/README.md`](supabase/README.md) first.

## Running the Telegram bot

See [`bot/README.md`](bot/README.md) for the full steps. In short:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r bot/requirements.txt
export BOT_TOKEN=...            # from BotFather; never commit it
export SUPABASE_URL=...         # your project URL
export SUPABASE_ANON_KEY=...    # the public anon key; never a service_role key
python bot/bot.py
```

## Tests and quality checks

Run these before opening a pull request:

```bash
python -m pip install -r bot/requirements-dev.txt
ruff check bot
ruff format --check bot
python -m pytest
find public -name '*.js' -print0 | xargs -0 -n1 node --check
```

The same checks run automatically in GitHub Actions (`quality.yml`). The website is deployed only after these checks pass.

## Deployment

Pushing to `main` runs the quality checks and then publishes `public/` to GitHub Pages. The custom domain `wj.rmsup.site` is configured in the repository's Pages settings.

## Security

- The Supabase key in `public/assets/js/config.js` is the **anon** key. It is public by design. The real protection comes from Row Level Security and the admin functions in the database.
- Never commit a `service_role` key, a database password, or a bot token.
- Read [SECURITY.md](SECURITY.md) to report a problem.

## Known limitations

- The admin account is identified by one user ID in the database SQL and one in the frontend. Both must match. See `supabase/README.md`.
- The PDF viewer uses PDF.js 3.11.174 with eval disabled. Upgrading to a patched release is planned and needs full testing (see `CHANGELOG.md`).
The code is licensed under the MIT License. See the `LICENSE` file. The content of the lesson files uploaded to the files page is not covered by this license.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Short version: branch from `main`, keep changes focused, run the checks above, and open a pull request.

## Credits

- **Reda Mohammed (رضا محمد):** project owner, mentor, and supervisor.
- **Claude (Anthropic):** programmer, responsible for the code, tests, and documentation.
