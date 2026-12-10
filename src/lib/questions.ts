// Question bank. Every built-in question is bilingual (English + Arabic).

export type Lang = "en" | "ar";
export type Text = Record<Lang, string>;

export type CategoryId =
  | "science"
  | "history"
  | "geography"
  | "film"
  | "sport"
  | "music"
  | "literature"
  | "technology";
export type Difficulty = "easy" | "medium" | "hard";
export type QuestionType = "multiple" | "truefalse";

export type Question = {
  id: string;
  category: CategoryId;
  difficulty: Difficulty;
  type: QuestionType;
  question: Text;
  options: Text[];
  answer: number; // index into options
  explanation?: Text;
  /** opentdb: downloaded from Open Trivia DB (English only); ai: written by AI for one quiz. */
  source?: "opentdb" | "ai";
};

export const categories: { id: CategoryId; name: Text; blurb: Text }[] = [
  {
    id: "science",
    name: { en: "Science", ar: "العلوم" },
    blurb: { en: "Planets, elements and the human body.", ar: "الكواكب والعناصر وجسم الإنسان." },
  },
  {
    id: "history",
    name: { en: "History", ar: "التاريخ" },
    blurb: { en: "Empires, wonders and turning points.", ar: "الإمبراطوريات والعجائب والأحداث الفاصلة." },
  },
  {
    id: "geography",
    name: { en: "Geography", ar: "الجغرافيا" },
    blurb: { en: "Capitals, rivers, mountains and maps.", ar: "العواصم والأنهار والجبال والخرائط." },
  },
  {
    id: "film",
    name: { en: "Film", ar: "السينما" },
    blurb: { en: "Directors, classics and Oscar history.", ar: "المخرجون والكلاسيكيات وتاريخ الأوسكار." },
  },
  {
    id: "sport",
    name: { en: "Sport", ar: "الرياضة" },
    blurb: { en: "Football, tennis and the Olympics.", ar: "كرة القدم والتنس والألعاب الأولمبية." },
  },
  {
    id: "music",
    name: { en: "Music", ar: "الموسيقى" },
    blurb: { en: "Composers, bands and instruments.", ar: "الملحنون والفرق والآلات الموسيقية." },
  },
  {
    id: "literature",
    name: { en: "Literature", ar: "الأدب" },
    blurb: { en: "Great novels and their authors.", ar: "روايات عظيمة ومؤلفوها." },
  },
  {
    id: "technology",
    name: { en: "Technology", ar: "التكنولوجيا" },
    blurb: { en: "The web, computers and code.", ar: "الإنترنت والحواسيب والبرمجة." },
  },
];

const TF: Text[] = [
  { en: "True", ar: "صح" },
  { en: "False", ar: "خطأ" },
];

type Pair = [en: string, ar: string];
const text = ([en, ar]: Pair): Text => ({ en, ar });

/** Multiple choice; the first option is the correct one (shuffled when shown). */
function mc(
  id: string,
  category: CategoryId,
  difficulty: Difficulty,
  question: Pair,
  options: Pair[],
  explanation?: Pair,
): Question {
  return {
    id,
    category,
    difficulty,
    type: "multiple",
    question: text(question),
    options: options.map(text),
    answer: 0,
    ...(explanation ? { explanation: text(explanation) } : {}),
  };
}

function tf(
  id: string,
  category: CategoryId,
  difficulty: Difficulty,
  statement: Pair,
  isTrue: boolean,
  explanation?: Pair,
): Question {
  return {
    id,
    category,
    difficulty,
    type: "truefalse",
    question: text(statement),
    options: TF,
    answer: isTrue ? 0 : 1,
    ...(explanation ? { explanation: text(explanation) } : {}),
  };
}

