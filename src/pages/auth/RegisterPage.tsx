import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "../../components/ui";
import { useAuth } from "../../features/auth/AuthProvider";
import { authApi } from "../../features/auth/auth";
import { AuthShell } from "../../layouts/AuthShell";

const schema = z
  .object({
    name: z.string().min(2, "Enter your name."),
    email: z.string().email("Enter a valid email.").optional().or(z.literal("")),
    phone: z.string().min(7, "Enter a valid phone number.").optional().or(z.literal("")),
    password: z.string().min(8, "Password must be at least 8 characters."),
    role: z.enum(["PARTICIPANT", "VISITOR"]),
  })
  .refine((value) => value.email || value.phone, { message: "Provide an email or phone number.", path: ["email"] });
type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const navigate = useNavigate();
  const { startSession } = useAuth();
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { role: "PARTICIPANT" } });
  const registerUser = useMutation({
    mutationFn: authApi.register,
    onSuccess: async ({ token }) => {
      startSession(token);
      navigate("/home");
    },
  });
  return <AuthShell><form className="auth-card" onSubmit={form.handleSubmit((values) => registerUser.mutate({ ...values, email: values.email || undefined, phone: values.phone || undefined }))}>
    <p className="eyebrow">Sahaksh League</p><h1>Create your account.</h1><p>Join as an athlete or visitor. Provide an email or phone number. Event staff accounts are assigned by administrators.</p>
    <label>
      Name
      <input
        autoComplete="name"
        aria-invalid={Boolean(form.formState.errors.name)}
        aria-describedby={form.formState.errors.name ? "register-name-error" : undefined}
        {...form.register("name")}
      />
      {form.formState.errors.name && (
        <small id="register-name-error" className="field-error" role="alert">
          {form.formState.errors.name.message}
        </small>
      )}
    </label>
    <label>
      Email
      <input
        type="email"
        autoComplete="email"
        aria-invalid={Boolean(form.formState.errors.email)}
        aria-describedby={form.formState.errors.email ? "register-contact-error" : undefined}
        {...form.register("email")}
      />
    </label>
    <label>
      Phone
      <input
        type="tel"
        autoComplete="tel"
        aria-describedby={form.formState.errors.email ? "register-contact-error" : undefined}
        {...form.register("phone")}
      />
      {form.formState.errors.email && (
        <small id="register-contact-error" className="field-error" role="alert">
          {form.formState.errors.email.message}
        </small>
      )}
    </label>
    <label>
      Account type
      <select {...form.register("role")}>
        <option value="PARTICIPANT">Participant</option>
        <option value="VISITOR">Visitor</option>
      </select>
    </label>
    <label>
      Password
      <input
        type="password"
        autoComplete="new-password"
        aria-invalid={Boolean(form.formState.errors.password)}
        aria-describedby={form.formState.errors.password ? "register-password-error" : undefined}
        {...form.register("password")}
      />
      {form.formState.errors.password && (
        <small id="register-password-error" className="field-error" role="alert">
          {form.formState.errors.password.message}
        </small>
      )}
    </label>
    {registerUser.error && (
      <p className="field-error" role="alert">
        {(registerUser.error as { message?: string }).message ?? "Unable to create the account."}
      </p>
    )}
    <Button disabled={registerUser.isPending}>{registerUser.isPending ? "Creating account…" : "Create account"}</Button><p className="auth-link">Already registered? <Link to="/login">Sign in</Link></p>
  </form></AuthShell>;
}
