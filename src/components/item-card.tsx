import { CalendarDays, MapPin } from "lucide-react";

import { ItemPhoto } from "@/components/item-photo";
import { formatCampusDate, type FoundItem } from "@/lib/found-items";

export function ItemCard({ item }: { item: FoundItem }) {
  return (
    <article className="overflow-hidden rounded-md border border-border bg-card">
      <ItemPhoto photoKey={item.photo_key} alt={item.name} className="w-full" />
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-card-foreground">{item.name}</h2>
          <span className="shrink-0 rounded-sm border border-border px-2 py-1 text-[11px] text-muted-foreground">
            {item.category}
          </span>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="size-3.5 text-primary" />
            {item.location_found}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-3.5" />
            {formatCampusDate(item.found_date)}
          </span>
        </div>
        {item.description ? (
          <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">{item.description}</p>
        ) : null}
      </div>
    </article>
  );
}