from datetime import datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_warehouse_id
from ..schemas import OperationCreate, OperationOut
from ..services import register_operation, get_operations
from .auth import get_current_active_user, require_role


router = APIRouter(prefix="/operations", tags=["operations"])


@router.get("/", response_model=list[OperationOut])
def list_operations(
    skip: int = 0,
    limit: int = 100,
    product_id: int | None = Query(default=None),
    operation_type: str | None = Query(
        default=None, description="Тип операции: inbound | outbound | inventory"
    ),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
    warehouse_id: int = Depends(get_warehouse_id),
) -> list[OperationOut]:
    return get_operations(
        db,
        warehouse_id=warehouse_id,
        skip=skip,
        limit=limit,
        product_id=product_id,
        operation_type=operation_type,
        date_from=date_from,
        date_to=date_to,
    )


@router.post("/inbound", response_model=OperationOut)
def create_inbound_operation(
    data: OperationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "manager")),
    warehouse_id: int = Depends(get_warehouse_id),
) -> OperationOut:
    data.operation_type = "inbound"
    return register_operation(db, data, warehouse_id=warehouse_id)


@router.post("/outbound", response_model=OperationOut)
def create_outbound_operation(
    data: OperationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "manager")),
    warehouse_id: int = Depends(get_warehouse_id),
) -> OperationOut:
    data.operation_type = "outbound"
    return register_operation(db, data, warehouse_id=warehouse_id)


@router.post("/inventory", response_model=OperationOut)
def create_inventory_operation(
    data: OperationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "manager")),
    warehouse_id: int = Depends(get_warehouse_id),
) -> OperationOut:
    data.operation_type = "inventory"
    return register_operation(db, data, warehouse_id=warehouse_id)

