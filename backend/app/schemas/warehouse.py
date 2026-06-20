from pydantic import BaseModel


class WarehouseOut(BaseModel):
    id: int
    name: str
    code: str

    class Config:
        from_attributes = True
