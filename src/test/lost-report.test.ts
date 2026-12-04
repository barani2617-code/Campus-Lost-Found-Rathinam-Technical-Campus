import { describe, expect, it } from "vitest";

import { ITEM_CATEGORIES, lostReportSchema } from "@/lib/campus-data";

const validReport = {
  itemName: "Blue notebook",
  category: "Book",
  locationLost: "Library reading room",
  lostDate: "2026-12-03",
  description: "Dark cover with a small label.",
  contactDetails: "student@example.edu",
};

describe("lost-item report validation", () => {
  it("offers the categories requested for campus reports", () => {
    expect(ITEM_CATEGORIES).toEqual(["Phone", "ID Card", "Keys", "Calculator", "Bag", "Book", "Other"]);
  });

  it("rejects categories outside the campus list", () => {
    expect(lostReportSchema.safeParse({ ...validReport, category: "Wallet" }).success).toBe(false);
  });

  it("accepts either an email address or a phone number for contact", () => {
    expect(lostReportSchema.safeParse(validReport).success).toBe(true);
    expect(lostReportSchema.safeParse({ ...validReport, contactDetails: "+1 (555) 010-2040" }).success).toBe(true);
  });
});