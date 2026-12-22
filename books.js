/*
  راهنمای سریع اضافه کردن منبع جدید زیر هر کتاب:
  فقط یک خط شبیه زیر داخل آرایه resources اضافه کن:
  { title: "عنوان فارسی", type: "notes", path: "tomes/folder/file.html" }

  انواع type مجاز:
  "notes"   -> جزوه
  "quiz"    -> آزمون / کوییز
  "summary" -> خلاصه و نکات طلایی
  "pdf"     -> فایل PDF
*/

const grimoires = [
  {
    id: "neuro",
    titleEn: "Neurology",
    titleFa: "بیماری‌های اعصاب",
    category: "medical",
    cover: "assets/neuro.jpg",
    desc: "Clinical neurology, central and peripheral nervous system disorders, and diagnostic localization.",
    resources: [
      // { title: "جزوه جلسه اول اعصاب", type: "notes", path: "tomes/neuro/notes.html" }
    ]
  },
  {
    id: "neuro-path",
    titleEn: "Neuropathology",
    titleFa: "پاتولوژی اعصاب",
    category: "medical",
    cover: "assets/neuro_path.jpg",
    desc: "Cellular mechanisms, vascular lesions, neurodegenerative changes, and CNS neoplasms.",
    resources: []
  },
  {
    id: "neuro-pharma",
    titleEn: "Neuropharmacology",
    titleFa: "فارماکولوژی اعصاب",
    category: "medical",
    cover: "assets/neuro_pharma.jpg",
    desc: "CNS therapeutics, anticonvulsants, anesthetics, and neurotransmitter modulation.",
    resources: []
  },
  {
    id: "psych",
    titleEn: "Intro to Psychiatry",
    titleFa: "مقدمات روانشناسی و روانپزشکی",
    category: "medical",
    cover: "assets/psych.jpg",
    desc: "Foundations of human behavior, psychopathology, mental status examination, and mood disorders.",
    resources: [
      {
        title: "جزوه کامل مقدمات روانشناسی",
        type: "notes",
        path: "tomes/psych/notes.html"
      }
    ]
  }
];