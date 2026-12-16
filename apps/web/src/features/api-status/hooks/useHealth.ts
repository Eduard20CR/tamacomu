import { useQuery } from "@tanstack/react-query";
import { getStatus } from "../api/getStatus";

export function useHealth() {
  // No retries: the status shows what the API answers right now.
  return useQuery({ queryKey: ["health"], queryFn: getStatus, retry: false });
}
