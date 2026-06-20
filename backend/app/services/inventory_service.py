from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Operation, Product
from ..schemas import OperationCreate


def _apply_stock_change(product: Product, delta: int) -> None:
    new_stock = product.current_stock + delta
    if new_stock < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Недостаточный остаток товара для операции",
        )
    product.current_stock = new_stock


def register_operation(db: Session, data: OperationCreate, warehouse_id: int) -> Operation:
    product = db.get(Product, data.product_id)
    if not product or product.warehouse_id != warehouse_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Товар не найден на выбранном складе",
        )

    operation_type = data.operation_type
    if operation_type not in {"inbound", "outbound", "inventory"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Недопустимый тип операции",
        )

    if data.operation_date is None:
        operation_date = datetime.utcnow()
    else:
        operation_date = data.operation_date

    if operation_type == "inbound":
        _apply_stock_change(product, data.quantity)
    elif operation_type == "outbound":
        _apply_stock_change(product, -data.quantity)
    else:  # inventory
        delta = data.quantity - product.current_stock
        _apply_stock_change(product, delta)

    operation = Operation(
        product_id=product.id,
        operation_type=operation_type,
        quantity=data.quantity,
        operation_date=operation_date,
        document_number=data.document_number,
        comment=data.comment,
    )

    db.add(operation)
    db.add(product)
    db.commit()
    db.refresh(operation)
    return operation


def get_operations(
    db: Session,
    warehouse_id: int,
    skip: int = 0,
    limit: int = 100,
    product_id: int | None = None,
    operation_type: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
) -> list[Operation]:
    stmt = select(Operation).join(Product).where(Product.warehouse_id == warehouse_id)
    if product_id is not None:
        stmt = stmt.where(Operation.product_id == product_id)
    if operation_type is not None:
        stmt = stmt.where(Operation.operation_type == operation_type)
    if date_from is not None:
        stmt = stmt.where(Operation.operation_date >= date_from)
    if date_to is not None:
        stmt = stmt.where(Operation.operation_date <= date_to)

    stmt = stmt.order_by(Operation.operation_date.desc()).offset(skip).limit(limit)
    return list(db.scalars(stmt))

