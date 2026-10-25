import en from "../messages/en.json" with { type: "json" };
import ru from "../messages/ru.json" with { type: "json" };
import uz from "../messages/uz.json" with { type: "json" };
import type { SupportedLocale } from "@instasave/contracts";

export const messages = {
  en,
  ru,
  uz,
} as const;

export const DEFAULT_LOCALE: SupportedLocale = "en";
export const SUPPORTED_LOCALES: SupportedLocale[] = ["en", "ru", "uz"];

export type Messages = typeof en;

export function getMessages(locale: string): Messages {
  if (locale === "ru") return ru;
  if (locale === "uz") return uz;
  return en;
}

export function isValidLocale(locale: string): locale is SupportedLocale {
  return SUPPORTED_LOCALES.includes(locale as SupportedLocale);
}
