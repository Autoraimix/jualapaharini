import db from '../db.js';
import { executeAiTask } from './openrouter.js';
import { getPersonaPrompt } from './personas.js';

const MAX_POST_CHARS = 490;

const STORE_LABELS = [
  { id: 'shopee', label: 'Shopee' },
  { id: 'lazada', label: 'Lazada' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'pinduoduo', label: 'Pinduoduo' },
];

export function extractProductStoreLinks(product) {
  if (!product) return [];
  return STORE_LABELS.map((st) => {
    const url = String(product[`${st.id}_url`] || '').trim();
    if (!url) return null;
    return { platform: st.id, label: st.label, url };
  }).filter(Boolean);
}

export function formatAttachedLinksLine(storeLinks = []) {
  if (!Array.isArray(storeLinks) || storeLinks.length === 0) return '';
  return storeLinks.map((l) => `${l.label}: ${l.url}`).join(' ');
}

export function pickRandomPromoPlacement(requested = 'random') {
  if (requested === 'mid' || requested === 'end') return requested;
  return Math.random() < 0.5 ? 'mid' : 'end';
}

export function getCoveredSahabahList(limit = 50) {
  try {
    return db
      .prepare('SELECT id, sahabah_name, story_title, promo_placement, engine_used, status, created_at FROM sahabah_story_history ORDER BY id DESC LIMIT ?')
      .all(limit);
  } catch {
    return [];
  }
}

export function resolveDefaultThreadsAccount() {
  const accounts = db
    .prepare('SELECT id, username, api_key, persona, timezone FROM thread_accounts ORDER BY id ASC')
    .all();
  const withKey = accounts.find((a) => String(a.api_key || '').trim().length > 0);
  if (withKey) return withKey;
  if (accounts.length > 0) return accounts[0];
  return null;
}

