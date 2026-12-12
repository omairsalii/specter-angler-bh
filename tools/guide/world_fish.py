"""Adds the seas of the world to the field guide.

Gives every Gulf fish the seas it lives in, and adds the common sport fish and the dangerous
species of other seas. Text is Arabic (the guide's source language) with an English line in
mobile/src/i18n/guide/en.json; other languages fall back to English until translated.
Illustrations are drawn here (no licensed photo yet). Run from the repo root:
    python3 tools/guide/world_fish.py
"""
import json, os, random

GUIDE = "mobile/src/data/guide/guide.json"
EN = "mobile/src/i18n/guide/en.json"

SEAS = ["gulf", "redsea", "arabian", "med", "atl_e", "atl_w", "pac_e", "asia", "aus"]

# Seas of the Gulf fish already in the guide.
OLD = {
    "hamour": ["gulf", "redsea", "arabian", "asia", "aus"],
    "kanad": ["gulf", "redsea", "arabian", "asia", "aus"],
    "jesh": ["gulf", "redsea", "arabian", "asia", "aus"],
    "queen": ["gulf", "redsea", "arabian", "asia", "aus"],
    "shaari": ["gulf", "redsea", "arabian", "asia", "aus"],
    "safi": ["gulf", "redsea", "arabian", "asia", "med"],
    "sobaity": ["gulf", "arabian"],
    "faskar": ["gulf", "redsea", "arabian"],
    "barracuda": SEAS,
    "catfish": ["gulf", "arabian", "asia", "atl_w"],
    "stingray": SEAS,
    "stonefish": ["gulf", "redsea", "arabian", "asia", "aus"],
    "seasnake": ["gulf", "arabian", "asia", "aus", "pac_e"],
}

