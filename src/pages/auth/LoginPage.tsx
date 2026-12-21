import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { LockKeyhole } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "../../components/ui";
import { authApi } from "../../features/auth/auth";
import { useAuth } from "../../features/auth/AuthProvider";
import { AuthShell } from "../../layouts/AuthShell";
const schema = z.object({
  identifier: z.string().min(2, "Enter your email, phone, or username"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
type FormValues = z.infer<typeof schema>;
export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { startSession } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });
  const login = useMutation({
    mutationFn: authApi.login,
    onSuccess: ({ token }) => {
      startSession(token);
      navigate(
        (location.state as { from?: { pathname?: string } } | null)?.from
          ?.pathname ?? "/home",
        { replace: true },
      );
    },
  });
  return (
    <AuthShell>
      <form
        className="auth-card"
        onSubmit={handleSubmit((values) =>
          login.mutate({ identifier: values.identifier.trim(), password: values.password }),
        )}
      >
        <p className="eyebrow">Sign in</p>
        <h1>Welcome back to your fitness community.</h1>
        <p>Sign in with your email, phone number, or unique username.</p>
        <label>
          Email, phone, or username
          <input
            type="text"
            autoComplete="username"
            aria-invalid={Boolean(errors.identifier)}
            aria-describedby={errors.identifier ? "login-identifier-error" : undefined}
            {...register("identifier")}
          />
          {errors.identifier && (
            <small id="login-identifier-error" className="field-error" role="alert">
              {errors.identifier.message}
            </small>
          )}
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "login-password-error" : undefined}
            {...register("password")}
          />
          {errors.password && (
            <small id="login-password-error" className="field-error" role="alert">
              {errors.password.message}
            </small>
          )}
        </label>
        {login.error && (
          <p className="field-error" role="alert">
            {(login.error as { message: string }).message}
          </p>
        )}
        <Button disabled={login.isPending}>
          {login.isPending ? (
            "Signing in…"
          ) : (
            <>
              <LockKeyhole size={16} aria-hidden="true" /> Sign in
            </>
          )}
        </Button>
        <p className="auth-link">
          <Link to="/forgot-password">Forgot password?</Link> ·{" "}
          <Link to="/join">Join via gym code</Link>
        </p>
      </form>
    </AuthShell>
  );
}
