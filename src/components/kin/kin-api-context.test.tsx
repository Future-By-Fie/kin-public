import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ReactNode } from "react";
import type { KinApi } from "@/lib/kin/api/kin-api";
import { KinApiProvider, useKinApi } from "./kin-api-context";

const api = {
  origins: {
    list: async () => [],
    create: async () => [],
    update: async () => [],
    remove: async () => [],
  },
  stories: {
    list: async () => [],
    save: async () => [],
    remove: async () => [],
  },
} satisfies KinApi;

describe("KIN API context", () => {
  it("injects a custom API through the provider", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <KinApiProvider api={api}>{children}</KinApiProvider>
    );
    const { result } = renderHook(() => useKinApi(), { wrapper });
    expect(result.current).toBe(api);
  });

  it("throws when useKinApi is called outside the provider", () => {
    expect(() => renderHook(() => useKinApi())).toThrow("KIN API provider is missing.");
  });
});
