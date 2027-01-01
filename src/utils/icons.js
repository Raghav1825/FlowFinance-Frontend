import {
  Landmark,
  Banknote,
  CreditCard,
  Wallet,
  Utensils,
  Plane,
  ShoppingBag,
  Receipt,
  HeartPulse,
  Tv,
  GraduationCap,
  RefreshCw,
  Fuel,
  TrendingUp,
  MoreHorizontal,
  Briefcase,
  Home,
  Car,
  Gift,
  Tag,
} from "lucide-react";

export const ACCOUNT_TYPES = [
  { value: "bank", label: "Bank", icon: Landmark },
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "wallet", label: "Wallet", icon: Wallet },
];

export function getAccountIcon(type = "bank") {
  const match = ACCOUNT_TYPES.find((item) => item.value === type?.toLowerCase());
  return match ? match.icon : Landmark;
}

export function getAccountTypeLabel(type = "bank") {
  const match = ACCOUNT_TYPES.find((item) => item.value === type?.toLowerCase());
  return match ? match.label : "Bank";
}

const CATEGORY_ICON_RULES = [
  { keys: ["food", "dining", "restaurant", "grocer", "coffee"], icon: Utensils },
  { keys: ["travel", "flight", "trip", "vacation", "hotel"], icon: Plane },
  { keys: ["shop", "cloth", "mall", "amazon"], icon: ShoppingBag },
  { keys: ["bill", "utilit", "electric", "water", "internet", "phone"], icon: Receipt },
  { keys: ["health", "medical", "doctor", "pharmacy", "gym", "fitness"], icon: HeartPulse },
  { keys: ["entertain", "movie", "music", "game", "tv"], icon: Tv },
  { keys: ["educat", "school", "course", "book", "tuition"], icon: GraduationCap },
  { keys: ["subscrip", "netflix", "spotify", "renew"], icon: RefreshCw },
  { keys: ["fuel", "gas", "petrol", "diesel"], icon: Fuel },
  { keys: ["invest", "stock", "mutual", "crypto", "dividend"], icon: TrendingUp },
  { keys: ["salary", "wage", "payroll", "freelance", "income"], icon: Wallet },
  { keys: ["business", "work", "office"], icon: Briefcase },
  { keys: ["rent", "home", "house", "mortgage"], icon: Home },
  { keys: ["car", "auto", "transport", "uber", "taxi"], icon: Car },
  { keys: ["gift", "donat", "charity"], icon: Gift },
  { keys: ["misc", "other"], icon: MoreHorizontal },
];

export function getCategoryIcon(categoryName = "", iconHint = "") {
  const combined = `${iconHint} ${categoryName}`.toLowerCase();
  const matched = CATEGORY_ICON_RULES.find((rule) =>
    rule.keys.some((key) => combined.includes(key))
  );
  return matched ? matched.icon : Tag;
}
