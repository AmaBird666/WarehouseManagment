from datetime import datetime

from pydantic import BaseModel


class UserBase(BaseModel):
    username: str
    full_name: str | None = None
    role: str = "admin"
    is_active: bool = True


class UserCreate(BaseModel):
    username: str
    password: str
    full_name: str | None = None
    role: str = "admin"


class UserOut(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

