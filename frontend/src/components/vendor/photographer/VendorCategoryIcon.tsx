import {
  Building2,
  CalendarCheck,
  Camera,
  Flower2,
  Gem,
  Hand,
  Mail,
  Shirt,
  Sparkles,
  UtensilsCrossed,
  Video,
  Wand2,
} from "lucide-react";
import type { VendorPortalCategoryMeta } from "@/lib/vendorPortalMeta";

export function VendorCategoryIcon({
  iconKey,
  className = "w-5 h-5 text-[#C8A96A]",
}: {
  iconKey: VendorPortalCategoryMeta["iconKey"];
  className?: string;
}) {
  switch (iconKey) {
    case "venue":
      return <Building2 className={className} />;
    case "photographer":
      return <Camera className={className} />;
    case "videographer":
      return <Video className={className} />;
    case "studio":
      return <Shirt className={className} />;
    case "decorator":
      return <Flower2 className={className} />;
    case "makeup":
      return <Wand2 className={className} />;
    case "mehendi":
      return <Hand className={className} />;
    case "jewellery":
      return <Gem className={className} />;
    case "invitation":
      return <Mail className={className} />;
    case "planner":
      return <CalendarCheck className={className} />;
    case "caterer":
      return <UtensilsCrossed className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export function getPublicationToneClasses(
  tone: "published" | "pending" | "changes" | "draft"
): { badge: string; dot: string } {
  if (tone === "published") {
    return {
      badge: "bg-[#0F4C45]/10 text-[#0F4C45] border-[#0F4C45]/25",
      dot: "bg-[#0F4C45]",
    };
  }
  if (tone === "pending") {
    return {
      badge: "bg-sky-50 text-sky-800 border-sky-200",
      dot: "bg-sky-500",
    };
  }
  if (tone === "changes") {
    return {
      badge: "bg-rose-50 text-rose-800 border-rose-200",
      dot: "bg-rose-500",
    };
  }
  return {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  };
}
