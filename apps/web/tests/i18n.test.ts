import { describe, it, expect } from "vitest";
import { getDictionary, formatString } from "../src/lib/i18n";

describe("Frontend i18n & Utility Tests", () => {
  it("should return correct dictionary for en, ru, uz", () => {
    const enDict = getDictionary("en");
    const ruDict = getDictionary("ru");
    const uzDict = getDictionary("uz");

    expect(enDict.nav.home).toBe("Home");
    expect(ruDict.nav.home).toBe("Главная");
    expect(uzDict.nav.home).toBe("Asosiy");
  });

  it("should fallback to English when unknown locale provided", () => {
    const unknownDict = getDictionary("de");
    expect(unknownDict.nav.home).toBe("Home");
  });

  it("should properly format string with interpolated variables", () => {
    const template = "{count} media items found";
    const formatted = formatString(template, { count: 5 });
    expect(formatted).toBe("5 media items found");
  });
});
