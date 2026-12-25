/**
 * FIREBASE БАПТАУЛАРЫ ЖӘНЕ АВТОМАТТЫ DEMO_MODE
 * -------------------------------------------------
 * Firebase жобасының нақты кілттері төмендегі `firebaseConfig` нысанында орналасқан.
 * Егер `apiKey` орнында "YOUR_API_KEY" тұрса, сайт автоматты түрде localStorage
 * негізіндегі DEMO_MODE режимінде жұмыс істейді.
 */

import { TEACHERS } from './teachers.js';

export const firebaseConfig = {
  apiKey: 'AIzaSyBVdSHNt02Q2oQSlyBOL6ub3n91Tc1jlTg',
  authDomain: 'mektep-3c76a.firebaseapp.com',
  projectId: 'mektep-3c76a',
  storageBucket: 'mektep-3c76a.firebasestorage.app',
  messagingSenderId: '607758278789',
  appId: '1:607758278789:web:3dcc5426d23be79f3d49ec',
  measurementId: 'G-D6M40T6TZD',
};

export const DEMO_MODE =
  !firebaseConfig.apiKey ||
  firebaseConfig.apiKey.startsWith('YOUR_') ||
  !firebaseConfig.projectId ||
  firebaseConfig.projectId.startsWith('YOUR_');

// DEMO_MODE және нақты Firebase үшін бөлек localStorage кілттері
const DEMO_DB_KEY = 'mektep_demo_db_v1';
const DEMO_ADMIN_SESSION_KEY = 'mektep_demo_admin_v1';
const VOTED_STORAGE_KEY_DEMO = 'mektep_voted_demo_v1';
const VOTED_STORAGE_KEY_LIVE = 'mektep_voted_live_v1';
const VOTED_STORAGE_KEY = DEMO_MODE ? VOTED_STORAGE_KEY_DEMO : VOTED_STORAGE_KEY_LIVE;

// Firebase Modular SDK нұсқасы (ESM CDN)
const FIREBASE_SDK_VERSION = '10.14.1';
const FIREBASE_BASE_URL = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;

let firebaseInitPromise = null;
let demoAuthListeners = new Set();

function makeId(prefix = 'vote') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * DEMO_MODE үшін алдын ала толтырылған үлгі деректер (18 дауыс беруші).
 */