# id, Arabic name, English name, scientific name, tags, seas, shape, colours (back, belly, fins), pattern,
# then look / where / lure / warn in Arabic and in English.
NEW = [
 ("yellowfin", "التونة صفراء الزعانف", "Yellowfin tuna", "Thunnus albacares", ["lure"], ["redsea", "arabian", "asia", "aus", "atl_w", "pac_e", "atl_e"],
  "torpedo", ("#1d3557", "#d8dee4", "#f2c230"), "finlets",
  "جسم مغزلي قوي، ظهر أزرق داكن وبطن فضي، وزعانف ظهرية وشرجية طويلة صفراء زاهية.",
  "المياه المفتوحة العميقة بعيدا عن الساحل، وتتبع أسراب السمك الصغير والطيور الغاطسة.",
  "بوبر وستكبيت فوق الأسراب، أو جك ثقيل، أو سحب طعوم صناعية خلف القارب.",
  "سريعة وقوية جدا وقد تستنزف بكرتك، فاستعمل معدات ثقيلة وخيطا كافيا.",
  "Strong torpedo body, dark blue back and silver belly, with long bright yellow dorsal and anal fins.",
  "Deep open water away from the coast, following bait schools and diving birds.",
  "Poppers and stickbaits over feeding schools, heavy jigs, or lures trolled behind the boat.",
  "Very fast and powerful and can empty a reel, so use heavy gear and plenty of line."),
 ("dorado", "الدورادو (ماهي ماهي)", "Mahi-mahi (dorado)", "Coryphaena hippurus", ["lure"], ["redsea", "arabian", "med", "atl_e", "atl_w", "pac_e", "asia", "aus"],
  "deephead", ("#2a9d5c", "#f4e04d", "#2f7fb8"), "spots",
  "رأس عريض مرتفع خصوصا عند الذكر، وألوان زاهية بين الأخضر والذهبي والأزرق تبهت بعد الصيد.",
  "المياه الدافئة المفتوحة، وتتجمع تحت الأجسام الطافية والأعشاب البحرية العائمة.",
  "سحب طعوم صناعية، أو رمي بوبر وجك قرب الأجسام الطافية.",
  "",
  "Tall blunt head, especially in males, and bright green, gold and blue colours that fade once caught.",
  "Warm open water, gathering under floating objects and drifting weed.",
  "Trolled lures, or poppers and jigs cast near floating objects.",
  ""),
 ("sailfish", "سمكة الشراع", "Sailfish", "Istiophorus platypterus", ["lure"], ["redsea", "arabian", "asia", "aus", "atl_w", "pac_e", "atl_e"],
  "billfish", ("#1b3a5c", "#dfe6ec", "#25578a"), "bars",
  "منقار طويل كالرمح، وزعنفة ظهرية ضخمة كالشراع، وجسم أزرق داكن بخطوط عمودية فاتحة.",
  "المياه الدافئة المفتوحة قرب حواف الأعماق، وتطارد أسراب السردين.",
  "سحب طعوم صناعية أو طعم حي خلف القارب.",
  "يصاد غالبا ليطلق. أبقها في الماء عند فك الخطاف، واحذر المنقار عند الاقتراب منها.",
  "A long spear-like bill, a huge sail-like dorsal fin, and a dark blue body with pale vertical bars.",
  "Warm open water near drop-offs, chasing schools of sardines.",
  "Lures or live bait trolled behind the boat.",
  "Mostly caught and released. Keep it in the water to unhook, and mind the bill up close."),
 ("bluefin", "التونة زرقاء الزعانف", "Atlantic bluefin tuna", "Thunnus thynnus", ["lure"], ["med", "atl_e", "atl_w"],
  "torpedo", ("#14213d", "#d9dde2", "#3d4f6b"), "finlets",
  "أكبر أنواع التونة، جسم ممتلئ مغزلي، ظهر أزرق داكن جدا وبطن فضي، وزعانف صغيرة صفراء قرب الذيل.",
  "المياه المفتوحة في الأطلسي والمتوسط، وتقترب من الساحل في مواسم هجرتها.",
  "ستكبيت وبوبر فوق الأسراب، أو سحب طعوم صناعية.",
  "صيدها محكوم بحصص وتصاريح صارمة في أغلب الدول، فتحقق من أنظمة بلدك قبل الصيد.",
  "The largest tuna: a thick torpedo body, very dark blue back, silver belly, and small yellow finlets near the tail.",
  "Open water of the Atlantic and Mediterranean, coming near the coast in migration seasons.",
  "Stickbaits and poppers over schools, or trolled lures.",
  "Catches are tightly ruled by quotas and permits in most countries, so check your local rules first."),
 ("seabass", "القاروص الأوروبي", "European seabass", "Dicentrarchus labrax", ["lure"], ["med", "atl_e"],
  "classic", ("#6c7a86", "#e9edf0", "#5a6670"), "none",
  "جسم فضي انسيابي، ظهر رمادي، وزعنفتان ظهريتان منفصلتان، وبقعة داكنة على غطاء الخياشيم.",
  "الشواطئ الصخرية والرملية ومصبات الأنهار، ويقترب من الأمواج عند الفجر والغروب.",
  "طعوم سطحية وأسماك صناعية سابحة، أو سوفت بيت قرب الصخور والتيار.",
  "غطاء خياشيمه وأشواك زعنفته حادة. وفي كثير من الدول حد أدنى للحجم، فأطلق الصغير.",
  "Sleek silver body, grey back, two separate dorsal fins, and a dark spot on the gill cover.",
  "Rocky and sandy shores and estuaries, coming close to the surf at dawn and dusk.",
  "Surface lures and swimming plugs, or soft plastics near rocks and current.",
  "Sharp gill covers and fin spines. Many countries set a minimum size, so release small fish."),
 ("dorade", "الدنيس", "Gilthead seabream", "Sparus aurata", [], ["med", "atl_e"],
  "deep", ("#8a96a0", "#eef1f3", "#6f7b85"), "goldband",
  "جسم بيضاوي فضي، وشريط ذهبي بين العينين، وبقعة داكنة عند بداية غطاء الخياشيم.",
  "القيعان الرملية والأعشاب البحرية والصخور القريبة من الساحل والموانئ.",
  "طعم طبيعي كالجمبري والديدان وبلح البحر على القاع، وأحيانا سوفت بيت صغير.",
  "",
  "Oval silver body, a gold band between the eyes, and a dark spot where the gill cover starts.",
  "Sandy bottoms, seagrass, and rocks near the coast and in harbours.",
  "Natural baits such as prawn, worms and mussel on the bottom, sometimes a small soft plastic.",
  ""),
 ("mackerel", "الماكريل الأطلسي", "Atlantic mackerel", "Scomber scombrus", ["lure"], ["atl_e", "atl_w", "med"],
  "torpedo", ("#2a6f6a", "#e8eef0", "#3a5a58"), "wavy",
  "سمكة صغيرة مغزلية، ظهر أخضر مزرق بخطوط سوداء متموجة، وبطن فضي.",
  "أسراب كبيرة قرب السطح، وتقترب من الأرصفة والشواطئ في الصيف.",
  "مجموعة ريش أو سابيكي بعدة خطافات، أو ملعقة صغيرة.",
  "",
  "Small torpedo-shaped fish with a blue-green back marked by wavy black lines, and a silver belly.",
  "Large schools near the surface, coming close to piers and beaches in summer.",
  "Feather or sabiki rigs with several hooks, or a small spoon.",
  ""),
 ("pollack", "البولاك", "Pollack", "Pollachius pollachius", ["lure"], ["atl_e"],
  "classic", ("#7a6a3a", "#e6e1cf", "#5e5430"), "line",
  "جسم بني مخضر أو برونزي، وخط جانبي داكن منحن، وفك سفلي بارز.",
  "حول الصخور والشعاب وحطام السفن في شمال الأطلسي.",
  "سوفت بيت بشكل سمكة رملية، أو جك يسحب فوق الصخور والحطام.",
  "",
  "Brownish-green or bronze body, a dark curved lateral line, and a jutting lower jaw.",
  "Around rocks, reefs and wrecks in the North Atlantic.",
  "Sand-eel soft plastics, or jigs worked over rocks and wrecks.",
  ""),
 ("cod", "القد الأطلسي", "Atlantic cod", "Gadus morhua", [], ["atl_e", "atl_w"],
  "heavy", ("#8a7a55", "#e8e3d4", "#6d6045"), "spots",
  "جسم ممتلئ مرقط بالبني أو الأخضر، وخط جانبي فاتح، وشعرة لحمية تحت الذقن.",
  "القيعان الباردة حول الصخور والحطام وحواف الأعماق في شمال الأطلسي.",
  "جك ثقيل أو طعم طبيعي على القاع.",
  "مخزونه متراجع في مناطق كثيرة، وله مواسم وحدود صيد، فتحقق من أنظمة بلدك.",
  "Heavy body mottled brown or green, a pale lateral line, and a barbel under the chin.",
  "Cold bottoms around rocks, wrecks and drop-offs in the North Atlantic.",
  "Heavy jigs, or natural bait on the bottom.",
  "Stocks are down in many areas, with seasons and limits, so check your local rules."),
 ("amberjack", "الأملس (سمكة الكهرمان)", "Greater amberjack", "Seriola dumerili", ["lure"], ["med", "atl_e", "atl_w", "redsea", "arabian", "asia", "aus", "pac_e", "gulf"],
  "torpedo", ("#6b6a52", "#e7e4d6", "#c9a227"), "band",
  "جسم طويل قوي، ظهر بني مزيت وبطن فاتح، وشريط داكن مائل يمر بالعين، وخط ذهبي على الجانب.",
  "حول الصخور العميقة وحطام السفن والجزر في المياه الدافئة والمعتدلة.",
  "جك عمودي ثقيل، أو بوبر عند السطح، أو طعم حي.",
  "قوي جدا ويندفع نحو الصخور بعد الضربة، فاستعمل قائدا قويا وامنعه من الغوص.",
  "Long powerful body, olive-brown back and pale belly, a dark diagonal band through the eye, and a gold side stripe.",
  "Around deep rocks, wrecks and islands in warm and temperate seas.",
  "Heavy vertical jigs, poppers on top, or live bait.",
  "Very strong and runs for the rocks once hooked, so use a strong leader and keep it from diving."),
 ("leerfish", "اللشفى (الليرفيش)", "Leerfish (garrick)", "Lichia amia", ["lure"], ["med", "atl_e"],
  "deep", ("#5f6f7a", "#eef1f3", "#4e5c66"), "line",
  "جسم فضي عريض مضغوط، وخط جانبي متعرج واضح، وذيل مشقوق داكن الأطراف.",
  "الشواطئ الرملية والصخرية ومصبات الأنهار في المتوسط وغرب أفريقيا.",
  "طعوم سطحية وأسماك صناعية سابحة، أو طعم حي.",
  "",
  "Broad flat silver body, a clear wavy lateral line, and a forked tail with dark tips.",
  "Sandy and rocky shores and estuaries in the Mediterranean and West Africa.",
  "Surface lures and swimming plugs, or live bait.",
  ""),
 ("bluefish", "سمك المنجل (البلوفيش)", "Bluefish (tailor)", "Pomatomus saltatrix", ["lure", "danger"], ["med", "atl_e", "atl_w", "aus"],
  "classic", ("#3d6f8e", "#e3eaef", "#2f5670"), "none",
  "جسم أزرق مخضر وبطن فضي، وفم كبير بأسنان حادة جدا، وبقعة داكنة عند قاعدة الزعنفة الصدرية.",
  "الشواطئ والأمواج ومصبات الأنهار، ويهاجم أسراب السمك الصغير بشراسة.",
  "ملعقة معدنية أو بوبر، مع قائد سلكي أو فلوروكربون سميك.",
  "أسنانه تقطع الخيط والأصابع، فلا تدخل يدك في فمه واستعمل كماشة لفك الخطاف.",
  "Blue-green body and silver belly, a big mouth with very sharp teeth, and a dark spot at the base of the pectoral fin.",
  "Beaches, surf and estuaries, attacking bait schools fiercely.",
  "Metal spoons or poppers, with a wire or heavy fluorocarbon leader.",
  "Its teeth cut line and fingers: keep your hand out of its mouth and unhook with pliers."),
 ("stripedbass", "القاروص المخطط", "Striped bass", "Morone saxatilis", ["lure"], ["atl_w"],
  "classic", ("#58636c", "#eef1f3", "#47515a"), "stripes",
  "جسم فضي طويل، وسبعة أو ثمانية خطوط داكنة أفقية على الجانبين.",
  "الشواطئ والصخور ومصبات الأنهار على ساحل أمريكا الشمالية الشرقي.",
  "أسماك صناعية سابحة وطعوم سطحية وسوفت بيت، خصوصا في الليل والفجر.",
  "له حدود حجم وعدد صارمة تتغير كل عام، فتحقق من أنظمة الولاية قبل الصيد.",
  "Long silver body with seven or eight dark horizontal stripes along the sides.",
  "Beaches, rocks and estuaries on the east coast of North America.",
  "Swimming plugs, surface lures and soft plastics, especially at night and dawn.",
  "Strict size and bag limits that change yearly, so check state rules before fishing."),
 ("reddrum", "الطبل الأحمر", "Red drum (redfish)", "Sciaenops ocellatus", ["lure"], ["atl_w"],
  "classic", ("#b4693a", "#efe1d2", "#8f5230"), "tailspot",
  "جسم نحاسي محمر، وبقعة سوداء واحدة أو أكثر قرب الذيل.",
  "المياه الضحلة والمستنقعات الساحلية ومصبات خليج المكسيك والأطلسي.",
  "ملعقة ذهبية أو سوفت بيت أو طعم حي في المياه الضحلة.",
  "له حدود حجم وعدد في كل ولاية، فتحقق من الأنظمة.",
  "Coppery-red body with one or more black spots near the tail.",
  "Shallow flats, salt marshes and estuaries of the Gulf of Mexico and the Atlantic.",
  "Gold spoons, soft plastics or live bait in shallow water.",
  "Size and bag limits in every state, so check the rules."),
 ("snook", "السنوك", "Common snook", "Centropomus undecimalis", ["lure"], ["atl_w"],
  "classic", ("#8c8a6a", "#eceadf", "#6f6d52"), "line",
  "جسم طويل فضي مصفر، وخط جانبي أسود واضح، وفك سفلي بارز.",
  "حول أشجار المنغروف والجسور والأرصفة ومصبات الأنهار في فلوريدا والكاريبي.",
  "أسماك صناعية سابحة وسوفت بيت قرب الظل والتيار، أو طعم حي.",
  "حافة غطاء خياشيمه حادة كالشفرة. وله مواسم مغلقة وحدود حجم، فتحقق من الأنظمة.",
  "Long yellowish-silver body, a bold black lateral line, and a jutting lower jaw.",
  "Around mangroves, bridges, docks and inlets in Florida and the Caribbean.",
  "Swimming plugs and soft plastics near shade and current, or live bait.",
  "Its gill cover edge is razor sharp. Closed seasons and size limits apply, so check the rules."),
 ("tarpon", "التاربون", "Atlantic tarpon", "Megalops atlanticus", ["lure"], ["atl_w", "atl_e"],
  "heavy", ("#5d6f7c", "#f1f3f5", "#4b5a65"), "scales",
  "سمكة كبيرة فضية لامعة بحراشف عريضة جدا، وفم متجه إلى أعلى، وخيط طويل في آخر الزعنفة الظهرية.",
  "المصبات والقنوات والسواحل الدافئة في الأطلسي والكاريبي، وتقفز عاليا عند الصيد.",
  "طعم حي، أو أسماك صناعية سابحة وسوفت بيت كبيرة.",
  "تصاد غالبا لتطلق، وفي بعض الولايات تحتاج تصريحا لإبقائها. أبقها في الماء ولا ترفعها من فكها.",
  "A big shining silver fish with very large scales, an upturned mouth, and a long filament at the end of the dorsal fin.",
  "Estuaries, channels and warm coasts of the Atlantic and Caribbean, jumping high when hooked.",
  "Live bait, or large swimming plugs and soft plastics.",
  "Mostly released, and some states need a tag to keep one. Keep it in the water and do not lift it by the jaw."),
 ("halibut", "الهلبوت الهادئ", "Pacific halibut", "Hippoglossus stenolepis", [], ["pac_e"],
  "flat", ("#6b5e4a", "#f0ece4", "#55493a"), "spots",
  "سمكة مفلطحة ضخمة، العينان على الجانب الأعلى البني المرقط، والجانب السفلي أبيض.",
  "القيعان الباردة في شمال المحيط الهادئ من كاليفورنيا إلى ألاسكا.",
  "جك ثقيل أو طعم طبيعي على القاع.",
  "قد تزن أكثر من 100 كيلوغرام وتتخبط بقوة على سطح القارب. ولها حصص وحدود حجم، فتحقق من الأنظمة.",
  "A huge flatfish with both eyes on the mottled brown upper side and a white underside.",
  "Cold bottoms of the North Pacific from California to Alaska.",
  "Heavy jigs or natural bait on the bottom.",
  "Can weigh over 100 kg and thrashes hard on deck. Quotas and size limits apply, so check the rules."),
 ("chinook", "سلمون الملك (التشينوك)", "Chinook (king) salmon", "Oncorhynchus tshawytscha", ["lure"], ["pac_e"],
  "classic", ("#4e5f6e", "#eef1f3", "#3c4a56"), "spots",
  "أكبر أنواع سلمون المحيط الهادئ، ظهر أزرق مخضر ببقع سوداء صغيرة، ولثة سوداء.",
  "المياه الساحلية الباردة وقرب مصبات الأنهار التي يصعدها للتكاثر.",
  "سحب ملاعق وطعوم صناعية دوارة، أو مع ألواح التوجيه في العمق.",
  "مواسمه وحدوده صارمة جدا وتختلف بين الأنهار والمناطق، فتحقق من الأنظمة قبل كل رحلة.",
  "The largest Pacific salmon: a blue-green back with small black spots, and black gums.",
  "Cold coastal waters and near the river mouths it climbs to spawn.",
  "Trolled spoons and spinning lures, or with dodgers and flashers at depth.",
  "Seasons and limits are very strict and differ by river and area, so check the rules before every trip."),
 ("lingcod", "اللينغكود", "Lingcod", "Ophiodon elongatus", ["lure"], ["pac_e"],
  "heavy", ("#6b6448", "#e6e2d2", "#57513a"), "spots",
  "جسم طويل مرقط بالبني والأخضر، ورأس كبير، وفم واسع بأسنان حادة.",
  "القيعان الصخرية والشعاب على الساحل الغربي لأمريكا الشمالية.",
  "جك ثقيل أو سوفت بيت كبير يسحب قرب الصخور.",
  "أسنانه حادة، فاستعمل كماشة لفك الخطاف.",
  "Long body mottled brown and green, a big head, and a wide mouth with sharp teeth.",
  "Rocky bottoms and reefs on the west coast of North America.",
  "Heavy jigs or large soft plastics worked near rocks.",
  "Sharp teeth, so unhook with pliers."),
 ("yellowtail", "الذيل الأصفر الكاليفورني", "California yellowtail", "Seriola dorsalis", ["lure"], ["pac_e"],
  "torpedo", ("#4a6a8a", "#eef1f3", "#e0b52a"), "band",
  "جسم طويل قوي، ظهر أزرق مخضر، وخط أصفر على الجانب، وذيل أصفر.",
  "حول الجزر والصخور وغابات الأعشاب البحرية في جنوب كاليفورنيا والمكسيك.",
  "جك معدني يسحب بسرعة أو بوبر، أو طعم حي.",
  "يندفع نحو الصخور والأعشاب بعد الضربة، فاستعمل معدات قوية.",
  "Long powerful body, blue-green back, a yellow side stripe and a yellow tail.",
  "Around islands, rocks and kelp beds in southern California and Mexico.",
  "Fast-retrieved metal jigs or poppers, or live bait.",
  "Runs for rocks and kelp once hooked, so use strong gear."),
 ("barramundi", "الباراموندي", "Barramundi", "Lates calcarifer", ["lure"], ["asia", "aus", "arabian"],
  "classic", ("#6f7b6a", "#eceee8", "#596450"), "none",
  "جسم فضي كبير، ورأس مدبب بظهر مقعر، وعين تلمع حمراء في الضوء.",
  "مصبات الأنهار وأشجار المنغروف والسواحل الموحلة في جنوب آسيا وشمال أستراليا.",
  "أسماك صناعية سابحة وسوفت بيت قرب الجذوع والظل والتيار.",
  "غطاء خياشيمه حاد. وفي أستراليا مواسم مغلقة وحدود حجم، فتحقق من الأنظمة.",
  "A big silver fish with a pointed head, a dipped forehead, and eyes that glow red in light.",
  "Estuaries, mangroves and muddy coasts of South Asia and northern Australia.",
  "Swimming plugs and soft plastics near snags, shade and current.",
  "Sharp gill covers. Australia has closed seasons and size limits, so check the rules."),
 ("mangrovejack", "النهاش المنغروفي", "Mangrove jack", "Lutjanus argentimaculatus", ["lure"], ["redsea", "arabian", "asia", "aus"],
  "classic", ("#a3473a", "#e9cbbf", "#7f362c"), "none",
  "جسم أحمر نحاسي، وأنياب أمامية بارزة.",
  "أشجار المنغروف والجذوع والصخور في المصبات صغيرا، والشعاب العميقة كبيرا.",
  "أسماك صناعية سابحة وسوفت بيت ترمى قرب الجذوع والظل.",
  "يندفع فورا إلى الجذوع بعد الضربة، فاشدد بسرعة. أنيابه حادة.",
  "Coppery-red body and prominent front fangs.",
  "Mangroves, snags and rocks in estuaries when young, deep reefs when large.",
  "Swimming plugs and soft plastics cast near snags and shade.",
  "Dives straight for the snags once hooked, so pull hard at once. Sharp fangs."),
 ("aussalmon", "السلمون الأسترالي", "Australian salmon", "Arripis trutta", ["lure"], ["aus"],
  "torpedo", ("#4d6f63", "#eef1ef", "#3c574d"), "spots",
  "جسم مغزلي فضي، وظهر أخضر مزرق ببقع صغيرة داكنة. ليس من السلمون الحقيقي.",
  "الشواطئ والأمواج والصخور في جنوب أستراليا ونيوزيلندا.",
  "ملعقة معدنية أو سوفت بيت يرمى في الأمواج.",
  "",
  "Silver torpedo body and a blue-green back with small dark spots. Not a true salmon.",
  "Beaches, surf and rocks of southern Australia and New Zealand.",
  "Metal spoons or soft plastics cast into the surf.",
  ""),
 ("snapper", "النهاش الأسترالي (السنابر)", "Australasian snapper", "Chrysophrys auratus", ["lure"], ["aus"],
  "deep", ("#c7655a", "#f2d9d2", "#a8544a"), "bluespots",
  "جسم وردي محمر ببقع زرقاء صغيرة، ويكبر عند الكبار نتوء فوق الرأس.",
  "الشعاب والصخور والقيعان الرملية في جنوب أستراليا ونيوزيلندا.",
  "سوفت بيت أو جك يسحب على القاع، أو طعم طبيعي.",
  "له حدود حجم وعدد في كل ولاية، فتحقق من الأنظمة.",
  "Pinkish-red body with small blue spots; large fish grow a bump on the head.",
  "Reefs, rocks and sandy bottoms of southern Australia and New Zealand.",
  "Soft plastics or jigs worked on the bottom, or natural bait.",
  "Size and bag limits in every state, so check the rules."),
 ("flathead", "سمك الرأس المفلطح", "Dusky flathead", "Platycephalus fuscus", ["lure", "danger"], ["aus"],
  "flathead", ("#7a6b55", "#ece6da", "#5e5242"), "spots",
  "جسم طويل مسطح ورأس عريض مفلطح، ولون رملي مرقط يمتزج بالقاع.",
  "القيعان الرملية والموحلة في المصبات والخلجان شرق أستراليا.",
  "سوفت بيت يقفز على القاع ببطء.",
  "أشواك غطاء خياشيمه وزعنفته الظهرية تسبب جروحا مؤلمة، فأمسكه بحذر.",
  "Long flat body with a broad flattened head, sandy and mottled to match the bottom.",
  "Sandy and muddy bottoms of estuaries and bays in eastern Australia.",
  "Soft plastics hopped slowly along the bottom.",
  "Spines on the gill covers and dorsal fin give painful wounds, so handle with care."),
 ("coraltrout", "سمكة الشعاب المرقطة (ترويت المرجان)", "Coral trout", "Plectropomus leopardus", ["lure"], ["aus", "asia"],
  "classic", ("#c0453a", "#efc9bf", "#9c372e"), "bluespots",
  "جسم أحمر أو بني محمر مغطى ببقع زرقاء صغيرة كثيفة.",
  "الشعاب المرجانية في شمال أستراليا وجنوب شرق آسيا.",
  "سوفت بيت أو جك أو أسماك صناعية تسحب قرب حواف الشعاب.",
  "يندفع إلى الشعاب بعد الضربة. وقد يحمل الكبير منه تسمم السيغواترا في بعض المناطق.",
  "Red or reddish-brown body covered in dense small blue spots.",
  "Coral reefs of northern Australia and Southeast Asia.",
  "Soft plastics, jigs or plugs worked along reef edges.",
  "Runs into the reef when hooked. Large fish can carry ciguatera poisoning in some areas."),
 ("lionfish", "سمكة الأسد", "Lionfish", "Pterois spp.", ["danger"], ["redsea", "arabian", "asia", "aus", "atl_w", "med", "gulf"],
  "lion", ("#9b3b2e", "#f1e3dc", "#c96a52"), "bars",
  "خطوط عمودية حمراء أو بنية وبيضاء، وزعانف طويلة كالريش، وأشواك ظهرية طويلة.",
  "الشعاب والصخور. أصلها البحر الأحمر والمحيطين الهندي والهادئ، وصارت غازية في الكاريبي وشرق المتوسط.",
  "",
  "أشواكها سامة ولسعتها مؤلمة جدا. لا تلمسها، وإن لسعتك فاتبع إسعافات اللسعات أدناه.",
  "Vertical red or brown and white stripes, long feathery fins, and long dorsal spines.",
  "Reefs and rocks. Native to the Red Sea and the Indian and Pacific Oceans, now invasive in the Caribbean and the eastern Mediterranean.",
  "",
  "Venomous spines with a very painful sting. Do not touch it, and if stung follow the first aid below."),
 ("weever", "سمكة العقرب الرملية (الويفر)", "Greater weever", "Trachinus draco", ["danger"], ["med", "atl_e"],
  "classic", ("#a39a7a", "#efebe0", "#2b2b2b"), "stripes",
  "سمكة صغيرة طويلة رملية اللون، وعينان في أعلى الرأس، وزعنفة ظهرية أولى سوداء.",
  "تدفن نفسها في الرمل في المياه الضحلة على شواطئ المتوسط وأوروبا.",
  "",
  "أشواك زعنفتها الظهرية وغطاء خياشيمها سامة. تلسع من يطؤها حافيا، فالبس حذاء ماء على الرمل.",
  "Small long sand-coloured fish with eyes on top of the head and a black first dorsal fin.",
  "Buries itself in sand in shallow water on Mediterranean and European beaches.",
  "",
  "Venomous spines on the dorsal fin and gill cover. It stings bare feet, so wear water shoes on sand."),
 ("scorpionfish", "سمكة العقرب", "Red scorpionfish", "Scorpaena scrofa", ["danger"], ["med", "atl_e"],
  "heavy", ("#b0503c", "#f0d6cc", "#8e3f2f"), "spots",
  "سمكة حمراء مرقطة برأس كبير شوكي وزوائد جلدية، تتخفى بين الصخور.",
  "القيعان الصخرية في المتوسط وشرق الأطلسي.",
  "",
  "أشواكها سامة. أمسكها بكماشة أو منشفة سميكة، وإن لسعتك فاتبع إسعافات اللسعات أدناه.",
  "A red mottled fish with a big spiny head and skin flaps, hiding among rocks.",
  "Rocky bottoms of the Mediterranean and the eastern Atlantic.",
  "",
  "Venomous spines. Handle with pliers or a thick towel, and if stung follow the first aid below."),
 ("puffer", "سمكة الأرنب السامة (البالون)", "Silver-cheeked toadfish", "Lagocephalus sceleratus", ["danger"], ["redsea", "arabian", "med", "asia", "gulf"],
  "puffer", ("#7d8a84", "#f2f2ee", "#5c6863"), "spots",
  "جسم فضي ممتد ببقع داكنة على الظهر، وأسنان قوية كالمنقار، وينتفخ عند الخطر.",
  "البحر الأحمر والمحيطين الهندي والهادئ، وصار غازيا وشائعا في شرق المتوسط.",
  "",
  "لحمه سام قاتل ولا يزول سمه بالطبخ، فلا تأكله أبدا. أسنانه تقطع الخيط والأصابع.",
  "Long silver body with dark spots on the back, strong beak-like teeth, and it puffs up when threatened.",
  "The Red Sea and the Indian and Pacific Oceans, now invasive and common in the eastern Mediterranean.",
  "",
  "Its flesh is deadly poisonous and cooking does not remove the poison, so never eat it. Its teeth cut line and fingers."),
]


