import { FormEvent, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProducts, Product } from "../../api/productsApi";
import { createSupplierOrder } from "../../api/supplierOrdersApi";
import { useAuth } from "../../contexts/AuthContext";
import { useWarehouse } from "../../contexts/WarehouseContext";

type ItemDraft = { product_id: number | ""; quantity: number; price: number | "" };

export function CreateSupplierOrderPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { warehouseId } = useWarehouse();
  const [products, setProducts] = useState<Product[]>([]);
  const [supplierName, setSupplierName] = useState("");
  const [comment, setComment] = useState("");
  const [items, setItems] = useState<ItemDraft[]>([{ product_id: "", quantity: 1, price: "" }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const productOptions = useMemo(
    () =>
      products.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      )),
    [products]
  );

  useEffect(() => {
    if (user?.role !== "boss" && user?.role !== "admin") {
      navigate("/products", { replace: true });
      return;
    }
    getProducts()
      .then(setProducts)
      .catch((err) => console.error(err));
  }, [user?.role, warehouseId]);

  const addItem = () => setItems((prev) => [...prev, { product_id: "", quantity: 1, price: "" }]);
  const removeItem = (idx: number) => setItems((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      const normalized = items
        .filter((it) => it.product_id && it.quantity > 0)
        .map((it) => ({
          product_id: Number(it.product_id),
          quantity: Number(it.quantity),
          price: it.price === "" ? null : Number(it.price)
        }));

      if (!supplierName.trim()) {
        setError("Укажите поставщика");
        return;
      }
      if (normalized.length === 0) {
        setError("Добавьте хотя бы одну позицию");
        return;
      }

      setLoading(true);
      await createSupplierOrder({
        supplier_name: supplierName.trim(),
        status: "Черновик",
        comment: comment.trim() || undefined,
        items: normalized
      });
      navigate("/supplier-orders");
    } catch (err) {
      console.error(err);
      setError("Не удалось создать заказ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Создать заказ поставщику</h1>
        <button className="button button-ghost" type="button" onClick={() => navigate("/supplier-orders")}>
          Назад
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="form-grid" onSubmit={handleSubmit}>
        <label className="form-field form-field-wide">
          <span>Поставщик *</span>
          <input className="input" value={supplierName} onChange={(e) => setSupplierName(e.target.value)} />
        </label>

        <label className="form-field form-field-wide">
          <span>Комментарий</span>
          <textarea className="textarea" value={comment} onChange={(e) => setComment(e.target.value)} />
        </label>

        <div className="form-field form-field-wide">
          <span>Позиции *</span>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "0.35rem" }}>
            {items.map((it, idx) => (
              <div key={idx} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: "0.5rem" }}>
                <select
                  className="select"
                  value={it.product_id}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, product_id: e.target.value ? Number(e.target.value) : "" } : x))
                    )
                  }
                >
                  <option value="">Выберите товар</option>
                  {productOptions}
                </select>
                <input
                  className="input"
                  type="number"
                  min={1}
                  value={it.quantity}
                  onChange={(e) =>
                    setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, quantity: Number(e.target.value) || 1 } : x)))
                  }
                />
                <input
                  className="input"
                  type="number"
                  min={0}
                  step="0.01"
                  value={it.price}
                  onChange={(e) =>
                    setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, price: e.target.value ? Number(e.target.value) : "" } : x)))
                  }
                />
                <button
                  className="button button-small button-danger"
                  type="button"
                  onClick={() => removeItem(idx)}
                  disabled={items.length === 1}
                  title="Удалить позицию"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <div style={{ marginTop: "0.5rem" }}>
            <button className="button button-ghost" type="button" onClick={addItem}>
              + Добавить позицию
            </button>
          </div>
        </div>

        <div className="form-actions">
          <button className="button" type="submit" disabled={loading}>
            {loading ? "Создание..." : "Создать"}
          </button>
          <button className="button button-ghost" type="button" onClick={() => navigate("/supplier-orders")}>
            Отмена
          </button>
        </div>
      </form>
    </section>
  );
}

