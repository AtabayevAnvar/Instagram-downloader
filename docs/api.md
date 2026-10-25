# InstaSave — REST API Hujjatlari

Barcha API so'rovlari va javoblari JSON formatida amalga oshiriladi (yuklab olish oqimi bundan mustasno).

Baza URL: `http://localhost:4000/api/v1`

---

## 1. Umumiy Xatolar Formati

```json
{
  "success": false,
  "error": {
    "code": "INVALID_URL",
    "message": "Instagram havolasi noto'g'ri kiritilgan"
  },
  "requestId": "req_8f1a23b9c7"
}
```

HTTP Status Kodlari:
- `200 OK`: Muvaffaqiyatli
- `400 Bad Request`: Noto'g'ri parametr yoki format
- `404 Not Found`: Media topilmadi yoki hisob yopiq
- `410 Gone`: Token muddati tugagan
- `413 Payload Too Large`: Hajm oshib ketdi
- `422 Unprocessable Entity`: Qo'llab-quvvatlanmaydigan kontent
- `429 Too Many Requests`: Rate limit tugadi
- `502 Bad Gateway`: Provayder noto'g'ri javob qaytardi
- `503 Service Unavailable`: Provayder vaqtincha ishlamayapti
- `504 Gateway Timeout`: Provayder vaqtida javob bermadi

---

## 2. Asosiy Endpointlar

### 2.1. Tizim Holati
* **`GET /health`** — Jarayon salomatligi (Process Health).
* **`GET /ready`** — PostgreSQL va Redis tayyorligi (Readiness).

### 2.2. Media Yechish (Resolve)
* **`POST /media/resolve`**
  * **Body:**
    ```json
    {
      "url": "https://www.instagram.com/reel/EXAMPLE/"
    }
    ```
  * **Response (200):**
    ```json
    {
      "success": true,
      "data": {
        "id": "med_93710aef",
        "type": "video",
        "provider": "mock",
        "items": [
          {
            "id": "item_123456",
            "type": "video",
            "mimeType": "video/mp4",
            "filename": "instasave_reel_123456.mp4",
            "sizeBytes": 14200000,
            "downloadAvailable": true,
            "thumbnailUrl": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe"
          }
        ],
        "accessToken": "tok_991823abce",
        "expiresAt": "2026-10-24T13:05:00Z"
      },
      "requestId": "req_1a2b3c"
    }
    ```

* **`GET /media/:id`** — Media ma'lumotlarini olish.
* **`GET /media/:id/items`** — Media elementlari ro'yxati.

### 2.3. Yuklab Olish (Downloads)
* **`POST /downloads`**
  * **Body:**
    ```json
    {
      "itemId": "item_123456",
      "mediaId": "med_93710aef",
      "accessToken": "tok_991823abce"
    }
    ```
  * **Response (200):**
    ```json
    {
      "success": true,
      "data": {
        "downloadUrl": "/api/v1/downloads/tok_crypto_signed_stream_token",
        "expiresAt": "2026-10-24T13:05:00Z"
      }
    }
    ```

* **`GET /downloads/:token`**
  * Binary faylni to'g'ridan-to'g'ri stream qilib beradi.
  * Headers:
    * `Content-Type: video/mp4` yoki `image/jpeg`
    * `Content-Disposition: attachment; filename="instasave_reel_123456.mp4"`
    * `X-Content-Type-Options: nosniff`

### 2.4. Arxivlash (ZIP Archive)
* **`POST /downloads/archive`**
  * Ko'p elementli karusel uchun ZIP arxiv yaratish topshirig'i.
  * Body: `{ "mediaId": "med_93710aef", "accessToken": "..." }`
* **`GET /downloads/archive/:jobId`**
  * ZIP arxiv holati yoki tayyor fayl oqimi.

### 2.5. Shikoyatlar va Mualliflik Huquqi (Reports)
* **`POST /reports`**
  * Body:
    ```json
    {
      "url": "https://www.instagram.com/reel/EXAMPLE/",
      "category": "copyright",
      "email": "owner@example.com",
      "description": "Ushbu kontent mening mualliflik huquqimni buzmoqda"
    }
    ```

### 2.6. Boshqaruv (Admin API)
* `POST /admin/auth/login` — Email va parol bilan kirish, HTTP-only cookie sessiya.
* `POST /admin/auth/logout` — Sessiyani bekor qilish.
* `GET /admin/analytics` — Yuklashlar soni, trafik, muvaffaqiyat foizi.
* `GET /admin/jobs` — Oxirgi resolve va download operatsiyalari.
* `GET /admin/providers` — Provayderlar holati va kvotalari.
* `GET /admin/settings` — Tizim sozlamalari (rate limit, fayl hajmi, ads holati).
* `PUT /admin/settings` — Sozlamalarni yangilash.
* `GET /admin/reports` — Foydalanuvchilar shikoyatlari ro'yxati.
