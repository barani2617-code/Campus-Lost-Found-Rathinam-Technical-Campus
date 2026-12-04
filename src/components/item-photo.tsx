import { Briefcase, Droplets } from "lucide-react";

import bluePhone from "@/assets/blue-phone.png.asset.json";
import calculator from "@/assets/calculator.png.asset.json";
import goldenKeys from "@/assets/golden-keys.png.asset.json";
import idCard from "@/assets/id-card.png.asset.json";
import { cn } from "@/lib/utils";

const itemPhotoUrls: Record<string, string> = {
  phone: bluePhone.url,
  keys: goldenKeys.url,
  calculator: calculator.url,
  "id-card": idCard.url,
};

type ItemPhotoProps = {
  photoKey: string;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
};

export function ItemPhoto({ photoKey, alt, className, loading = "lazy" }: ItemPhotoProps) {
  const src = itemPhotoUrls[photoKey];

  if (src) {
    return (
      <div className={cn("aspect-[4/3] overflow-hidden bg-muted", className)}>
        <img
          src={src}
          alt={alt}
          loading={loading}
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const Icon = photoKey === "bag" ? Briefcase : Droplets;

  return (
    <div
      className={cn("flex aspect-[4/3] items-center justify-center bg-secondary text-primary", className)}
      role="img"
      aria-label={alt}
    >
      <Icon aria-hidden="true" className="size-14" strokeWidth={1.4} />
    </div>
  );
}