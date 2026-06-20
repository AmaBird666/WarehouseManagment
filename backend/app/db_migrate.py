"""
Миграция SQLite: склады и колонка products.warehouse_id для существующих БД.
"""

from sqlalchemy import inspect, text

from .database import engine


def run_migrations() -> None:
    if engine.dialect.name != "sqlite":
        return

    insp = inspect(engine)
    table_names = insp.get_table_names()

    with engine.begin() as conn:
        if "warehouses" not in table_names:
            conn.execute(
                text(
                    """
                    CREATE TABLE warehouses (
                        id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
                        name VARCHAR(255) NOT NULL,
                        code VARCHAR(32) NOT NULL UNIQUE
                    )
                    """
                )
            )

        # Заполнение складов, если таблица пуста
        count_wh = conn.execute(text("SELECT COUNT(*) FROM warehouses")).scalar_one()
        if count_wh == 0:
            conn.execute(
                text(
                    "INSERT INTO warehouses (id, name, code) VALUES "
                    "(1, 'Основной склад', 'WH-01'), "
                    "(2, 'Региональный склад', 'WH-02'), "
                    "(3, 'Склад комплектации', 'WH-03')"
                )
            )

        if "products" not in insp.get_table_names():
            return

        cols = [c["name"] for c in insp.get_columns("products")]
        if "warehouse_id" not in cols:
            conn.execute(text("ALTER TABLE products ADD COLUMN warehouse_id INTEGER"))
            conn.execute(text("UPDATE products SET warehouse_id = 1 WHERE warehouse_id IS NULL"))

        # Новые таблицы (история прогнозов, заказы поставщику)
        if "forecast_history" not in table_names:
            conn.execute(
                text(
                    """
                    CREATE TABLE forecast_history (
                        id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
                        warehouse_id INTEGER NOT NULL,
                        product_id INTEGER NOT NULL,
                        user_id INTEGER,
                        days INTEGER NOT NULL,
                        window_days INTEGER NOT NULL,
                        average_daily_outbound FLOAT NOT NULL,
                        total_expected FLOAT NOT NULL,
                        points_json TEXT NOT NULL,
                        created_at DATETIME
                    )
                    """
                )
            )
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_forecast_history_warehouse_id ON forecast_history (warehouse_id)"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_forecast_history_product_id ON forecast_history (product_id)"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_forecast_history_user_id ON forecast_history (user_id)"))

        if "supplier_orders" not in table_names:
            conn.execute(
                text(
                    """
                    CREATE TABLE supplier_orders (
                        id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
                        warehouse_id INTEGER NOT NULL,
                        created_by_user_id INTEGER,
                        supplier_name VARCHAR(255) NOT NULL,
                        status VARCHAR(32) DEFAULT 'Черновик',
                        comment TEXT,
                        created_at DATETIME
                    )
                    """
                )
            )
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_supplier_orders_warehouse_id ON supplier_orders (warehouse_id)"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_supplier_orders_created_by_user_id ON supplier_orders (created_by_user_id)"))

        if "supplier_order_items" not in table_names:
            conn.execute(
                text(
                    """
                    CREATE TABLE supplier_order_items (
                        id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
                        order_id INTEGER NOT NULL,
                        product_id INTEGER NOT NULL,
                        quantity INTEGER NOT NULL,
                        price FLOAT
                    )
                    """
                )
            )
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_supplier_order_items_order_id ON supplier_order_items (order_id)"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_supplier_order_items_product_id ON supplier_order_items (product_id)"))
