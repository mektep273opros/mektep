/**
 * ҰСТАЗДАР, САНАТТАР ЖӘНЕ НОМИНАЦИЯЛАР ТІЗІМІ
 * ---------------------------------------------
 * Ұстаздар тізімін ауыстыру тәртібі:
 * 1. Төмендегі `TEACHERS` массивін өңдеңіз.
 * 2. Әр ұстаздың бірегей `id` мәні болуы тиіс (мысалы: 't01', 't02', ...).
 * 3. `category` мәні `CATEGORIES` ішіндегі кілттердің бірі болуы керек:
 *    - 'exact'       — Нақты ғылымдар (көкшіл-көк)
 *    - 'natural'     — Жаратылыстану (қою жасыл-малахит)
 *    - 'humanities'  — Гуманитарлық пәндер (қою шие-қызыл)
 *    - 'languages'   — Тілдер (қою өрік-күлгін)
 *    - 'creative'    — Спорт және өнер (жылы охра-алтын)
 */

export const CATEGORIES = {
  exact: {
    id: 'exact',
    label: 'Нақты ғылымдар',
    shortLabel: 'Нақты',
    icon: 'I',
    colorMain: '#2d5a87',
    colorDark: '#132a42',
    colorLight: '#a9c8e6',
    glow: 'rgba(110, 162, 214, 0.35)',
    badgeBg: 'rgba(45, 90, 135, 0.22)',
    badgeBorder: 'rgba(169, 200, 230, 0.38)',
  },
  natural: {
    id: 'natural',
    label: 'Жаратылыстану',
    shortLabel: 'Жаратылыс',
    icon: 'II',
    colorMain: '#246b53',
    colorDark: '#0e3427',
    colorLight: '#9ed6bf',
    glow: 'rgba(72, 168, 132, 0.34)',
    badgeBg: 'rgba(36, 107, 83, 0.22)',
    badgeBorder: 'rgba(158, 214, 191, 0.38)',
  },
  humanities: {
    id: 'humanities',
    label: 'Гуманитарлық пәндер',
    shortLabel: 'Гуманитарлық',
    icon: 'III',
    colorMain: '#99313d',
    colorDark: '#4e131b',
    colorLight: '#e8adb3',
    glow: 'rgba(196, 86, 98, 0.34)',
    badgeBg: 'rgba(153, 49, 61, 0.22)',
    badgeBorder: 'rgba(232, 173, 179, 0.38)',
  },
  languages: {
    id: 'languages',
    label: 'Тілдер',
    shortLabel: 'Тілдер',
    icon: 'IV',
    colorMain: '#6a427a',
    colorDark: '#331c3d',
    colorLight: '#d5bae0',
    glow: 'rgba(156, 114, 176, 0.34)',
    badgeBg: 'rgba(106, 66, 122, 0.22)',
    badgeBorder: 'rgba(213, 186, 224, 0.38)',
  },
  creative: {
    id: 'creative',
    label: 'Спорт және өнер',
    shortLabel: 'Спорт / Өнер',
    icon: 'V',
    colorMain: '#b07028',
    colorDark: '#5c370c',
    colorLight: '#edd2a1',
    glow: 'rgba(214, 158, 82, 0.34)',
    badgeBg: 'rgba(176, 112, 40, 0.22)',
    badgeBorder: 'rgba(237, 210, 161, 0.38)',
  },
};

export const NOMINATIONS = [
  { id: 'explains', label: 'Түсіндіруі 10/10', short: 'Түсіндіруі 10/10' },
  { id: 'humor', label: 'Ең үздік әзіл-оспақ', short: 'Ең үздік әзіл-оспақ' },
  { id: 'kind', label: 'Ең мейірімді ұстаз', short: 'Ең мейірімді ұстаз' },
  { id: 'fair', label: 'Талапшыл, бірақ әділ', short: 'Талапшыл, бірақ әділ' },
  { id: 'inspires', label: 'Шабыт сыйлайды', short: 'Шабыт сыйлайды' },
];

