#!/usr/bin/env python3
"""Create a few demo venues, events and seat maps through the SeatLock API.

Usage:
    python3 scripts/seed_demo.py

Reads ADMIN_EMAIL / ADMIN_PASSWORD from the project .env (or the current
environment). Override the API base with SEATLOCK_API_URL if needed.
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_env() -> dict[str, str]:
    values: dict[str, str] = {}
    env_file = ROOT / ".env"
    if env_file.exists():
        for raw_line in env_file.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            values[key.strip()] = value.strip()
    values.update(os.environ)
    return values


ENV = load_env()
BASE_URL = ENV.get("SEATLOCK_API_URL", "http://localhost:8080").rstrip("/")
ADMIN_EMAIL = ENV.get("ADMIN_EMAIL", "admin@seatlock.local")
ADMIN_PASSWORD = ENV.get("ADMIN_PASSWORD", "change-me-admin")


def api(method: str, path: str, body: object | None = None, token: str | None = None):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(f"{BASE_URL}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            payload = response.read().decode("utf-8")
            return json.loads(payload) if payload else None
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"{method} {path} -> HTTP {error.code}: {detail}") from error


def future_iso(days: int, hour: int = 19) -> str:
    target = (datetime.now(timezone.utc) + timedelta(days=days)).replace(
        hour=hour, minute=30, second=0, microsecond=0
    )
    return target.isoformat().replace("+00:00", "Z")


VENUES = [
    {"name": "Saigon Arena", "city": "TP. Hồ Chí Minh", "address": "1 Nguyễn Văn Linh, Quận 7"},
    {"name": "Hanoi Opera House", "city": "Hà Nội", "address": "1 Tràng Tiền, Hoàn Kiếm"},
    {"name": "The Workshop Coffee", "city": "TP. Hồ Chí Minh", "address": "27 Ngô Đức Kế, Quận 1"},
]

EVENTS = [
    {
        "venue": "Saigon Arena",
        "name": "Neon Nights · Live",
        "description": "Một đêm nhạc điện tử rực rỡ với dàn nghệ sĩ khách mời, ánh sáng neon và sân khấu 360 độ. Chọn ghế gần sân khấu để có trải nghiệm trọn vẹn nhất.",
        "startsAt": future_iso(14, 20),
        "sections": [
            {"name": "A", "rows": 5, "seatsPerRow": 10, "price": 450000},
            {"name": "B", "rows": 6, "seatsPerRow": 12, "price": 300000},
            {"name": "C", "rows": 7, "seatsPerRow": 14, "price": 180000},
        ],
    },
    {
        "venue": "Hanoi Opera House",
        "name": "Indie Waves Festival",
        "description": "Liên hoan âm nhạc indie quy tụ những ban nhạc trẻ được yêu thích nhất. Không gian cổ kính, âm thanh hiện đại và một đêm đầy cảm xúc.",
        "startsAt": future_iso(21, 19),
        "sections": [
            {"name": "A", "rows": 6, "seatsPerRow": 8, "price": 550000},
            {"name": "B", "rows": 8, "seatsPerRow": 12, "price": 320000},
        ],
    },
    {
        "venue": "The Workshop Coffee",
        "name": "Stand-up Night: Sài Gòn",
        "description": "Đêm hài độc thoại thân mật với những câu chuyện đời thường, tiếng cười và cà phê. Số ghế có hạn, đặt sớm để chọn chỗ đẹp.",
        "startsAt": future_iso(7, 20),
        "sections": [
            {"name": "A", "rows": 4, "seatsPerRow": 8, "price": 250000},
        ],
    },
]


def ensure_venues(token: str) -> dict[str, dict]:
    existing = api("GET", "/api/v1/venues?size=100&sort=id")["content"]
    by_name = {venue["name"]: venue for venue in existing}
    for venue in VENUES:
        if venue["name"] in by_name:
            continue
        created = api("POST", "/api/v1/venues", venue, token)
        by_name[venue["name"]] = created
        print(f"  + venue #{created['id']}: {created['name']}")
    return by_name


def ensure_events(token: str, venues: dict[str, dict]) -> list[dict]:
    existing = api("GET", "/api/v1/events?size=100&sort=startsAt")["content"]
    by_name = {event["name"]: event for event in existing}
    created_or_ready: list[dict] = []

    for spec in EVENTS:
        event = by_name.get(spec["name"])
        if event is None:
            venue = venues[spec["venue"]]
            event = api(
                "POST",
                "/api/v1/events",
                {
                    "venueId": venue["id"],
                    "name": spec["name"],
                    "description": spec["description"],
                    "startsAt": spec["startsAt"],
                },
                token,
            )
            print(f"  + event #{event['id']}: {event['name']} (DRAFT)")

        seats = api("GET", f"/api/v1/events/{event['id']}/seats")
        if not seats and event["status"] == "DRAFT":
            generated = api(
                "POST",
                f"/api/v1/events/{event['id']}/seats",
                {"sections": spec["sections"]},
                token,
            )
            print(f"    · generated {generated['seatsCreated']} seats")

        if event["status"] == "DRAFT":
            event = api("PATCH", f"/api/v1/events/{event['id']}/status", {"status": "ON_SALE"}, token)
            print(f"    · event #{event['id']} is now ON_SALE")

        created_or_ready.append(event)
    return created_or_ready


def main() -> None:
    print(f"SeatLock demo seeder → {BASE_URL}")
    login = api("POST", "/api/v1/auth/login", {"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    token = login["accessToken"]
    print(f"  ✓ logged in as {ADMIN_EMAIL}")

    venues = ensure_venues(token)
    events = ensure_events(token, venues)

    print("\nDemo events ready:")
    for event in events:
        print(f"  #{event['id']}  {event['name']}  →  {BASE_URL}/events/{event['id']}")
    print("\nOpen the UI and register a normal user to start booking.")


if __name__ == "__main__":
    main()