export function buildSahabahAgentPrompts({
  personaName = 'Aku (Default Storyteller)',
  customPersonaPrompt = '',
  coveredSahabah = [],
  product = null,
  promoPlacement = 'end',
  targetThreads = 14,
} = {}) {
  const count = Math.min(20, Math.max(10, Number(targetThreads) || 14));
  const excludedNames = coveredSahabah.map((r) => r.sahabah_name).filter(Boolean);
  const storeLinks = extractProductStoreLinks(product);
  const linksInline = formatAttachedLinksLine(storeLinks);
  const shortProductTitle = String(product?.title || '').trim();

  const personaGuide = customPersonaPrompt
    ? `You are a persona named ${personaName}. Follow these persona traits strictly:\n${customPersonaPrompt}`
    : getPersonaPrompt(personaName);

  const agent1Prompt = `ROLE: Agent 1 — Islamic History & Hayatus Sahabah Research Scholar.
TASK: Select ONE inspiring, lesser-known/rare authentic story about a Companion (Sahabah/Sahabiyat) of Prophet Muhammad s.a.w. that is NOT widely viral on social media.

STRICT AUTHENTICITY RULES:
1. NEVER pick any of these already-covered Sahabah: ${excludedNames.length > 0 ? excludedNames.join(', ') : '(None yet)'}.
2. Story MUST be historically authentic (Sahih/Hasan/well-established in classical Seerah & Sahabah books such as Hayatus Sahabah by Maulana Yusuf Kandhlawi, Siyar A'lam an-Nubala by Imam al-Dhahabi, Al-Isabah fi Tamyiz al-Sahabah by Ibn Hajar al-Asqalani, Sahih al-Bukhari, Sahih Muslim, or Musnad Ahmad).
3. NEVER invent fake hadith numbers or fabricated (maudu') stories. Cite the real kitab/book name and chapter/narrator accurately.
4. Provide:
   - Sahabah Name & brief background
   - Hook angle (why this story hits emotionally or feels relatable today)
   - Chronological verified story beats (enough rich detail for ${count} short social media thread posts)
   - Exact authentic Kitab / Hadith References list at the bottom.

Write clearly in English/Malay notes so Agent 2 can adapt it accurately.`;

  const promoInstruction = product && storeLinks.length > 0
    ? promoPlacement === 'mid'
      ? `AFFILIATE PROMO PLUG (PLACEMENT: MIDDLE OF STORY — around Thread #${Math.max(4, Math.floor(count / 2))}):
- Pause smoothly right before the climax with a natural casual break like:
  "Pause iklan kejap geng — sebelum aku sambung part paling epik kisah ni, siapa tengah cari ${shortProductTitle}, korang boleh lah try beli dekat sini, ${linksInline}"
- Keep the exact URL(s) untouched! Attach ALL ${storeLinks.length} store link(s): ${linksInline}
- Immediately start the VERY NEXT thread after the promo with:
  "Okay back to the story..." and finish the climax smoothly.`
      : `AFFILIATE PROMO PLUG (PLACEMENT: END OF THREAD — final post or right before/with closing):
- Keep the whole story uninterrupted, put the verified References, and then close with a soft casual promo post mentioning ${shortProductTitle}:
  "By the way geng, alang-alang aku share kisah ni, siapa tengah cari ${shortProductTitle}, korang boleh lah try beli dekat sini, ${linksInline}"
- Keep every URL exact! Include ALL ${storeLinks.length} store link(s): ${linksInline}`
    : 'NO affiliate promo link is needed for this story.';

  const agent2Prompt = `ROLE: Agent 2 — Malaysian Threads Storyteller & Viral Thread Architect.
PERSONA & VOICE:
${personaGuide}

TASK: Using the verified Hayatus Sahabah facts and references from Agent 1 above, write a connected Meta Threads series of ${count} posts (STRICTLY between 10 and 20 posts total, TEXT ONLY — no image placeholders).

STYLE & RULES (CRITICAL):
1. Default tone rules: Natural Malaysian daily storytelling mixing casual Bahasa Melayu + natural English words ("aku", "korang", "geng", "honestly", "plot twist", "bayangkan"). NO stiff/skema textbook Malay, NO Indonesian words ("kalian", "fisik", "cek"), NO preachy lecture tone.
2. Thread #1 MUST grab attention immediately like the user's real voice (e.g. starting warmly like "Assalamualaikum geng, harini aku macam nak bercerita sikit, tentang kisah sahabat nabi yang jarang kita dengar..." or a curiosity hook).
3. EVERY SINGLE post MUST be <= 460 characters so it never hits Threads' 500-character limit. Break long paragraphs into clean suspenseful beats across threads.
4. Do NOT add hashtags unless genuinely needed (zero spam hashtags).
5. ${promoInstruction}
6. Put the verified References (kitab/hadis sahih from Agent 1) cleanly in the final Reference thread at the end.

OUTPUT FORMAT — Return ONLY valid JSON (no markdown commentary outside JSON if possible):
{
  "sahabahName": "Exact Name of Sahabah",
  "storyTitle": "Short descriptive title of story",
  "referencesText": "Kitab/Hadith references summary",
  "posts": [
    { "content": "Thread 1 text (<= 460 chars)" },
    { "content": "Thread 2 text (<= 460 chars)" }
  ]
}`;

  return {
    agent1Prompt,
    agent2Prompt,
    promoPlacement,
    targetThreads: count,
    storeLinks,
  };
}

