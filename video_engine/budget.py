"""Control de gasto: nada se envía a un proveedor de pago sin pasar por aquí."""
from __future__ import annotations


class BudgetExceeded(RuntimeError):
    pass


class Budget:
    def __init__(self, limit_usd: float, spent_usd: float = 0.0):
        self.limit = float(limit_usd)
        self.spent = float(spent_usd)

    @property
    def remaining(self) -> float:
        return round(self.limit - self.spent, 4)

    def can_afford(self, cost: float) -> bool:
        return self.spent + cost <= self.limit + 1e-9

    def reserve(self, cost: float, what: str) -> None:
        if not self.can_afford(cost):
            raise BudgetExceeded(
                f"{what}: costaría {cost:.2f} $ y solo quedan {self.remaining:.2f} $ de {self.limit:.2f} $"
            )
        self.spent = round(self.spent + cost, 4)
