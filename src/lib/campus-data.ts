import { z } from "zod";

export const ITEM_CATEGORIES = [
  "Phone",
  "ID Card",
  "Keys",
  "Calculator",
  "Bag",
  "Book",
  "Other",
] as const;

export const itemCategorySchema = z.enum(ITEM_CATEGORIES);

const contactDetailsSchema = z
  .string()
  .trim()
  .min(5, "Add an email address or phone number.")
  .max(240, "Contact details must be 240 characters or fewer.")
  .refine(
    (value) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || /^\+?[\d\s()-]{7,20}$/.test(value),
    "Enter a valid email address or phone number.",
  );

export const lostReportSchema = z.object({
  itemName: z.string().trim().min(1, "Enter the item name.").max(120, "Keep the name under 120 characters."),
  category: itemCategorySchema,
  locationLost: z
    .string()
    .trim()
    .min(1, "Add the place where you lost it.")
    .max(180, "Keep the location under 180 characters."),
  lostDate: z.iso.date("Choose a valid date."),
  description: z.string().trim().max(1200, "Keep the description under 1,200 characters."),
  contactDetails: contactDetailsSchema,
});

export type LostReportValues = z.infer<typeof lostReportSchema>;