function splitLongText(text, maxLen = MAX_POST_CHARS) {
  const clean = String(text || '').replace(/\s+\n/g, '\n').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks = [];
  let remaining = clean;
  while (remaining.length > maxLen) {
    let splitIdx = -1;
    const windowText = remaining.slice(0, maxLen);
    // Prefer sentence/newline breaks, else space (avoid breaking URLs)
    const sentenceMatch = Math.max(
      windowText.lastIndexOf('. '),
      windowText.lastIndexOf('! '),
      windowText.lastIndexOf('? '),
      windowText.lastIndexOf('\n')
    );
    if (sentenceMatch >= Math.floor(maxLen * 0.45)) {
      splitIdx = sentenceMatch + 1;
    } else {
      const spaceIdx = windowText.lastIndexOf(' ');
      if (spaceIdx >= Math.floor(maxLen * 0.4)) {
        splitIdx = spaceIdx;
      } else {
        splitIdx = maxLen;
      }
    }
    chunks.push(remaining.slice(0, splitIdx).trim());
    remaining = remaining.slice(splitIdx).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks.filter(Boolean);
}

export function parseRawStoryOutput(rawText) {
  const raw = String(rawText || '').trim();
  if (!raw) {
    return { sahabahName: '', storyTitle: '', referencesText: '', posts: [] };
  }

  // Try extracting JSON block first (handles markdown ```json ... ``` wrappers)
  const jsonBlock =
    raw.match(/```json\s*([\s\S]*?)```/i)?.[1] ||
    raw.match(/(\{[\s\S]*"posts"\s*:\s*\[[\s\S]*\]\s*[\s\S]*\})/)?.[1] ||
    raw;

  try {
    const parsed = JSON.parse(jsonBlock.trim());
    if (parsed && Array.isArray(parsed.posts) && parsed.posts.length > 0) {
      return {
        sahabahName: String(parsed.sahabahName || '').trim(),
        storyTitle: String(parsed.storyTitle || '').trim(),
        referencesText: String(parsed.referencesText || '').trim(),
        posts: parsed.posts
          .map((p) => (typeof p === 'string' ? p : String(p?.content || '')))
          .map((c) => c.trim())
          .filter(Boolean),
      };
    }
  } catch {
    // Fall back to numbered / paragraph thread parsing
  }

  const normalized = raw.replace(/\r\n/g, '\n');
  const numberedSplits = normalized
    .split(/\n(?=(?:Thread\s*)?\d{1,2}[\/\.\)\]:]\s+)/i)
    .map((block) =>
      block
        .replace(/^(?:Thread\s*)?\d{1,2}(?:\/\d{1,2})?[\/\.\)\]:]?\s*/i, '')
        .trim()
    )
    .filter((b) => b.length >= 15);

  const posts =
    numberedSplits.length >= 4
      ? numberedSplits
      : normalized
          .split(/\n{2,}/)
          .map((b) => b.trim())
          .filter((b) => b.length >= 15);

  return {
    sahabahName: '',
    storyTitle: '',
    referencesText: '',
    posts,
  };
}

export function finalizeSahabahThreadPosts({
  posts = [],
  product = null,
  promoPlacement = 'end',
  referencesText = '',
} = {}) {
  const storeLinks = extractProductStoreLinks(product);
  const linksLine = formatAttachedLinksLine(storeLinks);
  const prodTitle = String(product?.title || '').trim();

  // 1. Clean & ensure every post <= MAX_POST_CHARS without breaking words/URLs
  const normalized = [];
  for (const item of posts) {
    const raw = typeof item === 'string' ? item : String(item?.content || '');
    const clean = raw.trim();
    if (!clean) continue;
    for (const part of splitLongText(clean, MAX_POST_CHARS)) {
      normalized.push(part);
    }
  }

  // 2. Verify whether all selected store URLs are already included in the thread
  if (product && storeLinks.length > 0 && normalized.length > 0) {
    const joined = normalized.join('\n');
    const missingAnyUrl = storeLinks.some((l) => !joined.includes(l.url));
    if (missingAnyUrl) {
      // Remove partial promo line if any and insert a clean promo post matching exact style
      const promoBase =
        promoPlacement === 'mid'
          ? `Pause iklan kejap geng — sebelum aku sambung part paling epik kisah ni, siapa tengah cari ${prodTitle.slice(0, 80)}, korang boleh lah try beli dekat sini, ${linksLine}`
          : `By the way geng, siapa yang tengah cari ${prodTitle.slice(0, 80)}, korang boleh lah try beli dekat sini, ${linksLine}`;
      const promoParts = splitLongText(promoBase, MAX_POST_CHARS);

      if (promoPlacement === 'mid' && normalized.length >= 4) {
        const midIdx = Math.max(2, Math.floor(normalized.length / 2));
        const resumeIdx = midIdx;
        if (normalized[resumeIdx] && !/^okay\s+back\s+to\s+the\s+story/i.test(normalized[resumeIdx])) {
          const prefixed = `Okay back to the story...\n\n${normalized[resumeIdx]}`;
          if (prefixed.length <= MAX_POST_CHARS) {
            normalized[resumeIdx] = prefixed;
          } else {
            promoParts.push('Okay back to the story...');
          }
        }
        normalized.splice(midIdx, 0, ...promoParts);
      } else {
        normalized.push(...promoParts);
      }
    }
  }

  // 3. Ensure References appear cleanly at the end if provided separately and missing
  const hasRef = normalized.some((p) => /rujukan|reference|hayatus sahabah|siyar|bukhari|muslim|al-isabah/i.test(p));
  if (!hasRef && referencesText) {
    for (const part of splitLongText(`References:\n${referencesText}`, MAX_POST_CHARS)) {
      normalized.push(part);
    }
  }

  return normalized.map((content) => ({ content, hashtags: [], cta: '' }));
}

