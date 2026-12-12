"""
بوت ملفات واجبات باچر (Telegram)
يقرأ المجلدات والملفات من Supabase ويرسل الملف للمستخدم.

المتغيرات المطلوبة في البيئة (لا تُكتب في الكود):
  BOT_TOKEN           توكن البوت من BotFather
  SUPABASE_URL        رابط مشروع Supabase
  SUPABASE_ANON_KEY   مفتاح anon (للقراءة فقط)

المكتبات:
  pip install "python-telegram-bot>=21" httpx
"""

import logging
import os
import re
import tempfile
from urllib.parse import quote

import httpx
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, InputFile, Update
from telegram.constants import ChatAction
from telegram.error import BadRequest
from telegram.ext import (
    Application,
    CallbackQueryHandler,
    CommandHandler,
    ContextTypes,
    MessageHandler,
    filters,
)

logging.basicConfig(
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    level=logging.INFO,
)
log = logging.getLogger("wj-bot")

BOT_TOKEN = os.environ["BOT_TOKEN"]
SB_URL = os.environ["SUPABASE_URL"].rstrip("/")
SB_KEY = os.environ["SUPABASE_ANON_KEY"]
BUCKET = "files"

# Upper bound per list query, so a large folder cannot flood memory or Telegram's keyboard.
MAX_ROWS = 200
# Matches the 40 MB limit of the Supabase "files" bucket.
MAX_FILE_BYTES = 40 * 1024 * 1024
UUID_RE = re.compile(
    r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"
)

WELCOME = "مرحباً بك في بوت ملفات واجبات باچر\nهنا تجد ما تحتاجه من ملفات\n\nإعداد وبرمجة : رضا محمد"
FOLDER_PROMPT = "اختر ملفاً لتحميله"
EMPTY = "لا توجد ملفات بعد"
NOT_FOUND = "الملف غير متوفر حالياً"
SERVICE_ERROR = "تعذّر الاتصال بالخدمة، حاول مرة أخرى لاحقاً"

HEADERS = {"apikey": SB_KEY, "Authorization": f"Bearer {SB_KEY}"}
ORDER = "pinned.desc,sort_order.asc,name.asc"


# ---------- Supabase ----------


async def sb_get(client: httpx.AsyncClient, table: str, params: dict) -> list:
    query = {"select": "*", "limit": str(MAX_ROWS), **params}
    r = await client.get(
        f"{SB_URL}/rest/v1/{table}",
        params=query,
        headers=HEADERS,
        timeout=15,
    )
    r.raise_for_status()
    return r.json()


# ---------- مساعدات العرض ----------


def strip_ext(name: str) -> str:
    i = name.rfind(".")
    return name[:i] if 0 < i and len(name) - i <= 6 else name


def file_name(row: dict) -> str:
    name = row["name"]
    if "." not in name and "." in row["storage_path"]:
        name += "." + row["storage_path"].rsplit(".", 1)[-1]
    return name


def build_markup(folders: list, files: list, back: bool) -> InlineKeyboardMarkup:
    rows = [
        [InlineKeyboardButton(f"📁 {f['name']}", callback_data=f"f:{f['id']}")] for f in folders
    ]
    rows += [
        [InlineKeyboardButton(strip_ext(x["name"]), callback_data=f"d:{x['id']}")] for x in files
    ]
    if back:
        rows.append([InlineKeyboardButton("⬅️ رجوع", callback_data="root")])
    return InlineKeyboardMarkup(rows)


async def root_view(client: httpx.AsyncClient):
    folders = await sb_get(client, "folders", {"order": ORDER})
    files = await sb_get(client, "files", {"folder_id": "is.null", "order": ORDER})
    text = WELCOME if folders or files else f"{WELCOME}\n\n{EMPTY}"
    return text, build_markup(folders, files, back=False)


