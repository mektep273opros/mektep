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
  // Нақты ғылымдар (5)
  {
    id: 't01',
    name: 'Ахметова Айгүл Серікқызы',
    shortName: 'Ахметова А. С.',
    subject: 'Математика',
    category: 'exact',
  },
  {
    id: 't02',
    name: 'Соколов Дмитрий Андреевич',
    shortName: 'Соколов Д. А.',
    subject: 'Алгебра және геометрия',
    category: 'exact',
  },
  {
    id: 't03',
    name: 'Нұрғалиев Ержан Болатұлы',
    shortName: 'Нұрғалиев Е. Б.',
    subject: 'Информатика',
    category: 'exact',
  },
  {
    id: 't04',
    name: 'Ким Светлана Владимировна',
    shortName: 'Ким С. В.',
    subject: 'Физика',
    category: 'exact',
  },
  {
    id: 't05',
    name: 'Морозов Игорь Николаевич',
    shortName: 'Морозов И. Н.',
    subject: 'Робототехника және IT',
    category: 'exact',
  },

  // Жаратылыстану (5)
  {
    id: 't06',
    name: 'Ысқақова Мадина Қайратқызы',
    shortName: 'Ысқақова М. Қ.',
    subject: 'Химия',
    category: 'natural',
  },
  {
    id: 't07',
    name: 'Белова Елена Сергеевна',
    shortName: 'Белова Е. С.',
    subject: 'Биология',
    category: 'natural',
  },
  {
    id: 't08',
    name: 'Серіков Дәурен Амангелдіұлы',
    shortName: 'Серіков Д. А.',
    subject: 'География',
    category: 'natural',
  },
  {
    id: 't09',
    name: 'Пак Наталья Юрьевна',
    shortName: 'Пак Н. Ю.',
    subject: 'Жаратылыстану',
    category: 'natural',
  },
  {
    id: 't10',
    name: 'Волков Алексей Петрович',
    shortName: 'Волков А. П.',
    subject: 'Экология және биология',
    category: 'natural',
  },

  // Гуманитарлық пәндер (5)
  {
    id: 't11',
    name: 'Сүлейменова Дана Нұрланқызы',
    shortName: 'Сүлейменова Д. Н.',
    subject: 'Қазақстан тарихы',
    category: 'humanities',
  },
  {
    id: 't12',
    name: 'Орлова Татьяна Викторовна',
    shortName: 'Орлова Т. В.',
    subject: 'Дүниежүзі тарихы',
    category: 'humanities',
  },
  {
    id: 't13',
    name: 'Жұмабеков Арман Төлегенұлы',
    shortName: 'Жұмабеков А. Т.',
    subject: 'Құқық негіздері',
    category: 'humanities',
  },
  {
    id: 't14',
    name: 'Кузнецова Марина Игоревна',
    shortName: 'Кузнецова М. И.',
    subject: 'Әдебиет',
    category: 'humanities',
  },
  {
    id: 't15',
    name: 'Смирнов Павел Евгеньевич',
    shortName: 'Смирнов П. Е.',
    subject: 'Экономика негіздері',
    category: 'humanities',
  },

  // Тілдер (5)
  {
    id: 't16',
    name: 'Қасымова Гүлнәр Маратқызы',
    shortName: 'Қасымова Г. М.',
    subject: 'Қазақ тілі',
    category: 'languages',
  },
  {
    id: 't17',
    name: 'Әлімова Динара Ермекқызы',
    shortName: 'Әлімова Д. Е.',
    subject: 'Қазақ әдебиеті',
    category: 'languages',
  },
  {
    id: 't18',
    name: 'Лебедева Анна Дмитриевна',
    shortName: 'Лебедева А. Д.',
    subject: 'Орыс тілі',
    category: 'languages',
  },
  {
    id: 't19',
    name: 'Омарова Әсел Талғатқызы',
    shortName: 'Омарова Ә. Т.',
    subject: 'Ағылшын тілі',
    category: 'languages',
  },
  {
    id: 't20',
    name: 'Громова Ольга Александровна',
    shortName: 'Громова О. А.',
    subject: 'Неміс тілі',
    category: 'languages',
  },

  // Спорт және өнер (5)
  {
    id: 't21',
    name: 'Тілеубаев Нұрлан Саматұлы',
    shortName: 'Тілеубаев Н. С.',
    subject: 'Дене шынықтыру',
    category: 'creative',
  },
  {
    id: 't22',
    name: 'Ковалева Ирина Олеговна',
    shortName: 'Ковалева И. О.',
    subject: 'Музыка',
    category: 'creative',
  },
  {
    id: 't23',
    name: 'Байжанова Сәуле Ержанқызы',
    shortName: 'Байжанова С. Е.',
    subject: 'Бейнелеу өнері және дизайн',
    category: 'creative',
  },
  {
    id: 't24',
    name: 'Романов Виктор Сергеевич',
    shortName: 'Романов В. С.',
    subject: 'Көркем еңбек',
    category: 'creative',
  },
  {
    id: 't25',
    name: 'Николаева Екатерина Павловна',
    shortName: 'Николаева Е. П.',
    subject: 'Хореография және театр',
    category: 'creative',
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
