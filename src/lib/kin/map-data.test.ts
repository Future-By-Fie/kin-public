import { describe, expect, it } from "vitest";
import type { OriginEntry } from "./origins-store";
import type { Story } from "./stories-store";
import { buildMapData, groupMarkers } from "./map-data";

const origin = (id: string, place: string, country = "Sweden"): OriginEntry => ({
  id,
  place,
  country,
  era: "",
  story: "",
  provenance: "self_reported",
});

const story: Story = {
  id: "story-1",
  title: "A synthetic move",
  about: "Demo only",
  updatedAt: 1,
  steps: [
    {
      id: "step-1",
      from: "Lund",
      to: "Stockholm",
      when: "1950s",
      note: "Synthetic family recollection.",
      source: "family_story",
    },
  ],
};

describe("interactive map data", () => {
  it("reuses fixed coordinates without geocoding unknown places", () => {
    const data = buildMapData([origin("a", "Lund"), origin("b", "Atlantis", "")]);
    expect(data.markers).toHaveLength(1);
    expect(data.markers[0]).toMatchObject({ kind: "origin", coordinates: [13.2, 55.7] });
    expect(data.unmapped).toEqual(["Atlantis"]);
  });

  it("derives distinct story markers and legs with their explicit provenance", () => {
    const data = buildMapData([], [story]);
    expect(data.markers.map((m) => m.kind)).toEqual(["story", "story"]);
    expect(data.storyLegs).toEqual([
      {
        id: "story-1:step-1",
        source: "family_story",
        coordinates: [
          [13.2, 55.7],
          [18.1, 59.3],
        ],
      },
    ]);
  });

  it("does not duplicate a stayed-in-one-place story step", () => {
    const step = story.steps[0];
    if (!step) throw new Error("Missing synthetic story step");
    const stayed: Story = {
      ...story,
      steps: [{ ...step, from: "Lund", to: "Lund" }],
    };
    expect(buildMapData([], [stayed]).markers).toHaveLength(1);
  });

  it("does not invent markers or connecting legs for unknown story endpoints", () => {
    const step = story.steps[0];
    if (!step) throw new Error("Missing synthetic story step");
    const unknown: Story = {
      ...story,
      steps: [{ ...step, from: "Synthetic Unknown A", to: "Synthetic Unknown B" }],
    };
    const data = buildMapData([], [unknown]);
    expect(data.markers).toEqual([]);
    expect(data.storyLegs).toEqual([]);
    expect(data.unmapped).toEqual(["Synthetic Unknown A", "Synthetic Unknown B"]);
  });

  it("groups coincident entries without altering their coordinates", () => {
    const data = buildMapData([origin("a", "Lund"), origin("b", "Lund")], [story]);
    const groups = groupMarkers(data.markers);
    expect(groups).toHaveLength(2);
    const lund = groups.find((g) => g.coordinates[0] === 13.2);
    expect(lund?.items).toHaveLength(3);
    expect(lund?.items.every((m) => m.coordinates[0] === 13.2 && m.coordinates[1] === 55.7)).toBe(
      true,
    );
  });
});
