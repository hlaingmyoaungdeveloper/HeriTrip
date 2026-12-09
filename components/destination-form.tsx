import { ShopImage } from "./shop-image";
import type { Destination } from "@prisma/client";
import { Action, Field } from "./forms";
import { GalleryFields } from "./gallery";
export function DestinationForm({
  place: p,
  cancelLabel,
}: {
  place?: Destination;
  cancelLabel?: string;
}) {
  return (
    <Action
      path="admin/destination"
      label="Save destination"
      data={p ? { id: p.id } : {}}
      toastSuccess
      cancelLabel={cancelLabel}
    >
      <div className="grid two">
        <Field name="name" label="Destination name" value={p?.name} />
        <Field name="slug" label="URL slug" value={p?.slug} />
        <Field name="region" label="Region" value={p?.region} />
        <Field name="category" label="Category" value={p?.category} />
      </div>
      <Field name="summary" label="Short introduction" value={p?.summary} />
      <Field
        name="history"
        label="History"
        type="textarea"
        value={p?.history}
      />
      <Field
        name="culture"
        label="Cultural context"
        type="textarea"
        value={p?.culture}
      />
      <Field
        name="source"
        label="History source URL"
        type="url"
        value={p?.source}
      />
      <ShopImage label="Destination photograph" initial={p?.image ?? null} />
      <Field
        name="alt"
        label="Photo alt text"
        required={false}
        value={p?.alt}
      />
      <Field
        name="credit"
        label="Photographer and license"
        required={false}
        value={p?.credit}
      />
      <Field
        name="creditUrl"
        label="Photo attribution URL"
        required={false}
        value={p?.creditUrl}
      />
      <div className="grid two">
        <Field
          name="latitude"
          type="number"
          label="Latitude"
          required={false}
          value={p?.latitude}
        />
        <Field
          name="longitude"
          type="number"
          label="Longitude"
          required={false}
          value={p?.longitude}
        />
      </div>
      <GalleryFields initial={p?.gallery} credited />
      <Field
        name="status"
        label="Publication status"
        choices={["DRAFT", "PUBLISHED", "ARCHIVED"]}
        value={p?.status || "DRAFT"}
      />
    </Action>
  );
}
