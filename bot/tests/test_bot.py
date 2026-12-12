"""Unit tests for the pure helpers of the Telegram files bot (no network access)."""

import asyncio
import uuid

import httpx

import bot as wjbot


def test_strip_ext_removes_short_extension():
    assert wjbot.strip_ext("summary.pdf") == "summary"


def test_strip_ext_keeps_names_without_extension():
    assert wjbot.strip_ext("Lesson notes") == "Lesson notes"


def test_file_name_restores_extension_from_storage_path():
    row = {"name": "summary", "storage_path": "abc/summary.pdf"}
    assert wjbot.file_name(row) == "summary.pdf"


def test_file_name_keeps_existing_extension():
    row = {"name": "summary.docx", "storage_path": "abc/x.pdf"}
    assert wjbot.file_name(row) == "summary.docx"


def test_uuid_validation_accepts_real_uuid_and_rejects_garbage():
    assert wjbot.UUID_RE.match(str(uuid.uuid4()))
    assert not wjbot.UUID_RE.match("1 OR 1=1")
    assert not wjbot.UUID_RE.match("eq.injected&select=*")
    assert not wjbot.UUID_RE.match("")


def test_build_markup_has_back_button_only_when_requested():
    folders = [{"id": str(uuid.uuid4()), "name": "F"}]
    files = [{"id": str(uuid.uuid4()), "name": "a.pdf"}]
    with_back = wjbot.build_markup(folders, files, back=True)
    without = wjbot.build_markup(folders, files, back=False)
    assert len(with_back.inline_keyboard) == len(without.inline_keyboard) + 1
    assert with_back.inline_keyboard[-1][0].callback_data == "root"


def test_sb_get_applies_row_limit():
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["params"] = dict(request.url.params)
        return httpx.Response(200, json=[])

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            await wjbot.sb_get(client, "files", {"folder_id": "is.null"})

    asyncio.run(run())
    assert seen["params"]["limit"] == str(wjbot.MAX_ROWS)
    assert seen["params"]["folder_id"] == "is.null"


def test_folder_view_rejects_invalid_id_without_querying():
    calls = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request.url)
        return httpx.Response(200, json=[])

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await wjbot.folder_view(client, "not-a-uuid")

    asyncio.run(run())
    # Only the root listing (folders and root files) may be queried, never the raw id.
    assert all("not-a-uuid" not in str(u) for u in calls)
    assert len(calls) == 2
