import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { KinApi } from "@/lib/kin/api/kin-api";
import { createLocalKinApi } from "@/lib/kin/api/local-adapter";

const KinApiContext = createContext<KinApi | null>(null);

export function KinApiProvider({ children, api }: { children: ReactNode; api?: KinApi }) {
  const value = useMemo(() => api ?? createLocalKinApi(), [api]);
  return <KinApiContext.Provider value={value}>{children}</KinApiContext.Provider>;
}

export function useKinApi() {
  const api = useContext(KinApiContext);
  if (!api) throw new Error("KIN API provider is missing.");
  return api;
}