def svg(fid, shape, colours, pattern):
    """A simple side-view drawing in the style of the guide's Gulf fish."""
    back, belly, fin = colours
    rnd = random.Random(fid)
    cid = "c" + fid[:5] + str(rnd.randint(100, 999))
    body = {
        "torpedo": "M14,50 C34,30 120,30 168,50 C120,68 34,68 14,50 Z",
        "classic": "M14,50 C32,28 120,30 166,50 C120,70 32,72 14,50 Z",
        "deep": "M18,50 C30,18 118,20 162,50 C118,80 30,82 18,50 Z",
        "deephead": "M16,46 C18,22 110,26 166,50 C120,70 40,74 16,58 Z",
        "heavy": "M12,52 C28,24 124,30 166,52 C124,74 28,80 12,52 Z",
        "billfish": "M28,50 C44,38 128,38 168,50 C128,62 44,62 28,50 Z",
        "flat": "M20,50 C40,22 120,22 160,50 C120,78 40,78 20,50 Z",
        "flathead": "M10,52 C24,42 120,44 168,50 C120,58 24,62 10,52 Z",
        "lion": "M30,50 C44,32 120,34 156,50 C120,66 44,68 30,50 Z",
        "puffer": "M18,50 C30,26 116,28 162,50 C116,72 30,74 18,50 Z",
    }[shape]
    tail = {"billfish": "M164,50 L196,22 L184,50 L196,78 Z", "flat": "M158,50 L190,32 L184,50 L190,68 Z",
            "flathead": "M166,50 L192,36 L186,50 L192,64 Z", "lion": "M154,50 L180,34 L176,50 L180,66 Z",
            "puffer": "M160,50 L186,36 L180,50 L186,64 Z"}.get(shape, "M162,50 L198,24 L186,50 L198,76 Z")
    fins = {
        "billfish": '<path d="M46,40 Q70,4 120,40 Z" fill="{f}"/><path d="M28,50 L0,48 L28,46 Z" fill="{b}"/>',
        "lion": '<path d="M50,36 L56,6 L62,34 L70,4 L76,34 L86,6 L90,36 Z" fill="{f}"/><path d="M60,58 Q40,92 24,86 Q48,70 60,58 Z" fill="{f}"/>',
        "deephead": '<path d="M24,30 Q90,14 160,46 L150,46 Q90,26 30,36 Z" fill="{f}"/>',
        "flathead": '<path d="M60,45 Q80,36 104,44 Z" fill="{f}"/>',
    }.get(shape, '<path d="M60,{t} Q86,{u} 124,{v} Z" fill="{f}"/><path d="M112,{w} Q128,{x} 146,{y} Z" fill="{f}"/>')
    top = {"deep": 24, "heavy": 30, "flat": 26, "classic": 32, "torpedo": 34, "puffer": 30}.get(shape, 34)
    fins = fins.format(f=fin, b=back, t=top + 6, u=top - 14, v=top + 8, w=100 - top - 6, x=100 - top + 14, y=100 - top - 8)
    pat = ""
    if pattern == "stripes":
        pat = "".join(f'<path d="M20,{y} L170,{y}" stroke="{back}" stroke-width="2.2" opacity=".55"/>' for y in (40, 46, 52))
    elif pattern == "bars":
        pat = "".join(f'<rect x="{x}" y="10" width="7" height="80" fill="{fin}" opacity=".5"/>' for x in range(40, 160, 16))
    elif pattern in ("spots", "bluespots"):
        col = "#4aa3df" if pattern == "bluespots" else back
        pat = "".join(f'<circle cx="{rnd.randint(30, 155)}" cy="{rnd.randint(34, 62)}" r="{rnd.choice([1.6, 2, 2.4])}" fill="{col}" opacity=".7"/>' for _ in range(22))
    elif pattern == "wavy":
        pat = "".join(f'<path d="M{x},30 q4,8 0,16 q-4,8 0,16" stroke="#111" stroke-width="1.6" fill="none" opacity=".6"/>' for x in range(40, 150, 10))
    elif pattern == "line":
        pat = f'<path d="M24,48 C70,44 120,46 164,50" stroke="#222" stroke-width="2" fill="none" opacity=".6"/>'
    elif pattern == "band":
        pat = f'<path d="M20,52 C70,48 120,48 166,50" stroke="{fin}" stroke-width="3.5" fill="none" opacity=".8"/><path d="M26,38 L40,56" stroke="#2b2b2b" stroke-width="3" opacity=".5"/>'
    elif pattern == "goldband":
        pat = '<path d="M30,34 Q34,42 30,48" stroke="#e2b93b" stroke-width="3" fill="none"/><circle cx="44" cy="44" r="3" fill="#333" opacity=".6"/>'
    elif pattern == "tailspot":
        pat = '<circle cx="150" cy="47" r="4.5" fill="#111"/>'
    elif pattern == "finlets":
        pat = "".join(f'<path d="M{x},{y} l4,-5 l2,5 Z" fill="{fin}"/>' for x in (128, 136, 144, 152) for y in (37,)) + \
              "".join(f'<path d="M{x},{y} l4,5 l2,-5 Z" fill="{fin}"/>' for x in (128, 136, 144, 152) for y in (63,))
    elif pattern == "scales":
        pat = "".join(f'<path d="M{x},{y} q5,-5 10,0" stroke="#9aa6af" stroke-width="1.2" fill="none"/>' for x in range(36, 150, 12) for y in (40, 48, 56))
    eye_x = {"billfish": 40, "flathead": 22, "deephead": 26, "lion": 40}.get(shape, 30)
    eye_y = {"flathead": 48, "deephead": 40}.get(shape, 46)
    return (f'<svg viewBox="0 0 200 100"><defs><clipPath id="{cid}"><path d="{body}"/></clipPath>'
            f'<linearGradient id="g{cid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{back}"/><stop offset="1" stop-color="{belly}"/></linearGradient></defs>'
            f'<path d="{tail}" fill="{fin}"/>{fins}<path d="{body}" fill="url(#g{cid})"/>'
            f'<g clip-path="url(#{cid})">{pat}</g>'
            f'<circle cx="{eye_x}" cy="{eye_y}" r="4" fill="#fff"/><circle cx="{eye_x}" cy="{eye_y}" r="2.2" fill="#111"/></svg>')


