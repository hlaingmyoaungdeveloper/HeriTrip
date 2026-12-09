"use client";
import Link from "next/link";
import { useState } from "react";
import {
  Compass,
  ShoppingBag,
  MapPin,
  ChevronLeft,
  ChevronRight,
  MoveUpRight,
} from "lucide-react";
import { optimizedImageSource } from "@/lib/images";
type Slide = {
  name: string;
  slug: string;
  region: string;
  image: string | null;
  alt: string | null;
};
export function Hero({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0),
    current = slides[index % (slides.length || 1)];
  return (
    <section className="hero">
      {current?.image ? (
        <img
          className="hero-photo"
          src={optimizedImageSource(current.image)}
          alt={current.alt || current.name}
          fetchPriority="high"
        />
      ) : (
        <span className="photo-label">Heritage photo coming soon</span>
      )}
      <div className="hero-tone" />
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span />
            Myanmar travel & crafts
          </div>
          <h1>
            Discover the soul
            <br />
            of <em>Myanmar.</em>
          </h1>
          <p>
            Explore sacred places, meet local makers, and discover the stories
            behind Myanmar’s living heritage.
          </p>
          <div className="row">
            <Link className="button gold" href="/explore">
              <Compass size={17} />
              Explore places
            </Link>
            <Link className="button glass" href="/marketplace">
              <ShoppingBag size={17} />
              Shop handicrafts
            </Link>
          </div>
        </div>
        {current && (
          <div className="hero-controls">
            <Link href={"/explore/" + current.slug}>
              <MapPin size={15} />
              {current.name}, Myanmar <MoveUpRight size={13} />
            </Link>
            {slides.length > 1 && (
              <div className="slide-controls">
                <button
                  aria-label="Previous destination photograph"
                  onClick={() =>
                    setIndex((index + slides.length - 1) % slides.length)
                  }
                >
                  <ChevronLeft size={16} />
                </button>
                <span>
                  {String(index + 1).padStart(2, "0")} /{" "}
                  {String(slides.length).padStart(2, "0")}
                </span>
                <button
                  aria-label="Next destination photograph"
                  onClick={() => setIndex((index + 1) % slides.length)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
