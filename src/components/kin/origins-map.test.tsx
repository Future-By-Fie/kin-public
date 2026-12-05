import { useEffect } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { KinMapMarker, MapCoordinates, StoryMapLeg } from "@/lib/kin/map-data";
import type { OriginEntry } from "@/lib/kin/origins-store";
import type { Story } from "@/lib/kin/stories-store";
import { OriginsMap } from "./origins-map";

interface MockCanvasProps {
  markers: KinMapMarker[];
  storyLegs: StoryMapLeg[];
  journeyCoordinates: MapCoordinates[];
  showJourney: boolean;
  selectedId: string | null;
  onSelectGroup: (ids: string[]) => void;
  onReady: () => void;
  onError: () => void;
}

vi.mock("./origins-map-canvas", () => ({
  OriginsMapCanvas: (props: MockCanvasProps) => {
    useEffect(() => props.onReady(), [props.onReady]);
    return (
      <div data-testid="mock-map">
        {props.markers.map((marker) => (
          <button
            type="button"
            key={marker.id}
            aria-label={`Mock ${marker.place}`}
            onClick={() => props.onSelectGroup([marker.id])}
          />
        ))}
      </div>
    );
  },
}));

const origin = (id = "a", place = "Skåne"): OriginEntry => ({
  id,
  place,
  country: "Sweden",
  era: "1900s",
  story: "Grandma's farm.",
  provenance: "self_reported",
});

const story: Story = {
  id: "story-1",
  title: "Synthetic family move",
  about: "Demo",
  updatedAt: 1,
  steps: [
    {
      id: "step-1",
      from: "Lund",
      to: "Stockholm",
      when: "1950s",
      note: "A synthetic story.",
      source: "family_story",
    },
  ],
};

describe("Origin Map interaction", () => {
  it("opens origin details and preserves the existing edit/remove callbacks", async () => {
    const onEdit = vi.fn();
    const onRemove = vi.fn();
    const item = origin();
    render(<OriginsMap list={[item]} onEdit={onEdit} onRemove={onRemove} />);

    fireEvent.click(await screen.findByRole("button", { name: "Mock Skåne" }));
    expect(screen.getByRole("region", { name: "Selected map place" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(onEdit).toHaveBeenCalledWith(item);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(onRemove).toHaveBeenCalledWith(item);
  });

  it("shows story provenance without implying verification", async () => {
    render(<OriginsMap list={[]} stories={[story]} />);
    fireEvent.click(await screen.findByRole("button", { name: "Mock Lund" }));
    expect(screen.queryByText("Add your first place")).not.toBeInTheDocument();
    expect(screen.getByText("Synthetic family move")).toBeVisible();
    expect(screen.getByText("Family story")).toBeVisible();
    expect(screen.getByText("Your words. Not verified by KIN.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mock Stockholm" }));
    expect(screen.getByRole("heading", { name: "Stockholm" })).toBeVisible();
  });

  it("keeps unknown-only stories unmapped without showing the first-place overlay", async () => {
    const step = story.steps[0];
    if (!step) throw new Error("Missing synthetic story step");
    const unknown: Story = {
      ...story,
      steps: [{ ...step, from: "Synthetic Unknown A", to: "Synthetic Unknown B" }],
    };
    render(<OriginsMap list={[]} stories={[unknown]} />);
    await screen.findByTestId("mock-map");
    expect(screen.queryByText("Add your first place")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Mock / })).not.toBeInTheDocument();
    expect(screen.getByText(/Synthetic Unknown A, Synthetic Unknown B/)).toBeVisible();
  });

  it("keeps an intentional empty state without creating a selectable point", async () => {
    render(<OriginsMap list={[]} />);
    expect(await screen.findByText("Add your first place")).toBeVisible();
    expect(screen.queryByRole("button", { name: /^Mock / })).not.toBeInTheDocument();
  });
});
