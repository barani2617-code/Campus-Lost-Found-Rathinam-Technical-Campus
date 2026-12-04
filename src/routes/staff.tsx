import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, LogOut, PackageSearch, RefreshCw, ShieldCheck } from "lucide-react";

import { ItemPhoto } from "@/components/item-photo";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { formatCampusDate } from "@/lib/found-items";

type LostReport = Tables<"lost_reports"> & { photoUrl: string | null };
type FoundItem = Tables<"found_items">;
type StaffView = "lost" | "found";

export const Route = createFileRoute("/staff")({
  head: () => ({
    meta: [
      { title: "Staff Dashboard | Rathinam Campus LOST & FOUND" },
      {
        name: "description",
        content: "Staff sign-in and item review dashboard for Rathinam Technical Campus Lost & Found.",
      },
      { property: "og:title", content: "Staff Dashboard | Rathinam Campus" },
      { property: "og:description", content: "Review lost reports and manage found items at Rathinam Technical Campus." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StaffPage,
});

function StaffPage() {
  const [access, setAccess] = useState<"checking" | "signed-out" | "dashboard">("checking");
  const [loginEmail, setLoginEmail] = useState("");
  const [password, setPassword] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [lostReports, setLostReports] = useState<LostReport[]>([]);
  const [foundItems, setFoundItems] = useState<FoundItem[]>([]);
  const [activeView, setActiveView] = useState<StaffView>("lost");
  const [isLoading, setIsLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setDashboardError(null);

    try {
      const [reportsResult, foundResult] = await Promise.all([
        supabase.from("lost_reports").select("*").order("created_at", { ascending: false }),
        supabase.from("found_items").select("*").order("found_date", { ascending: false }),
      ]);

      if (reportsResult.error || foundResult.error) {
        throw new Error("The staff lists could not be loaded.");
      }

      const reportsWithPhotos = await Promise.all(
        reportsResult.data.map(async (report) => {
          if (!report.photo_path) return { ...report, photoUrl: null };
          const { data, error } = await supabase.storage
            .from("lost-report-photos")
            .createSignedUrl(report.photo_path, 3600);
          return { ...report, photoUrl: error ? null : data?.signedUrl ?? null };
        }),
      );

      setLostReports(reportsWithPhotos);
      setFoundItems(foundResult.data);
    } catch (error) {
      setDashboardError(error instanceof Error ? error.message : "The staff lists could not be loaded.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const verifyStaff = useCallback(
    async (userId: string, email: string) => {
      setAccess("checking");
      setAuthError(null);
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);

      if (error || !data.some((entry) => entry.role === "staff")) {
        setAuthError("This account does not have staff access. Ask campus administration to authorize it.");
        setAccess("signed-out");
        await supabase.auth.signOut();
        return;
      }

      setStaffEmail(email);
      setAccess("dashboard");
      await loadDashboard();
    },
    [loadDashboard],
  );

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setStaffEmail("");
        setLostReports([]);
        setFoundItems([]);
        setAccess("signed-out");
      } else if (session?.user.email) {
        setStaffEmail(session.user.email);
      }
    });

    void supabase.auth.getUser().then(async ({ data, error }) => {
      if (!active) return;
      if (error || !data.user) {
        setAccess("signed-out");
        return;
      }
      await verifyStaff(data.user.id, data.user.email ?? "");
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [verifyStaff]);

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError(null);
    setAccess("checking");

    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password,
    });

    if (error) {
      setAccess("signed-out");
      setAuthError("Email or password is incorrect.");
      return;
    }

    const { data, error: userError } = await supabase.auth.getUser();
    if (userError || !data.user) {
      setAccess("signed-out");
      setAuthError("Sign-in could not be verified. Please try again.");
      return;
    }

    await verifyStaff(data.user.id, data.user.email ?? loginEmail.trim());
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setAccess("signed-out");
    setPassword("");
  };

  const updateLostStatus = async (report: LostReport, status: "approved") => {
    setUpdatingId(report.id);
    const { error } = await supabase.from("lost_reports").update({ status }).eq("id", report.id);
    if (error) {
      setDashboardError("The report status could not be updated.");
    } else {
      setLostReports((current) => current.map((item) => (item.id === report.id ? { ...item, status } : item)));
    }
    setUpdatingId(null);
  };

  const updateFoundStatus = async (item: FoundItem, status: "approved" | "claimed") => {
    setUpdatingId(item.id);
    const { error } = await supabase.from("found_items").update({ status }).eq("id", item.id);
    if (error) {
      setDashboardError("The found item status could not be updated.");
    } else {
      setFoundItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, status } : entry)));
    }
    setUpdatingId(null);
  };

  const pendingReports = lostReports.filter((report) => report.status === "pending").length;
  const availableItems = foundItems.filter((item) => item.status === "approved").length;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {access === "checking" ? (
          <div className="flex min-h-72 items-center justify-center text-sm text-muted-foreground" role="status">
            Checking staff access…
          </div>
        ) : access === "signed-out" ? (
          <div className="mx-auto max-w-md py-6">
            <div className="mb-7 flex size-12 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary">
              <ShieldCheck aria-hidden="true" className="size-6" />
            </div>
            <p className="text-xs font-semibold uppercase text-primary">Rathinam Technical Campus</p>
            <h1 className="mt-3 font-display text-3xl font-semibold text-foreground">Staff sign in</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Sign in with an authorized campus staff account.
            </p>
            <form onSubmit={handleSignIn} className="mt-7 space-y-5">
              <div className="space-y-2">
                <Label htmlFor="staff-email">Email</Label>
                <Input
                  id="staff-email"
                  type="email"
                  autoComplete="username"
                  value={loginEmail}
                  onChange={(event) => setLoginEmail(event.currentTarget.value)}
                  required
                  className="h-11 bg-card"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="staff-password">Password</Label>
                <Input
                  id="staff-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.currentTarget.value)}
                  required
                  className="h-11 bg-card"
                />
              </div>
              {authError ? (
                <p role="alert" className="text-sm text-destructive">
                  {authError}
                </p>
              ) : null}
              <Button type="submit" size="lg" className="w-full">
                Sign in to staff dashboard
              </Button>
            </form>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
              <div>
                <p className="text-xs font-semibold uppercase text-primary">Staff workspace</p>
                <h1 className="mt-2 font-display text-3xl font-semibold text-foreground">Item review</h1>
                <p className="mt-2 text-sm text-muted-foreground">Signed in as {staffEmail}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title="Refresh lists"
                  aria-label="Refresh lists"
                  onClick={() => void loadDashboard()}
                  disabled={isLoading}
                >
                  <RefreshCw aria-hidden="true" />
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={handleSignOut}>
                  <LogOut aria-hidden="true" />
                  Sign out
                </Button>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Dashboard item type">
                <Button type="button" variant={activeView === "lost" ? "default" : "outline"} onClick={() => setActiveView("lost")}>
                  Lost reports <span className="ml-1 rounded-sm bg-background/15 px-1.5 py-0.5 text-xs">{pendingReports}</span>
                </Button>
                <Button type="button" variant={activeView === "found" ? "default" : "outline"} onClick={() => setActiveView("found")}>
                  Found items <span className="ml-1 rounded-sm bg-background/15 px-1.5 py-0.5 text-xs">{availableItems}</span>
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                {activeView === "lost" ? `${lostReports.length} reports` : `${foundItems.length} items`}
              </p>
            </div>

            {dashboardError ? (
              <p role="alert" className="mt-5 border-l-2 border-destructive pl-3 text-sm text-destructive">
                {dashboardError}
              </p>
            ) : null}

            {isLoading ? (
              <div className="flex min-h-56 items-center justify-center text-sm text-muted-foreground" role="status">
                Loading campus items…
              </div>
            ) : activeView === "lost" ? (
              <section className="mt-4" aria-label="Lost item reports">
                {lostReports.length > 0 ? (
                  <div className="divide-y divide-border">
                    {lostReports.map((report) => (
                      <article key={report.id} className="grid gap-4 py-5 sm:grid-cols-[88px_minmax(0,1fr)_auto] sm:items-center">
                        {report.photoUrl ? (
                          <img src={report.photoUrl} alt={report.item_name} className="aspect-square w-20 rounded-sm object-cover" />
                        ) : (
                          <div className="flex size-20 items-center justify-center rounded-sm bg-secondary text-muted-foreground">
                            <PackageSearch aria-hidden="true" className="size-7" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-lg font-semibold text-foreground">{report.item_name}</h2>
                            <span className="rounded-sm border border-border px-2 py-1 text-[11px] text-muted-foreground">{report.category}</span>
                            <span className="rounded-sm bg-secondary px-2 py-1 text-[11px] text-secondary-foreground">{report.status}</span>
                          </div>
                          <p className="mt-2 text-sm text-muted-foreground">Lost at {report.location_lost} · {formatCampusDate(report.lost_date)}</p>
                          {report.description ? <p className="mt-1 text-sm text-muted-foreground">{report.description}</p> : null}
                          <p className="mt-2 text-sm text-foreground">Contact: {report.contact_details}</p>
                        </div>
                        {report.status === "pending" ? (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => void updateLostStatus(report, "approved")}
                            disabled={updatingId === report.id}
                          >
                            <Check aria-hidden="true" />
                            Approve
                          </Button>
                        ) : null}
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="py-16 text-center text-sm text-muted-foreground">No lost reports have been submitted.</p>
                )}
              </section>
            ) : (
              <section className="mt-4" aria-label="Found items">
                {foundItems.length > 0 ? (
                  <div className="divide-y divide-border">
                    {foundItems.map((item) => (
                      <article key={item.id} className="grid gap-4 py-5 sm:grid-cols-[88px_minmax(0,1fr)_auto] sm:items-center">
                        <ItemPhoto photoKey={item.photo_key} alt={item.name} className="w-20 rounded-sm" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-lg font-semibold text-foreground">{item.name}</h2>
                            <span className="rounded-sm border border-border px-2 py-1 text-[11px] text-muted-foreground">{item.category}</span>
                            <span className="rounded-sm bg-secondary px-2 py-1 text-[11px] text-secondary-foreground">{item.status}</span>
                          </div>
                          <p className="mt-2 text-sm text-muted-foreground">Found at {item.location_found} · {formatCampusDate(item.found_date)}</p>
                        </div>
                        {item.status === "claimed" ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void updateFoundStatus(item, "approved")}
                            disabled={updatingId === item.id}
                          >
                            Reopen listing
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant={item.status === "pending" ? "default" : "outline"}
                            size="sm"
                            onClick={() => void updateFoundStatus(item, item.status === "pending" ? "approved" : "claimed")}
                            disabled={updatingId === item.id}
                          >
                            {item.status === "pending" ? "Approve" : "Mark as claimed"}
                          </Button>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="py-16 text-center text-sm text-muted-foreground">No found items have been listed.</p>
                )}
              </section>
            )}
          </>
        )}
      </main>
      <footer className="border-t border-border px-4 py-6 text-center text-xs text-muted-foreground">
        Rathinam Technical Campus · LOST &amp; FOUND
      </footer>
    </div>
  );
}