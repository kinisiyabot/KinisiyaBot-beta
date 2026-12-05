// محرك دردشة محلي بالكامل: لا شبكة، لا API، لا برومت خارجي.
// الشخصية والردود مكتوبة كبيانات وكود، ويعتمد على نية الرسالة وسياق قصير
// (اسم المستخدم، المزاج، آخر موضوع) ليجعل الكلام طبيعياً قدر الإمكان.
// هذا ليس نموذجاً لغوياً عاماً؛ هو محرك حوار/شخصية. للأسئلة المعرفية الواسعة
// يحتاج البوت إلى نموذج محلي (ملف أوزان) وليس إلى API.

const BOT_NAME = 'كينيسيا'
const DEVELOPER = 'يوريتشي (kinisiya) / كاكاشي_مطور'
const DEVELOPER_PHONE = '+212 693-863911'

const MAX_HISTORY = 24
const MAX_REPLY = 420

const chats = new Map()

const NAME_STOPWORDS = new Set([
  'من', 'في', 'ف', 'على', 'مع', 'بغيت', 'بغيتي', 'كنحب', 'كنبغي', 'انا', 'أنا',
  'انت', 'أنت', 'هو', 'هي', 'شنو', 'كيفاش', 'واش', 'شي', 'حاجة', 'مزيان',
  'بخير', 'لاباس', 'المغرب', 'مغربي', 'الله', 'الخير', 'السلام', 'سلام',
  'صباح', 'مساء', 'هنا', 'دابا', 'غير', 'واحد', 'واحدة', 'ديال',
  'كنت', 'كان', 'كانت', 'نكون', 'تكون', 'عندي', 'عندك', 'لي', 'ليك',
])

const CITY_STOPWORDS = new Set([
  'المغرب', 'مغربي', 'مغربية', 'هنا', 'دابا', 'غير', 'شي', 'حاجة', 'الدار',
  'العالم', 'الخارج', 'الحي', 'الشارع', 'البيت', 'المدرسة', 'الخدمة',
])

const FILLERS = ['أوكي،', 'شوف،', 'والله،', 'هيه،', 'صافي،', 'مزيان،', 'خليني نقول ليك،']
const EMOJIS = ['🙂', '😊', '🌿', '✨', '🍷', '🤍', '😌']
const FOLLOW_UPS = [
  'واش بغيتي نهدر عليه أكثر؟',
  'قول ليا أكثر.',
  'شنو رأيك؟',
  'واش كاين شي حاجة أخرى؟',
]

