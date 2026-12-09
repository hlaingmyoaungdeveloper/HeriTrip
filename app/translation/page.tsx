import { Translator } from "@/components/language-tools";
import { Intro } from "@/components/catalog";
export default function Translation() {
  return (
    <section className="wrap page narrow">
      <Intro
        kicker={
          process.env.AI_API_KEY ? "Travel tools" : "Demo mode · Preset phrases"
        }
        title="Translation"
      >
        Translate short travel phrases between English and Burmese.
      </Intro>
      <Translator />
    </section>
  );
}
