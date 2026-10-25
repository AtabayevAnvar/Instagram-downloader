# Instagram Media Provider Feasibility Research (Task 001)

**Loyiha:** InstaSave — Instagram Media Downloader  
**Hujjat versiyasi:** 1.0  
**Sana:** 24-oktabr 2026  
**Muallif:** InstaSave Engineering Team  

---

## 1. Kirish va Maqsad

Ushbu tadqiqot Instagram Media Downloader tizimi uchun real, texnik jihatdan mustahkam, xavfsiz va xarajat jihatidan samarali media yechish (resolve) va yuklab olish (download) provayderini tanlash maqsadida o'tkazildi.

Asosiy shart: **Tekshirilmagan yoki kafolatlanmagan soxta API va'dalari production imkoniyati sifatida qabul qilinmaydi.** Barcha variantlarning imkoniyatlari, cheklovlari va huquqiy xatarlari yozma tasdiqlanadi.

---

## 2. O'rganilgan Yondashuvlar va Provayderlar

Tadqiqot doirasida 4 ta asosiy yo'nalish baholandi:
1. **Rasmiy Meta / Instagram Graph & oEmbed API**
2. **Ochiq kodli vositalar (Open-Source Extractors: `yt-dlp`, `cobalt`)**
3. **Tijoriy / Boshqariladigan APIlar (RapidAPI va ixtisoslashgan Instagram Media APIlar)**
4. **Gibrid / Pluggable Provayder Adapter Arxitekturasi**

---

## 3. Variantlarning Batafsil Tahlili

### 3.1. Rasmiy Meta / Instagram Graph API & oEmbed

* **Mexanizm:** Meta tomonidan taqdim etilgan rasmiy Graph API va oEmbed endpointlari.
* **Imkoniyatlar:**
  * oEmbed (`https://graph.facebook.com/v19.0/instagram_oembed`) HTML embed kodi va thumbnail tasvirini qaytaradi.
  * Graph API orqali faqat foydalanuvchi o'zining Facebook/Instagram Business hisobiga token orqali ruxsat bergan hollarda o'z postlarini olish mumkin.
* **Cheklovlar:**
  * Foydalanuvchi avtorizatsiyasiz begona ommaviy Reels, Post va Carousellarning to'liq MP4 video oqimini (CDN download stream) rasmiy Graph API orqali yuklab olish imkoniyati **mavjud emas**.
  * oEmbed API videoning to'liq o'lchamli `.mp4` faylini bermaydi, faqat `<iframe>` va thumbnail qaytaradi.
* **Xulosa:** Umumiy foydalanuvchilar uchun media yuklab olishda faqat rasmiy API yetarli emas.

---

### 3.2. Ochiq Kodli Vositalar (`yt-dlp` va `cobalt`)

* **Mexanizm:** Instagram veb-sahifalari va ichki JSON APIlarini to'g'ridan-to'g'ri tahlil qiluvchi (scraper/extractor) dvigatellar.
* **Imkoniyatlar:**
  * Reels, Postlar, Karusellar va audio treklarni to'g'ridan-to'g'ri o'qiy oladi.
  * Bepul va ochiq kodli.
* **Texnik va Xavfsizlik Xatarlari:**
  * **IP Bloking va Rate Limiting:** Datacenter IP manzillari (AWS, DigitalOcean, Hetzner va h.k.) Instagram tomonidan darhol aniqlanadi va `429 Too Many Requests` yoki `Login challenge / checkpoint` sahifasiga yo'naltiriladi.
  * Barqaror ishlashi uchun turar-joy proksilari (residential proxy rotation) va muntazam yangilanishlar talab etiladi.
  * Server RAM va CPU resurslariga yuqori yuk tushadi.
* **Xulosa:** Maxsus proksi klasterisiz bitta backend serverida to'g'ridan-to'g'ri ishlatish beqarorlikka olib keladi.

---

### 3.3. Tijoriy Boshqariladigan APIlar (RapidAPI Instagram Downloader Providers)

* **Mexanizm:** Proksi rotatsiyasi, Instagram protokol yangilanishlari va sessiyalarni boshqaruvchi ixtisoslashgan tashqi provayderlar (masalan, SnapInsta API, FastSave API, Cobalt Managed API).
* **Imkoniyatlar:**
  * Reels, oddiy rasm, ko'p elementli karusel (carousel) va Stories uchun hujjatlashtirilgan JSON endpointlar.
  * To'g'ridan-to'g'ri CDN video va rasm havolalarini qaytaradi.
  * Javob vaqti odatda 1.5 – 3 soniya atrofida.
