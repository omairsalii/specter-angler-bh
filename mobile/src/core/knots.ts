// Knots: what each one is for, and where to watch it tied. The app does not draw the knots itself:
// a half-clear animation is worse than none, so we send anglers to real filmed tutorials.
import { tt } from "../i18n";
export type Knot = { id: string; name: string; level: string; use: string; tip: string; videos: [label: string, query: string][] };

export const KNOTS: Knot[] = [
  {
    id: "fg", name: tt("عقدة FG"), level: tt("متوسطة"),
    use: tt("لوصل الخيط المضفر بالقائد الفلوروكربون. أقوى وصلة وأنحفها، وتمر من حلقات القصبة بسلاسة فلا تعيق الرمي البعيد."),
    tip: tt("إن كانت صعبة عليك في البداية فاستعمل عقدة Double Uni، فهي أسهل وتكفي للصيد من الشاطئ."),
    videos: [[tt("فيديو FG بالإنجليزية"), "FG knot tutorial braid to leader"], [tt("فيديو بالعربية"), tt("عقدة FG ربط المضفر بالليدر")]],
  },
  {
    id: "dbluni", name: tt("عقدة Double Uni"), level: tt("سهلة"),
    use: tt("بديل أسهل للـFG لوصل المضفر بالقائد. أضخم قليلا لكنها قوية ويمكن ربطها بسرعة حتى في الريح."),
    tip: tt("عدد اللفات على المضفر هو سر قوتها، فلا تقلل منه."),
    videos: [[tt("فيديو Double Uni بالإنجليزية"), "double uni knot braid to fluorocarbon"], [tt("فيديو بالعربية"), tt("عقدة يوني المزدوجة ربط الخيط")]],
  },
  {
    id: "palomar", name: tt("عقدة Palomar"), level: tt("سهلة"),
    use: tt("لربط الجك أو الكلاب أو المشبك بالقائد. من أقوى العقد وأسهلها."),
    tip: tt("مع الطعوم الكبيرة يصعب تمريرها من الحلقة، فاجعل الحلقة أطول."),
    videos: [[tt("فيديو Palomar بالإنجليزية"), "palomar knot how to tie"], [tt("فيديو بالعربية"), tt("عقدة بالومار")]],
  },
  {
    id: "loop", name: tt("العقدة الحلقية (Non-Slip Loop)"), level: tt("متوسطة"),
    use: tt("تربط الطعم بحلقة حرة لا تنقبض على عينه، فيتحرك الطعم بحرية أكبر. مهمة مع المنو والطعم السطحي والسوفت بيت."),
    tip: tt("حجم الحلقة يتحدد بموضع العقدة البسيطة الأولى، وحلقة صغيرة بقطر 3 إلى 5 مم تكفي."),
    videos: [[tt("فيديو Non-Slip Loop بالإنجليزية"), "non slip loop knot lure kreh"], [tt("فيديو بالعربية"), tt("عقدة اللوب للطعم الصناعي")]],
  },
  {
    id: "clinch", name: tt("عقدة Improved Clinch"), level: tt("سهلة"),
    use: tt("عقدة كلاسيكية لربط الكلاب أو الطعم بالخيط النايلون أو الفلوروكربون الرفيع. لا تستعمل مع المضفر لأنه ينزلق منها."),
    tip: tt("مع القائد الثخين فوق 30 رطلا تصعب هذه العقدة، فاستعمل Palomar أو العقدة الحلقية."),
    videos: [[tt("فيديو Improved Clinch بالإنجليزية"), "improved clinch knot"], [tt("فيديو بالعربية"), tt("عقدة الكلينش المحسنة")]],
  },
];

export const youtubeSearch = (q: string) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
