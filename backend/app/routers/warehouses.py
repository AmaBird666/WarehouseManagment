from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Warehouse
from ..schemas import WarehouseOut
from .auth import get_current_active_user


router = APIRouter(prefix="/warehouses", tags=["warehouses"])


@router.get("/", response_model=list[WarehouseOut])
def list_warehouses(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
) -> list[WarehouseOut]:
    """Список всех складов для переключения на фронтенде."""
    stmt = select(Warehouse).order_by(Warehouse.id)
    return list(db.scalars(stmt))
