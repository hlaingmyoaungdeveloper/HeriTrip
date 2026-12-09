import { pageUser } from "@/lib/auth";
import { Action, Field } from "@/components/forms";
export default async function Settings() {
  const u = await pageUser("/admin/settings", "ADMIN");
  return (
    <section className="wrap page stack">
      <h1>Account settings</h1>
      <p>{u.email}</p>
      <Action
        path="profile"
        label="Save settings"
        className="panel form"
        toastSuccess
      >
        <Field name="name" label="Display name" value={u.name} />
      </Action>
    </section>
  );
}
