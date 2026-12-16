import { useQuery } from "@tanstack/react-query";
import { getHealth } from "../api/getHealth";

export function useHealth() {
  // No retries: the status shows what the API answers right now.
  return useQuery({ queryKey: ["health"], queryFn: getHealth, retry: false });
}