export const questions: Question[] = [
  // ---------------- Science ----------------
  mc(
    "most-moons",
    "science",
    "medium",
    ["Which planet has the most known moons?", "أي كوكب لديه أكبر عدد من الأقمار المعروفة؟"],
    [
      ["Saturn", "زحل"],
      ["Jupiter", "المشتري"],
      ["Neptune", "نبتون"],
      ["Uranus", "أورانوس"],
    ],
    [
      "Saturn has well over 200 confirmed moons, far ahead of Jupiter. Many are small, irregular bodies found in recent telescope surveys.",
      "لدى زحل أكثر من 200 قمر مؤكد، متقدماً بفارق كبير على المشتري. كثير منها أجسام صغيرة غير منتظمة اكتُشفت في مسوحات تلسكوبية حديثة.",
    ],
  ),
  mc(
    "gold-symbol",
    "science",
    "easy",
    ["What is the chemical symbol for gold?", "ما الرمز الكيميائي للذهب؟"],
    [
      ["Au", "Au"],
      ["Ag", "Ag"],
      ["Gd", "Gd"],
      ["Go", "Go"],
    ],
    [
      "Au comes from aurum, the Latin word for gold. Ag (argentum) is silver.",
      "الرمز Au مأخوذ من كلمة aurum اللاتينية وتعني الذهب. أما Ag (argentum) فهو الفضة.",
    ],
  ),
  tf(
    "sound-water",
    "science",
    "medium",
    ["Sound travels faster through water than through air.", "ينتقل الصوت في الماء أسرع من انتقاله في الهواء."],
    true,
    [
      "Sound moves at about 1,480 m/s in water versus about 343 m/s in air, roughly four times faster, because water is much less compressible.",
      "تبلغ سرعة الصوت في الماء نحو 1480 م/ث مقابل نحو 343 م/ث في الهواء، أي أسرع بأربع مرات تقريباً، لأن الماء أقل قابلية للانضغاط بكثير.",
    ],
  ),
  mc(
    "hardest-substance",
    "science",
    "easy",
    ["What is the hardest naturally occurring substance?", "ما أصلب مادة موجودة في الطبيعة؟"],
    [
      ["Diamond", "الألماس"],
      ["Quartz", "الكوارتز"],
      ["Titanium", "التيتانيوم"],
      ["Granite", "الغرانيت"],
    ],
    [
      "Diamond tops the Mohs hardness scale at 10, thanks to its tightly bonded carbon lattice.",
      "يتصدر الألماس مقياس موس للصلابة بدرجة 10 بفضل شبكة ذرات الكربون المترابطة بإحكام.",
    ],
  ),
  mc(
    "adult-bones",
    "science",
    "medium",
    ["How many bones are in the typical adult human body?", "كم عدد العظام في جسم الإنسان البالغ عادةً؟"],
    [
      ["206", "206"],
      ["186", "186"],
      ["226", "226"],
      ["256", "256"],
    ],
    [
      "Babies are born with around 270 bones; many fuse together during growth, leaving 206 in adults.",
      "يولد الأطفال بنحو 270 عظمة، يلتحم كثير منها أثناء النمو فيتبقى 206 عظام لدى البالغين.",
    ],
  ),
  tf(
    "lightning-twice",
    "science",
    "easy",
    ["Lightning never strikes the same place twice.", "البرق لا يضرب المكان نفسه مرتين أبداً."],
    false,
    [
      "Tall structures are hit again and again. The Empire State Building is struck around 20 times a year.",
      "المباني الشاهقة تُضرب مراراً، فمبنى إمباير ستيت يضربه البرق نحو 20 مرة في السنة.",
    ],
  ),

  // ---------------- History ----------------
  mc(
    "berlin-wall",
    "history",
    "easy",
    ["In which year did the Berlin Wall fall?", "في أي عام سقط جدار برلين؟"],
    [
      ["1989", "1989"],
      ["1985", "1985"],
      ["1991", "1991"],
      ["1993", "1993"],
    ],
    [
      "The border opened on 9 November 1989; Germany was formally reunified on 3 October 1990.",
      "فُتحت الحدود في 9 نوفمبر 1989، وتوحدت ألمانيا رسمياً في 3 أكتوبر 1990.",
    ],
  ),
  mc(
    "first-woman-nobel",
    "history",
    "easy",
    ["Who was the first woman to win a Nobel Prize?", "من أول امرأة فازت بجائزة نوبل؟"],
    [
      ["Marie Curie", "ماري كوري"],
      ["Rosalind Franklin", "روزاليند فرانكلين"],
      ["Ada Lovelace", "آدا لوفلايس"],
      ["Florence Nightingale", "فلورنس نايتنغيل"],
    ],
    [
      "Marie Curie shared the 1903 Nobel Prize in Physics and won a second, in Chemistry, in 1911.",
      "تقاسمت ماري كوري جائزة نوبل في الفيزياء عام 1903، ثم فازت بجائزة ثانية في الكيمياء عام 1911.",
    ],
  ),
  mc(
    "alexandria-wonder",
    "history",
    "medium",
    [
      "Which of the Seven Wonders of the Ancient World stood in Alexandria, Egypt?",
      "أي من عجائب الدنيا السبع القديمة كانت في الإسكندرية بمصر؟",
    ],
    [
      ["The Lighthouse", "المنارة"],
      ["The Hanging Gardens", "الحدائق المعلقة"],
      ["The Colossus", "التمثال العملاق"],
      ["The Temple of Artemis", "معبد أرتميس"],
    ],
    [
      "The Lighthouse (Pharos) of Alexandria guided ships into the harbour for centuries before earthquakes destroyed it.",
      "أرشدت منارة الإسكندرية (فاروس) السفن إلى الميناء قروناً قبل أن تدمرها الزلازل.",
    ],
  ),
  tf(
    "cleopatra-moon",
    "history",
    "hard",
    [
      "Cleopatra lived closer in time to the Moon landing than to the building of the Great Pyramid of Giza.",
      "عاشت كليوباترا في زمن أقرب إلى الهبوط على القمر منه إلى بناء الهرم الأكبر في الجيزة.",
    ],
    true,
    [
      "The Great Pyramid was built around 2560 BC, about 2,500 years before Cleopatra (died 30 BC). The Moon landing came about 2,000 years after her.",
      "بُني الهرم الأكبر نحو عام 2560 ق.م، أي قبل كليوباترا (توفيت عام 30 ق.م) بنحو 2500 عام، بينما جاء الهبوط على القمر بعدها بنحو 2000 عام.",
    ],
  ),
  mc(
    "mansa-musa",
    "history",
    "hard",
    [
      "Mansa Musa, often called one of the richest people in history, ruled which empire?",
      "مانسا موسى، الذي يوصف بأنه من أغنى الناس في التاريخ، حكم أي إمبراطورية؟",
    ],
    [
      ["Mali Empire", "إمبراطورية مالي"],
      ["Songhai Empire", "إمبراطورية سونغاي"],
      ["Ghana Empire", "إمبراطورية غانا"],
      ["Ottoman Empire", "الدولة العثمانية"],
    ],
    [
      "Mansa Musa ruled the Mali Empire in the 14th century; his lavish pilgrimage to Mecca became legendary.",
      "حكم مانسا موسى إمبراطورية مالي في القرن الرابع عشر، وأصبحت رحلة حجه الباذخة إلى مكة أسطورية.",
    ],
  ),

  // ---------------- Geography ----------------
  mc(
    "australia-capital",
    "geography",
    "easy",
    ["What is the capital of Australia?", "ما عاصمة أستراليا؟"],
    [
      ["Canberra", "كانبرا"],
      ["Sydney", "سيدني"],
      ["Melbourne", "ملبورن"],
      ["Perth", "بيرث"],
    ],
    [
      "Canberra was purpose-built as a compromise between rivals Sydney and Melbourne.",
      "بُنيت كانبرا خصيصاً لتكون حلاً وسطاً بين المدينتين المتنافستين سيدني وملبورن.",
    ],
  ),
  mc(
    "africa-river",
    "geography",
    "easy",
    ["What is the longest river in Africa?", "ما أطول نهر في أفريقيا؟"],
    [
      ["Nile", "النيل"],
      ["Congo", "الكونغو"],
      ["Niger", "النيجر"],
      ["Zambezi", "الزامبيزي"],
    ],
    ["The Nile flows about 6,650 km north to the Mediterranean.", "يجري النيل نحو 6650 كم شمالاً حتى البحر المتوسط."],
  ),
  mc(
    "most-time-zones",
    "geography",
    "hard",
    [
      "Counting overseas territories, which country spans the most time zones?",
      "مع احتساب الأقاليم ما وراء البحار، أي دولة تمتد على أكبر عدد من المناطق الزمنية؟",
    ],
    [
      ["France", "فرنسا"],
      ["Russia", "روسيا"],
      ["United States", "الولايات المتحدة"],
      ["China", "الصين"],
    ],
    [
      "Territories from French Polynesia to Réunion give France 12 time zones, more than Russia's 11.",
      "تمنح الأقاليم الممتدة من بولينيزيا الفرنسية إلى ريونيون فرنسا 12 منطقة زمنية، أكثر من روسيا (11).",
    ],
  ),
  tf(
    "everest-base",
    "geography",
    "medium",
    [
      "Mount Everest is the tallest mountain on Earth when measured from base to peak.",
      "جبل إيفرست هو أعلى جبل على الأرض عند قياسه من قاعدته إلى قمته.",
    ],
    false,
    [
      "Everest has the highest summit above sea level, but Mauna Kea in Hawaii is taller from its base on the ocean floor (over 10,000 m).",
      "لإيفرست أعلى قمة فوق مستوى سطح البحر، لكن ماونا كيا في هاواي أطول منه إذا قيس من قاعدته في قاع المحيط (أكثر من 10000 م).",
    ],
  ),
  mc(
    "smallest-country",
    "geography",
    "easy",
    ["What is the smallest country in the world by area?", "ما أصغر دولة في العالم من حيث المساحة؟"],
    [
      ["Vatican City", "الفاتيكان"],
      ["Monaco", "موناكو"],
      ["San Marino", "سان مارينو"],
      ["Liechtenstein", "ليختنشتاين"],
    ],
    [
      "Vatican City covers about 0.44 km², entirely surrounded by Rome.",
      "تبلغ مساحة الفاتيكان نحو 0.44 كم²، وتحيط بها روما من كل جانب.",
    ],
  ),

  // ---------------- Film ----------------
  mc(
    "first-best-picture",
    "film",
    "hard",
    ["Which film won the very first Academy Award for Best Picture?", "أي فيلم فاز بأول جائزة أوسكار لأفضل فيلم؟"],
    [
      ["Wings", "Wings (أجنحة)"],
      ["Sunrise", "Sunrise (شروق)"],
      ["The Jazz Singer", "The Jazz Singer (مغني الجاز)"],
      ["Metropolis", "Metropolis (متروبوليس)"],
    ],
    [
      "Wings, a 1927 silent film about First World War pilots, won at the first ceremony in 1929.",
      "فاز فيلم Wings، وهو فيلم صامت من عام 1927 عن طياري الحرب العالمية الأولى، في الحفل الأول عام 1929.",
    ],
  ),
  mc(
    "jurassic-park",
    "film",
    "easy",
    ["Who directed the 1993 film Jurassic Park?", "من أخرج فيلم جوراسيك بارك عام 1993؟"],
    [
      ["Steven Spielberg", "ستيفن سبيلبرغ"],
      ["James Cameron", "جيمس كاميرون"],
      ["George Lucas", "جورج لوكاس"],
      ["Ridley Scott", "ريدلي سكوت"],
    ],
  ),
  tf(
    "psycho-toilet",
    "film",
    "medium",
    [
      "Psycho (1960) is often cited as the first American film to show a toilet flushing on screen.",
      "يُذكر فيلم Psycho (سايكو، 1960) كثيراً على أنه أول فيلم أمريكي يُظهر سحب ماء المرحاض على الشاشة.",
    ],
    true,
    [
      "Hitchcock's Psycho pushed against the strict Production Code of the time, including this then-taboo shot.",
      "تحدّى فيلم هيتشكوك قواعد الرقابة الصارمة في ذلك الوقت، ومنها هذه اللقطة التي كانت محظورة آنذاك.",
    ],
  ),

  // ---------------- Sport ----------------
  mc(
    "soccer-players",
    "sport",
    "easy",
    [
      "How many players does each team have on the field in a soccer match?",
      "كم عدد لاعبي كل فريق في الملعب خلال مباراة كرة القدم؟",
    ],
    [
      ["11", "11"],
      ["9", "9"],
      ["10", "10"],
      ["12", "12"],
    ],
  ),
  mc(
    "most-world-cups",
    "sport",
    "easy",
    ["Which country has won the most FIFA men's World Cups?", "أي دولة فازت بأكبر عدد من بطولات كأس العالم للرجال؟"],
    [
      ["Brazil", "البرازيل"],
      ["Germany", "ألمانيا"],
      ["Italy", "إيطاليا"],
      ["Argentina", "الأرجنتين"],
    ],
    [
      "Brazil has won five titles: 1958, 1962, 1970, 1994 and 2002.",
      "فازت البرازيل بخمسة ألقاب: 1958 و1962 و1970 و1994 و2002.",
    ],
  ),
  mc(
    "tennis-zero",
    "sport",
    "easy",
    ["In tennis, what is a score of zero called?", "في التنس، ماذا تُسمى النتيجة صفر؟"],
    [
      ["Love", "Love (لَف)"],
      ["Nil", "Nil (نِل)"],
      ["Duck", "Duck (دَك)"],
      ["Blank", "Blank (بلانك)"],
    ],
  ),
  tf(
    "olympic-gold",
    "sport",
    "medium",
    ["Olympic gold medals are made mostly of gold.", "الميداليات الذهبية الأولمبية مصنوعة في معظمها من الذهب."],
    false,
    [
      "They are mostly silver, plated with at least 6 grams of gold. The last solid gold medals were awarded in 1912.",
      "معظمها من الفضة ومطلية بستة غرامات من الذهب على الأقل. وآخر ميداليات من الذهب الخالص مُنحت عام 1912.",
    ],
  ),

  // ---------------- Music ----------------
  mc(
    "piano-keys",
    "music",
    "easy",
    ["How many keys does a standard modern piano have?", "كم عدد مفاتيح البيانو الحديث القياسي؟"],
    [
      ["88", "88"],
      ["76", "76"],
      ["85", "85"],
      ["92", "92"],
    ],
  ),
  mc(
    "four-seasons",
    "music",
    "easy",
    ["Which composer wrote The Four Seasons?", "أي ملحن ألّف «الفصول الأربعة»؟"],
    [
      ["Vivaldi", "فيفالدي"],
      ["Bach", "باخ"],
      ["Mozart", "موتسارت"],
      ["Handel", "هاندل"],
    ],
    [
      "Antonio Vivaldi published the four violin concertos in 1725.",
      "نشر أنطونيو فيفالدي كونشرتوهات الكمان الأربعة عام 1725.",
    ],
  ),
  mc(
    "abbey-road",
    "music",
    "easy",
    ["Which band released the album Abbey Road?", "أي فرقة أصدرت ألبوم Abbey Road (آبي رود)؟"],
    [
      ["The Beatles", "البيتلز"],
      ["The Rolling Stones", "رولينغ ستونز"],
      ["Pink Floyd", "بينك فلويد"],
      ["The Who", "ذا هو"],
    ],
    [
      "Released in 1969, it was named after the London street where EMI's studio stood.",
      "صدر عام 1969، وسُمّي على اسم الشارع اللندني الذي يقع فيه استوديو EMI.",
    ],
  ),

  // ---------------- Literature ----------------
  mc(
    "solitude-author",
    "literature",
    "medium",
    ["Who wrote One Hundred Years of Solitude?", "من كتب رواية «مئة عام من العزلة»؟"],
    [
      ["Gabriel García Márquez", "غابرييل غارسيا ماركيز"],
      ["Isabel Allende", "إيزابيل الليندي"],
      ["Jorge Luis Borges", "خورخي لويس بورخيس"],
      ["Pablo Neruda", "بابلو نيرودا"],
    ],
    [
      "The 1967 novel is a landmark of magical realism; García Márquez won the Nobel Prize in Literature in 1982.",
      "تُعد رواية 1967 علامة بارزة في الواقعية السحرية، وفاز ماركيز بجائزة نوبل للآداب عام 1982.",
    ],
  ),
  mc(
    "moby-dick-ship",
    "literature",
    "medium",
    ["In Moby-Dick, what is the name of Captain Ahab's ship?", "في رواية «موبي ديك»، ما اسم سفينة القبطان آهاب؟"],
    [
      ["The Pequod", "بيكود"],
      ["The Nautilus", "نوتيلوس"],
      ["The Hispaniola", "هيسبانيولا"],
      ["The Bounty", "باونتي"],
    ],
  ),
  tf(
    "frankenstein-name",
    "literature",
    "easy",
    [
      "In Mary Shelley's novel, Frankenstein is the name of the monster.",
      "في رواية ماري شيلي، فرانكنشتاين هو اسم الوحش.",
    ],
    false,
    [
      "Victor Frankenstein is the scientist. His creation is never given a name.",
      "فيكتور فرانكنشتاين هو العالِم، أما المخلوق الذي صنعه فلم يُعطَ اسماً قط.",
    ],
  ),

  // ---------------- Technology ----------------
  mc(
    "http",
    "technology",
    "easy",
    ["What does HTTP stand for?", "ما معنى اختصار HTTP؟"],
    [
      ["HyperText Transfer Protocol", "بروتوكول نقل النص التشعبي"],
      ["High Transfer Text Process", "عملية نقل النص العالي"],
      ["Hyperlink Text Transport Program", "برنامج نقل نص الروابط"],
      ["Host Transfer Type Protocol", "بروتوكول نوع نقل المضيف"],
    ],
  ),
  mc(
    "www-inventor",
    "technology",
    "easy",
    ["Who is credited with inventing the World Wide Web?", "من يُنسب إليه اختراع الشبكة العنكبوتية العالمية؟"],
    [
      ["Tim Berners-Lee", "تيم بيرنرز لي"],
      ["Bill Gates", "بيل غيتس"],
      ["Vint Cerf", "فينت سيرف"],
      ["Steve Jobs", "ستيف جوبز"],
    ],
    [
      "He proposed it at CERN in 1989 and built the first web server and browser in 1990.",
      "اقترحها في مختبر سيرن عام 1989، وبنى أول خادم ومتصفح للويب عام 1990.",
    ],
  ),
  tf(
    "first-bug",
    "technology",
    "medium",
    [
      'A famous early computer "bug" was an actual moth found inside a computer.',
      "كان أحد أشهر «أعطال» الحاسوب الأولى فراشة حقيقية عُثر عليها داخل الحاسوب.",
    ],
    true,
    [
      'In 1947 operators of the Harvard Mark II taped a moth into their logbook as the "first actual case of bug being found". The word bug was already engineering slang.',
      "في عام 1947 ألصق مشغلو حاسوب هارفارد مارك 2 فراشة في سجلهم بوصفها «أول حالة فعلية للعثور على حشرة». وكانت كلمة bug مستخدمة أصلاً بين المهندسين.",
    ],
  ),
  mc(
    "binary-ten",
    "technology",
    "medium",
    ["What is the decimal number 10 written in binary?", "كيف يُكتب العدد العشري 10 بالنظام الثنائي؟"],
    [
      ["1010", "1010"],
      ["1000", "1000"],
      ["1100", "1100"],
      ["0110", "0110"],
    ],
    ["1010 = 8 + 0 + 2 + 0 = 10.", "1010 = 8 + 0 + 2 + 0 = 10."],
  ),
];

export const getQuestion = (id: string) => questions.find((q) => q.id === id);
export const getCategory = (id: CategoryId) => categories.find((c) => c.id === id)!;
