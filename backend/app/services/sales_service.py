from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Operation, Product, Sale
from ..schemas import SaleCreate
from .inventory_service import _apply_stock_change


def list_sales(
    db: Session,
    warehouse_id: int,
    skip: int = 0,
    limit: int = 100,
    product_id: int | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
) -> list[Sale]:
    stmt = select(Sale).join(Product, Sale.product_id == Product.id).where(Product.warehouse_id == warehouse_id)
    if product_id is not None:
        stmt = stmt.where(Sale.product_id == product_id)
    if date_from is not None:
        stmt = stmt.where(Sale.sale_date >= date_from)
    if date_to is not None:
        stmt = stmt.where(Sale.sale_date <= date_to)
    stmt = stmt.order_by(Sale.sale_date.desc()).offset(skip).limit(limit)
    return list(db.scalars(stmt))


def create_sale(db: Session, data: SaleCreate, warehouse_id: int) -> Sale:
    product = db.get(Product, data.product_id)
    if not product or product.warehouse_id != warehouse_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Товар не найден на выбранном складе",
        )

    if data.sale_date is None:
        sale_date = datetime.utcnow()
    else:
        sale_date = data.sale_date

    # Создаём запись о продаже
    sale = Sale(
        product_id=product.id,
        quantity=data.quantity,
        price=data.price,
        sale_date=sale_date,
        customer=data.customer,
        document_number=data.document_number,
        comment=data.comment,
    )

    # Одновременно создаём складскую операцию расхода
    operation = Operation(
        product_id=product.id,
        operation_type="outbound",
        quantity=data.quantity,
        operation_date=sale_date,
        document_number=data.document_number,
        comment=f"Продажа: {data.customer or ''}".strip(),
    )

    # Обновляем остаток через общую функцию
    _apply_stock_change(product, -data.quantity)  # type: ignore[arg-type]

    db.add_all([sale, operation, product])
    db.commit()
    db.refresh(sale)
    return sale

