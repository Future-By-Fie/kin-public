import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/kin/queries";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Discover where you come from",
      "KIN is a visual origin discovery concept: map your origin places and migration stories. DNA is optional and future. Synthetic demo data.",
    ),
  component: Index,
});

/** Illustrative points only — synthetic, labelled demo. */
const DEMO_POINTS = [
  { x: 52, y: 22 },
  { x: 49, y: 28 },
  { x: 58, y: 34 },
  { x: 30, y: 30 },
];

export const PILLARS = [
  {
    name: "Origins",
    tag: "Start here",
    text: "The places, memories and family stories that shape where you come from.",
  },
  {
    name: "DNA",
    tag: "Optional · future",
    text: "Could one day enrich your origins. No provider is connected.",
  },
  {
    name: "Connect",
    tag: "Secondary",
    text: "An optional, consent-first way to meet people. Nearby never means related.",
  },
];

function Index() {
  return (
    <div className="intro journey-landing page-enter">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-6 py-6 md:px-12">
        <span className="demo-label min-w-0 text-muted-foreground">
          Origins · Stories · Belonging
        </span>
        <span className="demo-label text-primary">v0.2 / demo</span>
      </header>
      <main className="intro-content">
        <h1 className="kin-wordmark intro-title">KIN</h1>
        <p className="eyebrow text-primary mb-4">Discovery before identity.</p>
        <h2 className="intro-heading">
          Discover where you come from.
          <br />
          <span className="text-primary">Connect with where you belong.</span>
        </h2>
        <p className="intro-support">
          Begin with a place. A memory. A story passed down. Your origins come first; connecting is
          your choice.
        </p>
        <Button asChild variant="kin" size="cta" className="mt-7 w-full max-w-[300px]">
          <Link to="/welcome">
            Start with My Origins <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button asChild variant="ghost" className="mt-2 text-muted-foreground">
          <Link to="/how-it-works">
            How it works <ArrowRight size={14} aria-hidden />
          </Link>
        </Button>
        <figure className="mt-8 w-full max-w-[340px]">
          <svg
            viewBox="0 0 100 50"
            className="origins-map w-full rounded-lg border border-border"
            aria-hidden="true"
          >
            {Array.from({ length: 9 }, (_, i) => (
              <line key={`v${i}`} className="map-grid" x1={i * 12.5} y1={0} x2={i * 12.5} y2={50} />
            ))}
            {Array.from({ length: 5 }, (_, i) => (
              <line
                key={`h${i}`}
                className="map-grid"
                x1={0}
                y1={i * 12.5}
                x2={100}
                y2={i * 12.5}
              />
            ))}
            {DEMO_POINTS.map((p, i) => (
              <g key={i} className="map-point">
                <circle className="map-halo" cx={p.x} cy={p.y} r={2.4} />
                <circle className="map-dot" cx={p.x} cy={p.y} r={0.9} />
              </g>
            ))}
          </svg>
          <figcaption className="mt-2 text-[11px] text-muted-foreground">
            Synthetic demo illustration · Not your ancestry
          </figcaption>
        </figure>
        <ul className="journey-pillars mt-8 grid gap-5 w-full max-w-[760px] text-left md:grid-cols-3">
          {PILLARS.map((p) => (
            <li key={p.name} className="min-w-0 border-t border-border pt-4">
              <p className="text-sm font-medium">
                {p.name} <span className="text-[10px] text-muted-foreground ml-1">{p.tag}</span>
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground mt-2">{p.text}</p>
            </li>
          ))}
        </ul>
      </main>
      <footer className="intro-foot">
        <p className="flex flex-wrap justify-center gap-2 items-center">
          <ShieldCheck size={12} aria-hidden />
          18+ only <span>·</span> Private by design <span>·</span> Synthetic demo data
        </p>
        <p className="mt-3 text-[9px]">
          A prototype. No DNA analysis, location tracking or verification of relatives.
        </p>
      </footer>
    </div>
  );
}
