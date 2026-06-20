import { FormEvent, useMemo, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  Product,
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct
} from "../../api/productsApi";
import { DataTable, Column } from "../../components/DataTable";
import { Modal } from "../../components/Modal";
import { useAuth } from "../../contexts/AuthContext";
import { getSales, Sale } from "../../api/salesApi";
import { useWarehouse } from "../../contexts/WarehouseContext";

interface ProductFormState {
  sku: string;
  name: string;
  category: string;
  unit: string;
  current_stock: number;
  min_stock: number;
  location: string;
}

const emptyFormState: ProductFormState = {
  sku: "",
  name: "",
  category: "",
  unit: "шт",
  current_stock: 0,
  min_stock: 0,
  location: ""
};

export function ProductsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { warehouseId } = useWarehouse();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [isModalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formState, setFormState] = useState<ProductFormState>(emptyFormState);
  const [modalError, setModalError] = useState<string | null>(null);
  const [salesChartOpen, setSalesChartOpen] = useState(false);
  const [salesChartProduct, setSalesChartProduct] = useState<Product | null>(null);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesError, setSalesError] = useState<string | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);

  async function loadProducts() {
    try {
      setLoading(true);
      setError(null);
      const data = await getProducts(search.trim() || undefined);
      setProducts(data);
    } catch (err) {
      console.error(err);
      setError("Не удалось загрузить список товаров");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    setError(null);
    setModalOpen(false);
    setEditingProduct(null);
    setSalesChartOpen(false);
    setSalesChartProduct(null);
    setSales([]);
    setSalesError(null);
    loadProducts();
  }, [warehouseId]);

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    loadProducts();
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormState(emptyFormState);
    setModalError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setModalError(null);
    setFormState({
      sku: product.sku,
      name: product.name,
      category: product.category ?? "",
      unit: product.unit,
      current_stock: product.current_stock,
      min_stock: product.min_stock,
      location: product.location ?? ""
    });
    setModalOpen(true);
  };

  const handleFormSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      setError(null);
      setModalError(null);
      if (editingProduct) {
        await updateProduct(editingProduct.id, {
          name: formState.name,
          category: formState.category || undefined,
          unit: formState.unit,
          current_stock: formState.current_stock,
          min_stock: formState.min_stock,
          location: formState.location || undefined
        });
      } else {
        await createProduct({
          sku: formState.sku,
          name: formState.name,
          category: formState.category || undefined,
          unit: formState.unit,
          current_stock: formState.current_stock,
          min_stock: formState.min_stock,
          location: formState.location || undefined
        });
      }
      setModalOpen(false);
      setEditingProduct(null);
      await loadProducts();
    } catch (err: any) {
      console.error(err);
      const detail =
        err?.response?.data?.detail ??
        err?.response?.data?.message ??
        (typeof err?.response?.data === "string" ? err.response.data : null);
      const status = err?.response?.status;
      setModalError(
        detail
          ? `Не удалось сохранить товар: ${detail}`
          : status
            ? `Не удалось сохранить товар (ошибка ${status})`
            : "Не удалось сохранить товар"
      );
    }
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Удалить товар "${product.name}"?`)) {
      return;
    }
    try {
      setError(null);
      await deleteProduct(product.id);
      await loadProducts();
    } catch (err) {
      console.error(err);
      setError("Не удалось удалить товар");
    }
  };

  const openSalesChart = async (product: Product) => {
    try {
      setSalesError(null);
      setSalesChartProduct(product);
      setSalesChartOpen(true);
      setSalesLoading(true);
      const data = await getSales({ product_id: product.id, limit: 10000 });
      setSales(data);
    } catch (err) {
      console.error(err);
      setSalesError("Не удалось загрузить продажи по товару");
      setSales([]);
    } finally {
      setSalesLoading(false);
    }
  };

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sales) {
      const d = new Date(s.sale_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      map.set(key, (map.get(key) ?? 0) + s.quantity);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([date, quantity]) => ({ date, quantity }));
  }, [sales]);

  const columns: Column<Product>[] = [
    { key: "sku", header: "Артикул" },
    { key: "name", header: "Наименование" },
    { key: "category", header: "Категория" },
    { key: "current_stock", header: "Остаток" },
    { key: "min_stock", header: "Мин. остаток" },
    { key: "location", header: "Местоположение" },
    {
      key: "id",
      header: "Действия",
      render: (row) => (
        <div className="table-actions">
          <button
            className="button button-small button-ghost"
            type="button"
            onClick={() => openSalesChart(row)}
          >
            График продаж
          </button>
          <button
            className="button button-small"
            type="button"
            onClick={() => openEditModal(row)}
          >
            Изменить
          </button>
          <button
            className="button button-small button-danger"
            type="button"
            onClick={() => handleDelete(row)}
          >
            Удалить
          </button>
        </div>
      )
    }
  ];

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Товары</h1>
        <div className="table-actions">
          {user?.role === "admin" && (
            <button className="button button-ghost" type="button" onClick={() => navigate("/admin/users")}>
              Пользователи
            </button>
          )}
          {user?.role === "boss" && (
            <>
              <button className="button" type="button" onClick={() => navigate("/supplier-orders/new")}>
                Создать заказ
              </button>
              <button className="button button-ghost" type="button" onClick={() => navigate("/supplier-orders")}>
                Заказы
              </button>
            </>
          )}
          <button className="button" type="button" onClick={openCreateModal}>
            Добавить товар
          </button>
        </div>
      </div>

      <form className="toolbar" onSubmit={handleSearchSubmit}>
        <input
          type="text"
          className="input"
          placeholder="Поиск по артикулу или наименованию"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button className="button button-ghost" type="submit">
          Найти
        </button>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      <DataTable
        columns={columns}
        data={products}
        getRowKey={(row) => row.id}
        emptyMessage={loading ? "Загрузка..." : "Товары не найдены"}
      />

      <Modal
        title={editingProduct ? "Изменить товар" : "Новый товар"}
        isOpen={isModalOpen}
        onClose={() => {
          setModalOpen(false);
          setModalError(null);
        }}
      >
        {modalError && <div className="alert alert-error">{modalError}</div>}
        <form className="form-grid" onSubmit={handleFormSubmit}>
          {!editingProduct && (
            <label className="form-field">
              <span>Артикул *</span>
              <input
                className="input"
                required
                value={formState.sku}
                onChange={(event) =>
                  setFormState((prev) => ({ ...prev, sku: event.target.value }))
                }
              />
            </label>
          )}
          <label className="form-field">
            <span>Наименование *</span>
            <input
              className="input"
              required
              value={formState.name}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, name: event.target.value }))
              }
            />
          </label>
          <label className="form-field">
            <span>Категория</span>
            <input
              className="input"
              value={formState.category}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, category: event.target.value }))
              }
            />
          </label>
          <label className="form-field">
            <span>Ед. изм.</span>
            <input
              className="input"
              value={formState.unit}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, unit: event.target.value }))
              }
            />
          </label>
          <label className="form-field">
            <span>Текущий остаток</span>
            <input
              className="input"
              type="number"
              value={formState.current_stock}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  current_stock: Number(event.target.value)
                }))
              }
            />
          </label>
          <label className="form-field">
            <span>Мин. остаток</span>
            <input
              className="input"
              type="number"
              value={formState.min_stock}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  min_stock: Number(event.target.value)
                }))
              }
            />
          </label>
          <label className="form-field form-field-wide">
            <span>Местоположение</span>
            <input
              className="input"
              value={formState.location}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, location: event.target.value }))
              }
            />
          </label>

          <div className="form-actions">
            <button className="button" type="submit">
              Сохранить
            </button>
            <button
              className="button button-ghost"
              type="button"
              onClick={() => {
                setModalOpen(false);
                setModalError(null);
              }}
            >
              Отмена
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        title={salesChartProduct ? `Продажи: ${salesChartProduct.name}` : "Продажи"}
        isOpen={salesChartOpen}
        onClose={() => {
          setSalesChartOpen(false);
          setSalesChartProduct(null);
          setSales([]);
          setSalesError(null);
        }}
      >
        {salesError && <div className="alert alert-error">{salesError}</div>}
        {salesLoading ? (
          <p className="text-muted">Загрузка…</p>
        ) : chartData.length === 0 ? (
          <p className="text-muted">Нет продаж по выбранному товару.</p>
        ) : (
          <div className="table-wrapper">
            <div style={{ padding: "0.75rem 0.9rem" }}>
              <div className="text-muted">
                Период: <strong>{chartData[0].date}</strong> — <strong>{chartData[chartData.length - 1].date}</strong>
              </div>
              <div className="text-muted">
                Точек: <strong>{chartData.length}</strong>
              </div>
            </div>
            <div style={{ padding: "0 0.5rem 0.75rem", width: "100%", minHeight: 320 }}>
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={chartData} margin={{ top: 8, right: 24, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="quantity"
                    name="Количество"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}

