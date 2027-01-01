# English for Medical Students (EFMS)

> Tibbiyot talabalari uchun kasbiy ingliz tili (CEFR A2–C1) o‘qitish platformasi — OpenAI Responses API va Live API (WebRTC) imkoniyatlariga asoslangan MVP.

> **Muhim ogohlantirish:** Platforma faqat o‘quv vositasidir. U tashxis qo‘yish, davolash bo‘yicha tavsiya berish yoki haqiqiy bemor ma’lumotlarini qayta ishlash uchun mo‘ljallanmagan.

## Asosiy imkoniyatlar (TZ 1.0 bo‘yicha majburiy — M)

| ID | Funksiya | Holat |
|---|---|---|
| F-01 | Ro‘yxatdan o‘tish, kirish, parolni tiklash, 5 rol asosida RBAC | MVP |
| F-02 | Diagnostik test va boshlang‘ich CEFR (A2–C1) bahosi | MVP |
| F-03 | 8 modul, darslar va testlar CMS (tibbiy ekspert tasdiqlash oqimi bilan) | MVP |
| F-04 | SM-2 intervalli takrorlashga asoslangan tibbiy lug‘at va fleshkartalar | MVP |
| F-05 | AI tyutor (o‘zbek, rus, ingliz tillarida tushuntirish + manbali RAG javob) | MVP |
| F-06 | Virtual bemor (matnli suhbat) + 5 mezonli gapirish rubrikasi (30/25/20/15/10%) | MVP |
| F-07 | Virtual bemor (ovozli suhbat, WebRTC sessiya endpointi, rozilik, transkript) | MVP |
| F-08 | SOAP, epikriz, yo‘llanma xati va esse yozuvlarini avtomatik tekshirish | MVP |
| F-10 | O‘qituvchi kabineti: guruhlar, topshiriqlar, AI bahosini ko‘rib chiqish/tasdiqlash | MVP |
| F-11 | Progress paneli va zaif mavzular bo‘yicha tavsiyalar | MVP |
| F-12 | Har bir AI javobida xato/noaniqlik haqida shikoyat tugmasi | MVP |

## Texnologik stek

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, PWA, i18n (`uz`, `ru`, `en`)
- **Backend:** Python FastAPI, SQLAlchemy 2.0 (async), PostgreSQL + `pgvector`, Redis
- **AI Gateway:** Konfiguratsiya orqali boshqariladigan adapter (`mock` yoki `openai`) — Responses API (`gpt-6-luna`, `gpt-6.1-sol`), Live API (`gpt-live-1.2`), Moderation (`omni-moderation-latest`), Transcribe (`gpt-transcribe`, `gpt-live-transcribe`). Eski/yopilayotgan modellar va Assistants API ishlatilmaydi.

## Tezkor ishga tushirish

### 1. Docker Compose bilan (to‘liq stek: PostgreSQL + Redis + Backend + Frontend)

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API & Swagger: http://localhost:8000/docs
- Demo hisoblar (seed qilingan):
  - Talaba: `student@efms.uz` / `Student123!`
  - O‘qituvchi: `teacher@efms.uz` / `Teacher123!`
  - Kontent muharriri: `editor@efms.uz` / `Editor123!`
  - Tibbiy ekspert: `expert@efms.uz` / `Expert123!`
  - Administrator: `admin@efms.uz` / `Admin123!`

### 2. Faqat Frontend (avtonom demo rejimda — Python/Docker’siz)

Frontend backend mavjud bo‘lmaganda avtomatik ravishda lokal demo rejimda ishlaydi (`NEXT_PUBLIC_DEMO_MODE=auto`):

```bash
cd frontend
npm install
npm run dev
```

So‘ng brauzerda http://localhost:3000 manzilini oching.

### 3. OpenAI API ni yoqish

`.env` faylida quyidagilarni sozlang (API kaliti faqat serverda saqlanadi, brauzerga uzatilmaydi):

```env
AI_PROVIDER_MODE=openai
OPENAI_API_KEY=sk-...
```

Model nomlarini `.env` orqali kodni o‘zgartirmasdan almashtirish mumkin.

## Hujjatlar

- [Arxitektura va xavfsizlik](docs/architecture.md)
- [REST API va Structured Outputs](docs/api.md)
- [Promptlar va rubrikalar](backend/prompts/registry.json)