export const TEACHERS = [
  {
    id: 't01',
    name: 'Жайылканова Жулдызай',
    shortName: 'Жайылканова Ж.',
    subject: 'Алгебра және геометрия',
    category: 'exact',
  },
  {
    id: 't02',
    name: 'Абдибаева Сара',
    shortName: 'Абдибаева С.',
    subject: 'Химия',
    category: 'natural',
  },
  {
    id: 't03',
    name: 'Рысбаева Сырга',
    shortName: 'Рысбаева С.',
    subject: 'Биология',
    category: 'natural',
  },
  {
    id: 't04',
    name: 'Нурбаева Алия',
    shortName: 'Нурбаева А.',
    subject: 'Қазақ тілі',
    category: 'languages',
  },
  {
    id: 't05',
    name: 'Рзағазиева Райхан',
    shortName: 'Рзағазиева Р.',
    subject: 'Қазақстан тарихы',
    category: 'humanities',
  },
  {
    id: 't06',
    name: 'Нұрниязова Гулшахрам',
    shortName: 'Нұрниязова Г.',
    subject: 'Ағылшын тілі',
    category: 'languages',
  },
  {
    id: 't07',
    name: 'Бакиева Зинеш',
    shortName: 'Бакиева З.',
    subject: 'Орыс тілі',
    category: 'languages',
  },
  {
    id: 't08',
    name: 'Емешова Айманай',
    shortName: 'Емешова А.',
    subject: 'География',
    category: 'natural',
  },
  {
    id: 't09',
    name: 'Жандосов Адилбек',
    shortName: 'Жандосов А.',
    subject: 'Физика',
    category: 'exact',
  },
  {
    id: 't10',
    name: 'Ұлықова Зарина',
    shortName: 'Ұлықова З.',
    subject: 'Қазақ әдебиеті',
    category: 'languages',
  },
  {
    id: 't11',
    name: 'Жумашова Женискуль',
    shortName: 'Жумашова Ж.',
    subject: 'Дүниежүзі тарихы',
    category: 'humanities',
  },
  {
    id: 't12',
    name: 'Есиркеева Жанагуль',
    shortName: 'Есиркеева Ж.',
    subject: 'Информатика',
    category: 'exact',
  },
  {
    id: 't13',
    name: 'Наурзбаева Светлана',
    shortName: 'Наурзбаева С.',
    subject: 'Құқық негіздері',
    category: 'humanities',
  },
  {
    id: 't14',
    name: 'Сарбалов Бағдат',
    shortName: 'Сарбалов Б.',
    subject: 'Дене шынықтыру',
    category: 'creative',
  },
  {
    id: 't15',
    name: 'Оңдалы Мархабат',
    shortName: 'Оңдалы М.',
    subject: 'АӘД',
    category: 'creative',
  },
  {
    id: 't16',
    name: 'Наурызалиева Дамегуль',
    shortName: 'Наурызалиева Д.',
    subject: 'Ағылшын тілі',
    category: 'languages',
  },
  {
    id: 't17',
    name: 'Хамитов Нурбол',
    shortName: 'Хамитов Н.',
    subject: 'Математика',
    category: 'exact',
  },
  {
    id: 't18',
    name: 'Алимбетова Гульмира',
    shortName: 'Алимбетова Г.',
    subject: 'Орыс тілі',
    category: 'languages',
  },
  {
    id: 't19',
    name: 'Исаханова Кульжанат',
    shortName: 'Исаханова К.',
    subject: 'География',
    category: 'natural',
  },
  {
    id: 't20',
    name: 'Жамалатова Гульзада',
    shortName: 'Жамалатова Г.',
    subject: 'Қазақ тілі мен әдебиеті',
    category: 'languages',
  },
  {
    id: 't21',
    name: 'Тогызбаева Айдана',
    shortName: 'Тогызбаева А.',
    subject: 'Ағылшын тілі',
    category: 'languages',
  },
  {
    id: 't22',
    name: 'Мамытова Гульбану',
    shortName: 'Мамытова Г.',
    subject: 'Биология',
    category: 'natural',
  },
  {
    id: 't23',
    name: 'Тулеуов Абай',
    shortName: 'Тулеуов А.',
    subject: 'Дене шынықтыру',
    category: 'creative',
  },
  {
    id: 't24',
    name: 'Жолдасбаев Руслан',
    shortName: 'Жолдасбаев Р.',
    subject: 'Дене шынықтыру',
    category: 'creative',
  },
  {
    id: 't25',
    name: 'Махамбетиаров Кенжебек',
    shortName: 'Махамбетиаров К.',
    subject: 'Дене шынықтыру',
    category: 'creative',
  },
  {
    id: 't26',
    name: 'Уржанбеков Нуржан',
    shortName: 'Уржанбеков Н.',
    subject: 'Дене шынықтыру',
    category: 'creative',
  },
  {
    id: 't27',
    name: 'Абдусахин Канат',
    shortName: 'Абдусахин К.',
    subject: 'Дене шынықтыру',
    category: 'creative',
  },
  {
    id: 't28',
    name: 'Мухамбетжанұлы Бауыржан',
    shortName: 'Мухамбетжанұлы Б.',
    subject: 'Дене шынықтыру',
    category: 'creative',
  },
  {
    id: 't29',
    name: 'Баймаханова Маргарита',
    shortName: 'Баймаханова М.',
    subject: 'Дене шынықтыру',
    category: 'creative',
  },
  {
    id: 't30',
    name: 'Махамбетиярова Жанна',
    shortName: 'Махамбетиярова Ж.',
    subject: 'Алгебра',
    category: 'exact',
  },
  {
    id: 't31',
    name: 'Баттал Гулназ',
    shortName: 'Баттал Г.',
    subject: 'Информатика',
    category: 'exact',
  },
  {
    id: 't32',
    name: 'Жалиева Гулназира',
    shortName: 'Жалиева Г.',
    subject: 'Информатика',
    category: 'exact',
  },
  {
    id: 't33',
    name: 'Акжигитова Гулдана',
    shortName: 'Акжигитова Г.',
    subject: 'Математика',
    category: 'exact',
  },
  {
    id: 't34',
    name: 'Батикова Асем',
    shortName: 'Батикова А.',
    subject: 'Ағылшын тілі',
    category: 'languages',
  },
  {
    id: 't35',
    name: 'Қарашова Ақбота',
    shortName: 'Қарашова А.',
    subject: 'Химия',
    category: 'natural',
  },
  {
    id: 't36',
    name: 'Раманкулова Гүлмира',
    shortName: 'Раманкулова Г.',
    subject: 'Қазақ тілі',
    category: 'languages',
  },
];

export function getTeacherById(id) {
  return TEACHERS.find((t) => t.id === id) || null;
}

export function getCategoryById(id) {
  return CATEGORIES[id] || CATEGORIES.exact;
}

export function getNominationByLabel(label) {
  if (!label) return null;
  return NOMINATIONS.find((n) => n.label === label || n.id === label) || null;
}