function buildDemoSeedData() {
  const teacherMap = new Map(TEACHERS.map((t) => [t.id, t]));
  const pick = (id, nomination = '', comment = '', hidden = false) => {
    const t = teacherMap.get(id);
    return {
      teacherId: t.id,
      teacherName: t.name,
      nomination,
      comment,
      hidden,
    };
  };

  const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

  const votes = [
    {
      id: 'demo_v01',
      createdAt: hoursAgo(42),
      selections: [
        pick('t01', 'Түсіндіруі 10/10', 'Алгебра сабағындағы сабырыңызға мың алғыс! Сіздің арқаңызда математиканы жақсы көріп кеттім. Жаңа жылыңызбен!'),
        pick('t03', 'Шабыт сыйлайды', 'Бағдарламалау сабақтарыңыз мектептегі ең қызықты сабақтар. Жаңа 2027 жылы мол табыс тілеймін!'),
        pick('t19', 'Ең үздік әзіл-оспақ', 'Сізбен ағылшын тілі сабағы өте жылдам әрі көңілді өтеді. Жаңа жылыңызбен!'),
        pick('t21', 'Шабыт сыйлайды'),
      ],
    },
    {
      id: 'demo_v02',
      createdAt: hoursAgo(39),
      selections: [
        pick('t01', 'Түсіндіруі 10/10', 'Ең күрделі теоремалардың өзі сізбен өте түсінікті болады. Денсаулық пен қуаныш тілеймін!'),
        pick('t06', 'Ең мейірімді ұстаз', 'Химиядағы қызықты тәжірибелер мен күнделікті жылы күлкіңізге рақмет!'),
        pick('t11', 'Талапшыл, бірақ әділ', 'Сіздің арқаңызда тарих тіріле түседі. Әділдігіңізді ерекше бағалаймыз!'),
      ],
    },
    {
      id: 'demo_v03',
      createdAt: hoursAgo(36),
      selections: [
        pick('t03', 'Түсіндіруі 10/10', 'Информатика олимпиадасына дайындағаныңыз үшін үлкен рақмет!'),
        pick('t04', 'Талапшыл, бірақ әділ', 'Физикада бәрін 100% түсініп шығамыз. Мерекеңізбен!'),
        pick('t16', 'Ең мейірімді ұстаз', 'Рақмет сізге! Әрқашан қолдап, дұрыс бағыт бересіз.'),
        pick('t22', 'Ең мейірімді ұстаз'),
      ],
    },
    {
      id: 'demo_v04',
      createdAt: hoursAgo(33),
      selections: [
        pick('t19', 'Ең үздік әзіл-оспақ', 'Ағылшын сабағындағы диалогтар мен әзілдеріңіз өте ұнайды. Жаңа жыл береке әкелсін!'),
        pick('t07', 'Ең мейірімді ұстаз', 'Бізге әрдайым жанашырлықпен қарайтыныңызға рақмет. Сіз ең үздік ұстазсыз!'),
        pick('t14', 'Шабыт сыйлайды', 'Әдебиет сабақтарыңыздан кейін кітап оқуға деген ықыласым артты!'),
        pick('t23', 'Шабыт сыйлайды'),
      ],
    },
    {
      id: 'demo_v05',
      createdAt: hoursAgo(30),
      selections: [
        pick('t01', 'Түсіндіруі 10/10', 'Жаңа жылыңызбен! Келер жылы бақылау жұмыстарымызда қате аз болып, сізді қуанта берейік!'),
        pick('t02', 'Ең үздік әзіл-оспақ', 'Дүйсенбі күні таңертең сіздің әзілдеріңіз көңіл-күйімізді көтереді!'),
        pick('t18', 'Талапшыл, бірақ әділ'),
      ],
    },
    {
      id: 'demo_v06',
      createdAt: hoursAgo(27),
      selections: [
        pick('t03', 'Шабыт сыйлайды', 'Сіздің арқаңызда Python үйреніп жүрмін. Көп рақмет!'),
        pick('t05', 'Шабыт сыйлайды', 'Робототехника үйірмесі — мектептегі ең керемет орын!'),
        pick('t21', 'Ең үздік әзіл-оспақ', 'Көңілді жарыстар мен күні бойғы сергектік үшін алғыс!'),
        pick('t19', 'Түсіндіруі 10/10'),
      ],
    },
    {
      id: 'demo_v07',
      createdAt: hoursAgo(25),
      selections: [
        pick('t11', 'Түсіндіруі 10/10', 'Ұлы хандар мен батырлар туралы әңгімелеріңіз ешқашан ұмытылмайды!'),
        pick('t16', 'Ең мейірімді ұстаз', 'Келе жатқан Жаңа жылмен! Отбасыңызға амандық пен бақыт тілеймін!'),
        pick('t06', 'Түсіндіруі 10/10'),
        pick('t08', 'Ең үздік әзіл-оспақ'),
      ],
    },
    {
      id: 'demo_v08',
      createdAt: hoursAgo(22),
      selections: [
        pick('t01', 'Талапшыл, бірақ әділ'),
        pick('t04', 'Түсіндіруі 10/10', 'БЖБ мен ТЖБ алдындағы қосымша есеп талдауларыңызға рақмет!'),
        pick('t12', 'Ең үздік әзіл-оспақ', 'тест спам хабарлама 123456', true),
      ],
    },
    {
      id: 'demo_v09',
      createdAt: hoursAgo(20),
      selections: [
        pick('t19', 'Ең мейірімді ұстаз', 'Өзіміз күмәнданған сәтте де бізге сенесіз. Шын жүректен рақмет!'),
        pick('t25', 'Шабыт сыйлайды', 'Жаңа жылдық концертімізді дайындағаныңыз үшін алғыс!'),
        pick('t14', 'Ең мейірімді ұстаз', 'Мектептегі ең жылы әрі әсерлі сабақтар.'),
        pick('t07', 'Түсіндіруі 10/10'),
      ],
    },
    {
      id: 'demo_v10',
      createdAt: hoursAgo(18),
      selections: [
        pick('t02', 'Талапшыл, бірақ әділ'),
        pick('t03', 'Ең үздік әзіл-оспақ', 'Код бірінші реттен істеп кетсе, сол сіздің еңбегіңіз! Мерекеңізбен!'),
        pick('t10', 'Ең мейірімді ұстаз'),
        pick('t13', 'Талапшыл, бірақ әділ'),
      ],
    },
    {
      id: 'demo_v11',
      createdAt: hoursAgo(16),
      selections: [
        pick('t06', 'Шабыт сыйлайды', 'Дәрігер болғым келеді, бұл арманым химия сабағыңыздан басталды!'),
        pick('t01', 'Ең мейірімді ұстаз', 'Бізді әрдайым жылы сөзбен қарсы аласыз. Жаңа жылыңызбен!'),
        pick('t17', 'Ең мейірімді ұстаз'),
      ],
    },
    {
      id: 'demo_v12',
      createdAt: hoursAgo(14),
      selections: [
        pick('t21', 'Ең үздік әзіл-оспақ', 'Ең үздік дене шынықтыру пәні мұғалімі! Сабағыңыз нағыз мереке!'),
        pick('t11', 'Шабыт сыйлайды'),
        pick('t08', 'Түсіндіруі 10/10', 'Карта мен елдерді керемет түсіндіресіз, саяхаттауды армандап жүрмін!'),
        pick('t24', 'Ең үздік әзіл-оспақ'),
      ],
    },
    {
      id: 'demo_v13',
      createdAt: hoursAgo(12),
      selections: [
        pick('t18', 'Түсіндіруі 10/10', 'Сіздің арқаңызда диктант пен эссені қорқынышсыз жазатын болдым!'),
        pick('t19', 'Шабыт сыйлайды', 'Ағылшынша еркін сөйлеу арманыма жақындатып келесіз!'),
        pick('t20', 'Ең мейірімді ұстаз'),
        pick('t04', 'Талапшыл, бірақ әділ'),
      ],
    },
    {
      id: 'demo_v14',
      createdAt: hoursAgo(10),
      selections: [
        pick('t03', 'Түсіндіруі 10/10'),
        pick('t09', 'Ең мейірімді ұстаз'),
        pick('t15', 'Талапшыл, бірақ әділ', 'Экономика сабағындағы өмірлік мысалдарыңыз өте пайдалы!'),
        pick('t23', 'Ең мейірімді ұстаз', 'Әр сабақта шығармашылық еркіндік сыйлағаныңызға рақмет!'),
      ],
    },
    {
      id: 'demo_v15',
      createdAt: hoursAgo(8),
      selections: [
        pick('t01', 'Түсіндіруі 10/10'),
        pick('t06', 'Ең үздік әзіл-оспақ', 'модерация тексерісі — ааааа ббббб', false),
        pick('t16', 'Түсіндіруі 10/10', 'Материалды өте жүйелі әрі түсінікті жеткізесіз!'),
      ],
    },
    {
      id: 'demo_v16',
      createdAt: hoursAgo(6),
      selections: [
        pick('t12', 'Түсіндіруі 10/10'),
        pick('t14', 'Ең мейірімді ұстаз', 'Жаңа жылыңызбен! Сізге шабыт, зор денсаулық және жарқын күндер тілейміз!'),
        pick('t22', 'Шабыт сыйлайды'),
        pick('t02', 'Түсіндіруі 10/10'),
      ],
    },
    {
      id: 'demo_v17',
      createdAt: hoursAgo(4),
      selections: [
        pick('t04', 'Шабыт сыйлайды', 'Қалалық физика олимпиадасында өзіме сенуге көмектестіңіз!'),
        pick('t03', 'Ең мейірімді ұстаз'),
        pick('t11', 'Талапшыл, бірақ әділ'),
        pick('t21', 'Шабыт сыйлайды'),
      ],
    },
    {
      id: 'demo_v18',
      createdAt: hoursAgo(2),
      selections: [
        pick('t19', 'Ең үздік әзіл-оспақ'),
        pick('t07', 'Ең мейірімді ұстаз', 'Қызықты зертханалық жұмыстар мен сабырыңызға рақмет! Жаңа жылыңызбен!'),
        pick('t01', 'Шабыт сыйлайды'),
        pick('t13', 'Ең үздік әзіл-оспақ'),
      ],
    },
  ];

  return {
    totalVoters: votes.length,
    fingerprints: {},
    votes,
  };
}

