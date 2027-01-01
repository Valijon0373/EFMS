# Tizim arxitekturasi — EFMS

## 1. Umumiy ma'lumot oqimi

```text
Foydalanuvchi (Next.js PWA: UZ/RU/EN)
        │
        ▼
FastAPI Backend (JWT/RBAC → Limit tekshiruvi → PII tozalash → Moderatsiya)
        │
        ├──► PostgreSQL + pgvector (foydalanuvchilar, CMS, ssenariylar, RAG, audit, AI sarfi)
        ├──► Redis (sessiya keshi, kunlik/oylik rate limit)
        ├──► S3-mos ombor (keshlangan audio, rozilik asosida 30 kunlik saqlash)
        └──► AI Gateway (mock | openai)
                 ├── Responses API: gpt-6-luna (tezkor), gpt-6.1-sol (baholash/tyutor)
                 ├── Live API (WebRTC): gpt-live-1.2 (ovozli virtual bemor)
                 ├── Transcription: gpt-transcribe, gpt-live-transcribe
                 └── Moderation: omni-moderation-latest
```

Ovozli suhbatda brauzer hech qachon `OPENAI_API_KEY` ni olmaydi. Backend `/api/v1/virtual-patient/voice-session` orqali foydalanuvchining roziligi (`voice_consent=true`) va daqiqa limitini tekshirib, efemer sessiya tokenini qaytaradi.

## 2. Xavfsizlik va shaxsiy ma'lumotlar (TZ 8-bo'lim)

1. **PII tozalash (`backend/app/core/privacy.py`):** OpenAI ga yuborilishidan oldin ism, familiya, elektron pochta, telefon raqami va talaba ID raqamlari avtomatik maskalanadi.
2. **Haqiqiy bemor ma'lumotlari taqiqi:** Har bir kiritish maydonida ogohlantirish va JShShIR/pasport/telefon kabi naqshlarni aniqlovchi tekshiruv mavjud.
3. **Ovoz roziligi:** Ovozli sessiya faqat alohida rozilik tasdiqlangach ochiladi; audio sukut bo'yicha saqlanmaydi (`STORE_AUDIO_BY_DEFAULT=false`).
4. **Rasmiy baho qoidasi:** AI bergan har qanday yakuniy baho `ai_provisional` holatida saqlanadi; o'qituvchi tasdiqlaganidan keyingina `teacher_approved` (rasmiy) bo'ladi.
5. **Shikoyat tizimi:** Har bir AI javobida `Report` tugmasi mavjud; shikoyatlar `ai_reports` jadvaliga tushib, tibbiy ekspert va administrator tomonidan ko'rib chiqiladi.
6. **Huquqiy eslatma:** Ishga tushirishdan oldin O'zbekiston Respublikasining "Shaxsga doir ma'lumotlar to'g'risida"gi Qonuni (jumladan 2026-yil mart o'zgartirishlari) bo'yicha yuridik ekspertiza o'tkazish majburiy.

## 3. Kontent tasdiqlash oqimi (CMS)

```text
draft (Kontent muharriri)
  └─► in_review (Tibbiy ekspert tekshiruvida)
        ├─► approved (Klinik to'g'ri deb tasdiqlandi) ─► published (Talabalarga ochiq)
        └─► rejected (Tuzatish uchun qaytarildi)
```

## 4. Asosiy ma'lumotlar bazasi jadvallari

- `users`, `roles`, `groups`, `group_members`
- `courses`, `modules`, `lessons`, `quizzes`, `quiz_attempts`
- `vocab_terms`, `vocab_reviews` (SM-2: `ease_factor`, `interval_days`, `repetitions`, `due_at`)
- `clinical_scenarios` (status, CEFR, module, structured patient facts JSON)
- `knowledge_chunks` (`pgvector` embedding ustuni + manba havolasi)
- `vp_sessions`, `vp_messages`, `vp_evaluations` (speaking rubric JSON)
- `writing_submissions` (SOAP/epicrisis/referral/essay + AI JSON + teacher override)
- `assignments`, `ai_reports` (F-12), `ai_usage` (token/daqiqa/xarajat), `audit_logs`
