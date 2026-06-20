from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..models import Product
from ..schemas import ProductCreate, ProductUpdate


def get_products_below_min_stock(db: Session, warehouse_id: int) -> list[Product]:
    stmt = select(Product).where(
        Product.warehouse_id == warehouse_id,
        Product.current_stock < Product.min_stock,
    )
    return list(db.scalars(stmt))


def get_products(
    db: Session,
    warehouse_id: int,
    skip: int = 0,
    limit: int = 100,
    search: str | None = None,
) -> list[Product]:
    stmt = select(Product).where(Product.warehouse_id == warehouse_id)
    if search:
        like = f"%{search}%"
        stmt = stmt.where((Product.sku.ilike(like)) | (Product.name.ilike(like)))
    stmt = stmt.offset(skip).limit(limit)
    return list(db.scalars(stmt))


def get_product(db: Session, product_id: int, warehouse_id: int) -> Product | None:
    p = db.get(Product, product_id)
    if p is None or p.warehouse_id != warehouse_id:
        return None
    return p


def get_product_by_sku(db: Session, sku: str, warehouse_id: int) -> Product | None:
    stmt = select(Product).where(Product.sku == sku, Product.warehouse_id == warehouse_id)
    return db.scalar(stmt)


def create_product(db: Session, data: ProductCreate, warehouse_id: int) -> Product:
    payload = data.model_dump() if hasattr(data, "model_dump") else data.dict()
    product = Product(**payload, warehouse_id=warehouse_id)
    db.add(product)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise
    db.refresh(product)
    return product


def update_product(db: Session, product: Product, data: ProductUpdate) -> Product:
    update_data = data.model_dump(exclude_unset=True) if hasattr(data, "model_dump") else data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


def delete_product(db: Session, product: Product) -> None:
    db.delete(product)
    db.commit()
