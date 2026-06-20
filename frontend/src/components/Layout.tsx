import { ReactNode, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useWarehouse } from "../contexts/WarehouseContext";
import { NotificationsButton } from "./NotificationsButton";
import { ProfileModal } from "./ProfileModal";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuth();
  const { warehouses, warehouseId, setWarehouseId, loading: whLoading } = useWarehouse();
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-header-left">
          <div className="app-title">Управление складом</div>
          <label className="warehouse-select-wrap">
            <span className="warehouse-select-label">Склад:</span>
            <select
              className="select warehouse-select"
              value={warehouseId}
              disabled={whLoading || warehouses.length === 0}
              onChange={(e) => setWarehouseId(Number(e.target.value))}
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <nav className="app-nav">
          <NavLink
            to="/products"
            className={({ isActive }) =>
              isActive ? "nav-link nav-link-active" : "nav-link"
            }
          >
            Товары
          </NavLink>
          <NavLink
            to="/operations"
            className={({ isActive }) =>
              isActive ? "nav-link nav-link-active" : "nav-link"
            }
          >
            Операции
          </NavLink>
          <NavLink
            to="/sales"
            className={({ isActive }) =>
              isActive ? "nav-link nav-link-active" : "nav-link"
            }
          >
            Продажи
          </NavLink>
          <NavLink
            to="/forecast"
            className={({ isActive }) =>
              isActive ? "nav-link nav-link-active" : "nav-link"
            }
          >
            Прогноз
          </NavLink>
        </nav>
        <div className="app-user-info">
          <NotificationsButton />
          <button
            type="button"
            className="button button-small button-ghost profile-open-btn"
            onClick={() => setProfileOpen(true)}
            title="Профиль"
          >
            Профиль
          </button>
          <span className="user-name">{user?.full_name || user?.username}</span>
          <span className="user-role">({user?.role})</span>
          <button className="button button-small button-ghost" onClick={logout}>
            Выход
          </button>
        </div>
      </header>
      <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
      <main className="app-main">{children}</main>
    </div>
  );
}

