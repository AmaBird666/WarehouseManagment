from datetime import datetime

from pydantic import BaseModel


class SaleBase(BaseModel):
    product_id: int
    quantity: int
    price: float
    sale_date: datetime | None = None
    customer: str | None = None
    document_number: str | None = None
    comment: str | None = None


class SaleCreate(SaleBase):
    pass


class SaleOut(SaleBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

