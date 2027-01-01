# EFMS REST API Qisqa Ma'lumotnoma

Base URL: `/api/v1` (interaktiv OpenAPI/Swagger: `http://localhost:8000/docs`)

| Guruh | Endpointlar | Tavsif |
|---|---|---|
| Auth (F-01) | `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot-password`, `GET /auth/me` | JWT, RBAC (5 rol), admin 2FA bayrog'i |
| Diagnostika (F-02) | `GET /diagnostic/questions`, `POST /diagnostic/submit` | Boshlang'ich CEFR (A2–C1) baholash |
| CMS (F-03) | `GET /cms/modules`, `GET /cms/lessons/{id}`, `POST /cms/lessons`, `PATCH /cms/lessons/{id}/status` | 8 modul, darslar, ekspert tasdiqlash |
| Lug'at (F-04) | `GET /vocab/terms`, `GET /vocab/due`, `POST /vocab/review`, `POST /vocab/terms` | SM-2 intervalli takrorlash |
| AI Tyutor (F-05) | `POST /tutor/ask` | UZ/RU/EN tushuntirish + manbali RAG javob |
| Virtual bemor (F-06, F-07) | `GET /virtual-patient/scenarios`, `POST /virtual-patient/sessions`, `POST /virtual-patient/sessions/{id}/message`, `POST /virtual-patient/sessions/{id}/evaluate`, `POST /virtual-patient/voice-session` | Matnli suhbat, rubrika, WebRTC ovoz sessiyasi |
| Yozma ish (F-08) | `POST /writing/evaluate`, `GET /writing/submissions` | SOAP / epikriz / yo'llanma xati / esse JSON baho |
| O'qituvchi (F-10) | `GET /teacher/groups`, `GET /teacher/submissions`, `POST /teacher/submissions/{id}/review`, `POST /teacher/assignments` | Bahoni qayta ko'rish va tasdiqlash |
| Progress (F-11) | `GET /progress/summary` | Ko'nikmalar kesimi va zaif mavzular |
| Shikoyat (F-12) | `POST /reports`, `GET /reports`, `PATCH /reports/{id}` | AI xato javoblari ustidan shikoyat |
| Admin | `GET /admin/overview`, `GET /admin/users`, `PATCH /admin/users/{id}/role`, `GET /admin/usage`, `GET /admin/audit-logs`, `GET /admin/ai-config` | Limit, xarajat, audit, model konfiguratsiyasi |

## Virtual bemor gapirish rubrikasi (JSON)

```json
{
  "overall_score": 82,
  "criteria": {
    "clinical_gathering": { "weight": 0.30, "score": 85, "feedback": "..." },
    "language_accuracy": { "weight": 0.25, "score": 80, "feedback": "..." },
    "empathy_plain_language": { "weight": 0.20, "score": 88, "feedback": "..." },
    "fluency_pronunciation": { "weight": 0.15, "score": 76, "feedback": "..." },
    "consultation_structure": { "weight": 0.10, "score": 75, "feedback": "..." }
  },
  "mistakes": [],
  "better_phrases": [],
  "provisional": true,
  "prompt_version": "vp-eval-v1.0"
}
```
