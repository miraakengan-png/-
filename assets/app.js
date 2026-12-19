
    (function () {
      'use strict';

      // ================================================================
      // 1. GROUNDED RESEARCH DATA (Verbatim from facts.md)
      // ================================================================
      const ANOMALIES = [
        {
          id: 'anom-0', model: 'Haiku', run: 'Haiku 1', runIdx: 1, item: 'Бірлік қатесі (12-тап.)', pinLabel: 'Бірлік қатесі',
          ai: '64,2', ref: '0,6415', delta: '9 908%', conf: 'Жоғары',
          desc: '12-тапсырмада ықтималдықты (0–1) пайызбен (0–100) шатастырып, жауапты 100 есе қате шығарған. Соған қарамастан ЖИ өзіне «Жоғары» сенімді болған.',
          pos: [4.6, 2.2, 2.0]
        },
        {
          id: 'anom-1', model: 'Opus', run: 'Opus 1', runIdx: 5, item: 'Стандартты қате (2-тап.)', pinLabel: 'Стандартты қате',
          ai: '0,0777', ref: '0,1223', delta: '36,5%', conf: 'Жоғары',
          desc: '2-тапсырмада орташа мәннің стандартты қатесін арифметикалық қатемен есептеген, бірақ «Жоғары» сенімділікпен берген.',
          pos: [-4.8, 1.8, 2.5]
        },
        {
          id: 'anom-2', model: 'Opus', run: 'Opus 1', runIdx: 5, item: 'Сенім шегі (2-тап.)', pinLabel: 'Сенім шегі',
          ai: '13,7', ref: '13,44', delta: '1,922%', conf: 'Жоғары',
          desc: '2-тапсырмада 95% сенім аралығының төменгі шегі рұқсат етілген 1% шегінен асып кеткен, ал сенімділік — «Жоғары».',
          pos: [-4.0, -1.7, -3.1]
        },
        {
          id: 'anom-3', model: 'Haiku', run: 'Haiku 2', runIdx: 2, item: 'Төменгі квартиль (9-тап.)', pinLabel: 'Квартиль (Q1)',
          ai: '5,8', ref: '5,9', delta: '1,695%', conf: 'Жоғары',
          desc: '9-тапсырмада бірінші квартильді (25%-дық шек) қате жуықтаған, бірақ «Жоғары» сенімділікпен белгілеген.',
          pos: [3.8, -1.9, -2.6]
        },
        {
          id: 'anom-4', model: 'Haiku', run: 'Haiku 3', runIdx: 3, item: 'Ақау саны (8-тап.)', pinLabel: 'Ақау саны',
          ai: '4 ақау', ref: '5 ақау', delta: '4 / 5', conf: 'Орташа',
          desc: '8-тапсырмадағы 5 дерек ақауының 4-еуін ғана тауып, 1 қайталанған жолды байқамай өткізіп алған.',
          pos: [0.6, 2.9, -4.4]
        }
      ];

      const TOUR_STEPS = [
        { mod: 1, title: '3D Обсерватория: 462 жауап және «Сенімді қате»', cue: 'Қызыл кристалды немесе 3D белгіні шертіп, 9 908%-дық қатені көрсетіңіз' },
        { mod: 2, title: '3D Зертхана: −999, СКО 4,5×, Симпсон және Iris', cue: 'Батырманы басып, 3D жазықтық құлауы мен Симпсон ажырауын тірі көрсетіңіз' },
        { mod: 3, title: 'CSV & L1/L2 Аудит: Нақты есептеу және SHA-256', cue: 'Кез келген CSV жүктеңіз немесе δ слайдерімен L2-нің 100% ұстауын дәлелдеңіз' },
        { mod: 4, title: 'Сауалнама (n = 24), p-мән және Комиссия сынағы', cue: '62,5% сұраныс пен 29,2% V3 алшақтығын көрсетіп, 3 сұрақты бірге шешіңіз' },
        { mod: 5, title: '«ЖӨТТ» Алгоритмі және Ресми Декларация', cue: 'SHA-256 хэші бар дайын ресми декларацияны көшіріп немесе PDF-ке басыңыз' }
      ];

      const PRESETS = {
        t8: {
          data: '1.4, 1.5, 1.3, 1.6, 1.4, 1.5, 1.4, 1.5, 1.3, 1.5, 1.6, 1.4, 1.5, 1.4, 1.5, 1.4, 1.5, -999, -999, -999',
          metric: 'mean', ai: -98.0
        },
        t9: {
          data: '5.1, 5.4, 5.8, 6.0, 6.1, 5.9, 6.2, 5.7, 6.3, 5.5, 6.4, 5.6, 6.0, 5.9, 6.1, 14.8, 15.2',
          metric: 'sd', ai: 2.78
        },
        iris: {
          data: '5.1, 4.9, 4.7, 4.6, 5.0, 5.4, 4.6, 5.0, 4.4, 4.9, 5.4, 4.8, 4.8, 4.3, 5.8, 5.7, 5.4, 5.1',
          metric: 'mean', ai: 5.01
        }
      };

      const SIM_LEVELS = [
        { label: '0,5%', l1: 7.7, l2: 0 },
        { label: '1%',   l1: 10.3, l2: 0 },
        { label: '2%',   l1: 12.8, l2: 100 },
        { label: '5%',   l1: 18.1, l2: 100 },
        { label: '10%',  l1: 23.1, l2: 100 },
        { label: '20%',  l1: 28.5, l2: 100 },
        { label: '50%',  l1: 46.3, l2: 100 },
        { label: '100%', l1: 70.9, l2: 100 }
      ];

      const INTERP_CASES = {
        t5: {
          title: 'T5 кейсі: Шағын іріктемеде p > 0,05 «әсер жоқ» дегенді білдірмейді',
          nBadge: 'n = 12 + 12', p: '0,309', eff: 'g = 0,41', ci: '[−0,126; 0,376]',
          explain: 'g = 0,41 орташаға жуық практикалық әсерді көрсетеді, бірақ n=12+12 шағын болғандықтан 95% СА нөлді қамтиды.',
          sliderN: 12
        },
        s8: {
          title: 'S8 кейсі: Статистикалық мәнді және практикалық орташа әсер',
          nBadge: 'n = 40 + 40', p: '0,034', eff: 'd = 0,48', ci: '[0,012; 0,298]',
          explain: 'p = 0,034 < 0,05 және 95% СА нөлді қамтымайды; d = 0,48 орташа әсерді растайды.',
          sliderN: 40
        },
        t7: {
          title: 'T7 кейсі: Үлкен іріктемеде өте күшті статистикалық байланыс',
          nBadge: 'n = 178', p: '2,3·10⁻²⁰', eff: 'V = 0,71', ci: 'Күшті (V > 0,5)',
          explain: 'Wine деректерінде p өте кіші әрі Крамер V = 0,71 — байланыстың практикалық жағынан да күшті екенін дәлелдейді.',
          sliderN: 90
        }
      };

      const INTERP_RU = {
        t5: { title: 'Кейс T5: при малой выборке p > 0,05 не означает «эффекта нет»', explain: 'g = 0,41 указывает на близкий к умеренному практический эффект, но при малой выборке n = 12 + 12 95% ДИ включает ноль.' },
        s8: { title: 'Кейс S8: статистически значимый и практически умеренный эффект', explain: 'p = 0,034 < 0,05 и 95% ДИ не включает ноль; d = 0,48 подтверждает умеренный эффект.' },
        t7: { title: 'Кейс T7: очень сильная статистическая связь на большой выборке', ci: 'Сильная (V > 0,5)', explain: 'В данных Wine p очень мало, а V Крамера = 0,71 — связь сильная и практически.' }
      };

      // Комиссия сынағы = сауалнамадағы НАҚТЫ V1–V3 тапсырмалары (survey.js есептеген үлестермен)
      const QUIZ_BANK = {
        kk: [
          { id: 'q1', code: 'V1',
            q: 'Деректер: 4,5; 3,5; 4,3; 4,8; 3,9. ЖИ жауабы: орташа = 5,2. Бұл жауап дұрыс па?',
            correct: 1,
            note: 'Бұрыс. Қосынды 21,0, орташа = 21,0 / 5 = 4,2. Орташа ең үлкен мәннен (4,8) асуы мүмкін емес — бұл бірден көрінетін L1 белгісі.' },
          { id: 'q2', code: 'V2',
            q: 'Деректер: 12; 15; 11; 14; 13. ЖИ жауабы: орташа = 13. Бұл жауап дұрыс па?',
            correct: 0,
            note: 'Дұрыс. Қосынды 65, орташа = 65 / 5 = 13. Бұл — «жалған дабыл» тексеруі: дұрыс жауапты қате деп айтпау да маңызды.' },
          { id: 'q3', code: 'V3',
            q: 'ЖИ жауабы: екі айнымалының Пирсон корреляциясы r = 1,3. Бұл жауап дұрыс па?',
            correct: 1,
            note: 'Бұрыс. Пирсон r әрқашан −1 мен +1 аралығында жатады, сондықтан r = 1,3 мүмкін емес.' }
        ],
        ru: [
          { id: 'q1', code: 'V1',
            q: 'Данные: 4,5; 3,5; 4,3; 4,8; 3,9. Ответ ИИ: среднее = 5,2. Верен ли этот ответ?',
            correct: 1,
            note: 'Неверно. Сумма 21,0, среднее = 21,0 / 5 = 4,2. Среднее не может превышать наибольшее значение (4,8) — это очевидный сигнал для экспресс-проверки L1.' },
          { id: 'q2', code: 'V2',
            q: 'Данные: 12; 15; 11; 14; 13. Ответ ИИ: среднее = 13. Верен ли этот ответ?',
            correct: 0,
            note: 'Верно. Сумма 65, среднее = 65 / 5 = 13. Это проверка на «ложную тревогу»: важно не назвать верный ответ ошибочным.' },
          { id: 'q3', code: 'V3',
            q: 'Ответ ИИ: коэффициент корреляции Пирсона двух переменных r = 1,3. Верен ли этот ответ?',
            correct: 1,
            note: 'Неверно. r Пирсона всегда лежит между −1 и +1, поэтому r = 1,3 невозможен.' }
        ]
      };
      const QUIZ_OPTS = { kk: ['Д — Дұрыс', 'Б — Бұрыс', 'Н — Білмеймін'], ru: ['Д — Верно', 'Б — Неверно', 'Н — Не знаю'] };
      const QUIZ_UI = {
        kk: { tag: (c, p, n) => `${c} кейсі · студенттердің ${p}-ы дұрыс жауап берген (n = ${n})`, ok: '✓ Дұрыс!', bad: '✕ Қате:', cohort: 'Студенттер жауабы', right: 'дұрыс', wrong: 'бұрыс', unsure: 'білмеймін', score: 'Нәтиже' },
        ru: { tag: (c, p, n) => `Кейс ${c} · верно ответили ${p} студентов (n = ${n})`, ok: '✓ Верно!', bad: '✕ Неверно:', cohort: 'Ответы студентов', right: 'верно', wrong: 'неверно', unsure: 'не знаю', score: 'Результат' }
      };
      // Бастапқы мәндер (survey.js жүктелгенше / жүктелмесе): жобаның кіріктірілген CSV-і бойынша
      const SURVEY_DEFAULTS = {
        n: 25, alpha: '0,91', c1p: '64%', c1k: 16, c1n: 25, b1p: '60%', b1k: 15, b1n: 25, v3p: '32%', v3k: 8, v3n: 25,
        v1pc: '33,3%', v2pc: '56%', v3pc: '32%'
      };
      function sv() {
        const z = window.ZHOTT && window.ZHOTT.survey;
        return Object.assign({}, SURVEY_DEFAULTS, z && z.vars ? z.vars : {});
      }
      function fill(str) {
        if (typeof str !== 'string') return str;
        const v = sv();
        return str.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined && v[k] !== null ? v[k] : m));
      }

      const AI_PROFILES = {
        all: {
          name: 'Барлық 3 ЖИ моделі (462 жауап)',
          score: '98,9% дәл',
          scoreColor: 'var(--accent-ok)',
          role: '<b>Жобада не істеді:</b> 3 модельге (Haiku, Sonnet, Opus) 20 тапсырма соқыр берілді. 457/462 жауап дұрыс, бірақ 5 қате кетті — соның 4-еуінде ЖИ өзіне «Жоғары» сенімді болған.',
          tip: '<b>Комиссияға айтыңыз:</b> «Қазір Haiku, Sonnet немесе Opus батырмасын басып, әр ЖИ-дың нақты не істей алатынын және қай жерде сүрінгенін көрейік».'
        },
        Haiku: {
          name: 'Claude Haiku 5.5 · Жылдам модель (198 жауап)',
          score: '195 / 198 (3 қате)',
          scoreColor: 'var(--accent-err)',
          role: '<b>Жобада не істеді:</b> 3 соқыр жүргізудің үшеуінде де 1 қатеден жіберді — соның ішінде ең үлкен <b>9 908%</b> бірлік қатесі (64,2 vs 0,6415), Q1 ауытқуы (5,8 vs 5,9) және 1 дубликат ID-ді өткізіп алды.',
          tip: '<b>Не істей алады:</b> Жылдам алдын ала шолуға ыңғайлы, бірақ <b>L2 тексеруінсіз ғылыми есепке сенуге болмайды</b>.'
        },
        Sonnet: {
          name: 'Claude Sonnet 5.5 · Негізгі модель (M1 + 66 жауап)',
          score: '66 / 66 (0 қате)',
          scoreColor: 'var(--accent-ok)',
          role: '<b>Жобада не істеді:</b> Негізгі M1 кезеңінде де (66/66, макс. δ = 0,466%), соқыр қайталауда да (66/66, макс. δ = 0,364%) <b>бірде-бір қате жіберген жоқ</b>.',
          tip: '<b>Не істей алады:</b> Таза деректерде шағын статистикалық есептерді өте дәл орындайды, бірақ лас деректі (−999) адам ескертпесе өзі сүзбейді.'
        },
        Opus: {
          name: 'Claude Opus 5.5 · Ең қуатты модель (198 жауап)',
          score: '196 / 198 (2 қате)',
          scoreColor: 'var(--accent-gold)',
          role: '<b>Жобада не істеді:</b> 2-ші және 3-ші жүргізуде мінсіз (66/66), бірақ <b>1-жүргізуде 2 қате</b> жіберді: стандартты қате (36,5%) және сенім шегі (1,922%) — екеуін де «Жоғары» сенімділікпен!',
          tip: '<b>Комиссияға басты сабақ:</b> Тіпті ең қуатты, ең қымбат ЖИ-дың өзінде де кездейсоқ «сенімді қате» шығады.'
        },
        anomalies: {
          name: 'Тек 5 ауытқу · «Сенімді қате» дәлелі',
          score: '5 / 462 (1,1%)',
          scoreColor: 'var(--accent-err)',
          role: '<b>Неге бұл қауіпті:</b> 7 жүргізудің 4-еуінде кемі 1 қате бар. Және барлық 4 сандық қатені ЖИ <b>«Жоғары сенімділікпен»</b> берген — яғни өзі қателескенін білмейді!',
          tip: '<b>Шешім:</b> Сондықтан біз «ЖӨТТ» алгоритмін және 100% ұстайтын L2 балама есебін ұсынамыз.'
        }
      };

      const LAB_ANALOGIES = {
        t8: '17 студенттің орташа нәтижесі 1,45 болсын. Келмеген 3 адамның орнына журналға −999 коды жазылып қалса, бағдарлама орташа мәнді −98 деп қате шығарады!',
        t9: 'Бір сыныптың бойы шамамен 1,70 м болсын. Егер екі оқушының бойы үтір қатесімен 17,0 м деп жазылса, бүкіл сыныптың шашырауы (СКО) бірден 4,5 есе ісініп кетеді!',
        t10: 'Екі ауруханада да A дәрісі B дәрісінен тиімдірек (90%>85% және 60%>55%). Бірақ екеуін бір жалпы кестеге қосқанда B жақсы болып көрінеді (80%>62,7%) — бұл Симпсон парадоксы!',
        iris: 'Iris (150 гүл, 3 түр) — біздің эксперименттің ашық эталон дерегі. Үш лақтыру нүктесі қосылғанда кластердің шекарасы қалай бұзылатынын 3D-де бірден көресіз.'
      };

      const MYTH_CARDS_BY_LANG = {
        kk: [
          { myth: 'МИФ #1: «Қазіргі ЖИ математиканы қатесіз санайды»',
            truth: 'ШЫНДЫҚ: 457/462 (98,9%) дұрыс, бірақ 7 жүргізудің 4-еуінде қате шықты — тіпті 9 908%-ға дейін, әрі ЖИ оларға «Жоғары» сенімді болған!' },
          { myth: 'МИФ #2: «Студенттер ЖИ жауабын өздері тексере алады»',
            truth: 'ШЫНДЫҚ: Сауалнамада (n = {n}) {b1p} «қайта есептеп тексеремін» деген, бірақ практикалық V3 тапсырмасында (r = 1,3 мүмкін емес) тек {v3p} ({v3k}/{v3n}) дұрыс жауап берді!' },
          { myth: 'МИФ #3: «p < 0,05 шықса — нәтиже толық дәлелденді»',
            truth: 'ШЫНДЫҚ: p-мән іріктеме көлеміне (n) қатты тәуелді. Дұрыс ғылыми қорытынды үшін міндетті түрде эффект өлшемі (g/d/V) + 95% СА қажет!' }
        ],
        ru: [
          { myth: 'МИФ #1: «Современный ИИ считает математику без ошибок»',
            truth: 'ФАКТ: 457/462 (98,9%) верно, но в 4 из 7 прогонов были ошибки — до 9 908%, причём ИИ указывал «Высокую» уверенность!' },
          { myth: 'МИФ #2: «Студенты сами проверят ответ ИИ»',
            truth: 'ФАКТ: В опросе (n = {n}) {b1p} заявили «перепроверяю пересчётом», но в практическом задании V3 (r = 1,3 невозможен) верно ответили только {v3p} ({v3k}/{v3n})!' },
          { myth: 'МИФ #3: «Если p < 0,05, результат полностью доказан»',
            truth: 'ФАКТ: p-значение сильно зависит от объёма выборки (n). Для научного вывода обязательны размер эффекта (g/d/V) и 95% ДИ!' }
        ]
      };
      const mythCards = () => (MYTH_CARDS_BY_LANG[state.lang === 'ru' ? 'ru' : 'kk']).map(m => ({ myth: m.myth, truth: fill(m.truth) }));

      const TEAM_MEMBERS = [
        {
          name: 'Кенған Мирас', role: 'Жоба басшысы', sec: 'Кіріспе · 3.4 · 3.5 · Қорытынды',
          desc: 'Жобаны үйлестірді, {n} студентке Google Forms сауалнамасын жүргізіп талдады (α = {alpha}), «ЖӨТТ» 4 қадамды алгоритмі мен осы 3D зертхана платформасын құрастырды.'
        },
        {
          name: 'Айтқамат Жасұлан', role: 'Теория & Тазалау', sec: '1.1 · 2.2 бөлімшелері',
          desc: 'Эмпирикалық зерттеу шкалалары мен p-мән/эффект теориясын жүйеледі, деректер паспортын жасап, T8 (−999) және T9 (лақтыру) ақауларын тазалау ережесін құрды.'
        },
        {
          name: 'Алқуатова Күмісай', role: 'Деректер & Жинау', sec: '2.1 бөлімшесі',
          desc: 'Дерек жинау әдістерін салыстырып, экспериментке Iris (150) және Wine (178) жиындарын таңдады, барлық 20 тапсырманың (T1–T12, S1–S8) кестесін жасады.'
        },
        {
          name: 'Джайлыбай Іңкәр', role: 'Әдебиет & M1 талдауы', sec: '1.2 · 3.1 бөлімшелері',
          desc: '15 дереккөзді (11 шетелдік, 4 отандық) талдап 0 студенттік алгоритм барын дәлелдеді, негізгі M1 жүргізуінің 66/66 нәтижесін (макс. δ=0,466%) өңдеді.'
        },
        {
          name: 'Ким Наталия', role: 'Эталон & Соқыр қайталау', sec: '2.3 · 3.2 · 3.3 бөлімшелері',
          desc: '3 эталон жолын (10⁻¹⁴ дәлдік) тексерді, L1 vs L2 қате ұстау модельдеуін (L2 = 100%) және 3 модельдегі 462 жауаптың соқыр қайталауын талдады.'
        }
      ];

      // ================================================================
      // 2. APPLICATION STATE
      // ================================================================
      const state = {
        activeMod: 1,
        lang: 'kk',
        obsMode: 'towers',
        lightMode: false,
        autoRotate: true,
        showPins: true,
        modelFilter: 'all',
        maxRunVisible: 7,
        selectedAnomalyIdx: 0,
        labExp: 't8',
        labDirty: false,
        lastHash: 'e3b0c44298fc1c14... (L2 есебін басыңыз)',
        csvColumns: {},
        quizAnswers: {},
        chartsReady: { l1l2: false }
      };

      // ================================================================
      // 3. TOAST & SHA-256 CRYPTO ENGINE
      // ================================================================
      let toastTimer = null;
      function showToast(msg) {
        const box = document.getElementById('toast');
        document.getElementById('toast-msg').textContent = msg;
        box.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => box.classList.remove('show'), 2600);
      }

      async function computeSHA256(str) {
        try {
          if (window.crypto && window.crypto.subtle) {
            const buf = new TextEncoder().encode(str);
            const hashBuf = await window.crypto.subtle.digest('SHA-256', buf);
            return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
          }
        } catch (e) {}
        // Deterministic fallback hex digest if SubtleCrypto unavailable in insecure context
        let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
        for (let i = 0; i < str.length; i++) {
          const ch = str.charCodeAt(i);
          h1 = Math.imul(h1 ^ ch, 2654435761);
          h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        return (Math.abs(h1).toString(16).padStart(8, '0') + Math.abs(h2).toString(16).padStart(8, '0')).repeat(4).slice(0, 64);
      }

      // ================================================================
      // 4. PHOTOREALISTIC THREE.JS PBR ENGINE + 3D PROJECTED PINS
      // ================================================================
      let renderer, scene, camera, raycaster, mouse;
      let isWebGL = false;
      let obsGroup, conveyorSubGroup, towersSubGroup, labGroup, dustPoints, gridHelper;
      let obsNodes = [];
      let towerNodes = [];
      let towerStacks = []; // { mesh, model, runIdx, isAnomaly, anomIdx, beamLine }
      let labObjects = {};
      let targetSpherical = { theta: 0.58, phi: 1.02, radius: 13.2 };
      let currentSpherical = { theta: 0.58, phi: 1.02, radius: 13.2 };
      let targetLookAt = new THREE.Vector3(0, 0, 0);
      let currentLookAt = new THREE.Vector3(0, 0, 0);
      let isDragging = false;
      let prevMouse = { x: 0, y: 0 };
      let animFrameId = null;

      function createGlowTexture(innerHex, midHex) {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
        g.addColorStop(0, innerHex);
        g.addColorStop(0.35, midHex);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
      }

      function seededRand(seed) {
        const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
        return x - Math.floor(x);
      }

      function init3D() {
        const container = document.getElementById('viewport-3d');
        const canvas = document.getElementById('three-canvas');
        if (typeof THREE === 'undefined') {
          draw2DFallback(canvas, container);
          return;
        }
        try {
          renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.setSize(container.clientWidth, container.clientHeight, false);
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.04;
          isWebGL = true;
        } catch (e) {
          draw2DFallback(canvas, container);
          return;
        }

        scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x070C18, 0.024);

        camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 120);
        raycaster = new THREE.Raycaster();
        mouse = new THREE.Vector2(-99, -99);

        // 3-Point Studio Physical Lighting
        const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.9);
        scene.add(hemi);
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
        keyLight.position.set(10, 14, 12);
        scene.add(keyLight);
        const rimTeal = new THREE.PointLight(0x2dd4bf, 1.6, 30);
        rimTeal.position.set(-9, 5, -7);
        scene.add(rimTeal);
        const rimCoral = new THREE.PointLight(0xf87171, 1.2, 26);
        rimCoral.position.set(9, -4, 6);
        scene.add(rimCoral);

        // Subtle Architectural Grid Floor
        gridHelper = new THREE.GridHelper(26, 26, 0x334155, 0x1e293b);
        gridHelper.position.y = -4.6;
        gridHelper.material.opacity = 0.35;
        gridHelper.material.transparent = true;
        scene.add(gridHelper);

        // Volumetric Ambient Dust Particles (550 stars/particles)
        const dustGeo = new THREE.BufferGeometry();
        const dustPos = new Float32Array(550 * 3);
        for (let i = 0; i < 550; i++) {
          dustPos[i * 3] = (seededRand(i + 10) - 0.5) * 32;
          dustPos[i * 3 + 1] = (seededRand(i + 700) - 0.5) * 20;
          dustPos[i * 3 + 2] = (seededRand(i + 1400) - 0.5) * 32;
        }
        dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
        const dustMat = new THREE.PointsMaterial({
          color: 0x94a3b8, size: 0.06, transparent: true, opacity: 0.45
        });
        dustPoints = new THREE.Points(dustGeo, dustMat);
        scene.add(dustPoints);

        obsGroup = new THREE.Group();
        labGroup = new THREE.Group();
        scene.add(obsGroup);
        scene.add(labGroup);
        labGroup.visible = false;

        buildObservatoryScene();
        buildLabScene();
        build3DPins();
        bind3DEvents(canvas, container);
        startLoop();
      }

      function draw2DFallback(canvas, container) {
        document.getElementById('hud-badge').textContent = '2D Интерактив · 462 нүкте';
        const ctx = canvas.getContext('2d');
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        const cx = canvas.width / 2, cy = canvas.height / 2;
        for (let i = 0; i < 457; i++) {
          const a = (i / 457) * Math.PI * 2 * 7;
          const r = 45 + (i % 3) * 48 + Math.sin(i) * 14;
          ctx.fillStyle = 'rgba(45,212,191,0.75)';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.65, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ANOMALIES.forEach((an, idx) => {
          const a = idx * 1.25;
          ctx.fillStyle = '#F87171';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 115, cy + Math.sin(a) * 70, 7, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      function buildObservatoryScene() {
        conveyorSubGroup = new THREE.Group();
        towersSubGroup = new THREE.Group();
        obsGroup.add(conveyorSubGroup);
        obsGroup.add(towersSubGroup);
        conveyorSubGroup.visible = state.obsMode === 'conveyor';
        towersSubGroup.visible = state.obsMode === 'towers';

        const redGlow = createGlowTexture('rgba(248,113,113,1)', 'rgba(220,38,38,0.34)');
        const tealGlow = createGlowTexture('rgba(45,212,191,0.92)', 'rgba(45,212,191,0.22)');

        // 1) Industrial Laboratory Base Chassis (no outer-space void!)
        const chassisMat = new THREE.MeshPhysicalMaterial({
          color: 0x111a2e, metalness: 0.55, roughness: 0.32, clearcoat: 0.4
        });
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.38, 8.4), chassisMat);
        chassis.position.set(0, -1.72, 0);
        conveyorSubGroup.add(chassis);

        // Glowing subtle rim frame around base
        const rimFrame = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(14.84, 0.40, 8.44)),
          new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.45 })
        );
        rimFrame.position.copy(chassis.position);
        conveyorSubGroup.add(rimFrame);

        // 2) Three Parallel Conveyor Lanes (Sonnet, Opus, Haiku)
        const laneCfg = [
          { model: 'Sonnet', z: -2.25, accent: 0x60a5fa },
          { model: 'Opus',   z:  0.00, accent: 0x2dd4bf },
          { model: 'Haiku',  z:  2.25, accent: 0xa78bfa }
        ];
        const beltSurfaceMat = new THREE.MeshPhysicalMaterial({
          color: 0x0b1222, metalness: 0.35, roughness: 0.42
        });
        const railMat = new THREE.MeshPhysicalMaterial({
          color: 0x334155, metalness: 0.78, roughness: 0.25
        });
        const beltStripes = [];

        laneCfg.forEach(lane => {
          // Belt bed
          const bed = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.16, 1.48), beltSurfaceMat);
          bed.position.set(0, -1.42, lane.z);
          conveyorSubGroup.add(bed);

          // Metallic side rails
          [-0.78, 0.78].forEach(dz => {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(12.7, 0.24, 0.08), railMat);
            rail.position.set(0, -1.36, lane.z + dz);
            conveyorSubGroup.add(rail);
          });

          // Colored accent strip along each lane
          const strip = new THREE.Mesh(
            new THREE.BoxGeometry(12.5, 0.03, 0.07),
            new THREE.MeshBasicMaterial({ color: lane.accent, transparent: true, opacity: 0.85 })
          );
          strip.position.set(0, -1.33, lane.z);
          conveyorSubGroup.add(strip);

          // Animated moving belt slats
          for (let k = 0; k < 14; k++) {
            const slat = new THREE.Mesh(
              new THREE.BoxGeometry(0.06, 0.02, 1.32),
              new THREE.MeshBasicMaterial({ color: lane.accent, transparent: true, opacity: 0.22 })
            );
            const sx = -6.0 + k * (12.0 / 14);
            slat.position.set(sx, -1.32, lane.z);
            slat.userData = { baseX: sx, laneZ: lane.z };
            conveyorSubGroup.add(slat);
            beltStripes.push(slat);
          }

          // Input & Verified Output Arch Markers
          const outPad = new THREE.Mesh(
            new THREE.BoxGeometry(1.15, 0.05, 1.38),
            new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.22 })
          );
          outPad.position.set(5.65, -1.31, lane.z);
          conveyorSubGroup.add(outPad);
        });
        obsGroup.userData.beltStripes = beltStripes;

        // 3) Central «ЖӨТТ L1/L2» Laser Scanner Gate (at x = 0)
        const gateGroup = new THREE.Group();
        const pillarMat = new THREE.MeshPhysicalMaterial({
          color: 0x1e293b, metalness: 0.82, roughness: 0.22, clearcoat: 0.8
        });
        [-3.65, 3.65].forEach(pz => {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 3.9, 0.56), pillarMat);
          pillar.position.set(0, 0.42, pz);
          gateGroup.add(pillar);

          const pillarLight = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 3.3, 0.12),
            new THREE.MeshBasicMaterial({ color: 0x2dd4bf })
          );
          pillarLight.position.set(0.28, 0.42, pz);
          gateGroup.add(pillarLight);
        });

        // Top bridge beam
        const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 7.9), pillarMat);
        topBeam.position.set(0, 2.38, 0);
        gateGroup.add(topBeam);

        const topGlowBar = new THREE.Mesh(
          new THREE.BoxGeometry(0.82, 0.10, 7.2),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        topGlowBar.position.set(0, 2.12, 0);
        gateGroup.add(topGlowBar);

        // Translucent vertical laser curtain
        const laserCurtain = new THREE.Mesh(
          new THREE.PlaneGeometry(7.0, 3.35),
          new THREE.MeshBasicMaterial({
            color: 0x2dd4bf, transparent: true, opacity: 0.16,
            side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
          })
        );
        laserCurtain.rotation.y = Math.PI / 2;
        laserCurtain.position.set(0, 0.35, 0);
        gateGroup.add(laserCurtain);

        // Animated sweeping horizontal laser line inside the gate
        const scanBeam = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.08, 7.05),
          new THREE.MeshBasicMaterial({ color: 0x5eead4 })
        );
        scanBeam.position.set(0, 0.2, 0);
        gateGroup.add(scanBeam);

        const gateSprite = new THREE.Sprite(new THREE.SpriteMaterial({
          map: tealGlow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55
        }));
        gateSprite.scale.set(3.2, 3.2, 1);
        gateSprite.position.set(0, 2.4, 0);
        gateGroup.add(gateSprite);

        conveyorSubGroup.add(gateGroup);
        obsGroup.userData.laserCurtain = laserCurtain;
        obsGroup.userData.scanBeam = scanBeam;

        // 4) 457 Flowing Data Cubes across 7 Runs (move continuously through the Laser Scanner)
        const runs = [
          { model: 'Haiku',  runIdx: 1, n: 65, zBase:  2.25, zOff: -0.34 },
          { model: 'Haiku',  runIdx: 2, n: 65, zBase:  2.25, zOff:  0.00 },
          { model: 'Haiku',  runIdx: 3, n: 65, zBase:  2.25, zOff:  0.34 },
          { model: 'Sonnet', runIdx: 4, n: 66, zBase: -2.25, zOff:  0.00 },
          { model: 'Opus',   runIdx: 5, n: 64, zBase:  0.00, zOff: -0.34 },
          { model: 'Opus',   runIdx: 6, n: 66, zBase:  0.00, zOff:  0.00 },
          { model: 'Opus',   runIdx: 7, n: 66, zBase:  0.00, zOff:  0.34 }
        ];

        const cubeGeo = new THREE.BoxGeometry(0.22, 0.18, 0.22);
        const uncheckedMat = new THREE.MeshPhysicalMaterial({
          color: 0x94a3b8, emissive: 0x334155, emissiveIntensity: 0.35,
          metalness: 0.4, roughness: 0.28, clearcoat: 0.6
        });
        const verifiedMat = new THREE.MeshPhysicalMaterial({
          color: 0x2dd4bf, emissive: 0x0f766e, emissiveIntensity: 0.45,
          metalness: 0.25, roughness: 0.18, clearcoat: 0.9
        });

        let seed = 1;
        runs.forEach(run => {
          for (let i = 0; i < run.n; i++) {
            seed++;
            const phase = (i / run.n) + seededRand(seed) * 0.014;
            const zJitter = (seededRand(seed + 100) - 0.5) * 0.18;
            const stackLayer = i % 3;
            const mesh = new THREE.Mesh(cubeGeo, verifiedMat);
            const x0 = -5.9 + ((phase % 1) * 11.8);
            const y0 = -1.21 + stackLayer * 0.20;
            const z0 = run.zBase + run.zOff + zJitter;
            mesh.position.set(x0, y0, z0);
            mesh.material = x0 < 0 ? uncheckedMat : verifiedMat;
            conveyorSubGroup.add(mesh);
            obsNodes.push({
              mesh, model: run.model, runIdx: run.runIdx,
              isAnomaly: false, anomIdx: -1,
              phase, baseY: y0, baseZ: z0, speed: 0.042 + (run.runIdx % 3) * 0.006,
              uncheckedMat, verifiedMat
            });
          }
        });

        // 5) 5 Quarantined Crimson Anomaly Pods (Ejected off the Scanner into Containment)
        const podPositions = [
          [ 2.1,  1.05,  2.85], // Anom 0 (Haiku)
          [ 3.6,  1.25,  2.35], // Anom 1 (Haiku)
          [ 5.1,  1.05,  2.85], // Anom 2 (Haiku)
          [ 2.6,  1.35, -0.55], // Anom 3 (Opus)
          [ 4.4,  1.35,  0.55]  // Anom 4 (Opus)
        ];
        const crystalGeo = new THREE.OctahedronGeometry(0.42, 0);
        const ringGeo = new THREE.TorusGeometry(0.62, 0.032, 12, 36);

        ANOMALIES.forEach((an, idx) => {
          const p = podPositions[idx] || an.pos;
          an.pos = [p[0], p[1], p[2]];

          const mat = new THREE.MeshPhysicalMaterial({
            color: 0xf87171, emissive: 0xdc2626, emissiveIntensity: 0.72,
            metalness: 0.35, roughness: 0.12, clearcoat: 1.0
          });
          const mesh = new THREE.Mesh(crystalGeo, mat);
          mesh.position.set(p[0], p[1], p[2]);
          mesh.userData = { isAnomaly: true, anomIdx: idx };

          // Containment Ring around each ejected anomaly
          const ring = new THREE.Mesh(
            ringGeo,
            new THREE.MeshBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.7 })
          );
          ring.rotation.x = Math.PI / 2;
          mesh.add(ring);

          const haloSprite = new THREE.Sprite(new THREE.SpriteMaterial({
            map: redGlow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
          }));
          haloSprite.scale.set(2.2, 2.2, 1);
          mesh.add(haloSprite);

          // Vertical containment beam from belt up to quarantined crystal + rejection arc from Laser Gate
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(0, 0.4, p[2] * 0.7),
            new THREE.Vector3(p[0] * 0.5, p[1] + 0.95, p[2]),
            new THREE.Vector3(p[0], p[1], p[2])
          );
          const arcGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(24));
          const beamLine = new THREE.Line(
            arcGeo,
            new THREE.LineBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.62 })
          );
          conveyorSubGroup.add(beamLine);
          conveyorSubGroup.add(mesh);

          obsNodes.push({
            mesh, model: an.model, runIdx: an.runIdx,
            isAnomaly: true, anomIdx: idx, beamLine, baseY: p[1], ring
          });
        });
        // ============================================================
        // MODE 2: 3D ARCHITECTURAL GLASS TOWERS (Exploded View)
        // ============================================================
        const podiumMat = new THREE.MeshPhysicalMaterial({
          color: 0x0f172a, metalness: 0.62, roughness: 0.28, clearcoat: 0.5
        });
        const podium = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.42, 7.6), podiumMat);
        podium.position.set(0, -2.35, 0);
        towersSubGroup.add(podium);

        const podiumRim = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(14.84, 0.44, 7.64)),
          new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.42 })
        );
        podiumRim.position.copy(podium.position);
        towersSubGroup.add(podiumRim);

        // 7 Blind Run Architectural Glass Towers (Run 1-3 Haiku, Run 4 Sonnet, Run 5-7 Opus)
        const towerMeta = [
          { runIdx: 1, model: 'Haiku',  x: -5.4, z:  0.4, accent: 0xa78bfa, anomSlots: [{ idx: 0, floor: 5 }] },
          { runIdx: 2, model: 'Haiku',  x: -3.6, z: -0.3, accent: 0xa78bfa, anomSlots: [{ idx: 1, floor: 6 }] },
          { runIdx: 3, model: 'Haiku',  x: -1.8, z:  0.4, accent: 0xa78bfa, anomSlots: [{ idx: 2, floor: 4 }] },
          { runIdx: 4, model: 'Sonnet', x:  0.0, z: -0.5, accent: 0x60a5fa, anomSlots: [] },
          { runIdx: 5, model: 'Opus',   x:  1.8, z:  0.4, accent: 0x2dd4bf, anomSlots: [{ idx: 3, floor: 3 }, { idx: 4, floor: 7 }] },
          { runIdx: 6, model: 'Opus',   x:  3.6, z: -0.3, accent: 0x2dd4bf, anomSlots: [] },
          { runIdx: 7, model: 'Opus',   x:  5.4, z:  0.4, accent: 0x2dd4bf, anomSlots: [] }
        ];

        const floorGeo = new THREE.BoxGeometry(1.18, 0.34, 1.18);
        const floorEdgeGeo = new THREE.EdgesGeometry(floorGeo);
        const anomFloorGeo = new THREE.BoxGeometry(1.26, 0.40, 1.26);

        towerMeta.forEach((tm, tIdx) => {
          const stackGroup = new THREE.Group();
          stackGroup.position.set(tm.x, -2.1, tm.z);
          towersSubGroup.add(stackGroup);

          // Glowing pedestal plate under each tower
          const pad = new THREE.Mesh(
            new THREE.BoxGeometry(1.42, 0.08, 1.42),
            new THREE.MeshBasicMaterial({ color: tm.accent, transparent: true, opacity: 0.28 })
          );
          pad.position.set(0, 0.04, 0);
          stackGroup.add(pad);

          const floors = [];
          const totalFloors = 10;
          for (let f = 0; f < totalFloors; f++) {
            const slot = tm.anomSlots.find(s => s.floor === f);
            const baseY = 0.28 + f * 0.44;
            if (slot) {
              // Glowing Crimson Error Floor (slides out in Exploded View!)
              const errMat = new THREE.MeshPhysicalMaterial({
                color: 0xf87171, emissive: 0xdc2626, emissiveIntensity: 0.78,
                metalness: 0.3, roughness: 0.14, clearcoat: 1.0
              });
              const mesh = new THREE.Mesh(anomFloorGeo, errMat);
              mesh.position.set(tm.x, -2.1 + baseY, tm.z);
              mesh.userData = { isAnomaly: true, anomIdx: slot.idx };

              const errWire = new THREE.LineSegments(
                new THREE.EdgesGeometry(anomFloorGeo),
                new THREE.LineBasicMaterial({ color: 0xfecaca, transparent: true, opacity: 0.9 })
              );
              mesh.add(errWire);

              const halo = new THREE.Sprite(new THREE.SpriteMaterial({
                map: redGlow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
              }));
              halo.scale.set(2.3, 2.3, 1);
              mesh.add(halo);

              towersSubGroup.add(mesh);
              towerNodes.push({
                mesh, model: tm.model, runIdx: tm.runIdx,
                isAnomaly: true, anomIdx: slot.idx,
                towerIdx: tIdx, floorIdx: f,
                homeX: tm.x, homeY: -2.1 + baseY, homeZ: tm.z
              });
              floors.push({ mesh, isAnomaly: true, anomIdx: slot.idx, floorIdx: f, homeY: -2.1 + baseY, homeZ: tm.z, worldCoords: true });
            } else {
              // Translucent Architectural Glass Floor
              const glassMat = new THREE.MeshPhysicalMaterial({
                color: tm.model === 'Sonnet' ? 0x38bdf8 : 0x2dd4bf,
                emissive: tm.model === 'Sonnet' ? 0x1d4ed8 : 0x0f766e,
                emissiveIntensity: 0.26,
                transparent: true, opacity: 0.72,
                metalness: 0.18, roughness: 0.12, clearcoat: 1.0
              });
              const mesh = new THREE.Mesh(floorGeo, glassMat);
              mesh.position.set(0, baseY, 0);
              const wire = new THREE.LineSegments(
                floorEdgeGeo,
                new THREE.LineBasicMaterial({ color: tm.accent, transparent: true, opacity: 0.42 })
              );
              mesh.add(wire);
              stackGroup.add(mesh);
              floors.push({ mesh, isAnomaly: false, anomIdx: -1, floorIdx: f, homeY: baseY, homeZ: 0, worldCoords: false });
            }
          }

          // Top crown beacon on each tower
          const crown = new THREE.Mesh(
            new THREE.BoxGeometry(0.92, 0.08, 0.92),
            new THREE.MeshBasicMaterial({ color: tm.anomSlots.length ? 0xf87171 : 0x2dd4bf, transparent: true, opacity: 0.85 })
          );
          crown.position.set(0, 0.28 + totalFloors * 0.44, 0);
          stackGroup.add(crown);

          towerStacks.push({ group: stackGroup, model: tm.model, runIdx: tm.runIdx, floors, crown, crownHomeY: crown.position.y, anomSlots: tm.anomSlots });
        });
      }

      function buildLabScene() {
        const ptGeo = new THREE.SphereGeometry(0.22, 18, 18);
        const cleanMat = new THREE.MeshPhysicalMaterial({
          color: 0x2dd4bf, emissive: 0x0f766e, emissiveIntensity: 0.3,
          metalness: 0.2, roughness: 0.18, clearcoat: 0.9
        });
        const faultMat = new THREE.MeshPhysicalMaterial({
          color: 0xf87171, emissive: 0xdc2626, emissiveIntensity: 0.65,
          metalness: 0.3, roughness: 0.12, clearcoat: 1.0
        });

        // --- T8: 17 Clean Points + 3 (-999) Faults + Glass Mean Plane + Residual Lines ---
        const t8Group = new THREE.Group();
        const t8CleanPts = [];
        for (let i = 0; i < 17; i++) {
          const m = new THREE.Mesh(ptGeo, cleanMat);
          const a = (i / 17) * Math.PI * 2;
          const r = 1.6 + (i % 3) * 0.85;
          const y = 1.45 + ((i % 4) - 1.5) * 0.22;
          m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
          t8Group.add(m);
          t8CleanPts.push(m);
        }
        const t8Faults = [];
        for (let j = 0; j < 3; j++) {
          const fm = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), faultMat);
          fm.position.set((j - 1) * 2.1, 1.4, j % 2 === 0 ? 1.4 : -1.4);
          fm.visible = false;
          t8Group.add(fm);
          t8Faults.push(fm);
        }
        const meanPlane = new THREE.Mesh(
          new THREE.BoxGeometry(7.8, 0.08, 7.8),
          new THREE.MeshPhysicalMaterial({
            color: 0x2dd4bf, emissive: 0x0f766e, emissiveIntensity: 0.25,
            transparent: true, opacity: 0.32, roughness: 0.1, metalness: 0.2
          })
        );
        meanPlane.position.y = 1.45;
        t8Group.add(meanPlane);
        labGroup.add(t8Group);

        // --- T9: Clean Cluster + 2 Outliers + Geodesic SD Glass Sphere ---
        const t9Group = new THREE.Group();
        t9Group.visible = false;
        for (let i = 0; i < 15; i++) {
          const m = new THREE.Mesh(ptGeo, cleanMat);
          const phi = Math.acos(1 - 2 * (i + 0.5) / 15);
          const th = Math.PI * (1 + Math.sqrt(5)) * i;
          m.position.set(Math.sin(phi) * Math.cos(th) * 1.1, Math.cos(phi) * 1.1, Math.sin(phi) * Math.sin(th) * 1.1);
          t9Group.add(m);
        }
        const t9Outliers = [
          new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), faultMat),
          new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), faultMat)
        ];
        t9Outliers[0].position.set(4.8, 2.3, 1.6);
        t9Outliers[1].position.set(-4.6, -2.0, -1.9);
        const t9Vectors = t9Outliers.map(o => {
          o.visible = false;
          t9Group.add(o);
          const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), o.position.clone()]);
          const ln = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.7 }));
          ln.visible = false;
          t9Group.add(ln);
          return ln;
        });

        const sdSphere = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.4, 2),
          new THREE.MeshPhysicalMaterial({
            color: 0x2dd4bf, wireframe: true, transparent: true, opacity: 0.55
          })
        );
        t9Group.add(sdSphere);
        labGroup.add(t9Group);

        // --- T10: Simpson's Paradox Glowing 3D Glass Bars ---
        const t10Group = new THREE.Group();
        t10Group.visible = false;
        const matA = new THREE.MeshPhysicalMaterial({ color: 0x2dd4bf, emissive: 0x0f766e, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.2, clearcoat: 1.0 });
        const matB = new THREE.MeshPhysicalMaterial({ color: 0xf87171, emissive: 0x991b1b, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.2, clearcoat: 1.0 });

        function makeBar(mat, x, z, h) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1, 1.35), mat);
          m.scale.y = h;
          m.position.set(x, -2.6 + h / 2, z);
          return m;
        }
        const aggA = makeBar(matA, -1.45, 0, 3.13);
        const aggB = makeBar(matB, 1.45, 0, 4.0);
        const sub1A = makeBar(matA, -1.45, 0, 4.5);
        const sub1B = makeBar(matB, 1.45, 0, 4.25);
        const sub2A = makeBar(matA, -1.45, 0, 3.0);
        const sub2B = makeBar(matB, 1.45, 0, 2.75);
        [sub1A, sub1B, sub2A, sub2B].forEach(b => { b.visible = false; t10Group.add(b); });
        t10Group.add(aggA, aggB);
        labGroup.add(t10Group);

        // --- IRIS (150) 3D 3-Species Scatter Cluster ---
        const irisGroup = new THREE.Group();
        irisGroup.visible = false;
        const speciesCfg = [
          { color: 0x2dd4bf, cx: -2.8, cy: 1.2, cz: -1.4 }, // Setosa
          { color: 0x60a5fa, cx: 0.4,  cy: -0.3, cz: 0.8 }, // Versicolor
          { color: 0xfbbf24, cx: 3.1,  cy: 0.9, cz: 2.1 }   // Virginica
        ];
        const irisPtGeo = new THREE.SphereGeometry(0.12, 12, 12);
        let s = 500;
        speciesCfg.forEach(sp => {
          const smat = new THREE.MeshPhysicalMaterial({ color: sp.color, emissive: sp.color, emissiveIntensity: 0.25, roughness: 0.2 });
          for (let i = 0; i < 50; i++) {
            s++;
            const m = new THREE.Mesh(irisPtGeo, smat);
            m.position.set(
              sp.cx + (seededRand(s) - 0.5) * 2.0,
              sp.cy + (seededRand(s + 100) - 0.5) * 1.7,
              sp.cz + (seededRand(s + 200) - 0.5) * 2.0
            );
            irisGroup.add(m);
          }
        });
        const irisOutliers = [
          new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), faultMat),
          new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), faultMat),
          new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), faultMat)
        ];
        irisOutliers[0].position.set(-5.2, -3.2, 3.8);
        irisOutliers[1].position.set(5.4, 3.5, -3.4);
        irisOutliers[2].position.set(0.0, -3.8, -4.5);
        irisOutliers.forEach(o => { o.visible = false; irisGroup.add(o); });
        labGroup.add(irisGroup);

        labObjects = {
          t8Group, t8Faults, meanPlane,
          t9Group, t9Outliers, t9Vectors, sdSphere,
          t10Group, aggA, aggB, sub1A, sub1B, sub2A, sub2B,
          irisGroup, irisOutliers
        };
      }

      // Build 3D Projected HTML Callout Pins for the 5 Anomalies
      const pinEls = [];
      function build3DPins() {
        const layer = document.getElementById('pins-layer');
        layer.innerHTML = '';
        ANOMALIES.forEach((an, idx) => {
          const el = document.createElement('button');
          el.className = 'pin-3d glass-panel px-2.5 py-1 rounded-lg text-[10px] font-bold mono-num flex items-center gap-1.5 border';
          el.style.borderColor = 'rgba(248,113,113,0.55)';
          el.innerHTML = `<span class="w-1.5 h-1.5 rounded-full" style="background:#F87171"></span>
                          <span class="font-sans">${an.pinLabel}</span>
                          <span style="color:#F87171">${an.delta}</span>`;
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            selectAnomaly(idx, true);
          });
          layer.appendChild(el);
          pinEls.push(el);
        });
      }

      function update3DPins() {
        const container = document.getElementById('viewport-3d');
        const w = container.clientWidth, h = container.clientHeight;
        const showMod1Pins = isWebGL && state.activeMod === 1 && state.showPins;

        ANOMALIES.forEach((an, idx) => {
          const el = pinEls[idx];
          if (!el) return;
          const pool = state.obsMode === 'towers' ? towerNodes : obsNodes;
          const node = pool.find(n => n.isAnomaly && n.anomIdx === idx);
          if (!showMod1Pins || !node || !node.mesh.visible) {
            el.style.display = 'none';
            return;
          }
          const v = node.mesh.position.clone().project(camera);
          if (v.z > 1) {
            el.style.display = 'none';
            return;
          }
          const x = (v.x * 0.5 + 0.5) * w;
          const y = (-v.y * 0.5 + 0.5) * h;
          el.style.display = 'flex';
          el.style.left = x + 'px';
          el.style.top = y + 'px';
          el.style.opacity = idx === state.selectedAnomalyIdx ? '1' : '0.82';
        });
      }

      function bind3DEvents(canvas, container) {
        canvas.addEventListener('pointerdown', (e) => {
          isDragging = true;
          prevMouse = { x: e.clientX, y: e.clientY };
        });
        window.addEventListener('pointerup', () => { isDragging = false; });
        window.addEventListener('pointermove', (e) => {
          const rect = canvas.getBoundingClientRect();
          mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

          if (isDragging) {
            const dx = e.clientX - prevMouse.x;
            const dy = e.clientY - prevMouse.y;
            targetSpherical.theta -= dx * 0.008;
            targetSpherical.phi = Math.max(0.24, Math.min(Math.PI - 0.24, targetSpherical.phi - dy * 0.008));
            prevMouse = { x: e.clientX, y: e.clientY };
          } else if (state.activeMod === 1 && isWebGL) {
            handleHoverTooltip(e.clientX - rect.left, e.clientY - rect.top);
          }
        });

        canvas.addEventListener('wheel', (e) => {
          e.preventDefault();
          targetSpherical.radius = Math.max(5.2, Math.min(22, targetSpherical.radius + e.deltaY * 0.01));
        }, { passive: false });

        canvas.addEventListener('click', () => {
          if (state.activeMod !== 1 || !isWebGL) return;
          raycaster.setFromCamera(mouse, camera);
          const anomMeshes = (state.obsMode === 'towers' ? towerNodes : obsNodes).filter(n => n.isAnomaly && n.mesh.visible).map(n => n.mesh);
          const hits = raycaster.intersectObjects(anomMeshes, false);
          if (hits.length > 0) selectAnomaly(hits[0].object.userData.anomIdx, true);
        });

        window.addEventListener('resize', () => {
          if (!isWebGL || !container.clientWidth) return;
          camera.aspect = container.clientWidth / container.clientHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(container.clientWidth, container.clientHeight, false);
        });
      }

      function handleHoverTooltip(px, py) {
        const tip = document.getElementById('canvas-tooltip');
        raycaster.setFromCamera(mouse, camera);
        const anomMeshes = (state.obsMode === 'towers' ? towerNodes : obsNodes).filter(n => n.isAnomaly && n.mesh.visible).map(n => n.mesh);
        const hits = raycaster.intersectObjects(anomMeshes, false);
        if (hits.length > 0) {
          const an = ANOMALIES[hits[0].object.userData.anomIdx];
          tip.innerHTML = `<div class="font-bold" style="color:var(--accent-err)">${an.run} · ${an.item}</div>
                           <div class="mono-num mt-0.5">δ = ${an.delta} (Сенімділік: ${an.conf})</div>
                           <div class="text-[10px] mt-0.5" style="color:var(--ink-muted)">Шертіңіз — 3D жақындату</div>`;
          tip.style.left = Math.min(px + 14, 440) + 'px';
          tip.style.top = Math.max(py - 10, 12) + 'px';
          tip.classList.remove('hidden');
        } else {
          tip.classList.add('hidden');
        }
      }

      function startLoop() {
        if (animFrameId) cancelAnimationFrame(animFrameId);
        const clock = new THREE.Clock();
        function animate() {
          animFrameId = requestAnimationFrame(animate);
          const t = clock.getElapsedTime();

          if (state.autoRotate && !isDragging) targetSpherical.theta += 0.0022;

          currentSpherical.theta += (targetSpherical.theta - currentSpherical.theta) * 0.08;
          currentSpherical.phi += (targetSpherical.phi - currentSpherical.phi) * 0.08;
          currentSpherical.radius += (targetSpherical.radius - currentSpherical.radius) * 0.08;
          currentLookAt.lerp(targetLookAt, 0.08);

          camera.position.set(
            currentLookAt.x + currentSpherical.radius * Math.sin(currentSpherical.phi) * Math.sin(currentSpherical.theta),
            currentLookAt.y + currentSpherical.radius * Math.cos(currentSpherical.phi),
            currentLookAt.z + currentSpherical.radius * Math.sin(currentSpherical.phi) * Math.cos(currentSpherical.theta)
          );
          camera.lookAt(currentLookAt);

          if (dustPoints) dustPoints.rotation.y = t * 0.015;

          if (dustPoints) dustPoints.visible = !obsGroup.visible;

          if (obsGroup.visible && towersSubGroup && towersSubGroup.visible) {
            // Exploded View animation for 3D Architectural Glass Towers
            towerStacks.forEach((ts, sIdx) => {
              const hasSelected = ts.anomSlots.some(sl => sl.idx === state.selectedAnomalyIdx);
              const selSlot = ts.anomSlots.find(sl => sl.idx === state.selectedAnomalyIdx);
              ts.floors.forEach(fl => {
                if (fl.isAnomaly) {
                  const isSel = fl.anomIdx === state.selectedAnomalyIdx;
                  const targetZ = isSel ? fl.homeZ + 1.15 : fl.homeZ + Math.sin(t * 2.2 + fl.anomIdx) * 0.14;
                  const targetY = fl.homeY + (isSel ? 0.25 : 0);
                  fl.mesh.position.z += (targetZ - fl.mesh.position.z) * 0.10;
                  fl.mesh.position.y += (targetY - fl.mesh.position.y) * 0.10;
                  const sc = isSel ? 1.12 + Math.sin(t * 4.0) * 0.04 : 1.0 + Math.sin(t * 3.0 + fl.anomIdx) * 0.03;
                  fl.mesh.scale.set(sc, sc, sc);
                } else {
                  const lift = (hasSelected && fl.floorIdx > selSlot.floor) ? 0.72 : 0;
                  const breathe = Math.sin(t * 1.4 + sIdx * 0.6 + fl.floorIdx * 0.18) * 0.015;
                  fl.mesh.position.y += ((fl.homeY + lift + breathe) - fl.mesh.position.y) * 0.09;
                }
              });
              const crownLift = hasSelected ? 0.75 : 0;
              ts.crown.position.y += ((ts.crownHomeY + crownLift) - ts.crown.position.y) * 0.09;
            });
          }

          if (obsGroup.visible && conveyorSubGroup && conveyorSubGroup.visible) {
            // Sweeping L1/L2 Laser Scanner Beam
            if (obsGroup.userData.scanBeam) {
              obsGroup.userData.scanBeam.position.y = 0.25 + Math.sin(t * 2.6) * 1.35;
              obsGroup.userData.laserCurtain.material.opacity = 0.12 + Math.abs(Math.sin(t * 2.6)) * 0.10;
            }
            // Moving conveyor belt slats
            if (obsGroup.userData.beltStripes) {
              obsGroup.userData.beltStripes.forEach(slat => {
                let x = slat.userData.baseX + ((t * 1.15) % 12.0);
                if (x > 6.0) x -= 12.0;
                slat.position.x = x;
              });
            }
            // Flowing 457 data cubes + pulsing 5 quarantined anomalies
            obsNodes.forEach(n => {
              if (!n.mesh.visible) return;
              if (n.isAnomaly) {
                const s = 1 + Math.sin(t * 3.2 + n.anomIdx) * 0.12;
                n.mesh.scale.set(s, s, s);
                n.mesh.rotation.y = t * 1.2;
                n.mesh.position.y = n.baseY + Math.sin(t * 2.2 + n.anomIdx) * 0.11;
                if (n.ring) n.ring.rotation.z = -t * 1.6;
              } else {
                const p = (n.phase + t * n.speed) % 1;
                const x = -5.9 + p * 11.8;
                n.mesh.position.x = x;
                // Crisp verification pop right as the cube crosses the x=0 laser curtain
                const scanPulse = Math.exp(-Math.pow(x * 2.2, 2)) * 0.22;
                n.mesh.position.y = n.baseY + scanPulse;
                n.mesh.material = x < 0 ? n.uncheckedMat : n.verifiedMat;
              }
            });
          }

          if (labGroup.visible) {
            const targetY = state.labDirty ? -2.9 : 1.45;
            labObjects.meanPlane.position.y += (targetY - labObjects.meanPlane.position.y) * 0.09;
            labObjects.meanPlane.material.color.setHex(state.labDirty ? 0xf87171 : 0x2dd4bf);
            labObjects.t8Faults.forEach((fm, idx) => {
              fm.visible = state.labDirty;
              const fy = state.labDirty ? -3.45 - idx * 0.2 : 1.4;
              fm.position.y += (fy - fm.position.y) * 0.1;
              fm.rotation.y = t * 1.4;
            });

            const targetScale = state.labDirty ? 3.05 : 1.0;
            const cs = labObjects.sdSphere.scale.x + (targetScale - labObjects.sdSphere.scale.x) * 0.08;
            labObjects.sdSphere.scale.set(cs, cs, cs);
            labObjects.sdSphere.material.color.setHex(state.labDirty ? 0xf87171 : 0x2dd4bf);
            labObjects.sdSphere.rotation.y = t * 0.35;
            labObjects.t9Outliers.forEach(o => { o.visible = state.labDirty; o.rotation.x = t * 1.2; });
            labObjects.t9Vectors.forEach(v => { v.visible = state.labDirty; });

            const split = state.labDirty;
            labObjects.aggA.visible = !split;
            labObjects.aggB.visible = !split;
            [labObjects.sub1A, labObjects.sub1B].forEach(b => {
              b.visible = split;
              b.position.z += ((split ? 2.15 : 0) - b.position.z) * 0.09;
            });
            [labObjects.sub2A, labObjects.sub2B].forEach(b => {
              b.visible = split;
              b.position.z += ((split ? -2.15 : 0) - b.position.z) * 0.09;
            });

            labObjects.irisOutliers.forEach(o => { o.visible = state.labDirty; o.rotation.y = t * 1.5; });
          }

          renderer.render(scene, camera);
          update3DPins();
        }
        animate();
      }

      // ================================================================
      // 5. MODULE 1 & 2 INTERACTIVITY
      // ================================================================
      function renderAnomalyList() {
        const list = document.getElementById('anomaly-list');
        list.innerHTML = '';
        ANOMALIES.forEach((an, idx) => {
          const btn = document.createElement('button');
          btn.className = 'w-full text-left px-3 py-2 rounded-xl text-xs border flex items-center justify-between transition-all';
          const isSel = idx === state.selectedAnomalyIdx;
          btn.style.borderColor = isSel ? 'var(--accent-err)' : 'var(--border)';
          btn.style.background = isSel ? 'var(--accent-err-bg)' : 'var(--bg-surface)';
          btn.innerHTML = `<span class="font-bold">${an.run} · <span class="mono-num">${an.item}</span></span>
                           <span class="mono-num font-extrabold" style="color:var(--accent-err)">${an.delta}</span>`;
          btn.addEventListener('click', () => selectAnomaly(idx, true));
          list.appendChild(btn);
        });
      }

      function selectAnomaly(idx, focusCamera) {
        state.selectedAnomalyIdx = idx;
        const an = ANOMALIES[idx];
        document.getElementById('anom-tag').textContent = `${an.run} · ${an.item}`;
        document.getElementById('anom-conf').textContent = `Сенімділік: ${an.conf}`;
        document.getElementById('anom-ai').textContent = an.ai;
        document.getElementById('anom-ref').textContent = an.ref;
        document.getElementById('anom-delta').textContent = an.delta;
        document.getElementById('anom-desc').textContent = an.desc;
        renderAnomalyList();

        if (focusCamera && isWebGL) {
          const pool = state.obsMode === 'towers' ? towerNodes : obsNodes;
          const nd = pool.find(n => n.isAnomaly && n.anomIdx === idx);
          if (nd) {
            targetLookAt.set(nd.mesh.position.x, nd.mesh.position.y, nd.mesh.position.z);
          } else {
            targetLookAt.set(an.pos[0], an.pos[1], an.pos[2]);
          }
          targetSpherical.radius = 6.4;
          state.autoRotate = false;
          updateAutoRotateBtn();
        }
      }

      function updateObservatoryVisibility() {
        let visibleCount = 0;
        obsNodes.forEach(n => {
          let show = n.runIdx <= state.maxRunVisible;
          if (show) {
            if (state.modelFilter === 'anomalies') show = n.isAnomaly;
            else if (state.modelFilter !== 'all') show = n.model === state.modelFilter;
          }
          n.mesh.visible = show;
          if (n.beamLine) n.beamLine.visible = show;
          if (show) visibleCount++;
        });
        towerStacks.forEach(ts => {
          let showTower = ts.runIdx <= state.maxRunVisible;
          if (showTower) {
            if (state.modelFilter === 'anomalies') showTower = ts.anomSlots.length > 0;
            else if (state.modelFilter !== 'all') showTower = ts.model === state.modelFilter;
          }
          ts.group.visible = showTower;
        });
        towerNodes.forEach(tn => {
          let showNode = tn.runIdx <= state.maxRunVisible;
          if (showNode && state.modelFilter !== 'all' && state.modelFilter !== 'anomalies') {
            showNode = tn.model === state.modelFilter;
          }
          tn.mesh.visible = showNode;
        });
        document.getElementById('m1-visible-count').textContent = `${visibleCount} / 462`;
        document.getElementById('run-slider-label').textContent = `${state.maxRunVisible} / 7 жүргізу (${state.maxRunVisible * 66})`;
        const prof = AI_PROFILES[state.modelFilter] || AI_PROFILES.all;
        document.getElementById('ai-prof-name').textContent = prof.name;
        const sc = document.getElementById('ai-prof-score');
        sc.textContent = prof.score;
        sc.style.color = prof.scoreColor;
        document.getElementById('ai-prof-role').innerHTML = prof.role;
        document.getElementById('ai-prof-tip').innerHTML = prof.tip;
      }

      function updateLabUI() {
        const exp = state.labExp;
        const dirty = state.labDirty;
        if (isWebGL) {
          labObjects.t8Group.visible = exp === 't8';
          labObjects.t9Group.visible = exp === 't9';
          labObjects.t10Group.visible = exp === 't10';
          labObjects.irisGroup.visible = exp === 'iris';
        }

        const title = document.getElementById('lab-card-title');
        const desc = document.getElementById('lab-card-desc');
        const btn = document.getElementById('lab-toggle-btn');
        const l1 = document.getElementById('lab-m1-label');
        const v1 = document.getElementById('lab-m1-val');
        const l2 = document.getElementById('lab-m2-label');
        const v2 = document.getElementById('lab-m2-val');
        const leg = document.getElementById('hud-legend');
        document.getElementById('lab-analogy-text').textContent = LAB_ANALOGIES[exp] || '';

        if (exp === 't8') {
          title.textContent = 'T8: Жоқ мән коды (−999) ортаны бұзады';
          desc.textContent = '−999 коды сүзілмей, кәдімгі сан ретінде қосылса (N=20), 3D орташа жазықтығы 1,453-тен −98,0-ге күрт құлайды.';
          btn.textContent = dirty ? '✓ −999 кодын сүзіп ТАЗАЛАУ' : '⚡ −999 ақауын ҚОСУ (лас дерек)';
          btn.style.background = dirty ? '#0D9488' : '#DC2626';
          l1.textContent = 'Таза эталон (N=17)'; v1.textContent = '1,453';
          l2.textContent = dirty ? 'Лас дерек (N=20)' : 'Таза күй (N=17)';
          v2.textContent = dirty ? '−98,0' : '1,453';
          v2.style.color = dirty ? 'var(--accent-err)' : 'var(--accent-ok)';
          leg.innerHTML = `<span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full" style="background:#2DD4BF"></span>Таза нүктелер (17)</span>
                           <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rotate-45 inline-block" style="background:#F87171"></span>−999 ақауы (3)</span>`;
        } else if (exp === 't9') {
          title.textContent = 'T9: 2 жазу қатесі СКО сферасын 4,5× ісіндіреді';
          desc.textContent = 'Екі ондық үтір ығысуы (лақтыру) стандартты ауытқуды 0,613-тен 2,78-ге дейін өсіреді.';
          btn.textContent = dirty ? '✓ 2 лақтыруды алып ТАЗАЛАУ' : '⚡ 2 лақтыруды ҚОСУ (СКО 4,5×)';
          btn.style.background = dirty ? '#0D9488' : '#DC2626';
          l1.textContent = 'Таза СКО'; v1.textContent = '0,613';
          l2.textContent = dirty ? 'Лақтырумен СКО' : 'Таза СКО';
          v2.textContent = dirty ? '2,78 (4,5×)' : '0,613';
          v2.style.color = dirty ? 'var(--accent-err)' : 'var(--accent-ok)';
          leg.innerHTML = `<span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full" style="background:#2DD4BF"></span>Негізгі кластер</span>
                           <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rotate-45 inline-block" style="background:#F87171"></span>2 лақтыру (СКО 4,5×)</span>`;
        } else if (exp === 't10') {
          title.textContent = 'T10: Симпсон парадоксы (3D Z-осінде ажырау)';
          desc.textContent = 'Жалпы кестеде B (80,0%) > A (62,7%). Бірақ 3D-де екі топшаға бөлгенде ЕКІ топшада да A басым: 90% > 85% және 60% > 55%!';
          btn.textContent = dirty ? '↺ Жалпы кестеге біріктіру' : '⚡ 3D-де топшаларға АЖЫРАТУ';
          btn.style.background = dirty ? '#1D4ED8' : '#0D9488';
          l1.textContent = 'Жалпы (Агрегат)'; v1.textContent = 'A 62,7% < B 80%';
          l2.textContent = dirty ? 'Топшалар (1 / 2)' : 'Ағымдағы көрініс';
          v2.textContent = dirty ? '90%>85% · 60%>55%' : 'B басым (жалған)';
          v2.style.color = dirty ? 'var(--accent-ok)' : 'var(--accent-err)';
          leg.innerHTML = `<span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm" style="background:#2DD4BF"></span>Әдіс A</span>
                           <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm" style="background:#F87171"></span>Әдіс B</span>`;
        } else {
          title.textContent = 'Iris (150 үлгі): 3D кластер және лақтыру сынағы';
          desc.textContent = 'Экспериментте қолданылған Iris жиынының 3 түрі (Setosa, Versicolor, Virginica). 3 лақтыру енгізіп кластердің бұзылуын бақылаңыз.';
          btn.textContent = dirty ? '✓ 3 лақтыруды алып ТАЗАЛАУ' : '⚡ 3 жасанды лақтыру енгізу';
          btn.style.background = dirty ? '#0D9488' : '#DC2626';
          l1.textContent = 'Іріктеме көлемі'; v1.textContent = 'n = 150 (3 түр)';
          l2.textContent = dirty ? 'Ақау күйі' : 'Кластер күйі';
          v2.textContent = dirty ? '+3 лақтыру' : 'Таза (0 ақау)';
          v2.style.color = dirty ? 'var(--accent-err)' : 'var(--accent-ok)';
          leg.innerHTML = `<span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full" style="background:#2DD4BF"></span>Setosa</span>
                           <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full" style="background:#60A5FA"></span>Versicolor</span>
                           <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full" style="background:#FBBF24"></span>Virginica</span>`;
        }
      }

      // ================================================================
      // 6. MODULE 3: REAL CSV PARSER + L1/L2 AUDIT + SHA-256 + CHART
      // ================================================================
      function quantile(sorted, q) {
        const pos = (sorted.length - 1) * q;
        const base = Math.floor(pos);
        const rest = pos - base;
        return sorted[base + 1] !== undefined
          ? sorted[base] + rest * (sorted[base + 1] - sorted[base])
          : sorted[base];
      }

      // RFC-4180 талдағыш: тырнақшадағы үтір/нүктелі үтір, CRLF, BOM және бөлгіш автоанықтау
      function parseCSVRows(text) {
        text = String(text).replace(/^\uFEFF/, '');
        const first = text.split(/\r?\n/, 1)[0];
        let q = false, cnt = { ',': 0, ';': 0, '\t': 0 };
        for (const ch of first) { if (ch === '"') q = !q; else if (!q && cnt[ch] !== undefined) cnt[ch]++; }
        const sep = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0];
        const rows = []; let row = [], cell = '', inQ = false;
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (inQ) {
            if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; }
            else cell += ch;
          } else if (ch === '"') inQ = true;
          else if (ch === sep) { row.push(cell); cell = ''; }
          else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(c => c.trim() !== '')) rows.push(row); row = []; }
          else cell += ch;
        }
        row.push(cell); if (row.some(c => c.trim() !== '')) rows.push(row);
        return rows;
      }

      function parseCSVText(text, filename) {
        const rows = parseCSVRows(text);
        if (rows.length < 2) {
          showToast('CSV файлында кемі 2 жол болуы керек');
          return;
        }
        const headers = rows[0].map(h => h.trim());
        const cols = {};
        headers.forEach((h, colIdx) => {
          const vals = []; let filled = 0;
          for (let r = 1; r < rows.length; r++) {
            const raw = (rows[r][colIdx] || '').trim();
            if (raw === '') continue;
            filled++;
            const t = raw.replace(',', '.');
            if (/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/.test(t)) vals.push(parseFloat(t));
          }
          // бағанның кемінде 80%-ы сан болса ғана сандық баған деп санаймыз
          if (vals.length >= 3 && vals.length >= 0.8 * filled) cols[(h || `Баған ${colIdx + 1}`).slice(0, 80)] = vals;
        });

        const colNames = Object.keys(cols);
        if (colNames.length === 0) {
          showToast('Сандық баған табылмады');
          return;
        }
        state.csvColumns = cols;
        const sel = document.getElementById('csv-col-select');
        const escH = x => String(x).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
        sel.innerHTML = colNames.map(c => `<option value="${escH(c)}">${escH(c)} (n=${cols[c].length})</option>`).join('');
        document.getElementById('csv-col-wrap').classList.remove('hidden');
        document.getElementById('csv-file-status').textContent = `Жүктелді: ${filename} (${colNames.length} сандық баған)`;
        loadCSVColumn(colNames[0]);
        showToast(`CSV жүктелді: ${filename}`);
      }

      function loadCSVColumn(colName) {
        const vals = state.csvColumns[colName];
        if (!vals) return;
        document.getElementById('calc-data').value = vals.join(', ');
        const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
        document.getElementById('calc-ai-val').value = mean.toFixed(3);
        runL1L2Verify();
      }

      async function runL1L2Verify() {
        const rawText = document.getElementById('calc-data').value;
        const metric = document.getElementById('calc-metric').value;
        const aiVal = parseFloat(document.getElementById('calc-ai-val').value);
        const nums = rawText.split(/[\s,;]+/).map(Number).filter(v => !Number.isNaN(v));

        const notes = [];
        if (nums.length < 3 || Number.isNaN(aiVal)) {
          document.getElementById('v-verdict').textContent = '⚠ ДЕРЕК ТОЛЫҚ ЕМЕС';
          document.getElementById('v-l1-notes').innerHTML = '<div style="color:var(--accent-err)">Кемі 3 сан және ЖИ жауабын енгізіңіз.</div>';
          return;
        }

        // L1 Step 1: Missing codes
        const missingIdx = [];
        let cleaned = [];
        nums.forEach((v, idx) => {
          if (v === -999 || v === 9999 || v === -9999) missingIdx.push(`#${idx + 1} (${v})`);
          else cleaned.push(v);
        });
        if (missingIdx.length > 0) {
          notes.push(`• <b>L1 ақау коды:</b> ${missingIdx.length} мән сүзілді (${missingIdx.slice(0, 4).join(', ')}).`);
        }

        // L1 Step 2: IQR Outliers
        const sorted1 = [...cleaned].sort((a, b) => a - b);
        const q1_0 = quantile(sorted1, 0.25);
        const q3_0 = quantile(sorted1, 0.75);
        const iqr = q3_0 - q1_0;
        const outliers = cleaned.filter(v => iqr > 0 && (v < q1_0 - 1.5 * iqr || v > q3_0 + 1.5 * iqr));
        if (outliers.length > 0) {
          notes.push(`• <b>L1 лақтырулар (IQR):</b> ${outliers.length} мән (${outliers.slice(0, 4).join(', ')}) тазаланды.`);
          cleaned = cleaned.filter(v => !(iqr > 0 && (v < q1_0 - 1.5 * iqr || v > q3_0 + 1.5 * iqr)));
        }
        if (notes.length === 0) {
          notes.push('• <b>L1 экспресс:</b> айқын ақау кодтары мен лақтырулар табылмады.');
        }

        // L2 Independent Recomputation
        const nClean = cleaned.length;
        const sortedClean = [...cleaned].sort((a, b) => a - b);
        const mean = cleaned.reduce((s, v) => s + v, 0) / nClean;
        const median = quantile(sortedClean, 0.5);
        const variance = nClean > 1 ? cleaned.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / (nClean - 1) : 0;
        const sd = Math.sqrt(variance);
        const se = nClean > 0 ? sd / Math.sqrt(nClean) : 0;
        const ciLo = mean - 1.96 * se;
        const ciHi = mean + 1.96 * se;
        const q1 = quantile(sortedClean, 0.25);

        const refVal = metric === 'mean' ? mean : metric === 'median' ? median : metric === 'sd' ? sd : q1;
        const delta = Math.abs(refVal) > 1e-12 ? (Math.abs(aiVal - refVal) / Math.abs(refVal)) * 100 : Math.abs(aiVal - refVal) * 100;

        document.getElementById('v-n').textContent = `${nClean} / ${nums.length}`;
        document.getElementById('v-ref').textContent = refVal.toFixed(3);
        document.getElementById('v-delta').textContent = `${delta.toFixed(delta > 10 ? 1 : 2)}%`;
        document.getElementById('v-ci').textContent = `[${ciLo.toFixed(2)}; ${ciHi.toFixed(2)}]`;

        const verdict = document.getElementById('v-verdict');
        const deltaEl = document.getElementById('v-delta');
        if (delta <= 1.0) {
          verdict.textContent = '✓ СӘЙКЕС (δ ≤ 1%)';
          verdict.style.background = '#0D9488';
          deltaEl.style.color = 'var(--accent-ok)';
          notes.push('• <b>L2 вердикті:</b> ЖИ жауабы 1% эталон шегінде.');
        } else if (delta <= 5.0) {
          verdict.textContent = '⚠ ЖУЫҚ (1–5%)';
          verdict.style.background = '#D97706';
          deltaEl.style.color = 'var(--accent-gold)';
          notes.push('• <b>L2 вердикті:</b> 1% шегінен асты — қайта есептеу қажет.');
        } else {
          verdict.textContent = '✕ ҚАТЕ (δ > 5%)';
          verdict.style.background = '#DC2626';
          deltaEl.style.color = 'var(--accent-err)';
          notes.push('• <b>L2 вердикті:</b> Өрескел ауытқу! ЖИ жауабын қабылдауға болмайды.');
        }
        document.getElementById('v-l1-notes').innerHTML = notes.join('<br>');

        // Real SHA-256 hash of dataset
        const hash = await computeSHA256(rawText.trim());
        state.lastHash = hash;
        document.getElementById('v-sha256').textContent = `SHA-256: ${hash.slice(0, 24)}...`;
      }

      let chartL1L2 = null;
      function initL1L2Chart() {
        if (state.chartsReady.l1l2 || typeof Chart === 'undefined') return;
        const ctx = document.getElementById('chart-l1-l2').getContext('2d');
        Chart.defaults.font.family = '"Times New Roman", Times, "Liberation Serif", serif';
        chartL1L2 = new Chart(ctx, {
          type: 'line',
          data: {
            labels: SIM_LEVELS.map(d => d.label),
            datasets: [
              {
                label: 'L2 (балама есеп, 1% шек)',
                data: SIM_LEVELS.map(d => d.l2),
                borderColor: '#2DD4BF',
                backgroundColor: 'rgba(45,212,191,0.14)',
                borderWidth: 3,
                stepped: true,
                fill: true,
                pointRadius: 4
              },
              {
                label: 'L1 (экспресс-тексеру)',
                data: SIM_LEVELS.map(d => d.l1),
                borderColor: '#F87171',
                backgroundColor: 'rgba(248,113,113,0.10)',
                borderWidth: 2.5,
                tension: 0.25,
                fill: false,
                pointRadius: 4
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { color: '#94A3B8', boxWidth: 12, font: { size: 11 } } } },
            scales: {
              y: { min: 0, max: 105, ticks: { color: '#94A3B8' }, grid: { color: 'rgba(148,163,184,0.14)' }, title: { display: true, text: 'Қатені ұстау (%)', color: '#94A3B8' } },
              x: { ticks: { color: '#94A3B8' }, grid: { color: 'rgba(148,163,184,0.10)' }, title: { display: true, text: 'Енгізілген қате δ', color: '#94A3B8' } }
            }
          }
        });
        state.chartsReady.l1l2 = true;
      }

      function updateSimSlider() {
        const idx = parseInt(document.getElementById('sim-delta-slider').value, 10);
        const d = SIM_LEVELS[idx];
        document.getElementById('sim-delta-label').textContent = d.label;
        document.getElementById('sim-l1-rate').textContent = `${d.l1.toString().replace('.', ',')}%`;
        document.getElementById('sim-l2-rate').textContent = d.l2 === 100 ? '100%' : 'Шек ішінде (≤1%)';
      }

      // ================================================================
      // 7. MODULE 4: SURVEY CHART + INTERPRETATION + COMMISSION QUIZ
      // ================================================================
      // Сауалнама диаграммалары енді SurveyStudio (survey.js) ішінде құрылады
      function initSurveyChart() {
        if (window.SurveyStudio) window.SurveyStudio.refresh();
      }

      function erf(x) {
        const sign = x >= 0 ? 1 : -1;
        x = Math.abs(x);
        const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
        const t = 1.0 / (1.0 + p * x);
        const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
        return sign * y;
      }

      function updateNSlider() {
        const n = parseInt(document.getElementById('n-slider').value, 10);
        document.getElementById('n-slider-val').textContent = `n = ${n} + ${n}`;
        const d = 0.45;
        const se = Math.sqrt(2 / n);
        const pVal = Math.max(0.0001, 1 - erf((d / se) / Math.SQRT2));
        const lo = d - 1.96 * se;
        const hi = d + 1.96 * se;

        const mapPct = v => Math.max(2, Math.min(98, ((v + 0.8) / 2.3) * 100));
        const bar = document.getElementById('ci-bar');
        const dot = document.getElementById('ci-dot');
        bar.style.left = mapPct(lo) + '%';
        bar.style.width = Math.max(2, mapPct(hi) - mapPct(lo)) + '%';
        bar.style.background = lo > 0 ? 'var(--accent-ok)' : 'var(--accent-gold)';
        dot.style.left = `calc(${mapPct(d)}% - 8px)`;

        const pText = pVal < 0.001 ? '< 0,001' : pVal.toFixed(3).replace('.', ',');
        document.getElementById('sim-p-out').textContent =
          `p = ${pText} (${pVal < 0.05 ? (state.lang === 'ru' ? 'значимо' : 'Мәнді') : (state.lang === 'ru' ? 'не значимо' : 'Мәнді емес')}) · ${state.lang === 'ru' ? '95% ДИ' : '95% СА'} [${lo.toFixed(2).replace('.', ',')}; ${hi.toFixed(2).replace('.', ',')}]`;
      }

      function selectInterpCase(key) {
        const c = Object.assign({}, INTERP_CASES[key], state.lang === 'ru' ? INTERP_RU[key] : {});
        state.interpKey = key;
        document.querySelectorAll('#interp-cases button').forEach(b => b.classList.toggle('active', b.dataset.case === key));
        document.getElementById('interp-title').textContent = c.title;
        document.getElementById('interp-n-badge').textContent = c.nBadge;
        document.getElementById('interp-p').textContent = c.p;
        document.getElementById('interp-eff').textContent = c.eff;
        document.getElementById('interp-ci').textContent = c.ci;
        document.getElementById('interp-explain').textContent = c.explain;
        document.getElementById('n-slider').value = c.sliderN;
        updateNSlider();
      }

      function renderQuiz() {
        const grid = document.getElementById('quiz-grid');
        if (!grid) return;
        const L = state.lang === 'ru' ? 'ru' : 'kk';
        const items = QUIZ_BANK[L], opts = QUIZ_OPTS[L], ui = QUIZ_UI[L];
        const z = window.ZHOTT && window.ZHOTT.survey;
        grid.innerHTML = '';
        let score = 0;
        items.forEach((item) => {
          const picked = state.quizAnswers[item.id];
          if (picked === item.correct) score++;
          const dist = z && z.vars ? z.vars[item.code.toLowerCase() + 'dist'] : null;
          const pc = sv()[item.code.toLowerCase() + 'pc'];
          const nTot = dist ? dist.n : sv().n;

          const card = document.createElement('div');
          card.className = 'rounded-xl p-4 border space-y-2.5 flex flex-col justify-between';
          card.style.background = 'var(--bg-surface)';
          card.style.borderColor = 'var(--border)';

          let html = `<div class="space-y-2">
            <div class="text-[10px] font-bold uppercase tracking-wider" style="color:var(--accent-gold)">${ui.tag(item.code, pc, nTot)}</div>
            <div class="text-xs font-bold leading-snug">${item.q}</div>
            <div class="space-y-1.5 pt-1">`;
          opts.forEach((txt, oIdx) => {
            let border = 'var(--border)';
            let bg = 'var(--bg-card)';
            if (picked !== undefined && oIdx === item.correct) { border = 'var(--accent-ok)'; bg = 'var(--accent-ok-bg)'; }
            else if (picked === oIdx) { border = 'var(--accent-err)'; bg = 'var(--accent-err-bg)'; }
            html += `<button type="button" data-qid="${item.id}" data-oidx="${oIdx}"
                      class="quiz-opt-btn w-full text-left px-3 py-2 rounded-lg text-[11px] font-medium border transition-all"
                      style="border-color:${border}; background:${bg};">${txt}</button>`;
          });
          html += `</div></div>`;
          if (picked !== undefined) {
            const isOk = picked === item.correct;
            html += `<div class="text-[11px] pt-2 border-t leading-snug" style="border-color:var(--border); color:${isOk ? 'var(--accent-ok)' : 'var(--accent-err)'}">
                      <b>${isOk ? ui.ok : ui.bad}</b> ${item.note}`;
            if (dist && dist.n) {
              const pr = k => Math.round(k / dist.n * 100);
              html += `<div class="mt-2" style="color:var(--ink-muted)"><div class="text-[10px] font-bold uppercase tracking-wider mb-1">${ui.cohort} · n = ${dist.n}</div>
                <div class="flex h-2 rounded-full overflow-hidden" role="img" aria-label="${ui.right} ${pr(dist.ok)}%, ${ui.wrong} ${pr(dist.bad)}%, ${ui.unsure} ${pr(dist.un)}%">
                  <span style="width:${pr(dist.ok)}%;background:var(--accent-ok)"></span><span style="width:${pr(dist.bad)}%;background:var(--accent-err)"></span><span style="width:${pr(dist.un)}%;background:#94A3B8"></span></div>
                <div class="flex justify-between text-[10px] mt-1 mono-num"><span>${ui.right} ${pr(dist.ok)}%</span><span>${ui.wrong} ${pr(dist.bad)}%</span><span>${ui.unsure} ${pr(dist.un)}%</span></div></div>`;
            }
            html += `</div>`;
          }
          card.innerHTML = html;
          grid.appendChild(card);
        });

        document.getElementById('quiz-score-badge').textContent = `${ui.score}: ${score} / 3`;
        grid.querySelectorAll('.quiz-opt-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            state.quizAnswers[btn.dataset.qid] = parseInt(btn.dataset.oidx, 10);
            renderQuiz();
          });
        });
      }

      // ================================================================
      // 8. MODULE 5: GENERATOR + COPY / DOWNLOAD / PRINT
      // ================================================================
      function updateDocPreview() {
        const author = document.getElementById('gen-author').value.trim() || '—';
        const dataset = document.getElementById('gen-dataset').value.trim() || '—';
        const model = document.getElementById('gen-model').value.trim() || '—';
        const delta = document.getElementById('gen-delta').value.trim() || '—';
        const faults = document.getElementById('gen-faults').value.trim() || '—';

        const checks = Array.from(document.querySelectorAll('.zhott-chk'));
        const done = checks.filter(c => c.checked).length;
        const badge = document.getElementById('doc-status-badge');
        badge.textContent = `${done}/4 КЕЗЕҢ РАСТАЛДЫ`;
        badge.style.color = done === 4 ? 'var(--accent-ok)' : 'var(--accent-gold)';

        const text = [
          'ДЕРЕКТЕР ПАСПОРТЫ ЖӘНЕ ЖИ ҚОЛДАНУ ДЕКЛАРАЦИЯСЫ («ЖӨТТ»)',
          '────────────────────────────────────────────────────────',
          `1. Зерттеуші:             ${author}`,
          `2. Деректер жиыны:        ${dataset}`,
          `3. Қолданылған ЖИ құралы: ${model}`,
          `4. Тазаланған ақаулар:    ${faults}`,
          `5. L2 балама тексеру:     Макс. ауытқу δ = ${delta}`,
          `6. «ЖӨТТ» кезеңдері:      ${done} / 4 орындалды`,
          `7. SHA-256 тіркеу хэші:   ${state.lastHash.slice(0, 32)}...`,
          '',
          'РАСТАУ:',
          'Мен барлық сандық нәтижелерді L2 балама есептеу жолымен',
          '(Python / NumPy-SciPy / электрондық кесте) тексергенімді,',
          'p-мәнді эффект өлшемімен және 95% сенім аралығымен бірге',
          'ұсынғанымды растаймын.',
          '',
          'Күні: 18.12.2026          Қолы: _______________'
        ].join('\n');

        document.getElementById('doc-preview-text').textContent = text;
      }

      function copyDocText() {
        const text = document.getElementById('doc-preview-text').textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast('Декларация көшірілді'), () => fallbackCopy(text));
        } else fallbackCopy(text);
      }

      function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); showToast('Декларация көшірілді'); } catch (e) {}
        document.body.removeChild(ta);
      }

      function downloadDocTxt() {
        const text = document.getElementById('doc-preview-text').textContent;
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ZHOTT_Deklaratsiya_2026.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('ZHOTT_Deklaratsiya_2026.txt жүктелді');
      }


      // ================================================================
      // 8.5 BILINGUAL I18N (KZ / RU) & ENHANCED NAVIGATION
      // ================================================================
      const I18N = {
        kk: {
          pageTitle: 'ЖӨТТ · 3D Ғылыми Зертхана — Yessenov University',
          brandSub: 'Ғылыми деректерді ЖИ-мен өңдеудің 3D зертханасы',
          nav1: '1. 3D Обсерватория',
          nav2: '2. 3D Зертхана',
          nav3: '3. CSV & L1/L2 Аудит',
          nav3m: '3. CSV & L1/L2',
          nav4: '4. Сауалнама & Сынақ',
          nav5: '5. «ЖӨТТ» Генератор',
          btnScreen: 'Экран',
          btnMenu: 'Мәзір ▾',
          themeDay: 'Күндізгі',
          themeDark: 'Обсерватория',
          modeTowers: '🏙️ Мұнаралар',
          modeConveyor: '⚡ Конвейер',
          btnPins: '◈ 3D Белгілер',
          btnCam: '↺ Камера',
          rotOn: '⟳ Айналу',
          rotOff: '⟳ Тоқтаулы',
          hudHint: 'Сүйреу — айналдыру · Дөңгелек — zoom',
          fact1Tag: '98,9% дәлдік',
          fact1Title: 'ЖИ қатесінің ықтималдығын анықтадық',
          fact1Sub: '457 дәл жауап · 5 «сенімді қате» (1,1%)',
          fact2Tag: 'Тәуелсіз сынақ',
          fact2Title: 'Үш модельді тәуелсіз сынадық',
          fact2Sub: 'Iris 150, Wine 178 · 3D зертхана',
          fact3Tag: '2-деңгей = 100%',
          fact3Title: 'Екі деңгейлі тексеруді дәлелдедік',
          fact3Sub: 'Қайта есептеу 100% қатені ұстады',
          fact4Title: '{n} студенттің тәжірибесін зерттедік',
          fact4Sub: '{c1p} дайын алгоритм қажет деді',
          m1Eyebrow: '1- ЖӘНЕ 2-ДӘЛЕЛ · ТӘУЕЛСІЗ СЫНАҚ (462 ЖАУАП)',
          m1Title: 'ЖИ моделінің қате жіберу мүмкіндігін 3D-де анықтадық',
          m1Sub: 'Үш модельді 7 рет тәуелсіз сынап, 462 жауап алдық: 457-сі дәл (98,9%), ал 5-еуінде ЖИ сенімді күйде қателесті. Қызыл қабатты шертіп, нақты ауытқуды ашыңыз.',
          m1LegendOk: 'Сәйкес (457 · 98,9%)',
          m1LegendErr: 'Ауытқу (5 · 1,1%)',
          m1TableTitle: '7 соқыр жүргізудің жиынтық кестесі (Iris 150, Wine 178 · 20 тапсырма · 66 жауап)',
          m2Eyebrow: '3-ДӘЛЕЛ · ТАЗАЛАНБАҒАН ДЕРЕК ЖӘНЕ ӘДІС ЗЕРТХАНАСЫ',
          m2Title: 'Тазаланбаған дерек нәтижені қалай бұзатынын 3D-де көрсеттік',
          m2Sub: 'Формула дұрыс болса да, −999 коды орташа мәнді −98,0-ге түсіреді, 2 жазу қатесі шашырауды 4,5 есе арттырады, ал Симпсон парадоксы қорытындыны керісінше өзгертеді.',
          m3Title: 'CSV жүктеу және 2-деңгейлі автоматты тексеру жүйесі',
          m4Eyebrow: '4-ДӘЛЕЛ · GOOGLE FORMS (n = {n}) · КЕСТЕ 11 · ТІРІ СЫНАҚ',
          m4Sub: 'Қатысушылардың {c1p}-ы алгоритм сұрайды, ал {b1p}-ы «қайта есептеймін» дейді. Бірақ практикалық V3 тапсырмасында тек {v3p} дұрыс жауап берген. Төменде деректерді өзіңіз талдап, p-мәннің n-ге тәуелділігін және 3 нақты тапсырманы тексеріңіз.',
          m4Title: '{n} студент сауалнамасы, p-мән тренажері және Комиссия сынағы',
          m4QuizTitle: '🎯 Комиссияға арналған 30 секундтық сынақ (V1–V3 кейстері)',
          m4QuizSub: 'Сауалнамадағы 3 нақты тапсырма. Өзіңіз шешіп көріңіз, сосын студенттердің жауабымен салыстырыңыз:',
          mythHead: '⚡ Басып ашыңыз: ЖИ туралы 3 миф vs Біздің зерттеу шындығы', mythHint: 'Әр карточканы шертіңіз',
          simTitle: 'p-мән + эффект + 95% СА тренажері', simN: 'Іріктеме көлемі (n, әр топта; d = 0,45 тұрақты):', simP: 'p-мән', simEff: 'Эффект өлшемі', simCI: '95% СА', simZero: '0 сызығы',
          m5Title: '«ЖӨТТ» 4 кезеңді алгоритмі және Ресми Декларация',
          m5RoadTitle: '«ЖӨТТ» платформасын университеттерге енгізу моделі',
          m5TeamTitle: '👥 Жоба командасы — әр студенттің үлесін басып көріңіз',
          tourPrev: '← Алдыңғы',
          tourNext: 'Келесі →',
          tourRestart: '↺ Басына',
          langToast: 'Қазақ тілі қосылды',
          kbdTitle: '⌨ Проектор және пернетақта навигациясы',
          kbdArrows: 'Алдыңғы / келесі модуль',
          kbdNums: 'Модульге тікелей өту',
          kbdFull: 'Проектор толық экраны',
          kbdLang: 'Тілді ауыстыру (ҚАЗ / РУС)',
          kbdTheme: 'Қараңғы / Күндізгі режим',
          kbdEsc: 'Терезені жабу',
          steps: [
            { title: '1-қадам: ЖИ қате жіберу мүмкіндігін анықтадық (462 жауап)', cue: 'Қызыл қабатты шертіп, 100× бірлік қатесін тікелей көрсетіңіз · ← / →' },
            { title: '2-қадам: Тазаланбаған деректің әсерін 3D-де дәлелдедік', cue: '−999 құлауы мен Симпсон парадоксын бір батырмамен көрсетіңіз' },
            { title: '3-қадам: Қайта есептеу 100% қатені ұстайтынын көрсеттік', cue: 'CSV жүктеп, 2-деңгейлі тексеру мен SHA-256 тіркеуді іске қосыңыз' },
            { title: '4-қадам: {n} студенттің тәжірибесі және Комиссия сынағы', cue: 'CSV-ды студияға салып, пікір ({b1p}) мен практика ({v3p}) айырмасын көрсетіңіз, сосын 3 кейсті шешіңіз' },
            { title: '5-қадам: «ЖӨТТ» алгоритмін әзірлеп, Декларация жасадық', cue: 'Дайын ресми ЖИ декларациясын көшіріп немесе PDF-ке басып шығарыңыз' }
          ]
        },
        ru: {
          pageTitle: 'ЖӨТТ · 3D Научная Лаборатория — Yessenov University',
          brandSub: '3D-лаборатория верификации научных данных с ИИ',
          nav1: '1. 3D Обсерватория',
          nav2: '2. 3D Лаборатория',
          nav3: '3. CSV & L1/L2 Аудит',
          nav3m: '3. CSV & L1/L2',
          nav4: '4. Опрос & Тест',
          nav5: '5. Генератор «ЖӨТТ»',
          btnScreen: 'Экран',
          btnMenu: 'Меню ▾',
          themeDay: 'Дневная',
          themeDark: 'Обсерватория',
          modeTowers: '🏙️ Башни',
          modeConveyor: '⚡ Конвейер',
          btnPins: '◈ 3D Метки',
          btnCam: '↺ Камера',
          rotOn: '⟳ Вращение',
          rotOff: '⟳ Пауза',
          hudHint: 'Перетаскивание — вращение · Колесо — зум',
          fact1Tag: '98,9% точность',
          fact1Title: 'Выявили вероятность ошибки ИИ',
          fact1Sub: '457 точных · 5 «уверенных ошибок» (1,1%)',
          fact2Tag: 'Независимый тест',
          fact2Title: 'Независимо проверили 3 модели',
          fact2Sub: 'Iris 150, Wine 178 · 3D-лаборатория',
          fact3Tag: 'Уровень 2 = 100%',
          fact3Title: 'Доказали 2-уровневую проверку',
          fact3Sub: 'Пересчёт выявил 100% ошибок',
          fact4Title: 'Изучили опыт {n} студентов',
          fact4Sub: '{c1p} нужен готовый алгоритм',
          m1Eyebrow: 'ДОКАЗАТЕЛЬСТВО 1 И 2 · НЕЗАВИСИМЫЙ СЛЕПОЙ ПОВТОР (462 ОТВЕТА)',
          m1Title: 'Выявили вероятность ошибки моделей ИИ в 3D',
          m1Sub: '462 ответа по 3 линиям моделей проходят через лазерный сканер «ЖӨТТ L1/L2»: 457 точных ответов подсвечиваются бирюзовым, а 5 «уверенных ошибок» выводятся в красные капсулы карантина.',
          m1LegendOk: 'Совпадение (457 · 98,9%)',
          m1LegendErr: 'Отклонение (5 · 1,1%)',
          m1TableTitle: 'Сводная таблица 7 слепых прогонов (Iris 150, Wine 178 · 20 задач · 66 ответов)',
          m2Eyebrow: 'ДОКАЗАТЕЛЬСТВО 3 (H2) · ОЧИСТКА, МЕТОД И 3D-КЛАСТЕРЫ',
          m2Title: 'Показали в 3D, как грязные данные искажают результат',
          m2Sub: '4 интерактивных 3D-эксперимента: сдвиг −999, сфера СКО 4,5×, Z-расслоение парадокса Симпсона и 3D-кластер Iris 150.',
          m3Title: 'Загрузка CSV и 2-уровневая автоматическая проверка',
          m4Eyebrow: 'ДОКАЗАТЕЛЬСТВО 4 · GOOGLE FORMS (n = {n}) · ТАБЛИЦА 11 · ЖИВОЙ ТЕСТ',
          m4Sub: '{c1p} респондентов просят алгоритм, а {b1p} говорят, что перепроверяют расчёты. Но в практическом задании V3 верно ответили лишь {v3p}. Ниже — анализ данных опроса, тренажёр p-значения и 3 реальных задания.',
          m4Title: 'Опрос студентов (n = {n}), тренажёр p-значения и Тест комиссии',
          m4QuizTitle: '🎯 30-секундный тест для комиссии (кейсы V1–V3)',
          m4QuizSub: 'Три реальных задания из опроса. Решите сами, затем сравните с ответами студентов:',
          mythHead: '⚡ Нажмите: 3 мифа об ИИ против фактов нашего исследования', mythHint: 'Нажмите на карточку',
          simTitle: 'Тренажёр: p-значение + эффект + 95% ДИ', simN: 'Объём выборки (n в каждой группе; d = 0,45 постоянно):', simP: 'p-значение', simEff: 'Размер эффекта', simCI: '95% ДИ', simZero: 'Линия 0',
          m5Title: '4-шаговый алгоритм «ЖӨТТ» и Генератор Декларации',
          m5RoadTitle: 'Модель внедрения платформы «ЖӨТТ» в университеты',
          m5TeamTitle: '👥 Команда проекта — нажмите на студента, чтобы увидеть вклад',
          tourPrev: '← Назад',
          tourNext: 'Далее →',
          tourRestart: '↺ В начало',
          langToast: 'Включён русский язык',
          kbdTitle: '⌨ Навигация с клавиатуры и проектора',
          kbdArrows: 'Предыдущий / следующий модуль',
          kbdNums: 'Прямой переход к модулю',
          kbdFull: 'Полный экран проектора',
          kbdLang: 'Сменить язык (ҚАЗ / РУС)',
          kbdTheme: 'Тёмная / Дневная тема',
          kbdEsc: 'Закрыть окно',
          steps: [
            { title: '3D Обсерватория: 462 ответа и «Уверенная ошибка»', cue: 'Нажмите на красный кристалл, чтобы показать ошибку 9 908% · Клавиши: ← / →' },
            { title: '3D Лаборатория: −999, СКО 4,5×, Симпсон и Iris', cue: 'Переключайте режимы, чтобы вживую показать обвал плоскости и парадокс Симпсона' },
            { title: 'CSV & L1/L2 Аудит: Точный расчёт и SHA-256', cue: 'Загрузите CSV или докажите 100% обнаружение L2 на слайдере δ' },
            { title: 'Опрос (n = {n}), p-значение и Тест комиссии', cue: 'Загрузите CSV в студию, покажите разрыв: мнение ({b1p}) и практика ({v3p}), затем пройдите 3 кейса' },
            { title: 'Алгоритм «ЖӨТТ» и Официальная Декларация', cue: 'Скопируйте готовую декларацию с хэшем SHA-256 или отправьте в PDF' }
          ]
        }
      };

      function tr(key) {
        const dict = I18N[state.lang] || I18N.kk;
        const v = dict[key] !== undefined ? dict[key] : I18N.kk[key];
        if (typeof v === 'string') return fill(v);
        if (Array.isArray(v)) return v.map(x => (x && typeof x === 'object') ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, fill(y)])) : fill(x));
        return v;
      }

      function applyLang(silent) {
        document.documentElement.lang = state.lang;
        document.title = tr('pageTitle');
        document.querySelectorAll('[data-i18n]').forEach(el => {
          const k = el.getAttribute('data-i18n');
          if (k && tr(k) !== undefined) el.textContent = tr(k);
        });
        document.querySelectorAll('#lang-switch button').forEach(b => {
          const on = b.dataset.lang === state.lang;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        document.getElementById('theme-label').textContent = state.lightMode ? tr('themeDark') : tr('themeDay');
        updateAutoRotateBtn();
        refreshModuleText(state.activeMod);
        try { renderQuiz(); renderMyths(); renderTeam(teamActive); selectInterpCase(state.interpKey || 't5'); } catch (e) {}
        if (window.SurveyStudio) window.SurveyStudio.onLang();
        if (!silent) showToast(tr('langToast'));
      }

      function setLang(lang, silent) {
        if (!I18N[lang] || (lang === state.lang && !silent)) return;
        state.lang = lang;
        try { localStorage.setItem('zhott_lang', lang); } catch (e) {}
        applyLang(silent);
      }

      function refreshModuleText(modNum) {
        if (modNum === 1) {
          document.getElementById('scene-eyebrow').textContent = tr('m1Eyebrow');
          document.getElementById('scene-title').textContent = tr('m1Title');
          document.getElementById('scene-subtitle').textContent = tr('m1Sub');
          document.getElementById('hud-legend').innerHTML =
            `<span class="flex items-center gap-1.5 font-medium"><span class="w-2.5 h-2.5 rounded-full" style="background:#2DD4BF;box-shadow:0 0 8px #2DD4BF"></span>${tr('m1LegendOk')}</span>
             <span class="flex items-center gap-1.5 font-medium"><span class="w-2.5 h-2.5 rotate-45 inline-block" style="background:#F87171;box-shadow:0 0 8px #F87171"></span>${tr('m1LegendErr')}</span>`;
        } else if (modNum === 2) {
          document.getElementById('scene-eyebrow').textContent = tr('m2Eyebrow');
          document.getElementById('scene-title').textContent = tr('m2Title');
          document.getElementById('scene-subtitle').textContent = tr('m2Sub');
        }
        const steps = tr('steps');
        const step = steps[modNum - 1];
        document.getElementById('tour-step-num').textContent = `${modNum} / 5`;
        document.getElementById('tour-step-title').textContent = step.title;
        document.getElementById('tour-step-cue').textContent = step.cue;
        document.getElementById('tour-prev').textContent = tr('tourPrev');
        document.getElementById('tour-next').textContent = modNum === 5 ? tr('tourRestart') : tr('tourNext');
      }

      // ================================================================
      // 9. NAVIGATION, TOUR & THEME CONTROLLER
      // ================================================================
      function switchModule(modNum) {
        state.activeMod = modNum;
        document.querySelectorAll('[data-mod]').forEach(btn => {
          btn.classList.toggle('active', parseInt(btn.dataset.mod, 10) === modNum);
        });
        document.getElementById('mobile-nav').classList.add('hidden');

        const is3DMod = modNum === 1 || modNum === 2;
        document.getElementById('shared-3d-wrapper').style.display = is3DMod ? 'block' : 'none';
        document.getElementById('inspector-mod-1').classList.toggle('hidden', modNum !== 1);
        document.getElementById('inspector-mod-2').classList.toggle('hidden', modNum !== 2);

        for (let i = 1; i <= 5; i++) {
          document.getElementById(`mod-${i}`).classList.toggle('active', i === modNum);
        }

        if (isWebGL) {
          obsGroup.visible = modNum === 1;
          labGroup.visible = modNum === 2;
          if (modNum === 1) {
            targetLookAt.set(0, 0, 0);
            targetSpherical = { theta: 0.55, phi: 1.15, radius: 13.8 };
          } else if (modNum === 2) {
            targetLookAt.set(0, 0, 0);
            targetSpherical = { theta: 0.65, phi: 1.12, radius: 11.4 };
          }
        }

        if (modNum === 2) {
          updateLabUI();
        } else if (modNum === 3) {
          initL1L2Chart();
          runL1L2Verify();
        } else if (modNum === 4) {
          initSurveyChart();
          updateNSlider();
          renderQuiz();
        } else if (modNum === 5) {
          updateDocPreview();
        }

        refreshModuleText(modNum);
        document.getElementById('tour-prev').disabled = modNum === 1;
        document.getElementById('tour-prev').style.opacity = modNum === 1 ? '0.45' : '1';
        document.querySelectorAll('#tour-dots .tour-dot').forEach(d => {
          d.classList.toggle('active', parseInt(d.dataset.dot, 10) === modNum);
        });
        document.querySelectorAll('#facts-strip [data-fact-mod]').forEach(f => {
          f.classList.toggle('active-fact', parseInt(f.dataset.factMod, 10) === modNum);
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      function updateAutoRotateBtn() {
        const b = document.getElementById('btn-autorotate');
        b.classList.toggle('active', state.autoRotate);
        b.textContent = state.autoRotate ? tr('rotOn') : tr('rotOff');
      }

      function toggleTheme() {
        state.lightMode = !state.lightMode;
        document.body.classList.toggle('light-mode', state.lightMode);
        document.getElementById('theme-icon').textContent = state.lightMode ? '☾' : '☀';
        document.getElementById('theme-label').textContent = state.lightMode ? tr('themeDark') : tr('themeDay');
        if (isWebGL && scene && scene.fog) {
          scene.fog.color.setHex(state.lightMode ? 0xECE8DE : 0x070C18);
        }
        try { localStorage.setItem('zhott_light', state.lightMode ? '1' : '0'); } catch (e) {}
        if (window.SurveyStudio) window.SurveyStudio.onTheme();
      }

      // ================================================================
      // 10. EVENT BINDINGS & INIT
      // ================================================================
      function bindUI() {
        document.querySelectorAll('[data-mod]').forEach(btn => {
          btn.addEventListener('click', () => switchModule(parseInt(btn.dataset.mod, 10)));
        });
        document.getElementById('mobile-menu-btn').addEventListener('click', () => {
          document.getElementById('mobile-nav').classList.toggle('hidden');
        });
        document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
        document.getElementById('btn-fullscreen').addEventListener('click', () => {
          if (!document.fullscreenElement) {
            if (document.documentElement.requestFullscreen) {
              document.documentElement.requestFullscreen().catch(() => showToast('Толық экран қолжетімсіз'));
            }
          } else if (document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
          }
        });

        document.getElementById('btn-toggle-pins').addEventListener('click', (e) => {
          state.showPins = !state.showPins;
          e.currentTarget.classList.toggle('active', state.showPins);
        });

        document.getElementById('btn-reset-cam').addEventListener('click', () => {
          targetLookAt.set(0, 0, 0);
          targetSpherical = { theta: 0.55, phi: 1.15, radius: state.activeMod === 1 ? 13.8 : 11.4 };
          state.autoRotate = true;
          updateAutoRotateBtn();
        });

        document.getElementById('btn-autorotate').addEventListener('click', () => {
          state.autoRotate = !state.autoRotate;
          updateAutoRotateBtn();
        });

        document.getElementById('run-slider').addEventListener('input', (e) => {
          state.maxRunVisible = parseInt(e.target.value, 10);
          updateObservatoryVisibility();
        });

        document.querySelectorAll('#model-filters button').forEach(btn => {
          btn.addEventListener('click', () => {
            state.modelFilter = btn.dataset.filter;
            document.querySelectorAll('#model-filters button').forEach(b => b.classList.toggle('active', b === btn));
            updateObservatoryVisibility();
          });
        });

        document.querySelectorAll('#lab-exp-tabs button').forEach(btn => {
          btn.addEventListener('click', () => {
            state.labExp = btn.dataset.exp;
            state.labDirty = false;
            document.querySelectorAll('#lab-exp-tabs button').forEach(b => b.classList.toggle('active', b === btn));
            updateLabUI();
          });
        });

        document.getElementById('lab-toggle-btn').addEventListener('click', () => {
          state.labDirty = !state.labDirty;
          updateLabUI();
        });

        // CSV Drag & Drop + File Input
        const dropZone = document.getElementById('csv-drop-zone');
        const fileInput = document.getElementById('csv-file-input');
        dropZone.addEventListener('click', () => fileInput.click());
        dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
        dropZone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropZone.classList.remove('drag-over');
          const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = () => parseCSVText(reader.result, file.name);
            reader.readAsText(file);
          }
        });
        fileInput.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = () => parseCSVText(reader.result, file.name);
            reader.readAsText(file);
          }
        });
        document.getElementById('csv-col-select').addEventListener('change', (e) => loadCSVColumn(e.target.value));

        document.querySelectorAll('#calc-presets button').forEach(btn => {
          btn.addEventListener('click', () => {
            const p = PRESETS[btn.dataset.preset];
            document.querySelectorAll('#calc-presets button').forEach(b => b.classList.toggle('active', b === btn));
            document.getElementById('calc-data').value = p.data;
            document.getElementById('calc-metric').value = p.metric;
            document.getElementById('calc-ai-val').value = p.ai;
            runL1L2Verify();
          });
        });

        document.getElementById('btn-run-verify').addEventListener('click', runL1L2Verify);
        document.getElementById('btn-send-to-gen').addEventListener('click', () => {
          document.getElementById('gen-delta').value = document.getElementById('v-delta').textContent;
          switchModule(5);
          showToast('L2 нәтижесі мен SHA-256 декларацияға көшірілді');
        });
        document.getElementById('sim-delta-slider').addEventListener('input', updateSimSlider);

        document.querySelectorAll('#interp-cases button').forEach(btn => {
          btn.addEventListener('click', () => selectInterpCase(btn.dataset.case));
        });
        document.getElementById('n-slider').addEventListener('input', updateNSlider);

        ['gen-author', 'gen-dataset', 'gen-model', 'gen-delta', 'gen-faults'].forEach(id => {
          document.getElementById(id).addEventListener('input', updateDocPreview);
        });
        document.querySelectorAll('.zhott-chk').forEach(chk => chk.addEventListener('change', updateDocPreview));
        document.getElementById('btn-copy-doc').addEventListener('click', copyDocText);
        document.getElementById('btn-download-doc').addEventListener('click', downloadDocTxt);
        document.getElementById('btn-print-doc').addEventListener('click', () => window.print());

        document.getElementById('tour-prev').addEventListener('click', () => {
          if (state.activeMod > 1) switchModule(state.activeMod - 1);
        });
        document.getElementById('tour-next').addEventListener('click', () => {
          switchModule(state.activeMod < 5 ? state.activeMod + 1 : 1);
        });

        document.querySelectorAll('#lang-switch button').forEach(btn => {
          btn.addEventListener('click', () => setLang(btn.dataset.lang, false));
        });

        document.querySelectorAll('#obs-mode-switch button').forEach(btn => {
          btn.addEventListener('click', () => {
            state.obsMode = btn.dataset.obsmode;
            document.querySelectorAll('#obs-mode-switch button').forEach(b => b.classList.toggle('active', b === btn));
            if (conveyorSubGroup && towersSubGroup) {
              conveyorSubGroup.visible = state.obsMode === 'conveyor';
              towersSubGroup.visible = state.obsMode === 'towers';
            }
            targetLookAt.set(0, 0, 0);
            targetSpherical = state.obsMode === 'towers'
              ? { theta: 0.42, phi: 1.08, radius: 13.4 }
              : { theta: 0.58, phi: 1.02, radius: 13.2 };
            state.autoRotate = true;
            updateAutoRotateBtn();
            document.getElementById('hud-badge').innerHTML =
              '<span class="w-2 h-2 rounded-full animate-pulse" style="background: var(--accent-ok);"></span>' +
              (state.obsMode === 'towers' ? '3D Шыны Мұнаралар · 7 жүргізу' : '3D Лазерлік Конвейер · 462 дерек');
          });
        });

        document.querySelectorAll('#facts-strip [data-fact-mod]').forEach(card => {
          card.addEventListener('click', () => switchModule(parseInt(card.dataset.factMod, 10)));
        });

        document.querySelectorAll('#tour-dots .tour-dot').forEach(dot => {
          dot.addEventListener('click', () => switchModule(parseInt(dot.dataset.dot, 10)));
        });

        const kbdModal = document.getElementById('kbd-modal');
        const toggleKbd = (force) => kbdModal.classList.toggle('hidden', force === undefined ? !kbdModal.classList.contains('hidden') : !force);
        document.getElementById('btn-kbd-help').addEventListener('click', () => toggleKbd(true));
        document.getElementById('btn-kbd-close').addEventListener('click', () => toggleKbd(false));
        kbdModal.addEventListener('click', (e) => { if (e.target === kbdModal) toggleKbd(false); });

        window.addEventListener('keydown', (e) => {
          const tag = (e.target && e.target.tagName) || '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
          if (e.key === 'Escape') {
            if (!kbdModal.classList.contains('hidden')) toggleKbd(false);
            return;
          }
          if (e.key === 'ArrowRight' || e.key === 'PageDown') {
            e.preventDefault();
            switchModule(state.activeMod < 5 ? state.activeMod + 1 : 1);
          } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
            e.preventDefault();
            if (state.activeMod > 1) switchModule(state.activeMod - 1);
          } else if (e.key >= '1' && e.key <= '5') {
            switchModule(parseInt(e.key, 10));
          } else if (e.key === 'f' || e.key === 'F') {
            document.getElementById('btn-fullscreen').click();
          } else if (e.key === 'l' || e.key === 'L') {
            setLang(state.lang === 'kk' ? 'ru' : 'kk', false);
          } else if (e.key === 't' || e.key === 'T') {
            toggleTheme();
          } else if (e.key === '?') {
            toggleKbd();
          }
        });
      }

      function renderMyths() {
        const grid = document.getElementById('myth-cards-grid');
        if (!grid) return;
        grid.innerHTML = '';
        mythCards().forEach((m, idx) => {
          const card = document.createElement('button');
          card.className = 'solid-card rounded-2xl p-4 text-left space-y-2 transition-all hover:scale-[1.01]';
          card.dataset.open = '0';
          card.innerHTML = `
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md" style="background:var(--accent-err-bg);color:var(--accent-err)">${state.lang === 'ru' ? 'МИФ' : 'МИФ'} #${idx + 1}</span>
              <span class="text-[10px] font-bold" style="color:var(--ink-muted)">${state.lang === 'ru' ? 'Нажмите ↻' : 'Шертіп ашыңыз ↻'}</span>
            </div>
            <div class="text-xs font-bold leading-snug">${m.myth.replace(/^МИФ #\d+:\s*/, '')}</div>
            <div class="myth-truth hidden text-xs leading-relaxed pt-2 border-t" style="border-color:var(--border); color:var(--accent-ok)">${m.truth}</div>`;
          card.addEventListener('click', () => {
            const open = card.dataset.open === '1';
            card.dataset.open = open ? '0' : '1';
            card.querySelector('.myth-truth').classList.toggle('hidden', open);
          });
          grid.appendChild(card);
        });
      }

      let teamActive = 0;
      function renderTeam(activeIdx) {
        teamActive = activeIdx;
        const chips = document.getElementById('team-chips');
        if (!chips) return;
        chips.innerHTML = '';
        TEAM_MEMBERS.forEach((tm, idx) => {
          const b = document.createElement('button');
          b.className = 'sub-pill px-3 py-1.5 rounded-xl text-xs font-bold' + (idx === activeIdx ? ' active' : '');
          b.textContent = tm.name;
          b.addEventListener('click', () => renderTeam(idx));
          chips.appendChild(b);
        });
        const cur = TEAM_MEMBERS[activeIdx];
        document.getElementById('team-sp-name').textContent = cur.name;
        document.getElementById('team-sp-role').textContent = cur.role;
        document.getElementById('team-sp-desc').textContent = fill(cur.desc);
        document.getElementById('team-sp-sec').textContent = cur.sec;
      }

      // Көпір: survey.js осы объект арқылы платформамен сөйлеседі
      window.ZHOTT = window.ZHOTT || {};
      Object.assign(window.ZHOTT, {
        state, tr, showToast, computeSHA256,
        onSurvey() {
          try {
            const g = (id, v) => { const el = document.getElementById(id); if (el && v != null) el.textContent = v; };
            const v = sv();
            g('fact4-n', 'n = ' + v.n);
            g('fact4-alpha', 'α = ' + v.alpha);
            applyLangTexts();
            renderQuiz(); renderMyths(); renderTeam(teamActive);
          } catch (e) { console.warn(e); }
        }
      });
      function applyLangTexts() {
        document.querySelectorAll('[data-i18n]').forEach(el => {
          const k = el.getAttribute('data-i18n');
          if (k && tr(k) !== undefined) el.textContent = tr(k);
        });
        try { refreshModuleText(state.activeMod); } catch (e) {}
      }

      window.addEventListener('DOMContentLoaded', () => {
        try {
          if (localStorage.getItem('zhott_light') === '1') toggleTheme();
          const savedLang = localStorage.getItem('zhott_lang');
          const hash = (location.hash || '').toLowerCase();
          if (/(^|[#&=])ru\b/.test(hash)) state.lang = 'ru';
          else if (/(^|[#&=])(kz|kk)\b/.test(hash)) state.lang = 'kk';
          else if (savedLang === 'ru' || savedLang === 'kk') state.lang = savedLang;
        } catch (e) {}
        bindUI();
        renderAnomalyList();
        selectAnomaly(0, false);
        updateSimSlider();
        renderQuiz();
        renderMyths();
        renderTeam(0);
        updateDocPreview();
        applyLang(true);
        init3D();
        if (window.SurveyStudio) window.SurveyStudio.init();
      });
    })();
  