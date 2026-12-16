"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { resetPageViewTracking } from "@/components/layout/page-view-tracker";
import { ApiError, api } from "@/lib/api";
import { trackEvent } from "@/lib/tracker";
import type { User } from "@/lib/types";
import { validateRegister, type FieldErrors, type RegisterValues } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Field = keyof RegisterValues;

export function RegisterForm() {
  const router = useRouter();
  const [values, setValues] = useState<RegisterValues>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(
    () => () => {
      setValues({ name: "", email: "", password: "", confirmPassword: "" });
      setErrors({});
      setFormError(null);
      setShowPassword(false);
      setSubmitting(false);
    },
    [],
  );

  function update(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
    if (formError) setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validateRegister(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstField = Object.keys(nextErrors)[0];
      document.getElementById(`register-${firstField}`)?.focus();
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await api.post<User>("/auth/register", {
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      trackEvent("user_registered");
      resetPageViewTracking();
      router.replace("/tasks");
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 409) setFormError("An account with this email already exists.");
        else if (error.status === 429) setFormError("Too many attempts. Wait a minute and try again.");
        else setFormError(error.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function fieldError(id: string, message?: string) {
    if (!message) return null;
    return (
      <p id={id} className="flex items-start gap-1.5 text-sm text-danger">
        <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {message}
      </p>
    );
  }

  return (
    <section aria-labelledby="register-heading" className="space-y-6">
      <div className="space-y-2">
        <h1
          id="register-heading"
          className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-ink"
        >
          Create your account
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          Join as a member and start turning plans into a clear list of work.
        </p>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="space-y-5 rounded-sheet border border-line bg-surface p-5 shadow-raised sm:p-7"
      >
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-control border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm text-danger"
          >
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="register-name" className="block text-sm font-medium text-ink">
            Name
          </label>
          <Input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            value={values.name}
            onChange={(event) => update("name", event.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "register-name-error" : undefined}
            required
          />
          {fieldError("register-name-error", errors.name)}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className="block text-sm font-medium text-ink">
            Email
          </label>
          <Input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            value={values.email}
            onChange={(event) => update("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "register-email-error" : undefined}
            required
          />
          {fieldError("register-email-error", errors.email)}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-password" className="block text-sm font-medium text-ink">
            Password
          </label>
          <div className="relative">
            <Input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={values.password}
              onChange={(event) => update("password", event.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "register-password-error" : "register-password-hint"
              }
              className="pr-12"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-control text-muted transition-colors hover:text-ink"
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" className="size-4" />
              ) : (
                <Eye aria-hidden="true" className="size-4" />
              )}
            </button>
          </div>
          {errors.password ? (
            fieldError("register-password-error", errors.password)
          ) : (
            <p id="register-password-hint" className="text-xs leading-relaxed text-muted">
              Use 8 to 128 characters. A short passphrase works well.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-confirmPassword" className="block text-sm font-medium text-ink">
            Confirm password
          </label>
          <Input
            id="register-confirmPassword"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={values.confirmPassword}
            onChange={(event) => update("confirmPassword", event.target.value)}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={
              errors.confirmPassword ? "register-confirmPassword-error" : undefined
            }
            required
          />
          {fieldError("register-confirmPassword-error", errors.confirmPassword)}
        </div>

        <Button type="submit" className="w-full" loading={submitting}>
          Create account
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center font-medium text-accent underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </section>
  );
}
