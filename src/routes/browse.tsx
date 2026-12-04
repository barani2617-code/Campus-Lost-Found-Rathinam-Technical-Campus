import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search, SearchX } from "lucide-react";

import { ItemCard } from "@/components/item-card";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ITEM_CATEGORIES } from "@/lib/campus-data";
import { foundItemsQueryOptions } from "@/lib/found-items";

export const Route = createFileRoute("/browse")({
  loader: ({ context }) => context.queryClient.ensureQueryData(foundItemsQueryOptions()),
  head: () => ({
    meta: [
      { title: "Browse Found Items | Rathinam Campus LOST & FOUND" },
      {
        name: "description",
        content: "Search found phones, keys, ID cards, calculators, bags, and more at Rathinam Technical Campus.",
      },
      { property: "og:title", content: "Browse Found Items | Rathinam Campus" },
      { property: "og:description", content: "Find campus items turned in to Rathinam staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BrowsePage,
});

function BrowsePage() {
  const { data: items } = useSuspenseQuery(foundItemsQueryOptions());
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const normalizedSearch = search.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      !normalizedSearch ||
      item.name.toLowerCase().includes(normalizedSearch) ||
      item.location_found.toLowerCase().includes(normalizedSearch) ||
      item.description.toLowerCase().includes(normalizedSearch);
    const matchesCategory = category === "all" || item.category === category;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase text-primary">Rathinam Technical Campus</p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-foreground sm:text-4xl">
            Browse found items
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Take a look through items turned in by campus staff.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-y border-border py-4 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              aria-label="Search found items"
              placeholder="Search by item or location"
              className="h-11 bg-card pl-10"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger aria-label="Filter by category" className="h-11 w-full bg-card sm:w-56">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {ITEM_CATEGORIES.map((itemCategory) => (
                <SelectItem key={itemCategory} value={itemCategory}>
                  {itemCategory}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-sm text-muted-foreground sm:min-w-24 sm:text-right">
            {filteredItems.length} {filteredItems.length === 1 ? "item" : "items"}
          </span>
        </div>

        {filteredItems.length > 0 ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="flex min-h-72 flex-col items-center justify-center text-center">
            <SearchX aria-hidden="true" className="size-9 text-muted-foreground" />
            <h2 className="mt-4 font-display text-xl font-semibold text-foreground">No items found</h2>
            <p className="mt-2 text-sm text-muted-foreground">Try another search or category.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-5"
              onClick={() => {
                setSearch("");
                setCategory("all");
              }}
            >
              Clear filters
            </Button>
          </div>
        )}
      </main>
      <footer className="border-t border-border px-4 py-6 text-center text-xs text-muted-foreground">
        Rathinam Technical Campus · LOST &amp; FOUND
      </footer>
    </div>
  );
}