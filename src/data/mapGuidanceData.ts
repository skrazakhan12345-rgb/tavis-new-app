import { GLOBAL_LANGUAGES } from "./tavisData";
import { MapLandmarkItem } from "../types/user";
import { LOCAL_ASSETS } from "../assets/localAssets";

export interface MapLanguageOption {
  id: string;
  label: string;
  ttsCode: string;
  mapsLang: string;
  rtl: boolean;
}

const EXTRA_REGIONAL_DIALECTS: string[] = [
  "Iraqi Arabic (Baghdadi / Najafi)",
  "Gulf Arabic (Khaleeji)",
  "Levantine Arabic (Shami)",
  "Egyptian Arabic (Masri)",
  "Maghrebi Arabic (Darija)",
  "Sudanese Arabic",
  "Yemeni Arabic",
  "Kurdish (Sorani)",
  "Kurdish (Kurmanji)",
  "Iraqi Turkmen",
  "Assyrian Neo-Aramaic",
  "Saraiki (Pakistan)",
  "Balochi (Pakistan / Iran)",
  "Brahui (Balochistan)",
  "Hindko (Hazara)",
  "Potohari (Rawalpindi)",
  "Shina (Gilgit-Baltistan)",
  "Balti (Skardu)",
  "Khowar (Chitral)",
  "Kashmiri (Koshur)",
  "Dogri",
  "Konkani",
  "Assamese",
  "Odia (Oriya)",
  "Maithili",
  "Santali",
  "Bhojpuri",
  "Haryanvi",
  "Rajasthani",
  "Chhattisgarhi",
  "Dari (Afghanistan)",
  "Hazaragi",
  "Talysh",
  "Mazandarani",
  "Gilaki",
  "Luri",
  "Tatar",
  "Bashkir",
  "Chechen",
  "Avar",
  "Kabardian",
  "Karakalpak",
  "Uighur (Latin)",
  "Hakka Chinese",
  "Cantonese (Yue)",
  "Min Nan (Hokkien)",
  "Wu Chinese (Shanghainese)",
  "Okinawan",
  "Ainu",
  "Ilocano",
  "Hiligaynon",
  "Bikol",
  "Waray",
  "Kapampangan",
  "Pangasinan",
  "Maranao",
  "Tausug",
  "Maguindanao",
  "Acehnese",
  "Balinese",
  "Madurese",
  "Minangkabau",
  "Buginese",
  "Banjar",
  "Tetum (Timor-Leste)",
  "Shan",
  "Karen (S'gaw)",
  "Mon",
  "Hmong",
  "Zhuang",
  "Luganda",
  "Kikuyu",
  "Luo (Dholuo)",
  "Kalenjin",
  "Kamba",
  "Sukuma",
  "Runyankole",
  "Kirundi",
  "Bemba",
  "Nyanja",
  "Tonga (Zambia)",
  "Tswana",
  "Sesotho",
  "Sepedi",
  "Xhosa",
  "Tsonga",
  "Swati",
  "Venda",
  "Ndebele",
  "Twi (Akan)",
  "Ewe",
  "Ga",
  "Mossi (Moore)",
  "Bambara",
  "Mandinka",
  "Kanuri",
  "Tiv",
  "Efik / Ibibio",
  "Berber (Tamazight)",
  "Kabyle",
  "Sidamo",
  "Nuer",
  "Dinka",
  "Sango",
  "Tigrigna",
  "Bislama",
  "Tok Pisin",
  "Hiri Motu",
  "Chamorro",
  "Tahitian",
  "Hawaiian",
  "Nahuatl",
  "Maya (Yucatec)",
  "K'iche'",
  "Mapudungun",
  "Wayuu",
  "Papiamento",
  "Jamaican Patois",
  "Galician",
  "Occitan",
  "Breton",
  "Corsican",
  "Sardinian",
  "Sicilian",
  "Neapolitan",
  "Venetian",
  "Lombard",
  "Friulian",
  "Romansh",
  "Faroese",
  "Sami (Northern)",
  "Macedonian",
  "Montenegrin",
  "Belarusian",
  "Rusyn",
  "Silesian",
  "Kashubian",
  "Upper Sorbian",
  "Yiddish",
  "Esperanto",
];

