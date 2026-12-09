import { db } from "@/lib/db";
import { GuideChat } from "@/components/language-tools";
import { Intro } from "@/components/catalog";
import { guideQuestion } from "@/lib/phrases";
export default async function Guide() {
  const places = await db.destination.findMany({
    where: { status: "PUBLISHED" },
    select: { name: true },
    orderBy: { id: "asc" },
    take: 3,
  });
  return (
    <section className="wrap page narrow">
      <Intro
        kicker={
          process.env.AI_API_KEY
            ? "Destination field notes"
            : "Demo mode · Preset questions"
        }
        title="AI Guide"
      >
        Ask about the history and culture of published HeriTrip destinations.
        Current travel conditions, fees and hours are unavailable.
      </Intro>
      <GuideChat questions={places.map((p) => guideQuestion(p.name))} />
    </section>
  );
}
