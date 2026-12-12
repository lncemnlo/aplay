"""Small text rules shared by jobs and skills."""

from collections.abc import Iterable

NAME_MAX = 60


def clean_names(items: Iterable[str]) -> list[str]:
    """Trim, drop blanks and case-insensitive duplicates, keep the first spelling (FR-07)."""
    seen: set[str] = set()
    cleaned: list[str] = []
    for raw in items:
        item = raw.strip()[:NAME_MAX].rstrip()
        if item and item.lower() not in seen:
            seen.add(item.lower())
            cleaned.append(item)
    return cleaned