function inferTtsAndMapsCode(langName: string): { ttsCode: string; mapsLang: string; rtl: boolean } {
  const lower = langName.toLowerCase();
  if (lower.includes("iraqi") || lower.includes("baghdadi") || lower.includes("najafi")) {
    return { ttsCode: "ar-IQ", mapsLang: "ar", rtl: true };
  }
  if (lower.includes("arabic") || lower.includes("gulf") || lower.includes("levantine")) {
    return { ttsCode: "ar-SA", mapsLang: "ar", rtl: true };
  }
  if (lower.includes("urdu") || lower.includes("saraiki") || lower.includes("hindko") || lower.includes("potohari")) {
    return { ttsCode: "ur-PK", mapsLang: "ur", rtl: true };
  }
  if (lower.includes("punjabi")) return { ttsCode: "pa-PK", mapsLang: "pa", rtl: false };
  if (lower.includes("pashto")) return { ttsCode: "ps-AF", mapsLang: "ps", rtl: true };
  if (lower.includes("sindhi")) return { ttsCode: "sd-PK", mapsLang: "sd", rtl: true };
  if (lower.includes("balochi")) return { ttsCode: "ur-PK", mapsLang: "ur", rtl: true };
  if (lower.includes("persian") || lower.includes("farsi") || lower.includes("dari") || lower.includes("hazaragi")) {
    return { ttsCode: "fa-IR", mapsLang: "fa", rtl: true };
  }
  if (lower.includes("kurdish")) return { ttsCode: "ckb-IQ", mapsLang: "ku", rtl: true };
  if (lower.includes("turkish") || lower.includes("turkmen")) return { ttsCode: "tr-TR", mapsLang: "tr", rtl: false };
  if (lower.includes("hindi") || lower.includes("bhojpuri") || lower.includes("haryanvi")) {
    return { ttsCode: "hi-IN", mapsLang: "hi", rtl: false };
  }
  if (lower.includes("bengali")) return { ttsCode: "bn-BD", mapsLang: "bn", rtl: false };
  if (lower.includes("tamil")) return { ttsCode: "ta-IN", mapsLang: "ta", rtl: false };
  if (lower.includes("telugu")) return { ttsCode: "te-IN", mapsLang: "te", rtl: false };
  if (lower.includes("marathi")) return { ttsCode: "mr-IN", mapsLang: "mr", rtl: false };
  if (lower.includes("gujarati")) return { ttsCode: "gu-IN", mapsLang: "gu", rtl: false };
  if (lower.includes("chinese") || lower.includes("cantonese") || lower.includes("hakka")) {
    return { ttsCode: lower.includes("traditional") ? "zh-TW" : "zh-CN", mapsLang: "zh-CN", rtl: false };
  }
  if (lower.includes("spanish")) return { ttsCode: "es-ES", mapsLang: "es", rtl: false };
  if (lower.includes("french")) return { ttsCode: "fr-FR", mapsLang: "fr", rtl: false };
  if (lower.includes("russian")) return { ttsCode: "ru-RU", mapsLang: "ru", rtl: false };
  if (lower.includes("german")) return { ttsCode: "de-DE", mapsLang: "de", rtl: false };
  if (lower.includes("italian") || lower.includes("sicilian")) return { ttsCode: "it-IT", mapsLang: "it", rtl: false };
  if (lower.includes("portuguese")) return { ttsCode: "pt-BR", mapsLang: "pt", rtl: false };
  if (lower.includes("japanese")) return { ttsCode: "ja-JP", mapsLang: "ja", rtl: false };
  if (lower.includes("korean")) return { ttsCode: "ko-KR", mapsLang: "ko", rtl: false };
  if (lower.includes("swahili")) return { ttsCode: "sw-KE", mapsLang: "sw", rtl: false };
  if (lower.includes("indonesian")) return { ttsCode: "id-ID", mapsLang: "id", rtl: false };
  if (lower.includes("malay")) return { ttsCode: "ms-MY", mapsLang: "ms", rtl: false };
  if (lower.includes("vietnamese")) return { ttsCode: "vi-VN", mapsLang: "vi", rtl: false };
  if (lower.includes("thai")) return { ttsCode: "th-TH", mapsLang: "th", rtl: false };
  if (lower.includes("uzbek")) return { ttsCode: "uz-UZ", mapsLang: "uz", rtl: false };
  if (lower.includes("kazakh")) return { ttsCode: "kk-KZ", mapsLang: "kk", rtl: false };
  if (lower.includes("ukrainian")) return { ttsCode: "uk-UA", mapsLang: "uk", rtl: false };
  if (lower.includes("polish")) return { ttsCode: "pl-PL", mapsLang: "pl", rtl: false };
  if (lower.includes("dutch")) return { ttsCode: "nl-NL", mapsLang: "nl", rtl: false };
  if (lower.includes("hebrew")) return { ttsCode: "he-IL", mapsLang: "iw", rtl: true };
  if (lower.includes("somali")) return { ttsCode: "so-SO", mapsLang: "so", rtl: false };
  if (lower.includes("amharic")) return { ttsCode: "am-ET", mapsLang: "am", rtl: false };
  if (lower.includes("hausa")) return { ttsCode: "ha-NG", mapsLang: "ha", rtl: false };
  if (lower.includes("yoruba")) return { ttsCode: "yo-NG", mapsLang: "yo", rtl: false };
  if (lower.includes("zulu")) return { ttsCode: "zu-ZA", mapsLang: "zu", rtl: false };
  if (lower.includes("afrikaans")) return { ttsCode: "af-ZA", mapsLang: "af", rtl: false };
  return { ttsCode: "en-US", mapsLang: "en", rtl: false };
}

