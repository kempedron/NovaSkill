"""Email extraction and normalization helpers for the Task 2 Telegram bot."""

from __future__ import annotations

import re

EMAIL_PATTERN = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")


def extract_emails(text: str | None) -> list[str]:
    """Extract deduplicated lowercase email addresses from arbitrary user text."""
    if not text:
        return []

    seen: set[str] = set()
    emails: list[str] = []
    for raw in EMAIL_PATTERN.findall(text):
        cleaned = raw.lower().rstrip(".")
        if cleaned not in seen:
            seen.add(cleaned)
            emails.append(cleaned)
    return emails
