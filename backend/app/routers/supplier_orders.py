from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..deps import get_warehouse_id
from ..models import SupplierOrder, SupplierOrderItem, Product
from ..schemas import SupplierOrderCreate, SupplierOrderOut
from .auth import get_current_active_user, require_role


router = APIRouter(prefix="/supplier-orders", tags=["supplier-orders"])


@router.get("/", response_model=list[SupplierOrderOut])
def list_supplier_orders(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "boss")),
    warehouse_id: int = Depends(get_warehouse_id),
) -> list[SupplierOrderOut]:
    stmt = (
        select(SupplierOrder)
        .where(SupplierOrder.warehouse_id == warehouse_id)
        .options(joinedload(SupplierOrder.items))
        .order_by(SupplierOrder.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    return list(db.scalars(stmt).unique())


@router.get("/{order_id}", response_model=SupplierOrderOut)
def get_supplier_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "boss")),
    warehouse_id: int = Depends(get_warehouse_id),
) -> SupplierOrderOut:
    stmt = (
        select(SupplierOrder)
        .where(SupplierOrder.id == order_id, SupplierOrder.warehouse_id == warehouse_id)
        .options(joinedload(SupplierOrder.items))
    )
    order = db.scalar(stmt)
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Заказ не найден")
    return order


@router.post("/", response_model=SupplierOrderOut)
def create_supplier_order(
    payload: SupplierOrderCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "boss")),
    warehouse_id: int = Depends(get_warehouse_id),
) -> SupplierOrderOut:
    if not payload.items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Добавьте хотя бы одну позицию")

    allowed_statuses = {"Черновик", "Отправлен", "Получен", "Отменён"}
    if payload.status not in allowed_statuses:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Некорректный статус заказа")

    # Validate product ids belong to warehouse
    product_ids = {i.product_id for i in payload.items}
    if product_ids:
        products = list(
            db.scalars(
                select(Product).where(Product.warehouse_id == warehouse_id, Product.id.in_(product_ids))
            )
        )
        if len(products) != len(product_ids):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Некоторые товары не найдены")

    order = SupplierOrder(
        warehouse_id=warehouse_id,
        created_by_user_id=current_user.id,
        supplier_name=payload.supplier_name,
        status=payload.status,
        comment=payload.comment,
    )
    for item in payload.items:
        order.items.append(
            SupplierOrderItem(
                product_id=item.product_id,
                quantity=item.quantity,
                price=item.price,
            )
        )

    db.add(order)
    db.commit()
    db.refresh(order)
    return order


@router.delete("/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_supplier_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "boss")),
    warehouse_id: int = Depends(get_warehouse_id),
) -> None:
    order = db.get(SupplierOrder, order_id)
    if not order or order.warehouse_id != warehouse_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Заказ не найден")
    db.delete(order)
    db.commit()

