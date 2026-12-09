import { AuthForm } from "@/components/forms";
import { Intro } from "@/components/catalog";
import { safeNext } from "@/lib/next-path";
import type { Query } from "@/lib/catalog";
import { BackButton } from "@/components/back-button";
export default async function Register({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  return (
    <section className="auth-page">
      <div className="auth-split auth-split-register">
        <div className="auth-visual">
          <img src="/photos/bagan.webp" alt="Traditional temples at Bagan" />
          <div className="auth-visual-overlay">
            <span className="eyebrow">Join HeriTrip</span>
            <h2>Support makers and preserve Myanmar heritage.</h2>
          </div>
        </div>
        <div className="auth-card auth-register">
          <BackButton fallback="/sign-in" />
          <Intro kicker="Discover · Save · Support" title="Create an account">
            Save heritage places and order from local makers.
          </Intro>
          <AuthForm register next={safeNext(await searchParams)} />
        </div>
      </div>
    </section>
  );
}