async def folder_view(client: httpx.AsyncClient, folder_id: str):
    if not UUID_RE.match(folder_id):
        return await root_view(client)
    folder = await sb_get(client, "folders", {"id": f"eq.{folder_id}"})
    if not folder:
        return await root_view(client)
    name = folder[0]["name"]
    files = await sb_get(client, "files", {"folder_id": f"eq.{folder_id}", "order": ORDER})
    body = FOLDER_PROMPT if files else EMPTY
    return f"📁 {name}\n\n{body}", build_markup([], files, back=True)


# ---------- المعالجات ----------


async def send_root(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    client = context.application.bot_data["http"]
    text, markup = await root_view(client)
    await update.message.reply_text(text, reply_markup=markup)


async def on_start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    await send_root(update, context)


async def on_text(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    await send_root(update, context)


async def edit(query, text: str, markup: InlineKeyboardMarkup) -> None:
    try:
        await query.edit_message_text(text, reply_markup=markup)
    except BadRequest as e:
        # تيليغرام يرفض التعديل إن لم يتغير شيء، وهذا لا يعني خطأ
        if "not modified" not in str(e).lower():
            raise


async def send_file(context: ContextTypes.DEFAULT_TYPE, chat_id: int, file_id: str) -> None:
    client = context.application.bot_data["http"]
    if not UUID_RE.match(file_id):
        await context.bot.send_message(chat_id, NOT_FOUND)
        return

    rows = await sb_get(client, "files", {"id": f"eq.{file_id}"})
    if not rows:
        await context.bot.send_message(chat_id, NOT_FOUND)
        return

    row = rows[0]
    await context.bot.send_chat_action(chat_id, ChatAction.UPLOAD_DOCUMENT)

    url = f"{SB_URL}/storage/v1/object/public/{BUCKET}/{quote(row['storage_path'], safe='/')}"
    # Stream the download into a temporary file (spills to disk above 5 MB)
    # instead of holding the whole body in memory.
    with tempfile.SpooledTemporaryFile(max_size=5 * 1024 * 1024) as buf:
        async with client.stream("GET", url, timeout=120) as r:
            r.raise_for_status()
            total = 0
            async for chunk in r.aiter_bytes():
                total += len(chunk)
                if total > MAX_FILE_BYTES:
                    log.warning("File %s exceeds the size limit", file_id)
                    await context.bot.send_message(chat_id, SERVICE_ERROR)
                    return
                buf.write(chunk)
        buf.seek(0)
        await context.bot.send_document(
            chat_id,
            document=InputFile(buf, filename=file_name(row)),
        )


async def on_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    query = update.callback_query
    await query.answer()
    client = context.application.bot_data["http"]
    data = query.data or ""
    chat_id = query.message.chat_id

    try:
        if data == "root":
            text, markup = await root_view(client)
            await edit(query, text, markup)
        elif data.startswith("f:"):
            text, markup = await folder_view(client, data[2:])
            await edit(query, text, markup)
        elif data.startswith("d:"):
            await send_file(context, chat_id, data[2:])
        # Unknown callback data is ignored on purpose.
    except httpx.HTTPError:
        log.exception("Supabase request failed")
        await context.bot.send_message(chat_id, SERVICE_ERROR)


async def on_error(update: object, context: ContextTypes.DEFAULT_TYPE) -> None:
    log.error("Unhandled error", exc_info=context.error)


# ---------- التشغيل ----------


async def post_init(application: Application) -> None:
    application.bot_data["http"] = httpx.AsyncClient()


async def post_shutdown(application: Application) -> None:
    await application.bot_data["http"].aclose()


def main() -> None:
    app = (
        Application.builder()
        .token(BOT_TOKEN)
        .post_init(post_init)
        .post_shutdown(post_shutdown)
        .build()
    )
    app.add_handler(CommandHandler("start", on_start))
    app.add_handler(CallbackQueryHandler(on_callback))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, on_text))
    app.add_error_handler(on_error)
    app.run_polling(allowed_updates=Update.ALL_TYPES)


if __name__ == "__main__":
    main()