export async function generateSahabahStoryViaOpenRouter({
  personaName = 'Aku (Default Storyteller)',
  customPersonaPrompt = '',
  coveredSahabah = [],
  product = null,
  promoPlacement = 'random',
  targetThreads = 14,
} = {}) {
  const chosenPlacement = pickRandomPromoPlacement(promoPlacement);
  const { agent1Prompt, agent2Prompt, targetThreads: count } = buildSahabahAgentPrompts({
    personaName,
    customPersonaPrompt,
    coveredSahabah,
    product,
    promoPlacement: chosenPlacement,
    targetThreads,
  });

  // Step 1: Agent 1 — Research & verify rare authentic Sahabah story
  const scholarNotes = await executeAiTask(
    'You are Agent 1, a rigorous Islamic History & Hayatus Sahabah researcher. Provide strictly authentic, cited facts only.',
    agent1Prompt,
    false,
    { module: 'sahabah-scholar' }
  );

  // Step 2: Agent 2 — Craft 10-20 conversational Threads posts in chosen persona/voice
  const storytellerRaw = await executeAiTask(
    getPersonaPrompt(personaName),
    `VERIFIED RESEARCH FROM AGENT 1:\n${scholarNotes}\n\n---\n${agent2Prompt}`,
    true,
    { module: 'sahabah-storyteller' }
  );

  const parsed = parseRawStoryOutput(storytellerRaw);
  const finalPosts = finalizeSahabahThreadPosts({
    posts: parsed.posts,
    product,
    promoPlacement: chosenPlacement,
    referencesText: parsed.referencesText,
  });

  if (finalPosts.length < 4) {
    throw new Error('AI did not return enough thread parts. Please try generating again.');
  }

  return {
    sahabahName: parsed.sahabahName || `Kisah Sahabat (${new Date().toLocaleDateString('en-CA')})`,
    storyTitle: parsed.storyTitle || `Kisah Sahabat: ${parsed.sahabahName || 'Hayatus Sahabah'}`,
    referencesText: parsed.referencesText || 'Hayatus Sahabah / Siyar A\'lam an-Nubala',
    promoPlacement: chosenPlacement,
    targetThreads: count,
    posts: finalPosts,
    engineUsed: 'openrouter',
  };
}

export const STORYTELLER_CHARACTER_PROMPT =
  'A digital 2D anime-cartoon illustration with bold crisp line art and a subtle white sticker rim, ' +
  'featuring the exact same recurring young Malaysian male storyteller in every image: ' +
  'medium-long wavy curly black hair parted in the middle reaching the neck, warm medium-tan skin tone, ' +
  'expressive dark eyes, a neat soul patch under the lower lip, and a short chin beard along the jawline. ' +
  'He wears a plain, blank white crewneck t-shirt (zero text or logos) under a dark grey open zip-up hoodie, ' +
  'dark cargo pants, and STRICTLY ONLY ONE black digital smartwatch on his LEFT wrist (his right wrist is completely bare with NO watch or bracelet).';

