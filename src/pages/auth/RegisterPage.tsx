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
    username: z
      .string()
      .regex(/^[a-zA-Z0-9_.-]{3,30}$/, "Username must be 3–30 characters (letters, numbers, _, ., -).")
      .optional()
      .or(z.literal("")),
    age: z.coerce.number().int().min(5).max(120).optional().or(z.nan()),
    weight: z.coerce.number().min(20).max(400).optional().or(z.nan()),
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
  return <AuthShell><form className="auth-card" onSubmit={form.handleSubmit((values) => registerUser.mutate({
    name: values.name,
    username: values.username || undefined,
    age: Number.isFinite(values.age) ? values.age : undefined,
    weight: Number.isFinite(values.weight) ? values.weight : undefined,
    email: values.email || undefined,
    phone: values.phone || undefined,
    password: values.password,
    role: values.role,
  }))}>
    <p className="eyebrow">Sahaksh League</p><h1>Create your account.</h1><p>Join as an athlete or visitor, or <Link to="/join">register through an organization link/code</Link>.</p>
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
      Unique username (optional)
      <input
        autoComplete="username"
        placeholder="e.g. rohan_99"
        {...form.register("username")}
      />
      {form.formState.errors.username && (
        <small className="field-error" role="alert">
          {form.formState.errors.username.message}
        </small>
      )}
    </label>
    <div className="form-inline-two">
      <label>
        Age
        <input type="number" min={5} max={120} placeholder="24" {...form.register("age")} />
      </label>
      <label>
        Weight (kg)
        <input type="number" step="0.1" min={20} max={400} placeholder="72.5" {...form.register("weight")} />
      </label>
    </div>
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
