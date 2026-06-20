from datetime import datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_warehouse_id
from ..schemas import SaleCreate, SaleOut
from ..services.sales_service import list_sales, create_sale
from .auth import get_current_active_user, require_role


router = APIRouter(prefix="/sales", tags=["sales"])


@router.get("/", response_model=list[SaleOut])
def get_sales(
    skip: int = 0,
    limit: int = 100,
    product_id: int | None = Query(default=None),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
    warehouse_id: int = Depends(get_warehouse_id),
) -> list[SaleOut]:
    return list_sales(
        db,
        warehouse_id=warehouse_id,
        skip=skip,
        limit=limit,
        product_id=product_id,
        date_from=date_from,
        date_to=date_to,
    )


@router.post("/", response_model=SaleOut)
def create_sale_endpoint(
    data: SaleCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "manager")),
    warehouse_id: int = Depends(get_warehouse_id),
) -> SaleOut:
    return create_sale(db, data, warehouse_id=warehouse_id)

