import en from "../../messages/en.json";
import ru from "../../messages/ru.json";
import uz from "../../messages/uz.json";
import type { SupportedLocale } from "@instasave/contracts";

export const translations = {
  en,
  ru,
  uz,
} as const;

export type TranslationKeys = typeof en;

export function getDictionary(locale: string): TranslationKeys {
  if (locale === "ru") return ru;
  if (locale === "uz") return uz;
  return en;
}

export function formatString(str: string, values: Record<string, string | number>): string {
  let result = str;
  for (const [k, v] of Object.entries(values)) {
    result = result.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
  }
  return result;
}
