# InstaSave — Xavfsizlik Arxitekturasi va Standartlari

Ushbu hujjat InstaSave tizimida ko'zda tutilgan kiberxavfsizlik choralari, SSRF, token autentifikatsiyasi va fayl oqimlari himoyasini belgilaydi.

---

## 1. SSRF (Server-Side Request Forgery) Himoyasi

Tizim foydalanuvchi kiritgan URL bo'yicha tashqi so'rov yuborgani sababli, SSRF eng jiddiy xatarlardan biridir.

Qo'llanilgan choralar:
1. **Qat'iy Hostname Allowlist:**
   - Faqat `instagram.com` va `www.instagram.com` domenlari qabul qilinadi.
   - Har qanday begona domen, soxta subdomen (`instagram.com.evil.com`) yoki IP-manzil darhol rad etiladi.
2. **Protokol Cheklovi:**
   - Faqat `https://` protokoli qabul qilinadi. `http://`, `file://`, `ftp://`, `gopher://` bloklanadi.
3. **DNS Tekshiruvi va IP Filtr:**
   - Host IP ga resolve qilinganda, quyidagi IP diapazonlari darhol bloklanadi:
     - `127.0.0.0/8` (Loopback)
     - `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` (RFC 1918 Private networks)
     - `169.254.0.0/16` (Link-Local / AWS/GCP Metadata Service `169.254.169.254`)
     - `::1`, `fc00::/7`, `fe80::/10` (IPv6 Loopback va Private)
4. **Redirect Boshqaruvi:**
   - Agar tashqi manba redirect qilsa, yo'naltirilgan yangi manzil xuddi shu allowlist va IP filtrdan qayta o'tadi. Maksimal redirectlar soni: 3.

---

## 2. Kriptografik Tokenlar va Ruxsatlar

- Foydalanuvchiga hech qachon to'g'ridan-to'g'ri Instagram CDN manbasi yoki ichki API kalitlari ko'rsatilmaydi.
- Yuklab olish uchun **HMAC-SHA256** asosidagi qisqa muddatli token yaratiladi.
- Token ichida: `mediaId`, `itemId`, `expiryTimestamp`, va `signature`.
- **TTL (Yashash muddati):** 300 soniya (5 daqiqa). Muddat o'tgach, server `410 Gone` xatosini qaytaradi.

---

## 3. Fayl va Oqim (Stream) Xavfsizligi

1. **Memory Exhaustion (RAM to'lib qolishi) Himoyasi:**
   - Katta videolar (100 MB gacha) butunlay server xotirasiga o'qilmaydi.
   - Upstream HTTP stream to'g'ridan-to'g'ri Fastify javob oqimiga (Node.js `pipeline`) ulanadi.
2. **Client Disconnect Boshqaruvi:**
   - Agar foydalanuvchi yuklash paytida brauzerni yopsa yoki bekor qilsa, `AbortController` orqali Instagram CDN'dan olinayotgan manba ham bekor qilinadi.
3. **MIME va Header Sanitizatsiyasi:**
   - Fayl nomidagi xavfli belgilar (`..`, `/`, `\`, `\0`, `\r\n`) to'liq tozalanadi.
   - `Content-Disposition: attachment; filename="instasave_..."` RFC 5987 / RFC 6266 ga mos formatlanadi.
   - `X-Content-Type-Options: nosniff` MIME-sniffing hujumlarini oldini oladi.

---

## 4. ZIP-Slip Himoyasi

Karusellarni arxivlashda har bir fayl nomi sanitizatsiya qilinadi:
- Arxiv ichidagi fayllar qat'iy ravishda `media_1.jpg`, `media_2.mp4` kabi formatda joylashtiriladi.
- Tashqi kataloglarga (`../../etc/passwd`) yo'l ochuvchi hech qanday simvol o'tkazilmaydi.

---

## 5. Rate Limiting va DoS Himoyasi

- IP bo'yicha cheklov: 1 daqiqada maksimal 10 ta resolve so'rovi.
- URL maksimal uzunligi: 2 048 belgi.
- Request body maksimal hajmi: 16 KB.
- Admin login uchun brute-force himoyasi: 5 daqiqada 5 ta xato urinishdan so'ng vaqtinchalik blok.
