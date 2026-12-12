# Telegram Files Bot

This bot lets students browse the lesson folders of Wajibat Bacher and receive the files in Telegram. I (Reda Mohammed) own and supervise it. Claude wrote the code.

## How it works

1. A user sends `/start` (or any text message).
2. The bot shows the root folders and files as inline buttons.
3. Tapping a folder shows its contents with a back button.
4. Tapping a file downloads it from the public Supabase Storage bucket `files` and sends it as a Telegram document.

The bot only reads data. It uses the public **anon** key, and Row Level Security in Supabase decides what it can see.

## Limits

- Each list shows at most **200** items.
- Files larger than **40 MB** are refused, matching the bucket limit.
- The bot downloads files in chunks and spills large ones to a temporary file, so memory stays low.
- Button data must be a valid UUID. Anything else is ignored.

## Configuration

Set these environment variables. Never put them in the code or commit them.

| Variable | Meaning |
| --- | --- |
| `BOT_TOKEN` | Token from BotFather |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | The public anon key |

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r bot/requirements.txt
python bot/bot.py
```

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
python -m pip install -r bot\requirements.txt
python bot\bot.py
```

## Dependencies

`requirements.txt` pins the exact versions I tested: `python-telegram-bot` 21.11.1 and `httpx` 0.29.0. To update them, install the new versions, run the tests, and only then update the pins.

## Tests

```bash
python -m pip install -r bot/requirements-dev.txt
python -m pytest
ruff check bot
ruff format --check bot
```

The tests cover the helper functions and the query limits. They do not contact Telegram or Supabase.