export const MAP_180_PLUS_LANGUAGES: MapLanguageOption[] = Array.from(
  new Set([...GLOBAL_LANGUAGES, ...EXTRA_REGIONAL_DIALECTS])
).map((name) => {
  const meta = inferTtsAndMapsCode(name);
  return {
    id: name,
    label: name,
    ttsCode: meta.ttsCode,
    mapsLang: meta.mapsLang,
    rtl: meta.rtl,
  };
});

export interface MapGuidancePhrases {
  onTrack: string;
  wrongTurn: string;
  arrived: string;
  drowsyWakeUp: string;
  rearHazard: string;
  sosTriggered: string;
  safeAudioBanner: string;
}

const NATIVE_PHRASE_PACKS: Record<string, MapGuidancePhrases> = {
  en: {
    onTrack: "You are on the right track! Keep following the glowing VIP arrow.",
    wrongTurn: "Stop, you are going the wrong way, turn back to this correct route.",
    arrived: "You have arrived at your destination, stop here.",
    drowsyWakeUp: "Brother wake up, you are feeling sleepy, pull over and take some rest!",
    rearHazard: "Brother be careful, a vehicle is approaching fast!",
    sosTriggered: "Crash alert detected! Sending exact GPS location to family and emergency contacts in 15 seconds unless cancelled.",
    safeAudioBanner: "Safe Driving Audio Active · Map & Life-Saver Alerts remain clearly visible.",
  },
  ur: {
    onTrack: "آپ بالکل صحیح راستے پر جا رہے ہیں! روشن وی آئی پی تیر کے نشان پر چلتے رہیں۔",
    wrongTurn: "رُکیں! آپ غلط راستے پر جا رہے ہیں، اس صحیح راستے پر واپس مڑیں۔",
    arrived: "آپ اپنی منزل پر پہنچ چکے ہیں، یہیں رُک جائیں۔",
    drowsyWakeUp: "بھائی جاگ جائیں، آپ کو نیند آ رہی ہے، گاڑی سائیڈ پر روک کر تھوڑا آرام کر لیں!",
    rearHazard: "بھائی ہوشیار رہیں، پیچھے سے ایک گاڑی تیزی سے قریب آ رہی ہے!",
    sosTriggered: "حادثے کا خدشہ! اگر آپ منسوخ نہ کریں تو 15 سیکنڈ میں خاندان اور ایمرجنسی نمبرز کو آپ کی درست لوکیشن بھیج دی جائے گی۔",
    safeAudioBanner: "سیف ڈرائیونگ آڈیو موڈ فعال ہے · وی آئی پی نقشہ اور حفاظتی الرٹس واضح نظر آ رہے ہیں۔",
  },
  ar: {
    onTrack: "أنت على الطريق الصحيح! استمر في اتباع السهم الذهبي الواضح.",
    wrongTurn: "توقف! أنت تسير في الاتجاه الخطأ، ارجع فوراً إلى هذا المسار الصحيح.",
    arrived: "لقد وصلت إلى وجهتك، توقف هنا.",
    drowsyWakeUp: "أخي استيقظ، يبدو أنك تشعر بالنعاس، توقف على جانب الطريق وخذ قسطاً من الراحة!",
    rearHazard: "أخي انتبه، هناك سيارة تقترب بسرعة من الخلف!",
    sosTriggered: "تم رصد احتمال تصادم! سيتم إرسال موقعك الدقيق فوراً للعائلة والطوارئ خلال 15 ثانية ما لم تقم بالإلغاء.",
    safeAudioBanner: "وضع الصوت الآمن للقيادة مُفعّل · الخريطة وتنبيهات السلامة ظاهرة بوضوح.",
  },
  fa: {
    onTrack: "شما در مسیر درست هستید! مسیر فلش درخشان را دنبال کنید.",
    wrongTurn: "توقف کنید! مسیر را اشتباه می‌روید، به این مسیر درست برگردید.",
    arrived: "به مقصد خود رسیدید، همین‌جا توقف کنید.",
    drowsyWakeUp: "برادر بیدار شو، خواب‌آلود هستی، کنار بزن و کمی استراحت کن!",
    rearHazard: "برادر مراقب باش، یک خودرو با سرعت به شما نزدیک می‌شود!",
    sosTriggered: "هشدار تصادف تشخیص داده شد! در صورت لغو نکردن، تا ۱۵ ثانیه دیگر موقعیت دقیق GPS برای خانواده ارسال می‌شود.",
    safeAudioBanner: "حالت صوتی رانندگی ایمن فعال است · نقشه و هشدارهای نجات‌بخش واضح باقی می‌مانند.",
  },
  hi: {
    onTrack: "आप बिल्कुल सही रास्ते पर हैं! चमकते वीआईपी तीर का अनुसरण करें।",
    wrongTurn: "रुकें, आप गलत रास्ते जा रहे हैं, इस सही रास्ते पर वापस मुड़ें।",
    arrived: "आप अपनी मंजिल पर पहुँच गए हैं, यहीं रुकें।",
    drowsyWakeUp: "भाई जाग जाओ, आपको नींद आ रही है, गाड़ी किनारे रोककर थोड़ा आराम कर लें!",
    rearHazard: "भाई सावधान रहें, पीछे से एक वाहन तेजी से आ रहा है!",
    sosTriggered: "दुर्घटना चेतावनी! रद्द न करने पर 15 सेकंड में परिवार और आपातकालीन नंबरों को सटीक GPS लोकेशन भेजी जा रही है।",
    safeAudioBanner: "सुरक्षित ड्राइविंग ऑडियो सक्रिय है · वीआईपी मानचित्र और अलर्ट स्पष्ट दिखाई दे रहे हैं।",
  },
  tr: {
    onTrack: "Doğru yoldasınız! Parlayan VIP oku takip etmeye devam edin.",
    wrongTurn: "Durun, yanlış yöne gidiyorsunuz, lütfen doğru rotaya geri dönün.",
    arrived: "Hedefinize ulaştınız, burada durun.",
    drowsyWakeUp: "Kardeşim uyan, uykun geliyor, sağa çekip biraz dinlen!",
    rearHazard: "Kardeşim dikkat et, arkadan hızla bir araç yaklaşıyor!",
    sosTriggered: "Çarpışma algılandı! İptal edilmezse 15 saniye içinde aileye tam GPS konumu gönderilecek.",
    safeAudioBanner: "Güvenli Sürüş Ses Modu Aktif · Harita ve güvenlik uyarıları açıkça görünür.",
  },
  es: {
    onTrack: "¡Vas por el camino correcto! Sigue la flecha VIP brillante.",
    wrongTurn: "Detente, vas por el camino equivocado, regresa a esta ruta correcta.",
    arrived: "Has llegado a tu destino, detente aquí.",
    drowsyWakeUp: "¡Hermano despierta, tienes sueño, detente a un lado y descansa un poco!",
    rearHazard: "¡Hermano ten cuidado, un vehículo se acerca rápido!",
    sosTriggered: "¡Alerta de choque detectada! Enviando ubicación GPS exacta en 15 segundos si no cancelas.",
    safeAudioBanner: "Modo de Audio Seguro Activo · El mapa y las alertas siguen visibles.",
  },
  fr: {
    onTrack: "Vous êtes sur la bonne voie ! Continuez à suivre la flèche lumineuse.",
    wrongTurn: "Stop, vous allez dans la mauvaise direction, revenez sur cet itinéraire.",
    arrived: "Vous êtes arrivé à destination, arrêtez-vous ici.",
    drowsyWakeUp: "Mon frère réveille-toi, tu as sommeil, gare-toi et repose-toi un peu !",
    rearHazard: "Attention mon frère, un véhicule approche rapidement !",
    sosTriggered: "Alerte de choc détectée ! Position GPS envoyée dans 15 secondes sauf annulation.",
    safeAudioBanner: "Mode Audio Conduite Sûre Actif · Carte et alertes visibles.",
  },
  sw: {
    onTrack: "Uko kwenye njia sahihi! Endelea kufuata mshale unaong'aa.",
    wrongTurn: "Simama, unaenda njia isiyo sahihi, geuka urudi kwenye njia hii sahihi.",
    arrived: "Umefika unakoenda, simama hapa.",
    drowsyWakeUp: "Ndugu amka, una usingizi, paki pembeni upumzike kidogo!",
    rearHazard: "Ndugu chukua tahadhari, gari linakuja kwa kasi!",
    sosTriggered: "Tahadhari ya ajali! Mahali halisi pa GPS patatumwa kwa familia ndani ya sekunde 15.",
    safeAudioBanner: "Sauti Salama ya Kuendesha Imewashwa · Ramani na tahadhari zinaonekana wazi.",
  },
  zh: {
    onTrack: "您走对了！请继续沿发光的VIP箭头行驶。",
    wrongTurn: "请停车，您走错方向了，请掉头回到正确路线。",
    arrived: "您已到达目的地，请在此停车。",
    drowsyWakeUp: "兄弟醒醒，你犯困了，靠边停车休息一下！",
    rearHazard: "兄弟小心，后方有车辆快速接近！",
    sosTriggered: "检测到碰撞警报！除非取消，否则将在15秒内向紧急联系人发送精确GPS位置。",
    safeAudioBanner: "安全驾驶音频模式已开启 · 地图与安全警报清晰可见。",
  },
  ku: {
    onTrack: "Tu li ser rêya rast î! Li pey tîra ronahî ya VIP biçe.",
    wrongTurn: "Bisekine, tu ber bi aliyê şaş ve diçî, vegere vê rêya rast.",
    arrived: "Tu gihîştî cihê xwe, li vir bisekine.",
    drowsyWakeUp: "Bira hişyar bibe, xewa te tê, li kêlekê bisekine û hinekî bêhna xwe vede!",
    rearHazard: "Bira haydar be, erebeyek bi lez nêzîk dibe!",
    sosTriggered: "Hişyariya qezayê! Ger neyê betalkirin, di 15 çirkeyan de cihê GPS ji malbatê re tê şandin.",
    safeAudioBanner: "Moda Dengê Ajotina Ewle Çalak e · Nexşe û hişyarî bi zelalî xuya ne.",
  },
};

