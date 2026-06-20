import { FormEvent, useEffect, useState } from "react";
import {
  Operation,
  OperationType,
  createInbound,
  createInventory,
  createOutbound,
  getOperations
} from "../../api/operationsApi";
import { Product, getProducts } from "../../api/productsApi";
import { DataTable, Column } from "../../components/DataTable";
import { Modal } from "../../components/Modal";
import { useWarehouse } from "../../contexts/WarehouseContext";

interface OperationFormState {
  product_id: number | "";
  quantity: number;
  operation_type: OperationType;
  document_number: string;
  comment: string;
}

const initialFormState: OperationFormState = {
  product_id: "",
  quantity: 0,
  operation_type: "inbound",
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

export function OperationsPage() {
  const { warehouseId } = useWarehouse();
  const [operations, setOperations] = useState<Operation[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filtersType, setFiltersType] = useState<OperationType | "all">("all");
  const [isModalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState<OperationFormState>(initialFormState);

  async function loadProducts() {
    try {
      const data = await getProducts();
      setProducts(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadOperations() {
    try {
      setLoading(true);
      setError(null);
      const data = await getOperations({
        operation_type: filtersType === "all" ? undefined : filtersType
      });
      setOperations(data);
    } catch (err) {
      console.error(err);
      setError("Не удалось загрузить операции");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
    loadOperations();
  }, []);

  useEffect(() => {
    loadOperations();
  }, [filtersType]);

  useEffect(() => {
    setError(null);
    setModalOpen(false);
    setFormState(initialFormState);
    loadProducts();
    loadOperations();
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
      const payload = {
        product_id: formState.product_id,
        quantity: formState.quantity,
        document_number: formState.document_number || undefined,
        comment: formState.comment || undefined
      };
      if (formState.operation_type === "inbound") {
        await createInbound(payload);
      } else if (formState.operation_type === "outbound") {
        await createOutbound(payload);
      } else {
        await createInventory(payload);
      }
      setModalOpen(false);
      await loadOperations();
    } catch (err) {
      console.error(err);
      setError("Не удалось создать операцию");
    }
  };

  const columns: Column<Operation>[] = [
    {
      key: "operation_date",
      header: "Дата",
      render: (row) => formatDateTime(row.operation_date)
    },
    {
      key: "product_id",
      header: "Товар",
      render: (row) => {
        const product = products.find((p) => p.id === row.product_id);
        return product ? product.name : `ID ${row.product_id}`;
      }
    },
    {
      key: "operation_type",
      header: "Тип",
      render: (row) => {
        if (row.operation_type === "inbound") return "Приход";
        if (row.operation_type === "outbound") return "Расход";
        return "Инвентаризация";
      }
    },
    { key: "quantity", header: "Количество" },
    { key: "document_number", header: "Документ" },
    { key: "comment", header: "Комментарий" }
  ];

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Операции</h1>
        <button className="button" type="button" onClick={openModal}>
          Новая операция
        </button>
      </div>

      <div className="toolbar">
        <label className="toolbar-group">
          <span>Тип операции:</span>
          <select
            className="select"
            value={filtersType}
            onChange={(event) =>
              setFiltersType(event.target.value as OperationType | "all")
            }
          >
            <option value="all">Все</option>
            <option value="inbound">Приход</option>
            <option value="outbound">Расход</option>
            <option value="inventory">Инвентаризация</option>
          </select>
        </label>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <DataTable
        columns={columns}
        data={operations}
        getRowKey={(row) => row.id}
        emptyMessage={loading ? "Загрузка..." : "Операции не найдены"}
      />

      <Modal title="Новая операция" isOpen={isModalOpen} onClose={() => setModalOpen(false)}>
        <form className="form-grid" onSubmit={handleFormSubmit}>
          <label className="form-field">
            <span>Тип операции</span>
            <select
              className="select"
              value={formState.operation_type}
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  operation_type: event.target.value as OperationType
                }))
              }
            >
              <option value="inbound">Приход</option>
              <option value="outbound">Расход</option>
              <option value="inventory">Инвентаризация</option>
            </select>
          </label>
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

