from datetime import datetime

from pydantic import BaseModel


class ProductBase(BaseModel):
    sku: str
    name: str
    category: str | None = None
    unit: str = "pcs"
    min_stock: int = 0
    location: str | None = None


class ProductCreate(ProductBase):
    current_stock: int = 0


class ProductUpdate(BaseModel):
    name: str | None = None
    category: str | None = None
    unit: str | None = None
    current_stock: int | None = None
    min_stock: int | None = None
    location: str | None = None


class ProductOut(ProductBase):
    id: int
    warehouse_id: int
    current_stock: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class LowStockAlert(BaseModel):
    """Товар с остатком ниже минимального порога."""

    product_id: int
    sku: str
    name: str
    current_stock: int
    min_stock: int
    message: str