export function getLocalGuidancePhrases(langLabel: string): MapGuidancePhrases {
  const lower = langLabel.toLowerCase();
  if (lower.includes("urdu") || lower.includes("saraiki") || lower.includes("hindko") || lower.includes("balochi")) {
    return NATIVE_PHRASE_PACKS.ur;
  }
  if (lower.includes("arabic") || lower.includes("iraqi") || lower.includes("gulf") || lower.includes("levant")) {
    return NATIVE_PHRASE_PACKS.ar;
  }
  if (lower.includes("persian") || lower.includes("farsi") || lower.includes("dari")) {
    return NATIVE_PHRASE_PACKS.fa;
  }
  if (lower.includes("hindi") || lower.includes("bhojpuri")) {
    return NATIVE_PHRASE_PACKS.hi;
  }
  if (lower.includes("turkish") || lower.includes("turkmen")) {
    return NATIVE_PHRASE_PACKS.tr;
  }
  if (lower.includes("spanish")) return NATIVE_PHRASE_PACKS.es;
  if (lower.includes("french")) return NATIVE_PHRASE_PACKS.fr;
  if (lower.includes("swahili")) return NATIVE_PHRASE_PACKS.sw;
  if (lower.includes("chinese") || lower.includes("cantonese")) return NATIVE_PHRASE_PACKS.zh;
  if (lower.includes("kurdish")) return NATIVE_PHRASE_PACKS.ku;
  return NATIVE_PHRASE_PACKS.en;
}