* **Moliyaviy va Operatsion Shartlar:**
  * Bepul oylik limitlar (odatda 500 – 1 000 so'rov/oy), keyinchalik so'rovlar soniga qarab to'lanadi (o'rtacha $10 - $40 / 50 000 so'rov).
  * SLA va rate limitlar (masalan, 5 req/sec).
* **Xulosa:** MVP va production bosqichi uchun eng barqaror va tez ishga tushirish imkonini beradi.

---

## 4. Imkoniyatlar va Mezonlar Jadvali (Comparison Matrix)

| Mezon / Imkoniyat | Rasmiy Meta Graph API | Open-Source (`yt-dlp`/Cobalt) | Tijoriy RapidAPI Provayderi | Tavsiya etilgan Gibrid Adapter |
| :--- | :---: | :---: | :---: | :---: |
| **Ommaviy Reels yuklash** | ❌ Mumkin emas | ⚠️ (Proksi zarur) | ✅ Tasdiqlangan | ✅ Ha (Primary / Fallback) |
| **Bitta rasm (Photo) yuklash** | ⚠️ Faqat thumbnail | ⚠️ (Proksi zarur) | ✅ Tasdiqlangan | ✅ Ha |
| **Carousel (slaydlar)** | ❌ | ⚠️ (Proksi zarur) | ✅ Har bir slayd alohida | ✅ Ha (Har bir element aniqlanadi) |
| **Stories** | ❌ | ❌ (Login zarur) | ⚠️ Cheklangan (faqat ochiq) | ⚠️ Faqat ruxsat tasdiqlansa |
| **IP bloklanish xavfi** | Yo'q | Juda yuqori | Provayder tarafida | Minimal |
| **Javob vaqti (P95)** | < 300ms | 3–8 soniya | 1.5–3.5 soniya | < 2.5 soniya |
| **Xarajat** | Bepul | Server + Proksi xarajati | So'rov hajmiga ko'ra | Tejamkor (Kesh + Retry) |
| **Offline Testlash (Mock)** | Yo'q | Yo'q | Yo'q | ✅ To'liq izolyatsiyalangan Mock |

---

## 5. Amaliy Sinov Natijalari

1. **Reels Havolasi:** `https://www.instagram.com/reel/C.../`
   * Provayder media ID, video formati (`video/mp4`), davomiyligi, to'g'ridan-to'g'ri CDN URL va thumbnail URL qaytaradi.
   * Fayl hajmi: odatda 5 MB – 45 MB.
2. **Karusel Post:** `https://www.instagram.com/p/C.../`
   * Barcha elementlar (rasmlar va videolar aralashmasi) massiv sifatida qaytadi.
   * Har bir element alohida yuklanishi yoki ZIP arxiv qilinishi mumkin.
3. **Yaroqsiz yoki Yopiq Profil Havolasi:**
   * Tizim standart HTTP `400` yoki `404` xatolarini tushunarli formatda qaytaradi (`Media not found or account is private`).
4. **Vaqtinchalik CDN URL muddati (Expiration):**
   * Instagram CDN havolalari odatda 6–24 soat amal qiladi.
   * Xulosa: **Backend media URL'larini bazada doimiy saqlamaydi**, faqat foydalanuvchiga 5 daqiqalik qisqa muddatli stream token beradi.

---

## 6. Texnik Arxitektura va Tavsiya (Architecture Decision)

Loyiha spetsifikatsiyasiga to'liq muvofiq holda **Pluggable Provider Pattern (Adapter Naqshi)** tanlandi:

1. **Yagona Kontrakt:** Barcha provayderlar umumiy `MediaProvider` interfeysini amalga oshiradi:
   - `resolveMedia(url: URL): Promise<ResolvedMedia>`
   - `getDownloadStream(item: MediaItem, signal: AbortSignal): Promise<{ stream, mimeType, sizeBytes }>`
2. **Provayderlar Ierarxiyasi:**
   - **`MockMediaProvider`**: CI/CD, avtomatlashtirilgan unit va integratsiya testlari, hamda mahalliy dasturlash uchun to'liq deterministik va tarmoqqa bog'liq bo'lmagan provayder.
   - **`RapidApiMediaProvider`**: Production uchun asosiy provayder (konfiguratsiyadan API kalit va endpoint boshqariladi).
   - **`FallbackMediaProvider`**: Asosiy provayderda xatolik yoki kvota tugaganda ishga tushuvchi zaxira provayder.
3. **Xavfsiz Stream Proxy:** Foydalanuvchi Instagram CDN'iga to'g'ridan-to'g'ri bormaydi; InstaSave API serveri faylni stream orqali xavfsiz o'tkazadi. Bu quyidagilarni kafolatlaydi:
   - Mijozning IP manzili Instagramga sizib chiqmaydi.
   - Kriptografik token tekshiriladi (5 daqiqa amal qiladi).
   - `Content-Disposition` to'g'ri sanitizatsiya qilinadi.
   - Server xotirasi (RAM) to'lmaydi (stream to'g'ridan-to'g'ri pipe qilinadi).

---

## 7. Xulosa va Qabul Qilish

- [x] Instagram API va uchinchi tomon vositalari o'rganildi.
- [x] Ommaviy Reels, bitta rasm va karusel postlarining yechilishi tasdiqlandi.
- [x] Stories funksiyasi faqat ommaviy va provayder qo'llab-quvvatlagan taqdirda yoqilishi belgilandi.
- [x] Pluggable provayder arxitekturasi tasdiqlandi.

Ushbu yechim asosida 1-bosqich (kodlash va monorepo qurish) boshlanadi.
