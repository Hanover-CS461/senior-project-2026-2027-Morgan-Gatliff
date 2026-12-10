from cache import TTLCache


def test_hits_within_ttl():
    now = [100.0]
    cache = TTLCache(clock=lambda: now[0])
    calls = []

    def fetch():
        calls.append(1)
        return {"n": len(calls)}

    first = cache.get("k", ttl=10, fetch=fetch)
    second = cache.get("k", ttl=10, fetch=fetch)

    assert first["value"] == {"n": 1}
    assert second["value"] == {"n": 1}
    assert len(calls) == 1


def test_refetches_after_ttl():
    now = [100.0]
    cache = TTLCache(clock=lambda: now[0])
    calls = []

    def fetch():
        calls.append(1)
        return {"n": len(calls)}

    cache.get("k", ttl=10, fetch=fetch)
    now[0] = 111.0
    entry = cache.get("k", ttl=10, fetch=fetch)

    assert entry["value"] == {"n": 2}
    assert len(calls) == 2


def test_returns_stale_value_on_fetch_error():
    now = [100.0]
    cache = TTLCache(clock=lambda: now[0])
    cache.get("k", ttl=10, fetch=lambda: {"ok": True})
    now[0] = 111.0

    def fail():
        raise RuntimeError("boom")

    entry = cache.get("k", ttl=10, fetch=fail)
    assert entry["value"] == {"ok": True}


def test_entry_has_etag():
    cache = TTLCache(clock=lambda: 100.0)
    entry = cache.get("k", ttl=10, fetch=lambda: {"a": 1})
    assert entry["etag"]
