import hashlib
import json
import threading
import time


class TTLCache:
    """Small in-process cache with single-flight and stale-while-revalidate."""

    def __init__(self, max_entries=24, clock=time.time):
        self._entries = {}
        self._locks = {}
        self._refreshing = set()
        self._guard = threading.Lock()
        self._max_entries = max_entries
        self._clock = clock

    def get(self, key, ttl, fetch, stale_ttl=0):
        now = self._clock()
        with self._guard:
            entry = self._entries.get(key)
            if entry and now - entry["fetched_at"] < ttl:
                return entry
            if entry and stale_ttl and now - entry["fetched_at"] < stale_ttl:
                if key not in self._refreshing:
                    self._refreshing.add(key)
                    threading.Thread(
                        target=self._refresh,
                        args=(key, fetch),
                        daemon=True,
                    ).start()
                return entry

        lock = self._lock_for(key)
        with lock:
            now = self._clock()
            with self._guard:
                entry = self._entries.get(key)
                if entry and now - entry["fetched_at"] < ttl:
                    return entry

            try:
                value = fetch()
            except Exception:
                with self._guard:
                    entry = self._entries.get(key)
                if entry:
                    return entry
                raise

            return self._store(key, value)

    def _refresh(self, key, fetch):
        try:
            self._store(key, fetch())
        except Exception as exc:
            print("cache refresh failed:", exc)
        finally:
            with self._guard:
                self._refreshing.discard(key)

    def _store(self, key, value):
        body = json.dumps(value)
        entry = {
            "value": value,
            "json": body,
            "etag": hashlib.sha1(body.encode("utf-8")).hexdigest(),
            "fetched_at": self._clock(),
        }
        with self._guard:
            self._entries[key] = entry
            self._evict()
        return entry

    def _lock_for(self, key):
        with self._guard:
            return self._locks.setdefault(key, threading.Lock())

    def _evict(self):
        if len(self._entries) <= self._max_entries:
            return
        oldest = min(
            self._entries,
            key=lambda item: self._entries[item]["fetched_at"],
        )
        self._entries.pop(oldest, None)
        self._locks.pop(oldest, None)

    def clear(self):
        with self._guard:
            self._entries.clear()
            self._locks.clear()
            self._refreshing.clear()
