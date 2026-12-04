import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, MapPin, Sparkles } from "lucide-react";

import { ItemCard } from "@/components/item-card";
import { ItemPhoto } from "@/components/item-photo";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { foundItemsQueryOptions } from "@/lib/found-items";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(foundItemsQueryOptions()),
  head: () => ({
    meta: [
      { title: "Rathinam Campus LOST & FOUND | Find what went missing" },
      {
        name: "description",
        content: "Report a lost item or browse campus finds at Rathinam Technical Campus.",
      },
      { property: "og:title", content: "Rathinam Campus LOST & FOUND" },
      {
        property: "og:description",
        content: "A campus lost-and-found board for Rathinam Technical Campus.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { data: items } = useSuspenseQuery(foundItemsQueryOptions());

  return (
    <div className="min-h-screen overflow-hidden bg-background">
      <SiteHeader />
      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-8 lg:py-16">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-sm border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
              <Sparkles aria-hidden="true" className="size-3.5" />
              Campus Connect
            </span>
            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.08] text-foreground sm:text-5xl lg:text-6xl">
              <span className="block">Lost something on</span>
              <span className="block">campus?</span>
              <span className="mt-2 block text-primary">
                <span className="block">Someone probably</span>
                <span className="block">found it.</span>
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Report what you lost — with a photo, a place, and a date — and let IZ match it with whatever campus staff have found.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="px-5">
                <Link to="/report">
                  Report lost item
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="px-5">
                <Link to="/browse">Browse found</Link>
              </Button>
            </div>
            <p className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin aria-hidden="true" className="size-4 text-primary" />
              Rathinam Technical Campus
            </p>
          </div>

          <div className="relative mx-auto mt-2 min-h-[410px] w-full max-w-[560px] sm:min-h-[470px] lg:mt-0 lg:min-h-[520px]">
            <article className="absolute left-[2%] top-8 w-[61%] rotate-[-5deg] overflow-hidden rounded-md border border-border bg-card sm:left-[5%] sm:top-10 sm:w-[56%]">
              <ItemPhoto photoKey="keys" alt="Golden keys found on campus" className="w-full" loading="eager" />
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold text-accent">TURNED IN</p>
                <p className="mt-1 font-display text-base font-semibold text-card-foreground">Golden Keys</p>
                <p className="mt-1 text-xs text-muted-foreground">Library entrance steps</p>
              </div>
            </article>

            <article className="absolute right-[1%] top-[112px] z-10 w-[64%] rotate-[4deg] overflow-hidden rounded-md border border-border bg-card sm:right-[3%] sm:top-[136px] sm:w-[60%]">
              <ItemPhoto photoKey="calculator" alt="Scientific calculator found on campus" className="w-full" loading="eager" />
              <div className="px-3 py-3 sm:px-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-semibold text-card-foreground sm:text-base">Calculator</p>
                  <span className="rounded-sm bg-primary/15 px-2 py-1 text-[9px] font-semibold uppercase text-primary sm:text-[10px]">
                    Recently found
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-3 border-t border-border pt-3">
                  <ItemPhoto photoKey="phone" alt="Blue Phone 13" className="size-12 shrink-0 rounded-sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">Blue Phone 13</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">Student Union · Room 204</p>
                  </div>
                </div>
              </div>
            </article>
            <span className="absolute bottom-8 left-[14%] -rotate-3 rounded-sm border border-border bg-secondary px-3 py-2 text-xs text-secondary-foreground sm:bottom-5 sm:left-[16%]">
              <span className="text-primary">6</span> items turned in
            </span>
          </div>
        </section>

        <section className="border-t border-border bg-card/40">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase text-primary">Campus board</p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-foreground sm:text-3xl">
                  Recently found
                </h2>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/browse">
                  View all items
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
            {items.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.slice(0, 3).map((item) => (
                  <ItemCard key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No found items have been listed yet.</p>
            )}
          </div>
        </section>
      </main>
      <footer className="border-t border-border px-4 py-6 text-center text-xs text-muted-foreground">
        Rathinam Technical Campus · LOST &amp; FOUND
      </footer>
    </div>
  );
}