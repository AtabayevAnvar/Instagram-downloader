# InstaSave — Instagram Media Downloader
## Yakuniy Texnik Topshiriq (Technical Specification v1.0)

Ushbu hujjat foydalanuvchi talabiga asosan loyihaning to'liq rasmiy spetsifikatsiyasini o'z ichiga oladi.

---

### 1. Loyiha Pasporti va Scope

* **Ishchi nom:** InstaSave
* **Vazifasi:** Instagram havolasini kiritib, ruxsat etilgan media faylni (Reels, rasm, karusel) aniqlash, preview ko'rsatish va xavfsiz yuklab olish.
* **Frontend:** Next.js App Router, React, TypeScript, Tailwind CSS
* **Backend:** Node.js LTS, TypeScript, Fastify
* **Ma'lumotlar bazasi:** PostgreSQL (Drizzle ORM)
* **Kesh va Rate Limit:** Redis
* **Validatsiya:** Zod
* **Testlash:** Vitest, Playwright
* **Deployment:** Docker, PostgreSQL, Redis

---

### 2. Funksional Talablar (FR-001 - FR-016)

* **FR-001:** Instagram URL qabul qilish
* **FR-002:** Clipboard Paste va Clear tugmalari
* **FR-003:** Protokol, hostname va format tekshiruvi (SSRF himoyasi bilan)
* **FR-004:** Provayder orqali media metama'lumotlarini olish (Resolve)
* **FR-005:** Thumbnail, video vaqti va hajmi bo'yicha preview
* **FR-006:** Tasdiqlangan videoni xavfsiz stream bilan yuklab olish
* **FR-007:** Tasdiqlangan rasmni yuklab olish
* **FR-008:** Karusel elementlarini alohida ko'rish va yuklash
* **FR-009:** Ko'p elementli karuselni ZIP formatda arxivlab yuklab olish
* **FR-010:** Stories (faqat provayder tasdiqlaganda)
* **FR-011:** Uch tilni to'liq qo'llab-quvvatlash: English (EN), Русский (RU), O'zbekcha (UZ)
* **FR-012:** Tushunarli xatolar va xavfsiz qayta urinish (retry)
* **FR-013:** Yangi URL uchun natijani tozalash va qayta qidirish
* **FR-014:** Shaxsiy ma'lumotlarni saqlamaslik (Privacy-first)
* **FR-015:** Agregat, shaxssizlashtirilgan yuklab olish statistikasi
* **FR-016:** Ads-ready (alohida ad slot komponentlari, feature flag)

---

### 3. Sahifalar va Routing

* `/[locale]` — Asosiy downloader (Home)
* `/[locale]/instagram-reels-downloader` — Reels uchun SEO sahifasi
* `/[locale]/instagram-photo-downloader` — Rasmlar uchun SEO sahifasi
* `/[locale]/instagram-carousel-downloader` — Karusellar uchun SEO sahifasi
* `/[locale]/instagram-stories-downloader` — Stories SEO sahifasi
* `/[locale]/how-to-download-instagram-videos` — Qo'llanma
* `/[locale]/faq` — Savol-javoblar
* `/[locale]/about` — Loyiha haqida
* `/[locale]/contact` — Aloqa
* `/[locale]/privacy-policy` — Maxfiylik siyosati
* `/[locale]/terms` — Foydalanish shartlari
* `/[locale]/copyright` — Mualliflik huquqi / shikoyat formasi
* `/admin/login` — Admin kirish
* `/admin` — Asosiy boshqaruv paneli
* `/admin/analytics` — Yuklab olishlar va trafik ko'rsatkichlari
* `/admin/jobs` — Resolve va download jarayonlari
* `/admin/providers` — Provayder holati va monitoringi
* `/admin/settings` — Tizim konfiguratsiyasi
* `/admin/reports` — Mualliflik huquqi shikoyatlarini ko'rib chiqish

---

### 4. Xavfsizlik Talablari

1. **SSRF Himoyasi:**
   - Faqat `instagram.com` va uning ruxsat etilgan subdomenlari (`www.instagram.com`).
   - Loopback (`127.0.0.1`), Private IP (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), Link-local (`169.254.0.0/16`) va bulut metadata manzillariga so'rov yuborish butunlay taqiqlanadi.
   - Redirectlar soni cheklangan (max 3) va har bir maqsad qayta tekshiriladi.
2. **Kriptografik Tokenlar:**
   - Yuklab olish havolalari HMAC bilan imzolangan token bilan ta'minlanadi.
   - Token muddati: 5 daqiqa (300 soniya).
3. **Stream Xavfsizligi:**
   - Content-Disposition to'g'ri kodlanadi.
   - `X-Content-Type-Options: nosniff`.
   - Mijoz ulanishni uzsa, upstream oqim darhol to'xtatiladi.
4. **ZIP-Slip Himoyasi:**
   - Arxiv yaratishda fayl nomlari tozalangan bo'lishi va tashqariga chiqish (`../`) ehtimoli bartaraf qilinishi shart.
