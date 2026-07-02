import pytest

from app.tools.order_status import get_order_status
from app.tools.product_search import search_product


def test_order_status_found():
    response = get_order_status("ORD001")
    assert response["found"] is True
    assert "order" in response
    assert response["order"]["order_id"] == "ORD001"


def test_order_status_not_found_with_suggestions():
    """When a close order ID is given (e.g. ORD01), suggestions should be returned."""
    response = get_order_status("ORD01")
    assert response["found"] is False
    assert "suggestions" in response
    assert len(response["suggestions"]) > 0
    assert "Did you mean" in response["message"] or "Available" in response["message"]


def test_order_status_totally_unknown():
    """When an unrecognisable ID is given, all available IDs are returned as hints."""
    response = get_order_status("XYZ999")
    assert response["found"] is False
    assert "suggestions" in response
    assert len(response["suggestions"]) > 0


def test_order_status_empty_input():
    response = get_order_status("")
    assert response["found"] is False
    assert response["message"] == "Order ID is required."



def test_product_search_found_exact():
    response = search_product("Wireless Mouse")
    assert response["found"] is True
    assert response["count"] >= 1
    assert any(p["name"] == "Wireless Mouse" for p in response["matches"])


def test_product_search_found_partial():
    """Partial substring search should still return results."""
    response = search_product("mouse")
    assert response["found"] is True
    assert any("Mouse" in p["name"] for p in response["matches"])


def test_product_search_fuzzy_suggestion():
    """A misspelled query should get fuzzy suggestions instead of a hard 'not found'."""
    response = search_product("wireles maus")  # intentional typos
    assert response["found"] is False
    assert "suggestions" in response
    assert len(response["suggestions"]) > 0
    assert "Did you mean" in response["message"] or "available" in response["message"].lower()


def test_product_search_totally_unknown():
    """A completely unrelated query should return the full product list as hints."""
    response = search_product("zxqwerty_impossible_product_name")
    assert response["found"] is False
    assert "suggestions" in response
    assert len(response["suggestions"]) > 0


def test_product_search_empty_input():
    response = search_product("")
    assert response["found"] is False
    assert response["message"] == "Product name is required."
    assert response["matches"] == []
