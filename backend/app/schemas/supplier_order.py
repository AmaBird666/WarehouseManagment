from datetime import datetime

from pydantic import BaseModel


class SupplierOrderItemBase(BaseModel):
    product_id: int
    quantity: int
    price: float | None = None


class SupplierOrderItemCreate(SupplierOrderItemBase):
    pass


class SupplierOrderItemOut(SupplierOrderItemBase):
    id: int

    class Config:
        from_attributes = True


class SupplierOrderBase(BaseModel):
    supplier_name: str
    status: str = "Черновик"
    comment: str | None = None


class SupplierOrderCreate(SupplierOrderBase):
    items: list[SupplierOrderItemCreate]


class SupplierOrderOut(SupplierOrderBase):
    id: int
    warehouse_id: int
    created_by_user_id: int | None = None
    created_at: datetime
    items: list[SupplierOrderItemOut]

    class Config:
        from_attributes = True

