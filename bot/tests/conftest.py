"""Test setup: bot.py reads its settings from the environment at import time."""

import os
import sys
from pathlib import Path

os.environ.setdefault("BOT_TOKEN", "123:test-token")
os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_ANON_KEY", "test-anon-key")

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
