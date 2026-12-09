import { Action, Field } from "./forms";
export function Moderate({
  id,
  kind,
}: {
  id: string;
  kind: "application" | "listing" | "heritage";
}) {
  return (
    <div className="stack">
      <Action
        path={"admin/" + kind}
        data={{ id, status: "APPROVED" }}
        label="Approve"
      />
      <details>
        <summary>Reject with feedback</summary>
        <Action
          path={"admin/" + kind}
          data={{ id, status: "REJECTED" }}
          label="Reject"
          quiet
        >
          <Field type="textarea" name="feedback" label="Reason for rejection" />
        </Action>
      </details>
    </div>
  );
}
