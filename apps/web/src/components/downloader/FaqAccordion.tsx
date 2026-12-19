"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { getDictionary } from "../../lib/i18n";

const FAQ_BY_LOCALE: Record<string, { q: string; a: string }[]> = {
  en: [
    {
      q: "What Instagram media types can I download with InstaSave?",
      a: "InstaSave lets you download public Instagram Reels videos, single Photos, and multi-item Carousel posts in their original high quality.",
    },
    {
      q: "Is InstaSave free and do I need to log in?",
      a: "Yes, v1 is completely free. No registration, phone number, or Instagram login credentials are ever required.",
    },
    {
      q: "Can I download posts from private Instagram accounts?",
      a: "No. To respect user privacy and platform rules, only publicly accessible posts can be resolved and downloaded.",
    },
    {
      q: "Can I download all slides from a Carousel at once?",
      a: "Yes! When you paste a Carousel link, you can save each photo/video individually or download all items together in one ZIP archive.",
    },
    {
      q: "What quality are the downloaded videos and photos?",
      a: "InstaSave streams files directly without re-compression, preserving the highest original MP4 or JPG quality provided by the source.",
    },
  ],
  ru: [
    {
      q: "Какие типы медиа из Instagram можно скачать через InstaSave?",
      a: "Через InstaSave можно скачивать публичные видео Reels, одиночные фото и карусели (Carousel) в оригинальном высоком качестве.",
    },
    {
      q: "Сервис бесплатный? Нужно ли входить в аккаунт?",
      a: "Да, первая версия полностью бесплатна. Регистрация, номер телефона или логин/пароль от Instagram не требуются.",
    },
    {
      q: "Можно ли скачать публикации из закрытого (Private) профиля?",
      a: "Нет. В соответствии с правилами приватности и безопасности поддерживаются только открытые (публичные) публикации.",
    },
    {
      q: "Можно ли скачать все файлы из карусели сразу?",
      a: "Да! После вставки ссылки на карусель вы можете скачать каждый элемент отдельно или все сразу одним ZIP-архивом.",
    },
    {
      q: "Какое качество у скачанных видео и фото?",
      a: "InstaSave не пережимает файлы — они передаются напрямую в исходном качестве MP4 или JPG.",
    },
  ],
  uz: [
    {
      q: "InstaSave orqali qanday Instagram media turlarini yuklab olish mumkin?",
      a: "InstaSave orqali ommaviy Instagram Reels videolari, oddiy rasmlar (Photos) va ko'p elementli Karusel (Carousel) postlarini yuqori original sifatda yuklab olishingiz mumkin.",
    },
    {
      q: "Xizmatdan foydalanish bepulmi va ro'yxatdan o'tish talab qilinadimi?",
      a: "Ha, birinchi versiya to'liq bepul. Hech qanday ro'yxatdan o'tish, telefon raqami yoki Instagram akkaunt ma'lumotlari talab etilmaydi.",
    },
    {
      q: "Yopiq (Private) profildagi postlarni yuklab olsa bo'ladimi?",
      a: "Yo'q, shaxsiy daxlsizlik va xavfsizlik standartlariga muvofiq, faqat ommaviy (public) ochiq profillardagi postlar yuklanadi.",
    },
    {
      q: "Karuseldagi barcha media fayllarni birdaniga yuklab olish imkoni bormi?",
      a: "Ha! Karusel havolasini kiritganingizda barcha elementlarni birma-bir yuklashingiz yoki «Barchasini yuklab olish (ZIP)» tugmasi orqali bitta arxiv faylida olishingiz mumkin.",
    },
    {
      q: "Yuklab olingan videolarning sifati qanday bo'ladi?",
      a: "InstaSave videolarni qayta siqmaydi (no re-compression). Fayllar manbada mavjud bo'lgan eng yuqori original MP4 yoki JPG formatida yuklanadi.",
    },
  ],
};

export const FaqAccordion: React.FC<{ locale: string }> = ({ locale }) => {
  const dict = getDictionary(locale);
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const faqItems = FAQ_BY_LOCALE[locale] || FAQ_BY_LOCALE.en;

  return (
    <section className="mt-16 w-full max-w-2xl mx-auto px-4">
      <h3 className="text-xl sm:text-2xl font-bold text-center text-textPrimary mb-8">
        {dict.nav.faq}
      </h3>
      <div className="space-y-3">
        {faqItems.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="border border-border rounded-md bg-white overflow-hidden transition-colors"
            >
              <button
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full flex items-center justify-between p-4 text-left font-medium text-sm sm:text-base text-textPrimary hover:bg-surface focus:outline-none"
                aria-expanded={isOpen}
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-textSecondary shrink-0 transition-transform duration-200 ${
                    isOpen ? "rotate-180 text-primary" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pt-1 text-xs sm:text-sm text-textSecondary leading-relaxed border-t border-border/50">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
