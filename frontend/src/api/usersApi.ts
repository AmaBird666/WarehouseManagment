import { apiClient } from "./client";
import { User } from "./authApi";

export async function getUsers(params: { skip?: number; limit?: number } = {}): Promise<User[]> {
  const response = await apiClient.get<User[]>("/users", { params });
  return response.data;
}

export async function updateUserRole(userId: number, role: string): Promise<User> {
  const response = await apiClient.patch<User>(`/users/${userId}/role`, { role });
  return response.data;
}

export async function deleteUser(userId: number): Promise<void> {
  await apiClient.delete(`/users/${userId}`);
}

export async function createUser(payload: {
  username: string;
  password: string;
  full_name?: string;
  role: string;
}): Promise<User> {
  const response = await apiClient.post<User>("/users", payload);
  return response.data;
}

