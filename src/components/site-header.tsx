import { Plus, UserRound } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:min-h-[76px] sm:px-6 lg:px-8">
        <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Rathinam Campus Lost and Found home">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground">
            IZ
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-sm font-semibold text-foreground sm:text-base">
              <span className="sm:hidden">Rathinam</span>
              <span className="hidden sm:inline">Rathinam Campus</span>
            </span>
            <span className="block text-[10px] text-muted-foreground">LOST &amp; FOUND</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="flex shrink-0 items-center gap-2">
          <Button asChild variant="outline" size="icon" className="sm:hidden">
            <Link to="/staff" aria-label="Staff sign in" title="Staff sign in">
              <UserRound aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
            <Link to="/staff">Staff</Link>
          </Button>
          <Button asChild size="sm" className="shrink-0 px-3 sm:px-4">
            <Link to="/report">
              <Plus aria-hidden="true" className="hidden sm:block" />
              <span className="sm:hidden">Report</span>
              <span className="hidden sm:inline">Report lost</span>
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}