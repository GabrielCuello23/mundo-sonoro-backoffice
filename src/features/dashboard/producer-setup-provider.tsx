import { useEffect, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";
import { nextSetupStep, type ProducerSetupProgress, type SetupRequirement } from "./producer-setup-progress";
import { ProducerSetupContext } from "./use-producer-setup";

export function ProducerSetupProvider({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const { pathname } = useLocation();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["producer-setup", user?.id],
    queryFn: async () => (await apiClient.get<ProducerSetupProgress>("/producer/dashboard/onboarding")).data,
    enabled: user?.role === "producer",
    refetchOnWindowFocus: true,
    refetchInterval: (query) => query.state.data?.completed ? false : 15_000,
  });
  useEffect(() => {
    if (user?.role === "producer") void client.invalidateQueries({ queryKey: ["producer-setup", user.id] });
  }, [client, pathname, user?.id, user?.role]);
  const active = user?.role === "producer" && query.data && nextSetupStep(query.data) !== undefined;
  const pending = (requirement: SetupRequirement) => Boolean(active && (requirement === "saveProfile" ? !query.data?.profile : Object.values(query.data?.requirements ?? {}).some((items) => items.includes(requirement))));
  return <ProducerSetupContext.Provider value={{ data: query.data, isError: query.isError, refetch: query.refetch, pending }}>{children}</ProducerSetupContext.Provider>;
}