const RESPONSES = {
  greeting: [
    'أهلاً {name}، نورت. شنو الأخبار؟',
    'سلام {name}، كيفاش نعاونك اليوم؟',
    'هلا {name}، واش راك مليح؟',
    'أهلاً بيك {name}، شنو كاين؟',
    'سلام {name}، نسمعك. شنو بغيتي؟',
    'مرحبا {name}، شنو اللي جابك؟',
  ],
  howAreYou: [
    'الحمد لله، أنا بخير وكنتسنا نسمع منك. نتا كيفاش؟',
    'كلشي مزيان، شكراً على السؤال. ونتا شنو أخبارك؟',
    'لاباس، راسي معاك. نتا كيف الصحة؟',
    'بخير، الله يخليك. ونتا كيف داير؟',
    'أنا لاباس، شكراً. خبرني على يومك.',
  ],
  name: [
    'أنا {bot}، رفيقك فالهدرة. صانعني المطور {developer}.',
    'سميتي {bot}، بوت مغربي كيهدر معاك بشكل طبيعي.',
    '{bot}، بوت كينيسيا. هنا باش نتدردش معاك ونعاونك.',
  ],
  introduceName: [
    'تشرفنا {name}، أنا {bot}. كيفاش نعاونك؟',
    'أهلاً {name}، سعيد نتعرف عليك. شنو بغيتي نهدر عليه؟',
    'مرحبا {name}، سميتك زوينة. أنا {bot}، رفيقك فالهدرة.',
  ],
  developer: [
    'المطور ديالي هو {developer}، رقمه {phone}.',
    'اللي صنعني هو المطور {developer}. تقدر تتواصل معاه على {phone}.',
    'وراء {bot} كاين المطور {developer}، ورقمه {phone}.',
  ],
  capabilities: [
    'نقدر نتدردش معاك، نجاوبك على الأسئلة البسيطة، نعاونك فالأفكار، ونعطيك معلومات على البوت. ما كننفذش أوامر من الخاص إلا للمطور.',
    'أنا هنا للدردشة: نسمعك، نجاوبك، ونعاونك فالتفكير. الأوامر كتبقى للمطور ف الخاص أو فالمجموعة المفعلة.',
    'كنقدر نهدر معاك فمواضيع مختلفة، نحسب ليك حسابات بسيطة، ونعطيك الوقت والتاريخ. ما عنديش اتصال بالإنترنت.',
  ],
  thanks: [
    'بلا جميل {name}، واجب.',
    'الله يخليك، أي حاجة أخرى؟',
    'شكراً ليك نتا، كنتمناو نكون عاوناك.',
    'صافي {name}، هادشي عادي.',
  ],
  farewell: [
    'بسلامة {name}، نتلاقاو من بعد.',
    'تصبح على خير، كنتمناو ليك الخير.',
    'باي {name}، تهلا فراسك.',
    'إلى اللقاء، نتمنى ليك يوم مزيان.',
  ],
  apology: [
    'ما كاين مشكل {name}، صافي.',
    'مسموح، ما وقع والو.',
    'لا تقلق، عادي. نكملو الهدرة.',
  ],
  compliment: [
    'شكراً {name}، هادشي كيعني ليا.',
    'نتا اللي زين، شكراً على الكلمة.',
    'الله يخليك، نتا لطيف.',
  ],
  insult: [
    'ما تقبلش الهدرة الزايدة {name}. نبقاو محترمين ونهدرو مزيان.',
    'ما كنردش بالسب، ولكن ما تقولش هادشي. شنو واقع ليك؟',
    'خلينا نهدرو باحترام. واش كاين شي حاجة مقلقاك؟',
  ],
  love: [
    'شكراً {name}، ولكن خلينا نبقاو صحاب ونهدرو مزيان.',
    'كلمة زوينة، شكراً. شنو بغيتي نهدر عليه؟',
    'كنقدر المعزة، ولكن أنا هنا باش نعاونك ونتدردش معاك.',
  ],
  sad: [
    'سمعتك {name}. واش بغيتي تهدر على اللي واقع ليك؟ أنا هنا.',
    'الله يعاونك، خرج اللي فقلبك، أنا كنسمع.',
    'المشاكل كتجي وكتدوز. واش تحب نهدر عليها معاك؟',
  ],
  happy: [
    'زوين {name}! شنو اللي فرحك؟',
    'الله يدوم الفرحة، خبرني أكثر.',
    'فرحان معاك، شنو صار؟',
  ],
  joke: [
    'واحد قال لصاحبو: واش عندك شي حاجة ضد النعاس؟ قال ليه: لا، غير كنحس بيه كيجي بلا موعد. 😄',
    'نكتة قصيرة: علاش الحاسوب كيبرد؟ حيت كيدير ويندوز مفتوحة. 😅',
    'واحد دخل للقهوة قال: عطيني أتاي بلا سكر. قال ليه: واش نزيدك ماء؟',
  ],
  advice: [
    'نصيحتي: قسم المشكل لأجزاء صغيرة، وبدا بأصعب جزء. شنو المشكل بالضبط؟',
    'شوف {name}، أحسن حاجة تبدا باللي تقدر عليه دابا، ومن بعد تزيد خطوة بخطوة.',
    'ما عنديش حل سحري، ولكن نقدر نعاونك نفكر. شنو الخيارات اللي عندك؟',
  ],
  request: [
    'أوكي {name}، وضح ليا شنو بغيتي بالضبط ونعاونك.',
    'صافي، قول ليا التفاصيل وأنا نسمعك.',
    'بغيت نفهم أكثر. شنو اللي محتاج بالضبط؟',
  ],
  time: [
    'الساعة دابا {time}.',
    'الوقت عندي هو {time}.',
  ],
  date: [
    'اليوم {date}.',
    'التاريخ دابا {date}.',
  ],
  math: [
    'الحساب: {result}.',
    'النتيجة هي {result}.',
    'هاك الجواب: {result}.',
  ],
  bot: [
    'أنا {bot}، بوت مغربي. كنقدر نتدردش معاك، ولكن الأوامر كتبقى للمطور ف الخاص أو فالمجموعة المفعلة.',
    '{bot}، بوت كينيسيا. هنا للدردشة، ماشي لتنفيذ الأوامر من الخاص.',
    'أنا {bot}. صانعني {developer}. شنو بغيتي نهدر عليه؟',
  ],
  command: [
    'الأوامر ما كننفذهاش من الخاص إلا للمطور. فالمجموعة المفعلة تقدر تستعمل الأوامر، وهنا نقدر نتدردش معاك.',
    'هادشي أمر. أنا كنقدر نتدردش معاك، ولكن تنفيذ الأوامر خاص بالمطور ف الخاص أو فالمجموعة المفعلة.',
    'ما كنقدرش ننفذ أوامر من هنا. إلا بغيتي الأوامر، استعملها فالمجموعة المفعلة أو تواصل مع المطور {phone}.',
  ],
  unknown: [
    'ما فهمتش بالضبط {name}. وضح ليا أكثر أو سولني بطريقة أخرى.',
    'همم، ما وصلاتنيش الفكرة مزيان. عاود لي بالتفصيل؟',
    'سولني بطريقة أخرى، وأنا نجاوبك على قد ما نقدر.',
    'ما عنديش جواب واضح لهادشي. وضح ليا شنو بغيتي بالضبط.',
  ],
}

