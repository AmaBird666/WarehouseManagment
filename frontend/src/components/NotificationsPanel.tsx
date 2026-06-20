import { useEffect, useState } from "react";
import { getLowStockAlerts, LowStockAlert } from "../api/notificationsApi";
import { Modal } from "./Modal";

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotificationsPanel({ isOpen, onClose }: NotificationsPanelProps) {
  const [alerts, setAlerts] = useState<LowStockAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const data = await getLowStockAlerts();
        if (!cancelled) setAlerts(data);
      } catch (err) {
        console.error(err);
        if (!cancelled) setError("Не удалось загрузить уведомления");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  return (
    <Modal title="Уведомления: низкий остаток" isOpen={isOpen} onClose={onClose}>
      <p className="text-muted" style={{ marginBottom: "0.75rem" }}>
        Товары, у которых текущий остаток меньше минимального порога.
      </p>
      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p className="text-muted">Загрузка...</p>}
      {!loading && alerts.length === 0 && !error && (
        <p className="text-muted">Нет товаров с остатком ниже минимального.</p>
      )}
      {!loading && alerts.length > 0 && (
        <ul className="notifications-list">
          {alerts.map((a) => (
            <li key={a.product_id} className="notifications-item">
              <strong>{a.name}</strong> ({a.sku})
              <br />
              <span className="text-muted">
                Остаток: {a.current_stock}, минимум: {a.min_stock}
              </span>
              <br />
              <span className="notifications-message">{a.message}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
