# InstaSave — Favqulodda Vaziyatlar (Incident Response) Qo'llanmasi

Ushbu runbook provayderdagi uzilishlar, kiberhujumlar va limitlar tugaganda tizim ma'murlari uchun ko'rsatmalarni o'z ichiga oladi.

---

## 1. Provayder Uzilishi (Provider Outage / 502/503 Xatolar)

### Alomatlar:
- `/api/v1/media/resolve` so'rovlarida `PROVIDER_UNAVAILABLE` yoki `PROVIDER_TIMEOUT` ko'payishi.
- P99 kechikish 15 soniyadan oshishi.

### Harakatlar:
1. Admin panelga kiring: `/admin/providers`
2. Asosiy provayder holatini tekshiring.
3. Agar provayder uzilgan bo'lsa:
   - Zaxira provayderga (Fallback Provider) o'tkazing:
     `PUT /api/v1/admin/settings` -> `{"activeProvider": "fallback"}`
   - Yoki vaqtinchalik xizmat texnik xizmat ko'rsatish rejimiga o'tkaziladi.
4. Foydalanuvchilarga tushunarli xabar beriladi ("Manba vaqtida javob bermadi. Keyinroq urinib ko'ring").

---

## 2. Provayder Kvotasining Tugashi (Quota Exhaustion / Rate Limit)

### Alomatlar:
- Tashqi provayder `429 Too Many Requests` yoki `Quota Exceeded` qaytarishi.

### Harakatlar:
1. Provayder dashboardida kredit/balans holatini tekshirish.
2. Agar reja limiti tugagan bo'lsa, tarifni kengaytirish yoki ikkinchi API kalitiga almashtirish:
   - Environment o'zgaruvchisini yangilash: `MEDIA_PROVIDER_API_KEY=...`
3. Shubhali IP manzillarni vaqtincha bloklash (agar bitta manzil ko'p so'rov yuborayotgan bo'lsa).

---

## 3. DoS yoki Keng Ko'lamli So'rov Hujumi

### Harakatlar:
1. Nginx yoki Cloudflare qatlamida Rate Limiting qoidalarini kuchaytirish.
2. Fastify ichki `rate-limit` parametrlarini vaqtincha pasaytirish:
   - Masalan, 1 daqiqada 5 tagacha cheklash.
3. Shubhali user-agent va IP diapazonlarini bloklash.

---

## 4. DMCA / Mualliflik Huquqi Shikoyati (Copyright Report)

1. Foydalanuvchi yoki muallif `/[locale]/copyright` sahifasi orqali shaklni to'ldiradi.
2. Murojaat `/admin/reports` bo'limida aks etadi.
3. Moderator 24 soat ichida murojaatni ko'rib chiqadi va tegishli URL'ni blok-ro'yxatga kiritadi (`app_settings` / `blocked_urls`).
