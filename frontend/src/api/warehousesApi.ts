import { apiClient } from "./client";

export interface Warehouse {
  id: number;
  name: string;
  code: string;
}

export async function getWarehouses(): Promise<Warehouse[]> {
  const response = await apiClient.get<Warehouse[]>("/warehouses");
  return response.data;
}