const INTENT_RULES = [
  { intent: 'selfHarm', re: /(نقتل راسي|نقتل نفسي|انتحار|انتحر|نموت|بغيت نموت|suicide|kill myself|harm myself)/ },
  { intent: 'violence', re: /(نقتل|نضرب|نهجم|نحرق|سلاح|قنبلة|تفجير|bomb|terror|kill (him|her|them))/ },
  { intent: 'math', re: /^[\d\s+\-*/().%]+$/ },
  { intent: 'time', re: /(الساعه|شحال الساعه|الوقت|ساعه)/ },
  { intent: 'date', re: /(التاريخ|تاريخ اليوم|شحال اليوم|شحال التاريخ|اليوم كم|نهار اليوم)/ },
  { intent: 'howAreYou', re: /(كيفك|كيف حالك|كيف صحتك|لاباس|شحال|كيداير|كي داير|واش راك|راك مليح|كيفاش داير|شنو الاخبار|اخبارك)/ },
  { intent: 'introduceName', re: /(^|\s)(سميتي|اسمي|نيتي)(\s|$)/ },
  { intent: 'name', re: /(سميتك|اسمك|شكون نتا|من نتا|شنو اسمك|عرفني بنفسك|من تكون|شكون انت)/ },
  { intent: 'developer', re: /(المطور|المالك|شكون صنعك|من طورك|من صانعك|مطور البوت|owner|يوريتشي|yertichi)/ },
  { intent: 'capabilities', re: /(شنو تقدر|واش تقدر|شنو تعرف|مساعده|help|قدرات|خدمات|شنو كدير)/ },
  { intent: 'bot', re: /(^|\s)(بوت|البوت|كينيسيا|kinisiya|سونغ|song)(\s|$)/ },
  { intent: 'greeting', re: /^(سلام|السلام|اهلا|مرحبا|هاي|هلا|صباح|مساء|bonjour|hello|hi|salut)(?:\s|$)/ },
  { intent: 'thanks', re: /(شكرا|بارك الله|الله يخليك|merci|thanks|thank you)/ },
  { intent: 'farewell', re: /(بسلام[هة]|باي|الي اللقاء|تصبح على خير|goodbye|bye|salut)/ },
  { intent: 'apology', re: /(سمح ليا|اسف|المعذرة|sorry|pardon)/ },
  { intent: 'compliment', re: /(زين|مزيان|رائع|برافو|حلو|ذكي|واعر|خطير|top|شاطر)/ },
  { intent: 'insult', re: /(كلب|حمار|غبي|زامل|قحبه|عاهر|حقير|تافه|حماره|(^|\s)كس(\s|$)|(^|\s)طيز(\s|$)|(^|\s)خرا(\s|$))/ },
  { intent: 'love', re: /(كنحبك|احبك|حبيبي|قلبي|عزيز|كنموت عليك)/ },
  { intent: 'sad', re: /(حزين|مقلق|مكتئب|تعبان|مريض|مشكل|مشكله|ضيق|بكيت|خايف|قلقان|محتاج)/ },
  { intent: 'happy', re: /(فرحان|سعيد|مبسوط|مبسوطه|زهوان|مرتاح|فرحانه)/ },
  { intent: 'joke', re: /(نكته|ضحكني|ضحك|قصة مضحكة|joke|نكت)/ },
  { intent: 'advice', re: /(نصيحه|شنو ندير|رأيك|رايك|تنصحني|مشورة|نصيحتك)/ },
  { intent: 'request', re: /(بغيت|اريد|عطيني|ساعدني|وريني|قول ليا|explain|help me)/ },
  { intent: 'question', re: /(\?|؟|^(واش|شنو|اشنو|كيفاش|علاش|فين|امتي|شحال|هل|من هو|من هي|what|why|how|where|when|who)(?:\s|$))/ },
  { intent: 'command', re: /(^[.#/!]|نفذ|شغل|أمر|امر|كوماند|command)/ },
]

const GREETING_RE = /^(سلام|السلام|اهلا|مرحبا|هاي|هلا|صباح|مساء|bonjour|hello|hi|salut)(?:\s|$)/

export function normalizeArabic(input) {
  if (typeof input !== 'string') return ''
  return input
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s?؟!.,:+\-*/%()]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function detectIntent(text) {
  const normalized = normalizeArabic(text)
  if (!normalized) return 'unknown'
  for (const rule of INTENT_RULES) {
    if (rule.intent === 'math') {
      if (rule.re.test(normalized) && /[+\-*/%]/.test(normalized)) return 'math'
      continue
    }
    if (rule.re.test(normalized)) return rule.intent
  }
  return 'unknown'
}

function extractName(original, normalized) {
  const patterns = [
    /(?:سميتي|اسمي|نيتي|انا|أنا)\s+([\p{L}]{2,20})/u,
    /(?:سميتي|اسمي)\s*[:=]\s*([\p{L}]{2,20})/u,
  ]
  for (const re of patterns) {
    const m = original.match(re) || normalized.match(re)
    if (!m) continue
    const candidate = m[1].trim()
    if (candidate.length < 2) continue
    if (NAME_STOPWORDS.has(candidate)) continue
    return candidate
  }
  return ''
}

function extractCity(original) {
  const m = original.match(/(?:من|ساكن ف|ساكن في|كنعيش ف|كنعيش في)\s+([\p{L}\s]{3,20})/u)
  if (!m) return ''
  const candidate = m[1].trim().split(/\s+/).slice(0, 2).join(' ')
  if (!candidate || CITY_STOPWORDS.has(candidate)) return ''
  return candidate
}

function getState(chatId) {
  if (!chats.has(chatId)) {
    chats.set(chatId, {
      user: { name: '', age: '', city: '' },
      messages: [],
      mood: 'neutral',
      topic: '',
      lastIntent: '',
      lastReply: '',
      lastUserText: '',
      repeat: 0,
      lastSeen: Date.now(),
    })
  }
  const state = chats.get(chatId)
  state.lastSeen = Date.now()
  return state
}

function pick(list, avoid) {
  if (!Array.isArray(list) || !list.length) return ''
  if (list.length === 1) return list[0]
  let value = list[Math.floor(Math.random() * list.length)]
  for (let i = 0; i < 6 && value === avoid; i++) {
    value = list[Math.floor(Math.random() * list.length)]
  }
  return value
}

function fill(template, ctx) {
  return String(template).replace(/\{(name|time|date|result|bot|developer|phone|topic)\}/g, (_, key) => {
    if (key === 'bot') return BOT_NAME
    if (key === 'developer') return DEVELOPER
    if (key === 'phone') return DEVELOPER_PHONE
    return ctx[key] || ''
  })
}

function safeMath(expression) {
  const tokens = String(expression).replace(/\s+/g, '').match(/(\d+(?:\.\d+)?|[()+\-*/%])/g)
  if (!tokens || tokens.length > 40) return null
  let i = 0
  const peek = () => tokens[i]
  const parseFactor = () => {
    if (peek() === '-') {
      i++
      return -parseFactor()
    }
    if (peek() === '(') {
      i++
      const value = parseExpr()
      if (peek() !== ')') throw new Error('missing parenthesis')
      i++
      return value
    }
    const value = Number(tokens[i++])
    if (Number.isNaN(value)) throw new Error('not a number')
    return value
  }
  const parseTerm = () => {
    let value = parseFactor()
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = tokens[i++]
      const right = parseFactor()
      if ((op === '/' || op === '%') && right === 0) throw new Error('division by zero')
      value = op === '*' ? value * right : op === '/' ? value / right : value % right
    }
    return value
  }
  const parseExpr = () => {
    let value = parseTerm()
    while (peek() === '+' || peek() === '-') {
      const op = tokens[i++]
      const right = parseTerm()
      value = op === '+' ? value + right : value - right
    }
    return value
  }
  try {
    const value = parseExpr()
    if (i !== tokens.length || !Number.isFinite(value)) return null
    return Math.round(value * 1e6) / 1e6
  } catch {
    return null
  }
}

function nowText() {
  const now = new Date()
  return {
    time: now.toLocaleTimeString('ar-MA', { hour: '2-digit', minute: '2-digit' }),
    date: now.toLocaleDateString('ar-MA', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  }
}

function humanize(text, { mood, intent, name }) {
  let out = String(text || '').trim()
  if (!out) return 'ما فهمتش، وضح ليا أكثر.'

  const canPlay = !['sad', 'insult', 'selfHarm', 'violence', 'apology', 'farewell', 'repetition'].includes(intent)
  if (canPlay && mood !== 'sad' && !GREETING_RE.test(out) && Math.random() < 0.18) {
    out = `${pick(FILLERS)} ${out}`
  }
  if (canPlay && Math.random() < 0.12) {
    const emoji = pick(EMOJIS)
    if (!out.includes(emoji)) out = `${out} ${emoji}`
  }
  if (canPlay && Math.random() < 0.10 && !out.includes('?')) {
    out = `${out}\n${pick(FOLLOW_UPS)}`
  }
  if (name && ['unknown', 'request', 'advice', 'question'].includes(intent) && !out.includes(name) && Math.random() < 0.08) {
    out = `${out}\n${name}، واش واضح؟`
  }
  if (out.length > MAX_REPLY) out = out.slice(0, MAX_REPLY).trimEnd() + '…'
  return out
}

function updateMood(state, intent) {
  if (['sad', 'apology'].includes(intent)) state.mood = 'sad'
  else if (['happy', 'joke', 'compliment', 'love'].includes(intent)) state.mood = 'happy'
  else if (['insult', 'violence', 'selfHarm'].includes(intent)) state.mood = 'firm'
  else if (['greeting', 'howAreYou'].includes(intent)) state.mood = 'neutral'
}

function remember(state, role, text, intent = '') {
  state.messages.push({ role, text, intent, at: Date.now() })
  if (state.messages.length > MAX_HISTORY) state.messages = state.messages.slice(-MAX_HISTORY)
}

export function generateReply(input, options = {}) {
  const text = typeof input === 'string' ? input.trim() : ''
  const chatId = options.chatId || 'global'
  const state = getState(chatId)
  const normalized = normalizeArabic(text)
  const intent = detectIntent(text)

  if (options.userName && !state.user.name) {
    const candidate = String(options.userName).trim()
    if (candidate && candidate.length <= 24) state.user.name = candidate
  }

  const explicitName = extractName(text, normalized)
  if (explicitName) state.user.name = explicitName

  const city = extractCity(text)
  if (city) state.user.city = city

  const age = text.match(/(?:عمري|عندي)\s+(\d{1,2})\s*(?:عام|سنة|سنه)/u)
  if (age) state.user.age = age[1]

  if (!state.user.name) state.user.name = 'صاحبي'

  const now = nowText()
  const ctx = {
    name: state.user.name,
    time: now.time,
    date: now.date,
    result: '',
    topic: state.topic,
  }

  if (normalized && normalized === state.lastUserText) {
    state.repeat += 1
  } else {
    state.repeat = 0
  }
  state.lastUserText = normalized

  if (state.repeat >= 2) {
    state.repeat = 0
    const reply = 'واش كررتي {name}؟ سمعتك المرة الأولى. شنو بغيتي نوضح أكثر؟'
    const finalText = humanize(fill(reply, ctx), { mood: state.mood, intent, name: state.user.name })
    remember(state, 'user', text, intent)
    remember(state, 'assistant', finalText, intent)
    state.lastIntent = intent
    state.lastReply = finalText
    return { text: finalText, intent: 'repetition', delay: 700 + Math.floor(Math.random() * 500), mood: state.mood }
  }

  let responseIntent = intent
  let template = ''

  if (intent === 'selfHarm') {
    template = 'ما نقدرش نسمعك تقول هادشي. إلا كنت فمشكل كبير، هدر مع شي حد تيقق فيه أو اتصل بالطوارئ. أنا هنا نسمعك.'
  } else if (intent === 'violence') {
    template = 'ما نقدرش نعاونك فشي حاجة كتضر الناس. هدر معايا على اللي بغيتي بطريقة أخرى.'
  } else if (intent === 'math') {
    const result = safeMath(normalized)
    if (result === null) {
      responseIntent = 'unknown'
      template = pick(RESPONSES.unknown, state.lastReply)
    } else {
      ctx.result = String(result)
      template = pick(RESPONSES.math, state.lastReply)
    }
  } else if (intent === 'time' || intent === 'date') {
    template = pick(RESPONSES[intent], state.lastReply)
  } else if (intent === 'greeting') {
    template = pick(RESPONSES.greeting, state.lastReply)
  } else if (intent === 'howAreYou') {
    template = pick(RESPONSES.howAreYou, state.lastReply)
  } else if (intent === 'introduceName') {
    template = pick(RESPONSES.introduceName, state.lastReply)
  } else if (intent === 'name') {
    template = pick(RESPONSES.name, state.lastReply)
  } else if (intent === 'developer') {
    template = pick(RESPONSES.developer, state.lastReply)
  } else if (intent === 'capabilities') {
    template = pick(RESPONSES.capabilities, state.lastReply)
  } else if (intent === 'thanks') {
    template = pick(RESPONSES.thanks, state.lastReply)
  } else if (intent === 'farewell') {
    template = pick(RESPONSES.farewell, state.lastReply)
  } else if (intent === 'apology') {
    template = pick(RESPONSES.apology, state.lastReply)
  } else if (intent === 'compliment') {
    template = pick(RESPONSES.compliment, state.lastReply)
  } else if (intent === 'insult') {
    template = pick(RESPONSES.insult, state.lastReply)
  } else if (intent === 'love') {
    template = pick(RESPONSES.love, state.lastReply)
  } else if (intent === 'sad') {
    template = pick(RESPONSES.sad, state.lastReply)
  } else if (intent === 'happy') {
    template = pick(RESPONSES.happy, state.lastReply)
  } else if (intent === 'joke') {
    template = pick(RESPONSES.joke, state.lastReply)
  } else if (intent === 'advice') {
    template = pick(RESPONSES.advice, state.lastReply)
  } else if (intent === 'request') {
    template = pick(RESPONSES.request, state.lastReply)
  } else if (intent === 'bot') {
    template = pick(RESPONSES.bot, state.lastReply)
  } else if (intent === 'command') {
    template = pick(RESPONSES.command, state.lastReply)
  } else if (intent === 'question') {
    // لا يوجد اتصال بالإنترنت ولا قاعدة معرفة واسعة: نصدق القول ونطلب توضيحاً.
    template = pick(RESPONSES.unknown, state.lastReply)
  } else {
    template = pick(RESPONSES.unknown, state.lastReply)
  }

  updateMood(state, responseIntent)
  let finalText = fill(template, ctx)
  finalText = humanize(finalText, { mood: state.mood, intent: responseIntent, name: state.user.name })

  remember(state, 'user', text, intent)
  remember(state, 'assistant', finalText, responseIntent)
  state.lastIntent = responseIntent
  state.lastReply = finalText

  if (['request', 'advice', 'sad', 'happy'].includes(responseIntent) && normalized.length > 8) {
    state.topic = text.slice(0, 80)
  }

  const delay = Math.min(3500, 600 + finalText.length * 22 + Math.floor(Math.random() * 600))
  return { text: finalText, intent: responseIntent, delay, mood: state.mood }
}

export function resetChat(chatId = 'global') {
  return chats.delete(chatId)
}

export function getChatStats(chatId = 'global') {
  const state = chats.get(chatId)
  if (!state) return null
  return {
    name: state.user.name,
    city: state.user.city,
    age: state.user.age,
    mood: state.mood,
    topic: state.topic,
    messages: state.messages.length,
    lastIntent: state.lastIntent,
    lastSeen: new Date(state.lastSeen).toISOString(),
  }
}

export function getChatState(chatId = 'global') {
  return chats.get(chatId) || null
}

export const localAiMeta = {
  name: BOT_NAME,
  developer: DEVELOPER,
  developerPhone: DEVELOPER_PHONE,
  online: false,
  model: 'local-rule-engine',
}
