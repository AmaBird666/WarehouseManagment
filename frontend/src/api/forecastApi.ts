import { apiClient } from "./client";

export interface ForecastPoint {
  date: string;
  expected_quantity: number;
}

export interface ProductForecast {
  product_id: number;
  days: number;
  window_days?: number;
  average_daily_outbound: number;
  total_expected: number;
  points: ForecastPoint[];
}

export interface ForecastHistoryItem {
  id: number;
  warehouse_id: number;
  product_id: number;
  user_id?: number | null;
  days: number;
  window_days: number;
  average_daily_outbound: number;
  total_expected: number;
  created_at: string;
}

export interface ForecastHistoryDetail extends ForecastHistoryItem {
  points: ForecastPoint[];
}

export async function getProductForecast(
  productId: number,
  days = 30,
  windowDays = 14
): Promise<ProductForecast> {
  const response = await apiClient.get<ProductForecast>(`/forecast/product/${productId}`, {
    params: { days, window_days: windowDays }
  });
  return response.data;
}

export async function listForecastHistory(params: {
  skip?: number;
  limit?: number;
  product_id?: number;
} = {}): Promise<ForecastHistoryItem[]> {
  const response = await apiClient.get<ForecastHistoryItem[]>("/forecast/history", { params });
  return response.data;
}

export async function getForecastHistoryItem(id: number): Promise<ForecastHistoryDetail> {
  const response = await apiClient.get<ForecastHistoryDetail>(`/forecast/history/${id}`);
  return response.data;
}

