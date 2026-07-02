from __future__ import annotations

import json
from difflib import SequenceMatcher
from functools import lru_cache
from pathlib import Path
from typing import Any


DATA_PATH = Path(__file__).resolve().parents[2] / "data" / "products.json"

_FUZZY_THRESHOLD = 0.45  
_MAX_SUGGESTIONS = 3      


@lru_cache(maxsize=1)
def _load_products() -> list[dict[str, Any]]:
    with DATA_PATH.open("r", encoding="utf-8") as file:
        return json.load(file)


def _similarity(a: str, b: str) -> float:
    """Return similarity ratio between two strings (0.0 – 1.0)."""
    return SequenceMatcher(None, a.lower(), b.lower()).ratio()


def _find_fuzzy_matches(query: str) -> list[dict[str, Any]]:
    """
    Score every product by name & category similarity to the query.
    Return up to _MAX_SUGGESTIONS products that score above _FUZZY_THRESHOLD,
    sorted by score descending.
    """
    scored: list[tuple[float, dict[str, Any]]] = []

    for product in _load_products():
        name_score = _similarity(query, product["name"])
        category_score = _similarity(query, product.get("category", ""))
        best_score = max(name_score, category_score)

        if best_score >= _FUZZY_THRESHOLD:
            scored.append((best_score, product))

    scored.sort(key=lambda x: x[0], reverse=True)
    return [product for _, product in scored[:_MAX_SUGGESTIONS]]


def _all_available_names() -> list[str]:
    """Return a deduplicated list of all product names."""
    return [p["name"] for p in _load_products()]


def search_product(product_name: str) -> dict[str, Any]:
    query = product_name.strip().lower()

    if not query:
        return {
            "found": False,
            "message": "Product name is required.",
            "matches": [],
        }

    # Exact / substring match (original logic kept intact)
    exact_matches = [
        product
        for product in _load_products()
        if query in product["name"].lower()
        or query in product.get("category", "").lower()
    ]

    if exact_matches:
        return {
            "found": True,
            "count": len(exact_matches),
            "matches": exact_matches,
        }

    # No exact match — try fuzzy similarity matching
    fuzzy_matches = _find_fuzzy_matches(query)

    if fuzzy_matches:
        suggestion_names = [p["name"] for p in fuzzy_matches]
        return {
            "found": False,
            "message": (
                f"No exact product found for '{product_name}'. "
                f"Did you mean one of these? {', '.join(suggestion_names)}"
            ),
            "suggestions": suggestion_names,
            "matches": [],
        }

    # Nothing found at all — return the full available product list as a hint
    all_names = _all_available_names()
    return {
        "found": False,
        "message": (
            f"No product found matching '{product_name}'. "
            f"Here are all available products: {', '.join(all_names)}."
        ),
        "suggestions": all_names,
        "matches": [],
    }