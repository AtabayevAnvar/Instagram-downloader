# InstaSave — Instagram Media Downloader Platform

> High performance, secure, responsive, utility-first Instagram Media Downloader web platform built according to Technical Specification v1.0.

[![Node Version](https://img.shields.io/badge/Node.js-LTS-339933?logo=node.js)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14_App_Router-000000?logo=next.js)](https://nextjs.org/)
[![Fastify](https://img.shields.io/badge/Fastify-4.x-000000?logo=fastify)](https://fastify.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)](https://www.docker.com/)

---

## 🌟 Asosiy Imkoniyatlar (Key Features)

* **Ko'p formatli media yechish (Resolve):** Instagram Reels, bitta rasm (Photo) va ko'p elementli Karusellar (Carousels).
* **ZIP Arxiv:** Karuseldagi barcha slaydlarni bir zumda bitta ZIP arxiv fayliga jamlab yuklab olish (ZIP-slip himoyalangan).
* **Xavfsiz Stream Proxy:** Instagram CDN havolasi mijozga oshkor etilmaydi; Fastify oqimli proxy orqali xotirani to'ldirmasdan (RAM-safe) uzatiladi.
* **Kriptografik Tokenlar:** HMAC-SHA256 qisqa muddatli (5 daqiqalik TTL) yuklab olish tokenlari.
* **SSRF va Ichki Tarmoq Himoyasi:** Loopback, RFC1918 xususiy tarmoqlari va AWS/GCP bulut metadata (`169.254.169.254`) manzillariga so'rov yuborish butunlay taqiqlangan.
* **Ko'p Tilli Interfeys (i18n):** English (`en`), Русский (`ru`), O‘zbekcha (`uz`) to'liq qo'llab-quvvatlangan.
* **To'liq Admin Paneli:** Statistika, oxirgi resolve/download ishlari, provayder holati, sozlamalar va DMCA/mualliflik shikoyatlari boshqaruvi.
* **SEO & Performance:** Kanonik havolalar, hreflang, sitemap.xml, robots.txt va OpenGraph metama'lumotlari.

---

## 📁 Papkalar Strukturasi (Monorepo)

```
instasave/
├── apps/
│   ├── web/                     # Next.js 14 App Router, Tailwind CSS, i18n
│   │   ├── messages/            # en.json, ru.json, uz.json
│   │   ├── src/app/[locale]/    # Home, Reels, Photos, Carousel, Guide, FAQ, Legal
│   │   ├── src/app/admin/       # Admin login & dashboard
│   │   ├── src/components/      # UI, layout, downloader, media-preview, feedback
│   │   └── src/features/        # resolve-media, language-switcher
│   └── api/                     # Node.js LTS, Fastify, TypeScript backend
│       ├── src/config/          # Zod env tekshiruvi
│       ├── src/security/        # SSRF guard, URL validator, HMAC token service, sanitizer
│       ├── src/modules/         # media, downloads, providers, admin, reports
│       ├── src/db/              # Drizzle ORM sxemasi & client
│       └── src/workers/         # cleanup.worker.ts (TTL tozalash)
├── packages/
│   ├── contracts/               # Shared TypeScript types & MediaProvider contract
│   ├── schemas/                 # Shared Zod validation schemas
│   ├── i18n/                    # Shared dictionary & translation key parity tests
│   ├── tsconfig/                # Shared base, node, nextjs tsconfig
│   └── eslint-config/           # Monorepo eslint configuration
├── infrastructure/
│   └── docker/                  # Dockerfile.api & Dockerfile.web
├── docs/                        # Rasmiy spetsifikatsiyalar va texnik hujjatlar
│   ├── provider-evaluation.md   # Task 001 - Provider feasibility research
│   ├── technical-specification.md
│   ├── api.md
│   ├── security.md
│   ├── deployment.md
│   └── incident-response.md
├── docker-compose.yml           # Postgres, Redis, API, Web
├── package.json
├── pnpm-workspace.yaml
└── .env.example
```

---

## 🚀 Ishga Tushirish (Quick Start)

### 1. Bog'liqliklarni o'rnatish
```bash
# pnpm orqali barcha monorepo paketlarini o'rnatish
pnpm install
```

### 2. Muhit parametrlarini sozlash
```bash
cp .env.example .env
```

### 3. Dasturlash (Development) rejimida ishga tushirish
```bash
# Barcha servislarni bir vaqtda ishga tushirish (Web: 3000, API: 4000)
pnpm dev

# Yoki alohida:
pnpm dev:api    # Fastify backend (http://localhost:4000)
pnpm dev:web    # Next.js frontend (http://localhost:3000)
```

API Swagger OpenAPI hujjati: [http://localhost:4000/docs](http://localhost:4000/docs)  
Admin panel: [http://localhost:3000/admin](http://localhost:3000/admin) (Email: `admin@instasave.app`, Parol: `AdminPassword123!`)

---

## 🧪 Testlarni Ishga Tushirish

```bash
# i18n tarjima kalitlarining 100% muvofiqligi testi
node packages/i18n/tests/check-keys.mjs

# Backend xavfsizlik va API integratsiya testlari (Vitest)
pnpm --filter @instasave/api test
```

---

## 🐳 Docker Compose orqali Ishga Tushirish

```bash
docker compose up -d --build
```
Servislar:
* PostgreSQL 16 (Port 5432)
* Redis 7 (Port 6379)
* API Gateway (Port 4000)
* Web Frontend (Port 3000)

---

## 📄 Litsenziya va Huquqiy Eslatma

Ushbu dastur faqat shaxsiy va qonuniy arxivlash maqsadlarida foydalanish uchun mo'ljallangan. InstaSave Meta Platforms, Inc. yoki Instagram bilan aloqador emas.
