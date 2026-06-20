import { FormEvent, useEffect, useState } from "react";
import { getProducts, Product } from "../../api/productsApi";
import { createSale, getSales, Sale } from "../../api/salesApi";
import { DataTable, Column } from "../../components/DataTable";
import { Modal } from "../../components/Modal";
import { useWarehouse } from "../../contexts/WarehouseContext";

interface SaleFormState {
  product_id: number | "";
  quantity: number;
  price: number;
  customer: string;
  document_number: string;
  comment: string;
}

const initialFormState: SaleFormState = {
  product_id: "",
  quantity: 1,
  price: 0,
  customer: "",
  document_number: "",
  comment: ""
};

function formatDateTime(value: string): string {
  const d = new Date(value);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  const time = d.toTimeString().slice(0, 5); // HH:MM
  return `${day}/${month}/${year} ${time}`;
}

export function SalesPage() {
  const { warehouseId } = useWarehouse();
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState<SaleFormState>(initialFormState);

  async function loadProducts() {
    try {
      const data = await getProducts();
      setProducts(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadSales() {
    try {
      setLoading(true);
      setError(null);
      const data = await getSales({ limit: 10000 });
      setSales(data);
    } catch (err) {
      console.error(err);
      setError("Не удалось загрузить продажи");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
    loadSales();
  }, []);

  useEffect(() => {
    setError(null);
    setModalOpen(false);
    setFormState(initialFormState);
    loadProducts();
    loadSales();
  }, [warehouseId]);

  const openModal = () => {
    setFormState(initialFormState);
    setModalOpen(true);
  };

  const handleFormSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!formState.product_id) {
      setError("Выберите товар");
      return;
    }
    try {
      setError(null);
      await createSale({
        product_id: formState.product_id,
        quantity: formState.quantity,
        price: formState.price,
        customer: formState.customer || undefined,
        document_number: formState.document_number || undefined,
        comment: formState.comment || undefined
      });
      setModalOpen(false);
      await loadSales();
    } catch (err) {
      console.error(err);
      setError("Не удалось зарегистрировать продажу");
    }
  };

  const columns: Column<Sale>[] = [
    {
      key: "sale_date",
      header: "Дата",
      render: (row) => formatDateTime(row.sale_date)
    },
    {
      key: "product_id",
      header: "Товар",
      render: (row) => {
        const product = products.find((p) => p.id === row.product_id);
        return product ? product.name : `ID ${row.product_id}`;
      }
    },
    { key: "quantity", header: "Кол-во" },
    {
      key: "price",
      header: "Цена",
      render: (row) => row.price.toFixed(2)
    },
    {
      key: "id",
      header: "Сумма",
      render: (row) => (row.quantity * row.price).toFixed(2)
    },
    { key: "customer", header: "Покупатель" },
    { key: "document_number", header: "Документ" },
    { key: "comment", header: "Комментарий" }
  ];

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Продажи</h1>
        <button className="button" type="button" onClick={openModal}>
          Зарегистрировать продажу
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <DataTable
        columns={columns}
        data={sales}
        getRowKey={(row) => row.id}
        emptyMessage={loading ? "Загрузка..." : "Продажи не найдены"}
      />

      <Modal title="Новая продажа" isOpen={isModalOpen} onClose={() => setModalOpen(false)}>
        <form className="form-grid" onSubmit={handleFormSubmit}>
          <label className="form-field">
            <span>Товар *</span>
            <select
              className="select"
              required
              value={formState.product_id}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  product_id: event.target.value ? Number(event.target.value) : ""
                }))
              }
            >
              <option value="">Выберите товар</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Количество *</span>
            <input
              className="input"
              type="number"
              min={1}
              required
              value={formState.quantity}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  quantity: Number(event.target.value)
                }))
              }
            />
          </label>

          <label className="form-field">
            <span>Цена за единицу *</span>
            <input
              className="input"
              type="number"
              min={0}
              step="0.01"
              required
              value={formState.price}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  price: Number(event.target.value)
                }))
              }
            />
          </label>

          <label className="form-field">
            <span>Покупатель</span>
            <input
              className="input"
              value={formState.customer}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  customer: event.target.value
                }))
              }
            />
          </label>

          <label className="form-field">
            <span>Документ</span>
            <input
              className="input"
              value={formState.document_number}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  document_number: event.target.value
                }))
              }
            />
          </label>

          <label className="form-field form-field-wide">
            <span>Комментарий</span>
            <textarea
              className="textarea"
              value={formState.comment}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  comment: event.target.value
                }))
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
              onClick={() => setModalOpen(false)}
            >
              Отмена
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

