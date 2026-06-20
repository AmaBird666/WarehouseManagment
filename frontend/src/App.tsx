import { Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ProductsPage } from "./features/products/ProductsPage";
import { OperationsPage } from "./features/operations/OperationsPage";
import { SalesPage } from "./features/sales/SalesPage";
import { ForecastPage } from "./features/forecast/ForecastPage";
import { LoginPage } from "./features/auth/LoginPage";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { UsersAdminPage } from "./features/admin/UsersAdminPage";
import { SupplierOrdersPage } from "./features/orders/SupplierOrdersPage";
import { CreateSupplierOrderPage } from "./features/orders/CreateSupplierOrderPage";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout>
              <Navigate to="/products" replace />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products"
        element={
          <ProtectedRoute>
            <Layout>
              <ProductsPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/operations"
        element={
          <ProtectedRoute>
            <Layout>
              <OperationsPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/sales"
        element={
          <ProtectedRoute>
            <Layout>
              <SalesPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/forecast"
        element={
          <ProtectedRoute>
            <Layout>
              <ForecastPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute>
            <Layout>
              <UsersAdminPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/supplier-orders"
        element={
          <ProtectedRoute>
            <Layout>
              <SupplierOrdersPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/supplier-orders/new"
        element={
          <ProtectedRoute>
            <Layout>
              <CreateSupplierOrderPage />
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;

