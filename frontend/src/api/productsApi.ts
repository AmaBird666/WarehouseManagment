import { apiClient } from "./client";

export interface Product {
  id: number;
  warehouse_id: number;
  sku: string;
  name: string;
  category?: string | null;
  unit: string;
  current_stock: number;
  min_stock: number;
  location?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductCreatePayload {
  sku: string;
  name: string;
  category?: string;
  unit?: string;
  current_stock?: number;
  min_stock?: number;
  location?: string;
}

export interface ProductUpdatePayload {
  name?: string;
  category?: string;
  unit?: string;
  current_stock?: number;
  min_stock?: number;
  location?: string;
}

export async function getProducts(search?: string): Promise<Product[]> {
  const params: Record<string, string | number> = {};
  if (search) {
    params.search = search;
  }
  const response = await apiClient.get<Product[]>("/products", { params });
  return response.data;
}

export async function createProduct(payload: ProductCreatePayload): Promise<Product> {
  const response = await apiClient.post<Product>("/products", payload);
  return response.data;
}

export async function updateProduct(
  id: number,
  payload: ProductUpdatePayload
): Promise<Product> {
  const response = await apiClient.put<Product>(`/products/${id}`, payload);
  return response.data;
}

export async function deleteProduct(id: number): Promise<void> {
  await apiClient.delete(`/products/${id}`);
}

