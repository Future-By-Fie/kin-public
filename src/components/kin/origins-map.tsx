import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildMapData, groupMarkers } from "@/lib/kin/map-data";
import { MAP_COPY } from "@/lib/kin/places";
import { ENTRY_LABEL, type OriginEntry } from "@/lib/kin/origins-store";
import { SOURCE_LABEL, type Story } from "@/lib/kin/stories-store";

const LazyMapCanvas = lazy(() =>
  import("./origins-map-canvas").then((module) => ({ default: module.OriginsMapCanvas })),
);

/** Real geographic map with locally derived markers. No geolocation or geocoding. */
export function OriginsMap({
  list,
  stories = [],
  onEdit,
  onRemove,
}: {
  list: OriginEntry[];
  stories?: Story[];
  onEdit?: (o: OriginEntry) => void;
  onRemove?: (o: OriginEntry) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string[]>([]);
  const [showJourney, setShowJourney] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const data = useMemo(() => buildMapData(list, stories), [list, stories]);
  const mappedLocationCount = groupMarkers(data.markers).length;
  const selected = data.markers.find((marker) => marker.id === selectedId) ?? null;
  const group = selectedGroup.flatMap((id) => {
    const item = data.markers.find((marker) => marker.id === id);
    return item ? [item] : [];
  });
  const selectGroup = useCallback((ids: string[]) => {
    setSelectedGroup(ids);
    setSelectedId(ids[0] ?? null);
  }, []);
  const onReady = useCallback(() => setStatus("ready"), []);
  const onError = useCallback(() => setStatus("error"), []);

  const panel = selected && (
    <section aria-label="Selected map place" className="kin-map-panel">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-muted-foreground">
            {selected.kind === "origin" ? "Your place" : selected.story.title}
          </p>
          <h2 className="font-display text-lg break-words mt-1">
            {selected.place}
            {selected.kind === "origin" &&
              selected.origin.country &&
              `, ${selected.origin.country}`}
          </h2>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Close ${selected.place} details`}
          onClick={() => {
            setSelectedId(null);
            setSelectedGroup([]);
          }}
        >
          <X />
        </Button>
      </div>

      {group.length > 1 && (
        <div
          className="kin-map-group"
          role="group"
          aria-label="Entries at this approximate location"
        >
          {group.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={item.id === selected.id}
              onClick={() => setSelectedId(item.id)}
            >
              {item.kind === "origin" ? "Your place" : item.story.title}: {item.place}
            </button>
          ))}
        </div>
      )}

      {selected.kind === "origin" ? (
        <>
          {selected.origin.era && (
            <p className="mt-2 text-xs text-muted-foreground">{selected.origin.era}</p>
          )}
          {selected.origin.story && (
            <p className="mt-3 text-sm whitespace-pre-wrap">{selected.origin.story}</p>
          )}
          <span
            className={`mt-3 inline-block rounded-full border px-2 py-0.5 text-[11px] ${selected.origin.provenance === "documented" ? "border-signal/40 text-signal" : "border-border text-muted-foreground"}`}
          >
            {ENTRY_LABEL[selected.origin.provenance]}
          </span>
          {(onEdit || onRemove) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {onEdit && (
                <Button variant="outline" size="sm" onClick={() => onEdit(selected.origin)}>
                  <Pencil /> Edit
                </Button>
              )}
              {onRemove && (
                <Button variant="ghost" size="sm" onClick={() => onRemove(selected.origin)}>
                  <Trash2 /> Remove
                </Button>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <p className="mt-2 text-sm">
            {selected.step.from || selected.step.to}
            {selected.step.from && selected.step.to && selected.step.from !== selected.step.to
              ? ` → ${selected.step.to}`
              : ""}
          </p>
          {selected.step.when && (
            <p className="mt-1 text-xs text-muted-foreground">{selected.step.when}</p>
          )}
          {selected.step.note && (
            <p className="mt-3 text-sm whitespace-pre-wrap">{selected.step.note}</p>
          )}
          <span className="mt-3 inline-block rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
            {SOURCE_LABEL[selected.step.source]}
          </span>
          <p className="mt-2 text-[11px] text-muted-foreground">Your words. Not verified by KIN.</p>
        </>
      )}
    </section>
  );

  return (
    <div className="mt-6">
      <figure className="kin-map rounded-2xl border border-border overflow-hidden">
        <div className="map-heading">
          <figcaption className="eyebrow">Your origin map</figcaption>
          <span>
            {mappedLocationCount} approximate mapped{" "}
            {mappedLocationCount === 1 ? "location" : "locations"}
          </span>
        </div>
        <div className="kin-map-stage">
          {status !== "error" && (
            <ClientOnly fallback={<div className="kin-map-canvas" aria-hidden="true" />}>
              <Suspense fallback={<div className="kin-map-canvas" aria-hidden="true" />}>
                <LazyMapCanvas
                  key={attempt}
                  markers={data.markers}
                  storyLegs={data.storyLegs}
                  journeyCoordinates={data.journeyCoordinates}
                  showJourney={showJourney}
                  selectedId={selectedId}
                  onSelectGroup={selectGroup}
                  onReady={onReady}
                  onError={onError}
                />
              </Suspense>
            </ClientOnly>
          )}
          {status === "loading" && (
            <div className="kin-map-status" role="status">
              Loading the world map…
            </div>
          )}
          {status === "ready" && data.markers.length === 0 && data.unmapped.length === 0 && (
            <div className="kin-map-empty" role="status">
              <p>Add your first place</p>
              <span>Your origins stay in this browser.</span>
            </div>
          )}
          {status === "ready" && panel}
          {status === "error" && (
            <div className="kin-map-status kin-map-error" role="alert">
              <p>Map couldn’t load.</p>
              <span>Your saved places and stories are unaffected.</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setStatus("loading");
                  setAttempt((n) => n + 1);
                }}
              >
                Retry map
              </Button>
            </div>
          )}
        </div>
      </figure>

      {status === "error" && (
        <div className="kin-map-fallback" aria-label="Saved map entries">
          {list.map((origin) => (
            <div key={origin.id}>
              <span>
                {origin.place}
                {origin.country ? `, ${origin.country}` : ""}
              </span>
              {onEdit && (
                <Button variant="ghost" size="sm" onClick={() => onEdit(origin)}>
                  Edit
                </Button>
              )}
              {onRemove && (
                <Button variant="ghost" size="sm" onClick={() => onRemove(origin)}>
                  Remove
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <i className="legend-dot bg-primary" /> Your places
        </span>
        {stories.length > 0 && (
          <span className="flex items-center gap-1.5">
            <i className="legend-dot bg-signal" /> Family / story places
          </span>
        )}
        {data.storyLegs.length > 0 && <span>Lines: your story steps</span>}
        {data.journeyCoordinates.length > 1 && (
          <label className="flex min-h-8 items-center gap-2 ml-auto cursor-pointer">
            <input
              type="checkbox"
              checked={showJourney}
              onChange={(event) => setShowJourney(event.target.checked)}
            />
            Show as a journey
          </label>
        )}
      </div>
      <div className="mt-1 space-y-1 text-[11px] leading-relaxed text-muted-foreground">
        <p>{MAP_COPY.note}</p>
        {data.storyLegs.length > 0 && (
          <p>Lines follow only your story steps. Not a verified route.</p>
        )}
        {showJourney && data.journeyCoordinates.length > 1 && <p>Era line: {MAP_COPY.journey}.</p>}
      </div>

      {data.unmapped.length > 0 && (
        <p className="text-xs text-muted-foreground mt-3">
          {MAP_COPY.unmapped}: {data.unmapped.join(", ")}
        </p>
      )}
    </div>
  );
}