function readDemoDB() {
  try {
    const raw = localStorage.getItem(DEMO_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.votes)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Demo DB оқу мүмкін болмады:', e);
  }
  const seed = buildDemoSeedData();
  writeDemoDB(seed);
  return seed;
}

function writeDemoDB(db) {
  try {
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
  } catch (e) {
    console.warn('Demo DB сақтау мүмкін болмады:', e);
  }
}

async function getFirebaseServices() {
  if (DEMO_MODE) return null;
  if (!firebaseInitPromise) {
    firebaseInitPromise = (async () => {
      const [appMod, fsMod, authMod] = await Promise.all([
        import(`${FIREBASE_BASE_URL}/firebase-app.js`),
        import(`${FIREBASE_BASE_URL}/firebase-firestore.js`),
        import(`${FIREBASE_BASE_URL}/firebase-auth.js`),
      ]);
      const app = appMod.getApps().length
        ? appMod.getApp()
        : appMod.initializeApp(firebaseConfig);
      const db = fsMod.getFirestore(app);
      const auth = authMod.getAuth(app);
      return { app, db, auth, fsMod, authMod };
    })();
  }
  return firebaseInitPromise;
}

/**
 * Дауыс бергендердің жалпы санын алу (рейтингті көрсетпей).
 */
export async function getTotalVoters() {
  if (DEMO_MODE) {
    const db = readDemoDB();
    return Number(db.totalVoters || db.votes.length || 0);
  }

  const { db, fsMod } = await getFirebaseServices();
  const snap = await fsMod.getDoc(fsMod.doc(db, 'meta', 'stats'));
  if (!snap.exists()) return 0;
  return Number(snap.data().totalVoters || 0);
}

