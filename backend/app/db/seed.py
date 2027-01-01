"""Seed data aligned with TZ Section 3 (8 modules, demo accounts, approved clinical scenarios)."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.db.models import (
    Assignment,
    CEFRLevel,
    ClinicalScenario,
    ContentStatus,
    GroupMember,
    KnowledgeChunk,
    Lesson,
    Module,
    StudyGroup,
    User,
    UserRole,
    VocabTerm,
)

MODULES_DATA = [
    (
        1,
        "medical-terminology",
        "Tibbiy terminologiya",
        "Медицинская терминология",
        "Medical Terminology",
        "Lotin va yunon ildizlari, prefiks va suffikslar",
        "Латинские и греческие корни, префиксы и суффиксы",
        "Latin and Greek roots, prefixes, and suffixes",
    ),
    (
        2,
        "anatomy-physiology",
        "Anatomiya va fiziologiya",
        "Анатомия и физиология",
        "Anatomy & Physiology",
        "Organ tizimlari, funksiyalarni tasvirlash",
        "Системы органов, описание функций",
        "Organ systems and describing functions",
    ),
    (
        3,
        "history-taking",
        "Anamnez yig‘ish",
        "Сбор анамнеза",
        "History Taking",
        "Shikoyatlar, og‘riqni so‘rash, oilaviy anamnez",
        "Жалобы, расспрос о боли, семейный анамнез",
        "Chief complaints, pain history (SOCRATES), family history",
    ),
    (
        4,
        "physical-examination",
        "Fizikal ko‘rik",
        "Физикальный осмотр",
        "Physical Examination",
        "Ko‘rsatmalar berish, rozilik olish",
        "Дача инструкций, получение согласия",
        "Giving clear instructions and obtaining consent",
    ),
    (
        5,
        "patient-explanation",
        "Bemorga tushuntirish",
        "Объяснение пациенту",
        "Patient Explanation",
        "Sodda til, empatiya, yomon xabarni yetkazish",
        "Простой язык, эмпатия, сообщение плохих новостей",
        "Plain language, empathy, and breaking bad news",
    ),
    (
        6,
        "clinical-communication",
        "Klinik muloqot",
        "Клиническая коммуникация",
        "Clinical Communication",
        "Holatni taqdim etish, SBAR, navbat topshirish",
        "Презентация случая, SBAR, передача смены",
        "Case presentation, SBAR, and clinical handover",
    ),
    (
        7,
        "medical-writing",
        "Tibbiy yozuv",
        "Медицинская документация",
        "Medical Writing",
        "SOAP yozuvi, epikriz, yo‘llanma xati",
        "Запись SOAP, эпикриз, направление",
        "SOAP notes, discharge summaries, and referral letters",
    ),
    (
        8,
        "scientific-english",
        "Ilmiy ingliz tili",
        "Научный английский",
        "Scientific English",
        "Maqola o‘qish, abstrakt yozish, taqdimot",
        "Чтение статей, написание абстракта, презентации",
        "Reading papers, writing abstracts, and presentations",
    ),
]


async def seed_database(db: AsyncSession) -> None:
    existing_user = await db.execute(select(User).limit(1))
    if existing_user.scalar_one_or_none() is not None:
        return

    # 1. Demo accounts for all 5 TZ roles
    student = User(
        email="student@efms.uz",
        full_name="Aziza Karimova",
        hashed_password=hash_password("Student123!"),
        role=UserRole.STUDENT,
        preferred_locale="uz",
        cefr_level=CEFRLevel.B1,
    )
    teacher = User(
        email="teacher@efms.uz",
        full_name="Dilshod Rahimov",
        hashed_password=hash_password("Teacher123!"),
        role=UserRole.TEACHER,
        preferred_locale="uz",
        cefr_level=CEFRLevel.C1,
    )
    editor = User(
        email="editor@efms.uz",
        full_name="Malika Yusupova",
        hashed_password=hash_password("Editor123!"),
        role=UserRole.EDITOR,
        preferred_locale="ru",
        cefr_level=CEFRLevel.C1,
    )
    expert = User(
        email="expert@efms.uz",
        full_name="Dr. Sardor Toshmatov",
        hashed_password=hash_password("Expert123!"),
        role=UserRole.MEDICAL_EXPERT,
        preferred_locale="en",
        cefr_level=CEFRLevel.C1,
    )
    admin = User(
        email="admin@efms.uz",
        full_name="Nodir Alimov",
        hashed_password=hash_password("Admin123!"),
        role=UserRole.ADMIN,
        preferred_locale="uz",
        cefr_level=CEFRLevel.C1,
        two_factor_enabled=True,
    )
    db.add_all([student, teacher, editor, expert, admin])
    await db.flush()

    # 2. Study group & assignment
    group = StudyGroup(name="304-Davolash (B1-B2)", teacher_id=teacher.id, target_cefr=CEFRLevel.B2)
    db.add(group)
    await db.flush()
    db.add(GroupMember(group_id=group.id, student_id=student.id))
    db.add(
        Assignment(
            group_id=group.id,
            teacher_id=teacher.id,
            title="Chest Pain History Taking (SOCRATES)",
            task_type="vp",
            due_date="2027-01-10",
            instructions="Complete the virtual patient chest pain scenario and ask at least 6 SOCRATES questions.",
        )
    )

    # 3. 8 Curriculum modules
    module_map: dict[int, Module] = {}
    for order_idx, slug, tuz, tru, ten, duz, dru, den in MODULES_DATA:
        mod = Module(
            order_index=order_idx,
            slug=slug,
            title_uz=tuz,
            title_ru=tru,
            title_en=ten,
            description_uz=duz,
            description_ru=dru,
            description_en=den,
        )
        db.add(mod)
        await db.flush()
        module_map[order_idx] = mod

    # 4. Sample Lessons
    lessons = [
        Lesson(
            module_id=module_map[1].id,
            title_en="Common Prefixes and Suffixes in Cardiology",
            title_uz="Kardiologiyada asosiy prefiks va suffikslar",
            title_ru="Основные префиксы и суффиксы в кардиологии",
            cefr_level=CEFRLevel.A2,
            objective="Decode unfamiliar cardiac terms using Greek and Latin roots (brady-, tachy-, -itis, -megaly).",
            reading_material=(
                "Medical terms are built from three parts: prefix, root, and suffix. "
                "For example, 'bradycardia' combines brady- (slow), cardi- (heart), and -ia (condition). "
                "'Pericarditis' refers to inflammation (-itis) around (peri-) the heart."
            ),
            audio_script="Doctor: The ECG shows sinus bradycardia, which means a slow heart rate under 60 beats per minute.",
            exercises_json=[
                {"prompt": "What does 'tachy-' mean?", "answer": "fast"},
                {"prompt": "What does '-itis' mean?", "answer": "inflammation"},
            ],
            quiz_json=[
                {
                    "q": "Which term describes an enlarged heart?",
                    "options": ["Cardiomegaly", "Carditis", "Bradycardia", "Endocarditis"],
                    "answer": 0,
                }
            ],
            status=ContentStatus.PUBLISHED,
            created_by_id=editor.id,
            approved_by_id=expert.id,
        ),
        Lesson(
            module_id=module_map[3].id,
            title_en="Exploring Pain with SOCRATES",
            title_uz="SOCRATES yordamida og‘riqni so‘rash",
            title_ru="Расспрос о боли по методу SOCRATES",
            cefr_level=CEFRLevel.B1,
            objective="Take a structured pain history covering Site, Onset, Character, Radiation, Associations, Time course, Exacerbating factors, and Severity.",
            reading_material=(
                "The SOCRATES mnemonic helps clinicians gather complete pain information systematically. "
                "Open with patient-friendly questions: 'Where exactly is the pain?', 'When did it start?', "
                "'Does it spread anywhere?', and 'On a scale from 0 to 10, how severe is it?'"
            ),
            audio_script="Student: Can you point to where the pain is? Patient: Right here in the center of my chest.",
            exercises_json=[
                {"prompt": "Write a polite question for Radiation (R).", "answer": "Does the pain spread anywhere else?"},
            ],
            quiz_json=[
                {
                    "q": "In SOCRATES, what does 'A' stand for?",
                    "options": ["Age", "Associations", "Allergies", "Anatomy"],
                    "answer": 1,
                }
            ],
            status=ContentStatus.PUBLISHED,
            created_by_id=editor.id,
            approved_by_id=expert.id,
        ),
        Lesson(
            module_id=module_map[6].id,
            title_en="Structured Handover with SBAR",
            title_uz="SBAR orqali navbat topshirish",
            title_ru="Передача смены по протоколу SBAR",
            cefr_level=CEFRLevel.B2,
            objective="Present urgent clinical cases clearly using Situation, Background, Assessment, and Recommendation.",
            reading_material=(
                "SBAR prevents miscommunication during shift changes. Keep Situation concise (patient name, room, problem), "
                "give relevant Background, state your clinical Assessment, and request a specific Recommendation."
            ),
            audio_script="I am calling about Mr. X in bed 4 who developed acute shortness of breath.",
            exercises_json=[],
            quiz_json=[],
            status=ContentStatus.IN_REVIEW,
            reviewer_note="Pending final phrasing check by medical expert.",
            created_by_id=editor.id,
        ),
        Lesson(
            module_id=module_map[7].id,
            title_en="Writing Clear SOAP Notes",
            title_uz="Aniq SOAP yozuvlarini tuzish",
            title_ru="Составление четких записей SOAP",
            cefr_level=CEFRLevel.B2,
            objective="Organize clinical documentation into Subjective, Objective, Assessment, and Plan sections.",
            reading_material=(
                "SOAP keeps records standardized. Subjective captures patient symptoms; Objective holds vitals and exam findings; "
                "Assessment synthesizes working differential diagnoses; Plan documents diagnostics, treatment, and follow-up."
            ),
            audio_script="",
            exercises_json=[],
            quiz_json=[],
            status=ContentStatus.PUBLISHED,
            created_by_id=editor.id,
            approved_by_id=expert.id,
        ),
    ]
    db.add_all(lessons)

    # 5. Seed Medical Vocabulary (SM-2 ready)
    vocab_items = [
        (1, "bradycardia", "/ˌbræd.ɪˈkɑːr.di.ə/", "Abnormally slow heart rate (<60 bpm).", "Sekin yurak urishi (bradikardiya)", "Брадикардия (замедленный пульс)", "brady- (slow) + cardi- (heart)", "The patient presented with asymptomatic bradycardia.", CEFRLevel.A2),
        (1, "dyspnea", "/dɪspˈniː.ə/", "Shortness of breath or labored breathing.", "Nafas qisishi (dispnoe)", "Одышка (диспноэ)", "dys- (difficult) + -pnea (breathing)", "She reported exertional dyspnea over the past week.", CEFRLevel.B1),
        (1, "hepatomegaly", "/ˌhɛp.ə.toʊˈmɛɡ.ə.li/", "Enlargement of the liver.", "Jigar kattalashishi (gepatomegaliya)", "Гепатомегалия (увеличение печени)", "hepato- (liver) + -megaly (enlargement)", "Abdominal palpation revealed mild hepatomegaly.", CEFRLevel.B2),
        (2, "auscultation", "/ˌɔː.skəlˈteɪ.ʃən/", "Listening to internal body sounds with a stethoscope.", "Stetoskop bilan eshitish (auskultatsiya)", "Аускультация", "Latin auscultare (to listen)", "Auscultation of the lungs showed clear breath sounds.", CEFRLevel.B1),
        (3, "radiation", "/ˌreɪ.diˈeɪ.ʃən/", "Spread of pain from its primary site to another area.", "Og‘riqning tarqalishi (irradiatsiya)", "Иррадиация боли", "Latin radiare (to emit rays)", "He denied any radiation of the chest pain to the jaw.", CEFRLevel.B1),
        (3, "onset", "/ˈɒn.sɛt/", "The beginning or start of a symptom or condition.", "Kasallik/simptom boshlanishi", "Начало симптомов", "English on + set", "Was the onset of the headache sudden or gradual?", CEFRLevel.A2),
        (5, "empathy", "/ˈɛm.pə.θi/", "Understanding and acknowledging a patient's feelings.", "Hamdardlik, empatiya", "Эмпатия", "Greek empatheia", "Demonstrating empathy builds trust during difficult consultations.", CEFRLevel.B1),
        (6, "handover", "/ˈhænd.oʊ.vər/", "Transfer of clinical responsibility between healthcare teams.", "Navbat / bemorni topshirish", "Передача смены", "hand + over", "We use SBAR during every morning handover.", CEFRLevel.B2),
        (7, "epicrisis", "/ˌɛp.ɪˈkraɪ.sɪs/", "Discharge summary outlining hospital course and follow-up.", "Epikriz (chiqish xulosasi)", "Эпикриз (выписной)", "Greek epikrisis (judgment)", "The epicrisis summarizes investigations, treatment, and outpatient advice.", CEFRLevel.B2),
        (8, "abstract", "/ˈæb.strækt/", "Concise summary of a scientific research article.", "Ilmiy maqola annotatsiyasi (abstrakt)", "Аннотация научной статьи", "Latin abstrahere", "Include objectives, methods, results, and conclusions in the abstract.", CEFRLevel.C1),
    ]
    for mod_idx, term, pron, def_en, tr_uz, tr_ru, root, ex, cefr in vocab_items:
        db.add(
            VocabTerm(
                module_id=module_map[mod_idx].id,
                term_en=term,
                pronunciation=pron,
                definition_en=def_en,
                translation_uz=tr_uz,
                translation_ru=tr_ru,
                root_origin=root,
                example_sentence=ex,
                cefr_level=cefr,
                status=ContentStatus.PUBLISHED,
            )
        )

    # 6. Approved Knowledge Chunks for RAG / cited tutor answers
    chunks = [
        KnowledgeChunk(
            module_id=module_map[3].id,
            source_title="EFMS Clinical Communication Handbook",
            source_ref="Module 3 · Section 3.1 (SOCRATES)",
            topic_tags="pain history socrates chest radiation onset severity",
            content_en="Use SOCRATES to gather a full pain history: Site, Onset, Character, Radiation, Associations, Time course, Exacerbating/Relieving factors, Severity (0-10).",
        ),
        KnowledgeChunk(
            module_id=module_map[6].id,
            source_title="WHO Patient Safety Communication Guide",
            source_ref="Module 6 · SBAR Framework",
            topic_tags="sbar handover presentation communication escalation",
            content_en="SBAR stands for Situation, Background, Assessment, and Recommendation. Always finish with a clear, time-bound request.",
        ),
        KnowledgeChunk(
            module_id=module_map[7].id,
            source_title="EFMS Medical Documentation Manual",
            source_ref="Module 7 · SOAP Notes",
            topic_tags="soap note documentation subjective objective assessment plan epicrisis referral",
            content_en="SOAP divides notes into Subjective (patient's words), Objective (vitals/exam/labs), Assessment (clinical impression), and Plan (next steps and safety netting).",
        ),
        KnowledgeChunk(
            module_id=module_map[5].id,
            source_title="SPIKES & Plain Language Primer",
            source_ref="Module 5 · Empathy",
            topic_tags="empathy plain language breaking bad news jargon patient explanation",
            content_en="Avoid unexplained jargon such as 'myocardial infarction' or 'hypertension' when speaking to patients. Prefer 'heart attack' or 'high blood pressure' and check understanding.",
        ),
    ]
    db.add_all(chunks)

    # 7. Medical-expert-approved Virtual Patient Scenarios
    scenarios = [
        ClinicalScenario(
            module_id=module_map[3].id,
            title="Acute Chest Pain (Simulated ED Case)",
            cefr_level=CEFRLevel.B1,
            patient_persona="Mr. John Miller, 54-year-old teacher, anxious, polite, answers concisely in everyday language.",
            chief_complaint="Pressure-like pain in the center of the chest for 2 hours",
            approved_facts_json={
                "site": "Center of the chest, behind the breastbone.",
                "onset": "Started about 2 hours ago while walking uphill to the bus stop.",
                "character": "Heavy, squeezing pressure, like someone sitting on my chest.",
                "radiation": "Spreads to my left arm and slightly to my jaw.",
                "associations": "Mild sweating and slight shortness of breath. No vomiting, no fever.",
                "time_course": "Continuous since it started, got a bit worse during the first 30 minutes.",
                "exacerbating_relieving": "Rest made it slightly less intense, walking makes it worse.",
                "severity": "7 out of 10.",
                "past_history": "High blood pressure for 6 years; takes a daily blood pressure pill (forgot the name).",
                "family_history": "Father had a heart attack at age 60.",
                "allergies": "No known drug allergies.",
                "smoking": "Half a pack a day for 20 years.",
            },
            expected_questions_json=[
                "Where is the pain?",
                "When did it start?",
                "What does it feel like?",
                "Does it spread anywhere?",
                "Any sweating or shortness of breath?",
                "Severity 0 to 10?",
                "Past medical history / medications / allergies?",
            ],
            status=ContentStatus.APPROVED,
            approved_by_id=expert.id,
        ),
        ClinicalScenario(
            module_id=module_map[3].id,
            title="Persistent Dry Cough (Outpatient Clinic)",
            cefr_level=CEFRLevel.A2,
            patient_persona="Ms. Elena Petrova, 32-year-old accountant, calm, cooperative.",
            chief_complaint="Dry cough for 10 days",
            approved_facts_json={
                "site": "Tickling feeling in the throat and upper chest.",
                "onset": "Started 10 days ago after a mild runny nose.",
                "character": "Dry, no phlegm or blood.",
                "radiation": "Not applicable.",
                "associations": "Mild fatigue, no fever, no weight loss, no chest pain.",
                "time_course": "Worse at night when lying flat.",
                "exacerbating_relieving": "Warm tea helps briefly.",
                "severity": "4 out of 10 annoyance level.",
                "past_history": "Childhood asthma, no inhaler currently.",
                "allergies": "Penicillin (rash).",
                "smoking": "Never smoked.",
            },
            expected_questions_json=[
                "When did the cough start?",
                "Is it dry or productive?",
                "Any fever or shortness of breath?",
                "Any history of asthma or smoking?",
                "Any allergies?",
            ],
            status=ContentStatus.APPROVED,
            approved_by_id=expert.id,
        ),
    ]
    db.add_all(scenarios)
    await db.commit()
