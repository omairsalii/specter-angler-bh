// "What should I tie on?" — the lure / line / leader advisor, ported 1:1 from the web app (recommend()).
// Pure function: tested, and shared by every screen that suggests a rig.

export type Clarity = "clear" | "stained" | "murky";
export type Light = "low" | "day" | "cloudy" | "night";
export type Bottom = "sand" | "rocks" | "grass";
export type Depth = "shallow" | "mid" | "deep";

export type RigInput = { clarity: Clarity; light: Light; bottom: Bottom; depth: Depth; wind: number; wave: number; sst: number };

export type Rig = {
  lure: string;
  keys: string[];
  alt: string;
  altKeys: string[];
  why: string[];
  color: string;
  weight: string;
  retrieve: string;
  main: string;
  leader: string;
  knots: string[];
};

export const RIG_LABELS = {
  clarity: { title: "صفاء الماء (انظر إليه بنفسك)", opts: { clear: "صاف", stained: "عكارة خفيفة", murky: "عكر" } },
  light: { title: "الإضاءة", opts: { low: "فجر / غروب", day: "نهار مشمس", cloudy: "نهار غائم", night: "ليل" } },
  bottom: { title: "طبيعة القاع أمامك", opts: { sand: "رمل", rocks: "صخور / كاسر", grass: "أعشاب" } },
  depth: { title: "العمق القريب", opts: { shallow: "ضحل (أقل من متر ونصف)", mid: "متوسط", deep: "عميق (أكثر من 3 أمتار)" } },
} as const;

