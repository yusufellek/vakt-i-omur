import Constants from 'expo-constants';
import { DhikrCategory, DhikrItem } from '../types';
import dhikrData from '../data/dhikr-data.json';

const allDhikrs = dhikrData as DhikrItem[];

export function firstDhikrIdForCategory(category: DhikrCategory): string {
  const item = allDhikrs.find((d) => d.category === category);
  return item?.id ?? `${category}-1`;
}

export interface ParsedActivity {
  activity: string;
  time_24h: string | null;  // "HH:MM" or null
  category: DhikrCategory;
}

const SYSTEM_PROMPT = `Sen bir İslami yaşam asistanısın. Kullanıcının yazdığı Türkçe metni analiz et.
Her aktiviteyi çıkar. Saat varsa 24 saat formatında ver (HH:MM), yoksa null.
Her aktivite için aşağıdaki kategorilerden birini seç:
- traveling: seyahat, yolculuk, arabaya binme, uçak
- eating: yemek, kahvaltı, öğle, akşam yemeği, atıştırma
- sleeping: uyku, yatma, şekerleme, mola
- waking: uyanma, kalkma, sabah rutini
- entering_home: eve dönme, eve gelme, eve giriş
- leaving_home: evden çıkma, işe gitme, okula gitme, dışarı çıkma
- work_task: iş, görev, toplantı, ders, çalışma, spor, alışveriş, genel aktivite
- prayer: namaz, dua

Emin değilsen work_task kullan.
SADECE bir JSON dizisi döndür. Başka hiçbir şey yazma, açıklama yapma, markdown kullanma.
Örnek: [{"activity":"İşe git","time_24h":"09:00","category":"leaving_home"}]`;

export async function parseDayPlan(text: string): Promise<ParsedActivity[]> {
  const apiKey: string =
    Constants.expoConfig?.extra?.groqApiKey ??
    (Constants.manifest as any)?.extra?.groqApiKey ??
    '';
  console.log('[DayPlanner] apiKey length:', apiKey.length);
  if (!apiKey) throw new Error('GROQ_KEY_MISSING');

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: text },
      ],
      temperature: 0.1,
      max_tokens: 512,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`GROQ_ERROR:${response.status}:${err}`);
  }

  const json = await response.json();
  const content: string = json.choices?.[0]?.message?.content ?? '[]';

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('GROQ_PARSE_ERROR');
  }

  // LLM sometimes returns [...] directly, sometimes an object like {"activities":[...]}.
  // Find the first array value inside the object.
  let arr: unknown[];
  if (Array.isArray(parsed)) {
    arr = parsed;
  } else if (parsed !== null && typeof parsed === 'object') {
    const firstArray = Object.values(parsed as object).find(Array.isArray);
    arr = firstArray ?? [];
  } else {
    arr = [];
  }

  const validCategories = new Set<DhikrCategory>([
    'traveling', 'eating', 'sleeping', 'waking',
    'entering_home', 'leaving_home', 'work_task', 'prayer',
  ]);

  return arr
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => {
      const category = validCategories.has(item.category as DhikrCategory)
        ? (item.category as DhikrCategory)
        : 'work_task';
      const time_24h = typeof item.time_24h === 'string' && /^\d{2}:\d{2}$/.test(item.time_24h)
        ? item.time_24h
        : null;
      return {
        activity: String(item.activity ?? ''),
        time_24h,
        category,
      };
    })
    .filter((item) => item.activity.length > 0);
}
