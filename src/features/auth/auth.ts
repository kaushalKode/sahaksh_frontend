import api from "../../services/api/client";
import type { AuthSession } from "../../types/api";
export const authApi = {
  checkUsernameAvailability: (username: string) =>
    api.get<{ username: string; available: boolean }>("/auth/username-availability", { params: { username } }).then((r) => r.data),
  requestEmailCode: (email: string) =>
    api.post<{ verificationId: string; expiresAt: string }>("/auth/email/request-code", { email }).then((r) => r.data),
  verifyEmailCode: (payload: { verificationId: string; code: string }) =>
    api.post<{ verified: boolean; verificationId: string; email: string }>("/auth/email/verify-code", payload).then((r) => r.data),
  requestWhatsappOtp: (phone: string) =>
    api.post<{ verificationId: string; expiresAt: string }>("/auth/whatsapp/request-otp", { phone }).then((r) => r.data),
  verifyWhatsappOtp: (payload: { verificationId: string; code: string }) =>
    api.post<{ verified: boolean; verificationId: string; phone: string }>("/auth/whatsapp/verify-otp", payload).then((r) => r.data),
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
    facebookUrl?: string;
    instagramUrl?: string;
    whatsappNumber?: string;
    email?: string;
    phone?: string;
    phoneVerificationId?: string;
    emailVerificationId?: string;
    password: string;
    role?: "PARTICIPANT" | "VISITOR";
    registrationSource?: "SELF" | "GYM" | "USER_REFERRAL";
    gymCode?: string;
    referralCode?: string;
    fitnessIndustryRelated?: boolean;
    fitnessIndustryRole?: "GYM_OWNER" | "TRAINER" | "COACH" | "OTHER";
  }) =>
    api
      .post<{
        user: AuthSession["user"];
        referral: { code: string; link: string };
        token: string;
      }>("/auth/register", payload)
      .then((r) => r.data),
  myReferrals: (params: { limit?: number; offset?: number } = {}) =>
    api.get<import("../../types/api").UserReferralsResponse>("/users/me/referrals", { params }).then((r) => r.data),
  me: () => api.get<AuthSession>("/auth/me").then((r) => r.data),
  updateMe: (payload: {
    name?: string;
    phone?: string;
    username?: string;
    age?: number;
    weight?: number;
    avatarUrl?: string;
    bio?: string;
    facebookUrl?: string;
    instagramUrl?: string;
    whatsappNumber?: string;
  }) => api.patch<AuthSession["user"]>("/users/me", payload).then((r) => r.data),
  changePassword: (payload: { currentPassword: string; newPassword: string; confirmPassword: string }) =>
    api.patch<{ status: string }>("/users/me/password", payload).then((r) => r.data),
  logout: () => api.post("/auth/logout"),
};
