import { AuthForm } from "@/components/forms";
import { Intro } from "@/components/catalog";
import { type Query } from "@/lib/catalog";
import { safeNext } from "@/lib/next-path";
import { BackButton } from "@/components/back-button";
export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  return (
    <section className="auth-page">
      <div className="auth-split">
        <div className="auth-visual">
          <img src="/photos/bagan.webp" alt="Traditional temples at Bagan" />
          <div className="auth-visual-overlay">
            <span className="eyebrow">Discover Myanmar</span>
            <h2>Heritage, craft and stories worth sharing.</h2>
          </div>
        </div>
        <div className="auth-card">
          <BackButton fallback="/" />
          <Intro kicker="Myanmar heritage · HeriTrip" title="Welcome back">
            Continue discovering places and supporting local makers.
          </Intro>
          <AuthForm register={false} next={safeNext(await searchParams)} />
        </div>
      </div>
    </section>
  );
}
