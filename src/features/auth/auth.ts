import api from "../../services/api/client";
import type { AuthSession } from "../../types/api";
export const authApi = {
  login: (payload: {
    identifier?: string;
    email?: string;
    phone?: string;
    username?: string;
    password: string;
  }) =>
    api
      .post<{
        user: AuthSession["user"];
        token: string;
      }>("/auth/login", payload)
      .then((r) => r.data),
  register: (payload: {
    name: string;
    username?: string;
    age?: number;
    weight?: number;
    avatarUrl?: string;
    bio?: string;
    email?: string;
    phone?: string;
    password: string;
    role?: "PARTICIPANT" | "VISITOR";
  }) =>
    api
      .post<{
        user: AuthSession["user"];
        token: string;
      }>("/auth/register", payload)
      .then((r) => r.data),
  me: () => api.get<AuthSession>("/auth/me").then((r) => r.data),
  updateMe: (payload: {
    name?: string;
    phone?: string;
    username?: string;
    age?: number;
    weight?: number;
    avatarUrl?: string;
    bio?: string;
  }) => api.patch<AuthSession["user"]>("/users/me", payload).then((r) => r.data),
  logout: () => api.post("/auth/logout"),
};
