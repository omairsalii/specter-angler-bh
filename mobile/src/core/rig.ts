// "What should I tie on?" — the lure / line / leader advisor, ported 1:1 from the web app (recommend()).
// Pure function: tested, and shared by every screen that suggests a rig.
import { tt } from "../i18n";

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
  clarity: { title: tt("صفاء الماء (انظر إليه بنفسك)"), opts: { clear: tt("صاف"), stained: tt("عكارة خفيفة"), murky: tt("عكر") } },
  light: { title: tt("الإضاءة"), opts: { low: tt("فجر / غروب"), day: tt("نهار مشمس"), cloudy: tt("نهار غائم"), night: tt("ليل") } },
  bottom: { title: tt("طبيعة القاع أمامك"), opts: { sand: tt("رمل"), rocks: tt("صخور / كاسر"), grass: tt("أعشاب") } },
  depth: { title: tt("العمق القريب"), opts: { shallow: tt("ضحل (أقل من متر ونصف)"), mid: tt("متوسط"), deep: tt("عميق (أكثر من 3 أمتار)") } },
} as const;

export function recommend(c: RigInput): Rig {
  const out: Rig = { lure: "", keys: [], why: [], color: "", weight: "", retrieve: "", main: "", leader: "", knots: [], alt: "", altKeys: [] };
  // Lure type
  if(c.light==="night"){
    out.lure = tt("منو عائم أو سوفت بيت داكن"); out.keys=["float_minnow","paddle"];
    out.why.push(tt("في الليل يرى المفترس ظل الطعم على السطح، فالشكل الداكن أوضح له"));
  } else if(c.light==="low" && c.wind<20 && c.wave<0.8 && c.depth!=="deep"){
    out.lure = tt("طعم سطحي (بوبر أو ستكبيت)"); out.keys=["popper","stickbait"];
    out.alt = tt("إن لم تأت ضربات خلال 20 دقيقة، انتقل إلى منو غاطس"); out.altKeys=["sink_minnow"];
    out.why.push(tt("في الضوء الخافت يطارد المفترس صغار السمك عند السطح، والضربة السطحية أمتع ما في الصيد"));
  } else if((c.wind>20 || c.depth==="deep") && c.bottom==="rocks" && c.wind<=25){
    out.lure = tt("جك بطيء (Slow pitch jig) للقاع الصخري"); out.keys=["slow_jig"];
    out.alt = tt("جك سريع (Fast jig) إن رأيت مطاردة للسمك الصغير"); out.altKeys=["fast_jig"];
    out.why.push(tt("القاع صخري وعميق: الجك البطيء يرفرف قرب الصخور حيث يكمن الهامور والشعري، والضربة تأتي وهو ينزل"));
  } else if(c.wind>20 || c.depth==="deep"){
    out.lure = tt("جك سريع (Fast jig) أو جك معدني للرمي"); out.keys=["fast_jig","jig"];
    out.alt = tt("جك بطيء قرب القاع، أو سوفت بيت ثقيل الرأس"); out.altKeys=["slow_jig","paddle"];
    out.why.push(c.wind>20 ? tt("الجك ثقيل ونحيف فيشق الريح ويصل بعيدا") : tt("الجك يغوص بسرعة إلى العمق حيث يقف السمك، والسحب السريع يغري الكنعد والجش"));
  } else if(c.bottom==="grass" || (c.bottom==="rocks" && c.depth==="shallow")){
    out.lure = tt("سوفت بيت بكلاب مخفي (Weedless)"); out.keys=["weedless"];
    out.alt = tt("منو عائم يسحب فوق الصخور"); out.altKeys=["float_minnow"];
    out.why.push(tt("الكلاب المخفي لا يعلق في الأعشاب والصخور، فتقل خسارة الطعوم"));
  } else if(c.light==="day" && c.clarity==="clear"){
    out.lure = tt("سوفت بيت بذيل متحرك (Paddle tail) على رأس رصاص"); out.keys=["paddle"];
    out.alt = tt("منو غاطس بألوان طبيعية"); out.altKeys=["sink_minnow"];
    out.why.push(tt("في الماء الصافي والشمس القوية يحتاج السمك طعما واقعي الحركة"));
  } else {
    out.lure = tt("منو غاطس (Sinking minnow)"); out.keys=["sink_minnow"];
    out.alt = tt("سوفت بيت بذيل متحرك"); out.altKeys=["paddle"];
    out.why.push(tt("منو غاطس طعم متعدد الاستعمال يغطي طبقات الماء المتوسطة"));
  }
  // Color
  if(c.light==="night") out.color = tt("أسود أو بنفسجي، أو لون متوهج");
  else if(c.clarity==="clear") out.color = c.light==="day" ? tt("ألوان طبيعية: فضي، أزرق وأبيض، شفاف") : tt("أبيض لؤلؤي أو فضي لامع");
  else if(c.clarity==="stained") out.color = tt("أبيض، أو شارتروز مع أبيض، أو وردي");
  else out.color = tt("شارتروز أو برتقالي فاقع، أو أسود لظل واضح. ويفضل طعم بخشخيشة (Rattle)");
  // Weight
  const w = c.wind;
  if(out.keys.includes("slow_jig")) out.weight = c.depth==="deep" || w>15 ? tt("40–60 غراما") : tt("20–40 غراما");
  else if(out.keys.includes("fast_jig")) out.weight = w>25 ? tt("40–60 غراما") : w>15 ? tt("30–40 غراما") : tt("20–30 غراما");
  else if(out.lure.includes(tt("جك"))) out.weight = w>25 ? tt("30–40 غرام") : w>15 ? tt("20–30 غرام") : tt("15–20 غرام");
  else if(out.lure.includes(tt("سوفت"))) out.weight = c.depth==="deep" ? tt("رأس 14–21 غرام") : c.depth==="shallow" ? tt("رأس 5–7 غرامات") : tt("رأس 7–14 غرام");
  else out.weight = w>20 ? tt("طعم 15–25 غرام (الأثقل يرمى أبعد)") : tt("طعم 9–15 غرام");
  // Retrieve
  if(c.sst<20) out.retrieve = tt("سحب بطيء مع توقفات طويلة، فالسمك كسول في الماء البارد");
  else if(c.sst>30) out.retrieve = tt("سحب سريع ومتقطع في الفجر، ثم أعمق وأبطأ مع ارتفاع الشمس");
  else out.retrieve = out.lure.includes(tt("سطحي")) ? tt("نترات قصيرة بطرف القصبة مع توقف ثانية، والضربة غالبا تأتي في التوقف")
                   : out.keys.includes("slow_jig") ? tt("ارم واتركه يصل القاع، ثم رفعة قصيرة مع ربع لفة، واتركه يرفرف نازلا؛ راقب الخيط أثناء النزول")
                   : out.keys.includes("fast_jig") ? tt("ارم واتركه يصل القاع، ثم نترة قوية مع كل لفة بسرعة حتى منتصف الماء، ثم اتركه يغوص وكرر")
                   : out.lure.includes(tt("جك")) ? tt("ارم واتركه يصل القاع، ثم ارفعه بقوة ودعه يسقط، وكرر")
                   : tt("سحب متوسط ثابت، مع نترة خفيفة كل بضع لفات");
  // Line
  const rocky = c.bottom==="rocks";
  out.main = tt("خيط مضفر PE رقم 1 إلى 1.5 (قوة 20–30 رطلا)");
  out.leader = rocky ? tt("فلوروكربون 40–50 رطلا، بطول 1.5–2 متر لمقاومة احتكاك الصخور") : tt("فلوروكربون 25–30 رطلا، بطول متر إلى متر ونصف");
  if(c.clarity==="clear" && !rocky) out.leader = tt("فلوروكربون 20–25 رطلا (أنحف لأن الماء صاف)، بطول متر ونصف");
  out.knots = ["fg", out.lure.includes(tt("جك")) ? "palomar" : "loop"];
  return out;
}
