import { pageUser } from "@/lib/auth";
import { Intro } from "@/components/catalog";
import { ProfileWorkspace } from "@/components/profile-workspace";
export default async function Profile() {
  const u = await pageUser("/profile");
  return (
    <section className="wrap page profile-page">
      <Intro kicker="Account" title="Your profile" />
      <ProfileWorkspace user={u} />
    </section>
  );
}
