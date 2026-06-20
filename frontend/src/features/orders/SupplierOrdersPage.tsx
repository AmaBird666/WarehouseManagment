import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProducts, Product } from "../../api/productsApi";
import { deleteSupplierOrder, listSupplierOrders, SupplierOrder } from "../../api/supplierOrdersApi";
import { DataTable, Column } from "../../components/DataTable";
import { Modal } from "../../components/Modal";
import { useAuth } from "../../contexts/AuthContext";
import { useWarehouse } from "../../contexts/WarehouseContext";

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("ru-RU", { hour12: false });
}

export function SupplierOrdersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { warehouseId } = useWarehouse();
  const [orders, setOrders] = useState<SupplierOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<SupplierOrder | null>(null);
  const [deleteLoadingId, setDeleteLoadingId] = useState<number | null>(null);

  const productNameById = useMemo(() => {
    const map = new Map<number, string>();
    products.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [products]);

  async function loadAll() {
    try {
      setLoading(true);
      setError(null);
      const [ordersData, productsData] = await Promise.all([
        listSupplierOrders({ limit: 500 }),
        getProducts()
      ]);
      setOrders(ordersData);
      setProducts(productsData);
    } catch (err) {
      console.error(err);
      setError("Не удалось загрузить заказы");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user?.role !== "boss" && user?.role !== "admin") {
      navigate("/products", { replace: true });
      return;
    }
    loadAll();
  }, [user?.role]);

  useEffect(() => {
    if (user?.role !== "boss" && user?.role !== "admin") return;
    setError(null);
    setSelected(null);
    loadAll();
  }, [warehouseId]);

  const columns: Column<SupplierOrder>[] = [
    { key: "id", header: "ID" },
    { key: "supplier_name", header: "Поставщик" },
    { key: "status", header: "Статус" },
    {
      key: "created_at",
      header: "Создан",
      render: (row) => formatDateTime(row.created_at)
    },
    {
      key: "items",
      header: "Позиций",
      render: (row) => row.items.length
    },
    {
      key: "actions",
      header: "Действия",
      render: (row) => (
        <div className="table-actions">
          <button className="button button-small" type="button" onClick={() => setSelected(row)}>
            Просмотр
          </button>
          <button
            className="button button-small button-danger"
            type="button"
            disabled={deleteLoadingId === row.id}
            onClick={async () => {
              if (!window.confirm(`Удалить заказ #${row.id}?`)) return;
              try {
                setError(null);
                setDeleteLoadingId(row.id);
                await deleteSupplierOrder(row.id);
                if (selected?.id === row.id) setSelected(null);
                await loadAll();
              } catch (err) {
                console.error(err);
                setError("Не удалось удалить заказ");
              } finally {
                setDeleteLoadingId(null);
              }
            }}
          >
            {deleteLoadingId === row.id ? "Удаление..." : "Удалить"}
          </button>
        </div>
      )
    }
  ];

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Заказы поставщику</h1>
        <div className="table-actions">
          <button className="button" type="button" onClick={() => navigate("/supplier-orders/new")}>
            Создать заказ
          </button>
          <button className="button button-ghost" type="button" onClick={() => navigate("/products")}>
            Назад
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <DataTable
        columns={columns}
        data={orders}
        getRowKey={(row) => row.id}
        emptyMessage={loading ? "Загрузка..." : "Заказы не найдены"}
      />

      <Modal
        title={selected ? `Заказ #${selected.id}` : "Заказ"}
        isOpen={!!selected}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <>
            <div className="text-muted" style={{ marginBottom: "0.75rem" }}>
              Поставщик: <strong>{selected.supplier_name}</strong> · Статус:{" "}
              <strong>{selected.status}</strong>
            </div>
            {selected.comment && (
              <div className="text-muted" style={{ marginBottom: "0.75rem" }}>
                Комментарий: {selected.comment}
              </div>
            )}
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Товар</th>
                    <th>Кол-во</th>
                    <th>Цена</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.items.map((it, idx) => (
                    <tr key={it.id ?? idx}>
                      <td>{productNameById.get(it.product_id) ?? `#${it.product_id}`}</td>
                      <td>{it.quantity}</td>
                      <td>{it.price ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Modal>
    </section>
  );
}