/**
 * Осы visitorId құрылғысының бұрын дауыс бергенін тексеру.
 */
export async function hasFingerprintVoted(visitorId) {
  if (!visitorId) return false;

  if (DEMO_MODE) {
    const db = readDemoDB();
    return Boolean(db.fingerprints && db.fingerprints[visitorId]);
  }

  const { db, fsMod } = await getFirebaseServices();
  const snap = await fsMod.getDoc(fsMod.doc(db, 'fingerprints', visitorId));
  return snap.exists();
}

/**
 * Жасырын дауыс жіберу (1–5 ұстаз).
 */
export async function submitVote({ visitorId, selections }) {
  if (!Array.isArray(selections) || selections.length < 1 || selections.length > 5) {
    throw new Error('1-ден 5-ке дейін ұстаз таңдау керек.');
  }

  const sanitizedSelections = selections.map((s) => ({
    teacherId: String(s.teacherId),
    teacherName: String(s.teacherName),
    nomination: s.nomination ? String(s.nomination) : '',
    comment: s.comment ? String(s.comment).trim().slice(0, 300) : '',
    hidden: false,
  }));

  if (DEMO_MODE) {
    const db = readDemoDB();
    if (visitorId && db.fingerprints && db.fingerprints[visitorId]) {
      const err = new Error('ALREADY_VOTED');
      err.code = 'ALREADY_VOTED';
      throw err;
    }

    const voteId = makeId('demo_vote');
    db.votes.unshift({
      id: voteId,
      createdAt: new Date().toISOString(),
      selections: sanitizedSelections,
    });
    if (visitorId) {
      db.fingerprints[visitorId] = { votedAt: new Date().toISOString() };
    }
    db.totalVoters = Number(db.totalVoters || 0) + 1;
    writeDemoDB(db);
    return { voteId, totalVoters: db.totalVoters };
  }

  const { db, fsMod } = await getFirebaseServices();

  if (visitorId) {
    const fpRef = fsMod.doc(db, 'fingerprints', visitorId);
    const fpSnap = await fsMod.getDoc(fpRef);
    if (fpSnap.exists()) {
      const err = new Error('ALREADY_VOTED');
      err.code = 'ALREADY_VOTED';
      throw err;
    }
  }

  const voteDocRef = await fsMod.addDoc(fsMod.collection(db, 'votes'), {
    createdAt: fsMod.serverTimestamp(),
    selections: sanitizedSelections,
  });

  if (visitorId) {
    const fpRef = fsMod.doc(db, 'fingerprints', visitorId);
    await fsMod.setDoc(fpRef, { votedAt: fsMod.serverTimestamp() });
  }

  const statsRef = fsMod.doc(db, 'meta', 'stats');
  await fsMod.setDoc(
    statsRef,
    { totalVoters: fsMod.increment(1) },
    { merge: true }
  );

  const updatedStats = await fsMod.getDoc(statsRef);
  return {
    voteId: voteDocRef.id,
    totalVoters: updatedStats.exists() ? Number(updatedStats.data().totalVoters || 1) : 1,
  };
}

