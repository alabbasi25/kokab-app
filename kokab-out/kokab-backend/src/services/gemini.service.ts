// src/services/gemini.service.ts
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const MODEL  = 'gemini-2.0-flash-lite';

// singleton — create once and reuse
const _model = genAI.getGenerativeModel({ model: MODEL });

async function generate(prompt: string): Promise<string> {
  try {
    const result = await _model.generateContent(prompt);
    return result.response.text().trim();
  } catch (err) {
    console.error('Gemini error:', err);
    throw new Error('AI غير متاح حالياً، حاول مجدداً');
  }
}

// ── 1. Religious AI ────────────────────────────────────────────────────────────
export async function religiousAI(
  type: 'morning_greeting' | 'dua_suggestion' | 'quran_reflection' | 'general',
  userRole: string,
  context?: string
): Promise<string> {
  const roleAr = userRole === 'husband' ? 'زوج' : 'زوجة';

  const prompts: Record<string, string> = {
    morning_greeting: `
أنت مساعد إسلامي روحاني. 
اكتب تحية صباحية دافئة لـ${roleAr} مسلم/ة تبدأ يومه/ها بذكر الله.
الأسلوب: عربي فصيح مع لمسة يمنية دافئة.
الطول: جملتان أو ثلاث فقط.
${context ? `السياق: ${context}` : ''}
`,
    dua_suggestion: `
اقترح دعاءً مأثوراً أو قرآنياً مناسباً لـ${roleAr} في هذا الوقت.
قدّم: الدعاء + مصدره + فضله باختصار.
الطول: لا يتجاوز 5 أسطر.
`,
    quran_reflection: `
اختر آية قرآنية مناسبة ليوم ${roleAr} وقدّم تأملاً روحانياً قصيراً فيها.
الأسلوب: تأملي وملهم. الطول: 4 أسطر.
`,
    general: `
أنت مساعد إسلامي. ${context || 'قدّم نصيحة روحانية قصيرة ومفيدة.'}
الأسلوب: عربي واضح مع لمسة يمنية. الطول: 3-4 أسطر.
`,
  };

  return generate(prompts[type] ?? prompts.general);
}

// ── 2. Arbitration AI ─────────────────────────────────────────────────────────
export async function arbitrationAI(
  husbandStory: string,
  wifeStory:    string,
  topic:        string
): Promise<string> {
  const prompt = `
أنت قاضٍ حكيم وعادل تحكم بين زوجين بأسلوب إسلامي حكيم ورحيم.
لا تنحاز لأي طرف. لا تصدر أحكاماً قاطعة بل قدّم رؤية تصالحية.

موضوع الخلاف: ${topic}

رواية الزوج:
${husbandStory}

رواية الزوجة:
${wifeStory}

قدّم:
1. تحليل موضوعي للموقف (بدون تحيّز)
2. ما يمكن فهمه من كل طرف
3. توصيات عملية للحل والمصالحة
4. آية أو حديث ذو صلة

الأسلوب: عربي فصيح مع لمسة دافئة يمنية. لا تزيد عن 200 كلمة.
`;
  return generate(prompt);
}

// ── 3. Romance AI ─────────────────────────────────────────────────────────────
export async function romanceAI(
  category:     string,
  daysTogether: number,
  husbandName:  string,
  wifeName:     string
): Promise<string> {
  const categories: Record<string, string> = {
    games:         'نشاط أو لعبة ممتعة للزوجين',
    romance:       'فكرة رومانسية مميزة',
    entertainment: 'اقتراح ترفيهي مناسب كمشاهدة فيلم أو نزهة',
    questions:     'سؤال عميق للتعارف أكثر',
    jokes:         'نكتة لطيفة أو موقف مضحك',
    ideas:         'فكرة إبداعية لقضاء الوقت',
  };

  const prompt = `
أنت مستشار زوجي مبدع وخبير في تعزيز العلاقات الزوجية.
${husbandName} و${wifeName} قضيا ${daysTogether} يوماً معاً وكلاهما اختار تصنيف: ${categories[category] ?? category}.

اقترح ${categories[category] ?? category} مناسب وممتع لهما.
الاقتراح يجب أن يكون:
- عملي وقابل للتطبيق اليوم
- مناسب للقيم الإسلامية
- مدة التنفيذ لا تتجاوز ساعتين
- ممتع وخفيف

الطول: 3-5 أسطر فقط. أسلوب ودود وحيوي مع لمسة يمنية.
`;
  return generate(prompt);
}

