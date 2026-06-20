from datetime import datetime

from pydantic import BaseModel


class OperationBase(BaseModel):
    product_id: int
    quantity: int
    operation_date: datetime | None = None
    document_number: str | None = None
    comment: str | None = None


class OperationCreate(OperationBase):
    operation_type: str


class OperationOut(OperationBase):
    id: int
    operation_type: str
    created_at: datetime

    class Config:
        from_attributes = True

