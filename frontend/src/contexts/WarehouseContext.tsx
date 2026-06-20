import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { getWarehouses, Warehouse } from "../api/warehousesApi";
import { useAuth } from "./AuthContext";

interface WarehouseContextType {
  warehouses: Warehouse[];
  warehouseId: number;
  setWarehouseId: (id: number) => void;
  currentWarehouse: Warehouse | undefined;
  loading: boolean;
}

const WarehouseContext = createContext<WarehouseContextType | undefined>(undefined);

const STORAGE_KEY = "warehouse_id";

export function WarehouseProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [warehouseId, setWarehouseIdState] = useState<number>(() => {
    const s = localStorage.getItem(STORAGE_KEY);
    const n = s ? Number(s) : 1;
    return Number.isFinite(n) && n > 0 ? n : 1;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setWarehouses([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getWarehouses()
      .then((list) => {
        if (cancelled) return;
        setWarehouses(list);
        if (list.length === 0) return;
        setWarehouseIdState((prev) => {
          const exists = list.some((w) => w.id === prev);
          const next = exists ? prev : list[0].id;
          localStorage.setItem(STORAGE_KEY, String(next));
          return next;
        });
      })
      .catch(() => {
        if (!cancelled) setWarehouses([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const setWarehouseId = (id: number) => {
    setWarehouseIdState(id);
    localStorage.setItem(STORAGE_KEY, String(id));
  };

  const currentWarehouse = warehouses.find((w) => w.id === warehouseId);

  return (
    <WarehouseContext.Provider
      value={{
        warehouses,
        warehouseId,
        setWarehouseId,
        currentWarehouse,
        loading
      }}
    >
      {children}
    </WarehouseContext.Provider>
  );
}

export function useWarehouse() {
  const ctx = useContext(WarehouseContext);
  if (ctx === undefined) {
    throw new Error("useWarehouse must be used within a WarehouseProvider");
  }
  return ctx;
}
