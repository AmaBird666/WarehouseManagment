import { Modal } from "./Modal";
import { useAuth } from "../contexts/AuthContext";
import { useWarehouse } from "../contexts/WarehouseContext";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const roleLabels: Record<string, string> = {
  admin: "Администратор",
  manager: "Менеджер",
  viewer: "Наблюдатель"
};

export function ProfileModal({ isOpen, onClose }: ProfileModalProps) {
  const { user } = useAuth();
  const { currentWarehouse, warehouses, warehouseId, setWarehouseId } = useWarehouse();

  if (!user) return null;

  return (
    <Modal title="Профиль" isOpen={isOpen} onClose={onClose}>
      <div className="profile-grid">
        <div className="profile-field">
          <span className="profile-label">Логин</span>
          <span className="profile-value">{user.username}</span>
        </div>
        {user.full_name && (
          <div className="profile-field">
            <span className="profile-label">Имя</span>
            <span className="profile-value">{user.full_name}</span>
          </div>
        )}
        <div className="profile-field">
          <span className="profile-label">Роль</span>
          <span className="profile-value">
            {roleLabels[user.role] ?? user.role}
          </span>
        </div>
        <div className="profile-field profile-field-wide">
          <span className="profile-label">Текущий склад</span>
          {warehouses.length > 0 ? (
            <select
              className="select"
              value={warehouseId}
              onChange={(e) => setWarehouseId(Number(e.target.value))}
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.code})
                </option>
              ))}
            </select>
          ) : (
            <span className="text-muted">Список складов недоступен</span>
          )}
          {currentWarehouse && (
            <p className="text-muted" style={{ marginTop: "0.5rem", marginBottom: 0 }}>
              Данные товаров, операций и продаж на экранах относятся к выбранному складу.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
