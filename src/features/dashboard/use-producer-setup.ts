import { createContext, useContext, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { type ProducerSetupProgress, type SetupRequirement } from "./producer-setup-progress";

export const ProducerSetupContext = createContext<{
  data?: ProducerSetupProgress;
  isError: boolean;
  refetch: () => Promise<unknown>;
  pending: (requirement: SetupRequirement) => boolean;
}>({ isError: false, refetch: async () => undefined, pending: () => false });

export function useProducerSetup() { return useContext(ProducerSetupContext); }

export function useSetupFocus(ready: boolean) {
  const { hash } = useLocation();
  useEffect(() => {
    if (!ready || !hash) return;
    const target = document.getElementById(hash.slice(1));
    target?.scrollIntoView?.({ block: "center", behavior: "smooth" });
    const input = target?.matches("input, textarea, button, select") ? target : target?.querySelector<HTMLElement>("input, textarea, button, select");
    input?.focus({ preventScroll: true });
  }, [hash, ready]);
}
