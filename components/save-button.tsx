"use client";

import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { post } from "./forms";

export function SaveButton({
  productId,
  initialSaved,
  signedIn = true,
}: {
  productId: string;
  initialSaved: boolean;
  signedIn?: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const router = useRouter();

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      await post("product-favorite", { productId, save: !saved });
      setSaved((value) => !value);
      router.refresh();
      setNotice(saved ? "Removed from saved products." : "Saved to your wishlist.");
      window.setTimeout(() => setNotice(""), 2500);
      window.dispatchEvent(
        new CustomEvent("wishlist-change", { detail: { productId, saved: !saved } }),
      );
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save this product.");
      window.setTimeout(() => setNotice(""), 3000);
    } finally {
      setBusy(false);
    }
  }

  if (!signedIn)
    return (
      <Link
        className="save-button"
        href={"/sign-in?next=" + encodeURIComponent("/marketplace/" + productId)}
        aria-label="Sign in to save product"
      >
        <Heart size={19} />
      </Link>
    );

  return (
    <div className="save-control">
      <button
        type="button"
        className={saved ? "save-button saved" : "save-button"}
        onClick={toggle}
        disabled={busy}
        aria-label={saved ? "Remove from saved products" : "Save product"}
        aria-pressed={saved}
      >
        <Heart size={19} fill={saved ? "currentColor" : "none"} />
      </button>
      {notice && <span className="toast compact-toast" role="status">{notice}</span>}
    </div>
  );
}
