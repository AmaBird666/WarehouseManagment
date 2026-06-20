import { apiClient } from "./client";

export type OperationType = "inbound" | "outbound" | "inventory";

export interface Operation {
  id: number;
  product_id: number;
  operation_type: OperationType;
  quantity: number;
  operation_date: string;
  document_number?: string | null;
  comment?: string | null;
  created_at: string;
}

export interface OperationCreatePayload {
  product_id: number;
  quantity: number;
  operation_date?: string;
  document_number?: string;
  comment?: string;
}

export interface OperationFilters {
  product_id?: number;
  operation_type?: OperationType;
  date_from?: string;
  date_to?: string;
}

export async function getOperations(filters: OperationFilters = {}): Promise<Operation[]> {
  const response = await apiClient.get<Operation[]>("/operations", {
    params: filters
  });
  return response.data;
}

export async function createInbound(payload: OperationCreatePayload): Promise<Operation> {
  const response = await apiClient.post<Operation>("/operations/inbound", payload);
  return response.data;
}

export async function createOutbound(payload: OperationCreatePayload): Promise<Operation> {
  const response = await apiClient.post<Operation>("/operations/outbound", payload);
  return response.data;
}

export async function createInventory(payload: OperationCreatePayload): Promise<Operation> {
  const response = await apiClient.post<Operation>("/operations/inventory", payload);
  return response.data;
}

