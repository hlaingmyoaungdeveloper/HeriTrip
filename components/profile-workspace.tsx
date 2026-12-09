"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Save, ShieldCheck, UserRound } from "lucide-react";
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
      });
      form.reset();
      setMessage("Password changed.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change password.");
    } finally {
      setPasswordBusy(false);
    }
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
        <form className="panel form profile-form" onSubmit={changePassword}>
          <div className="section-head">
            <div>
              <span className="eyebrow">Security</span>
              <h2><ShieldCheck size={20} /> Change password</h2>
            </div>
          </div>
          <label>
            Current password
            <input name="currentPassword" type="password" required autoComplete="current-password" />
          </label>
          <label>
            New password
            <input name="newPassword" type="password" required minLength={10} autoComplete="new-password" />
          </label>
          <label>
            Confirm new password
            <input name="confirmPassword" type="password" required minLength={10} autoComplete="new-password" />
          </label>
          <button type="submit" className="button secondary" disabled={passwordBusy}>
            {passwordBusy ? "Changing…" : "Change password"}
          </button>
        </form>
        <LogoutModal />
      </div>
    </div>
  );
}
