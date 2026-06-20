from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .database import get_db
from .models import Warehouse


def get_warehouse_id(
    x_warehouse_id: int | None = Header(None, alias="X-Warehouse-Id"),
    db: Session = Depends(get_db),
) -> int:
    """
    Текущий склад: заголовок X-Warehouse-Id или первый склад в списке.
    """
    if x_warehouse_id is not None:
        warehouse = db.get(Warehouse, x_warehouse_id)
        if not warehouse:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Склад не найден",
            )
        return x_warehouse_id

    first = db.scalar(select(Warehouse).order_by(Warehouse.id).limit(1))
    if not first:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="В системе нет складов. Выполните инициализацию БД.",
        )
    return first.id
