import { describe, expect, it, vi } from "vitest";
import { ORIGINS_KEY } from "../origins-store";
import { STORIES_KEY, type StoryInput } from "../stories-store";
import { createLocalKinApi } from "./local-adapter";

function mem() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

const origin = {
  place: "Skåne",
  country: "Sweden",
  era: "1900s",
  story: "Grandma's farm.",
  provenance: "self_reported" as const,
};

const story: StoryInput = {
  title: "Grandma's road",
  about: "Grandma",
  steps: [
    {
      id: "a",
      from: "Sicily",
      to: "Göteborg",
      when: "1960s",
      note: "",
      source: "family_story",
    },
  ],
};

describe("LocalKinAdapter", () => {
  it("does not read storage while the adapter is created", () => {
    const getStorage = vi.fn(() => {
      throw new Error("Storage was read");
    });

    expect(() => createLocalKinApi(getStorage)).not.toThrow();
    expect(getStorage).not.toHaveBeenCalled();
  });

  it("preserves Origin CRUD behavior and the existing storage key", async () => {
    const storage = mem();
    const api = createLocalKinApi(() => storage);

    await expect(api.origins.list()).resolves.toEqual([]);
    await expect(api.origins.create(origin, "a")).resolves.toHaveLength(1);
    await expect(api.origins.update("a", { ...origin, place: "Lund" })).resolves.toMatchObject([
      { id: "a", place: "Lund" },
    ]);
    await expect(api.origins.remove("a")).resolves.toEqual([]);

    expect(storage.getItem(ORIGINS_KEY)).toBe("[]");
  });

  it("preserves Story save/removal behavior, step order and the existing key", async () => {
    const storage = mem();
    const api = createLocalKinApi(() => storage);

    await expect(api.stories.save(story, "x")).resolves.toMatchObject([
      { id: "x", title: "Grandma's road", steps: [{ id: "a", from: "Sicily", to: "Göteborg" }] },
    ]);
    await expect(api.stories.list()).resolves.toHaveLength(1);
    await expect(api.stories.remove("x")).resolves.toEqual([]);
    expect(storage.getItem(STORIES_KEY)).toBe("[]");
  });

  it("reads existing saved data and filters corrupt records", async () => {
    const storage = mem();
    storage.setItem(
      ORIGINS_KEY,
      JSON.stringify([
        { id: "good", ...origin },
        { id: "bad", place: " ", country: "", era: "", story: "", provenance: "self_reported" },
      ]),
    );
    storage.setItem(
      STORIES_KEY,
      JSON.stringify([{ id: "bad", title: "", about: "", steps: [], updatedAt: 1 }]),
    );

    const api = createLocalKinApi(() => storage);
    await expect(api.origins.list()).resolves.toMatchObject([{ id: "good", place: "Skåne" }]);
    await expect(api.stories.list()).resolves.toEqual([]);
  });

  it("returns rejected promises for existing validation failures", async () => {
    const storage = mem();
    const api = createLocalKinApi(() => storage);

    await expect(api.origins.create({ ...origin, place: " " })).rejects.toThrow(
      "Place needs 1–80 characters.",
    );
    await expect(api.stories.save({ ...story, title: " " })).rejects.toThrow(
      "Title needs 1–80 characters.",
    );
  });

  it("propagates storage access failures as rejected promises", async () => {
    const getStorage = () => {
      throw new DOMException("Storage is unavailable", "SecurityError");
    };
    const api = createLocalKinApi(getStorage);

    await expect(api.origins.list()).rejects.toMatchObject({
      name: "SecurityError",
      message: "Storage is unavailable",
    });
  });
});