/**
 * Тек DEMO_MODE үшін: сынақ дауысын тазарту.
 */
export function resetDemoVoter(visitorId) {
  if (!DEMO_MODE) return;
  try {
    localStorage.removeItem(VOTED_STORAGE_KEY);
    const db = readDemoDB();
    if (visitorId && db.fingerprints && db.fingerprints[visitorId]) {
      delete db.fingerprints[visitorId];
      writeDemoDB(db);
    }
  } catch (e) {
    console.warn('Демо-дауысты тазарту қатесі:', e);
  }
}

export function getVotedStorageKey() {
  return VOTED_STORAGE_KEY;
}

/* =====================================================================
 * ӘКІМШІЛІК ПАНЕЛЬ АВТОРИЗАЦИЯСЫ ЖӘНЕ ӘДІСТЕРІ
 * ===================================================================== */

export function onAuthChange(callback) {
  if (DEMO_MODE) {
    demoAuthListeners.add(callback);
    const isAuthed = sessionStorage.getItem(DEMO_ADMIN_SESSION_KEY) === '1';
    callback(isAuthed ? { email: 'demo-admin@school.local', isDemo: true } : null);
    return () => demoAuthListeners.delete(callback);
  }

  let unsubscribe = () => {};
  let cancelled = false;
  getFirebaseServices()
    .then(({ auth, authMod }) => {
      if (cancelled) return;
      unsubscribe = authMod.onAuthStateChanged(auth, callback);
    })
    .catch((err) => {
      console.error('Firebase Auth іске қосу қатесі:', err);
      callback(null);
    });

  return () => {
    cancelled = true;
    unsubscribe();
  };
}

