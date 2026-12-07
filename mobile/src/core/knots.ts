// Knots: what each one is for, and where to watch it tied. The app does not draw the knots itself:
// a half-clear animation is worse than none, so we send anglers to real filmed tutorials.
export type Knot = { id: string; name: string; level: string; use: string; tip: string; videos: [label: string, query: string][] };

export const KNOTS: Knot[] = [
  {
    id: "fg", name: "عقدة FG", level: "متوسطة",
    use: "لوصل الخيط المضفر بالقائد الفلوروكربون. أقوى وصلة وأنحفها، وتمر من حلقات القصبة بسلاسة فلا تعيق الرمي البعيد.",
    tip: "إن كانت صعبة عليك في البداية فاستعمل عقدة Double Uni، فهي أسهل وتكفي للصيد من الشاطئ.",
    videos: [["فيديو FG بالإنجليزية", "FG knot tutorial braid to leader"], ["فيديو بالعربية", "عقدة FG ربط المضفر بالليدر"]],
  },
  {
    id: "dbluni", name: "عقدة Double Uni", level: "سهلة",
    use: "بديل أسهل للـFG لوصل المضفر بالقائد. أضخم قليلا لكنها قوية ويمكن ربطها بسرعة حتى في الريح.",
    tip: "عدد اللفات على المضفر هو سر قوتها، فلا تقلل منه.",
    videos: [["فيديو Double Uni بالإنجليزية", "double uni knot braid to fluorocarbon"], ["فيديو بالعربية", "عقدة يوني المزدوجة ربط الخيط"]],
  },
  {
    id: "palomar", name: "عقدة Palomar", level: "سهلة",
    use: "لربط الجك أو الكلاب أو المشبك بالقائد. من أقوى العقد وأسهلها.",
    tip: "مع الطعوم الكبيرة يصعب تمريرها من الحلقة، فاجعل الحلقة أطول.",
    videos: [["فيديو Palomar بالإنجليزية", "palomar knot how to tie"], ["فيديو بالعربية", "عقدة بالومار"]],
  },
  {
    id: "loop", name: "العقدة الحلقية (Non-Slip Loop)", level: "متوسطة",
    use: "تربط الطعم بحلقة حرة لا تنقبض على عينه، فيتحرك الطعم بحرية أكبر. مهمة مع المنو والطعم السطحي والسوفت بيت.",
    tip: "حجم الحلقة يتحدد بموضع العقدة البسيطة الأولى، وحلقة صغيرة بقطر 3 إلى 5 مم تكفي.",
    videos: [["فيديو Non-Slip Loop بالإنجليزية", "non slip loop knot lure kreh"], ["فيديو بالعربية", "عقدة اللوب للطعم الصناعي"]],
  },
  {
    id: "clinch", name: "عقدة Improved Clinch", level: "سهلة",
    use: "عقدة كلاسيكية لربط الكلاب أو الطعم بالخيط النايلون أو الفلوروكربون الرفيع. لا تستعمل مع المضفر لأنه ينزلق منها.",
    tip: "مع القائد الثخين فوق 30 رطلا تصعب هذه العقدة، فاستعمل Palomar أو العقدة الحلقية.",
    videos: [["فيديو Improved Clinch بالإنجليزية", "improved clinch knot"], ["فيديو بالعربية", "عقدة الكلينش المحسنة"]],
  },
];

export const youtubeSearch = (q: string) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
