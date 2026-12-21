import { addOrigin, loadOrigins, removeOrigin, updateOrigin } from "../origins-store";
import { loadStories, removeStory, saveStory } from "../stories-store";
import type { OriginInput, StoryInput } from "./contracts";
import type { KinApi } from "./kin-api";

type LocalStorageSource = Pick<Storage, "getItem" | "setItem">;

const browserStorage = (): LocalStorageSource => window.localStorage;

export function createLocalKinApi(getStorage: () => LocalStorageSource = browserStorage): KinApi {
  return {
    origins: {
      async list() {
        return loadOrigins(getStorage());
      },
      async create(input: OriginInput, id?: string) {
        return addOrigin(getStorage(), input, id);
      },
      async update(id: string, input: OriginInput) {
        return updateOrigin(getStorage(), id, input);
      },
      async remove(id: string) {
        return removeOrigin(getStorage(), id);
      },
    },
    stories: {
      async list() {
        return loadStories(getStorage());
      },
      async save(input: StoryInput, id?: string) {
        return saveStory(getStorage(), input, id);
      },
      async remove(id: string) {
        return removeStory(getStorage(), id);
      },
    },
  };
}
