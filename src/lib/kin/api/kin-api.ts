import type { OriginEntry, OriginInput, Story, StoryInput } from "./contracts";

export interface KinApi {
  origins: {
    list(): Promise<OriginEntry[]>;
    create(input: OriginInput, id?: string): Promise<OriginEntry[]>;
    update(id: string, input: OriginInput): Promise<OriginEntry[]>;
    remove(id: string): Promise<OriginEntry[]>;
  };
  stories: {
    list(): Promise<Story[]>;
    save(input: StoryInput, id?: string): Promise<Story[]>;
    remove(id: string): Promise<Story[]>;
  };
}
