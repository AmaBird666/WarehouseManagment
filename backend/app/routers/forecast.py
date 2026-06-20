import json

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_warehouse_id
from ..models import ForecastHistory
from ..schemas import ForecastHistoryDetail, ForecastHistoryOut, ProductForecastPoint, ProductForecastResponse
from ..services import forecast_product_demand
from .auth import get_current_active_user


router = APIRouter(prefix="/forecast", tags=["forecast"])


@router.get("/product/{product_id}", response_model=ProductForecastResponse)
def get_product_forecast(
    product_id: int,
    days: int = 30,
    window_days: int = 14,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
    warehouse_id: int = Depends(get_warehouse_id),
) -> ProductForecastResponse:
    """
    Прогноз потребления товара по истории расходных операций.
    """
    forecast = forecast_product_demand(
        db,
        product_id=product_id,
        warehouse_id=warehouse_id,
        days=days,
        window_days=window_days,
    )

    try:
        history = ForecastHistory(
            warehouse_id=warehouse_id,
            product_id=product_id,
            user_id=current_user.id if current_user else None,
            days=forecast.days,
            window_days=forecast.window_days,
            average_daily_outbound=forecast.average_daily_outbound,
            total_expected=forecast.total_expected,
            points_json=json.dumps(
                [p.model_dump(mode="json") for p in forecast.points],
                ensure_ascii=False,
            ),
        )
        db.add(history)
        db.commit()
    except Exception:
        # История не должна ломать расчет прогноза
        db.rollback()

    return forecast


@router.get("/history", response_model=list[ForecastHistoryOut])
def list_forecast_history(
    skip: int = 0,
    limit: int = 50,
    product_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
    warehouse_id: int = Depends(get_warehouse_id),
) -> list[ForecastHistoryOut]:
    stmt = select(ForecastHistory).where(ForecastHistory.warehouse_id == warehouse_id)
    if product_id is not None:
        stmt = stmt.where(ForecastHistory.product_id == product_id)
    stmt = stmt.order_by(ForecastHistory.created_at.desc()).offset(skip).limit(limit)
    return list(db.scalars(stmt))


@router.get("/history/{history_id}", response_model=ForecastHistoryDetail)
def get_forecast_history_item(
    history_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
    warehouse_id: int = Depends(get_warehouse_id),
) -> ForecastHistoryDetail:
    item = db.get(ForecastHistory, history_id)
    if not item or item.warehouse_id != warehouse_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Запись истории не найдена")

    try:
        raw = json.loads(item.points_json)
        points = [ProductForecastPoint(**p) for p in raw]
    except Exception:
        points = []

    return ForecastHistoryDetail(
        id=item.id,
        warehouse_id=item.warehouse_id,
        product_id=item.product_id,
        user_id=item.user_id,
        days=item.days,
        window_days=item.window_days,
        average_daily_outbound=item.average_daily_outbound,
        total_expected=item.total_expected,
        created_at=item.created_at,
        points=points,
    )

