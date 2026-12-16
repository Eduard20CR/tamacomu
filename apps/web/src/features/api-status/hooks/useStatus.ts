import { useQuery } from "@tanstack/react-query";
import { getStatus } from "../api/getStatus";

export function useStatus() {
  // No retries: the status shows what the API answers right now.
  return useQuery({ queryKey: ["status"], queryFn: getStatus, retry: false });
}
