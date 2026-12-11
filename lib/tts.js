import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

// أصوات Edge العصبية: مجانية، بدون مفتاح، وكل شخصية عندها صوت حقيقي مختلف
// (بدل Google TTS اللي كينطق كلشي بنفس الصوت وبغلط).
const ARABIC = /[\u0600-\u06FF]/;

export const VOICE_MAP = {
    // 👩 نساء
    ياسمين: { ar: "ar-MA-MounaNeural", en: "en-US-AvaNeural", rate: "-4%", pitch: "+2Hz" },
    ندا: { ar: "ar-SY-AmanyNeural", en: "en-US-AriaNeural", rate: "-2%", pitch: "+4Hz" },
    ليانا: { ar: "ar-MA-MounaNeural", en: "en-US-AvaNeural", rate: "+6%", pitch: "+8Hz" },
    ميرال: { ar: "ar-EG-SalmaNeural", en: "en-US-EmmaNeural", rate: "-6%", pitch: "+2Hz" },
    تاليا: { ar: "ar-SA-ZariyahNeural", en: "en-US-AvaNeural", rate: "+8%", pitch: "+10Hz" },
    "رِنا": { ar: "ar-JO-SanaNeural", en: "en-US-AriaNeural", rate: "+2%", pitch: "+6Hz" },
    سيرين: { ar: "ar-LB-LaylaNeural", en: "en-GB-SoniaNeural", rate: "-4%", pitch: "+4Hz" },
    فاي: { ar: "ar-TN-ReemNeural", en: "en-US-MichelleNeural", rate: "+6%", pitch: "+6Hz" },
    نوفا: { ar: "ar-AE-FatimaNeural", en: "en-US-AvaNeural", rate: "+10%", pitch: "+12Hz" },
    آية: { ar: "ar-EG-SalmaNeural", en: "en-US-EmmaNeural", rate: "-2%", pitch: "+6Hz" },
    لينا: { ar: "ar-SA-ZariyahNeural", en: "en-GB-SoniaNeural", rate: "0%", pitch: "+4Hz" },
    رودينا: { ar: "ar-QA-AmalNeural", en: "en-US-AriaNeural", rate: "-8%", pitch: "0Hz" },
    جودي: { ar: "ar-KW-NouraNeural", en: "en-US-MichelleNeural", rate: "0%", pitch: "+2Hz" },
    سلمى: { ar: "ar-BH-LailaNeural", en: "en-GB-MaisieNeural", rate: "-2%", pitch: "+6Hz" },
    ناريس: { ar: "ar-DZ-AminaNeural", en: "en-US-AvaNeural", rate: "+4%", pitch: "+8Hz" },
    سندس: { ar: "ar-OM-AyshaNeural", en: "en-US-EmmaNeural", rate: "+8%", pitch: "+10Hz" },
    // 👨 رجال
    ريان: { ar: "ar-MA-JamalNeural", en: "en-US-AndrewNeural", rate: "0%", pitch: "0Hz" },
    جاد: { ar: "ar-SA-HamedNeural", en: "en-US-GuyNeural", rate: "+4%", pitch: "-2Hz" },
    باسل: { ar: "ar-SY-LaithNeural", en: "en-US-ChristopherNeural", rate: "-4%", pitch: "-6Hz" },
    سامي: { ar: "ar-EG-ShakirNeural", en: "en-GB-RyanNeural", rate: "-2%", pitch: "-2Hz" },
    رامي: { ar: "ar-LB-RamiNeural", en: "en-US-BrianNeural", rate: "+2%", pitch: "0Hz" },
    كريم: { ar: "ar-JO-TaimNeural", en: "en-US-AndrewNeural", rate: "0%", pitch: "+2Hz" },
    نور: { ar: "ar-QA-MoazNeural", en: "en-US-GuyNeural", rate: "+2%", pitch: "+2Hz" },
    آدمو: { ar: "ar-SA-HamedNeural", en: "en-US-AndrewNeural", rate: "0%", pitch: "-4Hz" },
    فهد: { ar: "ar-KW-FahedNeural", en: "en-US-ChristopherNeural", rate: "-2%", pitch: "-2Hz" },
    دان: { ar: "ar-MA-JamalNeural", en: "en-GB-RyanNeural", rate: "+6%", pitch: "+2Hz" },
    ليو: { ar: "ar-EG-ShakirNeural", en: "en-US-BrianNeural", rate: "+8%", pitch: "+4Hz" },
    تيم: { ar: "ar-BH-AliNeural", en: "en-US-GuyNeural", rate: "+4%", pitch: "0Hz" },
    نزار: { ar: "ar-TN-HediNeural", en: "en-US-AndrewNeural", rate: "+6%", pitch: "+4Hz" },
    عمر: { ar: "ar-SY-LaithNeural", en: "en-US-ChristopherNeural", rate: "-6%", pitch: "-8Hz" },
    كافا: { ar: "ar-AE-HamdanNeural", en: "en-GB-RyanNeural", rate: "-4%", pitch: "-2Hz" },
    باهر: { ar: "ar-SA-HamedNeural", en: "en-US-BrianNeural", rate: "0%", pitch: "+2Hz" },
    هاني: { ar: "ar-EG-ShakirNeural", en: "en-US-GuyNeural", rate: "+2%", pitch: "0Hz" },
    جادسون: { ar: "ar-JO-TaimNeural", en: "en-AU-WilliamNeural", rate: "-2%", pitch: "0Hz" },
    سيف: { ar: "ar-LB-RamiNeural", en: "en-GB-RyanNeural", rate: "0%", pitch: "-2Hz" },
    راكان: { ar: "ar-KW-FahedNeural", en: "en-US-AndrewNeural", rate: "+8%", pitch: "+2Hz" },
    مهند: { ar: "ar-OM-AbdullahNeural", en: "en-US-ChristopherNeural", rate: "0%", pitch: "-2Hz" },
    كريمون: { ar: "ar-YE-SalehNeural", en: "en-US-GuyNeural", rate: "-2%", pitch: "-4Hz" },
    تيمور: { ar: "ar-DZ-IsmaelNeural", en: "en-US-BrianNeural", rate: "+4%", pitch: "+2Hz" },
    زيلان: { ar: "ar-MA-JamalNeural", en: "en-US-AndrewNeural", rate: "0%", pitch: "+4Hz" },
};

const DEFAULT_AR = "ar-MA-MounaNeural";
const DEFAULT_EN = "en-US-AvaNeural";

export const voiceNames = () => Object.keys(VOICE_MAP);

export function voiceFor(character, text = "") {
    const preset = VOICE_MAP[character] || {};
    return ARABIC.test(text) ? preset.ar || DEFAULT_AR : preset.en || DEFAULT_EN;
}

export async function speak(text, character) {
    const clean = String(text || "").trim();
    if (!clean) throw new Error("النص خاوي");

    const preset = VOICE_MAP[character] || {};
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voiceFor(character, clean), OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, {
        rate: preset.rate,
        pitch: preset.pitch,
    });

    const { audioStream } = await tts.toStream(clean);
    const chunks = [];
    for await (const chunk of audioStream) chunks.push(Buffer.from(chunk));

    const audio = Buffer.concat(chunks);
    if (!audio.length) throw new Error("Edge TTS رجع صوت خاوي");
    return audio;
}