export const GLOBAL_QUICK_CITIES: Array<{
  label: string;
  continent: string;
  lat: number;
  lng: number;
  alleyHint: string;
}> = [
  { label: "Najaf · Al-Sadr Alley", continent: "Asia", lat: 31.9958, lng: 44.3145, alleyHint: "Old Souk Alley near Shrine" },
  { label: "Baghdad · Karrada Inside", continent: "Asia", lat: 33.3016, lng: 44.4265, alleyHint: "Karrada Al-Sharqiya St" },
  { label: "Lahore · Anarkali Street", continent: "Asia", lat: 31.5688, lng: 74.3106, alleyHint: "Bano Bazaar Narrow Lane" },
  { label: "Karachi · Saddar Regal", continent: "Asia", lat: 24.8607, lng: 67.0291, alleyHint: "Abdullah Haroon Rd" },
  { label: "Samarkand · Registan", continent: "Central Asia", lat: 39.6548, lng: 66.9756, alleyHint: "Silk Road Bazaar Quarter" },
  { label: "Dubai · Deira Gold Souk", continent: "Asia", lat: 25.2712, lng: 55.2981, alleyHint: "Al Khor Alleyways" },
  { label: "Lagos · Balogun Market", continent: "Africa", lat: 6.4549, lng: 3.3896, alleyHint: "Lagos Island Trade Lanes" },
  { label: "Nairobi · Gikomba Hub", continent: "Africa", lat: -1.2869, lng: 36.8427, alleyHint: "Quarry Road Workshops" },
  { label: "Istanbul · Grand Bazaar", continent: "Europe", lat: 41.0107, lng: 28.9681, alleyHint: "Kalpakcilar Alley" },
  { label: "London · Whitechapel", continent: "Europe", lat: 51.5194, lng: -0.0596, alleyHint: "Brick Lane Market St" },
  { label: "New York · Canal St", continent: "North America", lat: 40.7185, lng: -74.0005, alleyHint: "Wholesale Trade Row" },
  { label: "Sao Paulo · 25 de Marco", continent: "South America", lat: -23.5453, lng: -46.6327, alleyHint: "Central Wholesale Alley" },
  { label: "Sydney · Haymarket", continent: "Oceania", lat: -33.8796, lng: 151.2044, alleyHint: "Paddy's Market Quarter" },
];

