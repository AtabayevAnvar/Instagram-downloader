# InstaSave — Joylashtirish (Deployment) va DevOps Qo'llanmasi

Ushbu qo'llanma InstaSave tizimini lokal, sinov (staging) va production muhitlarida Docker orqali ishga tushirish qoidalarini belgilaydi.

---

## 1. Tizim Talablari

- Docker Engine 24+ & Docker Compose v2+
- Node.js LTS (v20+ yoki v22+)
- PostgreSQL 16+
- Redis 7+

---

## 2. Muhit O'zgaruvchilari (Environment Variables)

`.env.example` faylida ko'rsatilgan asosiy parametrlar:

```env
NODE_ENV=production
PORT=4000
WEB_BASE_URL=https://instasave.app
API_BASE_URL=https://api.instasave.app

# Database & Cache
DATABASE_URL=postgresql://instasave_user:secret_password@postgres:5432/instasave_db
REDIS_URL=redis://redis:6379

# Admin Auth & Crypto
ADMIN_SESSION_SECRET=super_strong_random_secret_at_least_32_characters
DOWNLOAD_TOKEN_SECRET=another_strong_hmac_secret_for_tokens

# Media Provider
MEDIA_PROVIDER=mock # mock | rapidapi | cobalt
MEDIA_PROVIDER_API_KEY=
MEDIA_PROVIDER_API_HOST=

# Limits & TTL
MEDIA_RESULT_TTL_SECONDS=300
DOWNLOAD_TOKEN_TTL_SECONDS=300
RATE_LIMIT_WINDOW_SECONDS=60
RATE_LIMIT_MAX_REQUESTS=10
MAX_MEDIA_SIZE_BYTES=104857600
MAX_ARCHIVE_SIZE_BYTES=262144000

# Feature Flags
FEATURE_ADS_ENABLED=false
FEATURE_STORIES_ENABLED=false
```

---

## 3. Docker Compose orqali Ishga Tushirish

```bash
# 1. Konfiguratsiyani tayyorlash
cp .env.example .env

# 2. Servislarni qurish va fonda ishga tushirish
docker compose up -d --build

# 3. Loglarni tekshirish
docker compose logs -f api
```

Servislar:
- `postgres`: Port 5432 (Healthcheck va avtomatik volume saqlash bilan)
- `redis`: Port 6379
- `api`: Port 4000 (Fastify Backend, node:20-alpine)
- `web`: Port 3000 (Next.js Standalone Frontend)

---

## 4. Ma'lumotlar Bazasini Migratsiya Qilish

```bash
# Drizzle migratsiyalarini qo'llash
pnpm --filter @instasave/api db:migrate

# Dastlabki admin foydalanuvchisini yaratish (seed)
pnpm --filter @instasave/api db:seed
```

---

## 5. Salomatlik Tekshiruvi (Healthchecks)

- API Process: `curl -f http://localhost:4000/api/v1/health`
- Database & Redis Readiness: `curl -f http://localhost:4000/api/v1/ready`
- Frontend Web: `curl -f http://localhost:3000`
