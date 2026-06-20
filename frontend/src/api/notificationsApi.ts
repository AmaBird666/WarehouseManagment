import { apiClient } from "./client";

export interface LowStockAlert {
  product_id: number;
  sku: string;
  name: string;
  current_stock: number;
  min_stock: number;
  message: string;
}

export async function getLowStockAlerts(): Promise<LowStockAlert[]> {
  const response = await apiClient.get<LowStockAlert[]>("/products/low-stock/alerts");
  return response.data;
}
