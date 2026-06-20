from datetime import date

from pydantic import BaseModel


class ProductForecastRequest(BaseModel):
  days: int = 30
  window_days: int = 14


class ProductForecastPoint(BaseModel):
  date: date
  expected_quantity: float


class ProductForecastResponse(BaseModel):
  product_id: int
  days: int
  window_days: int
  average_daily_outbound: float
  total_expected: float
  points: list[ProductForecastPoint]

