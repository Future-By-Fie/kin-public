import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin, LockKeyhole } from "lucide-react";
import type { KinMatch } from "@/lib/kin/types";
export function MatchCard({ match, featured = false }: { match: KinMatch; featured?: boolean }) {
  return (
    <Link
      to="/match/$id"
      params={{ id: match.id }}
      className={`match-card ${featured ? "featured" : ""}`}
    >
      <div className="grid grid-cols-[42px_minmax(0,1fr)_auto] items-center gap-3">
        <span className="match-symbol">
          <MapPin size={22} />
        </span>
        <div className="min-w-0">
          <h3 className="font-medium text-sm">Shared origin: {match.sharedOrigin}</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Synthetic profile <span className="mx-1">·</span> Identity private
          </p>
        </div>
        <ArrowUpRight size={18} className="text-muted-foreground shrink-0" />
      </div>
      <p className="mt-4 text-xs text-muted-foreground flex items-center gap-1.5">
        <LockKeyhole size={14} className="shrink-0" />
        Shared origin does not mean related
      </p>
    </Link>
  );
}
