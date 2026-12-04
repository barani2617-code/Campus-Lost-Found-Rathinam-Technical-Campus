import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, ImagePlus, ShieldCheck } from "lucide-react";

import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ITEM_CATEGORIES, lostReportSchema } from "@/lib/campus-data";
import { supabase } from "@/integrations/supabase/client";

type DraftForm = {
  itemName: string;
  category: string;
  locationLost: string;
  lostDate: string;
  description: string;
  contactDetails: string;
};

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export const Route = createFileRoute("/report")({
  head: () => ({
    meta: [
      { title: "Report a Lost Item | Rathinam Campus LOST & FOUND" },
      {
        name: "description",
        content: "Send campus staff a private report with details about the item you lost at Rathinam Technical Campus.",
      },
      { property: "og:title", content: "Report a Lost Item | Rathinam Campus" },
      { property: "og:description", content: "Report an item lost on the Rathinam campus." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReportPage,
});

function ReportPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<DraftForm>({
    itemName: "",
    category: "",
    locationLost: "",
    lostDate: "",
    description: "",
    contactDetails: "",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const updateForm = (key: keyof DraftForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = lostReportSchema.safeParse(form);
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Check the form details and try again.");
      return;
    }

    if (selectedFile && !ALLOWED_IMAGE_TYPES.includes(selectedFile.type)) {
      setErrorMessage("Choose a JPEG, PNG, or WebP image.");
      return;
    }

    if (selectedFile && selectedFile.size > MAX_IMAGE_SIZE) {
      setErrorMessage("Choose an image smaller than 5 MB.");
      return;
    }

    setIsSubmitting(true);
    try {
      let photoPath: string | null = null;

      if (selectedFile) {
        const extension = selectedFile.type === "image/jpeg" ? "jpg" : selectedFile.type.split("/")[1];
        photoPath = `reports/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("lost-report-photos")
          .upload(photoPath, selectedFile, {
            cacheControl: "3600",
            contentType: selectedFile.type,
            upsert: false,
          });

        if (uploadError) {
          throw new Error("The photo could not be uploaded. Please try again.");
        }
      }

      const { error: insertError } = await supabase.from("lost_reports").insert({
        item_name: parsed.data.itemName,
        category: parsed.data.category,
        location_lost: parsed.data.locationLost,
        lost_date: parsed.data.lostDate,
        description: parsed.data.description,
        contact_details: parsed.data.contactDetails,
        photo_path: photoPath,
      });

      if (insertError) {
        throw new Error("Your report could not be saved. Please try again.");
      }

      setSubmittedName(parsed.data.itemName);
      setForm({ itemName: "", category: "", locationLost: "", lostDate: "", description: "", contactDetails: "" });
      setSelectedFile(null);
      formRef.current?.reset();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Your report could not be sent.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase text-primary">Rathinam Technical Campus</p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-foreground sm:text-4xl">Report a lost item</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
            Share a few details so campus staff can look out for it.
          </p>
        </div>

        {submittedName ? (
          <section className="mt-9 max-w-2xl border-y border-border py-10" aria-live="polite">
            <CheckCircle2 aria-hidden="true" className="size-10 text-primary" />
            <h2 className="mt-5 font-display text-2xl font-semibold text-foreground">Your report is in.</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Campus staff will review <span className="font-medium text-foreground">{submittedName}</span>. Your contact details are only visible to staff.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/browse">Browse found items</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSubmittedName(null);
                  setErrorMessage(null);
                }}
              >
                Report another item
              </Button>
            </div>
          </section>
        ) : (
          <div className="mt-9 grid gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(220px,0.65fr)] lg:gap-16">
            <form ref={formRef} onSubmit={handleSubmit} className="space-y-6" noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="item-name">Item name</Label>
                  <Input
                    id="item-name"
                    name="itemName"
                    value={form.itemName}
                    onChange={(event) => updateForm("itemName", event.currentTarget.value)}
                    maxLength={120}
                    placeholder="e.g. Blue phone"
                    required
                    className="h-11 bg-card"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select value={form.category} onValueChange={(value) => updateForm("category", value)}>
                    <SelectTrigger id="category" aria-label="Category" className="h-11 bg-card">
                      <SelectValue placeholder="Choose a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {ITEM_CATEGORIES.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="report-photo">Photo</Label>
                <div className="flex flex-wrap items-center gap-4 rounded-md border border-dashed border-border bg-card p-4">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Selected item" className="size-20 rounded-sm object-cover" />
                  ) : (
                    <span className="flex size-20 items-center justify-center rounded-sm bg-secondary text-primary">
                      <ImagePlus aria-hidden="true" className="size-7" />
                    </span>
                  )}
                  <div className="min-w-[180px] flex-1">
                    <Input
                      id="report-photo"
                      name="photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label="Upload a photo"
                      onChange={(event) => setSelectedFile(event.currentTarget.files?.[0] ?? null)}
                      className="h-auto min-h-10 cursor-pointer bg-background file:mr-3 file:rounded-sm file:bg-secondary file:px-3 file:py-2 file:text-xs file:text-secondary-foreground"
                    />
                    <p className="mt-2 text-xs text-muted-foreground">JPEG, PNG, or WebP · up to 5 MB</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="location-lost">Place lost</Label>
                  <Input
                    id="location-lost"
                    name="locationLost"
                    value={form.locationLost}
                    onChange={(event) => updateForm("locationLost", event.currentTarget.value)}
                    maxLength={180}
                    placeholder="Building, room, or area"
                    required
                    className="h-11 bg-card"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lost-date">Date lost</Label>
                  <Input
                    id="lost-date"
                    name="lostDate"
                    type="date"
                    value={form.lostDate}
                    onChange={(event) => updateForm("lostDate", event.currentTarget.value)}
                    required
                    className="h-11 bg-card"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={form.description}
                  onChange={(event) => updateForm("description", event.currentTarget.value)}
                  maxLength={1200}
                  placeholder="Color, brand, marks, or anything else that helps identify it"
                  className="min-h-32 bg-card"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact-details">Contact details</Label>
                <Input
                  id="contact-details"
                  name="contactDetails"
                  value={form.contactDetails}
                  onChange={(event) => updateForm("contactDetails", event.currentTarget.value)}
                  maxLength={240}
                  placeholder="Email address or phone number"
                  required
                  className="h-11 bg-card"
                />
              </div>

              {errorMessage ? (
                <p role="alert" className="text-sm text-destructive">
                  {errorMessage}
                </p>
              ) : null}

              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
                {isSubmitting ? "Sending report…" : "Send lost item report"}
              </Button>
            </form>

            <aside className="border-t border-border pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <ShieldCheck aria-hidden="true" className="size-6 text-primary" />
              <h2 className="mt-4 font-display text-lg font-semibold text-foreground">Your details stay private</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Only authorized campus staff can see your contact details and any photo you upload.
              </p>
              <p className="mt-8 text-sm leading-6 text-muted-foreground">
                Already spotted something that might be yours?{" "}
                <Link to="/browse" className="font-medium text-primary underline-offset-4 hover:underline">
                  Browse found items
                </Link>
                .
              </p>
            </aside>
          </div>
        )}
      </main>
      <footer className="border-t border-border px-4 py-6 text-center text-xs text-muted-foreground">
        Rathinam Technical Campus · LOST &amp; FOUND
      </footer>
    </div>
  );
}