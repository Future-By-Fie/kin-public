import { useEffect, useRef, useState } from "react";
import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  groupMarkers,
  type KinMapMarker,
  type MapCoordinates,
  type StoryMapLeg,
} from "@/lib/kin/map-data";

setWorkerUrl(maplibreWorkerUrl);

const STYLE_URL = "https://tiles.openfreemap.org/styles/dark";
const EMPTY = { type: "FeatureCollection", features: [] } as const;

interface CanvasProps {
  markers: KinMapMarker[];
  storyLegs: StoryMapLeg[];
  journeyCoordinates: MapCoordinates[];
  showJourney: boolean;
  selectedId: string | null;
  onSelectGroup: (ids: string[]) => void;
  onReady: () => void;
  onError: () => void;
}

function themeColor(name: "--primary" | "--signal" | "--muted-foreground") {
  const color = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (!CSS.supports("color", color)) {
    throw new Error(`Unsupported map color in ${name}: ${color}`);
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Could not create a canvas color converter");
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
  return `rgba(${red}, ${green}, ${blue}, ${alpha / 255})`;
}

/** Browser-only MapLibre surface. The parent keeps all KIN data and selection behavior. */
export function OriginsMapCanvas(props: CanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const loadedRef = useRef(false);
  const fittedRef = useRef(false);
  const markerRecords = useRef<{ marker: Marker; element: HTMLButtonElement; ids: string[] }[]>([]);
  const latest = useRef(props);
  latest.current = props;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container: container.current,
        style: STYLE_URL,
        center: [10, 20],
        zoom: 0.8,
        minZoom: 0.5,
        maxZoom: 8,
        attributionControl: { compact: true },
        cooperativeGestures: true,
      });
      mapRef.current = map;
      map.dragRotate.disable();
      map.touchZoomRotate.disableRotation();
      map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    } catch (error) {
      mapRef.current?.remove();
      mapRef.current = null;
      console.error("Could not create the origins map", error);
      latest.current.onError();
      return;
    }

    const timeout = window.setTimeout(() => {
      if (!loadedRef.current) latest.current.onError();
    }, 15000);

    const handleLoad = () => {
      try {
        map.addSource("kin-story-lines", { type: "geojson", data: EMPTY });
        map.addLayer({
          id: "kin-story-lines",
          type: "line",
          source: "kin-story-lines",
          paint: {
            "line-color": [
              "match",
              ["get", "source"],
              "documented",
              themeColor("--signal"),
              "family_story",
              themeColor("--muted-foreground"),
              themeColor("--primary"),
            ],
            "line-width": 1.8,
            "line-opacity": 0.85,
          },
        });
        map.addSource("kin-journey", { type: "geojson", data: EMPTY });
        map.addLayer({
          id: "kin-journey",
          type: "line",
          source: "kin-journey",
          layout: { visibility: "none" },
          paint: {
            "line-color": themeColor("--primary"),
            "line-width": 1.5,
            "line-opacity": 0.8,
            "line-dasharray": [2, 2],
          },
        });
        loadedRef.current = true;
        window.clearTimeout(timeout);
        setReady(true);
        latest.current.onReady();
      } catch (error) {
        console.error("Could not initialize the origins map layers", error);
        window.clearTimeout(timeout);
        latest.current.onError();
      }
    };
    const handleError = (event: { error: { message: string } }) => {
      console.error("MapLibre origins map error", event.error);
    };
    map.once("load", handleLoad);
    map.on("error", handleError);

    return () => {
      window.clearTimeout(timeout);
      loadedRef.current = false;
      fittedRef.current = false;
      for (const record of markerRecords.current) record.marker.remove();
      markerRecords.current = [];
      map.off("error", handleError);
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    for (const record of markerRecords.current) record.marker.remove();
    markerRecords.current = [];

    for (const group of groupMarkers(props.markers)) {
      const element = document.createElement("button");
      element.type = "button";
      element.className = "kin-map-marker";
      const kinds = new Set(group.items.map((item) => item.kind));
      element.dataset["kind"] = kinds.size > 1 ? "mixed" : group.items[0]?.kind;
      element.dataset["mapMarker"] = "true";
      const ids = group.items.map((item) => item.id);
      const label =
        group.items.length > 1
          ? `${group.items.length} entries near ${group.items[0]?.place}`
          : `${group.items[0]?.place}. ${group.items[0]?.kind === "origin" ? "Your origin" : "Family or story place"}`;
      element.setAttribute("aria-label", label);
      element.title = "Approximate region centre";
      if (group.items.length > 1) {
        const count = document.createElement("span");
        count.className = "kin-map-marker-count";
        count.textContent = String(group.items.length);
        element.append(count);
      }
      element.addEventListener("click", () => latest.current.onSelectGroup(ids));
      const marker = new Marker({ element, anchor: "center" })
        .setLngLat(group.coordinates)
        .addTo(map);
      markerRecords.current.push({ marker, element, ids });
    }

    if (!fittedRef.current && props.markers.length > 0) {
      const unique = groupMarkers(props.markers);
      if (unique.length === 1 && unique[0]) {
        map.easeTo({ center: unique[0].coordinates, zoom: 2.6, duration: 0 });
      } else if (unique.length > 1) {
        const bounds = new LngLatBounds();
        for (const group of unique) bounds.extend(group.coordinates);
        map.fitBounds(bounds, { padding: 56, maxZoom: 3, duration: 0 });
      }
      fittedRef.current = true;
    }
  }, [props.markers, ready]);

  useEffect(() => {
    for (const record of markerRecords.current) {
      record.element.dataset["selected"] = String(record.ids.includes(props.selectedId ?? ""));
    }
  }, [props.selectedId, props.markers, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const storySource = map.getSource("kin-story-lines") as GeoJSONSource | undefined;
    storySource?.setData({
      type: "FeatureCollection",
      features: props.storyLegs.map((leg) => ({
        type: "Feature",
        properties: { source: leg.source },
        geometry: { type: "LineString", coordinates: leg.coordinates },
      })),
    });
    const journeySource = map.getSource("kin-journey") as GeoJSONSource | undefined;
    journeySource?.setData({
      type: "FeatureCollection",
      features:
        props.journeyCoordinates.length > 1
          ? [
              {
                type: "Feature",
                properties: {},
                geometry: { type: "LineString", coordinates: props.journeyCoordinates },
              },
            ]
          : [],
    });
    map.setLayoutProperty("kin-journey", "visibility", props.showJourney ? "visible" : "none");
  }, [props.storyLegs, props.journeyCoordinates, props.showJourney, ready]);

  return (
    <div
      ref={container}
      className="kin-map-canvas"
      role="region"
      aria-label="Interactive geographic map of your origins"
    />
  );
}
