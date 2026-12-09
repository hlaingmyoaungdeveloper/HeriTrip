"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { post } from "./forms";
import Link from "next/link";
import { LogoutModal } from "./logout-modal";

export function ProfileWorkspace({
  user,
}: {
  user: {
    name: string;
    email: string;
    role: string;
    phone: string | null;
    address: string | null;
    marketingOptIn: boolean;
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState<
    Record<string, boolean>
  >({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const body = Object.fromEntries(new FormData(event.currentTarget));
      await post("profile", {
        name: body.name,
        phone: body.phone || null,
        address: body.address || null,
        marketingOptIn: body.marketingOptIn === "on",
      });
      setMessage("Profile updated.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update profile.");
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPasswordBusy(true);
    setError("");
    setMessage("");
    const body = Object.fromEntries(new FormData(event.currentTarget));
    if (body.newPassword !== body.confirmPassword) {
      setError("New passwords must match.");
      setPasswordBusy(false);
      return;
    }
    try {
      await post("profile/password", {
        currentPassword: body.currentPassword,
        newPassword: body.newPassword,
        confirmPassword: body.confirmPassword,
      });
      form.reset();
      setVisiblePasswords({});
      setPasswordOpen(false);
      setMessage("Password updated. Please sign in again.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change password.");
    } finally {
      setPasswordBusy(false);
    }
  }

  function passwordField(
    name: "currentPassword" | "newPassword" | "confirmPassword",
    label: string,
    autoComplete: "current-password" | "new-password",
  ) {
    const visible = !!visiblePasswords[name];
    return (
      <label>
        {label}
        <span className="auth-input">
          <LockKeyhole size={18} aria-hidden="true" />
          <input
            name={name}
            type={visible ? "text" : "password"}
            required
            minLength={name === "currentPassword" ? undefined : 10}
            autoComplete={autoComplete}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() =>
              setVisiblePasswords((current) => ({
                ...current,
                [name]: !current[name],
              }))
            }
            aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span>
      </label>
    );
  }

  return (
    <div className="profile-layout">
      <aside className="profile-summary panel">
        <div className="profile-avatar" aria-hidden="true">
          {user.name.slice(0, 1).toUpperCase()}
        </div>
        <h1>{user.name}</h1>
        <p>{user.email}</p>
        <span className="pill">{user.role}</span>
      </aside>
      <div className="profile-main stack">
        <nav className="profile-links" aria-label="Account shortcuts">
          <Link href="/saved">Saved places & products</Link>
          <Link href="/orders">My orders</Link>
          <Link href="/cart">Cart</Link>
          {user.role === "SELLER" ? (
            <Link href="/seller/dashboard">Seller dashboard</Link>
          ) : user.role === "ADMIN" ? (
            <Link href="/admin/dashboard">Admin dashboard</Link>
          ) : (
            <Link href="/become-a-seller">Become a seller</Link>
          )}
        </nav>
        {(message || error) && (
          <p role={error ? "alert" : "status"} className={error ? "error" : "notice"}>
            {error || message}
          </p>
        )}
        <form className="panel form profile-form" onSubmit={saveProfile}>
          <div className="section-head">
            <div>
              <span className="eyebrow">Personal details</span>
              <h2><UserRound size={20} /> Profile information</h2>
            </div>
          </div>
          <label>
            Full name
            <input name="name" defaultValue={user.name} required maxLength={160} />
          </label>
          <label>
            Email address
            <input value={user.email} readOnly aria-describedby="email-note" />
          </label>
          <small id="email-note">Email is used for account sign-in and cannot be changed here.</small>
          <label>
            Phone number
            <input name="phone" type="tel" defaultValue={user.phone || ""} maxLength={30} />
          </label>
          <label>
            Address
            <textarea name="address" defaultValue={user.address || ""} rows={3} maxLength={300} />
          </label>
          <label className="check-control">
            <input type="checkbox" name="marketingOptIn" defaultChecked={user.marketingOptIn} />
            Receive marketplace updates and travel recommendations
          </label>
          <button type="submit" className="button" disabled={busy}>
            <Save size={16} />
            {busy ? "Saving…" : "Save profile"}
          </button>
        </form>
        <section className="panel profile-password">
          <div className="section-head">
            <div>
              <span className="eyebrow">Security</span>
              <h2><ShieldCheck size={20} /> Change password</h2>
            </div>
          </div>
          {passwordOpen ? (
            <form className="form profile-form profile-password-form" onSubmit={changePassword}>
              {passwordField("currentPassword", "Current password", "current-password")}
              {passwordField("newPassword", "New password", "new-password")}
              {passwordField("confirmPassword", "Confirm new password", "new-password")}
              <div className="form-actions">
                <button
                  type="button"
                  className="button secondary"
                  disabled={passwordBusy}
                  onClick={() => {
                    setPasswordOpen(false);
                    setVisiblePasswords({});
                    setError("");
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="button" disabled={passwordBusy}>
                  {passwordBusy ? "Updating…" : "Update password"}
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setPasswordOpen(true);
                setError("");
                setMessage("");
              }}
            >
              Change password
            </button>
          )}
        </section>
        <LogoutModal />
      </div>
    </div>
  );
}
