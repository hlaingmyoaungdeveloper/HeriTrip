"use client";
import { useRouter } from "next/navigation";
import {
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { LogoutModal } from "./logout-modal";
import { notifyCartState } from "@/lib/cart-events";
import { useLanguage } from "./language-provider";
import { loginDemo, registerDemo } from "@/lib/indexed-db";
import { useDemoAuth } from "./demo-auth-provider";

export async function post(path: string, data: unknown) {
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await r
    .json()
    .catch(() => ({ error: "The server could not complete the request." }));
  if (!r.ok) throw new Error(result.error || "Request failed.");
  return result;
}
export function Action({
  path,
  children,
  label,
  data = {},
  to,
  success = "Saved.",
  className = "form",
  quiet = false,
  disabled = false,
  confirmation,
  toastSuccess = false,
  cancelLabel,
  cancelHref,
  onCancel,
}: {
  path: string;
  children?: ReactNode;
  label: string;
  data?: Record<string, unknown>;
  to?: string;
  success?: string;
  className?: string;
  quiet?: boolean;
  disabled?: boolean;
  confirmation?: string;
  toastSuccess?: boolean;
  cancelLabel?: string;
  cancelHref?: string;
  onCancel?: () => void;
}) {
  const router = useRouter(),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState(false),
    submissionLock = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      submissionLock.current ||
      disabled ||
      (confirmation && !window.confirm(confirmation))
    )
      return;
    submissionLock.current = true;
    setBusy(true);
    setMessage("");
    const body = {
      ...data,
      ...Object.fromEntries(new FormData(event.currentTarget)),
    };
    const form = event.currentTarget;
    try {
      const result = await post(path, body);
      if (cancelLabel) {
        const details = form.closest("details");
        details?.removeAttribute("open");
        details?.querySelector("summary")?.focus();
      }
      setError(false);
      if (toastSuccess) {
        window.dispatchEvent(
          new CustomEvent("app-toast", {
            detail: { message: success, type: "success" },
          }),
        );
      } else {
        setMessage(success);
      }
      if (path === "checkout") notifyCartState([], 0);
      if (to || result.to) router.push(to || result.to);
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Request failed.");
      setError(true);
      if (path === "checkout") router.refresh();
    } finally {
      submissionLock.current = false;
      setBusy(false);
    }
  }
  return (
    <form className={className} onSubmit={submit}>
      {children}
      {cancelLabel ? (
        <div className="form-actions">
          {cancelHref ? (
            <Link className="button secondary" href={cancelHref}>
              {cancelLabel}
            </Link>
          ) : (
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={(event) => {
                const form = event.currentTarget.form;
                form?.reset();
                onCancel?.();
                const details = form?.closest("details");
                details?.removeAttribute("open");
                details?.querySelector("summary")?.focus();
              }}
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="submit"
            disabled={busy || disabled}
            className={quiet ? "button secondary" : "button"}
            aria-busy={busy}
          >
            {busy && <LoaderCircle className="button-spinner" size={16} aria-hidden="true" />}
            {label}
          </button>
        </div>
      ) : (
        <button
          type="submit"
          disabled={busy || disabled}
          className={quiet ? "button secondary" : "button"}
          aria-busy={busy}
        >
          {busy && <LoaderCircle className="button-spinner" size={16} aria-hidden="true" />}
          {label}
        </button>
      )}
      {message && (
        <span
          role={error ? "alert" : "status"}
          className={error ? "error" : "notice"}
        >
          {message}
        </span>
      )}
    </form>
  );
}
export function Field({
  name,
  label,
  type = "text",
  value = "",
  required = true,
  choices,
  min,
  max,
  placeholder,
}: {
  name: string;
  label: string;
  type?: string;
  value?: string | number | null;
  required?: boolean;
  choices?: string[];
  min?: number;
  max?: number;
  placeholder?: string;
}) {
  return (
    <label>
      {label}
      {choices ? (
        <select name={name} defaultValue={value ?? ""} required={required}>
          {choices.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea
          name={name}
          defaultValue={value ?? ""}
          required={required}
          rows={3}
          placeholder={placeholder}
        />
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={value ?? ""}
          required={required}
          min={min}
          max={max}
          step={type === "number" ? "any" : undefined}
          placeholder={placeholder}
        />
      )}
    </label>
  );
}
export function AuthForm({
  register,
  next,
}: {
  register: boolean;
  next: string;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [accountType, setType] = useState("tourist");
  const router = useRouter();
  const { t } = useLanguage();
  const demoAuth = useDemoAuth();
  const submissionLock = useRef(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submissionLock.current) return;
    submissionLock.current = true;
    setBusy(true);
    setError("");
    const body = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (register && body.confirmPassword !== body.password)
        throw Error("Passwords must match.");
      if (register) {
        await registerDemo({
          name: String(body.name),
          email: String(body.email),
          password: String(body.password),
          role: body.accountType === "seller" ? "SELLER" : "TOURIST",
        });
      }
      const user = await loginDemo(String(body.email), String(body.password));
      if (!user) throw Error("Sign-in failed. Check your email and password.");
      await demoAuth.refresh();
      const roleHome = user.role === "ADMIN" ? "/admin/dashboard" : user.role === "SELLER" ? "/seller/dashboard" : "/profile";
      router.replace(next && next !== "/profile" ? next : roleHome);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign in.");
    } finally {
      submissionLock.current = false;
      setBusy(false);
    }
  }
  return (
    <form className="form auth-form" aria-busy={busy} onSubmit={submit}>
      {register && (
        <>
          <label>
            {t("auth.accountType")}
            <select
              name="accountType"
              value={accountType}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="tourist">{t("auth.tourist")}</option>
              <option value="seller">{t("auth.sellerApplication")}</option>
            </select>
          </label>
          <Field
            name="name"
            label={accountType === "seller" ? t("auth.ownerName") : t("auth.yourName")}
          />
        </>
      )}
      <label>
        {t("auth.email")}
        <span className="auth-input">
          <Mail size={18} aria-hidden="true" />
          <input autoComplete="email" name="email" type="email" required />
        </span>
      </label>
      <label>
        {t("auth.password")}
        <span className="auth-input">
          <LockKeyhole size={18} aria-hidden="true" />
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={register ? "new-password" : "current-password"}
            required
            aria-describedby={register ? "password-hint password-strength" : undefined}
            minLength={register ? 10 : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span>
        {register && (
          <>
            <small id="password-hint">Use at least 10 characters.</small>
            <span className="password-strength" id="password-strength" aria-live="polite">
              <span className={password.length >= 10 ? "strong" : password.length >= 6 ? "medium" : ""} />
              <span className={password.length >= 10 ? "strong" : password.length >= 6 ? "medium" : ""} />
              <span className={password.length >= 10 ? "strong" : ""} />
              <small>{password ? (password.length >= 10 ? "Strong" : password.length >= 6 ? "Medium" : "Weak") : "Enter a password"}</small>
            </span>
          </>
        )}
      </label>
      {register && (
        <label>
          {t("auth.confirmPassword")}
          <span className="auth-input">
            <LockKeyhole size={18} aria-hidden="true" />
            <input
              type={showPassword ? "text" : "password"}
              name="confirmPassword"
              autoComplete="new-password"
              required
            />
          </span>
        </label>
      )}

      {register && accountType === "seller" && (
        <fieldset className="auth-shop"><legend>{t("auth.shopDetails")}</legend>
          <Field name="region" label="Region" />
          <Field name="phone" label="Phone" type="tel" />
          <Field name="shopName" label="Shop name" />
          <Field name="businessCategory" label="Business category" />
          <Field name="address" label="Business location" />
          <Field name="description" label="Shop description" type="textarea" />
          <p>Shop submissions open after administrator approval.</p>
        </fieldset>
      )}

      {error && <p role="alert" className="error">{error}</p>}
      <button
        type="submit"
        className="button"
        disabled={busy}
        aria-busy={busy}
        aria-label={
          busy
            ? register
              ? t("auth.creatingAccount")
              : t("auth.signingIn")
            : undefined
        }
      >
        {busy && <LoaderCircle className="button-spinner" size={16} aria-hidden="true" />}
        {register ? t("auth.createAccount") : t("nav.signIn")}
      </button>
      <Link
        className="text-link"
        href={
          (register ? "/sign-in" : "/register") +
          "?next=" +
          encodeURIComponent(next)
        }
      >
        {register
          ? t("auth.haveAccount")
          : t("auth.createHeriTrip")}
      </Link>
    </form>
  );
}
export function Logout() {
  return <LogoutModal label="Logout" />;
}