export async function signInAdmin(email, password) {
  if (DEMO_MODE) {
    throw new Error('Demo Mode режимінде «Демо-режимге кіру» батырмасын басыңыз.');
  }
  const { auth, authMod } = await getFirebaseServices();
  const cred = await authMod.signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signInDemoAdmin() {
  if (!DEMO_MODE) {
    throw new Error('Firebase қосулы кезде демо-кіру өшірулі.');
  }
  sessionStorage.setItem(DEMO_ADMIN_SESSION_KEY, '1');
  const demoUser = { email: 'demo-admin@school.local', isDemo: true };
  demoAuthListeners.forEach((fn) => fn(demoUser));
  return demoUser;
}

export async function signOutAdmin() {
  if (DEMO_MODE) {
    sessionStorage.removeItem(DEMO_ADMIN_SESSION_KEY);
    demoAuthListeners.forEach((fn) => fn(null));
    return;
  }
  const { auth, authMod } = await getFirebaseServices();
  await authMod.signOut(auth);
}

/**
 * Барлық дауыстарды жүктеу (тек авторланған әкімшіге қолжетімді).
 */
export async function fetchAllVotes() {
  if (DEMO_MODE) {
    const db = readDemoDB();
    return [...db.votes].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  const { db, fsMod } = await getFirebaseServices();
  const q = fsMod.query(
    fsMod.collection(db, 'votes'),
    fsMod.orderBy('createdAt', 'desc')
  );
  const snap = await fsMod.getDocs(q);
  return snap.docs.map((docSnap) => {
    const data = docSnap.data();
    const createdAt =
      data.createdAt && typeof data.createdAt.toDate === 'function'
        ? data.createdAt.toDate().toISOString()
        : data.createdAt || new Date().toISOString();
    return {
      id: docSnap.id,
      createdAt,
      selections: Array.isArray(data.selections) ? data.selections : [],
    };
  });
}

/**
 * Пікірді жасыру / көрсету (модерация).
 */
export async function toggleCommentVisibility(voteId, selectionIndex, hidden) {
  if (DEMO_MODE) {
    const db = readDemoDB();
    const vote = db.votes.find((v) => v.id === voteId);
    if (!vote || !vote.selections[selectionIndex]) {
      throw new Error('Пікір табылмады.');
    }
    vote.selections[selectionIndex].hidden = Boolean(hidden);
    writeDemoDB(db);
    return true;
  }

  const { db, fsMod } = await getFirebaseServices();
  const ref = fsMod.doc(db, 'votes', voteId);
  const snap = await fsMod.getDoc(ref);
  if (!snap.exists()) {
    throw new Error('Дауыс құжаты табылмады.');
  }
  const selections = Array.isArray(snap.data().selections)
    ? [...snap.data().selections]
    : [];
  if (!selections[selectionIndex]) {
    throw new Error('Пікір табылмады.');
  }
  selections[selectionIndex] = {
    ...selections[selectionIndex],
    hidden: Boolean(hidden),
  };
  await fsMod.updateDoc(ref, { selections });
  return true;
}

/**
 * Барлық дауыс беру деректерін толық тазарту (тек әкімшіге арналған).
 * votes, fingerprints коллекцияларын өшіріп, meta/stats санауышын 0-ге түсіреді.
 */
export async function clearAllVotingData() {
  if (DEMO_MODE) {
    writeDemoDB({
      totalVoters: 0,
      fingerprints: {},
      votes: [],
    });
    localStorage.removeItem(VOTED_STORAGE_KEY_DEMO);
    return { deletedVotes: 0, deletedFingerprints: 0 };
  }

  const { db, fsMod } = await getFirebaseServices();
  const [votesSnap, fpSnap] = await Promise.all([
    fsMod.getDocs(fsMod.collection(db, 'votes')),
    fsMod.getDocs(fsMod.collection(db, 'fingerprints')),
  ]);

  const refsToDelete = [
    ...votesSnap.docs.map((d) => d.ref),
    ...fpSnap.docs.map((d) => d.ref),
  ];

  // Firestore batch лимиті 500 операция — 400-ден бөліп өшіреміз
  const CHUNK_SIZE = 400;
  for (let i = 0; i < refsToDelete.length; i += CHUNK_SIZE) {
    const batch = fsMod.writeBatch(db);
    refsToDelete.slice(i, i + CHUNK_SIZE).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }

  // Жалпы санауышты 0-ге түсіру
  await fsMod.setDoc(fsMod.doc(db, 'meta', 'stats'), { totalVoters: 0 });
  localStorage.removeItem(VOTED_STORAGE_KEY_LIVE);

  return {
    deletedVotes: votesSnap.size,
    deletedFingerprints: fpSnap.size,
  };
}
