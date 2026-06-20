from datetime import datetime

from pydantic import BaseModel

from .forecast import ProductForecastPoint


class ForecastHistoryOut(BaseModel):
    id: int
    warehouse_id: int
    product_id: int
    user_id: int | None = None
    days: int
    window_days: int
    average_daily_outbound: float
    total_expected: float
    created_at: datetime

    class Config:
        from_attributes = True


class ForecastHistoryDetail(ForecastHistoryOut):
    points: list[ProductForecastPoint]

