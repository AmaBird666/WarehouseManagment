from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_warehouse_id
from ..schemas import ProductCreate, ProductUpdate, ProductOut, LowStockAlert
from ..services import (
    get_products,
    get_products_below_min_stock,
    get_product,
    get_product_by_sku,
    create_product,
    update_product,
    delete_product,
)
from .auth import require_role, get_current_active_user


router = APIRouter(prefix="/products", tags=["products"])


@router.get("/", response_model=list[ProductOut])
def list_products(
    skip: int = 0,
    limit: int = 100,
    search: str | None = Query(default=None, description="Поиск по артикулу или наименованию"),
    db: Session = Depends(get_db),
    warehouse_id: int = Depends(get_warehouse_id),
) -> list[ProductOut]:
    return get_products(db, warehouse_id=warehouse_id, skip=skip, limit=limit, search=search)


@router.get("/low-stock/alerts", response_model=list[LowStockAlert])
def list_low_stock_alerts(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
    warehouse_id: int = Depends(get_warehouse_id),
) -> list[LowStockAlert]:
    """Товары, у которых текущий остаток меньше минимального."""
    products = get_products_below_min_stock(db, warehouse_id=warehouse_id)
    return [
        LowStockAlert(
            product_id=p.id,
            sku=p.sku,
            name=p.name,
            current_stock=p.current_stock,
            min_stock=p.min_stock,
            message=(
                f"Остаток ({p.current_stock}) меньше минимального ({p.min_stock}) "
                f"для товара «{p.name}» ({p.sku})"
            ),
        )
        for p in products
    ]


@router.get("/{product_id}", response_model=ProductOut)
def get_product_details(
    product_id: int,
    db: Session = Depends(get_db),
    warehouse_id: int = Depends(get_warehouse_id),
) -> ProductOut:
    product = get_product(db, product_id, warehouse_id=warehouse_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Товар не найден")
    return product


@router.post("/", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product_endpoint(
    data: ProductCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "manager")),
    warehouse_id: int = Depends(get_warehouse_id),
) -> ProductOut:
    if get_product_by_sku(db, data.sku, warehouse_id=warehouse_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Товар с таким артикулом уже существует на этом складе",
        )
    product = create_product(db, data, warehouse_id=warehouse_id)
    return product


@router.put("/{product_id}", response_model=ProductOut)
def update_product_endpoint(
    product_id: int,
    data: ProductUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "manager", "boss")),
    warehouse_id: int = Depends(get_warehouse_id),
) -> ProductOut:
    product = get_product(db, product_id, warehouse_id=warehouse_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Товар не найден")
    product = update_product(db, product, data)
    return product


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product_endpoint(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "manager", "boss")),
    warehouse_id: int = Depends(get_warehouse_id),
) -> None:
    product = get_product(db, product_id, warehouse_id=warehouse_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Товар не найден")
    delete_product(db, product)

