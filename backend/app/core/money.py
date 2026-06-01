"""Monetary helpers.

All money is handled as ``Decimal`` and rounded to two places with banker-safe
half-up rounding so totals are exact and reproducible.
"""

from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal

_CENTS = Decimal("0.01")


def to_money(value: object) -> Decimal:
    return Decimal(str(value)).quantize(_CENTS, rounding=ROUND_HALF_UP)