def main():
    g = json.load(open(GUIDE))
    en = json.load(open(EN))
    have = {f["id"] for f in g["fish"]}
    for f in g["fish"]:
        if f["id"] in OLD:
            f["seas"] = OLD[f["id"]]
    for row in NEW:
        (fid, ar, name_en, sci, tags, seas, shape, colours, pattern, look, where, lure, warn, look_en, where_en, lure_en, warn_en) = row
        f = {"id": fid, "ar": ar, "en": name_en, "sci": sci, "tags": tags, "seas": seas, "look": look, "where": where, "lure": lure,
             "warn": warn, "svg": svg(fid, shape, colours, pattern), "photo": None}
        if fid in have:
            g["fish"] = [f if x["id"] == fid else x for x in g["fish"]]
        else:
            g["fish"].append(f)
        for a, e in ((ar, name_en), (look, look_en), (where, where_en), (lure, lure_en), (warn, warn_en)):
            if a:
                en[a] = e
    assert all(set(f.get("seas", [])) <= set(SEAS) for f in g["fish"])
    assert all(f.get("seas") for f in g["fish"]), [f["id"] for f in g["fish"] if not f.get("seas")]
    json.dump(g, open(GUIDE, "w"), ensure_ascii=False, separators=(",", ":"))
    json.dump(en, open(EN, "w"), ensure_ascii=False, indent=0)
    print(len(g["fish"]), "fish;", {s: sum(s in f["seas"] for f in g["fish"]) for s in SEAS})


if __name__ == "__main__":
    main()
