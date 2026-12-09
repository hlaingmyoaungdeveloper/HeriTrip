import { redirect } from "next/navigation";
import { pageUser } from "@/lib/auth";
export default async function Account() {
  const u = await pageUser("/account");
  redirect(
    u.role === "ADMIN"
      ? "/admin/dashboard"
      : u.role === "SELLER"
        ? "/seller/dashboard"
        : "/tourist",
  );
}