export function recommend(c: RigInput): Rig {
  const out: Rig = { lure: "", keys: [], why: [], color: "", weight: "", retrieve: "", main: "", leader: "", knots: [], alt: "", altKeys: [] };
  // Lure type
  if(c.light==="night"){
    out.lure = "منو عائم أو سوفت بيت داكن"; out.keys=["float_minnow","paddle"];
    out.why.push("في الليل يرى المفترس ظل الطعم على السطح، فالشكل الداكن أوضح له");
  } else if(c.light==="low" && c.wind<20 && c.wave<0.8 && c.depth!=="deep"){
    out.lure = "طعم سطحي (بوبر أو ستكبيت)"; out.keys=["popper","stickbait"];
    out.alt = "إن لم تأت ضربات خلال 20 دقيقة، انتقل إلى منو غاطس"; out.altKeys=["sink_minnow"];
    out.why.push("في الضوء الخافت يطارد المفترس صغار السمك عند السطح، والضربة السطحية أمتع ما في الصيد");
  } else if((c.wind>20 || c.depth==="deep") && c.bottom==="rocks" && c.wind<=25){
    out.lure = "جك بطيء (Slow pitch jig) للقاع الصخري"; out.keys=["slow_jig"];
    out.alt = "جك سريع (Fast jig) إن رأيت مطاردة للسمك الصغير"; out.altKeys=["fast_jig"];
    out.why.push("القاع صخري وعميق: الجك البطيء يرفرف قرب الصخور حيث يكمن الهامور والشعري، والضربة تأتي وهو ينزل");
  } else if(c.wind>20 || c.depth==="deep"){
    out.lure = "جك سريع (Fast jig) أو جك معدني للرمي"; out.keys=["fast_jig","jig"];
    out.alt = "جك بطيء قرب القاع، أو سوفت بيت ثقيل الرأس"; out.altKeys=["slow_jig","paddle"];
    out.why.push(c.wind>20 ? "الجك ثقيل ونحيف فيشق الريح ويصل بعيدا" : "الجك يغوص بسرعة إلى العمق حيث يقف السمك، والسحب السريع يغري الكنعد والجش");
  } else if(c.bottom==="grass" || (c.bottom==="rocks" && c.depth==="shallow")){
    out.lure = "سوفت بيت بكلاب مخفي (Weedless)"; out.keys=["weedless"];
    out.alt = "منو عائم يسحب فوق الصخور"; out.altKeys=["float_minnow"];
    out.why.push("الكلاب المخفي لا يعلق في الأعشاب والصخور، فتقل خسارة الطعوم");
  } else if(c.light==="day" && c.clarity==="clear"){
    out.lure = "سوفت بيت بذيل متحرك (Paddle tail) على رأس رصاص"; out.keys=["paddle"];
    out.alt = "منو غاطس بألوان طبيعية"; out.altKeys=["sink_minnow"];
    out.why.push("في الماء الصافي والشمس القوية يحتاج السمك طعما واقعي الحركة");
  } else {
    out.lure = "منو غاطس (Sinking minnow)"; out.keys=["sink_minnow"];
    out.alt = "سوفت بيت بذيل متحرك"; out.altKeys=["paddle"];
    out.why.push("منو غاطس طعم متعدد الاستعمال يغطي طبقات الماء المتوسطة");
  }
  // Color
  if(c.light==="night") out.color = "أسود أو بنفسجي، أو لون متوهج";
  else if(c.clarity==="clear") out.color = c.light==="day" ? "ألوان طبيعية: فضي، أزرق وأبيض، شفاف" : "أبيض لؤلؤي أو فضي لامع";
  else if(c.clarity==="stained") out.color = "أبيض، أو شارتروز مع أبيض، أو وردي";
  else out.color = "شارتروز أو برتقالي فاقع، أو أسود لظل واضح. ويفضل طعم بخشخيشة (Rattle)";
  // Weight
  const w = c.wind;
  if(out.keys.includes("slow_jig")) out.weight = c.depth==="deep" || w>15 ? "40–60 غراما" : "20–40 غراما";
  else if(out.keys.includes("fast_jig")) out.weight = w>25 ? "40–60 غراما" : w>15 ? "30–40 غراما" : "20–30 غراما";
  else if(out.lure.includes("جك")) out.weight = w>25 ? "30–40 غرام" : w>15 ? "20–30 غرام" : "15–20 غرام";
  else if(out.lure.includes("سوفت")) out.weight = c.depth==="deep" ? "رأس 14–21 غرام" : c.depth==="shallow" ? "رأس 5–7 غرامات" : "رأس 7–14 غرام";
  else out.weight = w>20 ? "طعم 15–25 غرام (الأثقل يرمى أبعد)" : "طعم 9–15 غرام";
  // Retrieve
  if(c.sst<20) out.retrieve = "سحب بطيء مع توقفات طويلة، فالسمك كسول في الماء البارد";
  else if(c.sst>30) out.retrieve = "سحب سريع ومتقطع في الفجر، ثم أعمق وأبطأ مع ارتفاع الشمس";
  else out.retrieve = out.lure.includes("سطحي") ? "نترات قصيرة بطرف القصبة مع توقف ثانية، والضربة غالبا تأتي في التوقف"
                   : out.keys.includes("slow_jig") ? "ارم واتركه يصل القاع، ثم رفعة قصيرة مع ربع لفة، واتركه يرفرف نازلا؛ راقب الخيط أثناء النزول"
                   : out.keys.includes("fast_jig") ? "ارم واتركه يصل القاع، ثم نترة قوية مع كل لفة بسرعة حتى منتصف الماء، ثم اتركه يغوص وكرر"
                   : out.lure.includes("جك") ? "ارم واتركه يصل القاع، ثم ارفعه بقوة ودعه يسقط، وكرر"
                   : "سحب متوسط ثابت، مع نترة خفيفة كل بضع لفات";
  // Line
  const rocky = c.bottom==="rocks";
  out.main = "خيط مضفر PE رقم 1 إلى 1.5 (قوة 20–30 رطلا)";
  out.leader = rocky ? "فلوروكربون 40–50 رطلا، بطول 1.5–2 متر لمقاومة احتكاك الصخور" : "فلوروكربون 25–30 رطلا، بطول متر إلى متر ونصف";
  if(c.clarity==="clear" && !rocky) out.leader = "فلوروكربون 20–25 رطلا (أنحف لأن الماء صاف)، بطول متر ونصف";
  out.knots = ["fg", out.lure.includes("جك") ? "palomar" : "loop"];
  return out;
}
