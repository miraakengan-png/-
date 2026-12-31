(() => {
  var __defProp = Object.defineProperty;
  var __export = (target2, all) => {
    for (var name in all)
      __defProp(target2, name, { get: all[name], enumerable: true });
  };

  // ../../app/js/store.js
  var COLS = ["days", "workouts", "body", "app"];
  var KEY = "miras.data.v1";
  var S = { days: {}, workouts: {}, body: {}, app: {} };
  var ls = {
    get(k) {
      try {
        return JSON.parse(localStorage.getItem("fit." + k));
      } catch (e) {
        return null;
      }
    },
    set(k, v) {
      try {
        v == null ? localStorage.removeItem("fit." + k) : localStorage.setItem("fit." + k, JSON.stringify(v));
      } catch (e) {
      }
    }
  };
  var inClaude = () => [document.documentElement, document.getElementById("splash")].some((e) => e?.dataset.host === "claude");
  var db = null;
  var local = false;
  var changed = () => {
  };
  var timer = 0;
  var ready = {};
  var pend = {};
  var busy = {};
  var keep = () => ls.set("pend", Object.keys(pend).length ? pend : null);
  var st = { failed: false, late: false };
  var ok = () => local || !!db && COLS.every((k) => ready[k]);
  var saveLocal = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      st.failed = false;
    } catch (e) {
      st.failed = true;
    }
  };
  var put = (c2, id, v) => {
    if (v == null) delete S[c2][id];
    else S[c2][id] = v;
  };
  var flush = async (p) => {
    if (busy[p]) return true;
    busy[p] = 1;
    let tries = 0;
    while (p in pend) {
      const v = pend[p];
      try {
        v == null ? await db.doc(p).delete() : await db.doc(p).set(v);
        if (pend[p] === v) {
          delete pend[p];
          keep();
        }
        tries = 0;
      } catch (e) {
        if (tries++ || e?.code !== "unavailable") {
          busy[p] = 0;
          st.failed = true;
          changed();
          return false;
        }
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
    busy[p] = 0;
    if (st.failed && !Object.keys(pend).length) {
      st.failed = false;
      changed();
    }
    return true;
  };
  var write = (c2, id, v) => {
    if (!ok()) return Promise.resolve(false);
    put(c2, id, v);
    if (local) {
      clearTimeout(timer);
      timer = setTimeout(saveLocal, 60);
      changed();
      return Promise.resolve(true);
    }
    pend[c2 + "/" + id] = v;
    keep();
    changed();
    return flush(c2 + "/" + id);
  };
  var retry = () => {
    st.failed = false;
    if (local) saveLocal();
    else Object.keys(pend).forEach(flush);
    changed();
  };
  var init = async (cb) => {
    changed = cb;
    if (!inClaude()) {
      local = true;
      try {
        const d = JSON.parse(localStorage.getItem(KEY));
        if (d) COLS.forEach((k) => Object.assign(S[k], d[k]));
      } catch (e) {
      }
      addEventListener("pagehide", saveLocal);
      document.addEventListener("visibilitychange", () => document.hidden && saveLocal());
      navigator.storage?.persist?.().catch(() => {
      });
      cb();
      return;
    }
    const t = setTimeout(() => {
      st.late = true;
      cb();
    }, 1e4);
    for (let i = 0; i < 60 && !window.claude?.use; i++) await new Promise((r) => setTimeout(r, 100));
    try {
      db = await window.claude.use("db");
    } catch (e) {
    }
    if (!db) {
      st.late = true;
      cb();
      return;
    }
    Object.assign(pend, ls.get("pend") || {});
    Object.keys(pend).forEach(flush);
    addEventListener("online", () => Object.keys(pend).forEach(flush));
    for (const col of COLS) db.collection(col).orderBy("date", "desc").limit(col === "app" ? 20 : 500).onSnapshot((s) => {
      const o = {};
      s.docs.forEach((d) => o[d.id] = d.data());
      for (const p in pend) {
        const [c2, id] = p.split("/");
        if (c2 === col) pend[p] == null ? delete o[id] : o[id] = pend[p];
      }
      S[col] = o;
      if (!s.metadata.fromCache) ready[col] = true;
      if (ok()) {
        clearTimeout(t);
        st.late = false;
      }
      cb();
    }, () => {
      st.late = true;
      cb();
    });
  };
  var pipe = async (bytes, T2) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(T2)).arrayBuffer());
  var b64 = (u) => {
    let s = "";
    for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  var un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c2) => c2.charCodeAt(0));
  var exportCode = async () => {
    const raw = new TextEncoder().encode(JSON.stringify(S));
    try {
      return "MT1." + b64(await pipe(raw, new CompressionStream("deflate-raw")));
    } catch (e) {
      return "MT0." + b64(raw);
    }
  };
  var importCode = async (text) => {
    const m = String(text).replace(/\s+/g, "").match(/MT([01])\.([\w-]+)/);
    if (!m) return 0;
    let u = un64(m[2]);
    if (m[1] === "1") u = await pipe(u, new DecompressionStream("deflate-raw"));
    const d = JSON.parse(new TextDecoder().decode(u));
    let n = 0;
    for (const c2 of COLS) for (const [id, v] of Object.entries(d[c2] || {})) if (v && typeof v === "object" && /^[\w.:@+~-]{1,80}$/.test(id)) {
      write(c2, id, v);
      n++;
    }
    return n;
  };
  var wipe = () => {
    for (const c2 of COLS) for (const id of Object.keys(S[c2])) write(c2, id, null);
  };

  // ../../app/js/logic.js
  var logic_exports = {};
  __export(logic_exports, {
    D: () => D,
    DEF: () => DEF,
    PDEF: () => PDEF,
    PER_HAND: () => PER_HAND,
    TRAIN_WATER: () => TRAIN_WATER,
    WDAYS: () => WDAYS,
    add: () => add,
    advice: () => advice,
    dayOf: () => dayOf,
    diff: () => diff,
    e1: () => e1,
    foodId: () => foodId,
    goalOf: () => goalOf,
    hasKg: () => hasKg,
    isBW: () => isBW,
    isLight: () => isLight,
    isSec: () => isSec,
    iso: () => iso,
    makeCfg: () => makeCfg,
    makeItem: () => makeItem,
    mean: () => mean,
    minGap: () => minGap,
    minKg: () => minKg,
    minutes: () => minutes,
    monday: () => monday,
    needReps: () => needReps,
    needs: () => needs,
    nextKind: () => nextKind,
    num: () => num,
    plates: () => plates,
    project: () => project,
    records: () => records,
    score: () => score,
    slot: () => slot,
    startKg: () => startKg,
    stepOf: () => stepOf,
    streak: () => streak,
    today: () => today,
    ton: () => ton,
    tons: () => tons,
    totals: () => totals,
    upcoming: () => upcoming,
    warmups: () => warmups,
    waterOf: () => waterOf,
    weekNo: () => weekNo,
    weighNext: () => weighNext
  });

  // ../../app/js/data.js
  var c = {
    up: [["Итер", "Жми"], ["Баяу түсір", "Медленно опускай"]],
    lift: [["Көтер", "Поднимай"], ["Баяу түсір", "Медленно опускай"]],
    curl: [["Бүк", "Сгибай"], ["Баяу түсір", "Медленно опускай"]],
    press: [["Баяу түсір", "Медленно опускай"], ["Итер", "Жми"]],
    sit: [["Баяу отыр", "Медленно садись"], ["Тұр", "Вставай"]],
    hinge: [["Баяу еңкей", "Медленно наклоняйся"], ["Тұр", "Поднимайся"]]
  };
  var EX = {
    bench: {
      n: ["Жатып штанга көтеру", "Жим штанги лёжа"],
      type: "bar",
      kg: 0.5,
      rest: 150,
      m: ["chest"],
      m2: ["fdelt", "tri"],
      yt: "gMgvBspQ9lk",
      alt: "dbbench",
      low: 1,
      cue: c.press,
      main: 1,
      s: [["Жауырыныңды жинап, табаныңды еденге тіре.", "Сведи лопатки и упрись стопами в пол."], ["Штанганы кеуденің ортасына баяу түсір, шынтақ денеден 45–60°.", "Медленно опусти штангу к середине груди, локти под 45–60° к телу."], ["Дем шығарып, тік жоғары итер.", "На выдохе выжми строго вверх."]],
      e: ["Штанганы кеудеден серпіп көтерме. Жалғыз болсаң, сақтандырғыш тіректі қой.", "Не отбивай штангу от груди. Если ты один, поставь страховочные упоры."]
    },
    incline: {
      n: ["Көлбеу жатып гантель көтеру", "Жим гантелей на наклонной"],
      type: "db",
      kg: 0.143,
      rest: 120,
      m: ["chest"],
      m2: ["fdelt", "tri"],
      yt: "5CECBjd7HLQ",
      alt: "dbbench",
      low: 1,
      cue: c.press,
      s: [["Орындықтың арқасын 30–35° көтер.", "Подними спинку скамьи на 30–35°."], ["Гантельді кеуденің жоғарғы бөлігіне баяу түсір.", "Медленно опусти гантели к верху груди."], ["Гантельдерді бір-біріне соқпай, тік көтер.", "Выжми вверх, не ударяя гантели друг о друга."]],
      e: ["Белді орындықтан көтерме.", "Не отрывай поясницу от скамьи."]
    },
    press: {
      n: ["Тұрып штанга көтеру", "Жим штанги стоя"],
      type: "bar",
      kg: 0.286,
      rest: 120,
      m: ["delt"],
      m2: ["tri"],
      yt: "G2qpTG1Eh40",
      alt: "dbpress",
      cue: c.up,
      main: 1,
      s: [["Іш пен бөксені қатайт, штанга бұғана тұсында.", "Напряги пресс и ягодицы, штанга на уровне ключиц."], ["Басыңды сәл артқа алып, штанганы тік жоғары итер.", "Чуть отведи голову и выжми штангу строго вверх."], ["Жоғарыда қолың түзу болсын, содан кейін баяу түсір.", "Вверху выпрями руки, затем медленно опусти."]],
      e: ["Белді артқа қайырма. Бос гриф ауыр болса, гантельге ауыстыр.", "Не прогибай поясницу. Если пустой гриф тяжёлый, замени на гантели."]
    },
    lateral: {
      n: ["Гантельді жанға көтеру", "Разведение гантелей в стороны"],
      type: "db",
      kg: 0.0715,
      reps: 12,
      lo: 10,
      rest: 75,
      m: ["sdelt"],
      m2: ["traps"],
      yt: "OuG1smZTsQQ",
      cue: c.lift,
      s: [["Шынтағың сәл бүгулі, гантель сан жанында.", "Локти чуть согнуты, гантели у бёдер."], ["Қолды иық деңгейіне дейін жанға көтер.", "Подними руки в стороны до уровня плеч."], ["Жоғарыда бір сәт ұстап, баяу түсір.", "Задержись на мгновение и медленно опусти."]],
      e: ["Денемен серпіп көтерме. Ауыр болса, салмақты азайт.", "Не раскачивай корпус. Если тяжело, возьми меньше."]
    },
    tri: {
      n: ["Трицепс, блокта", "Трицепс на блоке"],
      type: "cable",
      kg: 0.214,
      reps: 12,
      lo: 10,
      rest: 75,
      m: ["tri"],
      m2: [],
      yt: "6Fzep104f0s",
      alt: "ohtri",
      cue: [["Төмен бас", "Жми вниз"], ["Баяу қайтар", "Медленно верни"]],
      s: [["Шынтағыңды денеге жақын бекіт.", "Прижми локти к корпусу."], ["Тұтқаны қолың түзелгенше төмен бас.", "Жми рукоять вниз до прямых рук."], ["Білегің еденге параллель болғанша баяу қайтар.", "Медленно верни до параллели предплечий с полом."]],
      e: ["Шынтақты алға-артқа жүргізбе.", "Локти не должны гулять вперёд-назад."]
    },
    pull: {
      n: ["Жоғарғы блокты тарту", "Тяга верхнего блока"],
      type: "cable",
      kg: 0.5,
      rest: 120,
      m: ["lats"],
      m2: ["bi", "rdelt"],
      yt: "EUIri47Epcg",
      alt: "pullup",
      main: 1,
      cue: [["Төмен тарт", "Тяни вниз"], ["Баяу қайтар", "Медленно верни"]],
      s: [["Саныңды тірекке бекіт, тұтқаны иықтан кеңірек ұста.", "Закрепи бёдра под валиком, хват шире плеч."], ["Алдымен жауырынды төмен түсір, сосын кеуденің жоғарысына тарт.", "Сначала опусти лопатки, затем тяни к верху груди."], ["Қолың түзелгенше баяу қайтар.", "Медленно вернись до прямых рук."]],
      e: ["Артқа шалқайып сермелме, тұтқаны желкеге тартпа.", "Не раскачивайся и не тяни рукоять за голову."]
    },
    row: {
      n: ["Штанганы белге тарту", "Тяга штанги к поясу"],
      type: "bar",
      kg: 0.43,
      rest: 120,
      m: ["lats", "traps"],
      m2: ["rdelt", "bi"],
      yt: "6FZHJGzMFEc",
      alt: "dbrow",
      main: 1,
      cue: [["Ішке тарт", "Тяни к животу"], ["Баяу түсір", "Медленно опускай"]],
      s: [["Жамбасты артқа шығарып еңкей, арқаң тік.", "Отведи таз назад и наклонись, спина прямая."], ["Штанганы кіндікке қарай тартып, жауырынды қос.", "Тяни штангу к животу и сведи лопатки."], ["Қолың түзелгенше баяу түсір.", "Медленно опусти до прямых рук."]],
      e: ["Арқаңды дөңестеме, денемен серіппе.", "Не округляй спину и не дёргай корпусом."]
    },
    cable: {
      n: ["Отырып блокты тарту", "Тяга блока сидя"],
      type: "cable",
      kg: 0.43,
      rest: 105,
      m: ["traps", "lats"],
      m2: ["rdelt", "bi"],
      yt: "UCXxvVItLoM",
      alt: "dbrow",
      cue: [["Ішке тарт", "Тяни к животу"], ["Баяу қайтар", "Медленно верни"]],
      s: [["Арқаң тік, тізең сәл бүгулі.", "Спина прямая, колени чуть согнуты."], ["Тұтқаны ішке тартып, жауырынды қос.", "Тяни рукоять к животу и сведи лопатки."], ["Арқаң созылғанша баяу қайтар.", "Медленно вернись до растяжения спины."]],
      e: ["Белді бүкпе, артқа қатты шалқайма.", "Не округляй поясницу и не отклоняйся сильно назад."]
    },
    face: {
      n: ["Арқанды бетке тарту", "Тяга каната к лицу"],
      type: "cable",
      kg: 0.143,
      reps: 12,
      lo: 12,
      rest: 75,
      m: ["rdelt"],
      m2: ["traps"],
      yt: "-MODnZdnmAQ",
      alt: "revfly",
      cue: [["Бетке тарт", "Тяни к лицу"], ["Баяу қайтар", "Медленно верни"]],
      s: [["Арқанды көз деңгейіне қойып, бір адым артқа шық.", "Поставь канат на уровень глаз и отойди на шаг."], ["Шынтақты жоғары ұстап, арқанды бетке тарт.", "Держи локти высоко и тяни канат к лицу."], ["Соңында жұдырықты артқа бұрып, баяу қайтар.", "В конце разверни кулаки назад и медленно вернись."]],
      e: ["Ауыр салмақ алма: бұл иықты нығайтатын жеңіл жаттығу.", "Не бери тяжело: это лёгкое упражнение для укрепления плеч."]
    },
    curl: {
      n: ["Бицепс, гантель", "Бицепс с гантелями"],
      type: "db",
      kg: 0.115,
      rest: 75,
      m: ["bi"],
      m2: ["fore"],
      yt: "iui51E31sX8",
      alt: "hammer",
      cue: c.curl,
      s: [["Тік тұр, алақаның алға қарасын.", "Встань прямо, ладони вперёд."], ["Шынтақты қозғамай, гантельді иыққа қарай бүк.", "Не двигая локтями, согни руки к плечам."], ["Қолың толық түзелгенше баяу түсір.", "Медленно опусти до прямых рук."]],
      e: ["Белмен серіппе, шынтақты алға шығарма.", "Не помогай спиной и не выводи локти вперёд."]
    },
    squat: {
      n: ["Штангамен присед", "Присед со штангой"],
      type: "bar",
      kg: 0.571,
      rest: 180,
      m: ["quad", "glute"],
      m2: ["ham"],
      yt: "i7J5h7BJ07g",
      alt: "goblet",
      low: 1,
      cue: c.sit,
      main: 1,
      s: [["Штанга иықтың артында, аяғың иық енінде, ұшы сәл сыртқа.", "Штанга на верху спины, стопы на ширине плеч, носки чуть наружу."], ["Жамбасты артқа-төмен түсір, кеудеңді тік ұста.", "Опускай таз назад и вниз, грудь держи высоко."], ["Саның еденге параллель болғанда, өкшеңмен итеріп тұр.", "Когда бёдра параллельны полу, вставай, толкаясь пятками."]],
      e: ["Тізең ішке кірмесін, өкшең көтерілмесін. Сақтандырғыш тіректі қой.", "Колени не заваливай внутрь, пятки не отрывай. Поставь страховочные упоры."]
    },
    rdl: {
      n: ["Румын тягасы", "Румынская тяга"],
      type: "bar",
      kg: 0.5,
      rest: 150,
      m: ["ham", "glute"],
      m2: ["lower"],
      yt: "CN_7cz3P-1U",
      alt: "dbrdl",
      low: 1,
      cue: c.hinge,
      main: 1,
      s: [["Штанга санның алдында, тізең сәл бүгулі.", "Штанга у бёдер, колени чуть согнуты."], ["Жамбасты артқа итер, штанга аяқ бойымен төмен жүрсін.", "Отводи таз назад, штанга скользит вдоль ног."], ["Санның арты тартылғанда, жамбасты алға шығарып тұр.", "Почувствуй натяжение сзади бедра и вернись, подав таз вперёд."]],
      e: ["Белді дөңестеме. Белің ауырса, бірден тоқта.", "Не округляй поясницу. При боли в пояснице сразу остановись."]
    },
    legpress: {
      n: ["Аяқпен итеру", "Жим ногами"],
      type: "mach",
      kg: 0.857,
      step: 5,
      rest: 120,
      m: ["quad"],
      m2: ["glute"],
      yt: "yZmx_Ac3880",
      alt: "lunge",
      cue: c.up,
      main: 1,
      s: [["Табаның платформаның ортасында, иық енінде.", "Стопы по центру платформы на ширине плеч."], ["Өкшеңмен итер, тізеңді соңына дейін қатты түземе.", "Толкай пятками, не выпрямляй колени до щелчка."], ["Тізең 90° бүгілгенше баяу түсір.", "Медленно опускай до угла 90° в коленях."]],
      e: ["Белің орындықтан көтерілсе, тереңдікті азайт.", "Если поясница отрывается, уменьши глубину."]
    },
    legcurl: {
      n: ["Жатып аяқты бүгу", "Сгибание ног лёжа"],
      type: "mach",
      kg: 0.286,
      step: 2.5,
      reps: 12,
      lo: 10,
      rest: 90,
      m: ["ham"],
      m2: ["calf"],
      yt: "n5WDXD_mpVY",
      alt: "dbrdl",
      cue: [["Бүк", "Сгибай"], ["Баяу түзе", "Медленно выпрями"]],
      s: [["Тізең орындық шетінде, білікше өкшеден сәл жоғары.", "Колени у края скамьи, валик чуть выше пяток."], ["Аяғыңды бөксеге қарай бүк.", "Согни ноги к ягодицам."], ["Жоғарыда бір сәт ұстап, баяу түзе.", "Задержись вверху и медленно выпрями."]],
      e: ["Жамбасыңды орындықтан көтерме.", "Не отрывай таз от скамьи."]
    },
    calf: {
      n: ["Өкше көтеру, тренажер", "Подъём на носки в тренажёре"],
      type: "mach",
      kg: 0.43,
      step: 5,
      reps: 12,
      lo: 12,
      rest: 60,
      m: ["calf"],
      m2: [],
      yt: "N3awlEyTY98",
      alt: "dbcalf",
      cue: c.lift,
      s: [["Аяқ ұшың тіректе, өкшең бос тұрсын.", "Носки на опоре, пятки свободны."], ["Өкшеңді мүмкіндігінше жоғары көтер.", "Поднимись на носки как можно выше."], ["Балтырың созылғанша баяу түсір.", "Медленно опустись до растяжения икр."]],
      e: ["Секіріп жасама, әр ретте толық созыл.", "Не пружинь, каждый раз полная амплитуда."]
    },
    plank: {
      n: ["Планка", "Планка"],
      type: "sec",
      reps: 20,
      max: 90,
      rest: 60,
      m: ["abs"],
      m2: ["obl"],
      yt: "ASdvN_XEl_c",
      alt: "crunch",
      hold: 1,
      cue: [["Қозғалмай ұста", "Держи неподвижно"], ["Қозғалмай ұста", "Держи неподвижно"]],
      s: [["Шынтағың иықтың дәл астында.", "Локти точно под плечами."], ["Басың, арқаң, өкшең бір сызықта.", "Голова, спина и пятки на одной линии."], ["Іш пен бөксені қатайтып, бірқалыпты дем ал.", "Напряги пресс и ягодицы, дыши ровно."]],
      e: ["Белді салбыратпа, деміңді тоқтатпа.", "Не прогибай поясницу и не задерживай дыхание."]
    },
    // --- ауыстыратын нұсқалар
    dbbench: {
      n: ["Гантельмен жатып көтеру", "Жим гантелей лёжа"],
      type: "db",
      kg: 0.171,
      rest: 120,
      m: ["chest"],
      m2: ["fdelt", "tri"],
      low: 1,
      cue: c.press,
      s: [["Гантельді тізеңнен кеудеңе алып, арқаңмен жат.", "Закинь гантели с колен и ляг на спину."], ["Кеуденің екі жағына баяу түсір.", "Медленно опусти их по бокам груди."], ["Жоғары, сәл бір-біріне қарай итер.", "Выжми вверх, слегка сводя."]],
      e: ["Гантельді тастама: тізеңе қойып, сосын тұр.", "Не бросай гантели: поставь на колени, потом вставай."]
    },
    dbpress: {
      n: ["Отырып гантель көтеру", "Жим гантелей сидя"],
      type: "db",
      kg: 0.115,
      rest: 105,
      m: ["delt"],
      m2: ["tri"],
      cue: c.up,
      s: [["Арқаңды тіреп отыр, гантель құлақ тұсында.", "Сядь, прижав спину, гантели на уровне ушей."], ["Гантельді бас үстіне тік көтер.", "Выжми гантели над головой."], ["Құлақ деңгейіне дейін баяу түсір.", "Медленно опусти до уровня ушей."]],
      e: ["Беліңді орындықтан алыстатпа.", "Не отрывай поясницу от спинки."]
    },
    ohtri: {
      n: ["Гантельді бас артынан көтеру", "Французский жим с гантелью"],
      type: "db1",
      kg: 0.143,
      lo: 10,
      rest: 75,
      m: ["tri"],
      m2: [],
      cue: [["Түзе", "Выпрями"], ["Баяу түсір", "Медленно опускай"]],
      s: [["Бір гантельді екі қолмен бас артына апар.", "Заведи одну гантель двумя руками за голову."], ["Шынтақты қозғамай, қолыңды жоғары түзе.", "Не двигая локтями, выпрями руки вверх."], ["Трицепс созылғанша баяу түсір.", "Медленно опусти до растяжения трицепса."]],
      e: ["Шынтағыңды екі жаққа жайма.", "Не разводи локти в стороны."]
    },
    pullup: {
      n: ["Турникте тартылу", "Подтягивания"],
      type: "bw",
      reps: 5,
      max: 15,
      rest: 150,
      m: ["lats"],
      m2: ["bi", "traps"],
      cue: [["Тартыл", "Подтянись"], ["Баяу түс", "Медленно опустись"]],
      s: [["Турникті иықтан кеңірек ұстап, толық асыл.", "Возьмись шире плеч и повисни."], ["Жауырынды төмен түсіріп, иегің турниктен асқанша тартыл.", "Опусти лопатки и подтянись подбородком выше перекладины."], ["Қолың түзелгенше баяу түс.", "Медленно опустись до прямых рук."]],
      e: ["Аяғыңмен серіппе. Шықпаса, резеңке лентамен жаса.", "Не раскачивайся. Если не выходит, используй резиновую ленту."]
    },
    dbrow: {
      n: ["Гантельді бір қолмен тарту", "Тяга гантели одной рукой"],
      type: "db1",
      kg: 0.2,
      rest: 90,
      m: ["lats"],
      m2: ["traps", "rdelt", "bi"],
      cue: [["Жамбасқа тарт", "Тяни к тазу"], ["Баяу түсір", "Медленно опускай"]],
      s: [["Бір тізең мен қолыңды орындыққа тіре, арқаң тік.", "Обопрись коленом и рукой о скамью, спина прямая."], ["Гантельді жамбасыңа қарай тарт.", "Тяни гантель к тазу."], ["Баяу түсір, сосын екінші қолмен қайтала.", "Медленно опусти, затем повтори другой рукой."]],
      e: ["Денеңді бұрма.", "Не разворачивай корпус."]
    },
    revfly: {
      n: ["Еңкейіп гантельді жаю", "Разведение гантелей в наклоне"],
      type: "db",
      kg: 0.057,
      reps: 12,
      lo: 12,
      rest: 75,
      m: ["rdelt"],
      m2: ["traps"],
      cue: [["Екі жаққа жай", "Разведи в стороны"], ["Баяу түсір", "Медленно опускай"]],
      s: [["Белден еңкей, арқаң тік, гантель төменде.", "Наклонись с прямой спиной, гантели внизу."], ["Қолыңды екі жаққа, иық деңгейіне дейін жай.", "Разведи руки в стороны до уровня плеч."], ["Жауырынды қысып, баяу түсір.", "Сожми лопатки и медленно опусти."]],
      e: ["Жеңіл гантель ал, серпіп көтерме.", "Бери лёгкие гантели, не делай рывков."]
    },
    hammer: {
      n: ["Балға бицепс", "Молотковые сгибания"],
      type: "db",
      kg: 0.115,
      rest: 75,
      m: ["bi", "fore"],
      m2: [],
      cue: c.curl,
      s: [["Алақандарың бір-біріне қарасын.", "Ладони смотрят друг на друга."], ["Осы қалыпты өзгертпей, гантельді иыққа көтер.", "Не меняя хват, подними гантели к плечам."], ["Қолың түзелгенше баяу түсір.", "Медленно опусти до прямых рук."]],
      e: ["Шынтағың денеден алыстамасын.", "Не отводи локти от корпуса."]
    },
    goblet: {
      n: ["Гантельмен присед", "Присед с гантелью"],
      type: "db1",
      kg: 0.2,
      rest: 120,
      m: ["quad", "glute"],
      m2: [],
      low: 1,
      cue: c.sit,
      s: [["Гантельді тігінен кеудеңнің алдында ұста.", "Держи гантель вертикально у груди."], ["Жамбасыңды түсір, шынтағың тізе арасына жақындасын.", "Опускайся, локти идут между коленей."], ["Өкшеңмен итеріп тұр.", "Вставай, толкаясь пятками."]],
      e: ["Арқаңды бүкпе, өкшеңді көтерме.", "Не сутулься и не отрывай пятки."]
    },
    lunge: {
      n: ["Гантельмен адым", "Выпады с гантелями"],
      type: "db",
      kg: 0.086,
      rest: 105,
      m: ["quad", "glute"],
      m2: ["ham"],
      low: 1,
      cue: [["Баяу түс", "Медленно опустись"], ["Көтеріл", "Поднимись"]],
      s: [["Бір аяғың алда, бірі артта, денең тік.", "Одна нога впереди, другая сзади, корпус прямой."], ["Екі тізең де 90° болғанша төмен түс.", "Опустись, пока оба колена не согнутся на 90°."], ["Алдыңғы өкшеңмен итеріп көтеріл. Рет саны әр аяққа есептеледі.", "Оттолкнись передней пяткой и поднимись. Повторы считаются на каждую ногу."]],
      e: ["Алдыңғы тізең ішке қисаймасын.", "Не заваливай переднее колено внутрь."]
    },
    crunch: {
      n: ["Жатып денені көтеру", "Скручивания"],
      type: "bw",
      reps: 12,
      max: 25,
      rest: 60,
      m: ["abs"],
      m2: ["obl"],
      cue: [["Көтеріл", "Поднимись"], ["Баяу түс", "Медленно опустись"]],
      s: [["Арқаңмен жатып, тізеңді бүк.", "Ляг на спину и согни колени."], ["Дем шығарып, жауырыныңды еденнен көтер.", "На выдохе оторви лопатки от пола."], ["Ішті босатпай, баяу түс.", "Медленно опустись, не расслабляя пресс."]],
      e: ["Мойныңнан тартпа.", "Не тяни себя за шею."]
    },
    dbrdl: {
      n: ["Гантельмен румын тягасы", "Румынская тяга с гантелями"],
      type: "db",
      kg: 0.171,
      rest: 105,
      m: ["ham", "glute"],
      m2: ["lower"],
      low: 1,
      cue: c.hinge,
      s: [["Гантельдер санның алдында, тізең сәл бүгулі.", "Гантели у бёдер, колени чуть согнуты."], ["Жамбасты артқа итеріп, гантельді аяқ бойымен түсір.", "Отводи таз назад, гантели скользят вдоль ног."], ["Санның арты тартылғанда қайта тұр.", "Почувствуй натяжение сзади бедра и вернись."]],
      e: ["Белді дөңестеме.", "Не округляй поясницу."]
    },
    dbcalf: {
      n: ["Гантельмен өкше көтеру", "Подъём на носки с гантелями"],
      type: "db",
      kg: 0.143,
      reps: 12,
      lo: 12,
      rest: 60,
      m: ["calf"],
      m2: [],
      cue: c.lift,
      s: [["Аяқ ұшыңды баспалдаққа қой, гантель екі қолыңда.", "Встань носками на ступень, гантели в руках."], ["Өкшеңді мүмкіндігінше жоғары көтер.", "Поднимись на носки как можно выше."], ["Балтырың созылғанша баяу түсір.", "Медленно опустись до растяжения икр."]],
      e: ["Секіріп жасама.", "Не пружинь."]
    }
  };
  var PLAN = { 1: ["bench", "incline", "press", "lateral", "tri"], 2: ["pull", "row", "cable", "face", "curl"], 3: ["squat", "rdl", "legpress", "legcurl", "calf", "plank"] };
  var DAY = {
    1: { n: ["Кеуде, иық, трицепс", "Грудь, плечи, трицепс"], s: ["Кеуде", "Грудь"], img: "push" },
    2: { n: ["Арқа, бицепс", "Спина, бицепс"], s: ["Арқа", "Спина"], img: "pull" },
    3: { n: ["Аяқ, балтыр, іш", "Ноги, икры, пресс"], s: ["Аяқ", "Ноги"], img: "legs" }
  };
  var MUS = { chest: ["Кеуде", "Грудь"], fdelt: ["Иықтың алды", "Передняя дельта"], sdelt: ["Иықтың бүйірі", "Средняя дельта"], rdelt: ["Иықтың арты", "Задняя дельта"], delt: ["Иық", "Плечи"], tri: ["Трицепс", "Трицепс"], bi: ["Бицепс", "Бицепс"], fore: ["Білек", "Предплечья"], lats: ["Арқаның кең бұлшықеті", "Широчайшие"], traps: ["Арқаның ортасы", "Середина спины"], lower: ["Бел", "Поясница"], quad: ["Санның алды", "Квадрицепс"], ham: ["Санның арты", "Бицепс бедра"], glute: ["Бөксе", "Ягодицы"], calf: ["Балтыр", "Икры"], abs: ["Іш", "Пресс"], obl: ["Іштің бүйірі", "Косые"] };
  var F = (n, a, p, k, c2, st2 = 0.5) => ({ n, a, p, k, c: c2, st: st2 });
  var g = ["г", "г"];
  var ml = ["мл", "мл"];
  var pc = ["дана", "шт."];
  var FOOD = {
    egg: F(["Жұмыртқа", "Яйцо"], [1, ...pc], 6, 75, "p", 1),
    chicken: F(["Тауық төсі", "Куриная грудка"], [150, ...g], 46, 250, "p"),
    beef: F(["Сиыр еті", "Говядина"], [100, ...g], 26, 250, "p"),
    horse: F(["Жылқы еті", "Конина"], [100, ...g], 28, 175, "p"),
    fish: F(["Балық", "Рыба"], [150, ...g], 33, 200, "p"),
    curd: F(["Ірімшік (творог)", "Творог"], [150, ...g], 26, 180, "p"),
    milk: F(["Сүт", "Молоко"], [250, ...ml], 8, 150, "p"),
    ayran: F(["Айран", "Айран"], [250, ...ml], 8, 125, "p"),
    protein: F(["Протеин ұнтағы", "Протеин"], [30, ...g], 23, 120, "p"),
    rice: F(["Күріш", "Рис"], [200, ...g], 5, 260, "c"),
    buck: F(["Қарақұмық", "Гречка"], [200, ...g], 7, 200, "c"),
    pasta: F(["Макарон", "Макароны"], [200, ...g], 11, 310, "c"),
    potato: F(["Картоп", "Картофель"], [200, ...g], 4, 170, "c"),
    oat: F(["Сұлы ботқасы", "Овсянка"], [250, ...g], 8, 230, "c"),
    bread: F(["Нан", "Хлеб"], [2, "тілім", "ломтика"], 5, 150, "c"),
    besh: F(["Бешбармақ", "Бешбармак"], [300, ...g], 33, 500, "q"),
    plov: F(["Палау", "Плов"], [250, ...g], 17, 460, "q"),
    manty: F(["Манты", "Манты"], [4, ...pc], 26, 560, "q", 0.25),
    lagman: F(["Лағман", "Лагман"], [400, ...g], 24, 490, "q"),
    samsa: F(["Самса", "Самса"], [1, ...pc], 12, 360, "q", 1),
    kazy: F(["Қазы", "Казы"], [50, ...g], 9, 160, "q"),
    baursak: F(["Бауырсақ", "Баурсаки"], [3, ...pc], 6, 250, "q", 1 / 3),
    sorpa: F(["Сорпа", "Сорпа"], [300, ...ml], 7, 80, "q"),
    kymyz: F(["Қымыз", "Кумыс"], [250, ...ml], 5, 120, "q"),
    shubat: F(["Шұбат", "Шубат"], [250, ...ml], 10, 190, "q"),
    qurt: F(["Құрт", "Курт"], [30, ...g], 8, 85, "q"),
    salad: F(["Көкөніс салаты", "Овощной салат"], [200, ...g], 2, 100, "o"),
    banana: F(["Банан", "Банан"], [1, ...pc], 1, 105, "o", 1),
    apple: F(["Алма", "Яблоко"], [1, ...pc], 0, 95, "o", 1),
    nuts: F(["Жаңғақ", "Орехи"], [30, ...g], 5, 180, "o"),
    honey: F(["Бал", "Мёд"], [1, "ас қасық", "ст. л."], 0, 60, "o", 1),
    butter: F(["Сары май", "Сливочное масло"], [10, ...g], 0, 72, "o"),
    oil: F(["Өсімдік майы", "Растительное масло"], [1, "ас қасық", "ст. л."], 0, 120, "o", 1),
    choco: F(["Қара шоколад", "Тёмный шоколад"], [30, ...g], 2, 165, "o"),
    tea: F(["Сүт қосылған шай", "Чай с молоком"], [200, ...ml], 1, 40, "o")
  };
  var FCAT = { p: ["Ақуыз", "Белок"], c: ["Гарнир", "Гарнир"], q: ["Қазақша", "Казахское"], o: ["Басқа", "Другое"], m: ["Менікі", "Мои"] };
  var OLD = { "Жұмыртқа, 1 дана": "egg", "Сұлы ботқасы, 250 г": "oat", "Сүт, 250 мл": "milk", "Айран, 250 мл": "ayran", "Ірімшік (творог), 150 г": "curd", "Тауық төсі, 150 г": "chicken", "Сиыр еті, 100 г": "beef", "Балық, 150 г": "fish", "Күріш, 200 г": "rice", "Макарон, 200 г": "pasta", "Қарақұмық, 200 г": "buck", "Картоп, 200 г": "potato", "Нан, 2 тілім": "bread", "Банан": "banana", "Жаңғақ, 30 г": "nuts", "Өсімдік майы, 1 ас қасық": "oil", "Протеин ұнтағы, 30 г": "protein" };
  var MEAL = { b: { n: ["Таңғы ас", "Завтрак"], s: ["Таңғы", "Завтрак"] }, l: { n: ["Түскі ас", "Обед"], s: ["Түскі", "Обед"] }, s: { n: ["Аралық тамақ", "Перекус"], s: ["Аралық", "Перекус"] }, d: { n: ["Кешкі ас", "Ужин"], s: ["Кешкі", "Ужин"] } };
  var COMBO = { b: { egg: 2, oat: 1, milk: 1, banana: 1, bread: 1 }, l: { chicken: 1, buck: 1, salad: 1, bread: 1 }, s: { nuts: 1, ayran: 1, banana: 1 }, d: { beef: 1, pasta: 1, salad: 1, bread: 1 } };
  var CUPS = [[200, ["кесе", "пиала"]], [250, ["стақан", "стакан"]], [500, ["бөтелке", "бутылка"]]];
  var SN = { bench: ["Жатып штанга", "Жим лёжа"], incline: ["Көлбеу гантель", "Наклонная"], press: ["Тұрып штанга", "Жим стоя"], lateral: ["Жанға көтеру", "Махи в стороны"], tri: ["Трицепс", "Трицепс"], pull: ["Жоғарғы блок", "Верхний блок"], row: ["Белге тарту", "Тяга к поясу"], cable: ["Отырып тарту", "Тяга сидя"], face: ["Бетке тарту", "Тяга к лицу"], curl: ["Бицепс", "Бицепс"], squat: ["Присед", "Присед"], rdl: ["Румын тягасы", "Румынская"], legpress: ["Аяқпен итеру", "Жим ногами"], legcurl: ["Аяқты бүгу", "Сгибание ног"], calf: ["Балтыр", "Икры"], plank: ["Планка", "Планка"], dbbench: ["Жатып гантель", "Гантели лёжа"], dbpress: ["Отырып гантель", "Гантели сидя"], ohtri: ["Бас артынан", "Из-за головы"], pullup: ["Тартылу", "Подтягивания"], dbrow: ["Бір қолмен тарту", "Одной рукой"], revfly: ["Еңкейіп жаю", "Разведения"], hammer: ["Балға бицепс", "Молоток"], goblet: ["Гантель присед", "Присед с гант."], lunge: ["Адым", "Выпады"], crunch: ["Іш", "Скручивания"], dbrdl: ["Гантель румын", "Румын. с гант."], dbcalf: ["Өкше көтеру", "На носки"] };

  // ../../app/js/logic.js
  var iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  var today = () => iso(/* @__PURE__ */ new Date());
  var D = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  var add = (s, n) => {
    const d = D(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  var diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
  var monday = (s) => add(s, -((D(s).getDay() + 6) % 7));
  var num = (s) => {
    const n = parseFloat(String(s).replace(",", ".").replace(/\s/g, ""));
    return isFinite(n) && n >= 0 ? n : null;
  };
  var clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  var r1 = (v) => Math.round(v * 100) / 100;
  var DEF = { weigh: "w", wday: 1, week: 3, creOn: true, creG: 5, creStock: 0, creFrom: "", unit: "l", sound: true, foods: [], swap: {}, steps: {} };
  var PDEF = { name: "", sex: "m", age: 20, h: 175, kg0: 70, goal: 75, exp: "back" };
  var needs = (p, kg) => {
    const bmr = 10 * kg + 6.25 * p.h - 5 * p.age + (p.sex === "f" ? -161 : 5), up = p.goal > kg + 0.2 ? 400 : 0;
    return { kcal: Math.round((bmr * 1.45 + up) / 50) * 50, protein: Math.ceil(kg * 1.8 / 5) * 5, water: Math.round(kg * 30 / 250) * 250 };
  };
  var WDAYS = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] };
  var makeCfg = (settings, profile, kg) => {
    const p = { ...PDEF, ...profile }, n = needs(p, kg || p.kg0), s = settings || {};
    const c2 = { ...DEF, ...n, ...s, p };
    c2.goal = s.goal ?? p.goal;
    c2.waterMl = s.waterMl ?? (s.water ? s.water * 250 : n.water);
    c2.wdays = s.wdays?.length ? s.wdays : WDAYS[c2.week] || WDAYS[3];
    return c2;
  };
  var PER_HAND = (id) => EX[id].type === "db";
  var isBW = (id) => EX[id].type === "bw";
  var isSec = (id) => EX[id].type === "sec";
  var hasKg = (id) => !isBW(id) && !isSec(id);
  var stepOf = (id, kg, cfg2) => {
    const E = EX[id];
    if (cfg2?.steps?.[id]) return cfg2.steps[id];
    if (E.type === "db" || E.type === "db1") return kg < 10 ? 1 : 2;
    return E.step || 2.5;
  };
  var minKg = (id) => EX[id].type === "bar" ? 20 : hasKg(id) ? 1 : 0;
  var EXP = { new: 0.75, back: 1, pro: 1.35 };
  var startKg = (id, cfg2) => {
    if (!hasKg(id)) return 0;
    const p = cfg2.p, k = EX[id].kg * p.kg0 * (EXP[p.exp] || 1) * (p.sex === "f" ? 0.6 : 1), st2 = stepOf(id, k, null);
    return Math.max(minKg(id), Math.round(k / st2) * st2);
  };
  var lower = (id, kg, k, cfg2) => {
    const st2 = stepOf(id, kg, cfg2);
    return Math.max(minKg(id), Math.min(kg - st2, Math.floor(kg * k / st2) * st2));
  };
  var weekNo = (first, d) => first && diff(first, d) >= 0 ? Math.floor(diff(first, d) / 7) + 1 : 1;
  var isLight = (w2) => w2 % 8 === 0;
  var e1 = (kg, r) => kg * (1 + r / 30);
  var needReps = (kg, st2, lo) => Math.ceil(30 * ((1 + lo / 30) * (kg + st2) / kg - 1) - 1e-9);
  var goalOf = (id, ws, cfg2, day2 = today()) => {
    const E = EX[id], first = ws[0]?.date, lo = E.lo || 8, sec = isSec(id), bw = isBW(id);
    const s = { id, kg: startKg(id, cfg2), reps: E.reps || 10, cnt: 0, miss: 0, pain: false, last: "", why: "first", up: 0, light: false };
    for (const w2 of ws) {
      const e = w2.ex.find((x) => x.id === id);
      if (!e) continue;
      s.cnt++;
      s.last = w2.date;
      if (e.light) continue;
      if (e.pain) {
        s.kg = e.kg;
        s.pain = true;
        s.miss = 0;
        continue;
      }
      if (s.pain || e.kg !== s.kg) {
        s.kg = e.kg;
        s.miss = 0;
        s.pain = false;
      }
      s.reps = e.goal;
      s.up = 0;
      if (!e.reps.length) continue;
      const full2 = e.reps.length >= e.n && e.reps.every((r) => r >= e.goal), sum = e.reps.reduce((a, b) => a + b, 0), rir = e.rir, adapt = diff(first, w2.date) < 14;
      if (full2) {
        s.miss = 0;
        const low = Math.min(...e.reps);
        if (rir === 0) s.why = "limit";
        else if (adapt && rir !== 3) s.why = "adapt";
        else if (sec) {
          const n = clamp(s.reps + (rir === 3 ? 10 : 5), 0, E.max);
          s.why = n > s.reps ? "sec" : "top";
          s.up = n - s.reps;
          s.reps = n;
        } else if (bw) {
          const n = clamp(low + (rir === 3 ? 2 : 1), 0, E.max);
          s.why = n > s.reps ? "reps" : "top";
          s.up = n - s.reps;
          s.reps = Math.max(s.reps, n);
        } else {
          const st2 = stepOf(id, s.kg, cfg2), need = needReps(s.kg, st2, lo), cap2 = low + (rir === 3 ? 3 : 1), small = st2 / s.kg <= 0.1001;
          if (small || cap2 >= need) {
            s.reps = small ? s.reps : clamp(Math.floor(30 * (e1(s.kg, cap2) / (s.kg + st2) - 1)), lo, Math.max(lo, E.reps || 10));
            s.kg = r1(s.kg + st2);
            s.why = "kg";
            s.up = st2;
          } else {
            const n = Math.min(need, low + (rir === 3 ? 2 : 1));
            s.up = n - s.reps;
            s.reps = Math.max(s.reps, n);
            s.why = "reps";
          }
        }
      } else if (sum < e.goal * e.n * 0.7) {
        s.miss++;
        if (s.miss >= 2) {
          s.miss = 0;
          s.why = "down";
          if (hasKg(id)) {
            const k = lower(id, s.kg, 0.9, cfg2);
            s.up = r1(k - s.kg);
            s.kg = k;
          } else s.reps = Math.max(3, Math.round(s.reps * 0.9));
        } else s.why = "hard";
      } else {
        s.miss = 0;
        s.why = "part";
      }
    }
    if (s.pain) {
      if (hasKg(id)) s.kg = lower(id, s.kg, 0.9, cfg2);
      s.why = "pain";
      s.up = 0;
    } else if (s.last && diff(s.last, day2) > 21) {
      if (hasKg(id)) s.kg = lower(id, s.kg, diff(s.last, day2) > 60 ? 0.8 : 0.9, cfg2);
      s.why = "break";
      s.up = 0;
    }
    const wk = weekNo(first, day2);
    s.n = wk >= 3 ? 3 : 2;
    s.week = wk;
    if (first && isLight(wk) && !s.pain) {
      s.light = true;
      s.n = 2;
      s.full = s.kg;
      if (hasKg(id)) s.kg = lower(id, s.kg, 0.85, cfg2);
      s.why = "light";
      s.up = 0;
    }
    return s;
  };
  var nextKind = (ws) => {
    const w2 = ws.at(-1);
    return PLAN[w2?.kind] ? String(w2.kind % 3 + 1) : "1";
  };
  var minGap = (cfg2) => cfg2.wdays.length < 4 ? 2 : 1;
  var upcoming = (ws, cfg2, till, from = today()) => {
    const o = {}, gap = minGap(cfg2);
    let last2 = ws.at(-1)?.date, k = +nextKind(ws), d = from;
    for (let i = 0; d <= till && i < 900; i++, d = add(d, 1)) if (cfg2.wdays.includes(D(d).getDay()) && (!last2 || diff(last2, d) >= gap)) {
      o[d] = k;
      last2 = d;
      k = k % 3 + 1;
    }
    return o;
  };
  var slot = (kind, cfg2) => PLAN[kind].map((id) => cfg2.swap?.[id] || id);
  var dayOf = (id) => Object.keys(PLAN).find((k) => PLAN[k].some((x) => x === id || EX[x].alt === id));
  var project = (id, ws, cfg2, n = 8, from = today()) => {
    const kind = +dayOf(id), out = [];
    let sim = ws.slice(), d = from, guard = 0;
    const lastD = () => sim.at(-1)?.date;
    while (out.length < n && guard++ < 400) {
      if (cfg2.wdays.includes(D(d).getDay()) && (!lastD() || diff(lastD(), d) >= minGap(cfg2))) {
        const k = +nextKind(sim), g2 = k === kind ? goalOf(id, sim, cfg2, d) : null;
        if (g2) out.push({ d, kg: g2.kg, reps: g2.reps, n: g2.n, light: g2.light, wk: weekNo(sim[0]?.date, d) });
        sim.push({ date: d, kind: String(k), ex: g2 ? [{ id, kg: g2.kg, goal: g2.reps, n: g2.n, light: g2.light, rir: weekNo(sim[0]?.date, d) < 3 ? 3 : 1, reps: Array(g2.n).fill(g2.reps) }] : [] });
      }
      d = add(d, 1);
    }
    return out;
  };
  var ton = (e) => hasKg(e.id) ? e.reps.reduce((a, b) => a + b, 0) * e.kg * (PER_HAND(e.id) ? 2 : 1) : 0;
  var tons = (w2) => w2.ex.reduce((a, e) => a + ton(e), 0);
  var score = (e) => !e.reps.length ? 0 : hasKg(e.id) ? e1(e.kg, Math.min(15, Math.max(...e.reps))) : Math.max(...e.reps);
  var records = (w2, ws) => w2.ex.filter((e) => {
    if (e.pain || e.light || !e.reps.length) return false;
    const old = ws.filter((x) => x.id !== w2.id && x.date <= w2.date).flatMap((x) => x.ex.filter((y) => y.id === e.id && y.reps.length));
    return old.length && score(e) > Math.max(...old.map(score)) + 0.01;
  }).map((e) => e.id);
  var minutes = (ids, n) => Math.round((8 * 60 + ids.reduce((a, id) => a + n * (45 + EX[id].rest * 0.85) + 50, 0)) / 300) * 5;
  var PL = [25, 20, 15, 10, 5, 2.5, 1.25];
  var plates = (kg) => {
    let r = (kg - 20) / 2;
    const o = [];
    for (const p of PL) while (r >= p - 1e-3) {
      o.push(p);
      r -= p;
    }
    return o;
  };
  var warmups = (id, kg) => {
    if (!EX[id].main || !hasKg(id)) return [];
    if (EX[id].type === "bar") {
      const o = kg > 22.5 ? [[20, 10]] : [];
      if (kg >= 32.5) o.push([Math.max(20, Math.floor(kg * 0.7 / 2.5) * 2.5), 5]);
      return o.filter((x, i) => !i || x[0] > o[i - 1][0]);
    }
    const st2 = stepOf(id, kg, null);
    return [[Math.max(st2, Math.round(kg * 0.5 / st2) * st2), 10]];
  };
  var foodId = (i) => i.id || OLD[i.n];
  var totals = (x) => (x?.items || []).reduce((a, i) => [a[0] + i.p, a[1] + i.k], [0, 0]).map((v) => Math.round(v));
  var waterOf = (x) => x?.ml ?? (x?.water || 0) * 250;
  var TRAIN_WATER = 500;
  var makeItem = (id, m, q, t) => {
    const f2 = FOOD[id];
    return { m, id, q, n: f2.n[0], p: r1(f2.p * q), k: Math.round(f2.k * q), t };
  };
  var mean = (body, a, b) => {
    const v = Object.values(body).filter((x) => x.kg && x.date >= a && x.date <= b).map((x) => x.kg);
    return { n: v.length, v: v.reduce((s, x) => s + x, 0) / (v.length || 1) };
  };
  var weighNext = (body, cfg2, t = today()) => {
    const l = Object.values(body).filter((x) => x.kg).map((x) => x.date).sort().at(-1);
    if (!l) return t;
    if (cfg2.weigh === "d") return l >= t ? add(t, 1) : t;
    if (cfg2.weigh === "2") {
      const n = add(l, 3);
      return n < t ? t : n;
    }
    let d = add(l, 1);
    while (D(d).getDay() !== cfg2.wday) d = add(d, 1);
    return d < t ? t : d;
  };
  var advice = (body, cfg2, t = today()) => {
    if (cfg2.adj && diff(cfg2.adj, t) < 14) return null;
    const w2 = cfg2.weigh === "w", a = mean(body, add(t, w2 ? -13 : -6), t), b = mean(body, add(t, w2 ? -27 : -20), add(t, -14));
    if (a.n < 2 || b.n < 2) return null;
    const g2 = a.v - b.v;
    return cfg2.goal > a.v && g2 < 0.2 ? { k: 150, g: g2 } : g2 > 1.4 ? { k: -150, g: g2 } : null;
  };
  var streak = (ws, cfg2, t = today()) => {
    const need = Math.min(2, cfg2.wdays.length), c2 = (m2) => ws.filter((w2) => w2.date >= m2 && w2.date <= add(m2, 6)).length;
    let m = monday(t), n = c2(m) >= need ? 1 : 0;
    while (c2(m = add(m, -7)) >= need) n++;
    return n;
  };

  // ../../app/js/ui.js
  var $ = (id) => document.getElementById(id);
  var L = { i: ls.get("lang") === "ru" ? 1 : 0 };
  var T = (kk, ru) => L.i ? ru : kk;
  var tt = (a) => Array.isArray(a) ? a[L.i] : a;
  var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c2) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c2]);
  var NB = " ";
  var f = (n, d = 2) => {
    const m = 10 ** d, [a, b] = String(Math.round((+n || 0) * m) / m).split(".");
    return a.replace(/\B(?=(\d{3})+$)/g, NB) + (b ? "," + b : "");
  };
  var sg = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + f(Math.abs(n));
  var kgs = (n) => f(n) + NB + T("кг", "кг");
  var MON = [["қаңтар", "января"], ["ақпан", "февраля"], ["наурыз", "марта"], ["сәуір", "апреля"], ["мамыр", "мая"], ["маусым", "июня"], ["шілде", "июля"], ["тамыз", "августа"], ["қыркүйек", "сентября"], ["қазан", "октября"], ["қараша", "ноября"], ["желтоқсан", "декабря"]];
  var MONT = [["Қаңтар", "Январь"], ["Ақпан", "Февраль"], ["Наурыз", "Март"], ["Сәуір", "Апрель"], ["Мамыр", "Май"], ["Маусым", "Июнь"], ["Шілде", "Июль"], ["Тамыз", "Август"], ["Қыркүйек", "Сентябрь"], ["Қазан", "Октябрь"], ["Қараша", "Ноябрь"], ["Желтоқсан", "Декабрь"]];
  var WD = [["жексенбі", "воскресенье"], ["дүйсенбі", "понедельник"], ["сейсенбі", "вторник"], ["сәрсенбі", "среда"], ["бейсенбі", "четверг"], ["жұма", "пятница"], ["сенбі", "суббота"]];
  var WDS = [["Жс", "Вс"], ["Дс", "Пн"], ["Сс", "Вт"], ["Ср", "Ср"], ["Бс", "Чт"], ["Жм", "Пт"], ["Сб", "Сб"]];
  var wd = (s) => tt(WD[D(s).getDay()]);
  var wd2 = (n) => tt(WDS[n]);
  var monT = (y, m) => tt(MONT[m]) + " " + y;
  var nice = (s) => D(s).getDate() + NB + tt(MON[D(s).getMonth()]);
  var MS = [["қаң", "янв"], ["ақп", "фев"], ["нау", "мар"], ["сәу", "апр"], ["мам", "мая"], ["мау", "июн"], ["шіл", "июл"], ["там", "авг"], ["қыр", "сен"], ["қаз", "окт"], ["қар", "ноя"], ["жел", "дек"]];
  var nice2 = (s) => D(s).getDate() + NB + tt(MS[D(s).getMonth()]);
  var rel = (s) => {
    const n = diff(today(), s);
    return n === 0 ? T("бүгін", "сегодня") : n === 1 ? T("ертең", "завтра") : n === -1 ? T("кеше", "вчера") : wd(s) + ", " + nice(s);
  };
  var cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  var hm = () => {
    const n = /* @__PURE__ */ new Date();
    return String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0");
  };
  var mmss = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  var pl = (n, kk, ru) => {
    const a = Math.abs(n) % 100, b = a % 10;
    return f(n) + NB + (L.i ? ru[a > 10 && a < 20 ? 2 : b === 1 ? 0 : b > 1 && b < 5 ? 1 : 2] : kk);
  };
  var P = {
    home: '<path d="M4 11.2 12 4.6l8 6.6V19a1.2 1.2 0 0 1-1.2 1.2h-4.1v-5.4H9.3v5.4H5.2A1.2 1.2 0 0 1 4 19z"/>',
    gym: '<path d="M2.8 10v4M6.4 6.6v10.8M17.6 6.6v10.8M21.2 10v4M6.4 12h11.2"/>',
    food: '<path d="M3.6 11.4h16.8a8.4 8.4 0 0 1-5 7.6v1.2H8.6V19a8.4 8.4 0 0 1-5-7.6z"/><path d="M9 8c0-1.7 1.5-1.7 1.5-3.4M13.6 8c0-1.7 1.5-1.7 1.5-3.4"/>',
    grow: '<path d="M3.6 17.6 9.4 11l4.2 4 6.6-8"/><path d="M15.2 6.8h5.2V12"/>',
    gear: '<path d="M4 7.2h7.4M18.6 7.2H20M4 16.8h1.4M12.6 16.8H20"/><circle cx="15" cy="7.2" r="2.7"/><circle cx="9" cy="16.8" r="2.7"/>',
    play: '<path d="M8 5.4v13.2L19 12z" fill="currentColor"/>',
    pause: '<path d="M8.4 6v12M15.6 6v12" stroke-width="3.4"/>',
    ok: '<path d="m5 12.6 4.6 4.6L19.2 7.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    l: '<path d="m14.6 5.4-6.6 6.6 6.6 6.6"/>',
    r: '<path d="m9.4 5.4 6.6 6.6-6.6 6.6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    drop: '<path d="M12 3.6c3.6 4.2 5.8 7 5.8 10.3a5.8 5.8 0 0 1-11.6 0c0-3.3 2.2-6.1 5.8-10.3z"/>',
    moon: '<path d="M19.6 14.4A8 8 0 0 1 9.6 4.4a8 8 0 1 0 10 10z"/>',
    bolt: '<path d="M13 3.4 5.6 13.6h5.6L10.6 20.6 18.4 10h-5.8z"/>',
    flame: '<path d="M12.6 3.4c.8 3.4 5.2 5.4 5.2 10.4a5.8 5.8 0 0 1-11.6 0c0-2.4 1.4-4 2.4-5.4.6.8 1 1.6 1.6 2.4 1.6-1.8 2.6-4 2.4-7.4z"/>',
    egg: '<path d="M12 3.8c3.4 0 6 5 6 9.2a6 6 0 0 1-12 0c0-4.2 2.6-9.2 6-9.2z"/>',
    scale: '<rect x="3.8" y="4.2" width="16.4" height="15.8" rx="4"/><path d="M8 9.4a5.6 5.6 0 0 1 8 0l-2.4 2.8h-3.2z"/>',
    clock: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.4V12l3 2.2"/>',
    swap: '<path d="M4.4 8.6h13.4M14.4 5l3.6 3.6-3.6 3.6M19.6 15.8H6.2M9.6 12.2 6 15.8l3.6 3.6"/>',
    pain: '<path d="M12 4.2 21 19.4H3z"/><path d="M12 10v4.2M12 16.8v.1"/>',
    bin: '<path d="M5 7h14M9.6 7V4.8h4.8V7M7 7l.8 12.4h8.4L17 7"/>',
    pen: '<path d="M5 19l.8-4L15.6 5.2a1.8 1.8 0 0 1 2.6 0l.6.6a1.8 1.8 0 0 1 0 2.6L9 18.2z"/>',
    vid: '<rect x="3" y="6" width="12.6" height="12" rx="3"/><path d="m15.6 10.6 5.4-3v8.8l-5.4-3z"/>',
    cube: '<path d="m12 3.6 7.4 4.2v8.4L12 20.4l-7.4-4.2V7.800z"/><path d="M4.800 8 12 12l7.200-4M12 12v8.200"/>',
    undo: '<path d="M8.600 5 4.600 9l4 4"/><path d="M4.800 9h9a5.200 5.200 0 0 1 0 10.400H9"/>',
    info: '<circle cx="12" cy="12" r="8.400"/><path d="M12 11v5M12 7.900v.1"/>',
    cup: '<path d="M7.400 4.400h9.200v5.200a4.600 4.600 0 0 1-9.200 0zM7.400 6H4.200c0 3 1.400 4.600 3.600 4.600M16.600 6h3.200c0 3-1.400 4.600-3.600 4.600M12 14.200v3.200M8.600 20h6.800"/>',
    cal: '<rect x="3.800" y="5.200" width="16.400" height="15" rx="3.600"/><path d="M3.800 10h16.400M8.400 3.200v3.600M15.600 3.200v3.600"/>',
    rul: '<path d="M4 15.600 15.600 4 20 8.400 8.400 20z"/><path d="m7.600 12 2 2M10.400 9.200l2 2M13.200 6.400l2 2"/>',
    user: '<circle cx="12" cy="8.200" r="3.900"/><path d="M4.800 20c.6-4 3.400-6 7.200-6s6.600 2 7.200 6"/>',
    copy: '<rect x="8.600" y="8.600" width="11.600" height="11.600" rx="3"/><path d="M15.400 8.600V6.800a3 3 0 0 0-3-3H6.800a3 3 0 0 0-3 3v5.600a3 3 0 0 0 3 3h1.800"/>',
    snd: '<path d="M4.200 9.600v4.800h3.200l4.400 3.800V5.800L7.400 9.600z"/><path d="M15.400 9a4.200 4.200 0 0 1 0 6M17.800 6.600a7.600 7.600 0 0 1 0 10.800"/>',
    share: '<path d="M12 14.600V3.800M8.200 7.200 12 3.400l3.800 3.800"/><path d="M8 10.600H6.200v9.200h11.600v-9.200H16"/>',
    add: '<rect x="4" y="4" width="16" height="16" rx="4.400"/><path d="M12 8.400v7.200M8.400 12h7.200"/>',
    slow: '<path d="M4.600 17a8.400 8.400 0 1 1 14.800 0"/><path d="m12 13.600-3.600-3"/>',
    lang: '<circle cx="12" cy="12" r="8.400"/><path d="M3.800 12h16.400M12 3.600c5 5 5 11.800 0 16.800M12 3.600c-5 5-5 11.800 0 16.800"/>',
    star: '<path d="m12 3.8 2.500 5.200 5.700.800-4.100 4 1 5.700L12 16.800l-5.100 2.700 1-5.700-4.100-4 5.700-.800z"/>',
    glass: '<path d="M6.400 4.400h11.200l-1.300 15.200H7.700z"/><path d="M7 10.200h10"/>',
    bowl: '<path d="M4 9.400h16c0 4.800-3.200 8.400-8 8.400S4 14.200 4 9.400z"/><path d="M9 20h6"/>',
    bottle: '<path d="M10 3.400h4v3l1.800 2.400v11.400H8.200V8.800L10 6.400z"/><path d="M8.200 12.400h7.600"/>',
    leaf: '<path d="M5 19C4 10 9 4.600 19.400 4.600 19.400 15 14 20 5 19z"/><path d="M5 19c3-5 6-7.600 9.600-9.600"/>',
    srch: '<circle cx="10.800" cy="10.800" r="6.400"/><path d="m15.600 15.600 4.600 4.600"/>'
  };
  var ic = (n, s = 24, w2 = 2.1) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
  var logo = (s) => `<img src="img/icon/mark.png" width="${s}" height="${s}" alt="" style="border-radius:${Math.round(s * 0.28)}px">`;
  var sw = (a, on, label, v = "") => `<button class="sw" data-a="${a}" data-v="${v}" aria-pressed="${!!on}" aria-label="${label}"><i></i></button>`;
  var seg = (a, list, cur2, cls = "", label = "") => `<div class="seg ${cls}" role="group" aria-label="${label}">${list.map(([v, n, al]) => `<button data-a="${a}" data-v="${v}" class="${String(v) === String(cur2) ? "on" : ""}" aria-pressed="${String(v) === String(cur2)}"${al ? ` aria-label="${al}"` : ""}>${n}</button>`).join("")}</div>`;
  var bar = (v, m, cls = "") => `<div class="sl ${cls}" style="--p:${m ? Math.min(100, Math.max(0, v / m * 100)).toFixed(1) : 0}%"><i></i></div>`;
  var same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || a.dataset?.k === b.dataset?.k && (a.nodeName !== "CANVAS" || a.dataset.film === b.dataset.film) && (a.nodeName !== "IFRAME" || a.src === b.src));
  var morph = (a, b) => {
    if (!same(a, b)) {
      a.replaceWith(b);
      return;
    }
    if (a.nodeType !== 1) {
      if (a.data !== b.data) a.data = b.data;
      return;
    }
    if (a.nodeName === "CANVAS" || a.nodeName === "IFRAME") return;
    for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
    for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
    if (/INPUT|TEXTAREA|SELECT/.test(a.nodeName)) {
      if (a !== document.activeElement && !("keep" in a.dataset) && a.value !== b.value) a.value = b.value;
      if (a.nodeName !== "SELECT") return;
    }
    const x = [...a.childNodes], y = [...b.childNodes];
    y.forEach((n, i) => x[i] ? morph(x[i], n) : a.append(n));
    x.slice(y.length).forEach((n) => n.remove());
  };
  var mount = (el, parts) => {
    const cur2 = [...el.children], b = document.createElement("template");
    parts = parts.filter((p) => p && p[1]);
    const c2 = el._c || {}, n = {};
    parts.forEach(([k, html], i) => {
      n[k] = html;
      let d = cur2[i];
      if (d && d.dataset.k === k) {
        if (c2[k] !== html) {
          b.innerHTML = `<div data-k="${k}">${html}</div>`;
          morph(d, b.content.firstElementChild);
        }
        return;
      }
      const old = cur2.find((x, j) => j > i && x.dataset.k === k);
      if (old) {
        cur2.splice(cur2.indexOf(old), 1);
        cur2.splice(i, 0, old);
        el.insertBefore(old, el.children[i] || null);
        if (c2[k] !== html) {
          b.innerHTML = `<div data-k="${k}">${html}</div>`;
          morph(old, b.content.firstElementChild);
        }
        return;
      }
      d = document.createElement("div");
      d.dataset.k = k;
      d.innerHTML = html;
      el.insertBefore(d, el.children[i] || null);
      cur2.splice(i, 0, d);
    });
    while (el.children.length > parts.length) el.lastElementChild.remove();
    el._c = n;
  };
  var tm = 0;
  var toast = (msg, act2) => {
    const e = $("toast"), s = $("sheet");
    (s.open ? s : document.body).append(e);
    e.innerHTML = `<span class="r sb"><span>${esc(msg)}</span>${act2 ? `<button class="mini" data-a="${act2[0]}" data-v="${act2[2] ?? ""}" style="background:#2a2928;color:#fff">${act2[1]}</button>` : ""}</span>`;
    e.hidden = true;
    void e.offsetWidth;
    e.hidden = false;
    clearTimeout(tm);
    tm = setTimeout(() => e.hidden = true, act2 ? 5200 : 2600);
  };
  var hideToast = () => {
    $("toast").hidden = true;
  };
  var hl;
  var hap = () => {
    try {
      if (navigator.vibrate) {
        navigator.vibrate(14);
        return;
      }
      if (!hl) {
        hl = document.createElement("label");
        hl.style.display = "none";
        hl.innerHTML = '<input type="checkbox" switch>';
        document.head.append(hl);
      }
      hl.click();
    } catch (e) {
    }
  };
  var ac;
  var audio = () => {
    try {
      if (navigator.audioSession) navigator.audioSession.type = "ambient";
      ac ??= new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state !== "running") ac.resume();
    } catch (e) {
    }
  };
  var beep = (fr = 880, n = 1) => {
    try {
      for (let i = 0; i < n; i++) {
        const o = ac.createOscillator(), g2 = ac.createGain(), t = ac.currentTime + i * 0.22;
        o.connect(g2).connect(ac.destination);
        o.frequency.value = fr;
        g2.gain.setValueAtTime(1e-4, t);
        g2.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
        g2.gain.exponentialRampToValueAtTime(1e-4, t + 0.19);
        o.start(t);
        o.stop(t + 0.2);
      }
    } catch (e) {
    }
  };
  var countUp = (root) => root.querySelectorAll("[data-n]").forEach((e) => {
    const to = +e.dataset.n, d = +(e.dataset.d || 0), t0 = performance.now();
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const s = (t) => {
      const q = Math.min(1, (t - t0) / 900);
      e.textContent = f(to * (1 - (1 - q) ** 3), d);
      if (q < 1) requestAnimationFrame(s);
    };
    requestAnimationFrame(s);
  });
  var confetti = () => {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const c2 = document.createElement("canvas"), r = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, x = c2.getContext("2d"), C = ["#de452b", "#ffffff", "#a9a5a1", "#ff7d63"];
    c2.width = W * r;
    c2.height = H * r;
    c2.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40";
    document.body.append(c2);
    x.scale(r, r);
    const P2 = Array.from({ length: 90 }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, v = 5 + Math.random() * 8;
      return { x: W / 2 + (Math.random() - 0.5) * 80, y: H * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 5 + Math.random() * 5, h: 9 + Math.random() * 8, a: Math.random() * 6, s: (Math.random() - 0.5) * 0.3, c: C[i % 4] };
    });
    let n = 0;
    const step2 = () => {
      x.clearRect(0, 0, W, H);
      for (const p of P2) {
        p.vy += 0.22;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.a += p.s;
        x.save();
        x.globalAlpha = Math.max(0, 1 - n / 130);
        x.translate(p.x, p.y);
        x.rotate(p.a);
        x.fillStyle = p.c;
        x.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.a * 1.7)), p.w, p.h * Math.abs(Math.cos(p.a * 1.7)) + 1);
        x.restore();
      }
      if (++n < 130) requestAnimationFrame(step2);
      else c2.remove();
    };
    requestAnimationFrame(step2);
  };

  // ../../app/js/state.js
  var PWA = !inClaude();
  var A = { tab: "home", draft: ls.get("draft"), result: null, rest: null, hold: null, vid: PWA && (ls.get("vid") ?? true), rate: null, calM: 0, kind: null, cat: "f", meal: null, fday: null, q: "", pick: null, ask: "", sheet: null, ob: null, run: false, lastMl: 0, oi: null, sh: null, code: "", undo: null, install: false, off: "" };
  var sd = () => ls.set("draft", A.draft);
  var vidOn = (id) => PWA && A.vid && !!EX[id].yt && navigator.onLine !== false;
  var cc = null;
  var cw = null;
  var cg = {};
  var fresh = () => {
    cc = cw = null;
    cg = {};
  };
  var works = () => cw ??= Object.entries(S.workouts).filter(([, w2]) => w2?.date && Array.isArray(w2.ex)).map(([id, w2]) => ({ ...w2, id, ex: w2.ex.filter((e) => EX[e.id] && Array.isArray(e.reps)) })).sort((a, b) => a.date === b.date ? a.id < b.id ? -1 : 1 : a.date < b.date ? -1 : 1);
  var bodies = () => Object.values(S.body).filter((b) => b?.date).sort((a, b) => a.date < b.date ? -1 : 1);
  var lastKg = () => bodies().filter((b) => b.kg).at(-1);
  var cfg = () => cc ??= makeCfg(S.app.settings, S.app.profile, lastKg()?.kg);
  var kgNow = () => lastKg()?.kg ?? cfg().p.kg0;
  var day = (d) => S.days[d] || {};
  var goal = (id) => cg[id] ??= goalOf(id, works(), cfg());
  var plan = () => cg["*"] ??= upcoming(works(), cfg(), add(today(), 400));
  var firstRun = () => ok() && !S.app.profile;
  var late = () => {
    toast(T("Деректер әлі жүктелмеді. Интернетті тексер.", "Данные ещё не загрузились. Проверь интернет."));
    return false;
  };
  var w = (c2, id, v) => ok() ? write(c2, id, v) : late();
  var saveDay = (d, ch) => w("days", d, { ...day(d), date: d, ...ch });
  var saveCfg = (ch) => w("app", "settings", { ...S.app.settings, date: today(), ...ch });
  var saveProfile = (ch) => w("app", "profile", { ...S.app.profile, date: today(), ...ch });
  var saveBody = (d, ch) => w("body", d, { ...S.body[d], date: d, ...ch });
  var saveWork = (id, v) => w("workouts", id, v);
  var dropCfg = (...k) => {
    const s = { ...S.app.settings, date: today() };
    k.forEach((x) => delete s[x]);
    return w("app", "settings", s);
  };
  var isTrain = (d) => works().some((x) => x.date === d) || !!plan()[d];
  var auto = () => S.app.settings?.waterMl == null && S.app.settings?.water == null;
  var waterGoal = (d) => cfg().waterMl + (auto() && isTrain(d) ? TRAIN_WATER : 0);
  var setMl = (d, ml2) => {
    ml2 = Math.max(0, Math.min(9e3, Math.round(ml2)));
    return saveDay(d, { ml: ml2, water: Math.round(ml2 / 250) });
  };
  var liters = (ml2) => cfg().unit === "g" ? f(ml2 / 250, 1) : f(ml2 / 1e3, 2);
  var lunit = () => cfg().unit === "g" ? T("стақан", "стак.") : "л";
  var goals = (d) => {
    const c2 = cfg(), x = day(d), [p, k] = totals(x), a = [
      { k: "p", i: "egg", n: T("Ақуыз", "Белок"), v: p, m: c2.protein, left: (v) => f(v) + " " + T("г", "г") },
      { k: "k", i: "flame", n: T("Калория", "Калории"), v: k, m: c2.kcal, left: (v) => f(v) + " " + T("ккал", "ккал") },
      { k: "w", i: "drop", n: T("Су", "Вода"), v: waterOf(x), m: waterGoal(d), left: (v) => liters(v) + " " + lunit() },
      { k: "s", i: "moon", n: T("Ұйқы", "Сон"), v: x.sleep || 0, m: 7.5, left: (v) => f(v, 1) + " " + T("сағ", "ч") }
    ];
    if (c2.creOn) a.push({ k: "c", i: "bolt", n: T("Креатин", "Креатин"), v: x.cre ? c2.creG : 0, m: c2.creG, left: (v) => f(v) + " " + T("г", "г") });
    return a;
  };
  var doneN = (d) => goals(d).filter((g2) => g2.v >= g2.m).length;
  var creLeft = () => {
    const c2 = cfg();
    return c2.creStock ? Math.max(0, c2.creStock - Object.entries(S.days).filter(([d, x]) => x.cre && d >= c2.creFrom).length) : null;
  };
  var mealNow = () => {
    const h = (/* @__PURE__ */ new Date()).getHours();
    return A.meal || (h < 11 ? "b" : h < 15 ? "l" : h < 18 ? "s" : "d");
  };
  var foodOf = (i) => {
    const id = foodId(i), F2 = FOOD[id];
    if (F2) return { id, n: tt(F2.n), img: id, F: F2 };
    const o = cfg().foods.find((x) => x.n === i.n);
    return { id: null, n: i.n, img: i.i || o?.i || null, F: null };
  };
  var amount = (F2, q) => f(F2.a[0] * q, F2.a[0] < 10 ? 2 : 0) + " " + T(F2.a[1], F2.a[2]);
  var addFood = (d, m, id, q = 1) => {
    const it = [...day(d).items || []], i = it.findIndex((x) => x.m === m && x.id === id);
    if (i >= 0) it[i] = { ...makeItem(id, m, Math.round(((it[i].q || 1) + q) * 1e4) / 1e4, it[i].t) };
    else it.push(makeItem(id, m, q, hm()));
    return saveDay(d, { items: it, ...["salad", "apple", "banana"].includes(id) ? { veg: { ...day(d).veg, [m]: true } } : {} });
  };
  var unit = (id) => isSec(id) ? T("сек", "сек") : T("рет", "повт.");
  var load = (id, kg) => isSec(id) ? "" : isBW(id) ? T("өз салмағың", "свой вес") : kgs(kg);
  var target = (g2) => [load(g2.id, g2.kg), g2.n + " × " + g2.reps + (isSec(g2.id) ? " " + T("сек", "сек") : "")].filter(Boolean).join(" · ");
  var badge = (g2) => g2.light ? T("жеңіл апта", "лёгкая неделя") : g2.why === "kg" || g2.why === "down" ? (g2.up > 0 ? "+" : "−") + kgs(Math.abs(g2.up)) : (g2.why === "reps" || g2.why === "sec") && g2.up > 0 ? "+" + g2.up + " " + unit(g2.id) : g2.why === "pain" ? T("абайла", "осторожно") : "";
  var why = (g2) => ({
    first: T("Бастапқы салмақ. Оңай болса, бірінші жаттығудан кейін-ақ өседі.", "Стартовый вес. Если будет легко, он вырастет уже после первой тренировки."),
    kg: T("Өткен жолы бәрін орындадың, енді салмақ өсті.", "В прошлый раз ты выполнил всё, поэтому вес вырос."),
    reps: T("Өткен жолы бәрін орындадың, енді қайталау саны өсті. Жеткілікті болғанда салмақ қосылады.", "В прошлый раз ты выполнил всё, поэтому повторов больше. Потом добавится вес."),
    sec: T("Өткен жолы толық ұстадың, енді уақыты өсті.", "В прошлый раз ты продержался, поэтому время выросло."),
    top: T("Ең жоғары деңгейге жеттің. Осыны ұстап тұр.", "Ты дошёл до верхней цели. Держи этот уровень."),
    limit: T("Өткен жолы шегіңе жеттің, сондықтан салмақ сол күйі қалды.", "В прошлый раз было на пределе, поэтому вес остался."),
    adapt: T("Алғашқы екі аптада буын мен сіңір үйренеді. Салмақ тек «оңай» десең өседі.", "Первые две недели привыкают суставы и связки. Вес растёт, только если тебе легко."),
    part: T("Өткен жолы сәл жетпеді. Осы мақсатты тағы бір рет көр.", "В прошлый раз чуть не хватило. Повтори эту цель."),
    hard: T("Өткен жолы ауыр болды. Тағы көр, қайталанса салмақ азаяды.", "В прошлый раз было тяжело. Попробуй ещё, при повторе вес снизится."),
    down: T("Қатарынан екі рет ауыр болды, сондықтан салмақ азайды.", "Два раза подряд было тяжело, поэтому вес снижен."),
    pain: T("Өткен жолы ауырды. Жеңіл салмақпен баста, ауырса бірден тоқта.", "В прошлый раз болело. Начни с лёгкого, при боли сразу остановись."),
    break: T("Үзілістен кейін салмақ азайтылды. Тез қайтып келесің.", "После перерыва вес снижен. Быстро вернёшься."),
    light: T("Жеңіл апта: дене қалпына келеді. Келесі аптада салмақ қайта өседі.", "Лёгкая неделя: тело восстанавливается. На следующей вес снова пойдёт вверх.")
  })[g2.why] || "";
  var newDraft = (k) => ({ kind: k, i: 0, t0: Date.now(), ex: slot(k, cfg()).map((id) => {
    const g2 = goal(id);
    return { id, kg: g2.kg, goal: g2.reps, n: g2.n, light: g2.light || void 0, pain: false, v: Array(g2.n).fill(g2.reps), d: Array(g2.n).fill(0) };
  }) });
  var editDraft = (x) => ({ id: x.id, date: x.date, kind: x.kind, i: 0, min: x.min, ex: x.ex.map((e) => {
    const L2 = Math.max(e.n, e.reps.length);
    return { ...e, v: Array.from({ length: L2 }, (_, i) => e.reps[i] ?? e.goal), d: Array.from({ length: L2 }, (_, i) => e.reps[i] != null ? 1 : 0) };
  }) });
  if (A.draft && (!PLAN[A.draft.kind] || !A.draft.ex?.every((e) => EX[e.id]))) {
    A.draft = null;
    sd();
  }
  if (A.draft && !A.draft.id) A.draft.t0 ??= Date.now();
  var dayName = (k) => tt(DAY[k]?.n) || T("Жаттығу", "Тренировка");

  // ../../app/js/draw.js
  var WAVE = (a) => `M-92 ${a}${`q11.5-${a} 23 0t23 0`.repeat(5)}V170H-92z`;
  var bottle = (q) => {
    q = Math.max(0, Math.min(1, q || 0));
    const y = 143 - q * 108;
    return `<svg class="bt" viewBox="0 0 92 150" width="92" height="150" role="img" aria-label="${Math.round(q * 100)}%"><defs><clipPath id="btc"><path d="M31 25h30v7c0 9 17 13 17 30v66c0 11-7 17-17 17H31c-10 0-17-6-17-17V62c0-17 17-21 17-30z"/></clipPath></defs><rect x="32" y="5" width="28" height="15" rx="5" fill="var(--ink)"/><g clip-path="url(#btc)"><rect width="92" height="150" fill="#eeedeb"/><g style="transform:translateY(${y.toFixed(1)}px);transition:transform .9s var(--e)"><path class="wv b" d="${WAVE(6)}" fill="#bcd2de"/><path class="wv" d="${WAVE(4)}" fill="#7fa8c0"/></g></g><path d="M26 66v50" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/><path d="M78 74h-8M78 94h-8M78 114h-8" stroke="#0d0d0d" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/></svg>`;
  };
  var cupIc = (i) => ['<path d="M5 9h26c0 9-4.500 15-13 15S5 18 5 9z" fill="#fff"/><path d="M6 13h24c-1 7-5.200 11-12 11S7 20 6 13z" fill="#7fa8c0"/><path d="M13 24.500h10v3H13z" fill="#0d0d0d"/>', '<path d="M9 5h18l-2 22.500H11z" fill="#fff"/><path d="M9.700 12h16.600L25 27.500H11z" fill="#7fa8c0"/>', '<path d="M15 2.500h6v4h-6z" fill="#0d0d0d"/><path d="M15 7.500h6c0 3.500 4 4.500 4 9V26c0 1.800-1 2.800-2.800 2.800h-8.400C12 28.800 11 27.800 11 26v-9.500c0-4.500 4-5.500 4-9z" fill="#fff"/><path d="M11 15.500h14V26c0 1.800-1 2.800-2.800 2.800h-8.400C12 28.800 11 27.800 11 26z" fill="#7fa8c0"/>'][i].replace(/^/, '<svg width="36" height="30" viewBox="0 0 36 30" aria-hidden="true">') + "</svg>";
  var lineChart = (series, { goal: goal2, unit: unit2 = "" } = {}) => {
    const all = series.flatMap((s) => s.p);
    if (!all.length) return "";
    const W = 320, H = 186, L2 = 34, R = 14, t = 26, b = 26, vs = all.map((p) => p[1]).concat(goal2 ?? []);
    let lo = Math.min(...vs), hi = Math.max(...vs);
    if (hi - lo < 2) {
      lo -= 1;
      hi += 1;
    }
    const st2 = [0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100].find((s) => (hi - lo) / s <= 3.2) || 200;
    lo = Math.floor(lo / st2) * st2;
    hi = Math.ceil(hi / st2) * st2;
    const a = all.reduce((x, p) => p[0] < x ? p[0] : x, all[0][0]), z = all.reduce((x, p) => p[0] > x ? p[0] : x, all[0][0]), sp = Math.max(1, diff(a, z)), X = (d) => L2 + diff(a, d) / sp * (W - L2 - R), Y = (v) => t + (hi - v) / (hi - lo) * (H - t - b);
    let g2 = "";
    for (let v = lo; v <= hi + 1e-3; v += st2) g2 += `<line x1="${L2}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L2 - 7}" y="${Y(v) + 4.5}" text-anchor="end">${f(v)}</text>`;
    if (goal2 != null) g2 += `<line x1="${L2}" x2="${W - R}" y1="${Y(goal2)}" y2="${Y(goal2)}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>`;
    const ln = series.filter((s) => s.p.length).map((s) => {
      const pts = s.p.map((p) => [X(p[0]), Y(p[1])]), e = pts.at(-1), v = s.p.at(-1)[1], end2 = e[0] > W - 60;
      return `${s.p.length > 1 ? `<polyline points="${pts.map((p) => p.map((n) => n.toFixed(1)).join()).join(" ")}" fill="none" stroke="${s.dash ? "var(--hot)" : "var(--ink)"}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="1 7"' : ""}/>` : ""}<circle cx="${e[0]}" cy="${e[1]}" r="5.500" fill="${s.dash ? "var(--hot)" : "var(--ink)"}" stroke="#fff" stroke-width="2.500"/><text x="${e[0]}" y="${e[1] - 12}" text-anchor="${end2 ? "end" : "middle"}" style="font-weight:800;font-size:15px;fill:var(--ink)">${f(v, 1)}${unit2 ? " " + unit2 : ""}</text>`;
    }).join("");
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${f(all[0][1], 1)} → ${f(all.at(-1)[1], 1)} ${unit2}">${g2}${ln}<text x="${L2}" y="${H - 4}">${nice(a)}</text>${sp > 1 ? `<text x="${W - R}" y="${H - 4}" text-anchor="end">${nice(z)}</text>` : ""}</svg>`;
  };
  var colChart = (rows) => {
    const W = 320, H = 150, n = rows.length, w2 = W / n, m = Math.max(...rows.map((r) => r[1]), 0.1);
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${rows.map((r) => nice(r[0]) + ": " + f(r[1], 1)).join(", ")}">${rows.map(([d, v], i) => {
      const h = v ? Math.max(6, v / m * 96) : 4, x = i * w2 + 5, y = 122 - h;
      return `<rect x="${x}" y="${y}" width="${w2 - 10}" height="${h}" rx="${Math.min(9, h / 2)}" fill="${v ? i === n - 1 ? "var(--hot)" : "var(--ink)" : "var(--line)"}"/>${v ? `<text x="${x + w2 / 2 - 5}" y="${y - 7}" text-anchor="middle" style="font-weight:700;fill:var(--ink)">${f(v, 1)}</text>` : ""}<text x="${x + w2 / 2 - 5}" y="143" text-anchor="middle">${String(D(d).getDate()).padStart(2, "0")}.${String(D(d).getMonth() + 1).padStart(2, "0")}</text>`;
    }).join("")}</svg>`;
  };
  var PS = { 25: [42, 11, "#de452b"], 20: [42, 10, "#de452b"], 15: [37, 9, "#f4f2ef"], 10: [32, 8, "#f4f2ef"], 5: [25, 7, "#a9a5a1"], 2.5: [19, 6, "#a9a5a1"], 1.25: [14, 5, "#77736f"] };
  var plateSvg = (kg) => {
    let x = 34;
    const p = plates(kg).map((q) => {
      const [h, w2, c2] = PS[q], s = `<rect x="${x}" y="${22 - h / 2}" width="${w2}" height="${h}" rx="2.500" fill="${c2}"/>`;
      x += w2 + 2;
      return s;
    }).join("");
    const W = Math.max(96, x + 22);
    return `<svg viewBox="0 0 ${W} 44" width="${W}" height="44" aria-hidden="true"><rect x="0" y="19.500" width="30" height="5" rx="2" fill="#77736f"/><rect x="${x}" y="18" width="${W - x - 2}" height="8" rx="3" fill="#77736f"/><rect x="27" y="14" width="5" height="16" rx="2" fill="#a9a5a1"/>${p}</svg>`;
  };
  var planBars = (pr, hk) => {
    const v = pr.map((p) => hk ? p.kg : p.reps), lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1, top2 = (i) => i && v[i] > Math.max(...v.slice(0, i));
    return `<div class="pb">${pr.map((p, i) => `<div><b>${f(v[i])}</b><i class="${p.light ? "l" : !i ? "y" : top2(i) ? "u" : ""}" style="height:${(16 + (v[i] - lo) / r * 48).toFixed(0)}px"></i><small>${p.n}×${p.reps}</small></div>`).join("")}</div>`;
  };

  // ../../app/js/views.js
  var { today: today2, add: add2, diff: diff2, D: D2, iso: iso2, monday: monday2 } = logic_exports;
  var TABS = [["home", "home", () => T("Бүгін", "Сегодня")], ["gym", "gym", () => T("Зал", "Зал")], ["food", "food", () => T("Тамақ", "Еда")], ["grow", "grow", () => T("Өсу", "Рост")]];
  var fimg = (o, s = 84) => o.img ? `<img src="img/food/${o.img}.webp" width="${s}" height="${s}" alt="" loading="lazy">` : `<span class="ph" style="width:${Math.round(s * 0.8)}px;height:${Math.round(s * 0.8)}px">${esc(cap(o.n).charAt(0))}</span>`;
  var top = (h, p, right = "") => `<div class="top"><div><h1>${h}</h1>${p ? `<p>${p}</p>` : ""}</div><div class="r" style="gap:8px">${right}</div></div>`;
  var ib = (a, icon, label, v = "") => `<button class="ib" data-a="${a}" data-v="${v}" aria-label="${label}">${icon}</button>`;
  var hero = (big) => {
    const c2 = cfg(), t = today2(), ws = works(), last2 = ws.at(-1), d = A.draft, up = plan(), nx = Object.keys(up)[0], done = !d && last2?.date === t ? last2 : null;
    const k = big ? A.kind || (d ? d.kind : logic_exports.nextKind(ws)) : d ? d.kind : done ? done.kind : logic_exports.nextKind(ws), next = k === logic_exports.nextKind(ws), run2 = d && d.kind === k, ids = run2 ? d.ex.map((e) => e.id) : logic_exports.slot(k, c2), gs = ids.map(goal), n = gs[0].n;
    const fin = done && done.kind === k, ups = gs.filter((g2) => g2.why === "kg").length;
    const tag = run2 ? T("Жүріп жатыр", "Идёт сейчас") : fin ? T("Бүгін орындалды", "Сегодня сделано") : !next ? T("Бағдарламадағы күн", "День программы") : nx === t ? T("Бүгін жаттығу күні", "Сегодня тренировка") : T("Келесі: ", "Следующая: ") + rel(nx);
    const meta = run2 ? [d.ex.filter((e) => e.d.every(Boolean) || e.pain).length + " / " + d.ex.length + " " + T("жаттығу", "упражнений")] : fin ? [done.min && done.min + " " + T("мин", "мин"), f(logic_exports.tons(done) / 1e3, 1) + " " + T("т көтердің", "т поднял")] : [pl(ids.length, "жаттығу", ["упражнение", "упражнения", "упражнений"]), "≈ " + logic_exports.minutes(ids, n) + " " + T("мин", "мин"), gs[0].light ? T("жеңіл апта", "лёгкая неделя") : ups ? T(`${ups} жаттығуда салмақ өсті`, `вес вырос в ${ups}`) : n === 2 && T("2 айналымнан", "по 2 подхода")];
    const note2 = !d && !fin && last2 && diff2(last2.date, t) === 1 && logic_exports.minGap(c2) > 1 ? T("Кеше жаттықтың, бүгін демалған дұрыс.", "Вчера была тренировка, сегодня лучше отдохнуть.") : "";
    const btn = d ? T("Жалғастыру", "Продолжить") + (run2 ? "" : ": " + tt(DAY[d.kind].s)) : fin ? T("Нәтижесі", "Итоги") : nx === t && next ? T("Бастау", "Начать") : T("Қазір бастау", "Начать сейчас");
    return `<div class="c k hero"><img class="pic" src="img/cover/${DAY[k].img}.webp" alt=""><i class="fade"></i><div><span class="tag ${run2 || fin || nx === t && next ? "hot" : ""}">${tag}</span><h1>${dayName(k)}</h1></div><p class="meta">${note2 || meta.filter(Boolean).join(" · ")}</p><div><button class="go" data-a="${fin ? "workopen" : "start"}" data-v="${fin ? done.id : k}">${btn}</button></div></div>`;
  };
  var cell = (d, up, wd3, t) => `${wd3.has(d) ? "y" : up[d] ? "p" : ""} ${d === t ? "t" : ""}`;
  var week = () => {
    const t = today2(), m = monday2(t), up = plan(), w2 = new Set(works().map((x) => x.date)), days = [0, 1, 2, 3, 4, 5, 6].map((i) => add2(m, i)), n = days.filter((d) => w2.has(d)).length, st2 = logic_exports.streak(works(), cfg());
    return `<div class="c"><div class="r sb"><h2>${T("Осы апта", "Эта неделя")}</h2><b>${n} / ${cfg().wdays.length} <span class="mu">${T("жаттығу", "тренировки")}</span></b></div><div class="wk">${days.map((d) => `<button class="wd" data-a="dayopen" data-v="${d}" aria-label="${wd(d)}, ${nice(d)}${w2.has(d) ? ", " + T("жаттықтың", "была тренировка") : up[d] ? ", " + T("жоспарда", "в плане") : ""}"><small>${wd2(D2(d).getDay())}</small><span class="day ${cell(d, up, w2, t)}">${D2(d).getDate()}</span></button>`).join("")}</div>${st2 ? `<p class="mu sm">${T(`Қатарынан ${st2} апта жоспар орындалды.`, `План выполнен недель подряд: ${st2}.`)}</p>` : ""}</div>`;
  };
  var goalsCard = () => {
    const t = today2(), g2 = goals(t), n = doneN(t), need = g2.filter((x) => x.v < x.m);
    return `<div class="c"><div class="r sb"><h2>${T("Бүгінгі мақсат", "Цели на сегодня")}</h2><b class="big" style="font-size:26px">${n} / ${g2.length}</b></div><div class="gl" style="grid-template-columns:repeat(${g2.length},minmax(0,1fr))">${g2.map((x) => `<button data-a="goto" data-v="${x.k}" class="${x.v >= x.m ? "d" : ""}" aria-label="${x.n}: ${Math.round(Math.min(1, x.v / x.m) * 100)}%"><i style="--p:${Math.min(100, x.v / x.m * 100).toFixed(1)}%">${ic(x.v >= x.m ? "ok" : x.i, 26)}</i>${x.n}</button>`).join("")}</div><p class="mu sm">${need.length ? T("Қалғаны: ", "Осталось: ") + need.map((x) => x.n.toLowerCase() + " " + x.left(x.m - x.v).replace(" ", " ")).join(", ") : T("Бүгінгі мақсаттың бәрі орындалды.", "Все цели на сегодня выполнены.")}</p></div>`;
  };
  var waterCard = (d) => {
    const ml2 = logic_exports.waterOf(day(d)), m = waterGoal(d), left = m - ml2;
    return `<div class="c water">${bottle(ml2 / m)}<div><div class="r sb up"><div><h3>${T("Су", "Вода")}</h3><p class="big" style="margin-top:7px">${liters(ml2)}<small> / ${liters(m)} ${lunit()}</small></p></div><button class="ib" style="background:var(--soft)" data-a="wateropen" data-v="${d}" aria-label="${T("Су баптауы", "Настройка воды")}">${ic("gear", 20)}</button></div><p class="mu sm" style="margin:8px 0 11px">${left > 0 ? T("Қалғаны ", "Осталось ") + liters(left) + " " + lunit() : T("Бүгінгі су толық ішілді", "Норма воды выполнена")}${isTrain(d) && m > cfg().waterMl ? T(", жаттығу күні көбірек", ", в день тренировки больше") : ""}</p><div class="cups">${CUPS.map(([q, n], i) => `<button data-a="water" data-v="${q}" data-d="${d}" aria-label="${tt(n)}, ${q} ${T("мл қосу", "мл")}">${cupIc(i)}<span><b>+${q}</b><br>${tt(n)}</span></button>`).join("")}</div>${ml2 ? `<button class="mini un" data-a="water" data-v="-${A.lastMl || 250}" data-d="${d}" aria-label="${T("Кері алу", "Убрать")}: ${A.lastMl || 250} мл">${ic("undo", 18)}−${A.lastMl || 250} мл</button>` : ""}</div></div>`;
  };
  var foodCard = () => {
    const c2 = cfg(), t = today2(), [p, k] = logic_exports.totals(day(t)), it = day(t).items || [];
    return `<div class="c"><div class="r sb"><h2>${T("Тамақ", "Еда")}</h2><button class="mini go" style="min-height:44px!important;border-radius:22px;padding:0 18px;font-size:15px" data-a="tab" data-v="food">${T("Қосу", "Добавить")}</button></div><div class="st"><div><b class="big">${f(p)}<small> / ${f(c2.protein)} ${T("г", "г")}</small></b><p class="mu">${T("ақуыз", "белок")}</p></div><div><b class="big">${f(k)}<small> / ${f(c2.kcal)}</small></b><p class="mu">${T("ккал", "ккал")}</p></div></div><div style="display:grid;gap:7px">${bar(p, c2.protein, "h")}${bar(k, c2.kcal)}</div>${it.length ? `<div class="pics">${it.slice(-7).map((i) => fimg(foodOf(i), 50)).join("")}</div>` : ""}</div>`;
  };
  var weightCard = () => {
    const c2 = cfg(), l = lastKg(), t = today2(), due = logic_exports.weighNext(S.body, c2), a = c2.p.kg0, kg = kgNow(), to = c2.goal, q = to === a ? 1 : (kg - a) / (to - a);
    return `<button class="c tile" data-a="wopen"><span class="r sb"><h3>${T("Салмақ", "Вес")}</h3>${due === t ? `<span class="tag hot">${T("өлшен", "взвесься")}</span>` : ic("scale", 22)}</span><span><b class="big">${f(kg, 1)}<small> ${T("кг", "кг")}</small></b><span class="mu sm" style="display:block;margin:5px 0 9px">${kg >= to && to >= a ? T("мақсатқа жеттің", "цель достигнута") : T("мақсат ", "цель ") + kgs(to)}</span>${bar(Math.max(0.02, q), 1, "h")}</span></button>`;
  };
  var sleepCard = () => {
    const s = day(today2()).sleep || 0, q = Math.min(1, s / 8) * 163;
    return `<button class="c k tile" data-a="sleepopen"><span class="r sb"><h3>${T("Ұйқы", "Сон")}</h3>${ic("moon", 22)}</span><span class="r sb"><span><b class="big">${s ? f(s, 1) : "—"}</b><span class="mu sm" style="display:block;margin-top:5px">${s ? T("сағат", "часов") : T("жазылмаған", "не записан")}</span></span><svg width="62" height="62" viewBox="0 0 62 62" aria-hidden="true"><circle cx="31" cy="31" r="26" fill="none" stroke="#2a2928" stroke-width="8"/><circle cx="31" cy="31" r="26" fill="none" stroke="var(--hot)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${q} 200" transform="rotate(-90 31 31)" ${s ? "" : 'opacity="0"'} style="transition:stroke-dasharray .6s"/></svg></span></button>`;
  };
  var creCard = () => {
    const c2 = cfg(), x = day(today2()), left = creLeft();
    return `<div class="c"><div class="r sb"><h3>${T("Креатин", "Креатин")}</h3><button class="ro" style="width:44px;min-height:44px;margin:-8px -8px -8px 0;background:none" data-a="creopen" aria-label="${T("Креатин баптауы", "Настройка креатина")}">${ic("gear", 20)}</button></div><div class="r sb"><div><b class="big">${f(c2.creG)}<small> ${T("г", "г")}</small></b><p class="mu sm" style="margin-top:5px">${x.cre ? T("ішілді", "принят") : T("ішілмеді", "не принят")}${left != null ? T(`, қоры ${left}`, `, запас ${left}`) : ""}</p></div>${sw("cre", x.cre, T("Креатин ішілді", "Креатин принят"))}</div></div>`;
  };
  var kindCard = () => {
    const ws = works(), best = ["bench", "squat", "rdl", "row"].map((id) => {
      const h = ws.flatMap((w2) => w2.ex.filter((e) => e.id === id && e.reps.length && !e.light));
      return h.length ? { id, kg: Math.max(...h.map((e) => e.kg)) } : null;
    }).filter(Boolean).sort((a, b) => b.kg - a.kg)[0], n = ws.length;
    return `<button class="c k tile" data-a="tab" data-v="grow"><span class="r sb"><h3>${best ? T("Үздік салмақ", "Лучший вес") : T("Жаттығу", "Тренировки")}</h3>${ic("cup", 22)}</span><span><b class="big">${best ? f(best.kg) : n}<small> ${best ? T("кг", "кг") : ""}</small></b><span class="mu sm" style="display:block;margin-top:5px">${best ? tt(EX[best.id].n) : T("барлығы жасалды", "всего сделано")}</span></span></button>`;
  };
  var adviceCard = () => {
    const c2 = cfg(), a = logic_exports.advice(S.body, c2), kg = lastKg();
    if (kg && c2.goal > c2.p.kg0 && kg.kg >= c2.goal) return `<div class="c k"><h2>${kgs(c2.goal)}: ${T("мақсатқа жеттің", "цель достигнута")}</h2><p class="mu">${T("Келесі мақсатты қой, калория соған қарай есептеледі.", "Поставь следующую цель, калории пересчитаются.")}</p><button class="go wide" data-a="goalup" data-v="${c2.goal + 3}">${T("Жаңа мақсат: ", "Новая цель: ")}${kgs(c2.goal + 3)}</button></div>`;
    if (!a) return "";
    return `<div class="c k"><h2>${a.k > 0 ? T("Калорияны көбейтейік", "Добавим калорий") : T("Калорияны азайтайық", "Уберём немного калорий")}</h2><p class="mu">${a.k > 0 ? T(`Екі аптада орташа салмағың өспеді (${sg(Math.round(a.g * 10) / 10)} кг).`, `За две недели средний вес не вырос (${sg(Math.round(a.g * 10) / 10)} кг).`) : T(`Екі аптада +${f(a.g, 1)} кг: тым тез. Креатинді жаңа бастасаң, бұл су болуы мүмкін.`, `За две недели +${f(a.g, 1)} кг: слишком быстро. Если недавно начал креатин, это может быть вода.`)}</p><button class="go wide" data-a="adj" data-v="${a.k}">${T("Күніне ", "Поставить ")}${f(c2.kcal + a.k)} ${T("ккал қою", "ккал в день")}</button></div>`;
  };
  var installCard = () => A.install ? `<div class="c k r sb"><div><h3>${T("Басты экранға қос", "Добавь на экран «Домой»")}</h3><p class="mu sm" style="margin-top:4px">${T("Сонда бөлек қосымша болып ашылады.", "Будет открываться как отдельное приложение.")}</p></div><button class="go" data-a="installopen">${T("Қалай?", "Как?")}</button></div>` : "";
  var home = () => {
    const t = today2(), c2 = cfg();
    return [
      ["top", top(T("Мирас-тренер", "Мирас-тренер"), cap(wd(t)) + ", " + nice(t), ib("lang", L.i ? "ҚАЗ" : "РУС", L.i ? "Қазақ тіліне ауысу" : "Переключить на русский") + ib("tab", ic("gear"), T("Баптау", "Настройки"), "set"))],
      ["ins", installCard()],
      ["hero", hero()],
      ["adv", adviceCard()],
      ["goals", goalsCard()],
      ["week", week()],
      ["water", waterCard(t)],
      ["food", foodCard()],
      ["d1", `<div class="duo">${weightCard()}${sleepCard()}</div>`],
      ["d2", `<div class="duo">${c2.creOn ? creCard() : ""}${kindCard()}</div>`]
    ];
  };
  var exRow = (id, extra = "") => {
    const g2 = goal(id), b = badge(g2);
    return `<li><button class="ex" data-a="exopen" data-v="${id}"><img src="img/ex/${id}-t.webp" width="88" height="66" alt="" loading="lazy"><span class="f1"><b>${tt(EX[id].n)}</b><span class="mu sm" style="margin-top:4px">${target(g2)}</span></span>${b ? `<span class="tag ${g2.why === "kg" || g2.why === "reps" || g2.why === "sec" ? "hot" : ""}">${b}</span>` : ic("r", 20)}</button>${extra}</li>`;
  };
  var calCard = () => {
    const t = today2(), now = D2(t), first = new Date(now.getFullYear(), now.getMonth() + A.calM, 1), y = first.getFullYear(), m = first.getMonth(), pre = (first.getDay() + 6) % 7, len = new Date(y, m + 1, 0).getDate(), w2 = new Set(works().map((x) => x.date)), up = plan(), nx = Object.keys(up)[0];
    return `<div class="c"><div class="r sb"><button class="ro" data-a="cal" data-v="-1" aria-label="${T("Алдыңғы ай", "Предыдущий месяц")}">${ic("l", 22)}</button><h2>${monT(y, m)}</h2><button class="ro" data-a="cal" data-v="1" aria-label="${T("Келесі ай", "Следующий месяц")}">${ic("r", 22)}</button></div><div class="wk">${[1, 2, 3, 4, 5, 6, 0].map((q) => `<small>${wd2(q)}</small>`).join("")}${"<span></span>".repeat(pre)}${Array.from({ length: len }, (_, i) => {
      const d = iso2(new Date(y, m, i + 1));
      return `<button class="day ${cell(d, up, w2, t)}" data-a="dayopen" data-v="${d}" aria-label="${nice(d)}">${i + 1}</button>`;
    }).join("")}</div><div class="leg"><span><i style="background:var(--hot)"></i>${T("жаттықтың", "сделано")}</span><span><i style="box-shadow:inset 0 0 0 2px var(--hot)"></i>${T("жоспарда", "в плане")}</span><span><i style="background:var(--ink)"></i>${T("бүгін", "сегодня")}</span></div>${nx ? `<p class="sm">${T("Келесі жаттығу: ", "Следующая тренировка: ")}<b>${rel(nx)}</b>, ${tt(DAY[up[nx]].s).toLowerCase()}. <span class="mu">${T("Өткізіп алсаң, жоспар өзі жылжиды.", "Если пропустишь, план сдвинется сам.")}</span></p>` : ""}</div>`;
  };
  var planCard = (ids) => {
    const c2 = cfg(), ws = works(), rows = ids.map((id) => [id, logic_exports.project(id, ws, c2, 8)]), h = rows[0][1];
    return `<div class="c"><h2>${T("Салмақ жоспары", "План по весам")}</h2><div class="pt" tabindex="0" role="region" aria-label="${T("Салмақ жоспары", "План по весам")}"><table><thead><tr><th></th>${h.map((p, i) => `<th class="${p.light ? "l" : ""}">${i ? nice2(p.d) : p.d === today2() ? T("бүгін", "сегодня") : nice2(p.d)}</th>`).join("")}</tr></thead><tbody>${rows.map(([id, r]) => `<tr><th scope="row"><button data-a="exopen" data-v="${id}">${tt(SN[id])}</button></th>${r.map((p, i) => {
      const hk = logic_exports.hasKg(id), v = hk ? p.kg : p.reps, m = Math.max(0, ...r.slice(0, i).map((q) => hk ? q.kg : q.reps));
      return `<td class="${p.light ? "l" : i && v > m ? "u" : ""}"><b>${f(v)}</b><small>${hk ? p.n + "×" + p.reps : p.n + "× " + unit(id)}</small></td>`;
    }).join("")}</tr>`).join("")}</tbody></table></div><p class="mu sm">${T("Кг және айналым × рет. Қызыл: салмақ өсетін күн, жолақ: жеңіл апта. Әр жаттығудан кейін кесте өзі қайта есептеледі.", "Кг и подходы × повторы. Красный: вес растёт, полоска: лёгкая неделя. После каждой тренировки план пересчитывается сам.")}</p></div>`;
  };
  var histRow = (w2) => `<li><button class="ex" data-a="workopen" data-v="${esc(w2.id)}"><span class="f1"><b>${dayName(w2.kind)}</b><span class="mu sm" style="margin-top:3px">${nice(w2.date)}${w2.min ? " · " + w2.min + " " + T("мин", "мин") : ""} · ${f(logic_exports.tons(w2) / 1e3, 1)} т</span></span>${ic("r", 20)}</button></li>`;
  var gym = () => {
    const c2 = cfg(), ws = works(), k = A.kind || A.draft?.kind || logic_exports.nextKind(ws), wk = logic_exports.weekNo(ws[0]?.date, today2()), ids = logic_exports.slot(k, c2);
    return [
      ["top", top(T("Зал", "Зал"), ws.length ? T(`${wk}-апта`, `${wk}-я неделя`) + (logic_exports.isLight(wk) ? T(", жеңіл апта", ", лёгкая неделя") : wk < 3 ? T(", бейімделу кезеңі", ", период адаптации") : "") : T("Бағдарлама дайын, бастай бер", "Программа готова, можно начинать"))],
      ["kinds", seg("kind", Object.keys(DAY).map((q) => [q, tt(DAY[q].s), tt(DAY[q].n)]), k, "wh", T("Жаттығу күні", "День тренировки"))],
      ["hero", hero(true)],
      ["list", `<div class="c"><h2>${T("Жаттығулар", "Упражнения")}</h2><ul class="li">${ids.map((id) => exRow(id)).join("")}</ul></div>`],
      ["plan", planCard(ids)],
      ["cal", calCard()],
      ["rule", `<div class="c k"><h2>${T("Салмақ қалай өседі", "Как растёт вес")}</h2><ul class="li">${[["ok", T("Бәрін орындасаң, келесі жолы салмақ немесе қайталау саны өседі.", "Выполнил всё: в следующий раз больше вес или повторы.")], ["clock", T("Алғашқы 2 апта 2 айналымнан, сосын 3 айналым.", "Первые 2 недели по 2 подхода, потом по 3.")], ["down", T("Қатарынан екі рет ауыр болса, салмақ 10% азаяды.", "Два раза подряд тяжело: вес минус 10%.")], ["moon", T("Әр 8-апта жеңіл: дене қалпына келеді.", "Каждая 8-я неделя лёгкая: тело восстанавливается.")]].map(([i, x]) => `<li class="r">${ic(i, 22)}<span>${x}</span></li>`).join("")}</ul></div>`],
      ["hist", `<div class="c"><h2>${T("Өткен жаттығулар", "Прошлые тренировки")}</h2>${ws.length ? `<ul class="li">${ws.slice().reverse().slice(0, A.all ? 100 : 5).map(histRow).join("")}</ul>${ws.length > 5 && !A.all ? `<button class="wide" data-a="all">${T("Бәрін көрсету", "Показать все")} (${ws.length})</button>` : ""}` : `<p class="mu">${T("Алғашқы жаттығудан кейін осында шығады.", "Появятся здесь после первой тренировки.")}</p>`}</div>`]
    ];
  };
  var fdCard = (o, sub, a, v, q) => `<button data-a="${a}" data-v="${esc(v)}">${fimg(o)}<span>${esc(o.n)}</span><small>${sub}</small>${q ? `<span class="q">${q}</span>` : ""}</button>`;
  var food = () => {
    const c2 = cfg(), t = today2(), d = A.fday || t, x = day(d), [p, k] = logic_exports.totals(x), m = mealNow(), it = x.items || [], mine = it.map((i, n) => [i, n]).filter(([i]) => i.m === m), pv = (day(add2(d, -1)).items || []).filter((i) => i.m === m);
    const cnt = {};
    for (let n = 0; n < 45; n++) for (const i of day(add2(t, -n)).items || []) {
      const id = logic_exports.foodId(i) || "x:" + i.n;
      cnt[id] = (cnt[id] || 0) + 1;
    }
    const own = c2.foods.map((o, i) => ["x:" + i, { n: o.n, img: o.i }, `${f(o.p)} ${T("г", "г")} · ${f(o.k)} ${T("ккал", "ккал")}`, "x:" + o.n]), all = Object.entries(FOOD).map(([id, F2]) => [id, { n: tt(F2.n), img: id }, amount(F2, 1), id, F2]);
    const freq = [...all, ...own].filter((z) => cnt[z[3]]).sort((a, b) => cnt[b[3]] - cnt[a[3]]).slice(0, 9), q = A.q.trim().toLowerCase(), cat = A.cat === "f" && !freq.length ? "p" : A.cat;
    const list = q ? [...all.filter((z) => z[4].n.join(" ").toLowerCase().includes(q)), ...own.filter((z) => z[1].n.toLowerCase().includes(q))] : cat === "f" ? freq : cat === "m" ? own : all.filter((z) => z[4].c === cat);
    const qOf = (id) => {
      const z = mine.find(([i]) => (logic_exports.foodId(i) || "x:" + i.n) === id);
      return z ? "×" + f(z[0].q || 1) : "";
    }, combo = Object.entries(COMBO[m]), cp = combo.reduce((a, [id, n]) => [a[0] + FOOD[id].p * n, a[1] + FOOD[id].k * n], [0, 0]);
    const vg = x.veg?.[m] ?? mine.some(([i]) => ["salad", "apple", "banana"].includes(i.id));
    const cats = [...freq.length ? [["f", T("Жиі", "Частые")]] : [], ...Object.entries(FCAT).map(([z, n]) => [z, tt(n)])];
    return [
      ["top", top(T("Тамақ", "Еда"), d === t ? T("Бүгін", "Сегодня") : cap(rel(d)), ib("fday", ic("l", 22), T("Алдыңғы күн", "Предыдущий день"), -1) + (d === t ? "" : ib("fday", ic("r", 22), T("Келесі күн", "Следующий день"), 1)))],
      ["sum", `<div class="c k"><div class="st"><div><b class="big" style="font-size:42px">${f(p)}</b><p class="mu">${T("г ақуыз", "г белка")}</p></div><div><b class="big" style="font-size:42px">${f(k)}</b><p class="mu">${T("ккал", "ккал")}</p></div></div><div style="display:grid;gap:8px">${bar(p, c2.protein, "h")}${bar(k, c2.kcal)}</div><p class="sm mu">${p >= c2.protein && k >= c2.kcal ? T("Бүгінгі мақсат орындалды.", "Цель на день выполнена.") : T("Қалғаны: ", "Осталось: ") + [p < c2.protein && f(c2.protein - p) + " " + T("г ақуыз", "г белка"), k < c2.kcal && f(c2.kcal - k) + " " + T("ккал", "ккал")].filter(Boolean).join(", ")}</p></div>`],
      ["meal", `<div class="c">${seg("meal", Object.entries(MEAL).map(([z, v]) => [z, tt(v.s), tt(v.n)]), m, "", T("Ас", "Приём пищи"))}${mine.length ? `<ul class="li">${mine.map(([i, n]) => {
        const o = foodOf(i);
        return `<li class="it">${fimg(o, 58)}<button class="ex" style="padding:0!important" data-a="itemopen" data-v="${n}"><span><b>${esc(o.n)}</b><span class="mu sm" style="margin-top:2px">${o.F ? amount(o.F, i.q || 1) + " · " : ""}${f(i.p)} ${T("г", "г")} · ${f(i.k)} ${T("ккал", "ккал")}</span></span></button><div class="qty"><button data-a="q" data-v="${n}" data-s="-1" aria-label="${T("Азайту: ", "Меньше: ")}${esc(o.n)}">${ic("minus", 18)}</button><button data-a="q" data-v="${n}" data-s="1" aria-label="${T("Көбейту: ", "Больше: ")}${esc(o.n)}">${ic("plus", 18)}</button></div></li>`;
      }).join("")}</ul>` : `<div class="combo"><div class="r sb up"><div><h3>${T("Дайын мәзір", "Готовое меню")}</h3><p class="mu sm" style="margin-top:3px">${f(cp[0])} ${T("г ақуыз", "г белка")} · ${f(cp[1])} ${T("ккал", "ккал")}</p></div><button class="go" data-a="combo" data-v="${m}">${T("Қосу", "Добавить")}</button></div><div class="cb">${combo.map(([id, n]) => `<span>${fimg({ img: id, n: "" }, 62)}<small>${tt(FOOD[id].n)}</small></span>`).join("")}</div></div>${pv.length ? `<button class="wide" data-a="again">${T("Кешегіні қайталау", "Повторить вчерашнее")} (${pv.length})</button>` : ""}`}<button class="ex vg" data-a="veg" data-v="${m}" aria-pressed="${!!vg}"><span class="vi ${vg ? "y" : ""}">${ic(vg ? "ok" : "leaf", 20)}</span><span class="f1">${T("Көкөніс не жеміс жедім", "Были овощи или фрукты")}</span></button></div>`],
      ["pick", `<div class="c"><div class="r sb"><h2>${T("Тағам қосу", "Добавить еду")}</h2></div><div class="sr">${ic("srch", 20)}<input id="fq" data-keep type="search" enterkeyhint="search" autocomplete="off" placeholder="${T("Іздеу", "Поиск")}" aria-label="${T("Тағам іздеу", "Поиск еды")}" value="${esc(A.q)}"></div>${q ? "" : `<div class="chips">${cats.map(([z, n]) => `<button data-a="cat" data-v="${z}" class="${z === cat ? "on" : ""}" aria-pressed="${z === cat}">${n}</button>`).join("")}</div>`}<div class="fd">${list.map(([id, o, sub, key]) => fdCard(o, sub, "eat", id, qOf(key))).join("")}${cat === "m" || q && !list.length ? `<button data-a="ownopen"><span class="ph" style="width:67px;height:67px;margin:8px 0">${ic("plus", 28)}</span><span>${T("Өз тағамым", "Своя еда")}</span><small></small></button>` : ""}</div><p class="mu xs">${T("Сандар дайын тағамға шамамен есептелген. Қазақ тағамдарында ет пен майдың мөлшеріне қарай өзгереді.", "Значения примерные, для готовой еды. В казахских блюдах зависят от количества мяса и жира.")}</p></div>`],
      ["water", waterCard(d)]
    ];
  };
  var BADGES = () => {
    const ws = works(), c2 = cfg(), ton2 = ws.reduce((a, w2) => a + logic_exports.tons(w2), 0), max = (id) => Math.max(0, ...ws.flatMap((w2) => w2.ex.filter((e) => e.id === id && e.reps.length).map((e) => e.kg))), kg = kgNow(), best = c2.goal > c2.p.kg0 && kg >= c2.goal;
    let run2 = 0, m = 0;
    for (let i = 0, t = today2(); i < 200; i++) {
      const ok2 = logic_exports.waterOf(day(add2(t, -i))) >= c2.waterMl;
      run2 = ok2 ? run2 + 1 : 0;
      m = Math.max(m, run2);
    }
    let sw2 = 0, cur2 = 0;
    if (ws.length) for (let q = monday2(ws[0].date); q <= today2(); q = add2(q, 7)) {
      cur2 = ws.filter((w2) => w2.date >= q && w2.date <= add2(q, 6)).length >= 2 ? cur2 + 1 : 0;
      sw2 = Math.max(sw2, cur2);
    }
    return [["gym", ws.length >= 1, T("Бірінші жаттығу", "Первая тренировка")], ["cal", ws.length >= 12, T("12 жаттығу", "12 тренировок")], ["flame", sw2 >= 4, T("4 апта қатарынан", "4 недели подряд")], ["drop", m >= 7, T("7 күн су толық", "7 дней воды")], ["grow", ton2 >= 1e4, T("10 тонна көтердің", "10 тонн поднято")], ["cup", max("bench") >= 60, T("Жатып көтеру: 60 кг", "Жим лёжа: 60 кг")], ["star", max("squat") >= kg && !!ws.length, T("Присед: өз салмағың", "Присед: свой вес")], ["scale", best, T("Салмақ мақсаты", "Цель по весу")]];
  };
  var grow = () => {
    const t = today2(), c2 = cfg(), ws = works(), bs = bodies().filter((b) => b.kg), kg = kgNow(), w7 = add2(t, -6), dn = [0, 1, 2, 3, 4, 5, 6].map((i) => add2(t, -i)), pr = dn.filter((d) => logic_exports.totals(day(d))[0] >= c2.protein * 0.9).length, wt = dn.filter((d) => logic_exports.waterOf(day(d)) >= waterGoal(d) * 0.9).length;
    const id = A.pick || "bench", h = ws.flatMap((w2) => w2.ex.filter((e) => e.id === id && e.reps.length).map((e) => [w2.date, logic_exports.hasKg(id) ? e.kg : Math.max(...e.reps)])), fut = logic_exports.project(id, ws, c2, 8).filter((z) => !z.light).map((z) => [z.d, logic_exports.hasKg(id) ? z.kg : z.reps]);
    const m = monday2(t), weeks = [7, 6, 5, 4, 3, 2, 1, 0].map((i) => {
      const a = add2(m, -7 * i);
      return [a, ws.filter((w2) => w2.date >= a && w2.date <= add2(a, 6)).reduce((s, w2) => s + logic_exports.tons(w2), 0) / 1e3];
    }), lb = bodies().filter((b) => b.waist || b.chest || b.arm), ms = (k) => {
      const v = lb.filter((b) => b[k]);
      return v.length ? [v.at(-1)[k], v.length > 1 ? v.at(-1)[k] - v[0][k] : null] : null;
    };
    const bd = BADGES();
    return [
      ["top", top(T("Өсу", "Рост"), ws.length ? pl(ws.length, "жаттығу жасалды", ["тренировка сделана", "тренировки сделано", "тренировок сделано"]) : T("Нәтижең осында жиналады", "Здесь копится твой результат"))],
      ["adv", adviceCard()],
      ["wt", `<div class="c"><div class="r sb up"><div><h3>${T("Дене салмағы", "Вес тела")}</h3><p class="big" style="font-size:46px;margin-top:9px">${f(kg, 1)}<small> ${T("кг", "кг")}</small></p></div><div style="text-align:right"><p class="mu sm">${T("мақсат", "цель")}</p><b style="font-size:20px">${kgs(c2.goal)}</b></div></div>${bs.length > 1 ? lineChart([{ p: bs.slice(-40).map((b) => [b.date, b.kg]) }], { goal: c2.goal }) : `<p class="mu sm">${T("Екінші рет өлшенген соң график шығады.", "График появится после второго взвешивания.")}</p>`}<div class="fg"><button class="go" data-a="wopen">${T("Салмақ жазу", "Записать вес")}</button><button data-a="wopen" data-v="goal">${T("Мақсат", "Цель")}</button></div></div>`],
      ["w7", `<div class="c k"><h2>${T("Соңғы 7 күн", "Последние 7 дней")}</h2><div class="st"><div><b class="big">${ws.filter((w2) => w2.date >= w7).length}</b><p class="mu">${T("жаттығу", "тренировок")}</p></div><div><b class="big">${f(ws.filter((w2) => w2.date >= w7).reduce((a, w2) => a + logic_exports.tons(w2), 0) / 1e3, 1)}<small> т</small></b><p class="mu">${T("көтерілген жүк", "поднято")}</p></div><div><b class="big">${pr}<small> / 7</small></b><p class="mu">${T("күн ақуыз жетті", "дней хватило белка")}</p></div><div><b class="big">${wt}<small> / 7</small></b><p class="mu">${T("күн су жетті", "дней хватило воды")}</p></div></div></div>`],
      ["str", `<div class="c"><h2>${T("Күш", "Сила")}</h2><div class="chips">${Object.keys(DAY).flatMap((k) => logic_exports.slot(k, c2)).map((z) => `<button data-a="pick" data-v="${z}" class="${z === id ? "on" : ""}" aria-pressed="${z === id}">${tt(SN[z])}</button>`).join("")}</div>${lineChart([{ p: h.slice(-24) }, { p: [...h.slice(-1), ...fut], dash: 1 }], { unit: logic_exports.hasKg(id) ? T("кг", "кг") : unit(id) })}<p class="mu sm">${h.length ? T("Тұтас сызық: жасаған салмағың. Үзік сызық: алдағы 8 жаттығудың жоспары.", "Сплошная линия: сделано. Пунктир: план на 8 тренировок вперёд.") : T("Үзік сызық: бәрін орындасаң, салмақ алдағы 8 жаттығуда осылай өседі.", "Пунктир: так вырастет вес за 8 тренировок, если выполнять всё.")}</p></div>`],
      ["ton", ws.length ? `<div class="c"><h2>${T("Апталық жүк, тонна", "Нагрузка по неделям, тонн")}</h2>${colChart(weeks)}</div>` : ""],
      ["ms", `<div class="c"><div class="r sb"><h2>${T("Дене өлшемі", "Замеры")}</h2><button data-a="msopen">${T("Жазу", "Записать")}</button></div><div class="st" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[["arm", T("Қол", "Рука")], ["chest", T("Кеуде", "Грудь")], ["waist", T("Бел", "Талия")]].map(([k, n]) => {
        const v = ms(k);
        return `<div><b class="big" style="font-size:28px">${v ? f(v[0], 1) : "—"}</b><p class="mu">${n}${v ? ", см" : ""}</p>${v && v[1] ? `<p class="re">${sg(Math.round(v[1] * 10) / 10)}</p>` : ""}</div>`;
      }).join("")}</div></div>`],
      ["bd", `<div class="c"><div class="r sb"><h2>${T("Жетістік", "Достижения")}</h2><b>${bd.filter((b) => b[1]).length} / ${bd.length}</b></div><div class="bd">${bd.map(([i, y, n]) => `<div class="${y ? "y" : ""}"><i>${ic(i, 28)}</i>${n}</div>`).join("")}</div></div>`]
    ];
  };
  var row = (icon, n, v, a, val2 = "") => `<li><button class="ex" data-a="${a}" data-v="${val2}"><span class="vi">${ic(icon, 20)}</span><span class="f1"><b style="font-weight:600">${n}</b></span><span class="mu" style="text-align:right">${v}</span>${ic("r", 18)}</button></li>`;
  var srow = (icon, n, ctl) => `<li class="r" style="padding:8px 0"><span class="vi">${ic(icon, 20)}</span><span class="f1" style="font-weight:600">${n}</span>${ctl}</li>`;
  var EXPN = () => ({ new: T("Жаңадан", "Новичок"), back: T("Бұрын жаттыққан", "Занимался раньше"), pro: T("Тұрақты", "Занимаюсь постоянно") });
  var set = () => {
    const c2 = cfg(), W = { d: T("күн сайын", "каждый день"), 2: T("аптасына 2 рет", "2 раза в неделю"), w: T("аптасына 1 рет", "раз в неделю") };
    return [
      ["top", top(T("Баптау", "Настройки"), "", ib("tab", ic("x"), T("Жабу", "Закрыть"), "home"))],
      ["me", `<button class="c k tile" style="min-height:0;width:100%" data-a="meopen"><span class="r"><img src="img/icon/mark.png" width="64" height="64" alt="" style="border-radius:20px"><span class="f1"><h2>${esc(c2.p.name || T("Профиль", "Профиль"))}</h2><span class="mu sm" style="display:block;margin-top:4px">${c2.p.age} ${T("жас", "лет")} · ${f(c2.p.h)} см · ${kgs(kgNow())}</span></span>${ic("r", 20)}</span></button>`],
      ["g", `<div class="c"><h2>${T("Күндік мақсат", "Дневные цели")}</h2><ul class="li">${row("scale", T("Салмақ мақсаты", "Цель по весу"), kgs(c2.goal), "wopen", "goal")}${row("flame", T("Калория", "Калории"), f(c2.kcal) + " " + T("ккал", "ккал"), "numopen", "kcal")}${row("egg", T("Ақуыз", "Белок"), f(c2.protein) + " " + T("г", "г"), "numopen", "protein")}${row("drop", T("Су", "Вода"), liters(c2.waterMl) + " " + lunit(), "wateropen")}${c2.creOn ? row("bolt", T("Креатин", "Креатин"), f(c2.creG) + " " + T("г", "г"), "creopen") : ""}</ul></div>`],
      ["w", `<div class="c"><h2>${T("Жаттығу күндері", "Дни тренировок")}</h2><div class="wk">${[1, 2, 3, 4, 5, 6, 0].map((q) => `<button class="day ${c2.wdays.includes(q) ? "y" : ""}" style="height:44px" data-a="wd" data-v="${q}" aria-pressed="${c2.wdays.includes(q)}" aria-label="${wd(add2("2027-01-03", q))}">${wd2(q)}</button>`).join("")}</div><p class="mu sm">${T("Екі жаттығудың арасында кемінде бір күн демал.", "Между тренировками хотя бы один день отдыха.")}</p></div>`],
      ["o", `<div class="c"><h2>${T("Қосымша", "Приложение")}</h2><ul class="li">${srow("lang", T("Тіл", "Язык"), `<div style="width:150px">${seg("lang", [[0, "ҚАЗ"], [1, "РУС"]], L.i)}</div>`)}${srow("drop", T("Су өлшемі", "Единица воды"), `<div style="width:150px">${seg("unit", [["l", T("литр", "литр")], ["g", T("стақан", "стакан")]], c2.unit)}</div>`)}${row("scale", T("Өлшену", "Взвешивание"), W[c2.weigh] + (c2.weigh === "w" ? ", " + wd2(c2.wday).toLowerCase() : ""), "wopen", "freq")}${srow("snd", T("Демалыс дыбысы", "Звук отдыха"), sw("snd", c2.sound, T("Демалыс дыбысы", "Звук отдыха")))}${srow("bolt", T("Креатинді белгілеу", "Отмечать креатин"), sw("creon", c2.creOn, T("Креатинді белгілеу", "Отмечать креатин")))}</ul></div>`],
      ["d", `<div class="c"><h2>${T("Деректер", "Данные")}</h2><ul class="li">${row("copy", T("Көшіру коды", "Код переноса"), "", "codeopen")}${row("down", T("Кодтан қалпына келтіру", "Восстановить из кода"), "", "impopen")}${A.install || PWA ? row("add", T("iPhone басты экранына қосу", "Добавить на экран «Домой»"), "", "installopen") : ""}${row("bin", T("Бәрін өшіру", "Удалить всё"), "", "wipeopen")}</ul><p class="mu sm">${PWA ? T("Жазбаларың тек осы телефонда сақталады. Телефон ауыстырсаң, көшіру кодын ал.", "Записи хранятся только на этом телефоне. При смене телефона сохрани код переноса.") : T("Жазбаларың Claude аккаунтыңдағы жеке қоймада сақталады, басқа ешкім көрмейді.", "Записи хранятся в личном хранилище твоего аккаунта Claude, их больше никто не видит.")}</p></div>`],
      ["a", `<button class="ex" style="padding:6px 8px!important" data-a="aboutopen"><span class="mu sm">${T("Қосымша туралы, дереккөздер", "О приложении и источники")}</span></button>`]
    ];
  };

  // ../../app/js/sheets.js
  var { today: today3 } = logic_exports;
  var step = (id, val2, a, st2, unit2, label) => `<div class="num"><button class="ro l" data-a="${a}" data-v="-${st2}" aria-label="−${f(st2)}">${ic("minus")}</button><div><input id="${id}" data-keep inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="${label}" value="${esc(val2)}"><p class="mu sm">${unit2}</p></div><button class="ro l" data-a="${a}" data-v="${st2}" aria-label="+${f(st2)}">${ic("plus")}</button></div>`;
  var ytUrl = (id) => EX[id].yt ? "https://www.youtube.com/watch?v=" + EX[id].yt : "https://www.youtube.com/results?search_query=" + encodeURIComponent(EX[id].n[1] + " техника");
  var filmBox = (id, run2) => {
    const E = EX[id], v = vidOn(id);
    return `<div class="fm">${v ? `<iframe src="https://www.youtube-nocookie.com/embed/${E.yt}?autoplay=1&mute=1&playsinline=1&loop=1&playlist=${E.yt}&controls=1&rel=0&enablejsapi=1" title="${tt(E.n)}" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe>` : `<img class="po" src="img/ex/${id}-p.webp" alt=""><canvas data-film="${id}" width="720" height="540" role="img" aria-label="${T("Көрсетілім: ", "Показ: ")}${tt(E.n)}"></canvas><span class="cue" data-cue></span>`}${v ? "" : `<div class="ov"><button data-a="film" aria-label="${T("Тоқтату немесе қосу", "Пауза или запуск")}">${ic(A.play ? "pause" : "play", 20)}</button><button data-a="slow" class="${A.slow ? "on" : ""}" aria-pressed="${!!A.slow}" aria-label="${T("Баяу көрсету", "Медленно")}">½×</button>${!PWA ? `<a href="${ytUrl(id)}" target="_blank" rel="noopener" aria-label="${T("Шын адамның видеосы, YouTube", "Видео с человеком, YouTube")}">${ic("vid", 21)}</a>` : ""}</div>`}</div>`;
  };
  var sheets = {
    ex({ v: id }) {
      const E = EX[id], c2 = cfg(), g2 = goal(id), pr = logic_exports.project(id, works(), c2, 8), hk = logic_exports.hasKg(id), orig = Object.keys(c2.swap || {}).find((k) => c2.swap[k] === id), base = orig || id, alt = orig ? orig : E.alt, inPlan = Object.values(PLAN).flat().includes(base), st2 = logic_exports.stepOf(id, g2.kg, c2), rest = c2.rests?.[id] || E.rest, h = works().flatMap((w2) => w2.ex.filter((e) => e.id === id && e.reps.length).map((e) => [w2.date, e])).slice(-4).reverse();
      return { t: tt(E.n), p: [
        ["f", filmBox(id)],
        PWA && E.yt ? ["v", seg("vidset", [[0, T("3D көрсетілім", "3D-показ")], [1, T("Шын адам", "Реальный человек")]], vidOn(id) ? 1 : 0)] : ["v", `<a class="c r sb lk" href="${ytUrl(id)}" target="_blank" rel="noopener"><span class="r"><span class="vi">${ic("vid", 20)}</span><b>${T("Шын адамның видеосы", "Видео с реальным человеком")}</b></span><span class="mu sm">YouTube</span></a>`],
        ["g", `<div class="c k"><div class="r w" style="gap:6px">${E.m.map((m) => `<span class="tag hot">${tt(MUS[m])}</span>`).join("")}${E.m2.map((m) => `<span class="tag">${tt(MUS[m])}</span>`).join("")}</div><div class="r sb"><div><p class="mu sm">${T("Келесі мақсат", "Следующая цель")}</p><b class="big" style="font-size:38px;display:block;margin-top:5px">${hk ? f(g2.kg) : g2.reps}<small> ${hk ? T("кг", "кг") + (logic_exports.PER_HAND(id) ? T(", әр қолда", ", в каждой руке") : "") : unit(id)}</small></b></div><b style="font-size:20px" class="nb">${g2.n} × ${g2.reps}</b></div>${E.type === "bar" ? `<div class="r">${plateSvg(g2.kg)}<span class="mu sm">${sideT(g2.kg)}</span></div>` : ""}<p class="sm mu">${why(g2)}</p></div>`],
        ["p", `<div class="c"><h3>${T("Алдағы 8 жаттығудың жоспары", "План на 8 тренировок")}${hk ? ", " + T("кг", "кг") : ""}</h3>${planBars(pr, hk)}<p class="mu sm">${T("Бәрін орындасаң, осылай өседі. Жетпей қалсаң, жоспар өзі түзеледі.", "Так будет расти, если выполнять всё. Не получится — план подстроится сам.")}${pr.some((p) => p.light) ? " " + T("Жолақты бағана: жеңіл апта.", "Полосатый столбик: лёгкая неделя.") : ""}</p></div>`],
        ["s", `<div class="c"><h3>${T("Қалай жасалады", "Как выполнять")}</h3><ol class="steps">${E.s.map((s, i) => `<li><b>${i + 1}</b><span>${tt(s)}</span></li>`).join("")}</ol><div class="warn">${ic("pain", 26)}<span>${tt(E.e)}</span></div></div>`],
        alt && inPlan ? ["a", `<div class="c"><h3>${orig ? T("Бастапқы жаттығу", "Исходное упражнение") : T("Тренажер бос емес пе?", "Тренажёр занят?")}</h3><div class="r"><img src="img/ex/${alt}-t.webp" width="88" height="66" alt="" style="border-radius:18px;background:#000"><b class="f1">${tt(EX[alt].n)}</b></div><button class="wide" data-a="swap" data-v="${base}" data-to="${orig ? "" : alt}">${orig ? T("Қайтару", "Вернуть") : T("Осыған ауыстыру", "Заменить на это")}</button></div>`] : null,
        hk || h.length ? ["o", `<div class="c"><ul class="li">${hk ? `<li class="r sb"><span>${T("Салмақ қадамы", "Шаг веса")}</span><span class="qty"><button data-a="stepset" data-v="-1" data-id="${id}" aria-label="${T("Азайту", "Меньше")}">${ic("minus", 18)}</button><b style="min-width:66px">${kgs(st2)}</b><button data-a="stepset" data-v="1" data-id="${id}" aria-label="${T("Көбейту", "Больше")}">${ic("plus", 18)}</button></span></li>` : ""}<li class="r sb"><span>${T("Демалыс", "Отдых")}</span><span class="qty"><button data-a="restset" data-v="-15" data-id="${id}" aria-label="${T("Азайту", "Меньше")}">${ic("minus", 18)}</button><b style="min-width:66px">${rest} ${T("сек", "сек")}</b><button data-a="restset" data-v="15" data-id="${id}" aria-label="${T("Көбейту", "Больше")}">${ic("plus", 18)}</button></span></li>${h.map(([d, e]) => `<li class="r sb"><span class="mu">${nice(d)}</span><b>${hk ? kgs(e.kg) + " × " : ""}${e.reps.join(", ")}</b></li>`).join("")}</ul></div>`] : null
      ] };
    },
    w({ v }) {
      const c2 = cfg(), h = bodies().filter((b2) => b2.kg).reverse().slice(0, 8), due = logic_exports.weighNext(S.body, c2);
      const a = ["a", `<div class="c"><div class="r sb"><h3>${T("Бүгінгі салмақ", "Вес сегодня")}</h3>${due === today3() ? `<span class="tag hot">${T("бүгін өлшену күні", "сегодня взвешивание")}</span>` : `<span class="mu sm">${T("келесі: ", "следующее: ")}${rel(due)}</span>`}</div>${step("wk", f(kgNow(), 1), "wstep", 0.1, T("кг", "кг"), T("Салмақ, кг", "Вес, кг"))}<button class="go wide" data-a="wsave">${T("Сақтау", "Сохранить")}</button><p class="mu sm">${T("Таңертең, тамаққа дейін, бірдей жағдайда өлшен.", "Взвешивайся утром, до еды, в одинаковых условиях.")}</p></div>`];
      const b = ["b", `<div class="c"><h3>${T("Салмақ мақсаты", "Цель по весу")}</h3>${step("wg", f(c2.goal, 1), "gstep", 0.5, T("кг", "кг"), T("Салмақ мақсаты, кг", "Цель по весу, кг"))}<button class="${v === "goal" ? "go " : ""}wide" data-a="gsave">${T("Мақсатты сақтау", "Сохранить цель")}</button><p class="mu sm">${T("Аптасына 0,25–0,5 кг қосу дұрыс қарқын.", "Хороший темп: 0,25–0,5 кг в неделю.")}</p></div>`];
      const q = ["c", `<div class="c"><h3>${T("Қаншалықты жиі өлшенесің?", "Как часто взвешиваться?")}</h3>${seg("wfreq", [["d", T("Күнде", "Каждый день")], ["2", T("Аптасына 2", "2 в неделю")], ["w", T("Аптасына 1", "1 в неделю")]], c2.weigh)}${c2.weigh === "w" ? seg("wday", [1, 2, 3, 4, 5, 6, 0].map((x) => [x, wd2(x)]), c2.wday, "red") : ""}</div>`];
      return { t: v === "goal" ? T("Салмақ мақсаты", "Цель по весу") : v === "freq" ? T("Өлшену", "Взвешивание") : T("Салмақ", "Вес"), p: [...v === "goal" ? [b, a, q] : v === "freq" ? [q, a, b] : [a, b, q], h.length ? ["h", `<div class="c"><h3>${T("Жазбалар", "Записи")}</h3><ul class="li">${h.map((x) => `<li class="r sb"><span class="mu">${nice(x.date)}</span><span class="r"><b>${kgs(x.kg)}</b><button class="ro" style="width:40px;min-height:40px" data-a="wdel" data-v="${x.date}" aria-label="${T("Өшіру", "Удалить")}: ${nice(x.date)}">${ic(A.ask === "w" + x.date ? "ok" : "x", 16)}</button></span></li>`).join("")}</ul></div>`] : null] };
    },
    water({ v }) {
      const c2 = cfg(), d = v || today3(), ml2 = logic_exports.waterOf(day(d)), own = S.app.settings?.waterMl != null || S.app.settings?.water != null;
      return { t: T("Су", "Вода"), p: [
        ["a", `<div class="c"><h3>${T("Ішкенің", "Выпито")}</h3>${step("wm", ml2, "mstep", 50, "мл", T("Ішілген су, мл", "Выпито воды, мл"))}<button class="go wide" data-a="msave" data-v="${d}">${T("Сақтау", "Сохранить")}</button></div>`],
        ["b", `<div class="c"><div class="r sb"><h3>${T("Күндік мақсат", "Цель на день")}</h3><b>${liters(c2.waterMl)} ${lunit()}</b></div><div class="r"><button class="f1" data-a="wgoal" data-v="-250">−250 мл</button><button class="f1" data-a="wgoal" data-v="250">+250 мл</button></div><p class="mu sm">${own ? T("Мақсатты өзің қойдың.", "Цель задана вручную.") : T("Салмағыңның әр килосына 30 мл, жаттығу күні тағы 0,5 л.", "30 мл на каждый килограмм веса, в день тренировки ещё 0,5 л.")}</p>${own ? `<button class="wide" data-a="wauto">${T("Автоматты есепке қайтару", "Считать автоматически")}</button>` : ""}</div>`],
        ["c", `<div class="c"><h3>${T("Өлшем бірлігі", "Единица")}</h3>${seg("unit", [["l", T("Литр", "Литры")], ["g", T("Стақан, 250 мл", "Стаканы, 250 мл")]], c2.unit)}</div>`]
      ] };
    },
    sleep() {
      const x = day(today3()), b = x.bed || "23:00", w2 = x.wake || "07:00";
      return { t: T("Ұйқы", "Сон"), p: [["a", `<div class="c"><div class="fg"><label>${T("Ұйықтадым", "Лёг")}<input type="time" id="sb" data-keep value="${b}"></label><label>${T("Тұрдым", "Встал")}<input type="time" id="sw" data-keep value="${w2}"></label></div><p class="big" style="text-align:center;font-size:44px" id="sh">${f(A.sh ?? x.sleep ?? hrs(b, w2), 1)}<small> ${T("сағат", "ч")}</small></p><button class="go wide" data-a="ssave">${T("Сақтау", "Сохранить")}</button><p class="mu sm">${T("Бұлшықет ұйқыда өседі. 7,5–9 сағат ұйықта.", "Мышцы растут во сне. Спи 7,5–9 часов.")}</p></div>`]] };
    },
    cre() {
      const c2 = cfg(), l = creLeft();
      return { t: T("Креатин", "Креатин"), p: [
        ["a", `<div class="c"><ul class="li"><li class="r sb"><span>${T("Күндік мөлшер", "Доза в день")}</span><span class="qty"><button data-a="creg" data-v="-1" aria-label="${T("Азайту", "Меньше")}">${ic("minus", 18)}</button><b style="min-width:52px">${f(c2.creG)} ${T("г", "г")}</b><button data-a="creg" data-v="1" aria-label="${T("Көбейту", "Больше")}">${ic("plus", 18)}</button></span></li><li class="r sb"><span>${T("Банкада неше порция бар", "Порций в банке")}</span><span style="width:96px"><input id="cs" data-keep inputmode="numeric" enterkeyhint="done" aria-label="${T("Порция саны", "Число порций")}" value="${l ?? ""}" placeholder="60" style="text-align:center"></span></li></ul><button class="go wide" data-a="cresave">${T("Сақтау", "Сохранить")}</button></div>`],
        ["b", `<div class="c"><p>${T("Креатин моногидраты, күніне 3–5 г, кез келген уақытта, тамақпен бірге. Жүктеме кезеңі міндетті емес. Суды көбірек іш.", "Креатин моногидрат, 3–5 г в день, в любое время, с едой. Фаза загрузки не обязательна. Пей больше воды.")}</p><p class="mu sm">${T("Бүйрек ауруың болса немесе дәрі ішсең, алдымен дәрігерден сұра.", "При болезни почек или приёме лекарств сначала спроси врача.")}</p></div>`]
      ] };
    },
    item({ v }) {
      const d = A.fday || today3(), i = (day(d).items || [])[v];
      if (!i) return null;
      const o = foodOf(i);
      return { t: o.n, p: [["a", `<div class="c" style="text-align:center">${o.img ? `<img src="img/food/${o.img}.webp" width="210" height="210" alt="" style="margin:auto">` : ""}${o.F ? `<div class="num"><button class="ro l" data-a="q" data-v="${v}" data-s="-1" aria-label="${T("Азайту", "Меньше")}">${ic("minus")}</button><b class="big">${amount(o.F, i.q || 1)}</b><button class="ro l" data-a="q" data-v="${v}" data-s="1" aria-label="${T("Көбейту", "Больше")}">${ic("plus")}</button></div>` : ""}<div class="st"><div><b class="big">${f(i.p)}<small> ${T("г", "г")}</small></b><p class="mu">${T("ақуыз", "белок")}</p></div><div><b class="big">${f(i.k)}</b><p class="mu">${T("ккал", "ккал")}</p></div></div><button class="wide re" data-a="itemdel" data-v="${v}">${T("Тізімнен алып тастау", "Убрать из списка")}</button></div>`]] };
    },
    own() {
      const c2 = cfg();
      return { t: T("Өз тағамым", "Своя еда"), p: [
        ["a", `<div class="c"><label>${T("Аты және мөлшері", "Название и порция")}<input id="fn" data-keep maxlength="60" autocomplete="off" placeholder="${T("Мысалы: тауық сорпасы, 300 мл", "Например: куриный суп, 300 мл")}"></label><div class="fg"><label>${T("Ақуыз, г", "Белок, г")}<input id="fp" data-keep inputmode="decimal"></label><label>${T("Калория, ккал", "Калории, ккал")}<input id="fk" data-keep inputmode="decimal"></label></div><p class="mu sm">${T("Суретін таңда", "Выбери картинку")}</p><div class="pk">${Object.keys(FOOD).map((id) => `<button data-a="ownimg" data-v="${id}" class="${A.oi === id ? "on" : ""}" aria-pressed="${A.oi === id}" aria-label="${tt(FOOD[id].n)}"><img src="img/food/${id}.webp" width="54" height="54" alt="" loading="lazy"></button>`).join("")}</div><button class="go wide" data-a="ownsave">${T("Сақтап, қосу", "Сохранить и добавить")}</button></div>`],
        c2.foods.length ? ["b", `<div class="c"><h3>${T("Сақталған", "Сохранённые")}</h3><ul class="li">${c2.foods.map((o, i) => `<li class="r sb"><span class="r"><span class="vi">${o.i ? `<img src="img/food/${o.i}.webp" width="36" height="36" alt="">` : esc(cap(o.n).charAt(0))}</span><span>${esc(o.n)}</span></span><button class="ro" data-a="owndel" data-v="${i}" aria-label="${T("Өшіру", "Удалить")}: ${esc(o.n)}">${ic(A.ask === "o" + i ? "ok" : "x", 16)}</button></li>`).join("")}</ul></div>`] : null
      ] };
    },
    num({ v }) {
      const c2 = cfg(), n = logic_exports.needs(c2.p, kgNow()), own = S.app.settings?.[v] != null, k = v === "kcal";
      return { t: k ? T("Калория", "Калории") : T("Ақуыз", "Белок"), p: [["a", `<div class="c">${step("nv", c2[v], "nstep", k ? 50 : 5, k ? T("ккал, күніне", "ккал в день") : T("г, күніне", "г в день"), k ? T("Калория", "Калории") : T("Ақуыз", "Белок"))}<button class="go wide" data-a="nsave" data-v="${v}">${T("Сақтау", "Сохранить")}</button><p class="mu sm">${k ? T("Есебі: бой, жас, салмақ бойынша негізгі шығын × 1,45, масса жинау үшін +400 ккал.", "Расчёт: базовый обмен по росту, возрасту и весу × 1,45, плюс 400 ккал для набора.") : T("Есебі: салмағыңның әр килосына 1,8 г.", "Расчёт: 1,8 г на килограмм веса.")}</p>${own ? `<button class="wide" data-a="nauto" data-v="${v}">${T("Есептелгенге қайтару: ", "Вернуть расчёт: ")}${f(n[v])}</button>` : ""}</div>`]] };
    },
    me() {
      const p = cfg().p, o = (id, list, cur2) => `<select id="${id}" data-keep>${list.map(([v, n]) => `<option value="${v}" ${String(v) === String(cur2) ? "selected" : ""}>${n}</option>`).join("")}</select>`;
      return { t: T("Профиль", "Профиль"), p: [["a", `<div class="c"><label>${T("Атың", "Имя")}<input id="pn" data-keep maxlength="30" autocomplete="off" value="${esc(p.name)}"></label><div class="fg"><label>${T("Жас", "Возраст")}<input id="pa" data-keep inputmode="numeric" value="${p.age}"></label><label>${T("Бой, см", "Рост, см")}<input id="ph" data-keep inputmode="numeric" value="${f(p.h)}"></label><label>${T("Жыныс", "Пол")}${o("ps", [["m", T("ер", "мужской")], ["f", T("әйел", "женский")]], p.sex)}</label><label>${T("Бастапқы салмақ, кг", "Начальный вес, кг")}<input id="pk" data-keep inputmode="decimal" value="${f(p.kg0)}"></label></div><label>${T("Тәжірибе", "Опыт")}${o("pe", Object.entries(EXPN()), p.exp)}</label><button class="go wide" data-a="mesave">${T("Сақтау", "Сохранить")}</button><p class="mu sm">${T("Осы деректерден калория, ақуыз, су және бастапқы салмақтар есептеледі.", "По этим данным считаются калории, белок, вода и стартовые веса.")}</p></div>`]] };
    },
    ms() {
      const b = S.body[today3()] || {}, h = bodies().filter((x) => x.waist || x.chest || x.arm).reverse().slice(0, 8);
      return { t: T("Дене өлшемі", "Замеры"), p: [
        ["a", `<div class="c"><div class="fg" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[["arm", T("Қол, см", "Рука, см")], ["chest", T("Кеуде, см", "Грудь, см")], ["waist", T("Бел, см", "Талия, см")]].map(([k, n]) => `<label>${n}<input id="m-${k}" data-keep inputmode="decimal" value="${b[k] ? f(b[k]) : ""}"></label>`).join("")}</div><button class="go wide" data-a="mssave">${T("Сақтау", "Сохранить")}</button><p class="mu sm">${T("Айына бір рет, бұлшықет суық кезде, бір жерден өлше.", "Раз в месяц, на холодные мышцы, в одном и том же месте.")}</p></div>`],
        h.length ? ["h", `<div class="c"><ul class="li">${h.map((x) => `<li class="r sb"><span class="mu">${nice(x.date)}</span><span>${[x.arm && T("қол ", "рука ") + f(x.arm), x.chest && T("кеуде ", "грудь ") + f(x.chest), x.waist && T("бел ", "талия ") + f(x.waist)].filter(Boolean).join(", ")}</span></li>`).join("")}</ul></div>`] : null
      ] };
    },
    work({ v }) {
      const w2 = works().find((x) => x.id === v);
      if (!w2) return null;
      const r = logic_exports.records(w2, works());
      return { t: dayName(w2.kind), p: [
        ["a", `<div class="c k"><p class="mu">${cap(wd(w2.date))}, ${nice(w2.date)}</p><div class="st" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div><b class="big">${w2.min || "—"}</b><p class="mu">${T("минут", "минут")}</p></div><div><b class="big">${f(logic_exports.tons(w2) / 1e3, 1)}</b><p class="mu">${T("тонна", "тонн")}</p></div><div><b class="big">${r.length}</b><p class="mu">${T("рекорд", "рекордов")}</p></div></div></div>`],
        ["b", `<div class="c"><ul class="li">${w2.ex.map((e) => `<li class="r sb"><span class="f1"><b style="font-weight:600">${tt(EX[e.id].n)}</b>${r.includes(e.id) ? ` <span class="tag hot">${T("рекорд", "рекорд")}</span>` : ""}${e.pain ? ` <span class="tag">${T("ауырды", "болело")}</span>` : ""}</span><span class="nb">${logic_exports.hasKg(e.id) ? kgs(e.kg) + " × " : ""}${e.reps.join(", ") || "—"}</span></li>`).join("")}</ul></div>`],
        ["c", `<div class="fg"><button style="background:#fff" class="wide" data-a="edit" data-v="${esc(w2.id)}">${T("Түзету", "Изменить")}</button><button style="background:#fff" class="wide re" data-a="workdel" data-v="${esc(w2.id)}">${A.ask === "d" + w2.id ? T("Иә, өшір", "Да, удалить") : T("Өшіру", "Удалить")}</button></div>`]
      ] };
    },
    day({ v: d }) {
      const x = day(d), w2 = works().filter((q) => q.date === d), up = logic_exports.upcoming(works(), cfg(), d)[d], [p, k] = logic_exports.totals(x), t = today3(), b = S.body[d];
      return { t: cap(rel(d)), p: [
        w2.length ? ["w", `<div class="c k"><ul class="li">${w2.map((q) => `<li><button class="ex" style="padding:0!important" data-a="workopen" data-v="${esc(q.id)}"><span class="f1"><b>${dayName(q.kind)}</b><span class="mu sm" style="margin-top:3px">${pl(q.ex.length, "жаттығу", ["упражнение", "упражнения", "упражнений"])} · ${f(logic_exports.tons(q) / 1e3, 1)} т</span></span>${ic("r", 20)}</button></li>`).join("")}</ul></div>`] : up ? ["w", `<div class="c k r sb"><div><p class="mu sm">${T("Жоспарда", "В плане")}</p><h3 style="margin-top:4px">${dayName(up)}</h3></div>${d === t ? `<button class="go" data-a="start" data-v="${up}">${T("Бастау", "Начать")}</button>` : ""}</div>`] : ["w", `<div class="c"><p class="mu">${d > t ? T("Демалыс күні.", "День отдыха.") : T("Бұл күні жаттығу болған жоқ.", "В этот день тренировки не было.")}</p></div>`],
        d <= t ? ["g", `<div class="c"><div class="st"><div><b class="big">${f(p)}<small> ${T("г", "г")}</small></b><p class="mu">${T("ақуыз", "белок")}</p></div><div><b class="big">${f(k)}</b><p class="mu">${T("ккал", "ккал")}</p></div><div><b class="big">${liters(logic_exports.waterOf(x))}<small> ${lunit()}</small></b><p class="mu">${T("су", "вода")}</p></div><div><b class="big">${x.sleep ? f(x.sleep, 1) : "—"}</b><p class="mu">${T("сағат ұйқы", "часов сна")}</p></div></div>${b?.kg ? `<p>${T("Салмақ: ", "Вес: ")}<b>${kgs(b.kg)}</b></p>` : ""}<button class="wide" data-a="fdset" data-v="${d}">${T("Осы күннің тамағын ашу", "Открыть питание за день")}</button></div>`] : null
      ] };
    },
    end() {
      const d = A.draft;
      if (!d) return null;
      const n = d.ex.reduce((a, e) => a + e.d.filter(Boolean).length, 0), all = d.ex.reduce((a, e) => a + e.d.length, 0);
      return { t: d.id ? T("Түзету", "Изменение") : T("Жаттығуды аяқтау", "Завершить тренировку"), p: [["a", `<div class="c"><p>${n ? T(`${all} айналымның ${n} жасалды.`, `Сделано ${n} из ${all} подходов.`) : T("Әлі бірде-бір айналым белгіленген жоқ.", "Пока не отмечен ни один подход.")}</p>${n ? `<button class="go wide" data-a="finish">${T("Сақтап, аяқтау", "Сохранить и завершить")}</button>` : ""}<button class="wide" data-a="leave">${T("Кейін жалғастырамын", "Продолжу позже")}</button><button class="wide re" data-a="cancel">${A.ask === "cancel" ? T("Иә, жазбаны жой", "Да, удалить запись") : d.id ? T("Өзгертпей шығу", "Выйти без изменений") : T("Сақтамай жою", "Удалить без сохранения")}</button></div>`]] };
    },
    code() {
      return { t: T("Көшіру коды", "Код переноса"), p: [["a", `<div class="c"><p>${T("Осы кодты көшіріп ал да, басқа нұсқада «Кодтан қалпына келтіру» бөліміне қой. Ішінде барлық жазбаң бар, сондықтан ешкімге берме.", "Скопируй код и вставь в другой версии в разделе «Восстановить из кода». В нём все твои записи, не отправляй его посторонним.")}</p><textarea id="cx" readonly aria-label="${T("Код", "Код")}" style="font-size:16px">${A.code || T("Дайындалып жатыр…", "Готовлю…")}</textarea><button class="go wide" data-a="codecopy">${T("Көшіру", "Скопировать")}</button></div>`]] };
    },
    imp() {
      return { t: T("Кодтан қалпына келтіру", "Восстановить из кода"), p: [["a", `<div class="c"><p>${T("Басқа нұсқадан алған кодты осында қой.", "Вставь сюда код из другой версии.")}</p><textarea id="ci" data-keep autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${T("Код", "Код")}" placeholder="MT1.…"></textarea><button class="go wide" data-a="impsave">${T("Қалпына келтіру", "Восстановить")}</button></div>`]] };
    },
    wipe() {
      return { t: T("Бәрін өшіру", "Удалить всё"), p: [["a", `<div class="c"><p>${T("Жаттығу, тамақ, су, ұйқы, салмақ жазбаларының бәрі өшеді. Қайтару мүмкін емес.", "Удалятся все записи: тренировки, еда, вода, сон, вес. Вернуть их нельзя.")}</p><button class="go wide" data-a="wipe">${A.ask === "wipe" ? T("Иә, бәрін өшір", "Да, удалить всё") : T("Өшіру", "Удалить")}</button><button class="wide" data-a="close">${T("Болдырмау", "Отмена")}</button></div>`]] };
    },
    about() {
      return { t: T("Қосымша туралы", "О приложении"), p: [
        ["a", `<div class="c"><p>${T("Кеудең қысылса, басың айналса немесе ентігу баспаса, жаттығуды бірден тоқтат. Қосымша дәрігердің орнын баспайды.", "При боли в груди, головокружении или сильной одышке сразу остановись. Приложение не заменяет врача.")}</p></div>`],
        ["b", `<div class="c"><h3>${T("Дереккөздер", "Источники")}</h3><ul class="li sm"><li>${T("3D спортшы, жабдық пен тамақ суреттері осы қосымша үшін Blender бағдарламасында жасалған. Дене үлгісі: MakeHuman, CC0.", "3D-спортсмен, инвентарь и картинки еды сделаны для этого приложения в Blender. Модель тела: MakeHuman, CC0.")}</li><li>${T("Шын адамның видеолары: YouTube, Renaissance Periodization, Gerardi Performance, BowFlex арналары.", "Видео с людьми: YouTube, каналы Renaissance Periodization, Gerardi Performance, BowFlex.")}</li><li>${T("Калория: Миффлин — Сан-Жеор формуласы. Бір рет максимум: Эпли формуласы.", "Калории: формула Миффлина — Сан-Жеора. Максимум на раз: формула Эпли.")}</li><li>${T("Қаріп: Inter Tight, SIL OFL.", "Шрифт: Inter Tight, SIL OFL.")}</li></ul></div>`]
      ] };
    },
    install() {
      return { t: T("iPhone басты экранына қосу", "Добавить на экран «Домой»"), p: [["a", `<div class="c"><ol class="steps">${[[T("Осы бетті Safari браузерінде аш.", "Открой эту страницу в Safari."), ""], [T("Төмендегі «Бөлісу» белгісін бас. Көрінбесе, алдымен ••• белгісін бас.", "Нажми «Поделиться» внизу. Если значка нет, сначала нажми •••."), "share"], [T("Тізімнен «На экран “Домой”» дегенді таңда.", "В списке выбери «На экран “Домой”»."), "add"], [T("«Добавить» дегенді бас. Белгіше басты экранда пайда болады.", "Нажми «Добавить». Значок появится на главном экране."), ""]].map(([x, i], n) => `<li style="grid-template-columns:30px minmax(0,1fr) auto"><b>${n + 1}</b><span>${x}</span>${i ? ic(i, 26) : ""}</li>`).join("")}</ol></div>`], ["b", `<div class="c k r"><img src="img/icon/mark.png" width="60" height="60" alt="" style="border-radius:16px"><div><h3>${T("Мирас-тренер", "Мирас-тренер")}</h3><p class="mu sm" style="margin-top:3px">${T("Толық экранда, интернетсіз де ашылады.", "На весь экран, работает и без интернета.")}</p></div></div>`]] };
    }
  };
  var hrs = (b, w2) => {
    const m = (s) => {
      const [h, q] = s.split(":").map(Number);
      return h * 60 + q;
    };
    let d = m(w2) - m(b);
    if (d <= 0) d += 1440;
    return Math.round(d / 6) / 10;
  };
  var sideT = (kg) => {
    const p = logic_exports.plates(kg);
    return kg < 20 ? T("20 кг грифтен жеңіл: гантель ал", "Легче грифа 20 кг: возьми гантели") : !p.length ? T("Бос гриф, 20 кг", "Пустой гриф, 20 кг") : T("Гриф 20 кг, әр жаққа ", "Гриф 20 кг, с каждой стороны ") + p.map((x) => f(x)).join(" + ") + " " + T("кг", "кг");
  };

  // ../../app/js/run.js
  var cur = () => Math.max(0, Math.min(A.draft.i || 0, A.draft.ex.length - 1));
  var setNo = (e) => A.draft.s ?? (e.d.indexOf(0) < 0 ? e.d.length - 1 : e.d.indexOf(0));
  var full = (e) => e.pain || e.d.every(Boolean);
  var fs = (v) => `font-size:${[33, 33, 33, 33, 29, 25][Math.min(5, String(v).length)]}px`;
  var stp = (a, val2, un, lab, st2, input) => `<div class="stp"><button data-a="${a}" data-v="-1" aria-label="${lab}: −${f(st2)}">${ic("minus", 26)}</button>${input ? `<input id="rk" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="${lab}" style="${fs(val2)}" value="${val2}">` : `<b style="${fs(val2)}">${val2}</b>`}<button data-a="${a}" data-v="1" aria-label="${lab}: +${f(st2)}">${ic("plus", 26)}</button><small>${un}</small></div>`;
  var run = () => {
    const d = A.draft, i = cur(), e = d.ex[i], E = EX[e.id], j = setNo(e), hk = logic_exports.hasKg(e.id), sec = logic_exports.isSec(e.id), g2 = goal(e.id), st2 = logic_exports.stepOf(e.id, e.kg, cfg()), wu = !d.id && !e.d.some(Boolean) ? logic_exports.warmups(e.id, e.kg) : [], b = badge(g2);
    return [
      ["rt", `<div class="rt"><button class="ib" data-a="endopen" aria-label="${T("Аяқтау немесе шығу", "Завершить или выйти")}">${ic("x")}</button><div class="prog">${d.ex.map((x, n) => `<button data-a="goex" data-v="${n}" class="${n === i ? "n" : ""}" aria-label="${n + 1}. ${tt(EX[x.id].n)}" ${n === i ? 'aria-current="step"' : ""}><i style="--p:${x.pain ? 100 : x.d.filter(Boolean).length / x.d.length * 100}%"></i></button>`).join("")}</div><span id="el">${d.id ? ic("pen", 20) : mmss((Date.now() - d.t0) / 1e3)}</span></div>`],
      ["fm", filmBox(e.id)],
      ["rh", `<div class="rh"><div class="r sb up"><div class="f1"><h1 style="font-size:25px">${tt(E.n)}</h1><p class="mu" style="margin-top:5px">${T("Мақсат: ", "Цель: ")}<b style="color:#fff">${e.n} × ${e.goal}${sec ? " " + T("сек", "сек") : ""}</b>${b && !d.id ? ` <span class="tag ${g2.up > 0 ? "hot" : ""}" style="margin-left:4px">${b}</span>` : ""}</p></div>${PWA && E.yt ? `<button class="ro" style="background:${vidOn(e.id) ? "#fff;color:#000" : "#1e1d1c;color:#fff"}" data-a="vid" aria-pressed="${vidOn(e.id)}" aria-label="${T("Шын адамның видеосы", "Видео с человеком")}">${ic("vid")}</button>` : ""}<button class="ro" style="background:#1e1d1c;color:#fff" data-a="exopen" data-v="${e.id}" aria-label="${T("Техникасы мен жоспары", "Техника и план")}">${ic("info")}</button></div></div>`],
      ["pn", e.pain ? `<div class="pn"><p>${T("Ауырсынса, бұл жаттығуды жасама. Қатты ауырса немесе бірнеше күнде кетпесе, дәрігерге көрін.", "Если болит, не делай это упражнение. Если боль сильная или не проходит несколько дней, сходи к врачу.")}</p><button class="wide" style="background:#2a2826;color:#fff" data-a="pain">${T("Ауырмайды, қайтару", "Не болит, вернуть")}</button></div>` : `<div class="pn"><div class="two ${hk ? "" : "one"}">${hk ? stp("kg", f(e.kg), logic_exports.PER_HAND(e.id) ? T("кг, әр қолда", "кг в каждой руке") : T("кг", "кг"), T("Салмақ", "Вес"), st2, true) : ""}${stp("rep", e.v[j], sec ? T("секунд", "секунд") : T("рет", "повторов"), unit(e.id), sec ? 5 : 1)}</div>${E.type === "bar" ? `<div class="pl">${plateSvg(e.kg)}<span class="mu sm">${sideT(e.kg)}</span></div>` : ""}${wu.length ? `<p class="sm mu">${T("Алдымен қыздыр: ", "Сначала разминка: ")}<b style="color:#fff">${wu.map(([k, r]) => f(k) + " × " + r).join(", ")}</b></p>` : ""}<div class="sets">${e.v.map((q, n) => `<button data-a="set" data-v="${n}" class="${e.d[n] ? "on" : ""} ${n === j && !e.d[n] ? "n" : ""}" aria-pressed="${!!e.d[n]}" aria-label="${n + 1}-${T("айналым", "й подход")}: ${q} ${unit(e.id)}">${e.d[n] ? ic("ok", 17, 2.8) : ""}${q}</button>`).join("")}</div></div>`],
      ["rx", `<div class="r w" style="padding:2px 14px 0;gap:8px">${E.alt && !d.id && !e.d.some(Boolean) ? `<button class="mini" style="background:#1e1d1c;color:#fff;min-height:44px!important" data-a="alt">${T("Ауыстыру: ", "Заменить: ")}${tt(EX[E.alt].n)}</button>` : ""}${e.pain ? "" : `<button class="mini re" style="background:#1e1d1c;min-height:44px!important" data-a="pain">${T("Ауырды", "Больно")}</button>`}${!d.id && e.d.some(Boolean) && e.d.length < 6 ? `<button class="mini" style="background:#1e1d1c;color:#fff;min-height:44px!important" data-a="addset">${T("+ айналым", "+ подход")}</button>` : ""}</div>`]
    ];
  };
  var rate = () => {
    const e = A.draft.ex[A.rate];
    if (!e) return "";
    return `<p class="sm" style="margin-top:13px"><b>${tt(EX[e.id].n)}</b>: ${logic_exports.isSec(e.id) ? T("тағы қанша ұстай алар едің?", "сколько ещё смог бы держать?") : T("тағы неше рет жасай алар едің?", "сколько ещё раз смог бы?")}</p><div class="rate">${[[3, "3+", T("оңай болды", "легко")], [1, "1–2", T("дәл келді", "в самый раз")], [0, "0", T("шегім осы", "предел")]].map(([v, n, s]) => `<button data-a="rir" data-v="${v}" class="${e.rir === v ? "on" : ""}" aria-pressed="${e.rir === v}"><b>${logic_exports.isSec(e.id) ? { 3: "10+ с", 1: "5 с", 0: "0 с" }[v] : n}</b><br><span style="font-weight:500">${s}</span></button>`).join("")}</div>`;
  };
  var dock = () => {
    const d = A.draft, i = cur(), e = d.ex[i], j = setNo(e), done = d.ex.every(full);
    if (A.hold) {
      const l = Math.max(0, Math.ceil((A.hold.end - Date.now()) / 1e3));
      return `<div class="rest"><div class="r sb"><div><p class="mu sm">${T("Ұстап тұр", "Держи")}</p><b class="big" id="left">${mmss(l)}</b></div><button class="go" data-a="holdstop">${T("Тоқтату", "Стоп")}</button></div><div class="sl h"><i id="rb" style="width:${(l / A.hold.total * 100).toFixed(1)}%"></i></div></div>`;
    }
    if (A.rest) {
      const l = Math.max(0, Math.ceil((A.rest.end - Date.now()) / 1e3));
      return `<div class="rest"><div class="r sb"><div><p class="mu sm">${T("Демалыс", "Отдых")}</p><b class="big" id="left">${mmss(l)}</b></div><div class="r" style="gap:7px"><button data-a="more">+30 ${T("с", "с")}</button><button class="go" data-a="skip">${T("Өткізу", "Пропустить")}</button></div></div><div class="sl h"><i id="rb" style="width:${Math.min(100, l / A.rest.total * 100).toFixed(1)}%"></i></div>${A.rate != null ? rate() : ""}</div>`;
    }
    if (done && !d.id) return `<div class="rest">${A.rate != null ? rate().replace("margin-top:13px", "") : `<h3>${T("Бәрі жасалды", "Всё сделано")}</h3>`}<button class="go wide" style="background:var(--btn);margin-top:12px" data-a="finish">${T("Жаттығуды аяқтау", "Завершить тренировку")}</button></div>`;
    const pv = `<button data-a="goex" data-v="${i - 1}" ${i ? "" : "disabled"} aria-label="${T("Алдыңғы жаттығу", "Предыдущее упражнение")}">${ic("l", 26)}</button>`, nx = `<button data-a="goex" data-v="${i + 1}" ${i < d.ex.length - 1 ? "" : "disabled"} aria-label="${T("Келесі жаттығу", "Следующее упражнение")}">${ic("r", 26)}</button>`;
    const main2 = d.id ? `<button class="go" data-a="${e.d[j] ? "undone" : "done"}">${e.d[j] ? `${j + 1}-${T("айналымды алып тастау", "й подход убрать")}` : `${j + 1}-${T("айналымды белгілеу", "й подход отметить")}`}</button>` : e.d[j] || e.pain ? `<button class="go" style="background:#3a3735" data-a="${e.pain ? "goex" : "undone"}" data-v="${i + 1}">${e.pain ? T("Келесі жаттығу", "Дальше") : `${j + 1}-${T("айналымды қайтару", "й подход отменить")}`}</button>` : logic_exports.isSec(e.id) ? `<button class="go" data-a="hold"><span class="r">${ic("play", 22)}${e.v[j]} ${T("секунд", "секунд")}</span></button>` : `<button class="go" data-a="done">${j + 1}-${T("айналым дайын", "й подход готов")}</button>`;
    return `<div class="dk">${pv}${main2}${nx}</div>${d.id ? `<button class="wide" style="background:#fff;color:#000;margin-top:8px" data-a="finish">${T("Өзгерісті сақтау", "Сохранить изменения")}</button>` : ""}`;
  };
  var whyNow = (g2) => ({ kg: T("Бәрін орындадың, салмақ өседі", "Всё выполнено, вес растёт"), reps: T("Бәрін орындадың, қайталау саны өседі", "Всё выполнено, повторов будет больше"), sec: T("Толық ұстадың, уақыты өседі", "Продержался, время растёт"), limit: T("Шегіңе жеттің, салмақ сол күйі қалады", "Был предел, вес остаётся"), part: T("Сәл жетпеді, осы мақсатты қайталаймыз", "Чуть не хватило, повторим эту цель"), hard: T("Ауыр болды, тағы бір рет көреміз", "Было тяжело, попробуем ещё раз"), down: T("Екі рет ауыр болды, салмақ азаяды", "Два раза тяжело, вес снижаем"), pain: T("Ауырды, жеңілдетеміз", "Болело, облегчаем"), light: T("Жеңіл апта жүріп жатыр", "Идёт лёгкая неделя"), top: T("Ең жоғары деңгейдесің", "Ты на верхнем уровне") })[g2.why] || "";
  var result = () => {
    const { w: w2, rec } = A.result, n = w2.ex.reduce((a, e) => a + e.reps.length, 0), tn = logic_exports.tons(w2);
    return [
      ["i", `<div class="fin"><img src="img/cover/win.webp" alt=""><i class="fade"></i></div>`],
      ["h", `<div class="rh" style="text-align:center;margin-top:-64px;position:relative"><h1 style="font-size:36px">${T("Жарайсың!", "Отлично!")}</h1><p class="mu" style="margin-top:6px">${dayName(w2.kind)}</p></div>`],
      ["s", `<div class="pn"><div class="st" style="grid-template-columns:repeat(3,minmax(0,1fr));text-align:center"><div><b class="big" data-n="${w2.min || 0}">${w2.min || 0}</b><p class="mu">${T("минут", "минут")}</p></div><div><b class="big" data-n="${n}">${n}</b><p class="mu">${T("айналым", "подходов")}</p></div><div><b class="big" data-n="${tn / 1e3}" data-d="1">${f(tn / 1e3, 1)}</b><p class="mu">${T("тонна", "тонн")}</p></div></div></div>`],
      rec.length ? ["r", `<div class="pn" style="background:var(--btn)"><div class="r up">${ic("cup", 30)}<div><h3>${T("Жаңа рекорд", "Новый рекорд")}</h3><p style="margin-top:4px">${rec.map((id) => tt(EX[id].n)).join(", ")}</p></div></div></div>`] : null,
      ["g", `<div class="pn"><h2>${T("Келесі жолғы мақсат", "Цели на следующий раз")}</h2><ul class="li">${w2.ex.map((e) => {
        const g2 = goal(e.id), b = badge(g2);
        return `<li><div class="r sb"><b style="font-weight:600">${tt(EX[e.id].n)}</b>${b ? `<span class="tag ${g2.up > 0 ? "hot" : ""}">${b}</span>` : ""}</div><p class="mu sm" style="margin-top:4px">${target(g2)}${whyNow(g2) ? ". " + whyNow(g2) : ""}</p></li>`;
      }).join("")}</ul>${w2.ex.some((e) => goal(e.id).why === "adapt") ? `<p class="mu sm">${T("Алғашқы екі аптада буын мен сіңір үйренеді, сондықтан салмақ тек «оңай» десең өседі.", "Первые две недели привыкают суставы и связки, поэтому вес растёт, только если было легко.")}</p>` : ""}</div>`]
    ];
  };
  var resultDock = () => `<button class="go wide" data-a="okres">${T("Дайын", "Готово")}</button>`;

  // ../../app/js/start.js
  var ob0 = () => ({ s: 0, name: "", sex: "m", age: "", h: "", kg0: "", goal: "", exp: "back", wdays: [1, 3, 5], sick: 0, creOn: 0 });
  var N = 5;
  var obCfg = (o) => {
    const p = { ...logic_exports.PDEF, name: o.name.trim(), sex: o.sex, age: logic_exports.num(o.age) || 20, h: logic_exports.num(o.h) || 175, kg0: logic_exports.num(o.kg0) || 70, goal: logic_exports.num(o.goal) || (logic_exports.num(o.kg0) || 70) + 3, exp: o.sick ? "new" : o.exp };
    return logic_exports.makeCfg({ wdays: o.wdays, creOn: !!o.creOn && !o.sick }, p, p.kg0);
  };
  var inp = (k, n, mode, ph) => `<label>${n}<input data-ob="${k}" id="ob-${k}" inputmode="${mode}" autocomplete="off" enterkeyhint="next" placeholder="${ph}" value="${esc(A.ob[k])}"></label>`;
  var start = () => {
    const o = A.ob, s = o.s, c2 = s === N ? obCfg(o) : null, next = (t = T("Келесі", "Дальше")) => `<div class="r">${s ? `<button class="ro l" data-a="obback" aria-label="${T("Артқа", "Назад")}">${ic("l", 26)}</button>` : ""}<button class="go wide" data-a="obnext">${t}</button></div>`;
    const body = [
      () => `<div class="lg">${logo(44)}<span>${T("Мирас-тренер", "Мирас-тренер")}</span></div><h1>${T("Күшіңді апта сайын арттыр", "Становись сильнее каждую неделю")}</h1><p class="mu">${T("Жаттығу, тамақ, су мен ұйқы бір жерде. Келесі салмақты қосымша өзі есептейді.", "Тренировки, еда, вода и сон в одном месте. Следующий вес приложение считает само.")}</p>${A.install ? `<button class="go wide" data-a="installopen">${T("Басты экранға қос", "Добавить на экран «Домой»")}</button><button class="wide" style="background:#1b1a19;color:#fff;margin-top:-6px" data-a="obnext">${T("Браузерде жалғастыру", "Продолжить в браузере")}</button>` : `<button class="go wide" data-a="obnext">${T("Бастау", "Начать")}</button>`}<div class="r sb"><button style="background:none;padding:0 4px;color:#fff" data-a="impopen">${T("Кодтан қалпына келтіру", "Восстановить из кода")}</button><div style="width:132px">${seg("lang", [[0, "ҚАЗ"], [1, "РУС"]], L.i)}</div></div>`,
      () => `<h1>${T("Танысайық", "Познакомимся")}</h1>${inp("name", T("Атың", "Имя"), "text", T("Мысалы: Мирас", "Например: Мирас"))}<label>${T("Жыныс", "Пол")}</label>${seg("obset", [["sex:m", T("Ер", "Мужской")], ["sex:f", T("Әйел", "Женский")]], "sex:" + o.sex)}${inp("age", T("Жас", "Возраст"), "numeric", "20")}${next()}`,
      () => `<h1>${T("Бойың мен салмағың", "Рост и вес")}</h1><div class="fg">${inp("h", T("Бой, см", "Рост, см"), "numeric", "180")}${inp("kg0", T("Салмақ, кг", "Вес, кг"), "decimal", "70")}</div>${inp("goal", T("Мақсатты салмақ, кг", "Желаемый вес, кг"), "decimal", "73")}<p class="mu sm">${T("Калория, ақуыз, су және бастапқы салмақтар осыдан есептеледі.", "По ним считаются калории, белок, вода и стартовые веса.")}</p>${next()}`,
      () => `<h1>${T("Жаттығу", "Тренировки")}</h1><p>${T("Тәжірибең қандай?", "Какой у тебя опыт?")}</p><div style="display:grid;gap:8px">${Object.entries({ new: T("Жаңадан бастадым", "Только начинаю"), back: T("Бұрын жаттықтым, үзіліс болды", "Занимался раньше, был перерыв"), pro: T("Тұрақты жаттығып жүрмін", "Занимаюсь постоянно") }).map(([v, n]) => `<button class="opt ${o.exp === v ? "on" : ""}" data-a="obset" data-v="exp:${v}" aria-pressed="${o.exp === v}">${n}</button>`).join("")}</div><p>${T("Қай күндері барасың?", "В какие дни будешь ходить?")}</p><div class="wk">${[1, 2, 3, 4, 5, 6, 0].map((q) => `<button class="day ${o.wdays.includes(q) ? "y" : ""}" style="height:44px" data-a="obday" data-v="${q}" aria-pressed="${o.wdays.includes(q)}">${wd2(q)}</button>`).join("")}</div>${next()}`,
      () => `<h1>${T("Денсаулық", "Здоровье")}</h1><p>${T("Жүрек, қан қысымы, буын ауруы немесе жарақат бар ма?", "Есть болезни сердца, давление, проблемы с суставами или травмы?")}</p>${seg("obset", [["sick:0", T("Жоқ", "Нет")], ["sick:1", T("Бар", "Есть")]], "sick:" + o.sick)}${o.sick ? `<p class="warn" style="background:#1b1a19">${ic("pain", 26)}<span>${T("Алдымен дәрігермен кеңес. Бастапқы салмақтарды жеңіл қоямын.", "Сначала посоветуйся с врачом. Стартовые веса поставлю лёгкие.")}</span></p>` : `<p>${T("Креатин ішесің бе?", "Принимаешь креатин?")}</p>${seg("obset", [["creOn:0", T("Жоқ", "Нет")], ["creOn:1", T("Иә", "Да")]], "creOn:" + o.creOn)}`}${next(T("Жоспарымды көрсет", "Показать мой план"))}`,
      () => `<h1>${c2.p.name ? esc(c2.p.name) + ", " : ""}${T("жоспарың дайын", "план готов")}</h1><div class="pn" style="margin:0"><div class="st"><div><b class="big">${f(c2.kcal)}</b><p class="mu">${T("ккал күніне", "ккал в день")}</p></div><div><b class="big">${f(c2.protein)}<small> ${T("г", "г")}</small></b><p class="mu">${T("ақуыз", "белок")}</p></div><div><b class="big">${f(c2.waterMl / 1e3)}<small> л</small></b><p class="mu">${T("су", "вода")}</p></div><div><b class="big">${kgs(c2.goal)}</b><p class="mu">${T("мақсат", "цель")}</p></div></div></div><p class="mu sm">${T(`Аптасына ${c2.wdays.length} жаттығу: кеуде, арқа, аяқ кезектесіп отырады.`, `Тренировок в неделю: ${c2.wdays.length}. Грудь, спина и ноги чередуются.`)}</p>${next(T("Кеттік", "Поехали"))}`
    ][s]();
    return [["ob" + s, `<div class="ob dark"><div class="bg"><img src="img/cover/splash.webp" alt=""></div>${s ? `<div class="obd">${Array.from({ length: N }, (_, i) => `<i class="${i < s ? "y" : ""}"></i>`).join("")}</div>` : ""}${body}</div>`]];
  };
  var obErr = (o) => {
    const n = logic_exports.num, bad = (v, a, b) => {
      const x = n(v);
      return x == null || x < a || x > b;
    };
    if (o.s === 1) return !o.name.trim() ? ["name", T("Атыңды жаз.", "Напиши имя.")] : bad(o.age, 14, 90) ? ["age", T("Жасыңды тексер: 14–90.", "Проверь возраст: 14–90.")] : null;
    if (o.s === 2) return bad(o.h, 130, 220) ? ["h", T("Бойыңды сантиметрмен жаз: 130–220.", "Рост в сантиметрах: 130–220.")] : bad(o.kg0, 35, 200) ? ["kg0", T("Салмағыңды тексер: 35–200 кг.", "Проверь вес: 35–200 кг.")] : bad(o.goal, 40, 200) ? ["goal", T("Мақсатты салмақты жаз: 40–200 кг.", "Напиши желаемый вес: 40–200 кг.")] : null;
    if (o.s === 3) return o.wdays.length ? null : ["", T("Кемінде бір күнді таңда.", "Выбери хотя бы один день.")];
    return null;
  };

  // ../../app/js/film.js
  var FRAMES = { n: 20, cols: 5, w: 720, h: 540 };
  var ALT = 16;
  var main = /* @__PURE__ */ new Set(["bench", "incline", "press", "lateral", "tri", "pull", "row", "cable", "face", "curl", "squat", "rdl", "legpress", "legcurl", "calf", "plank"]);
  var frames = (id) => main.has(id) ? FRAMES.n : ALT;
  var sheets2 = {};
  var sheet = (id) => sheets2[id] || (sheets2[id] = (() => {
    const o = { ok: false, img: new Image() };
    o.img.decoding = "async";
    o.img.onload = () => {
      (o.img.decode?.() || Promise.resolve()).catch(() => {
      }).then(() => {
        o.ok = true;
        draw(true);
      });
    };
    o.img.onerror = () => {
      delete sheets2[id];
    };
    const old = Object.keys(sheets2);
    if (old.length > 3) delete sheets2[old[0]];
    o.img.src = `img/ex/${id}.webp`;
    return o;
  })());
  var preload = (id) => {
    if (EX[id]) sheet(id);
  };
  var film = { on: ls.get("film") ?? !matchMedia("(prefers-reduced-motion:reduce)").matches, slow: false, t: 0, drag: null };
  var UP = 1250;
  var DOWN = 2150;
  var HOLD = 380;
  var REST = 520;
  var LOOP = UP + DOWN + HOLD + REST;
  var ease = (q) => {
    q = Math.max(0, Math.min(1, q));
    return q * q * (3 - 2 * q);
  };
  var phase = (id, ms) => {
    const E = EX[id], x = ms % LOOP, a = E.low ? DOWN : UP, b = E.low ? UP : DOWN;
    if (E.hold) return [0.5 - 0.5 * Math.cos(ms / 1500), 0];
    if (x < a) return [ease(x / a), 0];
    if (x < a + HOLD) return [1, 1];
    if (x < a + HOLD + b) return [1 - ease((x - a - HOLD) / b), 1];
    return [0, 0];
  };
  var paint = (c2, id, q) => {
    const s = sheet(id);
    if (!s.ok) return;
    const n = frames(id), { w: w2, h } = FRAMES, cols = n === ALT ? 4 : FRAMES.cols, x = c2.getContext("2d"), f2 = q * (n - 1), i = Math.floor(f2), k = f2 - i;
    const put2 = (j, a) => {
      x.globalAlpha = a;
      x.drawImage(s.img, j % cols * w2, Math.floor(j / cols) * h, w2, h, 0, 0, w2, h);
    };
    x.globalCompositeOperation = "copy";
    put2(i, 1);
    x.globalCompositeOperation = "source-over";
    if (k > 0.02 && i + 1 < n) put2(i + 1, k);
    x.globalAlpha = 1;
    c2.dataset.ok = 1;
  };
  var last = 0;
  function draw(force) {
    const vis = [...document.querySelectorAll("canvas[data-film]")].filter((c2) => {
      const b = c2.getBoundingClientRect();
      return b.width && b.bottom > 0 && b.top < innerHeight;
    });
    if (!vis.length) return;
    for (const c2 of vis) {
      const id = c2.dataset.film, [q, k] = phase(id, film.t), v = film.drag ?? q, key = v.toFixed(3);
      if (force || c2.dataset.q !== key) {
        c2.dataset.q = key;
        paint(c2, id, v);
      }
      film.cue?.(c2, id, k);
    }
  }
  var loop = (ts) => {
    requestAnimationFrame(loop);
    const d = ts - last;
    if (d < 24) return;
    last = ts;
    if (document.hidden) return;
    if (film.on && film.drag == null) film.t += Math.min(d, 100) * (film.slow ? 0.4 : 1);
    draw();
  };
  requestAnimationFrame(loop);
  var toggle = () => {
    film.on = !film.on;
    ls.set("film", film.on);
  };
  var grab = null;
  document.addEventListener("pointerdown", (e) => {
    const c2 = e.target.closest?.("canvas[data-film]");
    if (c2) grab = { c: c2, x: e.clientX, q: +c2.dataset.q || 0, id: e.pointerId, moved: false };
  });
  document.addEventListener("pointermove", (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const dx = e.clientX - grab.x;
    if (Math.abs(dx) > 6) grab.moved = true;
    if (grab.moved) film.drag = Math.max(0, Math.min(1, grab.q + dx / (grab.c.clientWidth * 0.6)));
  });
  var end = (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const g2 = grab;
    grab = null;
    if (!g2.moved) {
      if (e.type === "pointerup") film.tap?.(g2.c);
      return;
    }
    film.drag = null;
  };
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", end);

  // ../../app/js/app.js
  var { today: today4, add: add3, num: num2 } = logic_exports;
  var M = $("view");
  var dark = () => A.ob || A.result || A.run && A.draft;
  var VIEWS = { home, gym, food, grow, set };
  var was = "";
  var seen = today4();
  var render = () => {
    fresh();
    if (firstRun() && !A.ob) A.ob = ob0();
    if (A.ob && S.app.profile) A.ob = null;
    const mode = A.ob ? "ob" : A.result ? "res" : A.run && A.draft ? "run" : A.tab, key = mode + (mode === "run" ? cur() : mode === "ob" ? A.ob.s : "");
    document.body.className = dark() ? "dark" : "";
    $("tc").content = dark() ? "#000000" : "#ebeae8";
    if (was !== key) {
      M.className = "nu";
      scrollTo(0, 0);
      clearTimeout(render.t);
      render.t = setTimeout(() => M.className = "", 650);
    }
    mount(M, mode === "ob" ? start() : mode === "res" ? result() : mode === "run" ? run() : VIEWS[mode]());
    const dk = $("dock");
    dk.hidden = !(mode === "run" || mode === "res");
    if (!dk.hidden) mount(dk.firstElementChild, [["d", mode === "res" ? resultDock() : dock()]]);
    M.style.paddingBottom = dk.hidden ? "" : dk.offsetHeight + 8 + "px";
    $("nav").innerHTML = TABS.map(([h, i, n]) => `<a href="#${h}" class="${h === A.tab ? "on" : ""}" ${h === A.tab ? 'aria-current="page"' : ""}>${ic(i, 24)}${n()}</a>`).join("");
    const first = was !== key;
    was = key;
    if (first && mode === "res") {
      countUp(M);
      if (A.result.rec.length || works().length === 1) setTimeout(confetti, 350);
    }
    if (first && mode === "run") {
      preload(A.draft.ex[cur()].id);
      setTimeout(() => A.draft && preload(A.draft.ex[cur() + 1]?.id), 1500);
    }
    drawSheet();
    note();
    if (PWA) watch();
  };
  var note = () => {
    const n = $("note"), sp = $("splash");
    if (sp && (ok() || st.late)) {
      sp.classList.add("bye");
      setTimeout(() => sp.remove(), 420);
    }
    if (st.failed) {
      n.hidden = false;
      n.innerHTML = `${T("Соңғы жазба сақталмады.", "Последняя запись не сохранилась.")}<button class="mini" data-a="retry">${T("Қайталау", "Повторить")}</button>`;
    } else if (!ok() && st.late) {
      n.hidden = false;
      n.textContent = T("Деректер жүктелмеді. Claude аккаунтыңа кіріп, интернетті тексер.", "Данные не загрузились. Войди в аккаунт Claude и проверь интернет.");
    } else n.hidden = true;
  };
  var go = (h) => {
    A.sheet = null;
    A.run = false;
    A.result = null;
    if (location.hash.slice(1) === h || h === "home" && !location.hash) {
      A.tab = h;
      render();
      scrollTo(0, 0);
    } else location.hash = h;
  };
  var route = () => {
    const h = location.hash.slice(1);
    A.tab = VIEWS[h] ? h : "home";
    A.ask = "";
    A.all = false;
    render();
  };
  var shut = 0;
  var drawSheet = () => {
    const e = $("sheet");
    if (!A.sheet) {
      if (e.open && !shut) {
        e.classList.add("bye");
        shut = setTimeout(() => {
          shut = 0;
          e.classList.remove("bye");
          e.style.transform = "";
          e.close();
          document.body.append($("toast"));
          $("shc")._c = null;
          $("shc").innerHTML = "";
        }, 210);
      }
      return;
    }
    const s = sheets[A.sheet.n]?.(A.sheet);
    if (!s) {
      A.sheet = null;
      return drawSheet();
    }
    if (shut) {
      clearTimeout(shut);
      shut = 0;
      e.classList.remove("bye");
      $("shc")._c = null;
      $("shc").innerHTML = "";
    }
    e.style.transform = "";
    $("sht").textContent = s.t;
    mount($("shc"), s.p.filter(Boolean));
    if (!e.open) {
      e.showModal();
      $("shc").scrollTop = 0;
    }
  };
  var open = (n, v) => {
    const other = A.sheet && A.sheet.n !== n;
    A.sheet = { n, v };
    A.ask = "";
    if (other) {
      $("shc")._c = null;
      $("shc").innerHTML = "";
    }
    render();
    if (other) $("shc").scrollTop = 0;
  };
  var close = () => {
    A.sheet = null;
    A.sh = null;
    A.ask = "";
    A.code = "";
    render();
  };
  {
    const e = $("sheet");
    let y0 = null, dy = 0, t0 = 0;
    e.addEventListener("cancel", (x) => {
      x.preventDefault();
      close();
    });
    e.addEventListener("click", (x) => {
      if (x.target === e) {
        const b = e.getBoundingClientRect();
        if (x.clientY < b.top) close();
      }
    });
    const h = e.querySelector(".sh");
    h.addEventListener("pointerdown", (x) => {
      if (x.target.closest("button")) return;
      y0 = x.clientY;
      dy = 0;
      t0 = Date.now();
      h.setPointerCapture(x.pointerId);
    });
    h.addEventListener("pointermove", (x) => {
      if (y0 == null) return;
      dy = Math.max(0, x.clientY - y0);
      e.style.transform = `translateY(${dy}px)`;
    });
    const up = () => {
      if (y0 == null) return;
      y0 = null;
      if (dy > 110 || dy > 30 && dy / (Date.now() - t0) > 0.5) close();
      else e.style.transform = "";
    };
    h.addEventListener("pointerup", up);
    h.addEventListener("pointercancel", up);
    e.addEventListener("touchmove", (x) => {
      const c2 = $("shc");
      if (!c2.contains(x.target) || c2.scrollHeight <= c2.clientHeight) x.preventDefault();
    }, { passive: false });
  }
  var lock = null;
  var wake = async (on) => {
    try {
      if (on && !lock && !document.hidden) {
        lock = await navigator.wakeLock.request("screen");
        lock.addEventListener("release", () => lock = null);
      } else if (!on && lock) {
        await lock.release();
        lock = null;
      }
    } catch (e) {
    }
  };
  var ex = () => A.draft.ex[cur()];
  var restFor = (id) => cfg().rests?.[id] || EX[id].rest;
  var setDone = (v) => {
    const d = A.draft, i = cur(), e = ex(), j = setNo(e);
    if (v != null) e.v[j] = v;
    e.d[j] = 1;
    d.s = null;
    d.last = Date.now();
    hap();
    if (!d.id) {
      const all = e.d.every(Boolean), end2 = d.ex.every(full), s = restFor(e.id);
      A.rate = all ? i : null;
      A.rest = end2 ? null : { end: Date.now() + s * 1e3, total: s };
      if (all && !end2) {
        let n = d.ex.findIndex((x, k) => k > i && !full(x));
        if (n < 0) n = d.ex.findIndex((x) => !full(x));
        d.i = n;
      } else if (!all) {
        const n = e.d.indexOf(0);
        if (e.v[j] < e.goal) e.v[n] = e.v[j];
      }
    }
    sd();
    render();
  };
  var tick = () => {
    if (A.run && A.draft && !A.draft.id && $("el")) $("el").textContent = mmss((Date.now() - A.draft.t0) / 1e3);
    const c2 = A.hold || A.rest;
    if (!c2) return;
    const l = (c2.end - Date.now()) / 1e3;
    if (l > 0) {
      if ($("left")) {
        $("left").textContent = mmss(Math.ceil(l));
        $("rb").style.width = Math.min(100, l / c2.total * 100) + "%";
      }
      return;
    }
    if (cfg().sound) beep(880, 2);
    hap();
    if (A.hold) {
      const n = A.hold.total;
      A.hold = null;
      setDone(n);
      return;
    }
    A.rest = null;
    A.rate = null;
    render();
    if (!document.hidden) toast(T("Демалыс бітті, келесі айналым", "Отдых окончен, следующий подход"));
  };
  setInterval(tick, 250);
  var roll = () => {
    if (seen !== today4()) {
      seen = today4();
      A.calM = 0;
      A.fday = null;
      render();
    }
  };
  setInterval(roll, 2e4);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    roll();
    tick();
    if (A.run && A.draft) wake(true);
  });
  var set2 = (id, v) => {
    const e = $(id);
    if (e) e.value = v;
  };
  var val = (id) => num2($(id)?.value ?? "");
  var saved = () => {
    hap();
    toast(T("Сақталды", "Сохранено"));
  };
  var items = (d) => [...day(d).items || []];
  var fd = () => A.fday || today4();
  var mid = (e) => {
    const p = e?.parentElement;
    if (p) p.scrollTo({ left: e.offsetLeft - (p.clientWidth - e.offsetWidth) / 2, behavior: "smooth" });
  };
  var undoable = (d, msg) => {
    A.undo = { d, items: day(d).items || [], veg: day(d).veg || {} };
    hap();
    return () => toast(msg, ["undo", T("Қайтару", "Отменить")]);
  };
  var act = {
    tab: (b) => go(b.v),
    close,
    retry,
    goto(b) {
      b.v === "w" ? open("water") : b.v === "s" ? act.sleepopen() : b.v === "c" ? act.cre() : go("food");
    },
    lang(b) {
      L.i = b.v === "" || b.v == null ? 1 - L.i : +b.v;
      ls.set("lang", L.i ? "ru" : "kk");
      statics();
      render();
    },
    // жаттығу
    kind(b) {
      A.kind = b.v;
      render();
    },
    start(b) {
      if (!A.draft) {
        if (!ok()) {
          toast(T("Деректер жүктелгенше күте тұр.", "Подожди, данные загружаются."));
          return;
        }
        A.draft = newDraft(b.v || logic_exports.nextKind(works()));
        sd();
      } else if (!A.draft.id) {
        const d = A.draft, gap = Date.now() - (d.last || d.t0);
        if (gap > 18e5) {
          d.t0 += gap;
          if (d.last) d.last += gap;
          sd();
        }
      }
      audio();
      A.sheet = null;
      A.result = null;
      A.run = true;
      A.rest = A.hold = A.rate = null;
      wake(true);
      render();
    },
    goex(b) {
      const n = +b.v;
      if (n < 0 || n >= A.draft.ex.length) return;
      A.draft.i = n;
      A.draft.s = null;
      A.hold = null;
      sd();
      render();
    },
    kg(b) {
      const e = ex(), s = logic_exports.stepOf(e.id, b.v < 0 ? e.kg - 0.01 : e.kg, cfg()), k = e.kg / s, n = b.v > 0 ? Math.floor(k + 1.0001) * s : Math.ceil(k - 1.0001) * s;
      e.kg = Math.max(0, Math.min(500, Math.round(n * 100) / 100));
      set2("rk", f(e.kg));
      sd();
      render();
    },
    rep(b) {
      const e = ex(), j = setNo(e), s = logic_exports.isSec(e.id) ? 5 : 1;
      e.v[j] = Math.max(0, Math.min(999, e.v[j] + b.v * s));
      sd();
      render();
    },
    set(b) {
      A.draft.s = +b.v;
      sd();
      render();
    },
    done() {
      audio();
      setDone();
    },
    undone() {
      const e = ex();
      e.d[setNo(e)] = 0;
      A.rest = null;
      A.rate = null;
      sd();
      render();
    },
    addset() {
      const e = ex();
      e.v.push(e.v.at(-1));
      e.d.push(0);
      A.draft.s = null;
      sd();
      render();
    },
    hold() {
      audio();
      const e = ex(), s = e.v[setNo(e)] || 20;
      A.rest = null;
      A.hold = { end: Date.now() + s * 1e3, total: s, t0: Date.now() };
      render();
    },
    holdstop() {
      const s = Math.round((Date.now() - A.hold.t0) / 1e3);
      A.hold = null;
      if (s < 3) {
        render();
        return;
      }
      setDone(s);
    },
    pain() {
      const e = ex();
      e.pain = !e.pain;
      sd();
      render();
      if (e.pain) toast(T("Келесі жолы бұл жаттығуға жеңіл салмақ қойылады.", "В следующий раз вес для этого упражнения будет меньше."));
    },
    alt() {
      const e = ex(), g2 = goal(EX[e.id].alt);
      A.draft.ex[cur()] = { id: g2.id, kg: g2.kg, goal: g2.reps, n: g2.n, light: g2.light || void 0, pain: false, v: Array(g2.n).fill(g2.reps), d: Array(g2.n).fill(0) };
      sd();
      render();
    },
    more() {
      if (A.rest) {
        A.rest.end = Math.max(Date.now(), A.rest.end) + 3e4;
        A.rest.total += 30;
        tick();
      }
    },
    skip() {
      A.rest = null;
      A.rate = null;
      render();
    },
    rir(b) {
      const e = A.draft.ex[A.rate];
      if (!e) return;
      e.rir = +b.v;
      sd();
      hap();
      render();
      const r = A.rate;
      setTimeout(() => {
        if (A.rate === r) {
          A.rate = null;
          if (A.run && A.draft) render();
        }
      }, 520);
    },
    endopen: () => open("end"),
    leave() {
      A.sheet = null;
      A.run = false;
      wake(false);
      render();
    },
    cancel() {
      if (!A.draft.id && A.ask !== "cancel" && A.draft.ex.some((e) => e.d.some(Boolean))) {
        A.ask = "cancel";
        render();
        return;
      }
      A.ask = "";
      A.draft = null;
      sd();
      A.run = false;
      A.rest = A.hold = A.rate = null;
      A.sheet = null;
      wake(false);
      render();
    },
    finish() {
      const d = A.draft, xs = d.ex.filter((e) => e.pain || e.d.some(Boolean)).map((e) => ({ id: e.id, kg: e.kg, goal: e.goal, n: e.n, pain: !!e.pain, reps: e.v.filter((_, j) => e.d[j]), ...e.rir != null && { rir: e.rir }, ...e.light && { light: true } }));
      if (!xs.length) {
        toast(T("Әлі бірде-бір айналым белгіленбеді.", "Пока не отмечен ни один подход."));
        return;
      }
      if (!ok()) {
        toast(T("Қазір сақтай алмаймын. Интернет қосылғанда қайта бас.", "Сейчас не сохранить. Нажми снова, когда появится интернет."));
        return;
      }
      const end2 = d.last || Date.now(), date = d.date || logic_exports.iso(new Date(end2)), id = d.id || date + "-" + Date.now().toString(36), min = d.id ? d.min : Math.max(1, Math.min(300, Math.round((end2 - d.t0) / 6e4))), w2 = { date, kind: d.kind, ex: xs, ...min && { min } };
      const edit = !!d.id;
      A.draft = null;
      sd();
      A.run = false;
      A.rest = A.hold = A.rate = null;
      A.sheet = null;
      A.kind = null;
      wake(false);
      saveWork(id, w2);
      fresh();
      if (edit) {
        render();
        saved();
        return;
      }
      A.result = { w: { ...w2, id }, rec: logic_exports.records({ ...w2, id }, works()) };
      if (cfg().sound) beep(660, 3);
      render();
    },
    okres() {
      A.result = null;
      go("home");
      render();
    },
    edit(b) {
      if (A.draft && !A.draft.id) {
        toast(T("Алдымен басталған жаттығуды аяқта.", "Сначала заверши начатую тренировку."));
        return;
      }
      A.draft = editDraft(works().find((w2) => w2.id === b.v));
      sd();
      A.sheet = null;
      A.run = true;
      render();
    },
    workopen: (b) => open("work", b.v),
    workdel(b) {
      if (A.ask !== "d" + b.v) {
        A.ask = "d" + b.v;
        render();
        return;
      }
      A.sheet = null;
      A.ask = "";
      saveWork(b.v, null);
      toast(T("Өшірілді", "Удалено"));
    },
    exopen(b) {
      preload(b.v);
      open("ex", b.v);
    },
    film() {
      toggle();
      A.play = film.on;
      render();
    },
    slow() {
      A.slow = film.slow = !film.slow;
      if (!film.on) act.film();
      render();
    },
    vid() {
      act.vidset({ v: A.vid ? "0" : "1" });
    },
    vidset(b) {
      A.vid = b.v === "1";
      ls.set("vid", A.vid);
      if (A.vid && navigator.onLine === false) toast(T("Видео үшін интернет керек", "Для видео нужен интернет"));
      render();
    },
    swap(b) {
      const s = { ...cfg().swap };
      if (b.to) s[b.v] = b.to;
      else delete s[b.v];
      saveCfg({ swap: s });
      open("ex", b.to || b.v);
      toast(b.to ? T("Бағдарламада ауыстырылды", "Заменено в программе") : T("Қайтарылды", "Возвращено"));
    },
    stepset(b) {
      const id = b.id, db2 = /^db/.test(EX[id].type), L2 = db2 ? [1, 2, 2.5, 5] : [1.25, 2.5, 5, 10], c2 = logic_exports.stepOf(id, goal(id).kg, cfg()), i = L2.reduce((x, v, k) => Math.abs(v - c2) < Math.abs(L2[x] - c2) ? k : x, 0), n = L2[Math.max(0, Math.min(L2.length - 1, i + +b.v))];
      saveCfg({ steps: { ...cfg().steps, [id]: n } });
    },
    restset(b) {
      const id = b.id;
      saveCfg({ rests: { ...cfg().rests, [id]: Math.max(15, Math.min(420, restFor(id) + +b.v)) } });
    },
    cal(b) {
      A.calM = Math.max(-36, Math.min(12, A.calM + +b.v));
      render();
    },
    dayopen: (b) => open("day", b.v),
    all() {
      A.all = true;
      render();
    },
    pick(b, e) {
      A.pick = b.v;
      render();
      mid(e);
    },
    // тамақ
    meal(b) {
      A.meal = b.v;
      render();
    },
    cat(b, e) {
      A.cat = b.v;
      render();
      mid(e);
    },
    fday(b) {
      const d = add3(fd(), +b.v);
      A.fday = d >= today4() ? null : d;
      render();
    },
    fdset(b) {
      A.fday = b.v === today4() ? null : b.v;
      go("food");
    },
    eat(b) {
      const d = fd(), m = mealNow();
      A.meal = m;
      const own = b.v.startsWith("x:") && cfg().foods[+b.v.slice(2)], done = undoable(d, own ? own.n : `${tt(FOOD[b.v].n)}: +${f(FOOD[b.v].p)} ${T("г ақуыз", "г белка")}`);
      if (own) {
        const it = items(d), i = it.findIndex((x) => x.m === m && x.n === own.n);
        if (i >= 0) {
          const q = (it[i].q || 1) + 1;
          it[i] = { ...it[i], q, p: own.p * q, k: own.k * q };
        } else it.push({ m, n: own.n, q: 1, p: own.p, k: own.k, t: (/* @__PURE__ */ new Date()).toTimeString().slice(0, 5), ...own.i && { i: own.i } });
        saveDay(d, { items: it });
      } else addFood(d, m, b.v);
      done();
    },
    undo() {
      const u = A.undo;
      if (!u) return;
      A.undo = null;
      hideToast();
      saveDay(u.d, { items: u.items, veg: u.veg });
    },
    q(b) {
      const d = fd(), it = items(d), i = it[b.v];
      if (!i) return;
      const o = foodOf(i), q0 = i.q || 1, q = Math.round((q0 + b.s * (o.F?.st || 0.5)) * 1e4) / 1e4;
      if (q < 0.05) {
        act.itemdel(b);
        return;
      }
      it[b.v] = o.F ? { ...i, ...logic_exports.makeItem(o.id, i.m, q, i.t) } : { ...i, q, p: Math.round(i.p / q0 * q * 100) / 100, k: Math.round(i.k / q0 * q) };
      saveDay(d, { items: it });
    },
    itemopen: (b) => open("item", +b.v),
    itemdel(b) {
      const d = fd(), done = undoable(d, T("Алып тасталды", "Убрано"));
      A.sheet = null;
      saveDay(d, { items: items(d).filter((_, i) => i !== +b.v) });
      done();
    },
    combo(b) {
      const d = fd(), done = undoable(d, T("Дайын мәзір қосылды", "Меню добавлено")), t = (/* @__PURE__ */ new Date()).toTimeString().slice(0, 5);
      A.meal = b.v;
      saveDay(d, { items: [...items(d), ...Object.entries(COMBO[b.v]).map(([id, q]) => logic_exports.makeItem(id, b.v, q, t))], veg: { ...day(d).veg, ...["salad", "apple", "banana"].some((x) => COMBO[b.v][x]) && { [b.v]: true } } });
      done();
    },
    again() {
      const d = fd(), m = mealNow(), done = undoable(d, T("Кешегі ас қосылды", "Вчерашнее добавлено"));
      saveDay(d, { items: [...items(d), ...items(add3(d, -1)).filter((i) => i.m === m)] });
      done();
    },
    veg(b, e) {
      const d = fd();
      hap();
      saveDay(d, { veg: { ...day(d).veg, [b.v]: e.getAttribute("aria-pressed") !== "true" } });
    },
    ownopen() {
      A.oi = null;
      open("own");
    },
    ownimg(b) {
      A.oi = A.oi === b.v ? null : b.v;
      render();
    },
    ownsave() {
      const n = $("fn").value.trim(), p = val("fp"), k = val("fk");
      if (!n || p == null || k == null) {
        toast(T("Атын, ақуызын және калориясын жаз.", "Напиши название, белок и калории."));
        return;
      }
      if (!ok()) return;
      saveCfg({ foods: [{ n, p, k, ...A.oi && { i: A.oi } }, ...cfg().foods.filter((o) => o.n !== n)].slice(0, 60) });
      A.sheet = null;
      fresh();
      act.eat({ v: "x:0" });
    },
    owndel(b) {
      if (A.ask !== "o" + b.v) {
        A.ask = "o" + b.v;
        render();
        return;
      }
      A.ask = "";
      saveCfg({ foods: cfg().foods.filter((_, i) => i !== +b.v) });
    },
    // су, ұйқы, креатин
    water(b) {
      const v = +b.v, d = b.d || today4(), was2 = logic_exports.waterOf(day(d));
      hap();
      if (v > 0) A.lastMl = v;
      else A.lastMl = 0;
      setMl(d, was2 + v);
      if (was2 < waterGoal(d) && was2 + v >= waterGoal(d)) toast(T("Бүгінгі су толық ішілді", "Норма воды на сегодня выполнена"));
    },
    wateropen: (b) => open("water", b.v),
    mstep(b) {
      set2("wm", Math.max(0, (val("wm") || 0) + +b.v));
    },
    msave(b) {
      const v = val("wm");
      if (v == null || v > 9e3) {
        toast(T("0–9000 мл аралығында жаз.", "Введи от 0 до 9000 мл."));
        return;
      }
      A.sheet = null;
      setMl(b.v || today4(), v);
      saved();
    },
    wgoal(b) {
      saveCfg({ waterMl: Math.max(500, Math.min(6e3, cfg().waterMl + +b.v)) });
    },
    wauto() {
      dropCfg("waterMl", "water");
    },
    unit(b) {
      saveCfg({ unit: b.v });
    },
    sleepopen() {
      A.sh = null;
      open("sleep");
    },
    ssave() {
      const b = $("sb").value || "23:00", w2 = $("sw").value || "07:00";
      saveDay(today4(), { bed: b, wake: w2, sleep: hrs(b, w2) });
      A.sheet = null;
      A.sh = null;
      render();
      saved();
    },
    cre() {
      const t = today4();
      hap();
      saveDay(t, { cre: !day(t).cre });
    },
    creopen: () => open("cre"),
    creg(b) {
      saveCfg({ creG: Math.max(1, Math.min(5, cfg().creG + +b.v)) });
    },
    creon() {
      saveCfg({ creOn: !cfg().creOn });
    },
    cresave() {
      const v = val("cs");
      if ($("cs").value.trim() && (v == null || v > 1e3)) {
        toast(T("Порция санын жаз.", "Напиши число порций."));
        return;
      }
      A.sheet = null;
      saveCfg({ creStock: v || 0, creFrom: day(today4()).cre ? add3(today4(), 1) : today4() });
      saved();
    },
    // салмақ, мақсат, профиль
    wopen: (b) => open("w", b.v),
    wstep(b) {
      set2("wk", f(Math.round(((val("wk") ?? kgNow()) + +b.v) * 10) / 10, 1));
    },
    wsave() {
      const v = val("wk");
      if (!v || v < 35 || v > 250) {
        toast(T("Салмақты кг-мен тексеріп жаз.", "Проверь вес в кг."));
        return;
      }
      if (!ok()) {
        saveBody();
        return;
      }
      A.sheet = null;
      saveBody(today4(), { kg: v });
      saved();
    },
    gstep(b) {
      set2("wg", f(Math.round(((val("wg") ?? cfg().goal) + +b.v) * 10) / 10, 1));
    },
    gsave() {
      const v = val("wg");
      if (!v || v < 40 || v > 200) {
        toast(T("Мақсатты 40–200 кг аралығында жаз.", "Цель должна быть от 40 до 200 кг."));
        return;
      }
      saveCfg({ goal: v });
      saved();
    },
    goalup(b) {
      saveCfg({ goal: +b.v });
      saved();
    },
    adj(b) {
      saveCfg({ kcal: cfg().kcal + +b.v, adj: today4() });
      saved();
    },
    wfreq(b) {
      saveCfg({ weigh: b.v });
    },
    wday(b) {
      saveCfg({ wday: +b.v });
    },
    wdel(b) {
      if (A.ask !== "w" + b.v) {
        A.ask = "w" + b.v;
        render();
        return;
      }
      A.ask = "";
      const { kg, ...r } = S.body[b.v] || {};
      write("body", b.v, r.waist || r.chest || r.arm ? r : null);
    },
    numopen: (b) => open("num", b.v),
    nstep(b) {
      set2("nv", Math.max(0, (val("nv") || 0) + +b.v));
    },
    nsave(b) {
      const v = val("nv"), [a, z] = b.v === "kcal" ? [1200, 6e3] : [40, 350];
      if (v == null || v < a || v > z) {
        toast(`${a}–${z} ${T("аралығында жаз", "допустимый диапазон")}`);
        return;
      }
      A.sheet = null;
      saveCfg({ [b.v]: Math.round(v) });
      saved();
    },
    nauto(b) {
      A.sheet = null;
      dropCfg(b.v);
      saved();
    },
    meopen: () => open("me"),
    mesave() {
      const a = val("pa"), h = val("ph"), k = val("pk");
      if (!a || a < 14 || a > 90 || !h || h < 130 || h > 220 || !k || k < 35 || k > 200) {
        toast(T("Жас, бой және салмақты тексер.", "Проверь возраст, рост и вес."));
        return;
      }
      A.sheet = null;
      saveProfile({ name: $("pn").value.trim(), age: a, h, kg0: k, sex: $("ps").value, exp: $("pe").value });
      saved();
    },
    msopen: () => open("ms"),
    mssave() {
      const x = {};
      for (const k of ["arm", "chest", "waist"]) {
        const v = val("m-" + k);
        if (v) x[k] = v;
      }
      if (!Object.keys(x).length) {
        toast(T("Кемінде бір өлшем жаз.", "Напиши хотя бы один замер."));
        return;
      }
      A.sheet = null;
      saveBody(today4(), x);
      saved();
    },
    wd(b) {
      const q = +b.v, w2 = cfg().wdays, n = w2.includes(q) ? w2.filter((x) => x !== q) : [...w2, q].sort((a, z) => (a || 7) - (z || 7));
      if (!n.length) {
        toast(T("Кемінде бір күн қалсын.", "Оставь хотя бы один день."));
        return;
      }
      saveCfg({ wdays: n, week: n.length });
    },
    snd() {
      saveCfg({ sound: !cfg().sound });
      audio();
    },
    // деректер
    async codeopen() {
      open("code");
      A.code = await exportCode();
      render();
    },
    async codecopy() {
      const e = $("cx");
      try {
        await navigator.clipboard.writeText(e.value);
      } catch (x) {
        e.focus();
        e.select();
        e.setSelectionRange(0, 1e7);
        try {
          document.execCommand("copy");
        } catch (y) {
        }
      }
      toast(T("Код көшірілді", "Код скопирован"));
    },
    impopen: () => open("imp"),
    async impsave() {
      let n = 0;
      try {
        n = await importCode($("ci").value);
      } catch (e) {
      }
      if (!n) {
        toast(T("Код дұрыс емес. Толық көшіріп көр.", "Код не подошёл. Скопируй его целиком."));
        return;
      }
      A.sheet = null;
      A.ob = null;
      render();
      toast(T("Деректер қалпына келді", "Данные восстановлены"));
    },
    wipeopen: () => open("wipe"),
    wipe() {
      if (A.ask !== "wipe") {
        A.ask = "wipe";
        render();
        return;
      }
      A.ask = "";
      A.sheet = null;
      A.draft = null;
      sd();
      wipe();
      go("home");
    },
    aboutopen: () => open("about"),
    installopen() {
      if (A.bip) {
        A.bip.prompt();
        return;
      }
      open("install");
    },
    // таныстыру
    obnext() {
      const o = A.ob, e = obErr(o);
      if (e) {
        toast(e[1]);
        if (e[0]) $("ob-" + e[0])?.focus();
        return;
      }
      if (o.s < 5) {
        o.s++;
        if (o.s === 2 && !o.goal && o.kg0) o.goal = "";
        render();
        return;
      }
      const c2 = obCfg(o);
      saveCfg({ wdays: c2.wdays, week: c2.wdays.length, creOn: c2.creOn });
      saveBody(today4(), { kg: c2.p.kg0 });
      saveProfile(c2.p);
      A.ob = null;
      go("home");
      render();
    },
    obback() {
      A.ob.s--;
      render();
    },
    obset(b) {
      const [k, v] = b.v.split(":");
      A.ob[k] = k === "sick" || k === "creOn" ? +v : v;
      render();
    },
    obday(b) {
      const q = +b.v, w2 = A.ob.wdays;
      A.ob.wdays = w2.includes(q) ? w2.filter((x) => x !== q) : [...w2, q].sort((a, z) => (a || 7) - (z || 7));
      render();
    }
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-a]");
    if (!b || b.disabled) return;
    const a = b.dataset.a;
    if (A.ask && !["cancel", "workdel", "wdel", "owndel", "wipe"].includes(a)) A.ask = "";
    act[a]?.(b.dataset, b);
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "rk") {
      const v = num2(t.value);
      if (v != null) {
        ex().kg = Math.min(500, v);
        sd();
        render();
      }
    } else if (t.id === "fq") {
      A.q = t.value;
      render();
    } else if (t.dataset.ob) A.ob[t.dataset.ob] = t.value;
    else if (t.id === "sb" || t.id === "sw") {
      if ($("sb").value && $("sw").value) {
        A.sh = hrs($("sb").value, $("sw").value);
        drawSheet();
      }
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !/INPUT/.test(e.target.tagName)) return;
    if (e.target.dataset.ob) act.obnext();
    else e.target.blur();
  });
  film.cue = (c2, id, k) => {
    const s = c2.parentNode.querySelector("[data-cue]"), x = tt(EX[id].cue[k]);
    if (s && s.textContent !== x) s.textContent = x;
  };
  film.tap = () => act.film();
  A.play = film.on;
  var statics = () => {
    document.documentElement.lang = L.i ? "ru" : "kk";
    $("nav").setAttribute("aria-label", T("Бөлімдер", "Разделы"));
    $("shx").setAttribute("aria-label", T("Жабу", "Закрыть"));
  };
  addEventListener("hashchange", route);
  var vt = 0;
  var noVid = () => {
    if (!A.vid) return;
    A.vid = false;
    toast(T("Видео ашылмады, 3D көрсетілім қосылды", "Видео не открылось, включён 3D-показ"));
    render();
  };
  var watch = () => {
    const v = document.querySelector(".fm iframe");
    clearTimeout(vt);
    if (v && !v.dataset.ok) vt = setTimeout(() => {
      if (v.isConnected && !v.dataset.ok) noVid();
    }, 9e3);
  };
  document.addEventListener("load", (e) => {
    const v = e.target;
    if (v.tagName !== "IFRAME") return;
    v.dataset.ok = 1;
    try {
      v.contentWindow.postMessage('{"event":"listening","id":1,"channel":"widget"}', "*");
    } catch (x) {
    }
  }, true);
  addEventListener("message", (e) => {
    if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
    try {
      const d = JSON.parse(e.data);
      if (d.event === "onError") noVid();
    } catch (x) {
    }
  });
  addEventListener("offline", () => A.vid && render());
  addEventListener("online", () => A.vid && render());
  if (PWA) {
    const own = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
    A.install = !own && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      A.bip = e;
    });
    addEventListener("appinstalled", () => {
      A.install = false;
      render();
    });
    window.pwa?.();
  }
  statics();
  {
    const h = location.hash.slice(1);
    A.tab = VIEWS[h] ? h : "home";
  }
  render();
  init(render);
})();
