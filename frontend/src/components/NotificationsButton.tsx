import { useCallback, useEffect, useState } from "react";
import { getLowStockAlerts } from "../api/notificationsApi";
import { NotificationsPanel } from "./NotificationsPanel";

export function NotificationsButton() {
  const [panelOpen, setPanelOpen] = useState(false);
  const [count, setCount] = useState(0);

  const refreshCount = useCallback(async () => {
    try {
      const alerts = await getLowStockAlerts();
      setCount(alerts.length);
    } catch {
      setCount(0);
    }
  }, []);

  useEffect(() => {
    refreshCount();
    const id = window.setInterval(refreshCount, 60_000);
    return () => window.clearInterval(id);
  }, [refreshCount]);

  return (
    <>
      <button
        type="button"
        className="button button-small button-ghost notifications-btn"
        onClick={() => setPanelOpen(true)}
        title="Уведомления о низком остатке"
      >
        Уведомления
        {count > 0 && <span className="notifications-badge">{count}</span>}
      </button>
      <NotificationsPanel
        isOpen={panelOpen}
        onClose={() => {
          setPanelOpen(false);
          refreshCount();
        }}
      />
    </>
  );
}
