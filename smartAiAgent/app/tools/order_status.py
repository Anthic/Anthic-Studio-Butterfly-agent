from __future__ import annotations

import json
from difflib import get_close_matches
from functools import lru_cache
from pathlib import Path
from typing import Any


DATA_PATH = Path(__file__).resolve().parents[2] / "data" / "orders.json"

_FUZZY_CUTOFF = 0.6  
_MAX_SUGGESTIONS = 3  


@lru_cache(maxsize=1)
def _load_orders() -> list[dict[str, Any]]:
    with DATA_PATH.open("r", encoding="utf-8") as file:
        return json.load(file)


def _all_order_ids() -> list[str]:
    """Return every order ID from the dataset in uppercase."""
    return [order["order_id"].upper() for order in _load_orders()]


def get_order_status(order_id: str) -> dict[str, Any]:
    normalized_order_id = order_id.strip().upper()

    if not normalized_order_id:
        return {
            "found": False,
            "message": "Order ID is required.",
        }

    # Exact match first
    for order in _load_orders():
        if order["order_id"].upper() == normalized_order_id:
            return {
                "found": True,
                "order": order,
            }

    # No exact match — find similar order IDs using difflib fuzzy matching
    all_ids = _all_order_ids()
    similar_ids = get_close_matches(
        normalized_order_id,
        all_ids,
        n=_MAX_SUGGESTIONS,
        cutoff=_FUZZY_CUTOFF,
    )

    if similar_ids:
        return {
            "found": False,
            "message": (
                f"No order found for ID '{normalized_order_id}'. "
                f"Did you mean one of these? {', '.join(similar_ids)}"
            ),
            "suggestions": similar_ids,
        }

    # No close matches — return all available order IDs as a hint
    return {
        "found": False,
        "message": (
            f"No order found for ID '{normalized_order_id}'. "
            f"Available order IDs are: {', '.join(all_ids)}."
        ),
        "suggestions": all_ids,
    }