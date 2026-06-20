import { apiClient } from "./client";

export interface Sale {
  id: number;
  product_id: number;
  quantity: number;
  price: number;
  sale_date: string;
  customer?: string | null;
  document_number?: string | null;
  comment?: string | null;
  created_at: string;
}

export interface SaleCreatePayload {
  product_id: number;
  quantity: number;
  price: number;
  sale_date?: string;
  customer?: string;
  document_number?: string;
  comment?: string;
}

export interface SaleFilters {
  skip?: number;
  limit?: number;
  product_id?: number;
  date_from?: string;
  date_to?: string;
}

export async function getSales(filters: SaleFilters = {}): Promise<Sale[]> {
  const response = await apiClient.get<Sale[]>("/sales", {
    params: filters
  });
  return response.data;
}

export async function createSale(payload: SaleCreatePayload): Promise<Sale> {
  const response = await apiClient.post<Sale>("/sales", payload);
  return response.data;
}

