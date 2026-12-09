import { Action, Field } from "./forms";
export function Moderate({
  id,
  kind,
}: {
  id: string;
  kind: "application" | "listing" | "heritage";
}) {
  return (
    <div className="admin-moderation-actions">
      <Action
        path={"admin/" + kind}
        data={{ id, status: "APPROVED" }}
        label="Approve"
        toastSuccess
      />
      <details>
        <summary className="button secondary">Reject</summary>
        <Action
          path={"admin/" + kind}
          data={{ id, status: "REJECTED" }}
          label="Reject"
          quiet
          confirmation="Reject this submission?"
          toastSuccess
        >
          <Field type="textarea" name="feedback" label="Reason for rejection" />
        </Action>
      </details>
    </div>
  );
}
