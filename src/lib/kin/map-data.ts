import { journey, locate, type KnownPlace } from "./places";
import type { OriginEntry } from "./origins-store";
import type { Story, StorySource, StoryStep } from "./stories-store";

/** Longitude/latitude in the order expected by MapLibre. */
export type MapCoordinates = [number, number];

interface MarkerBase {
  id: string;
  place: string;
  coordinates: MapCoordinates;
}

export interface OriginMapMarker extends MarkerBase {
  kind: "origin";
  origin: OriginEntry;
}

export interface StoryMapMarker extends MarkerBase {
  kind: "story";
  story: Story;
  step: StoryStep;
  endpoint: "from" | "to";
}

export type KinMapMarker = OriginMapMarker | StoryMapMarker;

export interface KinMarkerGroup {
  key: string;
  coordinates: MapCoordinates;
  items: KinMapMarker[];
}

export interface StoryMapLeg {
  id: string;
  source: StorySource;
  coordinates: [MapCoordinates, MapCoordinates];
}

export interface KinMapData {
  markers: KinMapMarker[];
  storyLegs: StoryMapLeg[];
  journeyCoordinates: MapCoordinates[];
  unmapped: string[];
}

const coordinates = (place: KnownPlace): MapCoordinates => [place.lon, place.lat];

/**
 * Convert only explicitly stored origins/story steps into map features.
 * Unknown names stay unmapped: this adapter never geocodes or guesses.
 */
export function buildMapData(list: OriginEntry[], stories: Story[] = []): KinMapData {
  const markers: KinMapMarker[] = [];
  const storyLegs: StoryMapLeg[] = [];
  const unmapped = new Set<string>();

  for (const origin of list) {
    const at = locate(origin.place, origin.country);
    if (!at) {
      unmapped.add(origin.place);
      continue;
    }
    markers.push({
      kind: "origin",
      id: `origin:${origin.id}`,
      place: origin.place,
      origin,
      coordinates: coordinates(at),
    });
  }

  for (const story of stories) {
    for (const step of story.steps) {
      for (const endpoint of ["from", "to"] as const) {
        const place = step[endpoint];
        if (!place || (endpoint === "to" && step.to === step.from)) continue;
        const at = locate(place);
        if (!at) {
          unmapped.add(place);
          continue;
        }
        markers.push({
          kind: "story",
          id: `story:${story.id}:${step.id}:${endpoint}`,
          place,
          story,
          step,
          endpoint,
          coordinates: coordinates(at),
        });
      }

      const from = locate(step.from);
      const to = locate(step.to);
      if (from && to && from !== to) {
        storyLegs.push({
          id: `${story.id}:${step.id}`,
          source: step.source,
          coordinates: [coordinates(from), coordinates(to)],
        });
      }
    }
  }

  return {
    markers,
    storyLegs,
    journeyCoordinates: journey(list).map(({ at }) => coordinates(at)),
    unmapped: [...unmapped],
  };
}

/** One accessible marker per approximate location; coincident entries share a selection panel. */
export function groupMarkers(markers: KinMapMarker[]): KinMarkerGroup[] {
  const groups = new Map<string, KinMarkerGroup>();
  for (const item of markers) {
    const key = item.coordinates.map((n) => n.toFixed(5)).join(",");
    const group = groups.get(key);
    if (group) group.items.push(item);
    else groups.set(key, { key, coordinates: item.coordinates, items: [item] });
  }
  return [...groups.values()];
}
