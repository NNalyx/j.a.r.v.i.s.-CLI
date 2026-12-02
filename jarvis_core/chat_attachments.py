"""Persistent copies of files explicitly attached to a Jarvis chat."""

import json
import mimetypes
import os
import re
import shutil
import stat
from pathlib import Path
from uuid import uuid4


MAX_SIZE = 20 * 1024 * 1024
CHUNK_SIZE = 256 * 1024
MAX_FILES = 5
MARKER = "JARVIS_ATTACHMENT:"
ATTACHMENT_ID = re.compile(r"[a-f0-9]{32}")
CODE_FENCE = re.compile(r"^(`{3,}|~{3,})(.*)$")
PREVIEW_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp", "image/avif"}


def split_markup(text, *, streaming=False):
    if MARKER not in text and (not streaming or "JARVIS_" not in text):
        return text, []
    lines = text.splitlines(keepends=True)
    visible, paths = [], []
    fence = ""
    for line in lines:
        stripped = line.lstrip()
        delimiter = CODE_FENCE.match(stripped.rstrip("\r\n"))
        if delimiter:
            marker = delimiter[1]
            if not fence:
                fence = marker
            elif marker.startswith(fence) and not delimiter[2].strip():
                fence = ""
            visible.append(line)
            continue
        if fence or not stripped.startswith(MARKER):
            visible.append(line)
            continue
        if streaming:
            continue
        try:
            path = json.loads(stripped[len(MARKER):])
        except ValueError:
            path = None
        paths.append(path if isinstance(path, str) else "")
    if streaming and not fence and lines and visible and visible[-1] == lines[-1]:
        last = lines[-1].lstrip()
        if not last.endswith(("\n", "\r")) and last.startswith("JARVIS_") and MARKER.startswith(last):
            visible.pop()
    return "".join(visible), paths


def normalize_items(items):
    if not isinstance(items, list):
        return []
    return [
        {"id": item["id"], "name": item["name"][:255], "size": item["size"],
         "mime": item["mime"] if item.get("mime") in PREVIEW_TYPES else "application/octet-stream"}
        for item in items[:MAX_FILES]
        if isinstance(item, dict) and isinstance(item.get("id"), str) and ATTACHMENT_ID.fullmatch(item["id"])
        and isinstance(item.get("name"), str) and item["name"]
        and type(item.get("size")) is int and 0 <= item["size"] <= MAX_SIZE
        and isinstance(item.get("mime"), str)
    ]


def retain_files(directory, paths):
    items = []
    for raw in list(dict.fromkeys(paths))[:MAX_FILES]:
        if not raw or "\0" in raw:
            continue
        source = Path(raw)
        if not source.is_absolute():
            continue
        target = directory / uuid4().hex
        created = False
        try:
            if not source.is_file() or source.stat().st_size > MAX_SIZE:
                continue
            with os.fdopen(_open_regular(source), "rb") as file:
                data = file.read(MAX_SIZE + 1)
            if len(data) > MAX_SIZE:
                continue
            target.mkdir(mode=0o700, parents=True)
            created = True
            (target / source.name).write_bytes(data)
        except (OSError, ValueError):
            if created:
                shutil.rmtree(target, ignore_errors=True)
            continue
        mime = mimetypes.guess_type(source.name)[0]
        items.append({
            "id": target.name, "name": source.name, "size": len(data),
            "mime": mime if mime in PREVIEW_TYPES else "application/octet-stream",
        })
    return items


def _open_regular(path):
    file = os.open(path, os.O_RDONLY | getattr(os, "O_NONBLOCK", 0) | getattr(os, "O_BINARY", 0))
    if not stat.S_ISREG(os.fstat(file).st_mode):
        os.close(file)
        raise OSError("Attachment must be a regular file")
    return file


def retained_file(directory, attachment_id):
    if not ATTACHMENT_ID.fullmatch(attachment_id):
        return None
    return next((file for file in (directory / attachment_id).glob("*") if file.is_file()), None)
