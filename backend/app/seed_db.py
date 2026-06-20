from datetime import datetime, timedelta
import calendar
import random

from sqlalchemy import select
from passlib.context import CryptContext

from .database import Base, engine, SessionLocal
from .db_migrate import run_migrations
from .models import Product, Operation, Sale, User, Warehouse


# Тот же алгоритм, что и в auth.py
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def create_db_and_seed() -> None:
    # Создаем все таблицы (если еще не созданы)
    Base.metadata.create_all(bind=engine)
    run_migrations()

    db = SessionLocal()
    try:
        if db.scalar(select(Warehouse).limit(1)) is None:
            db.add_all(
                [
                    Warehouse(id=1, name="Основной склад", code="WH-01"),
                    Warehouse(id=2, name="Региональный склад", code="WH-02"),
                    Warehouse(id=3, name="Склад комплектации", code="WH-03"),
                ]
            )
            db.commit()

        # ТОВАРЫ (основной склад id=1)
        if db.scalar(select(Product).limit(1)) is None:
            demo_products = [
                Product(
                    warehouse_id=1,
                    sku="SKU-001",
                    name="Бумага офисная A4 80 г/м2",
                    category="Канцелярия",
                    unit="уп.",
                    current_stock=200,
                    min_stock=50,
                    location="Стеллаж A1",
                ),
                Product(
                    warehouse_id=1,
                    sku="SKU-002",
                    name="Картридж для принтера HP 83A",
                    category="Расходники",
                    unit="шт",
                    current_stock=20,
                    min_stock=5,
                    location="Стеллаж B2",
                ),
                Product(
                    warehouse_id=1,
                    sku="SKU-003",
                    name="Пленка стрейч 500мм",
                    category="Упаковка",
                    unit="рул.",
                    current_stock=60,
                    min_stock=15,
                    location="Зона Упаковки",
                ),
                Product(
                    warehouse_id=1,
                    sku="SKU-004",
                    name="Короб картонный 400x300x200",
                    category="Упаковка",
                    unit="шт",
                    current_stock=500,
                    min_stock=100,
                    location="Стеллаж C3",
                ),
                Product(
                    warehouse_id=1,
                    sku="SKU-005",
                    name="Перчатки нитриловые M",
                    category="Средства защиты",
                    unit="уп.",
                    current_stock=120,
                    min_stock=30,
                    location="Стеллаж D1",
                ),
            ]

            db.add_all(demo_products)
            db.commit()

        # Обновляем список товаров после возможной вставки (демо на складе 1)
        products = list(db.scalars(select(Product).where(Product.warehouse_id == 1)))
        products_by_sku = {p.sku: p for p in products}

        # ОПЕРАЦИИ
        if db.scalar(select(Operation).limit(1)) is None:
            now = datetime.utcnow()
            ops = []

            paper = products_by_sku.get("SKU-001")
            if paper:
                ops.extend(
                    [
                        Operation(
                            product_id=paper.id,
                            operation_type="inbound",
                            quantity=100,
                            operation_date=now - timedelta(days=30),
                            document_number="IN-001",
                            comment="Первоначальное поступление бумаги",
                        ),
                        Operation(
                            product_id=paper.id,
                            operation_type="outbound",
                            quantity=40,
                            operation_date=now - timedelta(days=20),
                            document_number="OUT-001",
                            comment="Расход на офис",
                        ),
                        Operation(
                            product_id=paper.id,
                            operation_type="outbound",
                            quantity=60,
                            operation_date=now - timedelta(days=10),
                            document_number="OUT-002",
                            comment="Расход на отдел продаж",
                        ),
                    ]
                )

            cartridge = products_by_sku.get("SKU-002")
            if cartridge:
                ops.extend(
                    [
                        Operation(
                            product_id=cartridge.id,
                            operation_type="inbound",
                            quantity=30,
                            operation_date=now - timedelta(days=25),
                            document_number="IN-010",
                            comment="Поставка картриджей",
                        ),
                        Operation(
                            product_id=cartridge.id,
                            operation_type="outbound",
                            quantity=5,
                            operation_date=now - timedelta(days=18),
                            document_number="OUT-010",
                            comment="Замена картриджей",
                        ),
                    ]
                )

            gloves = products_by_sku.get("SKU-005")
            if gloves:
                ops.extend(
                    [
                        Operation(
                            product_id=gloves.id,
                            operation_type="inbound",
                            quantity=150,
                            operation_date=now - timedelta(days=15),
                            document_number="IN-020",
                            comment="Поставка перчаток",
                        ),
                        Operation(
                            product_id=gloves.id,
                            operation_type="outbound",
                            quantity=30,
                            operation_date=now - timedelta(days=7),
                            document_number="OUT-020",
                            comment="Выдача на склад",
                        ),
                    ]
                )

            if ops:
                db.add_all(ops)
                db.commit()

        # ПРОДАЖИ
        target_sales_count = 10000
        now = datetime.utcnow()
        sales: list[Sale] = []
        rnd = random.Random(42)

        # Пересоздаем продажи с нуля, чтобы не оставались старые данные.
        existing_sales = list(db.scalars(select(Sale)))
        for sale in existing_sales:
            db.delete(sale)
        db.commit()

        product_sale_profiles = {
            "SKU-001": {
                "qty": (4, 35),
                "price": (210.0, 330.0),
                "doc_prefix": "PAPER",
                "comments": ["Поставка бумаги", "Поставка для офиса", "Отгрузка бумаги по заявке"],
            },
            "SKU-002": {
                "qty": (1, 8),
                "price": (3000.0, 4600.0),
                "doc_prefix": "CART",
                "comments": ["Продажа картриджей", "Срочная отгрузка картриджей", "Поставка расходников"],
            },
            "SKU-003": {
                "qty": (1, 15),
                "price": (420.0, 820.0),
                "doc_prefix": "FILM",
                "comments": ["Продажа стрейч-пленки", "Отгрузка упаковочной пленки", "Поставка пленки"],
            },
            "SKU-004": {
                "qty": (8, 120),
                "price": (50.0, 110.0),
                "doc_prefix": "BOX",
                "comments": ["Продажа коробов", "Поставка упаковочных коробов", "Отгрузка коробов"],
            },
            "SKU-005": {
                "qty": (2, 30),
                "price": (160.0, 360.0),
                "doc_prefix": "GLOVE",
                "comments": ["Продажа нитриловых перчаток", "Поставка СИЗ", "Отгрузка перчаток"],
            },
        }
        customers = [
            "ООО Ромашка",
            "ИП Иванов",
            "ООО Вектор",
            "ООО Логистик Групп",
            "АО СеверТрейд",
            "ООО АльфаСнаб",
            "ООО СтройЛайн",
            "ООО Акцент",
            "ИП Кузнецов",
            "ООО ТехСнаб",
            "ООО ПраймТорг",
            "АО ГородСервис",
            "ООО ПакПро",
            "ИП Смирнова",
            "ООО ОфисМаркет",
        ]
        # Сезонность: конец года и конец кварталов активнее.
        monthly_activity = [0.8, 0.85, 1.0, 0.9, 0.95, 1.0, 0.9, 0.95, 1.1, 1.2, 1.35, 1.45]
        # Лёгкий сдвиг распределения товаров по месяцам.
        monthly_product_weights = {
            "SKU-001": [1.0, 1.0, 1.05, 0.95, 1.0, 1.0, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3],
            "SKU-002": [0.9, 0.95, 1.0, 1.0, 1.05, 1.0, 0.95, 1.0, 1.1, 1.15, 1.2, 1.25],
            "SKU-003": [1.1, 1.05, 1.0, 0.95, 0.9, 0.9, 0.95, 1.0, 1.05, 1.1, 1.0, 0.95],
            "SKU-004": [0.95, 0.95, 1.0, 1.0, 1.05, 1.1, 1.1, 1.1, 1.2, 1.25, 1.3, 1.35],
            "SKU-005": [1.25, 1.2, 1.1, 1.0, 0.95, 0.9, 0.9, 0.95, 1.0, 1.05, 1.15, 1.2],
        }

        # Формируем 12 опорных месяцев (последние 12 месяцев, включая текущий),
        # чтобы продажи гарантированно покрывали каждый месяц.
        month_starts: list[datetime] = []
        current_month_start = datetime(now.year, now.month, 1)
        for offset in range(11, -1, -1):
            y = current_month_start.year
            m = current_month_start.month - offset
            while m <= 0:
                m += 12
                y -= 1
            month_starts.append(datetime(y, m, 1))

        for i in range(target_sales_count):
            month_idx = i % 12
            month_start = month_starts[month_idx]
            month_factor = monthly_activity[month_idx]

            available_skus = [sku for sku in product_sale_profiles if products_by_sku.get(sku)]
            if not available_skus:
                continue
            sku_weights = [
                monthly_product_weights[sku][month_idx] * month_factor for sku in available_skus
            ]
            sku = rnd.choices(available_skus, weights=sku_weights, k=1)[0]
            profile = product_sale_profiles[sku]
            product = products_by_sku.get(sku)
            if not product:
                continue

            days_in_month = calendar.monthrange(month_start.year, month_start.month)[1]
            # На пики продаж чаще попадают последние рабочие недели месяца.
            if rnd.random() < 0.45:
                sale_day = rnd.randint(max(1, days_in_month - 10), days_in_month)
            else:
                sale_day = rnd.randint(1, days_in_month)

            qty_min, qty_max = profile["qty"]
            base_qty = rnd.randint(qty_min, qty_max)
            quantity = max(1, int(round(base_qty * rnd.uniform(0.8, 1.35) * month_factor)))

            price_min, price_max = profile["price"]
            price_span = price_max - price_min
            dynamic_min = max(1.0, price_min + price_span * rnd.uniform(-0.08, 0.35))
            dynamic_max = price_max + price_span * rnd.uniform(0.05, 0.45)
            price = round(rnd.uniform(dynamic_min, dynamic_max), 2)

            customer = rnd.choice(customers)
            comment = rnd.choice(profile["comments"])
            if rnd.random() < 0.35:
                comment = f"{comment}, {customer}"

            sale_date = datetime(
                month_start.year,
                month_start.month,
                sale_day,
                rnd.randint(0, 23),
                rnd.randint(0, 59),
                rnd.randint(0, 59),
            )
            sales.append(
                Sale(
                    product_id=product.id,
                    quantity=quantity,
                    price=price,
                    sale_date=sale_date,
                    customer=customer,
                    document_number=f"S-{profile['doc_prefix']}-{month_start.year % 100:02d}{month_start.month:02d}-{i + 1:05d}",
                    comment=comment,
                )
            )

        if sales:
            db.add_all(sales)
            db.commit()

        # ПОЛЬЗОВАТЕЛИ
        # Удаляем существующих пользователей и создаем заново три тестовых учетных записи
        existing_users = list(db.scalars(select(User)))
        for u in existing_users:
            db.delete(u)
        db.commit()

        users = [
            User(
                username="admin",
                full_name="Администратор",
                password_hash=get_password_hash("admin"),
                role="admin",
                is_active=True,
            ),
            User(
                username="manager",
                full_name="Менеджер",
                password_hash=get_password_hash("manager"),
                role="manager",
                is_active=True,
            ),
            User(
                username="boss",
                full_name="Руководитель",
                password_hash=get_password_hash("boss"),
                role="boss",
                is_active=True,
            ),
        ]
        db.add_all(users)
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    create_db_and_seed()

    