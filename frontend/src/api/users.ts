// File: frontend/src/api/users.ts
// Thin wrappers around the user-management endpoints.
// `apiClient` is the only exported HTTP client from ./client — there is no
// bare `api` export, so always go through the shared singleton.
import { apiClient } from './client';

export interface ApproveUserParams {
  userId: string;
  role: string;
}

export const approveUser = async (userId: string, role: string) => {
  return apiClient.approveUser(userId, role);
};

export const rejectUser = async (userId: string) => {
  return apiClient.rejectUser(userId);
};

export const unlinkGoogleAccount = async () => {
  return apiClient.delete('/auth/unlink-google');
};
