import { apiClient } from "./client";

export interface SupplierOrderItem {
  id?: number;
  product_id: number;
  quantity: number;
  price?: number | null;
}

export interface SupplierOrder {
  id: number;
  warehouse_id: number;
  created_by_user_id?: number | null;
  supplier_name: string;
  status: string;
  comment?: string | null;
  created_at: string;
  items: SupplierOrderItem[];
}

export interface SupplierOrderCreatePayload {
  supplier_name: string;
  status?: string;
  comment?: string;
  items: { product_id: number; quantity: number; price?: number | null }[];
}

export async function listSupplierOrders(params: { skip?: number; limit?: number } = {}): Promise<SupplierOrder[]> {
  const response = await apiClient.get<SupplierOrder[]>("/supplier-orders", { params });
  return response.data;
}

export async function createSupplierOrder(payload: SupplierOrderCreatePayload): Promise<SupplierOrder> {
  const response = await apiClient.post<SupplierOrder>("/supplier-orders", payload);
  return response.data;
}

export async function getSupplierOrder(id: number): Promise<SupplierOrder> {
  const response = await apiClient.get<SupplierOrder>(`/supplier-orders/${id}`);
  return response.data;
}

export async function deleteSupplierOrder(id: number): Promise<void> {
  await apiClient.delete(`/supplier-orders/${id}`);
}

