import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type FoundItem = Tables<"found_items">;

export const foundItemsQueryOptions = () =>
  queryOptions({
    queryKey: ["found-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("found_items")
        .select("id, name, category, location_found, found_date, description, photo_key, status, created_at")
        .order("found_date", { ascending: false });

      if (error) {
        throw new Error("Found items could not be loaded.");
      }

      return data;
    },
    staleTime: 30_000,
  });

export function formatCampusDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}