// ── 4. Journey Narrative ──────────────────────────────────────────────────────
export async function journeyNarrative(
  memories:     { title: string; date: string; category: string }[],
  husbandName:  string,
  wifeName:     string,
  daysTogether: number
): Promise<string> {
  const memoriesList = memories
    .slice(0, 10)
    .map((m) => `- ${m.title} (${m.category}) — ${m.date}`)
    .join('\n');

  const prompt = `
أنت كاتب قصصي رومانسي متخصص في حكايات الحب.
اكتب قصة قصيرة وجميلة عن رحلة ${husbandName} و${wifeName} عبر ${daysTogether} يومًا معًا.

ذكرياتهما:
${memoriesList}

القصة يجب أن:
- تكون دافئة وعاطفية وتحترم القيم الإسلامية
- تذكر أبرز اللحظات بأسلوب شاعري
- تنتهي بنظرة تفاؤلية للمستقبل
- لا تتجاوز 150 كلمة
الأسلوب: عربي جميل مع لمسة يمنية أصيلة.
`;
  return generate(prompt);
}

// ── 5. Capsule Suggestion ─────────────────────────────────────────────────────
export async function capsuleSuggestion(
  occasion:   string,
  openDate:   string,
  coupleName: string
): Promise<string> {
  const prompt = `
أنت كاتب إبداعي متخصص في رسائل الكبسولات الزمنية.
اكتب رسالة كبسولة زمنية تُفتح في: ${openDate}
المناسبة: ${occasion}
للزوجين: ${coupleName}

الرسالة يجب أن:
- تبدأ بمخاطبة دافئة
- تتضمن تأملات عن الحاضر وتساؤلات عن المستقبل
- تحتوي على أمنيات وتوقعات جميلة
- تنتهي بكلمة محبة وتشجيع
الطول: 100-120 كلمة. الأسلوب: شاعري وعاطفي.
`;
  return generate(prompt);
}

// ── 6. Stats Insight ──────────────────────────────────────────────────────────
export async function statsInsight(stats: {
  daysTogether:        number;
  tasksCompletedTotal: number;
  goalsCompleted:      number;
  memoriesCount:       number;
  problemsResolved:    number;
  booksRead:           number;
  azkarSessionsTotal:  number;
}): Promise<string> {
  const prompt = `
أنت مستشار زوجي ذكي يحلّل إحصائيات الزوجين ويقدّم تقييمًا إيجابيًا وتشجيعيًا.

الإحصائيات:
- عدد أيام الحياة المشتركة: ${stats.daysTogether} يوم
- المهام المُنجزة: ${stats.tasksCompletedTotal}
- الأهداف المُحقَّقة: ${stats.goalsCompleted}
- الذكريات المُسجَّلة: ${stats.memoriesCount}
- المشاكل المحلولة: ${stats.problemsResolved}
- الكتب المقروءة: ${stats.booksRead}
- جلسات الأذكار المشتركة: ${stats.azkarSessionsTotal}

قدّم:
1. جملة إطراء دافئة على إنجازاتهما
2. نقطة قوة واضحة في علاقتهما بناءً على الأرقام
3. اقتراح عملي واحد لتطوير الأسبوع القادم

الأسلوب: عربي دافئ وإيجابي مع لمسة يمنية. الطول: 4-6 أسطر فقط.
`;
  return generate(prompt);
}
