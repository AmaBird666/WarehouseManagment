from fastapi import APIRouter

from .auth import router as auth_router
from .warehouses import router as warehouses_router
from .products import router as products_router
from .operations import router as operations_router
from .sales import router as sales_router
from .forecast import router as forecast_router
from .users import router as users_router
from .supplier_orders import router as supplier_orders_router


api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(warehouses_router)
api_router.include_router(products_router)
api_router.include_router(operations_router)
api_router.include_router(sales_router)
api_router.include_router(forecast_router)
api_router.include_router(users_router)
api_router.include_router(supplier_orders_router)

