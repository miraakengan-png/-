/* ================================================================
   ЖӨТТ · Сауалнама талдау студиясы (Survey Studio)
   Google Forms CSV → кесте, диаграммалар, статистика (браузерде, сыртқа жіберілмейді)
   ================================================================ */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const Z = () => window.ZHOTT || {};
  const lang = () => (Z().state && Z().state.lang) || 'kk';
  const NB = '\u00A0';

  /* ---------------- i18n ---------------- */
  const T = {
    kk: {
      title: 'Сауалнама талдау студиясы',
      sub: 'Google Forms-тан экспортталған .csv файлды осы терезеге салыңыз — кесте, диаграммалар және статистика бірден құрылады. Деректер браузерден шықпайды.',
      drop: '📂 .csv файлды сүйреп әкеліңіз немесе шертіп таңдаңыз',
      dropHint: 'Google Forms → Жауаптар → «Google Sheets-те көру» → Файл → Жүктеп алу → .csv',
      loadBuiltin: '↺ Жоба деректері',
      dlClean: '⬇ CSV жүктеу',
      dlPng: '⬇ Графиктер PNG',
      copySum: '📋 Қорытынды мәтін',
      scopeAll: 'Барлық жауап',
      scopeSnap: 'Бастапқы экспорт (24)',
      scopeSnapTip: 'Құжаттар мен слайдтардағы n = 24 нұсқасы: алғашқы 24 жауап',
      noStraight: 'Бірдей баға бергендерді шығару',
      noStraightTip: 'Барлық Likert сұрағына бірдей сан қойған қатысушылар (straight-lining) есептен шығарылады — сезімталдық тексеруі',
      tabOverview: 'Шолу', tabLikert: 'Likert шкалалары', tabKnow: 'Білім мен практика', tabRel: 'Байланыстар',
      tabTable: 'Барлық жауаптар', tabQuality: 'Деректер сапасы',
      kN: 'Қатысушы', kNsub: (a, b) => a === b ? 'барлық жауап' : `жүктелгенінен ${b}`,
      kComplete: 'Толықтығы', kCompleteSub: 'бос емес ұяшық',
      kAlpha: 'Кронбах α', kAlphaSub: g => `${g} шкаласы`,
      kC1: 'Алгоритм қажет', kC1Sub: 'C1: 4–5 балл',
      kPrac: 'Практика дұрыс', kPracSub: 'V1–V3 орташа',
      kGap: 'Пікір – практика', kGapSub: 'B1 (4–5) мен V3 дұрыс арасы',
      ptsShort: 'п.т.',
      ovChartTitle: 'Пікір мен тәжірибе: бір диаграммада',
      ovChartNote: 'Көк/бирюза — «иә» деп айтқандар үлесі (4–5 балл) · сары — теориялық сұрақтар · қызыл — практикалық тапсырмада дұрыс жауап',
      lgOpinion: 'Пікір (4–5 балл)', lgTheory: 'Теория (D) дұрыс', lgPractice: 'Практика (V) дұрыс',
      courseTitle: 'Курс бойынша қатысушылар',
      insightsTitle: 'Автоматты қорытындылар',
      lkTitle: 'Likert сұрақтарының таралуы (1–5)',
      lkTable: ['Сұрақ', 'n', 'Орташа', 'SD', 'Медиана', '4–5 %', '1–2 %'],
      lkLegend: ['1 — мүлде келіспеймін', '2', '3', '4', '5 — толық келісемін'],
      knTitle: 'Теориялық (D) және практикалық (V) сұрақтар',
      knTable: ['Сұрақ', 'n', 'Дұрыс', '95% СА', 'Білмеймін', 'Кілт'],
      knKeyTitle: 'Дұрыс жауап кілті (өзгертуге болады)',
      knKeyNote: 'D1 «Бұрыс», D2 «Бұрыс», D3 «Дұрыс», V1 «Бұрыс» (орташа = 4,2), V2 «Дұрыс» (орташа = 13), V3 «Бұрыс» (|r| ≤ 1).',
      knHistTitle: 'Дұрыс жауап саны бойынша таралу',
      knHistX: 'дұрыс жауап саны',
      knNoKey: 'Бұл файлда «дұрыс / бұрыс» түріндегі сұрақ табылмады. Кілтті қолмен таңдаңыз.',
      relTitle: 'Пікір мен практика арасындағы байланыс',
      relX: 'Пікір индексі (X)', relY: 'Нәтиже (Y)',
      relIdx: 'B1–B3 орташасы', relPrac: 'V1–V3 дұрыс саны', relKnow: 'D1–D3 дұрыс саны', relTotal: 'Барлық сұрақ бойынша дұрыс саны',
      relR: 'Пирсон r', relRho: 'Спирмен ρ', relCI: '95% СА', relP: 'p-мән', relN: 'n',
      relGroups: 'Екі топты салыстыру',
      relGroupHi: 'B1 = 4–5 («тексеремін»)', relGroupLo: 'B1 = 1–3',
      relGroupHead: ['Топ', 'n', 'Орташа Y', 'SD'],
      relDiff: 'Айырма', relG: 'Хеджес g', relWelch: 'Уэлч p',
      relNote: 'Шағын n кезінде p-мән тұрақсыз: эффект өлшемі мен сенім аралығына қараңыз. Бұл — «ЖӨТТ» алгоритмінің 4-кезеңіндегі талап.',
      relNoData: 'Байланысты есептеуге деректер жеткіліксіз (кемінде 5 қатысушы керек).',
      relCourse: 'Курс бойынша Y орташасы',
      relCourseHead: ['Курс', 'n', 'Орташа Y'],
      tbSearch: 'Іздеу…', tbCourse: 'Барлық курс', tbRows: (a, b) => `${a} / ${b} жол`, tbIncomplete: 'Тек толық емес жауаптар',
      tbNum: '№', tbTime: 'Уақыты', tbScore: 'V ұпайы',
      qTitle: 'Деректер сапасын тексеру (L1)',
      qMissing: 'Бос ұяшықтар', qDup: 'Қайталанған жолдар', qRange: 'Шкаладан тыс мәндер', qStraight: 'Бірдей баға бергендер (straight-lining)',
      qNone: 'табылмады', qIn: 'ішінде',
      qRobTitle: 'Сезімталдық тексеруі: негізгі көрсеткіштер әр жағдайда қалай өзгереді',
      qRobHead: ['Жағдай', 'n', 'C1: 4–5', 'B1: 4–5', 'V3 дұрыс', 'α'],
      qRobAll: 'Барлық жауап', qRobNoStr: 'Бірдей баға бергендерсіз', qRobSnap: 'Бастапқы экспорт (24)',
      qPassport: 'Файл паспорты',
      pName: 'Файл', pSize: 'Көлемі', pShape: 'Өлшемі', pDelim: 'Бөлгіш', pSha: 'SHA-256', pTime: 'Жүктелген уақыты',
      pRows: 'жол', pCols: 'баған',
      loaded: n => `Жүктелді: ${n}`,
      builtinLoaded: 'Жоба деректері қайта жүктелді',
      errParse: 'CSV оқылмады: файлды тексеріңіз',
      errNoRows: 'CSV-да қатысушылар жоқ',
      errNoCols: 'Likert не таңдау бағандары табылмады',
      copied: 'Қорытынды мәтін көшірілді',
      downloaded: 'Файл жүктелді',
      barVsOpinion: 'Пікір', barVsKnow: 'Теория', barVsPrac: 'Практика',
      correct: 'Дұрыс', wrong: 'Бұрыс', unsure: 'Білмеймін',
      ofN: (a, b) => `${a}/${b}`,
      noSuchCols: 'Бұл деректерде мұндай сұрақтар жоқ',
      insHead: {
        c1: (p, a, n) => `Қатысушылардың ${p}-ы (${a}/${n}) нақты тексеру алгоритмі болса, ЖИ-ды сенімдірек қолданар едім деп белгіледі (C1: 4–5 балл).`,
        b1: (p, a, n) => `${p}-ы (${a}/${n}) ЖИ берген санды қайта есептеп тексеремін деді (B1: 4–5 балл).`,
        v3: (p, a, n) => `Бірақ практикалық V3 тапсырмасында (r = 1,3 мүмкін емес) тек ${p}-ы (${a}/${n}) дұрыс жауап берді.`,
        v1: (p, a, n) => `V1 тапсырмасында (орташа = 5,2, шын мәні 4,2) дұрыс жауап бергендер — ${p} (${a}/${n}).`,
        d: (p, a, n) => `Теориялық D1–D3 сұрақтарында дұрыс жауап орташа ${p} (${a}/${n} жауап).`,
        alpha: (a, g) => `Ішкі келісімділік: ${g} шкаласы үшін Кронбах α = ${a}.`,
        straight: (k, n) => `${k} қатысушы (${n} ішінде) барлық Likert сұрағына бірдей баға берген — бұл жауаптардың сапасы төмен болуы мүмкін.`,
        small: n => `Іріктеме шағын (n = ${n}), сондықтан нәтижелер тұжырымдама ретінде беріледі, жалпыға таратуға болмайды.`
      },
      sumIntro: (n, nm) => `Сауалнамаға ${n} студент қатысты (дереккөз: ${nm}).`,
    },
    ru: {
      title: 'Студия анализа опроса',
      sub: 'Перетащите в это окно .csv из Google Forms — таблица, диаграммы и статистика строятся сразу. Данные не покидают браузер.',
      drop: '📂 Перетащите .csv сюда или нажмите, чтобы выбрать',
      dropHint: 'Google Forms → Ответы → «Открыть в Google Таблицах» → Файл → Скачать → .csv',
      loadBuiltin: '↺ Данные проекта',
      dlClean: '⬇ Скачать CSV',
      dlPng: '⬇ Графики PNG',
      copySum: '📋 Текст-вывод',
      scopeAll: 'Все ответы',
      scopeSnap: 'Первый экспорт (24)',
      scopeSnapTip: 'Версия n = 24 из документов и слайдов: первые 24 ответа',
      noStraight: 'Исключить одинаковые оценки',
      noStraightTip: 'Исключаются респонденты, поставившие одну и ту же оценку на все Likert-вопросы (straight-lining) — проверка устойчивости',
      tabOverview: 'Обзор', tabLikert: 'Шкалы Ликерта', tabKnow: 'Знания и практика', tabRel: 'Связи',
      tabTable: 'Все ответы', tabQuality: 'Качество данных',
      kN: 'Респондентов', kNsub: (a, b) => a === b ? 'все ответы' : `из загруженных ${b}`,
      kComplete: 'Полнота', kCompleteSub: 'непустых ячеек',
      kAlpha: 'α Кронбаха', kAlphaSub: g => `шкала ${g}`,
      kC1: 'Нужен алгоритм', kC1Sub: 'C1: 4–5 баллов',
      kPrac: 'Практика верно', kPracSub: 'среднее V1–V3',
      kGap: 'Мнение – практика', kGapSub: 'разрыв B1 (4–5) и V3 верно',
      ptsShort: 'п.п.',
      ovChartTitle: 'Мнение и практика на одной диаграмме',
      ovChartNote: 'Бирюзовый — доля «да» (4–5 баллов) · жёлтый — вопросы по теории · красный — верные ответы в практических заданиях',
      lgOpinion: 'Мнение (4–5 баллов)', lgTheory: 'Теория (D) верно', lgPractice: 'Практика (V) верно',
      courseTitle: 'Респонденты по курсам',
      insightsTitle: 'Автоматические выводы',
      lkTitle: 'Распределение ответов по Likert (1–5)',
      lkTable: ['Вопрос', 'n', 'Среднее', 'SD', 'Медиана', '4–5 %', '1–2 %'],
      lkLegend: ['1 — совсем не согласен', '2', '3', '4', '5 — полностью согласен'],
      knTitle: 'Теоретические (D) и практические (V) вопросы',
      knTable: ['Вопрос', 'n', 'Верно', '95% ДИ', 'Не знаю', 'Ключ'],
      knKeyTitle: 'Ключ правильных ответов (можно изменить)',
      knKeyNote: 'D1 «Неверно», D2 «Неверно», D3 «Верно», V1 «Неверно» (среднее = 4,2), V2 «Верно» (среднее = 13), V3 «Неверно» (|r| ≤ 1).',
      knHistTitle: 'Распределение по числу верных ответов',
      knHistX: 'число верных ответов',
      knNoKey: 'В файле не найдены вопросы вида «верно / неверно». Выберите ключ вручную.',
      relTitle: 'Связь между мнением и практикой',
      relX: 'Индекс мнения (X)', relY: 'Результат (Y)',
      relIdx: 'среднее B1–B3', relPrac: 'число верных V1–V3', relKnow: 'число верных D1–D3', relTotal: 'число верных по всем вопросам',
      relR: 'r Пирсона', relRho: 'ρ Спирмена', relCI: '95% ДИ', relP: 'p-значение', relN: 'n',
      relGroups: 'Сравнение двух групп',
      relGroupHi: 'B1 = 4–5 («проверяю»)', relGroupLo: 'B1 = 1–3',
      relGroupHead: ['Группа', 'n', 'Среднее Y', 'SD'],
      relDiff: 'Разница', relG: 'g Хеджеса', relWelch: 'p Уэлча',
      relNote: 'При малом n p-значение нестабильно: смотрите на размер эффекта и доверительный интервал — это требование 4-го этапа алгоритма «ЖӨТТ».',
      relNoData: 'Недостаточно данных для связи (нужно минимум 5 респондентов).',
      relCourse: 'Среднее Y по курсам',
      relCourseHead: ['Курс', 'n', 'Среднее Y'],
      tbSearch: 'Поиск…', tbCourse: 'Все курсы', tbRows: (a, b) => `${a} / ${b} строк`, tbIncomplete: 'Только неполные ответы',
      tbNum: '№', tbTime: 'Время', tbScore: 'Баллы V',
      qTitle: 'Проверка качества данных (L1)',
      qMissing: 'Пустые ячейки', qDup: 'Повторяющиеся строки', qRange: 'Значения вне шкалы', qStraight: 'Одинаковые оценки (straight-lining)',
      qNone: 'не найдено', qIn: 'в',
      qRobTitle: 'Проверка устойчивости: как меняются главные показатели',
      qRobHead: ['Сценарий', 'n', 'C1: 4–5', 'B1: 4–5', 'V3 верно', 'α'],
      qRobAll: 'Все ответы', qRobNoStr: 'Без одинаковых оценок', qRobSnap: 'Первый экспорт (24)',
      qPassport: 'Паспорт файла',
      pName: 'Файл', pSize: 'Размер', pShape: 'Размерность', pDelim: 'Разделитель', pSha: 'SHA-256', pTime: 'Время загрузки',
      pRows: 'строк', pCols: 'столбцов',
      loaded: n => `Загружено: ${n}`,
      builtinLoaded: 'Данные проекта загружены заново',
      errParse: 'Не удалось прочитать CSV: проверьте файл',
      errNoRows: 'В CSV нет респондентов',
      errNoCols: 'Не найдены Likert-столбцы или столбцы с выбором',
      copied: 'Текст-вывод скопирован',
      downloaded: 'Файл скачан',
      barVsOpinion: 'Мнение', barVsKnow: 'Теория', barVsPrac: 'Практика',
      correct: 'Верно', wrong: 'Неверно', unsure: 'Не знаю',
      ofN: (a, b) => `${a}/${b}`,
      noSuchCols: 'В этих данных нет таких вопросов',
      insHead: {
        c1: (p, a, n) => `${p} респондентов (${a}/${n}) отметили, что при наличии чёткого алгоритма проверки доверяли бы ИИ больше (C1: 4–5 баллов).`,
        b1: (p, a, n) => `${p} (${a}/${n}) заявили, что перепроверяют число, полученное от ИИ (B1: 4–5 баллов).`,
        v3: (p, a, n) => `Но в практическом задании V3 (r = 1,3 невозможен) верно ответили только ${p} (${a}/${n}).`,
        v1: (p, a, n) => `В задании V1 (среднее = 5,2, на самом деле 4,2) верно ответили ${p} (${a}/${n}).`,
        d: (p, a, n) => `В теоретических вопросах D1–D3 в среднем верно ${p} (${a}/${n} ответов).`,
        alpha: (a, g) => `Внутренняя согласованность: α Кронбаха = ${a} для шкалы ${g}.`,
        straight: (k, n) => `${k} респондентов (из ${n}) поставили одинаковую оценку на все Likert-вопросы — качество таких ответов может быть низким.`,
        small: n => `Выборка небольшая (n = ${n}), поэтому результаты носят предварительный характер и не обобщаются.`
      },
      sumIntro: (n, nm) => `В опросе приняли участие ${n} студентов (источник: ${nm}).`,
    }
  };
  const t = (k, ...a) => {
    const v = (T[lang()] && T[lang()][k] !== undefined) ? T[lang()][k] : T.kk[k];
    return typeof v === 'function' ? v(...a) : v;
  };

  /* ---------------- known project items ---------------- */
  const SHORT = {
    kk: {
      A1: 'ЖИ-ды деректерді өңдегенде жиі қолданамын', A2: 'ЖИ есебіне сенім артамын',
      B1: 'ЖИ санын қайта есептеп тексеремін', B2: 'Тексеруге қосымша құрал қолданамын',
      B3: 'ЖИ таңдаған әдісті өзім тексеремін', B4: 'ЖИ қолданғанымды ашық жазамын',
      B5: 'Қорғауда нәтижені түсіндіре аламын', C1: 'Алгоритм болса ЖИ-ға сенімдірек',
      D1: 'p = 0,03 → H₀ ақиқат ықтималдығы 3 %', D2: 'p > 0,05 → айырма жоқ',
      D3: 'Үлкен n, кіші p ≠ үлкен әсер', V1: 'Орташа = 5,2 (дұрыс па?)',
      V2: 'Орташа = 13 (дұрыс па?)', V3: 'Корреляция r = 1,3 (дұрыс па?)'
    },
    ru: {
      A1: 'Часто использую ИИ при обработке данных', A2: 'Доверяю расчётам ИИ',
      B1: 'Перепроверяю число от ИИ пересчётом', B2: 'Использую доп. инструмент для проверки',
      B3: 'Сам проверяю метод, выбранный ИИ', B4: 'Открыто указываю использование ИИ',
      B5: 'Смогу объяснить результат на защите', C1: 'С алгоритмом проверки доверял бы больше',
      D1: 'p = 0,03 → вероятность H₀ равна 3 %', D2: 'p > 0,05 → различий нет',
      D3: 'Большой n, малый p ≠ большой эффект', V1: 'Среднее = 5,2 (верно ли?)',
      V2: 'Среднее = 13 (верно ли?)', V3: 'Корреляция r = 1,3 (верно ли?)'
    }
  };
  const KEY_PRESET = { D1: 'Б', D2: 'Б', D3: 'Д', V1: 'Б', V2: 'Д', V3: 'Б' };

  /* ---------------- formatting ---------------- */
  const nf = (x, d = 1) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : x.toFixed(d).replace('.', ',').replace('-', '−');
  const pf = (x, d) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : nf(x * 100, d === undefined ? (Math.abs(x * 100 - Math.round(x * 100)) < 0.05 ? 0 : 1) : d) + '%';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = n => getComputedStyle(document.body).getPropertyValue(n).trim();

  /* ---------------- CSV parser (RFC 4180) ---------------- */
  function parseCSV(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    const first = text.split(/\r?\n/, 1)[0] || '';
    let delim = ',';
    const cnt = ch => { let q = false, c = 0; for (const x of first) { if (x === '"') q = !q; else if (x === ch && !q) c++; } return c; };
    const cands = [[',', cnt(',')], [';', cnt(';')], ['\t', cnt('\t')]].sort((a, b) => b[1] - a[1]);
    if (cands[0][1] > 0) delim = cands[0][0];
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; rows.push(row); row = []; }
      else f += c;
    }
    if (f.length || row.length) { row.push(f); rows.push(row); }
    return { rows: rows.filter(r => r.some(x => String(x).trim() !== '')), delim };
  }

  /* ---------------- statistics ---------------- */
  const sum = a => a.reduce((x, y) => x + y, 0);
  const mean = a => a.length ? sum(a) / a.length : NaN;
  const variance = a => { if (a.length < 2) return NaN; const m = mean(a); return sum(a.map(x => (x - m) ** 2)) / (a.length - 1); };
  const sd = a => Math.sqrt(variance(a));
  const median = a => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
  function wilson(k, n) {
    if (!n) return [NaN, NaN];
    const z = 1.96, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
    return [Math.max(0, (c - h) / d), Math.min(1, (c + h) / d)];
  }
  function lgamma(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, tmp = x + 5.5; tmp -= (x + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015; for (let j = 0; j < 6; j++) ser += c[j] / ++y;
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }
  function betacf(a, b, x) {
    const MAXIT = 200, EPS = 3e-12, FPMIN = 1e-300;
    let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  const tTwoSided = (tv, df) => ibeta(df / (df + tv * tv), df / 2, 0.5);
  function pearson(x, y) {
    const n = x.length; if (n < 3) return null;
    const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
    if (sxx === 0 || syy === 0) return { r: NaN, n, lo: NaN, hi: NaN, p: NaN };
    const r = sxy / Math.sqrt(sxx * syy);
    let lo = NaN, hi = NaN;
    if (n > 3 && Math.abs(r) < 1) { const z = Math.atanh(r), se = 1 / Math.sqrt(n - 3); lo = Math.tanh(z - 1.96 * se); hi = Math.tanh(z + 1.96 * se); }
    const tv = r * Math.sqrt((n - 2) / Math.max(1e-12, 1 - r * r));
    return { r, n, lo, hi, p: Math.abs(r) >= 1 ? 0 : tTwoSided(tv, n - 2) };
  }
  function ranks(a) {
    const idx = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]); const r = new Array(a.length);
    for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const rk = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = rk; i = j + 1; }
    return r;
  }
  function cronbach(items) {
    const n = items.length ? items[0].length : 0, k = items.length;
    if (k < 2 || n < 3) return NaN;
    const tot = Array.from({ length: n }, (_, i) => sum(items.map(it => it[i])));
    const vt = variance(tot); if (!(vt > 0)) return NaN;
    return k / (k - 1) * (1 - sum(items.map(variance)) / vt);
  }
  function welch(a, b) {
    const n1 = a.length, n2 = b.length; if (n1 < 2 || n2 < 2) return null;
    const m1 = mean(a), m2 = mean(b), v1 = variance(a), v2 = variance(b);
    const se2 = v1 / n1 + v2 / n2; if (!(se2 > 0)) return { diff: m1 - m2, g: NaN, lo: NaN, hi: NaN, p: NaN };
    const tv = (m1 - m2) / Math.sqrt(se2);
    const df = se2 ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1));
    const sp = Math.sqrt(((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2));
    const d = sp > 0 ? (m1 - m2) / sp : NaN, J = 1 - 3 / (4 * (n1 + n2) - 9), g = d * J;
    const seD = Math.sqrt((n1 + n2) / (n1 * n2) + d * d / (2 * (n1 + n2)));
    return { diff: m1 - m2, g, lo: (d - 1.96 * seD) * J, hi: (d + 1.96 * seD) * J, p: tTwoSided(tv, df) };
  }

  /* ---------------- dataset model ---------------- */
  const S = {
    ds: null, scope: 'all', noStraight: false, tab: 'overview', charts: [],
    relX: 'idx', relY: 'prac', tbl: { q: '', course: '', incomplete: false, sort: { col: null, dir: 1 } }
  };

  function codeOf(h) { const m = /^\s*([A-Za-zА-Яа-я]{1,2}\d{1,2})[\.\):]/.exec(h); return m ? m[1].toUpperCase().replace('А', 'A').replace('В', 'B').replace('С', 'C').replace('Д', 'D') : null; }

  function buildDataset(rows, meta) {
    if (rows.length < 2) throw new Error('rows');
    const headers = rows[0].map(h => String(h).trim());
    const body = rows.slice(1).map(r => headers.map((_, i) => (r[i] === undefined ? '' : String(r[i]).trim())));
    const cols = headers.map((h, i) => {
      const vals = body.map(r => r[i]).filter(v => v !== '');
      const nonEmpty = vals.length, distinct = Array.from(new Set(vals));
      const nums = vals.map(v => Number(v.replace(',', '.'))).filter(v => Number.isFinite(v));
      let type = 'text';
      if (i === 0 && /отметка|timestamp|время|уақыт|date|дата/i.test(h)) type = 'time';
      else if (nonEmpty && nums.length / nonEmpty >= 0.8 && nums.every(v => Number.isInteger(v)) && Math.max(...nums) <= 10 && Math.min(...nums) >= 0 && new Set(nums).size <= 11) type = 'likert';
      else if (nonEmpty && distinct.length <= 8) type = 'choice';
      const code = codeOf(h);
      const scaleMax = type === 'likert' ? (Math.max(...nums) <= 5 ? 5 : (Math.max(...nums) <= 7 ? 7 : 10)) : null;
      const options = type === 'choice' ? distinct.sort() : null;
      return { idx: i, header: h, code, type, scaleMax, options, key: null };
    });
    cols.forEach(c => {
      if (c.type === 'choice' && c.code && KEY_PRESET[c.code]) {
        const hit = c.options.find(o => o.trim().toUpperCase().startsWith(KEY_PRESET[c.code]));
        if (hit) c.key = hit;
      }
    });
    const resp = body.map((r, k) => {
      const vals = {};
      cols.forEach(c => {
        const v = r[c.idx];
        if (c.type === 'likert') { const x = Number(v.replace(',', '.')); vals[c.idx] = (v !== '' && Number.isFinite(x)) ? x : null; }
        else vals[c.idx] = v === '' ? null : v;
      });
      return { i: k, raw: r, vals };
    });
    if (!cols.some(c => c.type === 'likert' || c.type === 'choice')) throw new Error('cols');
    return { meta, headers, cols, resp };
  }

  const likertCols = ds => ds.cols.filter(c => c.type === 'likert');
  const choiceCols = ds => ds.cols.filter(c => c.type === 'choice');
  const courseCol = ds => ds.cols.find(c => c.type === 'choice' && (c.code === 'A0' || /курс/i.test(c.header)));
  const keyed = ds => ds.cols.filter(c => c.type === 'choice' && c.key);
  const byCode = (ds, code) => ds.cols.find(c => c.code === code);
  const axLabel = c => (window.innerWidth < 640 && c.code) ? c.code : shortLabel(c);
  function shortLabel(c, full) {
    const sh = c.code && SHORT[lang()][c.code];
    if (sh) return (full ? '' : '') + c.code + ' · ' + sh;
    const txt = c.header.replace(/^\s*[A-Za-zА-Яа-я]{1,2}\d{1,2}[\.\):]\s*/, '');
    return (c.code ? c.code + ' · ' : '') + (txt.length > 48 ? txt.slice(0, 47) + '…' : txt);
  }
  function isStraight(ds, r) {
    const ls = likertCols(ds).map(c => r.vals[c.idx]).filter(v => v !== null);
    return ls.length >= 5 && ls.every(v => v === ls[0]);
  }
  function viewOf() {
    const ds = S.ds; let v = ds.resp.slice();
    if (S.scope === 'snap') v = v.slice(0, 24);
    if (S.noStraight) v = v.filter(r => !isStraight(ds, r));
    return v;
  }
  function isCorrect(c, r) { const v = r.vals[c.idx]; return v !== null && c.key ? v === c.key : null; }
  function scoreOf(ds, r, prefix) {
    const cs = keyed(ds).filter(c => !prefix || (c.code && c.code[0] === prefix));
    if (!cs.length) return null;
    let k = 0; cs.forEach(c => { if (isCorrect(c, r)) k++; }); return k;
  }
  function likertVals(ds, c, view) { return view.map(r => r.vals[c.idx]).filter(v => v !== null); }
  function top2(ds, c, view) {
    const v = likertVals(ds, c, view), t = c.scaleMax - 1;
    return { k: v.filter(x => x >= t).length, n: v.length };
  }
  function lowN(ds, c, view) { const v = likertVals(ds, c, view); return v.filter(x => x <= 2).length; }
  function correctShare(c, view) {
    const ans = view.filter(r => r.vals[c.idx] !== null);
    const k = ans.filter(r => isCorrect(c, r)).length;
    return { k, n: ans.length, p: ans.length ? k / ans.length : NaN };
  }
  function alphaGroup(ds, view) {
    let cs = likertCols(ds).filter(c => c.code && c.code[0] === 'B');
    let g = 'B1–B5';
    if (cs.length < 3) { cs = likertCols(ds); g = cs.length ? cs[0].code + '–' + cs[cs.length - 1].code : ''; }
    if (cs.length < 2) return { a: NaN, g, n: 0 };
    const rows = view.filter(r => cs.every(c => r.vals[c.idx] !== null));
    return { a: cronbach(cs.map(c => rows.map(r => r.vals[c.idx]))), g: g.replace(/null/g, ''), n: rows.length };
  }
  function metrics(ds, view) {
    const m = { n: view.length };
    const c1 = byCode(ds, 'C1'), b1 = byCode(ds, 'B1'), v3 = byCode(ds, 'V3');
    m.c1 = c1 && c1.type === 'likert' ? top2(ds, c1, view) : null;
    m.b1 = b1 && b1.type === 'likert' ? top2(ds, b1, view) : null;
    m.v3 = v3 && v3.key ? correctShare(v3, view) : null;
    m.alpha = alphaGroup(ds, view);
    return m;
  }

  /* ---------------- load ---------------- */
  async function sha256Bytes(buf) {
    try { if (window.crypto && crypto.subtle) { const h = await crypto.subtle.digest('SHA-256', buf); return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join(''); } } catch (e) {}
    return '—';
  }
  async function ingest(text, name, bytes, builtin) {
    let parsed;
    try { parsed = parseCSV(text); } catch (e) { toast(t('errParse')); return false; }
    if (parsed.rows.length < 2) { toast(t('errNoRows')); return false; }
    let ds;
    try { ds = buildDataset(parsed.rows, {}); } catch (e) { toast(e.message === 'rows' ? t('errNoRows') : t('errNoCols')); return false; }
    const buf = bytes || new TextEncoder().encode(text);
    ds.meta = { name, size: buf.byteLength, delim: parsed.delim === '\t' ? 'TAB' : parsed.delim, builtin: !!builtin, time: new Date(), sha: await sha256Bytes(buf), rows: ds.resp.length, cols: ds.cols.length };
    S.ds = ds; S.scope = 'all'; S.noStraight = false;
    S.tbl = { q: '', course: '', incomplete: false, sort: { col: null, dir: 1 } };
    S.relX = 'idx'; S.relY = keyed(ds).some(c => c.code && c.code[0] === 'V') ? 'prac' : (keyed(ds).length ? 'total' : 'lk:' + (likertCols(ds)[0] || {}).idx);
    renderAll();
    pushGlobals();
    return true;
  }
  function toast(m) { const f = Z().showToast; if (f) f(m); }

  /* ---------------- chart helpers ---------------- */
  function killCharts() { S.charts.forEach(c => { try { c.destroy(); } catch (e) {} }); S.charts = []; }
  function themeColors() {
    return { ink: css('--ink') || '#F1F5F9', mute: css('--ink-muted') || '#A8B5C8', grid: css('--border') || 'rgba(148,163,184,.2)', ok: css('--accent-ok'), err: css('--accent-err'), gold: css('--accent-gold'), navy: css('--navy') };
  }
  function mkChart(canvas, cfg) {
    if (typeof Chart === 'undefined' || !canvas) return null;
    Chart.defaults.font.family = '"Times New Roman", Times, "Liberation Serif", serif'; const c = new Chart(canvas.getContext('2d'), cfg); S.charts.push(c); return c;
  }
  function baseOpts(tc, extra) {
    return Object.assign({
      responsive: true, maintainAspectRatio: false, animation: { duration: 450 },
      plugins: { legend: { display: false }, tooltip: { backgroundColor: 'rgba(8,13,26,.94)', titleColor: '#F1F5F9', bodyColor: '#E2E8F0', borderColor: 'rgba(148,163,184,.3)', borderWidth: 1, padding: 10, cornerRadius: 8 } }
    }, extra || {});
  }
  const heat = (v, max) => {
    const x = (v - 1) / (max - 1);
    if (x < .5) { const a = .16 + (0.5 - x) * .5; return `rgba(248,113,113,${a.toFixed(2)})`; }
    if (x > .5) { const a = .14 + (x - 0.5) * .56; return `rgba(45,212,191,${a.toFixed(2)})`; }
    return 'rgba(148,163,184,.14)';
  };

  /* ---------------- render: shell ---------------- */
  function setText(sel, v) { const el = $(sel); if (el) el.textContent = v; }
  function renderStatic() {
    setText('#sv-title', t('title')); setText('#sv-sub', t('sub'));
    setText('#sv-drop-main', t('drop')); setText('#sv-drop-hint', t('dropHint'));
    setText('#sv-btn-builtin', t('loadBuiltin')); setText('#sv-btn-csv', t('dlClean')); setText('#sv-btn-png', t('dlPng')); setText('#sv-btn-sum', t('copySum'));
    setText('#sv-scope-all', t('scopeAll')); setText('#sv-scope-snap', t('scopeSnap')); $('#sv-scope-snap').title = t('scopeSnapTip');
    setText('#sv-nostraight-label', t('noStraight')); $('#sv-nostraight-wrap').title = t('noStraightTip');
    const tabs = { overview: 'tabOverview', likert: 'tabLikert', know: 'tabKnow', rel: 'tabRel', table: 'tabTable', quality: 'tabQuality' };
    $$('#sv-tabs [data-svtab]').forEach(b => { b.textContent = t(tabs[b.dataset.svtab]); b.classList.toggle('active', b.dataset.svtab === S.tab); b.setAttribute('aria-selected', b.dataset.svtab === S.tab ? 'true' : 'false'); });
    $('#sv-scope-all').classList.toggle('active', S.scope === 'all'); $('#sv-scope-snap').classList.toggle('active', S.scope === 'snap');
    $('#sv-nostraight').checked = S.noStraight;
  }

  function renderPassport() {
    const m = S.ds.meta;
    $('#sv-file-badge').innerHTML = `<span class="mono-num">${esc(m.name)}</span> · ${m.rows} ${t('pRows')} × ${m.cols} ${t('pCols')}`;
    $('#sv-sha').textContent = m.sha === '—' ? '—' : m.sha.slice(0, 16) + '…';
    $('#sv-sha').title = m.sha;
    $('#sv-scope-snap').classList.toggle('hidden', !(m.builtin && S.ds.resp.length > 24));
  }

  function renderKPIs(view) {
    const ds = S.ds, mt = metrics(ds, view), tot = ds.resp.length;
    const qcols = ds.cols.filter(c => c.type !== 'time');
    let filled = 0, cells = 0; view.forEach(r => qcols.forEach(c => { cells++; if (r.vals[c.idx] !== null) filled++; }));
    const pracCols = keyed(ds).filter(c => c.code && c.code[0] === 'V');
    let prac = null;
    if (pracCols.length) { const sh = pracCols.map(c => correctShare(c, view)); prac = { p: mean(sh.map(x => x.p)), k: sum(sh.map(x => x.k)), n: sum(sh.map(x => x.n)) }; }
    const gap = mt.b1 && mt.v3 && mt.b1.n && mt.v3.n ? (mt.b1.k / mt.b1.n - mt.v3.k / mt.v3.n) * 100 : null;
    const tile = (label, val, sub, color) => `<div class="rounded-2xl p-3.5 border" style="background:var(--bg-surface);border-color:var(--border)">
      <div class="text-[10px] font-bold uppercase tracking-wider" style="color:var(--ink-muted)">${esc(label)}</div>
      <div class="mono-num text-2xl font-extrabold mt-1" style="color:${color}">${val}</div>
      <div class="text-[11px] mt-0.5" style="color:var(--ink-muted)">${esc(sub)}</div></div>`;
    const tiles = [
      tile(t('kN'), view.length, t('kNsub', view.length, tot), 'var(--accent-ok)'),
      tile(t('kComplete'), pf(filled / Math.max(1, cells), 1), t('kCompleteSub'), 'var(--navy)'),
      tile(t('kAlpha'), isNaN(mt.alpha.a) ? '—' : nf(mt.alpha.a, 2), t('kAlphaSub', mt.alpha.g || '—') + (mt.alpha.n ? ` · n=${mt.alpha.n}` : ''), 'var(--accent-gold)')
    ];
    tiles.push(mt.c1 ? tile(t('kC1'), pf(mt.c1.k / mt.c1.n), `${t('kC1Sub')} · ${mt.c1.k}/${mt.c1.n}`, 'var(--accent-ok)') : tile(t('kC1'), '—', t('noSuchCols'), 'var(--ink-muted)'));
    tiles.push(prac ? tile(t('kPrac'), pf(prac.p), `${t('kPracSub')} · ${prac.k}/${prac.n}`, 'var(--accent-err)') : tile(t('kPrac'), '—', t('noSuchCols'), 'var(--ink-muted)'));
    tiles.push(gap !== null ? tile(t('kGap'), (gap >= 0 ? '+' : '−') + nf(Math.abs(gap), 0) + ' ' + t('ptsShort'), t('kGapSub'), 'var(--accent-err)') : tile(t('kGap'), '—', t('noSuchCols'), 'var(--ink-muted)'));
    $('#sv-kpis').innerHTML = tiles.join('');
  }

  /* ---------------- tab: overview ---------------- */
  function overviewBars(view) {
    const ds = S.ds, items = [];
    ['B1', 'B2', 'B3', 'B4', 'B5', 'C1'].forEach(code => { const c = byCode(ds, code); if (c && c.type === 'likert') { const q = top2(ds, c, view); if (q.n) items.push({ c, kind: 'op', p: q.k / q.n, k: q.k, n: q.n }); } });
    keyed(ds).forEach(c => { const q = correctShare(c, view); if (q.n) items.push({ c, kind: c.code && c.code[0] === 'V' ? 'pr' : 'kn', p: q.p, k: q.k, n: q.n }); });
    if (!items.length) { likertCols(ds).forEach(c => { const q = top2(ds, c, view); if (q.n) items.push({ c, kind: 'op', p: q.k / q.n, k: q.k, n: q.n }); }); }
    return items;
  }
  function insights(view) {
    const ds = S.ds, mt = metrics(ds, view), out = [], n = view.length;
    const H = T[lang()].insHead;
    if (mt.b1 && mt.b1.n) out.push(H.b1(pf(mt.b1.k / mt.b1.n), mt.b1.k, mt.b1.n));
    if (mt.v3 && mt.v3.n) out.push(H.v3(pf(mt.v3.p), mt.v3.k, mt.v3.n));
    if (mt.c1 && mt.c1.n) out.push(H.c1(pf(mt.c1.k / mt.c1.n), mt.c1.k, mt.c1.n));
    const v1 = byCode(ds, 'V1'); if (v1 && v1.key) { const q = correctShare(v1, view); if (q.n) out.push(H.v1(pf(q.p), q.k, q.n)); }
    const dc = keyed(ds).filter(c => c.code && c.code[0] === 'D'); if (dc.length) { const sh = dc.map(c => correctShare(c, view)); out.push(H.d(pf(mean(sh.map(x => x.p))), sum(sh.map(x => x.k)), sum(sh.map(x => x.n)))); }
    if (!isNaN(mt.alpha.a)) out.push(H.alpha(nf(mt.alpha.a, 2), mt.alpha.g));
    const st = view.filter(r => isStraight(ds, r)).length; if (st) out.push(H.straight(st, n));
    if (n < 100) out.push(H.small(n));
    if (!out.length) likertCols(ds).slice(0, 3).forEach(c => { const q = top2(ds, c, view); if (q.n) out.push(`${shortLabel(c)}: ${pf(q.k / q.n)} (${q.k}/${q.n})`); });
    return out;
  }
  function renderOverview(view) {
    const tc = themeColors();
    const items = overviewBars(view);
    const colorOf = k => k === 'op' ? tc.navy : (k === 'kn' ? tc.gold : tc.err);
    $('#sv-panel').innerHTML = `
      <div class="grid lg:grid-cols-3 gap-5">
        <div class="lg:col-span-2 rounded-2xl p-4 border" style="background:var(--bg-surface);border-color:var(--border)">
          <div class="flex items-center justify-between gap-3 flex-wrap mb-1"><h3 class="font-bold text-sm">${esc(t('ovChartTitle'))}</h3>
            <div class="flex gap-3 text-[11px]" style="color:var(--ink-muted)">
              <span class="flex items-center gap-1.5"><i class="inline-block w-2.5 h-2.5 rounded-sm" style="background:${tc.navy}"></i>${esc(t('lgOpinion'))}</span>
              <span class="flex items-center gap-1.5"><i class="inline-block w-2.5 h-2.5 rounded-sm" style="background:${tc.gold}"></i>${esc(t('lgTheory'))}</span>
              <span class="flex items-center gap-1.5"><i class="inline-block w-2.5 h-2.5 rounded-sm" style="background:${tc.err}"></i>${esc(t('lgPractice'))}</span></div></div>
          <div style="height:${Math.max(240, items.length * 34 + 40)}px"><canvas id="sv-ch-overview" role="img" aria-label="${esc(t('ovChartTitle'))}"></canvas></div>
        </div>
        <div class="space-y-5">
          <div class="rounded-2xl p-4 border" style="background:var(--bg-surface);border-color:var(--border)">
            <h3 class="font-bold text-sm mb-2">${esc(t('courseTitle'))}</h3>
            <div style="height:190px"><canvas id="sv-ch-course" role="img" aria-label="${esc(t('courseTitle'))}"></canvas></div>
          </div>
        </div>
      </div>
      <div class="rounded-2xl p-4 border mt-5" style="background:var(--bg-surface);border-color:var(--border)">
        <h3 class="font-bold text-sm mb-2">${esc(t('insightsTitle'))}</h3>
        <ul class="space-y-1.5 text-[13px] leading-relaxed list-disc pl-5" style="color:var(--ink)">${insights(view).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
      </div>`;
    if (items.length) mkChart($('#sv-ch-overview'), {
      type: 'bar',
      data: { labels: items.map(i => axLabel(i.c)), datasets: [{ data: items.map(i => +(i.p * 100).toFixed(1)), backgroundColor: items.map(i => colorOf(i.kind)), borderRadius: 6, barThickness: 20 }] },
      options: baseOpts(tc, {
        indexAxis: 'y',
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${nf(ctx.parsed.x, 1)}% (${items[ctx.dataIndex].k}/${items[ctx.dataIndex].n})` } } },
        scales: { x: { min: 0, max: 100, ticks: { color: tc.mute, callback: v => v + '%' }, grid: { color: tc.grid } }, y: { ticks: { color: tc.mute, font: { size: 11 } }, grid: { display: false } } }
      })
    });
    const cc = courseCol(S.ds);
    if (cc) {
      const cnt = {}; view.forEach(r => { const v = r.vals[cc.idx]; if (v) cnt[v] = (cnt[v] || 0) + 1; });
      const keys = Object.keys(cnt).sort((a, b) => a.localeCompare(b, 'kk', { numeric: true }));
      const pal = ['#2DD4BF', '#3B82F6', '#FBBF24', '#F87171', '#A78BFA', '#94A3B8', '#34D399', '#F472B6'];
      mkChart($('#sv-ch-course'), {
        type: 'doughnut',
        data: { labels: keys, datasets: [{ data: keys.map(k => cnt[k]), backgroundColor: keys.map((_, i) => pal[i % pal.length]), borderColor: 'rgba(0,0,0,0)', borderWidth: 2 }] },
        options: baseOpts(tc, { cutout: '58%', plugins: { legend: { display: true, position: 'right', labels: { color: tc.mute, boxWidth: 10, font: { size: 11 } } }, tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.parsed}` } } } })
      });
    } else { const w = $('#sv-ch-course'); if (w) w.parentElement.innerHTML = `<div class="text-xs" style="color:var(--ink-muted)">${esc(t('noSuchCols'))}</div>`; }
  }

  /* ---------------- tab: likert ---------------- */
  function renderLikert(view) {
    const ds = S.ds, tc = themeColors(), cols = likertCols(ds);
    if (!cols.length) { $('#sv-panel').innerHTML = `<div class="text-sm" style="color:var(--ink-muted)">${esc(t('noSuchCols'))}</div>`; return; }
    const maxScale = Math.max(...cols.map(c => c.scaleMax));
    const shades = ['#F87171', '#FCA5A5', '#94A3B8', '#5EEAD4', '#2DD4BF'];
    const palette = maxScale === 5 ? shades : Array.from({ length: maxScale }, (_, i) => { const x = i / (maxScale - 1); return x < .5 ? `rgba(248,113,113,${(1 - x).toFixed(2)})` : (x === .5 ? '#94A3B8' : `rgba(45,212,191,${(.4 + x * .6).toFixed(2)})`); });
    const ds2 = [];
    for (let v = 1; v <= maxScale; v++) ds2.push({
      label: String(v), backgroundColor: palette[v - 1], borderWidth: 0,
      data: cols.map(c => { const vals = likertVals(ds, c, view); return vals.length ? +(vals.filter(x => x === v).length / vals.length * 100).toFixed(1) : 0; }),
      _cnt: cols.map(c => likertVals(ds, c, view).filter(x => x === v).length)
    });
    const rows = cols.map(c => {
      const v = likertVals(ds, c, view), q = top2(ds, c, view);
      return `<tr><td class="py-1.5 pr-3">${esc(shortLabel(c))}</td><td class="mono-num">${v.length}</td><td class="mono-num font-bold">${nf(mean(v), 2)}</td><td class="mono-num">${nf(sd(v), 2)}</td><td class="mono-num">${nf(median(v), 1)}</td><td class="mono-num" style="color:var(--accent-ok)">${pf(q.k / (q.n || NaN))}</td><td class="mono-num" style="color:var(--accent-err)">${pf(lowN(ds, c, view) / (v.length || NaN))}</td></tr>`;
    }).join('');
    $('#sv-panel').innerHTML = `
      <div class="rounded-2xl p-4 border" style="background:var(--bg-surface);border-color:var(--border)">
        <div class="flex items-center justify-between gap-3 flex-wrap mb-1"><h3 class="font-bold text-sm">${esc(t('lkTitle'))}</h3>
          <div class="flex gap-2.5 text-[11px] flex-wrap" style="color:var(--ink-muted)">${palette.map((p, i) => `<span class="flex items-center gap-1"><i class="inline-block w-2.5 h-2.5 rounded-sm" style="background:${p}"></i>${i === 0 && maxScale === 5 ? esc(t('lkLegend')[0]) : (i === maxScale - 1 && maxScale === 5 ? esc(t('lkLegend')[4]) : i + 1)}</span>`).join('')}</div></div>
        <div style="height:${Math.max(260, cols.length * 38 + 50)}px"><canvas id="sv-ch-likert" role="img" aria-label="${esc(t('lkTitle'))}"></canvas></div>
      </div>
      <div class="rounded-2xl p-4 border mt-5 overflow-x-auto" style="background:var(--bg-surface);border-color:var(--border)">
        <table class="w-full text-xs sv-table"><thead><tr>${t('lkTable').map((h, i) => `<th class="text-left pb-2 ${i ? 'pr-3' : ''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
      </div>`;
    mkChart($('#sv-ch-likert'), {
      type: 'bar', data: { labels: cols.map(c => axLabel(c)), datasets: ds2 },
      options: baseOpts(tc, {
        indexAxis: 'y',
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label} балл: ${nf(ctx.parsed.x, 0)}% (${ctx.dataset._cnt[ctx.dataIndex]})` } } },
        scales: { x: { stacked: true, max: 100, ticks: { color: tc.mute, callback: v => v + '%' }, grid: { color: tc.grid } }, y: { stacked: true, ticks: { color: tc.mute, font: { size: 11 } }, grid: { display: false } } }
      })
    });
  }

  /* ---------------- tab: knowledge / practice ---------------- */
  function optLabel(o) { return o; }
  function renderKnow(view) {
    const ds = S.ds, tc = themeColors(), cs = choiceCols(ds).filter(c => !(courseCol(ds) && c.idx === courseCol(ds).idx));
    if (!cs.length) { $('#sv-panel').innerHTML = `<div class="text-sm" style="color:var(--ink-muted)">${esc(t('noSuchCols'))}</div>`; return; }
    const classify = (c, v) => { if (v === null) return null; if (c.key) return v === c.key ? 'ok' : (/^н|білм|не знаю|unsure/i.test(v.trim()) ? 'un' : 'bad'); return null; };
    const rows = cs.map(c => {
      const ans = view.filter(r => r.vals[c.idx] !== null), n = ans.length;
      if (c.key) {
        const ok = ans.filter(r => classify(c, r.vals[c.idx]) === 'ok').length, un = ans.filter(r => classify(c, r.vals[c.idx]) === 'un').length, bad = n - ok - un;
        return { c, n, ok, bad, un, kind: 'key' };
      }
      const cnt = {}; ans.forEach(r => { const v = r.vals[c.idx]; cnt[v] = (cnt[v] || 0) + 1; });
      return { c, n, cnt, kind: 'free' };
    });
    const keyedRows = rows.filter(r => r.kind === 'key');
    const keyOpts = c => `<select data-svkey="${c.idx}" class="rounded-lg px-2 py-1 text-[11px] border" style="background:var(--bg-card);border-color:var(--border);color:var(--ink)"><option value="">—</option>${c.options.map(o => `<option value="${esc(o)}" ${c.key === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    const tableRows = rows.map(r => {
      const c = r.c;
      if (r.kind === 'key') {
        const [lo, hi] = wilson(r.ok, r.n);
        return `<tr><td class="py-1.5 pr-3">${esc(shortLabel(c))}</td><td class="mono-num">${r.n}</td><td class="mono-num font-bold" style="color:var(--accent-ok)">${pf(r.ok / r.n)} <span class="font-normal" style="color:var(--ink-muted)">(${r.ok})</span></td><td class="mono-num">${pf(lo, 0)}–${pf(hi, 0)}</td><td class="mono-num">${pf(r.un / r.n, 0)}</td><td>${keyOpts(c)}</td></tr>`;
      }
      return `<tr><td class="py-1.5 pr-3">${esc(shortLabel(c))}</td><td class="mono-num">${r.n}</td><td colspan="3" class="text-[11px]" style="color:var(--ink-muted)">${Object.entries(r.cnt).map(([k, v]) => `${esc(k)}: ${v}`).join(' · ')}</td><td>${keyOpts(c)}</td></tr>`;
    }).join('');
    // histogram of number correct
    const kc = keyed(ds);
    let histHTML = '';
    if (kc.length) {
      const dist = Array(kc.length + 1).fill(0); view.forEach(r => { const k = kc.reduce((a, c) => a + (isCorrect(c, r) ? 1 : 0), 0); dist[k]++; });
      histHTML = `<div class="rounded-2xl p-4 border" style="background:var(--bg-surface);border-color:var(--border)"><h3 class="font-bold text-sm mb-2">${esc(t('knHistTitle'))} <span class="font-normal text-[11px]" style="color:var(--ink-muted)">(0–${kc.length})</span></h3><div style="height:200px"><canvas id="sv-ch-hist" role="img" aria-label="${esc(t('knHistTitle'))}"></canvas></div></div>`;
      S._dist = dist;
    }
    $('#sv-panel').innerHTML = `
      <div class="grid lg:grid-cols-3 gap-5">
        <div class="lg:col-span-2 rounded-2xl p-4 border" style="background:var(--bg-surface);border-color:var(--border)">
          <div class="flex items-center justify-between gap-3 flex-wrap mb-1"><h3 class="font-bold text-sm">${esc(t('knTitle'))}</h3>
            <div class="flex gap-3 text-[11px]" style="color:var(--ink-muted)"><span class="flex items-center gap-1.5"><i class="inline-block w-2.5 h-2.5 rounded-sm" style="background:${tc.ok}"></i>${esc(t('correct'))}</span><span class="flex items-center gap-1.5"><i class="inline-block w-2.5 h-2.5 rounded-sm" style="background:${tc.err}"></i>${esc(t('wrong'))}</span><span class="flex items-center gap-1.5"><i class="inline-block w-2.5 h-2.5 rounded-sm" style="background:#94A3B8"></i>${esc(t('unsure'))}</span></div></div>
          ${keyedRows.length ? `<div style="height:${Math.max(240, keyedRows.length * 40 + 40)}px"><canvas id="sv-ch-know" role="img" aria-label="${esc(t('knTitle'))}"></canvas></div>` : `<div class="text-xs py-6" style="color:var(--ink-muted)">${esc(t('knNoKey'))}</div>`}
        </div>
        ${histHTML}
      </div>
      <div class="rounded-2xl p-4 border mt-5 overflow-x-auto" style="background:var(--bg-surface);border-color:var(--border)">
        <table class="w-full text-xs sv-table"><thead><tr>${t('knTable').map((h, i) => `<th class="text-left pb-2 ${i ? 'pr-3' : ''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${tableRows}</tbody></table>
        <p class="text-[11px] mt-3" style="color:var(--ink-muted)"><b>${esc(t('knKeyTitle'))}:</b> ${esc(t('knKeyNote'))}</p>
      </div>`;
    if (keyedRows.length) mkChart($('#sv-ch-know'), {
      type: 'bar',
      data: { labels: keyedRows.map(r => axLabel(r.c)), datasets: [
        { label: t('correct'), data: keyedRows.map(r => +(r.ok / r.n * 100).toFixed(1)), backgroundColor: tc.ok, _c: keyedRows.map(r => r.ok) },
        { label: t('wrong'), data: keyedRows.map(r => +(r.bad / r.n * 100).toFixed(1)), backgroundColor: tc.err, _c: keyedRows.map(r => r.bad) },
        { label: t('unsure'), data: keyedRows.map(r => +(r.un / r.n * 100).toFixed(1)), backgroundColor: '#94A3B8', _c: keyedRows.map(r => r.un) }] },
      options: baseOpts(tc, { indexAxis: 'y',
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${nf(ctx.parsed.x, 0)}% (${ctx.dataset._c[ctx.dataIndex]})` } } },
        scales: { x: { stacked: true, max: 100, ticks: { color: tc.mute, callback: v => v + '%' }, grid: { color: tc.grid } }, y: { stacked: true, ticks: { color: tc.mute, font: { size: 11 } }, grid: { display: false } } } })
    });
    if (S._dist && $('#sv-ch-hist')) mkChart($('#sv-ch-hist'), {
      type: 'bar', data: { labels: S._dist.map((_, i) => String(i)), datasets: [{ data: S._dist, backgroundColor: S._dist.map((_, i) => i <= 1 ? tc.err : (i >= S._dist.length - 2 ? tc.ok : tc.gold)), borderRadius: 6 }] },
      options: baseOpts(tc, { plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.parsed.y} респондент` } } }, scales: { x: { title: { display: true, text: t('knHistX'), color: tc.mute }, ticks: { color: tc.mute }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: tc.mute, precision: 0 }, grid: { color: tc.grid } } } })
    });
    $$('#sv-panel [data-svkey]').forEach(sel => sel.addEventListener('change', () => {
      const c = S.ds.cols[+sel.dataset.svkey]; c.key = sel.value || null; renderAll(); pushGlobals();
    }));
  }

  /* ---------------- tab: relations ---------------- */
  function xyOptions(ds) {
    const xs = [], ys = [];
    const hasB = ['B1', 'B2', 'B3'].every(k => byCode(ds, k) && byCode(ds, k).type === 'likert');
    if (hasB) xs.push({ id: 'idx', label: t('relIdx') });
    likertCols(ds).forEach(c => { xs.push({ id: 'lk:' + c.idx, label: shortLabel(c) }); ys.push({ id: 'lk:' + c.idx, label: shortLabel(c) }); });
    if (keyed(ds).some(c => c.code && c.code[0] === 'V')) ys.unshift({ id: 'prac', label: t('relPrac') });
    if (keyed(ds).some(c => c.code && c.code[0] === 'D')) ys.splice(1, 0, { id: 'know', label: t('relKnow') });
    if (keyed(ds).length) ys.splice(ys.length ? 1 : 0, 0, { id: 'total', label: t('relTotal') });
    return { xs, ys };
  }
  function valX(ds, r, id) {
    if (id === 'idx') { const v = ['B1', 'B2', 'B3'].map(k => r.vals[byCode(ds, k).idx]); return v.some(x => x === null) ? null : mean(v); }
    if (id.startsWith('lk:')) return r.vals[+id.slice(3)];
    return null;
  }
  function valY(ds, r, id) {
    if (id === 'prac') return scoreOf(ds, r, 'V');
    if (id === 'know') return scoreOf(ds, r, 'D');
    if (id === 'total') return scoreOf(ds, r, null);
    if (id.startsWith('lk:')) return r.vals[+id.slice(3)];
    return null;
  }
  function renderRel(view) {
    const ds = S.ds, tc = themeColors(), { xs, ys } = xyOptions(ds);
    if (!xs.length || !ys.length) { $('#sv-panel').innerHTML = `<div class="text-sm" style="color:var(--ink-muted)">${esc(t('noSuchCols'))}</div>`; return; }
    if (!xs.find(o => o.id === S.relX)) S.relX = xs[0].id;
    if (!ys.find(o => o.id === S.relY)) S.relY = ys[0].id;
    const pts = view.map(r => ({ x: valX(ds, r, S.relX), y: valY(ds, r, S.relY), r })).filter(p => p.x !== null && p.y !== null);
    const sel = (id, arr, cur, label) => `<label class="text-[11px] font-bold" style="color:var(--ink-muted)">${esc(label)}<select id="${id}" class="mt-1 block w-full rounded-lg px-2.5 py-1.5 text-xs border" style="background:var(--bg-card);border-color:var(--border);color:var(--ink)">${arr.map(o => `<option value="${esc(o.id)}" ${o.id === cur ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>`;
    let statHTML = `<div class="text-xs" style="color:var(--ink-muted)">${esc(t('relNoData'))}</div>`;
    if (pts.length >= 5) {
      const X = pts.map(p => p.x), Y = pts.map(p => p.y), pr = pearson(X, Y), sp = pearson(ranks(X), ranks(Y));
      const cell = (l, v, c) => `<div class="rounded-xl p-3 border" style="background:var(--bg-card);border-color:var(--border)"><div class="text-[10px] font-bold uppercase tracking-wider" style="color:var(--ink-muted)">${esc(l)}</div><div class="mono-num text-lg font-extrabold mt-0.5" style="color:${c || 'var(--ink)'}">${v}</div></div>`;
      const pTxt = p => isNaN(p) ? '—' : (p < 0.001 ? '< 0,001' : nf(p, 3));
      statHTML = `<div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        ${cell(t('relR'), nf(pr.r, 2), 'var(--accent-gold)')}${cell(t('relRho'), nf(sp.r, 2))}${cell(t('relCI'), isNaN(pr.lo) ? '—' : `[${nf(pr.lo, 2)}; ${nf(pr.hi, 2)}]`)}${cell(t('relP'), pTxt(pr.p), pr.p < 0.05 ? 'var(--accent-ok)' : 'var(--ink)')}${cell(t('relN'), pr.n)}</div>`;
    }
    // groups by B1
    let grpHTML = '';
    const b1 = byCode(ds, 'B1');
    if (b1 && b1.type === 'likert' && !S.relY.startsWith('lk:' + b1.idx)) {
      const hi = view.filter(r => r.vals[b1.idx] !== null && r.vals[b1.idx] >= 4), lo = view.filter(r => r.vals[b1.idx] !== null && r.vals[b1.idx] <= 3);
      const Yh = hi.map(r => valY(ds, r, S.relY)).filter(v => v !== null), Yl = lo.map(r => valY(ds, r, S.relY)).filter(v => v !== null);
      const w = Yh.length >= 2 && Yl.length >= 2 ? welch(Yh, Yl) : null;
      grpHTML = `<div class="rounded-2xl p-4 border" style="background:var(--bg-surface);border-color:var(--border)"><h3 class="font-bold text-sm mb-2">${esc(t('relGroups'))}</h3>
        <table class="w-full text-xs sv-table"><thead><tr>${t('relGroupHead').map(h => `<th class="text-left pb-2 pr-3">${esc(h)}</th>`).join('')}</tr></thead><tbody>
          <tr><td class="py-1.5 pr-3">${esc(t('relGroupHi'))}</td><td class="mono-num">${Yh.length}</td><td class="mono-num font-bold">${nf(mean(Yh), 2)}</td><td class="mono-num">${nf(sd(Yh), 2)}</td></tr>
          <tr><td class="py-1.5 pr-3">${esc(t('relGroupLo'))}</td><td class="mono-num">${Yl.length}</td><td class="mono-num font-bold">${nf(mean(Yl), 2)}</td><td class="mono-num">${nf(sd(Yl), 2)}</td></tr></tbody></table>
        ${w ? `<div class="mt-3 grid grid-cols-3 gap-2.5 text-xs"><div><div class="text-[10px] font-bold uppercase" style="color:var(--ink-muted)">${esc(t('relDiff'))}</div><div class="mono-num font-bold">${nf(w.diff, 2)}</div></div><div><div class="text-[10px] font-bold uppercase" style="color:var(--ink-muted)">${esc(t('relG'))} · ${esc(t('relCI'))}</div><div class="mono-num font-bold">${nf(w.g, 2)} [${nf(w.lo, 2)}; ${nf(w.hi, 2)}]</div></div><div><div class="text-[10px] font-bold uppercase" style="color:var(--ink-muted)">${esc(t('relWelch'))}</div><div class="mono-num font-bold">${isNaN(w.p) ? '—' : (w.p < 0.001 ? '< 0,001' : nf(w.p, 3))}</div></div></div>` : ''}</div>`;
    }
    // course table
    let courseHTML = '';
    const cc = courseCol(ds);
    if (cc) {
      const g = {}; view.forEach(r => { const c = r.vals[cc.idx], y = valY(ds, r, S.relY); if (c && y !== null) (g[c] = g[c] || []).push(y); });
      const keys = Object.keys(g).sort((a, b) => a.localeCompare(b, 'kk', { numeric: true }));
      if (keys.length) courseHTML = `<div class="rounded-2xl p-4 border" style="background:var(--bg-surface);border-color:var(--border)"><h3 class="font-bold text-sm mb-2">${esc(t('relCourse'))}</h3><table class="w-full text-xs sv-table"><thead><tr>${t('relCourseHead').map(h => `<th class="text-left pb-2 pr-3">${esc(h)}</th>`).join('')}</tr></thead><tbody>${keys.map(k => `<tr><td class="py-1.5 pr-3">${esc(k)}</td><td class="mono-num">${g[k].length}</td><td class="mono-num font-bold">${nf(mean(g[k]), 2)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    $('#sv-panel').innerHTML = `
      <div class="grid lg:grid-cols-3 gap-5">
        <div class="lg:col-span-2 rounded-2xl p-4 border space-y-3" style="background:var(--bg-surface);border-color:var(--border)">
          <h3 class="font-bold text-sm">${esc(t('relTitle'))}</h3>
          <div class="grid sm:grid-cols-2 gap-3">${sel('sv-relx', xs, S.relX, t('relX'))}${sel('sv-rely', ys, S.relY, t('relY'))}</div>
          <div style="height:300px"><canvas id="sv-ch-rel" role="img" aria-label="${esc(t('relTitle'))}"></canvas></div>
          ${statHTML}
          <p class="text-[11px]" style="color:var(--ink-muted)">${esc(t('relNote'))}</p>
        </div>
        <div class="space-y-5">${grpHTML}${courseHTML}</div>
      </div>`;
    if (pts.length) {
      // jitter for overlapping integer points (deterministic)
      let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - .5); };
      const jit = pts.map(p => ({ x: p.x + rnd() * .16, y: p.y + rnd() * .16 }));
      const X = pts.map(p => p.x), Y = pts.map(p => p.y), mx = mean(X), my = mean(Y);
      let sxy = 0, sxx = 0; for (let i = 0; i < X.length; i++) { sxy += (X[i] - mx) * (Y[i] - my); sxx += (X[i] - mx) ** 2; }
      const slope = sxx > 0 ? sxy / sxx : 0, icpt = my - slope * mx, x0 = Math.min(...X), x1 = Math.max(...X);
      const xl = xs.find(o => o.id === S.relX).label, yl = ys.find(o => o.id === S.relY).label;
      mkChart($('#sv-ch-rel'), {
        type: 'scatter',
        data: { datasets: [
          { label: 'n', data: jit, backgroundColor: 'rgba(45,212,191,.75)', borderColor: 'rgba(45,212,191,1)', pointRadius: 5, pointHoverRadius: 7 },
          { label: 'trend', type: 'line', data: sxx > 0 ? [{ x: x0, y: slope * x0 + icpt }, { x: x1, y: slope * x1 + icpt }] : [], borderColor: tc.gold, borderWidth: 2, borderDash: [6, 4], pointRadius: 0, fill: false }] },
        options: baseOpts(tc, {
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ctx.datasetIndex === 0 ? ` X = ${nf(pts[ctx.dataIndex].x, 2)} · Y = ${nf(pts[ctx.dataIndex].y, 2)}` : '' } } },
          scales: { x: { title: { display: true, text: xl, color: tc.mute }, ticks: { color: tc.mute }, grid: { color: tc.grid } }, y: { title: { display: true, text: yl, color: tc.mute }, ticks: { color: tc.mute }, grid: { color: tc.grid } } }
        })
      });
    }
    $('#sv-relx').addEventListener('change', e => { S.relX = e.target.value; renderPanel(); });
    $('#sv-rely').addEventListener('change', e => { S.relY = e.target.value; renderPanel(); });
  }

  /* ---------------- tab: table ---------------- */
  function renderTable(view) {
    const ds = S.ds, tb = S.tbl, cc = courseCol(ds);
    const cols = ds.cols.filter(c => c.type !== 'text' || true);
    const hasKeys = keyed(ds).length > 0, vk = keyed(ds).filter(c => c.code && c.code[0] === 'V');
    let rows = view.map(r => ({ r, sc: vk.length ? scoreOf(ds, r, 'V') : null }));
    const q = tb.q.trim().toLowerCase();
    if (q) rows = rows.filter(o => o.r.raw.some(v => String(v).toLowerCase().includes(q)));
    if (tb.course && cc) rows = rows.filter(o => o.r.vals[cc.idx] === tb.course);
    if (tb.incomplete) rows = rows.filter(o => ds.cols.some(c => c.type !== 'time' && o.r.vals[c.idx] === null));
    if (tb.sort.col !== null) {
      const ci = tb.sort.col, c = ci === 'sc' ? null : ds.cols[ci], dir = tb.sort.dir;
      rows.sort((a, b) => {
        const va = ci === 'sc' ? a.sc : (c.type === 'likert' ? a.r.vals[ci] : a.r.raw[ci]), vb = ci === 'sc' ? b.sc : (c.type === 'likert' ? b.r.vals[ci] : b.r.raw[ci]);
        if (va === null || va === '' ) return 1; if (vb === null || vb === '') return -1;
        return (typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb), 'kk', { numeric: true })) * dir;
      });
    }
    const head = cols.map(c => `<th data-svsort="${c.idx}" class="sv-th" title="${esc(c.header)}">${esc(c.type === 'time' ? t('tbTime') : (c.code || c.header.slice(0, 10)))}${tb.sort.col === c.idx ? (tb.sort.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('');
    const body = rows.map((o, i) => `<tr><td class="mono-num" style="color:var(--ink-muted)">${o.r.i + 1}</td>${cols.map(c => {
      const raw = o.r.raw[c.idx], v = o.r.vals[c.idx];
      if (c.type === 'likert') return `<td class="mono-num text-center" style="background:${v === null ? 'transparent' : heat(v, c.scaleMax)}">${v === null ? '<span style="color:var(--accent-err)">∅</span>' : v}</td>`;
      if (c.type === 'choice' && c.key) { const ok = raw === c.key; const s = raw === '' ? '<span style="color:var(--accent-err)">∅</span>' : (ok ? '✓' : (/^н/i.test(raw) ? '?' : '✕')); return `<td class="text-center font-bold" style="color:${raw === '' ? 'inherit' : ok ? 'var(--accent-ok)' : (/^н/i.test(raw) ? 'var(--ink-muted)' : 'var(--accent-err)')}" title="${esc(raw)}">${s}</td>`; }
      if (c.type === 'time') return `<td class="mono-num whitespace-nowrap" style="color:var(--ink-muted)">${esc(raw.replace(/ GMT.*$/, ''))}</td>`;
      return `<td class="whitespace-nowrap">${raw === '' ? '<span style="color:var(--accent-err)">∅</span>' : esc(raw)}</td>`;
    }).join('')}${hasKeys && vk.length ? `<td class="mono-num text-center font-bold">${o.sc}/${vk.length}</td>` : ''}</tr>`).join('');
    const courses = cc ? Array.from(new Set(view.map(r => r.vals[cc.idx]).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'kk', { numeric: true })) : [];
    $('#sv-panel').innerHTML = `
      <div class="rounded-2xl p-4 border" style="background:var(--bg-surface);border-color:var(--border)">
        <div class="flex flex-wrap items-center gap-2.5 mb-3">
          <input id="sv-tb-q" type="search" value="${esc(tb.q)}" placeholder="${esc(t('tbSearch'))}" aria-label="${esc(t('tbSearch'))}" class="rounded-lg px-3 py-1.5 text-xs border w-44" style="background:var(--bg-card);border-color:var(--border);color:var(--ink)" />
          ${cc ? `<select id="sv-tb-course" class="rounded-lg px-2.5 py-1.5 text-xs border" style="background:var(--bg-card);border-color:var(--border);color:var(--ink)"><option value="">${esc(t('tbCourse'))}</option>${courses.map(c => `<option ${tb.course === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>` : ''}
          <label class="flex items-center gap-1.5 text-xs cursor-pointer" style="color:var(--ink-muted)"><input id="sv-tb-inc" type="checkbox" ${tb.incomplete ? 'checked' : ''} />${esc(t('tbIncomplete'))}</label>
          <span class="ml-auto mono-num text-[11px]" style="color:var(--ink-muted)">${esc(t('tbRows', rows.length, view.length))}</span>
        </div>
        <div class="overflow-auto rounded-xl border" style="max-height:480px;border-color:var(--border)">
          <table class="sv-table sv-grid text-[11px] w-full"><thead><tr><th class="sv-th">${esc(t('tbNum'))}</th>${head}${hasKeys && vk.length ? `<th data-svsort="sc" class="sv-th">${esc(t('tbScore'))}${tb.sort.col === 'sc' ? (tb.sort.dir > 0 ? ' ▲' : ' ▼') : ''}</th>` : ''}</tr></thead><tbody>${body}</tbody></table>
        </div>
      </div>`;
    const re = () => renderTable(viewOf());
    let tm; $('#sv-tb-q').addEventListener('input', e => { S.tbl.q = e.target.value; clearTimeout(tm); tm = setTimeout(() => { re(); const i = $('#sv-tb-q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 160); });
    const sc = $('#sv-tb-course'); if (sc) sc.addEventListener('change', e => { S.tbl.course = e.target.value; re(); });
    $('#sv-tb-inc').addEventListener('change', e => { S.tbl.incomplete = e.target.checked; re(); });
    $$('#sv-panel [data-svsort]').forEach(th => th.addEventListener('click', () => { const k = th.dataset.svsort === 'sc' ? 'sc' : +th.dataset.svsort; if (S.tbl.sort.col === k) S.tbl.sort.dir *= -1; else S.tbl.sort = { col: k, dir: 1 }; re(); }));
  }

  /* ---------------- tab: quality ---------------- */
  function renderQuality(view) {
    const ds = S.ds, all = ds.resp, qcols = ds.cols.filter(c => c.type !== 'time');
    const missing = []; all.forEach(r => qcols.forEach(c => { if (r.vals[c.idx] === null) missing.push({ r, c }); }));
    const seen = {}, dups = []; all.forEach(r => { const k = r.raw.slice(1).join('|'); if (seen[k] !== undefined) dups.push([seen[k] + 1, r.i + 1]); else seen[k] = r.i; });
    const range = []; likertCols(ds).forEach(c => all.forEach(r => { const v = r.vals[c.idx]; if (v !== null && (v < 1 || v > c.scaleMax)) range.push({ r, c, v }); }));
    const str = all.filter(r => isStraight(ds, r));
    const card = (label, n, detail, bad) => `<div class="rounded-2xl p-4 border" style="background:var(--bg-surface);border-color:${bad ? 'rgba(248,113,113,.45)' : 'var(--border)'}"><div class="text-[10px] font-bold uppercase tracking-wider" style="color:var(--ink-muted)">${esc(label)}</div><div class="mono-num text-2xl font-extrabold mt-1" style="color:${bad ? 'var(--accent-err)' : 'var(--accent-ok)'}">${n}</div><div class="text-[11px] mt-1 leading-snug" style="color:var(--ink-muted)">${detail}</div></div>`;
    const miss = missing.map(m => `№${m.r.i + 1} · ${esc(m.c.code || m.c.header.slice(0, 12))}`).join(', ');
    const strD = str.map(r => `№${r.i + 1} (${esc(String(Object.values(r.vals).find(v => typeof v === 'number')))}×${likertCols(ds).length})`).join(', ');
    const scen = [[t('qRobAll'), all], [t('qRobNoStr'), all.filter(r => !isStraight(ds, r))]].concat(ds.meta.builtin && all.length > 24 ? [[t('qRobSnap'), all.slice(0, 24)]] : []);
    const robRows = scen.map(([l, v]) => { const m = metrics(ds, v); return `<tr><td class="py-1.5 pr-3">${esc(l)}</td><td class="mono-num">${v.length}</td><td class="mono-num">${m.c1 ? pf(m.c1.k / m.c1.n) + ` <span style="color:var(--ink-muted)">(${m.c1.k}/${m.c1.n})</span>` : '—'}</td><td class="mono-num">${m.b1 ? pf(m.b1.k / m.b1.n) + ` <span style="color:var(--ink-muted)">(${m.b1.k}/${m.b1.n})</span>` : '—'}</td><td class="mono-num">${m.v3 ? pf(m.v3.p) + ` <span style="color:var(--ink-muted)">(${m.v3.k}/${m.v3.n})</span>` : '—'}</td><td class="mono-num">${isNaN(m.alpha.a) ? '—' : nf(m.alpha.a, 2)}</td></tr>`; }).join('');
    const m = ds.meta;
    $('#sv-panel').innerHTML = `
      <div class="rounded-2xl p-4 border mb-5" style="background:var(--bg-surface);border-color:var(--border)"><h3 class="font-bold text-sm">${esc(t('qTitle'))}</h3></div>
      <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        ${card(t('qMissing'), missing.length, missing.length ? miss : t('qNone'), missing.length > 0)}
        ${card(t('qDup'), dups.length, dups.length ? dups.map(d => '№' + d.join(' = №')).join(', ') : t('qNone'), dups.length > 0)}
        ${card(t('qRange'), range.length, range.length ? range.map(x => `№${x.r.i + 1} ${esc(x.c.code)}=${x.v}`).join(', ') : t('qNone'), range.length > 0)}
        ${card(t('qStraight'), str.length, str.length ? `${strD} · ${esc(t('qIn'))} ${all.length}` : t('qNone'), str.length > 0)}
      </div>
      <div class="rounded-2xl p-4 border mt-5 overflow-x-auto" style="background:var(--bg-surface);border-color:var(--border)"><h3 class="font-bold text-sm mb-2">${esc(t('qRobTitle'))}</h3>
        <table class="w-full text-xs sv-table"><thead><tr>${t('qRobHead').map((h, i) => `<th class="text-left pb-2 ${i ? 'pr-3' : ''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${robRows}</tbody></table></div>
      <div class="rounded-2xl p-4 border mt-5" style="background:var(--bg-surface);border-color:var(--border)"><h3 class="font-bold text-sm mb-2">${esc(t('qPassport'))}</h3>
        <dl class="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
          <div class="flex gap-2"><dt style="color:var(--ink-muted)">${esc(t('pName'))}:</dt><dd class="mono-num break-all">${esc(m.name)}</dd></div>
          <div class="flex gap-2"><dt style="color:var(--ink-muted)">${esc(t('pSize'))}:</dt><dd class="mono-num">${nf(m.size / 1024, 1)} KB</dd></div>
          <div class="flex gap-2"><dt style="color:var(--ink-muted)">${esc(t('pShape'))}:</dt><dd class="mono-num">${m.rows} ${esc(t('pRows'))} × ${m.cols} ${esc(t('pCols'))}</dd></div>
          <div class="flex gap-2"><dt style="color:var(--ink-muted)">${esc(t('pDelim'))}:</dt><dd class="mono-num">${esc(m.delim)}</dd></div>
          <div class="flex gap-2 sm:col-span-2"><dt style="color:var(--ink-muted)">${esc(t('pSha'))}:</dt><dd class="mono-num break-all">${esc(m.sha)}</dd></div>
          <div class="flex gap-2"><dt style="color:var(--ink-muted)">${esc(t('pTime'))}:</dt><dd class="mono-num">${m.time.toLocaleString(lang() === 'ru' ? 'ru-RU' : 'kk-KZ')}</dd></div>
        </dl></div>`;
  }

  /* ---------------- orchestrate ---------------- */
  function renderPanel() {
    killCharts();
    const view = viewOf();
    ({ overview: renderOverview, likert: renderLikert, know: renderKnow, rel: renderRel, table: renderTable, quality: renderQuality })[S.tab](view);
  }
  function renderAll() {
    if (!S.ds) return;
    renderStatic(); renderPassport(); renderKPIs(viewOf()); renderPanel();
  }

  /* ---------------- global numbers shared with the rest of the platform ---------------- */
  function pushGlobals() {
    if (!S.ds) return;
    const view = viewOf(), ds = S.ds, mt = metrics(ds, view);
    const vars = { n: view.length, alpha: isNaN(mt.alpha.a) ? '—' : nf(mt.alpha.a, 2) };
    const c1 = mt.c1, b1 = mt.b1, v3 = mt.v3;
    vars.c1p = c1 && c1.n ? pf(c1.k / c1.n) : '—'; vars.c1k = c1 ? c1.k : '—'; vars.c1n = c1 ? c1.n : '—';
    vars.b1p = b1 && b1.n ? pf(b1.k / b1.n) : '—'; vars.b1k = b1 ? b1.k : '—'; vars.b1n = b1 ? b1.n : '—';
    vars.v3p = v3 && v3.n ? pf(v3.p) : '—'; vars.v3k = v3 ? v3.k : '—'; vars.v3n = v3 ? v3.n : '—';
    ['V1', 'V2', 'V3'].forEach(code => { const c = byCode(ds, code); const q = c && c.key ? correctShare(c, view) : null; vars[code.toLowerCase() + 'pc'] = q && q.n ? pf(q.p) : '—'; vars[code.toLowerCase() + 'dist'] = c && c.type === 'choice' ? dist3(c, view) : null; });
    window.ZHOTT.survey = { vars, ready: true, view, ds };
    if (Z().onSurvey) Z().onSurvey(vars);
  }
  function dist3(c, view) {
    const ans = view.filter(r => r.vals[c.idx] !== null), n = ans.length;
    const ok = ans.filter(r => r.vals[c.idx] === c.key).length, un = ans.filter(r => r.vals[c.idx] !== c.key && /^н/i.test(r.vals[c.idx])).length;
    return { n, ok, un, bad: n - ok - un };
  }

  /* ---------------- exports ---------------- */
  function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400); toast(t('downloaded')); }
  function csvCell(v) { v = String(v); return /[",\n\r;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function exportCSV() {
    const ds = S.ds, view = viewOf(); if (!ds) return;
    const vk = keyed(ds).filter(c => c.code && c.code[0] === 'V'), dk = keyed(ds).filter(c => c.code && c.code[0] === 'D');
    const head = ds.headers.concat(vk.length ? ['V_дұрыс_саны'] : [], dk.length ? ['D_дұрыс_саны'] : []);
    const lines = [head.map(csvCell).join(',')];
    view.forEach(r => lines.push(r.raw.concat(vk.length ? [scoreOf(ds, r, 'V')] : [], dk.length ? [scoreOf(ds, r, 'D')] : []).map(csvCell).join(',')));
    download('zhott_survey_clean.csv', new Blob(['\uFEFF' + lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }));
  }
  function exportPNG() {
    const cv = S.charts.map(c => c.canvas).filter(Boolean); if (!cv.length) { toast(t('noSuchCols')); return; }
    const dpr = 2, W = Math.max(...cv.map(c => c.width)) , pad = 24 * dpr, head = 56 * dpr, foot = 36 * dpr;
    const H = head + cv.reduce((a, c) => a + c.height + pad, 0) + foot, out = document.createElement('canvas'); out.width = W + pad * 2; out.height = H;
    const g = out.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, out.width, out.height);
    g.fillStyle = '#0F172A'; g.font = `700 ${18 * dpr}px "Times New Roman", Times, serif`; g.fillText('ЖӨТТ · ' + t('title'), pad, 34 * dpr);
    g.fillStyle = '#475569'; g.font = `${12 * dpr}px "Times New Roman", Times, serif`;
    let y = head;
    cv.forEach(c => {
      const tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height; const tg = tmp.getContext('2d');
      tg.fillStyle = '#0B1220'; tg.fillRect(0, 0, tmp.width, tmp.height); tg.drawImage(c, 0, 0);
      g.drawImage(tmp, pad, y); y += c.height + pad;
    });
    const m = S.ds.meta; g.fillStyle = '#475569';
    g.fillText(`${m.name} · n = ${viewOf().length} · ${m.sha !== '—' ? 'SHA-256 ' + m.sha.slice(0, 12) + '…' : ''} · ${new Date().toLocaleDateString()}`, pad, H - 14 * dpr);
    out.toBlob(b => download('zhott_survey_charts.png', b), 'image/png');
  }
  function summaryText() {
    const ds = S.ds, view = viewOf(), L = lang();
    const lines = [t('sumIntro', view.length, ds.meta.name)].concat(insights(view));
    const mt = metrics(ds, view);
    const vk = keyed(ds).filter(c => c.code && c.code[0] === 'V');
    if (vk.length) lines.push((L === 'ru' ? 'Практические задания: ' : 'Практикалық тапсырмалар: ') + vk.map(c => { const q = correctShare(c, view); return `${c.code} — ${pf(q.p)} (${q.k}/${q.n})`; }).join('; ') + '.');
    if (S.noStraight) lines.push(L === 'ru' ? 'Расчёт выполнен без респондентов с одинаковыми оценками.' : 'Есеп бірдей баға берген қатысушыларсыз жүргізілді.');
    return lines.join('\n');
  }
  function copySummary() {
    const txt = summaryText();
    const done = () => toast(t('copied'));
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => fb(txt, done)); else fb(txt, done);
    function fb(s, cb) { const ta = document.createElement('textarea'); ta.value = s; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); cb(); }
  }

  /* ---------------- events ---------------- */
  async function loadFile(file) {
    if (!file) return;
    const buf = await file.arrayBuffer();
    const text = new TextDecoder('utf-8').decode(buf);
    const ok = await ingest(text, file.name, new Uint8Array(buf), false);
    if (ok) toast(t('loaded', file.name));
  }
  function loadBuiltin(silent) {
    const b = window.SURVEY_BUILTIN; if (!b) return Promise.resolve(false);
    return ingest(b.csv, b.name, null, true).then(ok => { if (ok && !silent) toast(t('builtinLoaded')); return ok; });
  }
  function bind() {
    const dz = $('#sv-drop'), fi = $('#sv-file');
    dz.addEventListener('click', () => fi.click());
    dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } });
    ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('drag-over'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('drag-over'); }));
    dz.addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; loadFile(f); });
    fi.addEventListener('change', e => { loadFile(e.target.files && e.target.files[0]); fi.value = ''; });
    $('#sv-btn-builtin').addEventListener('click', () => loadBuiltin(false));
    $('#sv-btn-csv').addEventListener('click', exportCSV);
    $('#sv-btn-png').addEventListener('click', exportPNG);
    $('#sv-btn-sum').addEventListener('click', copySummary);
    $('#sv-scope-all').addEventListener('click', () => { S.scope = 'all'; renderAll(); pushGlobals(); });
    $('#sv-scope-snap').addEventListener('click', () => { S.scope = 'snap'; renderAll(); pushGlobals(); });
    $('#sv-nostraight').addEventListener('change', e => { S.noStraight = e.target.checked; renderAll(); pushGlobals(); });
    $$('#sv-tabs [data-svtab]').forEach(b => b.addEventListener('click', () => { S.tab = b.dataset.svtab; renderStatic(); renderPanel(); }));
    $('#sv-tabs').addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const tabs = $$('#sv-tabs [data-svtab]'), i = tabs.findIndex(b => b.dataset.svtab === S.tab), j = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
      e.stopPropagation(); S.tab = tabs[j].dataset.svtab; renderStatic(); renderPanel(); tabs[j].focus();
    });
  }

  /* ---------------- public API ---------------- */
  window.SurveyStudio = {
    init() { if (!$('#survey-studio')) return Promise.resolve(); bind(); return loadBuiltin(true); },
    refresh() { if (S.ds) { renderAll(); } },
    onLang() { if (S.ds) renderAll(); else renderStatic(); },
    onTheme() { if (S.ds) renderPanel(); },
    getVars() { return (window.ZHOTT && window.ZHOTT.survey) || null; },
    _state: S, _util: { parseCSV, pearson, cronbach, welch, wilson, tTwoSided, ranks }
  };
})();
