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
      label={p ? "Save changes" : "Create product"}
      data={p ? { id: p.id, expectedStock: p.stock } : {}}
      success={p ? "Product updated." : "Product created."}
      cancelLabel="Cancel"
      onCancel={() => {
        setImage(p?.image || "");
        setProgress("");
      }}
      toastSuccess
      className="form seller-product-form"
    >
      <section className="seller-form-section">
        <h3>Product information</h3>
        <Field
          name="name"
          label="Product name"
          value={p?.name}
          placeholder="e.g. Handwoven cotton scarf"
        />
        <Field
          name="description"
          label="Description"
          type="textarea"
          value={p?.description}
          placeholder="Describe the materials, process, and story"
        />
      </section>
      <section className="seller-form-section">
        <h3>Pricing and stock</h3>
        <div className="grid two">
          <Field
            name="price"
            type="number"
            label="Price in MMK"
            value={p?.price}
            min={1}
            placeholder="Enter price in MMK"
          />
          <Field
            name="stock"
            type="number"
            label="Units in stock"
            value={p?.stock ?? 0}
            min={0}
            placeholder="Enter quantity"
          />
        </div>
      </section>
      <section className="seller-form-section">
        <h3>Category and location</h3>
        <div className="grid two">
          <Field
            name="category"
            label="Craft category"
            value={p?.category}
            placeholder="e.g. Textiles"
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
        </div>
      </section>
      <section className="seller-form-section">
        <h3>Product images</h3>
        <label>
          Upload product photo · JPEG, PNG or WebP, up to 5 MB
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => upload(e.target.files?.[0])}
          />
        </label>
        {image && (
          <img
            className="seller-product-image-preview"
            src={image}
            alt="Product image preview"
          />
        )}
        {progress && (
          <small role="status" aria-live="polite">
            {progress}
          </small>
        )}
        <label>
          Image URL
          <input
            name="image"
            value={image}
            onChange={(e) => setImage(e.target.value)}
          />
        </label>
      </section>
      <section className="seller-form-section">
        <h3>Listing status</h3>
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
      </section>
    </Action>
  );
}
