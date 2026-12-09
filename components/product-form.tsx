"use client";
import { useState } from "react";
import type { Product } from "@prisma/client";
import { Action, Field } from "./forms";
import { GalleryFields } from "./gallery";
export function ProductForm({
  product: p,
  destinations,
}: {
  product?: Product;
  destinations: { id: string; name: string }[];
}) {
  const [image, setImage] = useState(p?.image || ""),
    [progress, setProgress] = useState(""),
    [busy, setBusy] = useState(false);
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setProgress("Uploading…");
    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: file,
        headers: { "Content-Type": file.type },
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      setImage(data.url);
      setProgress("Image ready. Save the listing to use it.");
    } catch (e) {
      setProgress(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Action
      path="seller/product"
      disabled={busy}
      label="Save listing"
      data={p ? { id: p.id, expectedStock: p.stock } : {}}
      success="Listing saved."
    >
      <Field name="name" label="Product name" value={p?.name} />
      <Field
        name="description"
        label="Description"
        type="textarea"
        value={p?.description}
      />
      <label>
        Destination
        <select name="originId" defaultValue={p?.originId || ""}>
          <option value="">Unspecified</option>
          {destinations.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      <Field name="category" label="Craft category" value={p?.category} />
      <div className="grid two">
        <Field
          name="price"
          type="number"
          label="Price in MMK"
          value={p?.price}
          min={1}
        />
        <Field
          name="stock"
          type="number"
          label="Units in stock"
          value={p?.stock ?? 0}
          min={0}
        />
      </div>
      <label>
        Product photo · JPEG, PNG or WebP, up to 5 MB
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => upload(e.target.files?.[0])}
        />
      </label>
      {progress && <small role="status">{progress}</small>}
      <label>
        Image URL (local demo fallback)
        <input
          name="image"
          value={image}
          onChange={(e) => setImage(e.target.value)}
        />
      </label>
      <fieldset disabled={busy}>
        <GalleryFields initial={p?.gallery} />
        <Field
          name="status"
          label="Listing submission"
          choices={["DRAFT", "PENDING", "ARCHIVED"]}
          value={p?.status === "ARCHIVED" ? "ARCHIVED" : "DRAFT"}
        />
      </fieldset>
      <small>
        Choose PENDING to send this version for review. Saving a draft removes
        it from the marketplace.
      </small>
    </Action>
  );
}
