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
  email: z.string().email("Enter a valid email address"),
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
        onSubmit={handleSubmit((values) => login.mutate(values))}
      >
        <p className="eyebrow">Sign in</p>
        <h1>Welcome back.</h1>
        <p>Sign in to manage your competitive event operations.</p>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            {...register("email")}
          />
          {errors.email && (
            <small id="login-email-error" className="field-error" role="alert">
              {errors.email.message}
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
          <Link to="/register">Create account</Link>
        </p>
      </form>
    </AuthShell>
  );
}
