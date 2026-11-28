"""Reversible snapshots of files written by the agent's file tools."""
from __future__ import annotations

import difflib
import os
import stat
import tempfile
import threading
import uuid
from contextlib import contextmanager
from dataclasses import dataclass, field
from pathlib import Path

_lock = threading.RLock()
_latest = {}
_current_session = None
_MAX_DIFF_CHARS = 128_000


@dataclass(frozen=True)
class FileState:
    content: bytes
    mode: int


@dataclass
class FileChange:
    before: FileState | None
    after: FileState | None
    rolled_back: bool = False
    conflicted: bool = False


@dataclass
class ChangeSession:
    scope: tuple[str | None, bool]
    turn_id: str | None
    id: str = field(default_factory=lambda: uuid.uuid4().hex)
    files: dict[str, FileChange] = field(default_factory=dict)


def begin_change_session(owner=None, *, delegated=False, turn_id=None):
    # Agent tool workers run on another thread. The caller serializes agent turns.
    global _current_session
    scope = (owner, delegated)
    with _lock:
        session = _latest.get(scope)
        if not delegated or not turn_id or not session or session.turn_id != turn_id:
            session = ChangeSession(scope, turn_id)
            _latest[scope] = session
        _current_session = session
        return session


def _read_state(path):
    try:
        metadata = path.lstat()
    except FileNotFoundError:
        return None
    if not stat.S_ISREG(metadata.st_mode):
        raise OSError("Путь больше не указывает на обычный файл")
    return FileState(path.read_bytes(), stat.S_IMODE(metadata.st_mode))


@contextmanager
def track_file_write(path):
    target = None
    with _lock:
        session = _current_session
        if session:
            try:
                resolved = Path(path).resolve()
                before = _read_state(resolved)
                target = resolved
            except (OSError, RuntimeError, ValueError):
                pass
    try:
        yield
    finally:
        if target is not None:
            with _lock:
                if _current_session is session:
                    _record_write(session, target, before)


def _record_write(session, target, before):
    try:
        after = _read_state(target)
    except OSError:
        return
    if before == after:
        return
    key = str(target)
    previous = session.files.get(key)
    if previous is None:
        session.files[key] = FileChange(before, after)
        return
    expected = previous.before if previous.rolled_back else previous.after
    previous.conflicted |= expected != before
    previous.after = after
    previous.rolled_back = False
    if previous.before == after and not previous.conflicted:
        del session.files[key]


def _describe(path, change):
    before = change.before.content if change.before else b""
    after = change.after.content if change.after else b""
    diff = ""
    binary = b"\x00" in before or b"\x00" in after
    if not binary:
        try:
            old = before.decode("utf-8").splitlines(keepends=True)
            new = after.decode("utf-8").splitlines(keepends=True)
        except UnicodeDecodeError:
            binary = True
        else:
            parts = []
            size = 0
            for line in difflib.unified_diff(old, new, fromfile="До", tofile="После"):
                if not line.endswith("\n"):
                    line += "\n\\ No newline at end of file\n"
                if size + len(line) > _MAX_DIFF_CHARS:
                    parts.append("… Предпросмотр сокращён\n")
                    break
                parts.append(line)
                size += len(line)
            diff = "".join(parts)
    return {
        "path": path,
        "diff": diff,
        "binary": binary,
        "created": change.before is None,
        "deleted": change.after is None,
        "state": "rolled_back" if change.rolled_back else "applied",
        "rollback_available": not change.conflicted,
    }


def _review(session):
    return {
        "id": session.id,
        "files": [_describe(path, change) for path, change in session.files.items()],
    }


def finish_change_session(session):
    global _current_session
    with _lock:
        if _current_session is session:
            _current_session = None
        return _review(session)


def _find_session(session_id, owner):
    for scope in ((owner, False), (owner, True)):
        session = _latest.get(scope)
        if session and session.id == session_id and session is not _current_session:
            return session
    return None


def get_change_review(session_id, owner=None):
    with _lock:
        session = _find_session(session_id, owner)
        return _review(session) if session else None


def _restore_state(path, state):
    if state is None:
        path.unlink()
        return
    descriptor, temporary = tempfile.mkstemp(dir=path.parent, prefix=".jarvis-restore-")
    try:
        with os.fdopen(descriptor, "wb") as target:
            target.write(state.content)
        os.chmod(temporary, state.mode)
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def apply_file_change(session_id, path, action, owner=None):
    with _lock:
        session = _find_session(session_id, owner)
        change = session.files.get(path) if session else None
        if not change:
            return None, "Откат и повтор доступны для файлов последнего цикла"
        if change.conflicted:
            return None, "Между действиями Jarvis файл был изменён вручную"
        target = Path(path)
        expected = change.before if change.rolled_back else change.after
        try:
            if target.resolve() != target or _read_state(target) != expected:
                return None, "Файл изменился после последнего действия. Текущая версия сохранена"
            rollback = action == "rollback"
            if change.rolled_back != rollback:
                _restore_state(target, change.before if rollback else change.after)
                change.rolled_back = rollback
        except (OSError, RuntimeError) as exc:
            return None, str(exc)
        return _describe(path, change), "Изменения отменены" if rollback else "Изменения применены снова"