export const SEEDED_GLOBAL_LANDMARKS: MapLandmarkItem[] = [
  {
    id: "lm_najaf_sadr",
    ownerId: "tavis_global_map",
    ownerName: "Al-Noor Najaf Electronics",
    name: "Al-Sadr Market Shop #14 (Blue Gate Alley)",
    category: "shop",
    city: "Najaf, Iraq",
    continent: "Asia",
    lat: 31.9964,
    lng: 44.3168,
    alleyNote: "Turn right beside the green tea stall into Blue Gate pedestrian alley.",
    photoUrl: LOCAL_ASSETS.videoElectronicsWarehouseA,
    visibility: "public",
    createdAtMs: 1796000000001,
  },
  {
    id: "lm_baghdad_karrada",
    ownerId: "tavis_global_map",
    ownerName: "Tigris Artisan Trade",
    name: "Karrada Inside · Tigris Spice & Saffron Depot",
    category: "warehouse",
    city: "Baghdad, Iraq",
    continent: "Asia",
    lat: 33.3034,
    lng: 44.4282,
    alleyNote: "Alley 22 opposite Al-Kahramana square bakery, amber gate.",
    photoUrl: LOCAL_ASSETS.vipSaffronLuxury,
    visibility: "public",
    createdAtMs: 1796000000002,
  },
  {
    id: "lm_lahore_anarkali",
    ownerId: "tavis_global_map",
    ownerName: "Anarkali Leather Direct",
    name: "Bano Bazaar Leather Workshop · Lane 3",
    category: "shop",
    city: "Lahore, Pakistan",
    continent: "Asia",
    lat: 31.5695,
    lng: 74.3122,
    alleyNote: "Opposite historic corner clock tower, brick archway inside Bazaar Lane 3.",
    photoUrl: LOCAL_ASSETS.liveFactoryShowcase,
    visibility: "public",
    createdAtMs: 1796000000003,
  },
  {
    id: "lm_karachi_saddar",
    ownerId: "tavis_global_map",
    ownerName: "Karachi Solar & Tech Hub",
    name: "Regal Chowk Solar Alley · Stall 9",
    category: "shop",
    city: "Karachi, Pakistan",
    continent: "Asia",
    lat: 24.8615,
    lng: 67.0268,
    alleyNote: "Enter bike alley behind Regal Cinema signal, second solar canopy.",
    photoUrl: LOCAL_ASSETS.videoCraftsmanSolarA,
    visibility: "public",
    createdAtMs: 1796000000004,
  },
  {
    id: "lm_lagos_balogun",
    ownerId: "tavis_global_map",
    ownerName: "Balogun Textile Hub",
    name: "Balogun Market Lane 7 Logistics Pin",
    category: "rider_hub",
    city: "Lagos, Nigeria",
    continent: "Africa",
    lat: 6.4561,
    lng: 3.3881,
    alleyNote: "Express Rider loading bay beside Marina overpass corner.",
    photoUrl: LOCAL_ASSETS.videoFactoryTextilesA,
    visibility: "public",
    createdAtMs: 1796000000005,
  },
  {
    id: "lm_istanbul_bazaar",
    ownerId: "tavis_global_map",
    ownerName: "Bosphorus Ceramic & Brass",
    name: "Grand Bazaar Artisans Court · Gate 4",
    category: "shop",
    city: "Istanbul, Turkey",
    continent: "Europe",
    lat: 41.0112,
    lng: 28.9693,
    alleyNote: "Stone alleyway next to Nuruosmaniye Mosque courtyard.",
    photoUrl: LOCAL_ASSETS.videoArtisanCeramicsA,
    visibility: "public",
    createdAtMs: 1796000000006,
  },
];
