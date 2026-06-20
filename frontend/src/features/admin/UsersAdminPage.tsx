import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { User } from "../../api/authApi";
import { createUser, deleteUser, getUsers, updateUserRole } from "../../api/usersApi";
import { DataTable, Column } from "../../components/DataTable";
import { Modal } from "../../components/Modal";
import { useAuth } from "../../contexts/AuthContext";

const roleLabels: Record<string, string> = {
  admin: "Админ",
  manager: "Менеджер",
  boss: "Руководитель"
};

export function UsersAdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({
    username: "",
    password: "",
    full_name: "",
    role: "manager"
  });

  async function loadUsers() {
    try {
      setLoading(true);
      setError(null);
      const data = await getUsers({ limit: 1000 });
      setUsers(data);
    } catch (err) {
      console.error(err);
      setError("Не удалось загрузить пользователей");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user?.role !== "admin") {
      navigate("/products", { replace: true });
      return;
    }
    loadUsers();
  }, [user?.role]);

  const handleDelete = async (target: User) => {
    if (!window.confirm(`Удалить пользователя "${target.username}"?`)) return;
    try {
      setError(null);
      await deleteUser(target.id);
      await loadUsers();
    } catch (err) {
      console.error(err);
      setError("Не удалось удалить пользователя");
    }
  };

  const handleRoleChange = async (target: User, nextRole: string) => {
    try {
      setError(null);
      await updateUserRole(target.id, nextRole);
      await loadUsers();
    } catch (err) {
      console.error(err);
      setError("Не удалось изменить роль");
    }
  };

  const columns: Column<User>[] = [
    { key: "id", header: "ID" },
    { key: "username", header: "Логин" },
    {
      key: "full_name",
      header: "ФИО",
      render: (row) => row.full_name || "—"
    },
    {
      key: "role",
      header: "Роль",
      render: (row) => roleLabels[row.role] ?? row.role
    },
    {
      key: "created_at",
      header: "Создан",
      render: (row) => {
        const d = new Date(row.created_at);
        return d.toLocaleString("ru-RU", { hour12: false });
      }
    },
    {
      key: "actions",
      header: "Действия",
      render: (row) => (
        <div className="table-actions">
          <select
            className="select"
            value={row.role}
            disabled={row.id === user?.id}
            onChange={(e) => handleRoleChange(row, e.target.value)}
          >
            <option value="admin">Админ</option>
            <option value="manager">Менеджер</option>
            <option value="boss">Руководитель</option>
          </select>
          <button
            className="button button-small button-danger"
            type="button"
            disabled={row.id === user?.id}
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
        <h1 className="page-title">Пользователи</h1>
        <div className="table-actions">
          <button className="button" type="button" onClick={() => setCreateOpen(true)}>
            Создать пользователя
          </button>
          <button className="button button-ghost" type="button" onClick={() => navigate("/products")}>
            Назад
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <DataTable
        columns={columns}
        data={users}
        getRowKey={(row) => row.id}
        emptyMessage={loading ? "Загрузка..." : "Пользователи не найдены"}
      />

      <Modal
        title="Создать пользователя"
        isOpen={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setCreateError(null);
          setCreateLoading(false);
          setCreateForm({ username: "", password: "", full_name: "", role: "manager" });
        }}
      >
        {createError && <div className="alert alert-error">{createError}</div>}
        <form
          className="form-grid"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              setCreateError(null);
              if (!createForm.username.trim() || !createForm.password) {
                setCreateError("Заполните логин и пароль");
                return;
              }
              setCreateLoading(true);
              await createUser({
                username: createForm.username.trim(),
                password: createForm.password,
                full_name: createForm.full_name.trim() || undefined,
                role: createForm.role
              });
              setCreateOpen(false);
              await loadUsers();
            } catch (err) {
              console.error(err);
              setCreateError("Не удалось создать пользователя");
            } finally {
              setCreateLoading(false);
            }
          }}
        >
          <label className="form-field">
            <span>Логин *</span>
            <input
              className="input"
              required
              value={createForm.username}
              onChange={(e) => setCreateForm((p) => ({ ...p, username: e.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>Пароль *</span>
            <input
              className="input"
              type="password"
              required
              value={createForm.password}
              onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
            />
          </label>
          <label className="form-field form-field-wide">
            <span>ФИО</span>
            <input
              className="input"
              value={createForm.full_name}
              onChange={(e) => setCreateForm((p) => ({ ...p, full_name: e.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>Роль *</span>
            <select
              className="select"
              value={createForm.role}
              onChange={(e) => setCreateForm((p) => ({ ...p, role: e.target.value }))}
            >
              <option value="admin">Админ</option>
              <option value="manager">Менеджер</option>
              <option value="boss">Руководитель</option>
            </select>
          </label>
          <div className="form-actions">
            <button className="button" type="submit" disabled={createLoading}>
              {createLoading ? "Создание..." : "Создать"}
            </button>
            <button
              className="button button-ghost"
              type="button"
              onClick={() => setCreateOpen(false)}
              disabled={createLoading}
            >
              Отмена
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