const COMPOSITION_SLOTS = [
  'CAMERA & POSITION: Place the storyteller STANDING on the LEFT THIRD of the frame, angled slightly right as he welcomes the viewer and gestures toward the rich historical scene filling the right two-thirds of the canvas.',
  'CAMERA & POSITION: Place the storyteller SEATED on a low wooden bench or stone ledge on the RIGHT THIRD of the frame, leaning forward thoughtfully as the main historical scene unfolds across the left and center.',
  'CAMERA & POSITION: Place the storyteller STANDING slightly LEFT-OF-CENTER inside the environment (medium shot), visibly reacting to the dramatic objects/setting around him.',
  'CAMERA & POSITION: Place the storyteller SITTING OR KNEELING calmly on the LEFT THIRD of the frame beside antique manuscripts/artifacts while gesturing across to the right side of the scene.',
  'CAMERA & POSITION: Place the storyteller STANDING on the RIGHT THIRD of the frame near a carved archway, looking toward the center/left where the dramatic story moment is illuminated.',
  'CAMERA & POSITION: Place the storyteller SEATED AT A WOODEN DESK near the CENTER-RIGHT foreground, immersed in reading or explaining the historic scroll with warm lantern light.',
];

function sanitizeShortMalayText(text, maxWords = 6, fallback = 'KISAH SAHABAT NABI') {
  const cleaned = String(text || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/["'`\n\r]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return fallback;
  const words = cleaned.split(' ').slice(0, maxWords);
  return words.join(' ');
}

function inferDeterministicVisualSpec(postText, index, total, topic, sahabahName) {
  const low = String(postText || '').toLowerCase();
  const isPromo = /https?:\/\//i.test(postText) || /pause iklan/i.test(low);

  if (index === 0) {
    return {
      action:
        'He stands in a welcoming, enthusiastic storytelling pose with a warm friendly smile, holding a classic ornate historic Islamic manuscript against his chest with his right hand while gesturing openly with his left hand wrapped with dark prayer beads (misbaha).',
      setting:
        'A cozy warm indoor library with wooden bookshelves, soft hanging lamp lighting, and indoor plants; on the right an ornate Islamic arched window overlooks an ancient desert city and mosque silhouette at sunset.',
      headline: 'KISAH SAHABAT NABI',
      tornNote: sanitizeShortMalayText(topic || sahabahName || 'JARANG DIDENGAR TAPI SAHIH!', 6),
    };
  }

  if (isPromo) {
    return {
      action:
        'He flashes a cheerful playful grin holding up one finger playfully like calling a brief ad break, with his black digital smartwatch visible on his wrist.',
      setting:
        'A bright warm modern-meets-heritage desk corner with soft pastel notebook paper backdrop, subtle shopping bag icons drawn as clean doodles, warm cozy lighting.',
      headline: 'PAUSE IKLAN KEJAP GENG',
      tornNote: 'LINK PRODUK DEKAT BAWAH 👇',
    };
  }

  if (index >= total - 1 || /rujukan|reference|hayatus sahabah|siyar/i.test(low)) {
    return {
      action:
        'He sits calmly with a warm grateful expression, holding an open classical leather-bound kitab manuscript while pointing gently toward a verified reference note.',
      setting:
        'A peaceful sunlit study room with stacked classic Islamic history books, brass oil lamp, geometric wooden mashrabiya window glowing softly.',
      headline: 'IBRAH & RUJUKAN SAHIH',
      tornNote: sanitizeShortMalayText(sahabahName || 'HAYATUS SAHABAH & SIYAR', 6),
    };
  }

  if (/perang|pedang|panah|musuh|battle|uhud|badar|rom|parsi/i.test(low)) {
    return {
      action:
        'He looks intensely focused and moved, leaning forward with clenched fist near his chest as if recounting a heroic historic turning point.',
      setting:
        'Dramatic dusk desert valley horizon viewed beyond a stone fortress parapet, distant torches and dusty golden clouds in moody cinematic lighting — zero faces or human figures in the historical background.',
      headline: `BAHAGIAN ${index + 1}`,
      tornNote: sanitizeShortMalayText(postText, 6, 'DETIK PALING MENDEBARKAN!'),
    };
  }

  if (/menangis|air mata|sedih|doa|sujud|masjid|solat|azan/i.test(low)) {
    return {
      action:
        'He has a deeply touched, contemplative expression with one hand resting softly over his heart and his left hand holding dark prayer beads (misbaha).',
      setting:
        'Inside a tranquil antique stone courtyard mosque corridor with warm lantern light casting soft arches across sandstone walls at dawn, subtle ink sketches of calligraphy borders — strictly empty of other people.',
      headline: `SAAT MENYENTUH HATI`,
      tornNote: sanitizeShortMalayText(postText, 6, 'HATI TERUS TERSENTUH'),
    };
  }

  if (/umar|khalifah|gabenor|harta|dinar|dirham|istana|pasar|miskin|sedekah/i.test(low)) {
    return {
      action:
        'He looks surprised and intrigued with raised eyebrows, gesturing toward a rolled parchment scroll and a few antique gold coins / simple clay vessel resting on a wooden table.',
      setting:
        'Warm lantern-lit classical stone hall and desert archive desk with brass inkwell, rolled parchment records, and carved Islamic arches in the background — no background faces.',
      headline: `PLOT TWIST KISAH NI`,
      tornNote: sanitizeShortMalayText(postText, 6, 'TAK SANGKA MACAM NI'),
    };
  }

  return {
    action:
      'He is in an expressive mid-storytelling gesture, slightly leaning forward with bright curious eyes as he explains the next twist clearly with one hand raised.',
    setting:
      'Warm textured archival study backdrop with faint vintage desert map lines, lantern glow, and antique stone arch silhouette in the distance.',
    headline: `SAMBUNGAN #${index + 1}`,
    tornNote: sanitizeShortMalayText(postText, 6, 'SAMBUNG KISAH SAHABAT'),
  };
}

export function composeThreadImagePrompt({
  positionSpec = '',
  action,
  setting,
  headline,
  tornNote,
  hasReferenceImage = false,
}) {
  const refNote = hasReferenceImage
    ? 'Use the uploaded reference photo ONLY for his face, hair, beard, hoodie, white tee, cargo pants, and single left-wrist smartwatch — DO NOT copy the centered pose or identical outer frame from the reference photo; draw a completely fresh posture and camera framing.'
    : '';

  return (
    `Generate a 4:5 vertical portrait image: ${STORYTELLER_CHARACTER_PROMPT} ${refNote}` +
    `\n\n${positionSpec || COMPOSITION_SLOTS[0]}` +
    `\n\nAction & Situational Storytelling: ${action} Make his body language actively illustrate what is happening in the story right now. Strictly NEVER depict Prophet Muhammad s.a.w., any Sahabah faces, or any distant human crowd silhouettes anywhere in the background — only our modern Malaysian storyteller appears as a human figure.` +
    `\n\nSetting & Props: ${setting}` +
    `\n\nText & Scrapbook Style: Editorial Meta Threads collage style with varied torn paper accents, subtle masking tape, hand-drawn doodle arrows/sparkles, bold condensed Malay headline at the top reading "${String(headline || 'KISAH SAHABAT NABI').toUpperCase()}", ` +
    `and a torn paper note in a clear corner (away from the character) reading "${String(tornNote || '').toUpperCase()}". Crisp 2D anime-cartoon art, warm cinematic lighting, ONLY 1 smartwatch on his left wrist.`
  );
}

export async function generateTailoredImagePrompts({
  topic = '',
  sahabahName = '',
  posts = [],
  indices = [],
  hasReferenceImage = false,
} = {}) {
  const normalizedPosts = (Array.isArray(posts) ? posts : []).map((p) =>
    typeof p === 'string' ? p : String(p?.content || '')
  );
  const targetIndices = (Array.isArray(indices) && indices.length > 0
    ? indices
    : normalizedPosts.map((_, i) => i)
  ).filter((i) => Number.isInteger(i) && i >= 0 && i < normalizedPosts.length);

  if (targetIndices.length === 0) return [];

  const total = normalizedPosts.length;
  let aiSpecsByIndex = {};

  // Use OpenRouter when configured to craft tightly story-matched Malay headlines & dynamic camera positioning
  if (process.env.OPENROUTER_API_KEY) {
    try {
      const threadsInput = targetIndices
        .map((idx) => `Thread ${idx + 1}/${total} (Assigned framing slot: ${COMPOSITION_SLOTS[idx % COMPOSITION_SLOTS.length]}): ${normalizedPosts[idx]}`)
        .join('\n\n');
      const sys =
        'You are an Islamic History Art Director designing illustrated 4:5 Meta Threads storyboard panels in Bahasa Melayu. Return strict JSON only.';
      const usr = `Story Topic: ${topic}\nSahabah: ${sahabahName}\n\nFor EACH requested thread index below, return a JSON object mapping thread index (0-based integer string) to:\n- "positionSpec": follow the assigned framing slot (e.g. standing on left, sitting on right, standing center-left, seated at desk, kneeling left) so consecutive slides NEVER look identical or always stuck in the dead center\n- "action": expressive situational pose & gesture depicting that exact moment in the thread (holding scroll, pointing at ledger, looking stunned at wooden chest, sitting reflectively with misbaha, etc. — NO Prophet/Sahabah faces)\n- "setting": concrete historical environment & props matching that thread beat (ancient stone hall, Makkah Tan'im hillside at sunset with empty horizon, modest mudbrick home interior, desert horizon, wooden ledger desk — ZERO background human silhouettes)\n- "headline": 2 to 4 punchy uppercase Bahasa Melayu words for top banner\n- "tornNote": 3 to 6 punchy uppercase Bahasa Melayu words summarizing that exact thread beat (NO URLs)\n\nThreads:\n${threadsInput}\n\nReturn ONLY JSON like {"0":{"positionSpec":"...","action":"...","setting":"...","headline":"...","tornNote":"..."}}`;
      const raw = await Promise.race([
        executeAiTask(sys, usr, true, { module: 'sahabah-art-director' }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Art director timeout')), 8000)),
      ]);
      const jsonMatch = String(raw || '').match(/\{[\s\S]*\}/)?.[0];
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch);
        if (parsed && typeof parsed === 'object') aiSpecsByIndex = parsed;
      }
    } catch {
      // Fall back cleanly to deterministic story-beat art direction
    }
  }

  return targetIndices.map((idx) => {
    const postText = normalizedPosts[idx];
    const fallback = inferDeterministicVisualSpec(postText, idx, total, topic, sahabahName);
    const slotPosition = COMPOSITION_SLOTS[idx % COMPOSITION_SLOTS.length];
    const aiSpec = aiSpecsByIndex[String(idx)] || aiSpecsByIndex[idx] || null;
    const extraPos = aiSpec?.positionSpec ? ` (${String(aiSpec.positionSpec).trim()})` : '';
    const positionSpec = `${slotPosition}${extraPos}`;
    const action = String(aiSpec?.action || fallback.action).trim();
    const setting = String(aiSpec?.setting || fallback.setting).trim();
    const headline = sanitizeShortMalayText(aiSpec?.headline || fallback.headline, 5, fallback.headline).toUpperCase();
    const tornNote = sanitizeShortMalayText(aiSpec?.tornNote || fallback.tornNote, 7, fallback.tornNote).toUpperCase();

    return {
      index: idx,
      headline,
      tornNote,
      prompt: composeThreadImagePrompt({
        positionSpec,
        action,
        setting,
        headline,
        tornNote,
        hasReferenceImage,
      }),
    };
  });
}
