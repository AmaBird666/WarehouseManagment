from datetime import date, datetime, timedelta
import logging

from fastapi import HTTPException, status
from sqlalchemy import Select, select
from sqlalchemy.orm import Session

from ..models import Product, Sale
from ..schemas import ProductForecastResponse, ProductForecastPoint

logger = logging.getLogger(__name__)


def _sales_query(product_id: int) -> Select[tuple[int, datetime]]:
    """
    Возвращает выборку исторических данных по ПРОДАЖАМ товара
    (количество и дата продажи) для дальнейшего анализа и прогнозирования.
    """
    return (
        select(Sale.quantity, Sale.sale_date)
        .where(Sale.product_id == product_id)
        .order_by(Sale.sale_date)
    )


def forecast_product_demand(
    db: Session,
    product_id: int,
    warehouse_id: int,
    days: int = 30,
    window_days: int = 14,
) -> ProductForecastResponse:
    """
    Прогноз потребностей по товару с использованием модели Prophet
    на основе ИСТОРИЧЕСКИХ ДАННЫХ О ПРОДАЖАХ.

    Prophet автоматически учитывает тренд и сезонность спроса.
    Если Prophet недоступен или данных недостаточно, используется
    fallback на простое среднее дневное потребление.
    """
    if days <= 0:
        days = 1
    if window_days <= 0:
        window_days = 1

    product = db.get(Product, product_id)
    if not product or product.warehouse_id != warehouse_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Товар не найден на выбранном складе",
        )

    today = datetime.utcnow().date()

    # Исторические данные продаж
    stmt = _sales_query(product_id)
    rows = list(db.execute(stmt))

    if not rows:
        # Нет данных — считаем, что средний расход 0
        return ProductForecastResponse(
            product_id=product_id,
            days=days,
            window_days=window_days,
            average_daily_outbound=0.0,
            total_expected=0.0,
            points=[
                ProductForecastPoint(date=today + timedelta(days=i), expected_quantity=0.0)
                for i in range(1, days + 1)
            ],
        )

    # Используем только заданное окно истории (последние window_days дней).
    # Это делает прогноз чувствительнее к свежим изменениям спроса.
    min_history_date = today - timedelta(days=window_days - 1)
    filtered_rows: list[tuple[int, datetime]] = []
    for quantity, op_datetime in rows:
        if isinstance(op_datetime, datetime):
            op_date = op_datetime.date()
        else:
            op_date = op_datetime
        if op_date >= min_history_date:
            filtered_rows.append((quantity, op_datetime))

    # Если окно слишком узкое и данных нет, используем всю историю.
    if filtered_rows:
        rows_for_forecast = filtered_rows
    else:
        rows_for_forecast = rows

    # Попробуем использовать Prophet, при отсутствии — fallback на простое среднее
    try:
        import pandas as pd  # type: ignore[import]
        from prophet import Prophet  # type: ignore[import]

        # Собираем DataFrame с агрегированным расходом по дням
        records: list[tuple[date, int]] = []
        for quantity, op_datetime in rows_for_forecast:
            if isinstance(op_datetime, datetime):
                op_date = op_datetime.date()
            else:
                op_date = op_datetime
            records.append((op_date, quantity))

        df = pd.DataFrame(records, columns=["ds", "y"])
        df = df.groupby("ds", as_index=False)["y"].sum()

        # Если данных мало, fallback к среднему
        if len(df) < 3:
            raise RuntimeError("Недостаточно точек для Prophet")

        model = Prophet(
            yearly_seasonality=True,
            weekly_seasonality=True,
            daily_seasonality=False,
            changepoint_prior_scale=0.25,
        )
        model.fit(df)

        future = model.make_future_dataframe(periods=days)
        forecast_df = model.predict(future)

        # Возьмем только будущие дни
        future_rows = forecast_df.tail(days)

        points: list[ProductForecastPoint] = []
        total_expected = 0.0
        for _, row in future_rows.iterrows():
            ds: date = row["ds"].date()
            yhat: float = float(row["yhat"])
            if yhat < 0:
                yhat = 0.0
            total_expected += yhat
            points.append(ProductForecastPoint(date=ds, expected_quantity=yhat))

        # Для среднего дневного расхода можно взять среднее фактическое по истории
        total_hist = float(df["y"].sum())
        days_hist = max((df["ds"].max() - df["ds"].min()).days + 1, 1)
        average_daily = total_hist / days_hist

        return ProductForecastResponse(
            product_id=product_id,
            days=days,
            window_days=window_days,
            average_daily_outbound=average_daily,
            total_expected=total_expected,
            points=points,
        )
    except Exception as exc:
        logger.warning(
            "Forecast fallback for product_id=%s: %s",
            product_id,
            exc,
        )
        # Fallback: простое среднее дневное значение по всей истории
        total_outbound = 0
        dates: set[date] = set()
        for quantity, op_datetime in rows_for_forecast:
            total_outbound += quantity
            if isinstance(op_datetime, datetime):
                op_date = op_datetime.date()
            else:
                op_date = op_datetime
            dates.add(op_date)

        period_days = max((max(dates) - min(dates)).days + 1, 1)
        average_daily = total_outbound / period_days

        points: list[ProductForecastPoint] = []
        for i in range(1, days + 1):
            d = today + timedelta(days=i)
            points.append(ProductForecastPoint(date=d, expected_quantity=average_daily))

        total_expected = average_daily * days

        return ProductForecastResponse(
            product_id=product_id,
            days=days,
            window_days=window_days,
            average_daily_outbound=average_daily,
            total_expected=total_expected,
            points=points,
        )

