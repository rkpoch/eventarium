/* просьбы и вопросы к Брифику: понять текст, поменять проект, ответить по делу */
(() => {
  const { S, D, money, cap, low, P, ACT, gv, plural, guestsTxt } = EV;
  const UNDO = ['Вернуть как было'];
  /* через агентство подрядчикам пишет оно: следующий шаг не заявки, а само агентство */
  const byAg = () => !S.sentAt && !S.past && S.brief.how === 'agency', myAg = () => EV.agencyList().filter((x) => (S.agency || {})[x.id]), seenAg = () => { const L = EV.agencyList(), on = L.filter((x) => !EV.hidden(`agency/${x.id}`)); return on.length ? on : L; }, lowAg = () => [...seenAg()].sort((x, y) => x.fee - y.fee)[0];
  EV.nextLine = () => {
    const G = EV.agNow(); if (G) return EV.dealsDone() ? `Договор с агентством «${G.name}» подписан, подрядчиков дальше ведёт оно.` : `Дальше договор с агентством «${G.name}»: обсудите его в переписке.`;
    if (!byAg()) return dayLine();
    const L = myAg(), x = L.find((y) => Date.now() - S.agency[y.id] > 6000);
    return x ? `Агентство «${x.name}» ответило. Договоритесь о созвоне и обсудите договор.` : L.length ? `Смета у агентства «${L[0].name}», ответ придёт в «Сообщения».` : 'Выберите агентство и отправьте ему смету: оно увидит всё подобранное, а подрядчиков и договоры возьмёт на себя.';
  };
  const nx = () => EV.nextLine(EV.nextStep()), nxC = () => (EV.agNow() ? { c: ['Напиши агентству'] } : byAg() && !myAg().length ? { c: ['Покажи агентства'] } : {});

  /* ---------------- разбор текста ---------------- */
  /* « слова через один пробел »: так границы слов видны и в русском */
  const norm = (s) => ` ${String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim()} `;
  const WHAT = [
    ['venue', / (?:площадк|площадок |усадьб|усадеб |зал |зала |зале |залы |место |места |ресторан|лофт |аренд)/],
    ['catering', / (?:кейтеринг|кухн|меню |еда |еды |еду |еде |едой |питани|повар|банкет |банкета |банкету |дегустац)/],
    ['host', / (?:ведущ|тамад)/], ['photo', / (?:фотограф(?!и)|фотосъемк)/], ['video', / (?:видео|клип|ролик)/],
    ['music', / (?:музык|дуэт|вокал|кавер|саксофон)/], ['coord', / (?:координатор|распорядител)/],
    ['decor', / (?:декор|флорист|цветы |цветов |цветами |цветочн)/], ['concept', / (?:стил[ьяею]|концепц|оформлен)/],
    ['tech', / (?:звук|звуком |свет |света |светом |техник|прокат|колонк|микрофон)/],
  ];
  /* DJ стоит на месте музыкантов: тогда «диджей» и «музыка» значат одно и то же */
  const DJQ = / (?:dj|дидже[а-я]*) /, isDJ = (id) => /^DJ/.test((EV.member('music', id) || {}).name || '');
  const djNow = EV.djNow = () => { const r = S.b && S.b.team.roles.music; return !!r && isDJ(r.pick); };
  /* о чём речь: решает слово, которое стоит раньше */
  function whatIs(T) {
    let best = null, at = 1e9;
    WHAT.forEach(([id, re]) => { const i = T.search(re); if (i >= 0 && i < at) { at = i; best = id; } });
    if (djNow()) { const i = T.search(DJQ); if (i >= 0 && i < at) best = 'music'; }
    return best || (/ (?:фото|съемк)/.test(T) ? 'photo' : null);
  }
  const QW = /^ (?:(?:а|и|ну|скажи|скажите|подскажи|подскажите) )*(?:как|какой|какая|какое|какие|каким|какую|кто|кого|кому|где|куда|откуда|когда|почему|зачем|сколько|почем|чем|что(?! то | нибудь )|во сколько|до скольки|до какого|на сколько|с какого|у кого) /;
  const isQ = (T, raw) => /\?\s*$/.test(raw) || (QW.test(T) && !/^ как можно /.test(T)) || / (?:есть|можно|надо|нужен|нужна|нужно|нужны|стоит|должн[а-я]*|должен|обязательно|входит|входят|будет|будут|хватит|успе(?:ем|ет|ют)|смо(?:жет|гут|жем)|получится) ли /.test(T);
  EV.normT = norm; EV.whatIs = whatIs; EV.isAsk = isQ; EV.named = (T, raw, w) => named(T, raw, w); EV.datOf = (k) => (RN[k] || RN.venue).dat;
  const team = (w) => ['host', 'photo', 'video', 'music', 'coord'].includes(w);

  /* опечатки живого человека: «скока стоит фатограф», «поминяй ведушего». Правим только то, что узнаётся однозначно */
  const SLIP = {}; 'скока скоко скок сколка сколко скалько сколька:сколько|щас ща счас:сейчас|чо че шо што:что|спс спасиб пасиб пасибо спасиба:спасибо|нада:надо|можна:можно|плиз плз пж пжл пожалуста пожалуйсто пажалуйста пожалста:пожалуйста|тока токо:только|ваще вобще воще:вообще|када кагда:когда|тыщ тыща тыщи:тысяч|лям:миллион|ляма:миллиона|лямов:миллионов|гастей госей гостй:гостей|здрасте здрасьте здрасти здраствуйте:здравствуйте|дарого дорага дораго:дорого|напеши напишы напши нопиши:напиши|фсем:всем|фсех:всех|отпрвь отправ отправте атправь:отправь|свабоден сободен свобден свободин:свободен|свабодна сабодна сободна:свободна|свабодны сободны:свободны|ведущева видущева:ведущего|ктосвободен:кто свободен|даступность доступнасть доступнось:доступность|дабавь дабав добав добвь добавьь:добавь|дабавьте добавте дабавте:добавьте|плотье палатье платте платьэ:платье|расхот росход:расход'.split('|').forEach((x) => { const [a, b] = x.split(':'); a.split(' ').forEach((i) => { SLIP[i] = b; }); });
  const SLIPRE = [[/^катеринг/, 'кейтеринг'], [/^св(?:од[ьъ]?|адъ?)б/, 'свадьб'], [/^сват[ьъ]?б/, 'свадьб'], [/^п[ао]м[еи]ня(?=[йтеюл])/, 'поменя'], [/^(п[оа])?д[еи]ш[еоэ]в(?:ле|ли|ше|лее)$/, '$1дешевле'], [/^музик/, 'музык'], [/^програм(?=[^м]|$)/, 'программ'], [/^ди?д?дже[ийяюе][а-я]*/, 'DJ'], [/^(?:видущ|ведуш|видуш|вядущ|ведищ|вудущ)/, 'ведущ'], [/^убири(?=те$|$)/, 'убери'], [/^мил(?:и|ь|ль|л)[ое]н/, 'миллион'], [/^(?:к[ао]л[ьъ]?ц)(?=[аеоы])/, 'кольц'], [/^к[ао]с[тц]ь?[юу]м/, 'костюм']];
  const STEMS = ['площадк', 'фотограф', 'видеограф', 'декоратор', 'кейтеринг', 'координатор', 'ресторан', 'автобус', 'человек', 'бюджет', 'сентябр', 'октябр', 'декабр', 'феврал', 'август'];
  /* одна правка: пропущенная, лишняя или чужая буква, две соседние местами */
  const near1 = (a, b) => { const d = a.length - b.length; let i = 0; while (i < a.length && a[i] === b[i]) i += 1; return !d ? a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) : d > 0 ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1); };
  const stem = (x) => { if (x.length < 6 || STEMS.some((r) => x.includes(r)) || /^(?:площад|человеч|ресторат)/.test(x)) return x; for (const r of STEMS) for (const n of [r.length, r.length - 1, r.length + 1]) if (x.length >= n && near1(x.slice(0, n), r)) return r + x.slice(n); return x; };
  const mend = (w) => { const x = w.toLowerCase().replace(/ё/g, 'е'), re = SLIPRE.find(([r]) => r.test(x)), y = SLIP[x] || (re ? x.replace(re[0], (m, a) => re[1].replace('$1', a ? 'по' : '')) : stem(x)); return y === x ? w : w[0] === w[0].toLowerCase() ? y : cap(y); };
  /* «привет, платье 80 000», «Брифик, сколько выходит?»: приветствие и обращение к просьбе не относятся. Одно «привет» остаётся как есть */
  const HI = '(?:привет(?:ик[а-яё]*|ствую)?|здра(?:вст|ст|сь|ств)[а-яё]*|хай(?!\\s*[-–]?\\s*тек)|салют(?=\\s*(?:[,.!]|$|брифик))|добр(?:ый|ое|ого|ой)\\s+(?:день|вечер|утро|дня|вечера|утра|ночи|времени\\s+суток))(?![а-яё])';
  const HIRAW = new RegExp(`^\\s*(?:${HI}[\\s,.!)]*(?:(?:брифик|всем|вам|тебе|еще\\s+раз|снова)(?![а-яё])[\\s,.!)]*)*|брифик\\s*[,.!]\\s*)+`, 'i');
  const HELLO = new RegExp(`^ (?:брифик )?(?:${HI} (?:(?:брифик|всем|вам|тебе|еще раз|снова) )*)+$`), CALLME = /^ (?:(?:а|ну|эй|алло|ау|брифик|ты|вы|еще|сейчас) )*(?:на связи|тут|здесь|в сети|онлайн|рядом|эй|алло|ау|брифик) $/;
  /* «бюджет 400», «уложись в 300», «увеличь бюджет на 50»: тысячи вслух не договаривают. Дописываем их только там, где число точно о деньгах */
  const CASH = '(\\d{1,4}(?:[.,]\\d)?)(?![\\d.,]*\\d|\\s*(?:[-–—]\\s*\\d|до\\s+\\d|тыс|тыщ|млн|милл|лям|₽|руб|р(?![а-яё])|[кk](?!\\s+[а-яё]|[а-яё])|гост|чел|перс|%|проц|час|мин|дн|ден|недел|месяц|раз|шт|стол|год|лет|январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр))' +
    /* дальше идёт конец фразы, знак или служебное слово: «20 км», «3 зала» и «400 евро» сюда не попадают */
    '(?=\\s*(?:$|[-–—,.!?;:()«»"]|(?:и|а|но|на|за|с|со|в|во|от|к|из|у|или|либо|не|если|то|это|чтобы?|мы|нам|мне|нас|всего|вместе|вс[её]|максимум|пожалуйста|итого|хватит|будет|есть|можно|нужно|надо|думаю|наверное|примерно|сейчас|теперь|уже|ещ[её]|наш|общий|бюджет|найд[а-яё]*|быва[а-яё]*|покаж[а-яё]*|подбер[а-яё]*|постав[а-яё]*|сдела[а-яё]*)(?![а-яё])))';
  const UPDOWN = '(?:увелич|подним|подня|добав|прибав|накин|расшир|уменьш|сниз|сократ|убав|урез|пониз)[а-яё]*', EACH = 'на\\s+(?:одного\\s+)?(?:человека|гостя|персону|каждого)';
  const THOU = [`(бюджет[а-яё]*(?:[\\s:=,–—-]+(?:у\\s+нас|${EACH}|${UPDOWN}|наш|мой|общий|теперь|сейчас|будет|пусть|поставь(?:те)?|сделай(?:те)?|около|примерно|где-?\\s?то|в\\s+районе|от\\s+\\d+|до|в|на|не\\s+(?:больше|более|выше)|максимум|всего|только|порядка|есть|станет|стал|это))*[\\s:=–—-]+(?:\\d+\\s*[-–—]\\s*)?)${CASH}`, `((?:улож|впиш|впис|влез)[а-яё]*\\s+(?:(?:нас|нам|мне|бы|вс[её]|смету|это)\\s+)*(?:в|до)\\s+|в\\s+пределах\\s+|(?:не\\s+дороже|дешевле)(?:,?\\s+(?:чем|за|до))*\\s+)${CASH}`, `((?:^|\\s)(?:в|до)\\s+)(\\d{3,4}|\\d[.,]\\d)(?=\\s+(?:(?:мы|нам|бы|точно|можно)\\s+)*(?:улож|уклад|впиш|впис|влез))`, `(^|\\s)(\\d{1,4}(?:[.,]\\d)?)(?=\\s+(?:к\\s+|с\\s+|из\\s+|от\\s+|наш\\s+|общий\\s+)?бюджет)`].map((x) => new RegExp(x, 'gi'));
  /* «ведущий до 50»: предел цены одного. Меньше 25 бывает и временем, и числом людей */
  const UPTOHIM = new RegExp(`((?:ведущ|тамад|фотограф|видео|дидже|dj|музык|декор|оформ|флорист|координатор)[а-яё]*\\s+(?:до|за|не\\s+(?:больше|выше)|максимум|около|примерно)\\s+)${CASH}`, 'gi');
  const MOST = /^\s*((?:(?:ну|а|и|давай(?:те)?|можно|нам|мне|нужно|надо|чтобы|было|пусть|будет|лучше|где-то|примерно)\s+)*(?:максимум|потолок|не\s+(?:больше|более|выше)|до)\s+)(\d{3,4})[\s.!]*$/i;
  /* «бюджет четыреста»: сотни словами. Составное число («триста пятьдесят две тысячи») целиком читает digit */
  const HUNDW = /(^|[^а-яё])(сто|двести|триста|четыреста|пятьсот|шестьсот|семьсот|восемьсот|девятьсот)(?:\s+(двадцать|тридцать|сорок|пятьдесят|шестьдесят|семьдесят|восемьдесят|девяносто))?(?![а-яё]|\s+(?:одн|дв[аеу]|тр[иы]|четыр|пят|шест|сем|вос|дев|дес|сор))/gi;
  const thou = (s0) => {
    const s = /бюджет|улож|уклад|впиш|влез|максимум|потолок/i.test(s0) ? s0.replace(HUNDW, (y, a, h, d) => a + (NUMO[h.toLowerCase()] + (d ? NUMO[d.toLowerCase()] : 0))) : s0;
    const few = new RegExp(EACH, 'i').test(s) || / (?:не дороже|дешевле) /i.test(` ${s} `), step = new RegExp(UPDOWN, 'i').test(s) && !/\sдо\s+\d/i.test(s), m = MOST.exec(s), near = m && S.b && !S.past ? m[2] * 1e3 / (EV.budgetOf() || EV.total()) : 0;
    /* «максимум 350» бывает и о гостях: о деньгах это, только если число похоже на нынешний бюджет */
    const x = near > .4 && near < 3 && m[2] > S.brief.guests * 2 ? `бюджет до ${m[2]}` : s;
    return THOU.reduce((t, re) => t.replace(re, (y, a, n) => { const v = +n.replace(',', '.'); return `${a}${n}${v > (few ? 999 : 4999) ? '' : v < 20 && !few && !step ? ' млн' : ' тысяч'}`; }), x).replace(UPTOHIM, (y, a, n) => (+n < 25 || +n > 999 ? y : `${y} тысяч`));
  };
  EV.unslip = (raw) => {
    const s0 = String(raw), s1 = s0.replace(HIRAW, ''), s = /[а-яёa-z0-9]/i.test(s1) ? s1 : s0, t = s.replace(/(^|[\s,.!?])(?:(?:блин|млин|капец|пипец|бля|блять|блядь)(?=[\s,.!?]|$)[\s,.!]*)+/gi, '$1').replace(/^\s*(?:короче|э+м+)[\s,]+/i, '').replace(/[\s,]+$/, '');
    return newDay(thou((/[а-яёa-z0-9]/i.test(t) ? t : s).replace(/[а-яё]+/gi, mend)));
  };
  /* грубое слово: ни в пожелания подрядчикам, ни в письма оно не идёт */
  const RUDEW = /^(?:туп(?:ой|ая|ые|ого|ица|ицы|ите|ишь)|дур(?:а|ы|ак|аки|ень)|идиот(?:ы|ка|ов)?|(?:дебил|кретин|придур|бестолоч|муда|сволоч|ублюд|говн|дерьм|жоп|фигн)[а-я]*|коз(?:ел|лы|лина|лины)|урод(?:ы|ов)?|сук[аи]|твар[ьи]|мраз[ьи]|бля(?:[дт][а-я]*)?|(?:на|по|ни)?хер(?:а|н[а-я]*|ов[а-я]*)?|(?:на|по|ни)хрен[а-я]*|хрень|хренов(?:о|ый|ая|ые)|(?:на|по|о)?ху[йеяию][а-я]*|хули|[а-я]*пизд[а-я]*|(?:за|вы|у|на|от|до|долбо)?еб[аунлоие][а-я]*|лох(?:и|отрон[а-я]*)?|отвали(?:те)?|отстань(?:те)?|заткнись|заткнитесь)$/;
  const RUDEP = / (?:иди|идите|пошел|пошла|пошли) (?:ты |вы )?(?:нафиг|лесом|на (?:хер|хрен|фиг|х|три буквы)|к черту|в (?:жопу|баню|задницу)) | (?:вы|ты) (?:меня |нас |уже )*(?:достал[а-я]*|бесишь|бесите|задолбал[а-я]*) | издева(?:ешься|етесь) | что за (?:бред|чушь|ерунда|фигня) /;
  const isRude = EV.isRude = (s) => { const T = norm(s || ''); return RUDEP.test(T) || T.trim().split(' ').some((x) => RUDEW.test(x)); };
  EV.NOSEND = 'Такое не отправлю. Скажите иначе, и я передам.';

  /* что изменилось в брифе. «Ещё 10 гостей» — прибавка, вопрос о цене бюджет не трогает */
  const ROOM = / (?:вместим|вмеща|вместит|вместят|вместится|поместимся|помест|помещаемся|помещается|влез)[а-я]* (?!(?:в|по) (?:наш |этот |мой |такой )?бюджет)/;
  const AWAY = '(?:не (?:прий?д|прие|смог|сможе|будет|явят|появ)|отка[жз]|отпал|отпад|отвал)[а-я]*', GONE = new RegExp(` (\\d{1,3}) (?:(?:из )?(?:гост|чел)[а-я]* (?:[а-я]+ ){0,2}?)?${AWAY} | ${AWAY} (?:[а-я]+ )?(\\d{1,3}) (?:гост|чел)`);
  /* числа словами в любом падеже: «на двух человек больше», «убери одного гостя». «Двое» это люди, если не сказано, что официанты */
  const nums = (s) => Object.fromEntries(s.split(/ (?=\d)/).flatMap((x) => { const [n, ...L] = x.split(' '); return L.map((y) => [y, +n]); }));
  const NUMW = nums('1 один одна одного одну одной 2 два две двух пара пару 3 три трех 4 четыре четырех 5 пять пяти 6 шесть шести 7 семь семи 8 восемь восьми 9 девять девяти 10 десять десяти десяток 12 двенадцать двенадцати 15 пятнадцать пятнадцати 20 двадцать двадцати 30 тридцать тридцати 40 сорок сорока 50 пятьдесят 60 шестьдесят 70 семьдесят 80 восемьдесят 90 девяносто 100 сто');
  const CREWN = nums('2 двое двоих 3 трое троих 4 четверо четверых 5 пятеро пятерых 6 шестеро шестерых 7 семеро семерых'), WHOM = /^(?:гост|чел|дет|ребят|официант|фотограф|видеограф|ведущ|музыкант|повар|бармен|оператор|водител|помощник|подрядчик|артист|диджей)/;
  const inNum = (T) => T.replace(/ ([а-я]+)(?= (\S*))/g, (m, x, next) => (NUMW[x] ? ` ${NUMW[x]}` : CREWN[x] ? ` ${CREWN[x]}${WHOM.test(next) ? '' : ' чел'}` : m)).replace(/ ([2-9]0) ([1-9])(?= )/g, (m, a, b) => ` ${+a + +b}`);
  /* на эти вопросы отвечают и просто числом: «25», «пусть будет 600» */
  const ASKG = 'Сколько гостей будет?', ASKB = 'Какой бюджет поставить';
  function justNum(raw, N) {
    const m = /^ (?:[а-я]+ ){0,3}(\d[\d ]*)$/.exec(N), said = m ? EV.saidTxt() : '', f = /(\d+)[.,](\d)(?!\d)/.exec(raw), v = m && (f ? +`${f[1]}.${f[2]}` : +m[1].replace(/ /g, ''));
    if (said.startsWith(ASKG) || said.startsWith('Сейчас считаем на ') || (/^Учёл: \d+ гост/.test(said) && /^ (?:нет|ой|точнее|вернее|лучше) /.test(N))) return f || v > 999 ? {} : { guests: v };
    const sum = v < 20 ? v * 1e6 : v < 5000 ? v * 1e3 : v; return said.startsWith(ASKB) && sum >= 5e4 ? { bmode: 'total', budget: sum } : {};
  }
  /* «5 гостей вегетарианцы», «3 гостя на колясках»: речь о части гостей, число в брифе прежнее */
  /* «бабушка не придёт», «придёт ещё тётя»: число людей видно из слов. «Родители не приедут», «Катя не придёт»: не видно, поэтому спрашиваем */
  const RODN = '(?:бабушка|бабуля|дедушка|дед|тет(?:я|ка)|дядя|брат|сестр(?:а|енка)|друг|подру(?:га|жка)|мама|папа|свекр(?:овь)?|теща|тесть|коллега|сосед(?:ка)?|крестн(?:ая|ый)|племянни(?:к|ца)|кузен|кузина|внук|внучка)',
    TOCOME = '(?:прий?д|прие|прилет)(?:ет|ут|дет|дут)', NOCOME = `(?:отказ[а-я]*|не ${TOCOME}|не смо(?:жет|гут|г|гла|гли)(?: (?:прийти|придти|приехать|прилететь|быть))?)`,
    KOUT = new RegExp(` ${RODN} (?:[а-я]+ ){0,2}?${NOCOME} (?=$|на |к |потому |из за |заболе)`), KIN2 = new RegExp(` ${RODN} (?:[а-я]+ ){0,2}?(?:тоже|все таки|все же) ${TOCOME} | (?:${TOCOME}|будет) еще (?:и |моя |мой |наша? )?${RODN} | еще (?:и |моя |мой |наша? )?${RODN} (?:[а-я]+ )?${TOCOME} `),
    kin = (T) => { const m = KOUT.exec(T) || KIN2.exec(T); return m ? (KOUT.test(T) ? -1 : 1) * ((m[0].match(new RegExp(` ${RODN}(?= )`, 'g')) || [1]).length + (/ с (?:женой|мужем|девушкой|парнем|супруг[а-я]*) /.test(m[0]) ? 1 : 0)) : 0; };
  const FEWG = / (?:у|среди|из) (?:(?!нас |меня )[а-я]+ )?\d{1,3} (?:гост|чел)| \d{1,3} гостям | для \d{1,3} (?:гост|чел)[а-я]* (?:нуж|понадоб)| \d{1,3} (?:гост|чел)[а-я]* (?:[а-я]+ ){0,2}?(?:не (?!счит|бол|мен)[а-я]+|вегет|веган|постя|халял|кошер|аллерг|диабет|инвалид|пожил|на (?:сво[а-я]+ )?(?:коляск|костыл|машин|авто|такси|поезд|самолет)|со? (?:дет|ребен|малыш|собак)|из друг|из за|издалека|иногород|иностран|ночу|остан|опозда)| гост[а-я]* \d{1,3} (?:дет|ребен|малыш|вегет|веган)/;
  const PHONE = /(?:\+7|(?<!\d)8)[\s\u00A0(-]*\d{3}[\s\u00A0)-]*\d{3}[\s\u00A0-]*\d{2}[\s\u00A0-]*\d{2}(?!\d)/g;
  EV.got = (raw) => {
    raw = String(raw).replace(PHONE, ' ').replace(/(?:сним(?:и|ите|ем)|убер(?:и|ите|ем)|отним(?:и|ите)|вычт(?:и|ите)|минус)\s+(.*?\d.*?)\s+(?:с|из|от)\s+бюджета/i, 'уменьши бюджет на $1');
    raw = raw.replace(/(^|\s)\+\s*(?=\d)/g, '$1плюс ').replace(/(\d)\.(?=\s|$)/g, '$1!').replace(/(^|\s)нас стало(?=\s)/gi, '$1нас будет');
    /* «увеличь бюджет на 100000», «плюс 50000 к бюджету»: это рубли, даже если так не написали */
    if (/бюджет/i.test(raw)) raw = raw.replace(/(^|[^\d.,])(\d{1,3}(?:[ \u00A0]\d{3})+|\d{5,7})(?![\d.,]*\d|\s\d{3}(?!\d)|\s*(?:тыс|тыщ|млн|милл|лям|₽|руб|р(?![а-яё])|[кk](?!\s+[а-яё]|[а-яё])|гост|чел|перс))/gi, '$1$2 рублей');
    /* «вернёмся к лету», «давай ближе к осени»: это время года */
    if (!/\?/.test(raw) && /(?:^|\s)(?:верн|перен|сдвин|передвин|ближе|давай|лучше)/i.test(raw)) raw = raw.replace(/(^|\s)к (лету|осени|зиме|весне)(?![а-яё])/gi, (m, a, x) => `${a}на ${{ л: 'лето', о: 'осень', з: 'зиму', в: 'весну' }[x[0].toLowerCase()]}`);
    const T = norm(raw), N = inNum(T), n = S.brief.guests, g = { ...EV.read(raw), ...justNum(raw, N) }; ['type', 'need', 'needAsk', 'have'].forEach((k) => delete g[k]);
    /* «нас на пять больше»: речь о людях, хотя слова «гостей» нет */
    const less = / (?:меньше|минус|убер[а-я]*|убра[а-я]*|убав[а-я]*|сократ[а-я]*|уменьш[а-я]*) /.test(T) ? -1 : 1, men = / (?:гост|чел)/.test(N) || (/ нас /.test(T) && !/ (?:у|для|от|без|за) нас | (?:бюджет|смет|тысяч|тыс|руб|цен|стоит|дорож|дешев|час|стол|стул)/.test(T));
    const a = !/ (?:вегет|веган|постя|халял|кошер|аллерг|диабет|инвалид|коляск)/.test(T) && / (?:еще|плюс|добав[а-я]*|минус|убер[а-я]*|убра[а-я]*|убав[а-я]*) (\d{1,3}) (?:гост|чел)/.exec(N), b = men && (/ на (\d{1,3}) (?:гост[а-я]* |чел[а-я]* )?(?:больше|меньше) /.exec(N) || / (?:больше|меньше|(?:увелич|прибав|сократ|уменьш)[а-я]*(?: [а-я]+){0,3}?) на (\d{1,3}) (?:гост|чел|$)/.exec(N));
    /* «ещё двое не придут» — убавилось; после отправки «двое отказались» это о подрядчиках */
    const c = !(S.sentAt && / отка[жз]/.test(T) && !/ (?:гост|чел)/.test(T)) && GONE.exec(N);
    /* «нас не 60, а 75» */
    const zed = / (?:не|вместо) (\d{1,4}) (?:(?:гост|чел)[а-я]* )?а? ?(\d{1,4}) /, z0 = zed.exec(T), z1 = zed.exec(N), z = z0 && (+z0[1] === n || / (?:нас|гост|чел)/.test(T)) ? z0 : z1 && +z1[1] === n ? z1 : null;
    if (z) g.guests = +z[2]; else if (c) g.guests = n - (c[1] || c[2]); else if (g.guests === undefined && S.brief.guestsKnown && kin(T)) g.guests = n + kin(T); else if (a) g.guests = n + less * a[1]; else if (b) g.guests = n + less * b[1];
    else if (g.guests < n && !/ (?:нас|всего|итого) (?:[а-я]+ )?\d/.test(N) && (FEWG.test(T) || FEWG.test(N) || (g.guests < 5 && n > 9 && T.trim().split(' ').length > 2 && !/ (?:нас|всего|итого|будет|теперь|сдела[а-я]*|постав[а-я]*|пусть|измен[а-я]*|поменя[а-я]*|только|посчитай|считай) /.test(T)))) { delete g.guests; delete g.guestsKnown; }
    if (g.guests !== undefined) { g.guests = Math.max(2, g.guests); g.guestsKnown = true; }
    if (g.budget && g.bmode === 'total' && !g.guests && !g.dateMode && !g.city && smallSum(g.budget) && !/ (?:бюджет|смет)/.test(T) && alien(T).length) { delete g.bmode; delete g.budget; }
    if ((g.bmode === 'none' && !/ без (?:бюджет|ограничен)| бюджет[а-я]* /.test(T)) || / (?:за что|почему(?! бы)|откуда|зачем) /.test(T)) { delete g.bmode; delete g.budget; }
    if (!g.city && /Подмосков|област/.test(S.brief.city) && / в (?:самом )?городе? /.test(T)) g.city = 'Москва';
    if (g.city && / (?:сколько|далеко|долго|как) /.test(T) && / (?:от|до|из) москв/.test(T)) delete g.city;
    /* «фотографа только на церемонию»: это пожелание фотографу, а не условие для площадки */
    if (/ (?:фотограф|видеограф|оператор|ведущ|музык|ди?дж|dj|координатор)[а-я]* (?:нуж(?:ен|на|ны) |будет |берем |зовем )?(?:только|лишь) на /.test(T)) delete g.conds;
    if (g.conds) { const c = g.conds.filter((x) => !S.brief.conds.includes(x)); g.fresh = c; g.conds = [...S.brief.conds, ...c]; }
    if (g.dateMode) ['date', 'month', 'year', 'season'].forEach((k) => { if (g[k] === undefined) g[k] = null; });
    return g;
  };

  /* ---------------- варианты по имени ---------------- */
  const cut = (w, man) => (w.length < 4 ? w : w.replace(man ? /(?:ий|ый|ой|ая|а|я|ь|й)$/ : /(?:ые|ый|ий|ая|яя|ое|ов|а|я|ы|и|ь|е)$/, ''));
  const ALIAS = { lipovy: 'липов', prech: 'пречистенк', tower: 'башн', fire: 'сад[а-я]* и ог', cech: 'цех', sous: 'sous', palms: 'ладон', mirra: 'мирр' };
  /* названия, которые бывают обычными словами: верим им, только если ясно, что речь о варианте */
  const PLAIN = ['кадр', 'крыша', 'кирпич', 'парус', 'гранат', 'сосны', 'ветка', 'мята', 'миндаль', 'форма', 'плёнка', 'причал', 'амбар', 'берёзы', 'садовник', 'лира'], RISKY = ['июль', 'ля', 'миг', 'лето', 'свет', 'минута', 'огни', 'полночь', 'соль', 'ваза'];
  const CASE = '(?:ом|ем|ым|им|ой|ей|ий|ый|ия|ию|ием|ии|ого|его|ому|ему|ую|ая|а|я|у|ю|е|и|ы|ь|й)?';
  const NOTNM = '(?!ник(?:ого|ому|ем) )';
  function names() {
    const L = [], put = (k, x) => {
      const q = /«([^»]+)»/.exec(x.name), man = !q && !['venue', 'catering', 'concept', 'agency'].includes(k), one = q ? q[1].toLowerCase() : '';
      const ws = norm(q ? q[1] : x.name).trim().split(' '), by = (w) => (/^\d+$/.test(w) ? `(?:${w} )?` : `${cut(w, man)}${man ? CASE : '[а-яa-z]*'} `);
      const main = man ? by(ws[ws.length - 1]) : ws.map(by).join('');
      L.push({ k, x, re: new RegExp(` ${NOTNM}(?:${main}${ALIAS[x.id] ? `|${ALIAS[x.id]}[а-я]* ` : ''})`), first: man && ws.length > 1 && ws[ws.length - 2] !== 'dj' && new RegExp(` ${NOTNM}${by(ws[ws.length - 2])}`), lvl: RISKY.includes(one) ? 3 : PLAIN.includes(one) ? 2 : 1, len: one.length, near: one && new RegExp(` (?:дуэт|кавер|музык|групп|студи|видео|фото|мастерск|прокат|кейтеринг|ресторан|лофт|площадк)[а-я]* ${cut(one)}[а-я]* `), up: one && new RegExp(`[а-яёa-z0-9,] ${cap(cut(one).replace(/е/g, '[её]'))}[а-яё]*`) });
    };
    EV.allVenues().forEach((x) => put('venue', x)); D.caterers.forEach((x) => put('catering', x)); D.concepts[P().kind].forEach((x) => put('concept', x));
    Object.keys(D.team).forEach((r) => { if (['decor', 'tech'].includes(r) || S.b.team.roles[r]) D.team[r].forEach((x) => put(r, x)); }); EV.agencyList().forEach((x) => put('agency', x));
    if (S.b.team.roles.coord) put('coord', EV.member('coord', S.b.team.roles.coord.pick));
    return L;
  }
  const PICK = / (?:беру|берем|бери|возьм[а-я]*|выбираю|выбираем|выбери|выбрать|утвер[а-я]*|замени[а-я]*|поставь|оставь|оставляем|остаемся) /, SOFT = / (?:хочу|хотим|давай|давайте|верни|вернем|вернись|лучше|подходит|нравится|нрав[а-я]*|пусть|перейдем|согласен|согласна) /;
  const CALL = / (?:телефон|телефона|номер|позвон[а-я]*|контакт[а-я]*|связаться|напиши|написать|дозвон[а-я]*) /;
  const WRITE = / (?:напиши|напишите|написать|спроси|спросите|спросить|передай|передайте|передать|уточни|уточните|уточнить) /;
  const NOPE = / (?:не нравится|не хочу|не хотим|не подходит|не надо|убери|убрать|исключи|вычеркни) /, isIn = (n) => { const r = S.b.team.roles[n.k]; return !!r && !r.off && (r.pick === n.x.id || r.short.includes(n.x.id)); };
  /* подошли и «Свет», и «Светотень»: верно название подлиннее */
  const longest = (l) => l.sort((a, b) => b.len - a.len)[0];
  function named(T0, raw, w) {
    /* «снимать на плёнку» про способ съёмки, а не про студию «Плёнка» */
    const quo = /[«"„“]/.test(raw), T = quo || / (?:замен|помен|смен|обмен)[а-я]* /.test(T0) ? T0 : T0.replace(/ на пленк[уе] /, ' '), sure = PICK.test(T), L = names();
    const hit = (t, sk) => longest(L.filter((n) => {
      if (sk && sk === n) return false;
      if (!n.re.test(t)) return n.first && n.first.test(t) && (w === n.k || sure || CALL.test(T) || WRITE.test(T) || (NOPE.test(T) && isIn(n)));
      return n.lvl === 1 || quo || (n.lvl === 2 && (sure || w === n.k)) || (n.near && n.near.test(T)) || (n.lvl > 1 && n.up && n.up.test(raw));
    }));
    /* «замени Орлова на Миронову», «Миронову вместо Орлова»: берём нового, а не того, кого меняют */
    const m = / (?:замен|помен|смен|обмен)[а-я]* (?:.* )?на (.+)$/.exec(T), to = m && hit(` ${m[1]}`); if (to) return { ...to, to: 1 };
    const old = longest(L.filter((n) => new RegExp(` вместо${n.re.source}`).test(T))); if (old) { const y = hit(T, old); return y ? { ...y, to: 1 } : { ...old, out: 1 }; }
    const n = hit(T); return n && / (?:замен|помен|смен|обмен)[а-я]* /.test(T) ? { ...n, out: 1 } : n;
  }

  /* ---------------- слова про варианты ---------------- */
  const RN = {
    venue: { nom: 'площадка', acc: 'площадку', dat: 'площадке' }, catering: { nom: 'кейтеринг', acc: 'кейтеринг', dat: 'кейтерингу' }, host: { nom: 'ведущий', acc: 'ведущего', dat: 'ведущему', all: 'ведущие' }, photo: { nom: 'фотограф', acc: 'фотографа', dat: 'фотографу', all: 'фотографы' },
    video: { nom: 'видеограф', acc: 'видеографа', dat: 'видеографу', all: 'видеографы' }, get music() { return djNow() ? { nom: 'DJ', acc: 'DJ', dat: 'DJ', all: 'диджеи' } : { nom: 'музыканты', acc: 'музыкантов', dat: 'музыкантам', all: 'музыканты', pl: 1 }; }, coord: { nom: 'координатор', acc: 'координатора', dat: 'координатору', all: 'координаторы' }, decor: { nom: 'декоратор', acc: 'декоратора', dat: 'декоратору', all: 'декораторы' },
    tech: { nom: 'прокат', acc: 'прокат', dat: 'прокату', all: 'прокаты' },
  };
  const pickOf = (k) => { const x = EV.slot(k); return k === 'venue' ? EV.venue(x.pick) : k === 'catering' ? EV.caterer(x.pick) : k === 'concept' ? EV.concept(x.pick) : EV.member(k, x.pick); };
  const nameOf = (k, x) => (k === 'concept' ? `«${x.name}»` : k === 'venue' || k === 'catering' ? `${x.short}` : x.name);
  const priceOf = (k, x) => (k === 'venue' ? `${money(x.price)}` : k === 'catering' ? `${money(EV.perGuest(x))} за гостя` : k === 'concept' ? '' : money(EV.mPrice(x)));
  /* own — в смете кейтеринг от площадки, only — другой она не пускает */
  const own = () => EV.ownFood(EV.ven()), only = () => EV.need('catering') && EV.foodKind(EV.ven()) === 'only';
  const onlyTxt = () => `${EV.ven().short} работает только со своим кейтерингом.`, eatNm = (x) => (x.own ? x.name : `Кейтеринг ${x.short}`);
  const tail = (was) => { const t = EV.total(); return t === was ? `Итог прежний, ${money(t)}.` : `Итог сейчас ${money(t)}.`; };
  /* «368 600 из 370 000 ₽»; дороже бюджета две суммы рядом, без названной суммы только итог */
  /* агентство отмечено — его работа тоже входит в бюджет */
  const withAg = () => !S.sentAt && !EV.agNow() && ['agency', 'both'].includes(S.brief.how), agMax = () => Math.max(...EV.agencyList().map((x) => EV.agencySum(x)));
  const ofTxt = (e) => (!e.budget ? money(e.total) : EV.agNow() && e.total > e.budget ? `${money(e.total)} вместе с агентством, бюджет ${money(e.budget)}` : withAg() ? `${money(e.total)}, вместе с агентством до ${e.left < 0 ? `${money(agMax())}, бюджет` : `${EV.num(agMax())} из`} ${money(e.budget)}` : e.total > e.budget ? `${money(e.total)}, бюджет ${money(e.budget)}` : `${EV.num(e.total)} из ${money(e.budget)}`);
  const why = (k, x) => {
    const a = k === 'concept' ? {} : EV.avail(`${k}/${x.id}`), L = [a.st === 'free' ? a.t : '', ...(k === 'venue' ? EV.whyVenue(x, 5) : k === 'catering' ? EV.whyCater(x, 4) : k === 'concept' ? EV.whyConcept(x) : EV.whyMember(x)).filter((s) => !/^Свобод/.test(s)).slice(0, 4)].filter(Boolean), nm = k === 'venue' ? x.name : nameOf(k, x);
    return { t: L.length ? `${nm}. ${L.join('. ')}.` : `${nm}: ${priceOf(k, x)}.` };
  };
  /* почему вариант сейчас не подходит; пусто — подходит */
  function whyNot(k, x) {
    const g = S.brief.guests;
    if (k === 'venue') {
      const list = { c: ['Показать подходящие площадки'] };
      if (!x.kinds.includes(P().kind)) return { t: `${x.short} такие мероприятия не берёт.`, ...list };
      if (!EV.inPlace(x)) return { t: `${x.short} в другом месте: ${plc(x)}. Вы ищете ${P().ci.prep}.`, ...list };
      if (!EV.inSeason(x)) return { t: `Площадка ${x.short} работает ${EV.seasonTxt(x)}.`, ...list };
      if (x.cap < g) return { t: `${x.short} вмещает до ${x.cap}, а у вас ${guestsTxt(g)}.`, ...list };
      if (EV.busyOnDate(x)) { const f = EV.nearDays(x).sort((p, q) => p - q), more = EV.venuePool().fit.some((v) => !EV.busyOnDate(v)); return { t: `${cap(EV.whenPrep())} площадка ${x.short} уже занята.${f.length ? ` Рядом не заняты ${EV.daysTxt(f)}.` : ''}`, c: [...f.map((d) => `${x.short} на ${EV.dayShort(d)}`), more && 'Показать подходящие площадки'].filter(Boolean) }; }
      return null;
    }
    if (k === 'catering') return x.id === 'own' ? null : only() ? { t: onlyTxt(), c: ['Хочу другой кейтеринг'] } : EV.caterPool().some((c) => c.id === x.id) ? null : { t: `Кейтеринг ${x.short} сюда не выезжает.` };
    if (k === 'concept' || k === 'coord') return null;
    return EV.teamPool(k, true).some((m) => m.id === x.id) ? null : { t: `${x.name} сюда не ${gv(x, ['выезжает', 'выезжает', 'выезжает', 'выезжают'])}. Посмотрите тех, кто работает рядом.` };
  }

  EV.whyNot = whyNot;

  /* ---------------- перемены в проекте ---------------- */
  const put = (x, id) => { if (id !== 'own') x.short = [id, ...x.short.filter((i) => i !== id)].slice(0, Math.max(3, x.short.length)); if (x === S.b.venue) EV.setVenue(id); else { x.pick = id; x.off = false; } if (x === S.b.catering) delete x.want; x.by = 1; };
  const open = (blk, subk) => { S.step = blk; S.b[blk].ok = false; if (subk !== undefined) S.sub = { ...S.sub, [blk]: subk }; };
  const show = (w) => { if (['concept', 'decor'].includes(w)) { S.step = 'concept'; S.sub = { ...S.sub, concept: w }; } else if (w === 'tech') S.step = 'tech'; else { S.step = 'team'; S.sub = { ...S.sub, team: w }; } };

  /* площадка пускает только свой кейтеринг: вместе с другим встаёт площадка, где его пускают */
  function swapFor(x) {
    if (dry && EV.settledIn('venue')) return { t: `${onlyTxt()} Если нужен другой, подберу площадку, где это можно.`, c: ['Хочу другой кейтеринг'] };
    const v0 = EV.ven(), was = EV.total(); EV.put(`catering/${x.id}`); const v = EV.ven();
    /* открыт вопрос «Сменить площадку?»: пока на него не ответили, всё по-прежнему */
    if (v.id === v0.id) return { t: `${v0.short} работает только со своим кейтерингом. Сменить её или оставить, решать вам.` };
    return { t: [`${v0.short} работает только со своим кейтерингом, поэтому поменял и площадку: теперь ${v.short}, ${plc(v)}.`, `Кейтеринг ${x.short}. ${tail(was)}`], c: S.sentAt ? [] : UNDO, ch: 1 };
  }
  const freeFood = () => {
    const lim = EV.limitOf(), L = EV.caterPool().filter((x) => EV.movesOf(x.id)), sum = (x) => EV.sumWith('catering', x.id);
    const x = L.find((y) => !lim || sum(y) <= lim) || [...L].sort((a, b) => sum(a) - sum(b))[0];
    return x ? swapFor(x) : { t: `${onlyTxt()} Других площадок под ваши условия нет, можно снять одно из них.` };
  };

  /* выбрать вариант словами: то же самое, что нажать «Выбрать» */
  /* поставили в смету того, кого скрывали: он снова виден */
  const show1 = (k, x) => { const key = EV.hidKey(k, x.id); if (EV.hidden(key)) EV.unhide(key); };
  function take(k, x) {
    if (k === 'catering' && only() && EV.movesOf(x.id)) return swapFor(x);
    const no = whyNot(k, x); if (no) return no; show1(k, x);
    const was = EV.total(), al = k === 'venue' && !S.sentAt ? EV.alsoOf(x.id) : ''; EV.snap(); const u = S.undo;
    EV.choose(`${k}/${x.id}`, true); S.undo = u;
    const pr = priceOf(k, x);
    return { t: [`${cap(nameOf(k, x))} в смете${pr ? `: ${pr}` : ''}.${k === 'catering' && EV.feeSum() ? ` Сбор площадки ${money(EV.feeSum())} уже в сумме.` : ''} ${tail(was).replace(/\.$/, `${al}.`)}`, ...(EV.avail(EV.hidKey(k, x.id)).st === 'busy' ? [team(k) && k !== 'decor' && k !== 'tech' ? `Но ${EV.whenPrep()} ${gv(x, ['он занят', 'она занята', 'он занят', 'они заняты'])}.` : busyTxt([{ key: EV.hidKey(k, x.id) }])] : [])], c: S.sentAt ? [] : UNDO, ch: 1 };
  }
  /* «Белый берег» на 16 июля: площадка сразу с новой датой */
  function takeOn(x, g) {
    const no = EV.withBrief({ ...S.brief, ...g }, () => whyNot('venue', x)); if (no) return no;
    /* назвали именно эту площадку: она встаёт в смету, даже если дороже бюджета. Остальных пересобираем, только если в новый день кто-то уже занят */
    const was = EV.total(), p0 = picks(), put = () => EV.choose(`venue/${x.id}`, true); EV.snap(); const u = S.undo;
    Object.assign(S.brief, g); show1('venue', x); const al = EV.alsoOf(x.id); put();
    const gone = EV.vendors().some((v) => EV.isGone(v.key)); if (gone) { relist(); if (S.b.venue.pick !== x.id) put(); }
    S.undo = u; S.step = EV.nextStep(); const ask = dayAsk(), full = gone && enough(p0, g);
    return { t: [`Перенёс на ${EV.whenPrep()}, площадка ${x.short} в смете. ${tail(was).replace(/\.$/, `${al}.`)}`, full && full.t, gone ? others(p0, false, full) : '', ask].filter(Boolean), c: [...(full ? [full.c] : []), ...dayChip(ask), ...UNDO], ch: 1 };
  }
  /* «беру», «дальше»: подборка нравится, осталось узнать, кто свободен */
  function accept() {
    const no = EV.inSum('venue') && whyNot('venue', pickOf('venue')); if (no && EV.busyOnDate(pickOf('venue'))) return no;
    return askAll();
  }
  const noSend = () => ({ t: ['Подрядчикам напишет агентство, самим писать не нужно.', myAg().length ? nx() : 'Выберите, какому отправить смету.'], ...(myAg().length ? {} : { go: 'agencies' }), c: ['Организуем сами'] });
  /* стиль меняют картинками, а не названиями */
  const style = () => (P().wed ? { t: 'Открыл картинки: отметьте, что ближе, и подборка обновится.', fn: () => EV.editBrief('look', 'project'), c: [] } : { t: 'Опишите настроение или пришлите референсы: похожие варианты поставлю первыми.', c: [EV.attachChip, EV.moodChip()] });
  function other(w, cheap) {
    const B = S.b, was = EV.total(), k = keyOf(w), lim = EV.limitOf(), least = (L, f) => [...L].sort((a, b) => f(a) - f(b))[0];
    if (w !== 'concept' && idle(k)) return EV.idleSay(k, cheap);
    /* другой: следующий по кругу, сначала те, с кем проект укладывается в бюджет; если таких нет, следующий по цене */
    const next = (L, cur) => {
      const sum = (v) => EV.sumWith(k, v.id), turn = (a) => { const i = a.findIndex((v) => v.id === cur); return [...a.slice(i + 1), ...a.slice(0, Math.max(0, i))]; };
      return (lim && turn(L).find((v) => sum(v) <= lim)) || turn(lim ? [...L].sort((a, b) => sum(a) - sum(b)) : L)[0];
    };
    if (w === 'venue') {
      const L = EV.venuePool().fit, cur = B.venue.pick, n = cheap ? least(L, (v) => EV.totalWith('venue', v.id)) : next(L, cur);
      if (!n || n.id === cur) return { t: cheap ? `Дешевле не получится: с площадкой ${EV.venue(cur).short} всё вместе и так стоит меньше всего.` : 'Других площадок под эти условия нет. Можно снять одно из условий.' };
      const c0 = EV.venue(cur), out = EV.inSum('catering') && EV.foodFor(n) !== 'own', al = EV.alsoOf(n.id), up = !cheap || n.price <= c0.price ? '' : EV.ownFood(c0) && out ? ' Аренда дороже, зато кейтеринг дешевле.' : !EV.ownFood(c0) && out && c0.fee && !n.fee ? ' Аренда дороже, зато нет сбора за кейтеринг.' : '';
      EV.snap(); put(B.venue, n.id); open('venue');
      return { t: `${cheap ? 'Дешевле всего выйдет' : 'Есть ещё'} ${n.short}: ${plc(n)}.${up} ${tail(was).replace(/\.$/, `${al}.`)}`, c: UNDO, ch: 1 };
    }
    if (w === 'catering') {
      if (only()) return { t: `${onlyTxt()} Если нужен другой, подберу площадку, где это можно.`, c: ['Хочу другой кейтеринг'] };
      const L = EV.caterPool(), cur = B.catering.pick, at = EV.foodKind(EV.ven()) === 'both' ? [EV.caterer('own')] : [], n = cheap ? least([...at, ...L], (x) => EV.sumWith('catering', x.id)) : next([...L, ...at], cur), buf = cheap && cur !== 'own' && S.brief.format !== 'Фуршет';
      if (!n || n.id === cur) return { t: !cheap ? 'Другого кейтеринга под эти условия нет.' : `${eatNm(EV.caterer(cur))} и так самый недорогой: ${money(EV.perGuest(EV.caterer(cur)))} за гостя.${buf ? ' Ещё дешевле выйдет фуршет.' : ''}`, c: buf ? ['Фуршет вместо банкета'] : [] };
      EV.snap(); put(B.catering, n.id); open('catering');
      return { t: `Поставил ${low(eatNm(n))}: ${money(EV.perGuest(n))} за гостя.${EV.feeSum() ? ` Сбор площадки ${money(EV.feeSum())} уже в сумме.` : ''} ${tail(was)}`, c: UNDO, ch: 1 };
    }
    if (w === 'concept') return style();
    const x = EV.slotOf(w); if (!x) return none(w);
    const L = EV.teamPool(w), cur = x.pick, n = cheap ? least(L, EV.mPrice) : next(L, cur), m0 = EV.member(w, cur);
    if (!n || n.id === cur) return { t: cheap ? `${m0.name}: дешевле ${w === 'tech' ? 'ничего' : 'никого'} нет, ${money(EV.mPrice(m0))}.` : w === 'coord' ? `Координатор здесь один, ${m0.name}. Можно обойтись без координатора.` : 'Других под эти условия нет.', c: w === 'coord' && !cheap ? ['Без координатора'] : undefined };
    EV.snap(); x.off = false; x.self = false; put(x, n.id); if (w === 'tech') open(w); else open(w === 'decor' ? 'concept' : 'team', w);
    return { t: `Теперь это ${EV.nx(n.name)}: ${money(EV.mPrice(n))}, ${low(EV.plain(EV.mPack(n)))}. ${tail(was)}`, c: UNDO, ch: 1 };
  }
  /* DJ или живая музыка: просят одно, а на этой роли стоит другое */
  function tune(T, cheap) {
    const r = S.b.team.roles.music; if (!r || S.sentAt) return null;
    const L = EV.teamPool('music'), cur = EV.member('music', r.pick), now = !r.off && !r.self && cur, one = (y) => `${EV.nx(y.name)} за ${money(EV.mPrice(y))}`, take2 = (l) => l.slice(0, 2).map((y) => `Беру: ${EV.nx(y.name)}`);
    if (/ жив(?:ая|ую|ой|ые|ых) (?:музык|звук|групп|вокал)/.test(T)) {
      if (now && !isDJ(cur.id)) return { t: `Живая музыка уже есть: ${one(cur)}.` };
      const l = L.filter((y) => !isDJ(y.id)); return l.length ? { t: `Вживую играют: ${list2(l.map(one))}.`, c: take2(l) } : null;
    }
    if (!DJQ.test(T) || / на (?:музык|дуэт|вокал|групп|кавер)/.test(T)) return null;
    const l = L.filter((y) => isDJ(y.id) && y.id !== r.pick), swap = / (?:замен[а-я]*|поменя[а-я]*|смени[а-я]*|вместо|поставь|возьми|давай|хочу|хотим|лучше) /.test(T);
    if (!isDJ(r.pick)) return l.length && swap ? take('music', l[0]) : null;
    if (!now || !(cheap || / (?:замен[а-я]*|поменя[а-я]*|смени[а-я]*|друг[а-я]*|не нравится) /.test(T))) return null;
    const x = l.find((y) => !cheap || EV.mPrice(y) < EV.mPrice(cur)); if (x) return take('music', x);
    const o = L.filter((y) => !isDJ(y.id) && (!cheap || EV.mPrice(y) < EV.mPrice(cur)));
    return { t: `${cheap ? 'DJ дешевле' : 'Другого DJ'} под эти условия нет.${o.length ? ` Вместо него есть ${list2(o.map(one))}.` : ''}`, c: take2(o) };
  }
  const OFF = { video: 'видеографа', get music() { return djNow() ? 'DJ' : P().wed ? 'музыку на регистрации' : 'музыкантов'; }, coord: 'координатора' };
  const LAST = 'Это последний пункт в вашем списке. Отметьте, что ещё подобрать, и тогда его можно убрать.';
  function toggle(w, on) {
    const x = S.b.team.roles[w];
    if (!OFF[w] || !x || !EV.need(w)) return drop(w);
    if (!on && x.off) return { t: `${cap(genOf([w]))} в смете и так нет.` };
    if (!on && !EV.canOff(w)) return { t: LAST, c: ['Что нужно подобрать'] };
    const was = EV.total(); EV.snap(); x.off = !on; x.self = false; x.by = 1; open('team', '');
    return { t: `${on ? 'Вернул' : 'Убрал'} ${OFF[w]}. ${tail(was)}`, c: UNDO, ch: 1 };
  }
  /* как сэкономить, если об этом просят словами */
  const THRIFT = [
    ['clip', / (?:(?:только|просто|хватит|достаточно) (?:клип[а-я]*|ролик[а-я]*)|(?:клип|ролик) без [а-я ]*|без (?:[а-я]+ )?фильма|фильм не нуж[а-я]*) /, / (?:нужен|верни|хочу|хотим|и|с|плюс|добавь) (?:[а-я]+ )?фильм[а-я]* /],
    ['cake2', / (?:торт[а-я]* (?:[а-я]+ )?(?:(?:в |на |из )?(?:два|2|двух) ярус[а-я]*|двухъярусн[а-я]*|поменьше|попроще)|двухъярусн[а-я]* торт[а-я]*) /, / (?:торт[а-я]* (?:[а-я]+ )?(?:(?:в |на |из )?(?:три|3|трех) ярус[а-я]*|трехъярусн[а-я]*|побольше)|трехъярусн[а-я]* торт[а-я]*) /],
    ['bar', / (?:(?:сво|наш)[а-я]* (?:алкогол|спиртн)[а-я]*|(?:алкоголь|спиртное) (?:[а-я]+ ){0,2}?(?:сами|сам|сама|свой|свое|наш|наше|с нас)|(?:сами|сам|сама) (?:[а-я]+ )?(?:алкоголь|спиртное)|без алкогол[а-я]*|алкоголь не нужен) /, / (?:верни|верните|вернуть|добавь|добавьте|включи|включите) (?:[а-я]+ )?(?:алкогол|спиртн|бар )| (?:алкоголь|спиртное) (?:от площадки|от вас|в смету|в смете|тоже нужен|нужен) /],
  ];
  const ALCO = / (?:алкогол|спиртн)/;
  function thrift(T, w, q) {
    if (q && / (?:сколько|когда|откуда|куда|где|почему) /.test(T)) return null;
    const x = THRIFT.find(([, yes, no]) => yes.test(T) || no.test(T)); if (!x) return null;
    const id = x[0], on = x[1].test(T), e = EV.est(), was = e.total, R = S.b.team.roles.video, corp = P().corp;
    if (id === 'clip' && (!R || R.self)) return null;
    if (id === 'clip' && R.off) return { t: 'Сейчас видеографа в смете нет.', c: ['Верни видеографа'] };
    if (id === 'clip' && EV.clipOnly(R.pick)) return on ? { t: `${EV.member('video', 'mig').name} и так снимает только ${corp ? 'ролик' : 'клип'}.` } : other('video', false);
    if (id === 'cake2' && !P().wed) return null;
    if (id === 'bar' && (!EV.inSum('catering') || !EV.ownBar(EV.ven()))) return null;
    const same = !!S.save[id] === on; if (!same) { EV.snap(); S.save = { ...S.save, [id]: on }; if (id === 'clip') show('video'); }
    if (same || EV.total() === was) return { t: `Так и посчитано. Итог ${money(EV.total())}.` };
    const t = { clip: on ? (corp ? 'Только ролик, без записи вечера.' : 'Только клип, без длинного фильма.') : corp ? 'Вернул запись вечера вместе с роликом.' : 'Вернул фильм вместе с клипом.', cake2: on ? 'Торт в два яруса: хватит всем, если есть десерты.' : 'Вернул торт в три яруса.', bar: !on ? 'Вернул алкоголь в смету.' : / (?:без|не нужен) /.test(T) ? 'Убрал алкоголь из сметы, остались безалкогольные напитки.' : `Алкоголь за вами${EV.inSum('venue') ? ': площадка разрешает свой без сбора' : ''}.` }[id];
    return { t: `${t} ${tail(was)}`, c: UNDO, ch: 1 };
  }
  const plc = EV.plc = (v) => EV.placeOf(v).replace(/^Метро/, 'метро').replace(/ ш\.$/, ' шоссе'), list2 = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} и ${l[l.length - 1]}`);
  /* кто ещё сменился вместе с условиями: молча не подменяем */
  const picks = () => { const B = S.b, o = { venue: EV.inSum('venue') ? 'on' : '', tech: EV.inSum('tech') ? B.tech.pick : '', catering: EV.inSum('catering') ? (own() ? 'own' : B.catering.pick) : '', decor: EV.inSum('decor') ? B.concept.decor.pick : '' }; Object.keys(B.team.roles).forEach((r) => { const x = B.team.roles[r]; if (!x.self) o[r] = x.off ? '' : x.pick; }); Object.defineProperty(o, 'save', { value: { ...S.save } }); return o; };
  const cost = (k, id) => { if (!id) return 0; if (k === 'venue') return EV.venue(S.b.venue.pick).price; const x = k === 'catering' ? EV.caterer(id) : EV.member(k, id); return !x ? 0 : k === 'catering' ? EV.perGuest(x) * S.brief.guests : EV.mPrice(x); };
  const musAcc = (id) => (isDJ(id) ? 'DJ' : P().wed ? 'музыку на регистрации' : 'музыкантов');
  /* что в смете и что из этого человек выбрал сам: выбранное подбор не трогает, с ним сумма бывает и выше бюджета */
  const inEst = () => EV.asked().filter((k) => EV.inSum(k)), others = (a, plain, full) => {
    const b = picks(), sw = [], off = [], on = []; let d = 0;
    Object.keys(b).forEach((k) => { if (a[k] === undefined || a[k] === b[k]) return; if (a[k] && b[k]) sw.push(k === 'music' && isDJ(b[k]) ? 'DJ' : RN[k].acc); else (b[k] ? on : off).push(k === 'music' ? musAcc(a[k] || b[k]) : itemTxt(k)); d += cost(k, b[k]) - cost(k, a[k]); });
    /* алкоголь и торт подбор урезает раньше, чем людей */
    const s0 = a.save, s1 = b.save, less = [], more = [], turn = (k) => a.catering && b.catering && !!s0[k] !== !!s1[k] && (d += s1[k] ? -1 : 1);
    if (turn('cake2') && P().wed && S.brief.guests > 60) (s1.cake2 ? less : more).push(s1.cake2 ? 'торт взял в два яруса' : 'торт вернул в три яруса');
    if (turn('bar') && EV.ownBar(EV.ven())) (s1.bar ? less : more).push(s1.bar ? `алкоголь оставил за вами${EV.inSum('venue') ? ': площадка разрешает свой без сбора' : ''}` : 'вернул в смету алкоголь');
    if (full && full.t) off.length = 0;
    if (!sw.length && !off.length && !on.length && !less.length && !more.length) return '';
    const rest = inEst(), my = rest.filter(EV.chosenIn), cut = [sw.length > 3 ? 'подобрал остальных заново' : sw.length ? `поменял ${list2(sw)}` : '', off.length > 3 && rest.length && rest.length < 4 ? `оставил только ${EV.partsTxt(rest, 2)}` : off.length ? `убрал ${list2(off)}` : '', ...less].filter(Boolean).join(', '), plus = [on.length ? `добавил ${list2(on)}` : '', ...more].filter(Boolean).join(', '), too = (...l) => ` Заодно ${l.filter(Boolean).join(', ')}.`;
    if (my.length && EV.est().left < 0) return `Выбранное вами не трогал: ${EV.partsTxt(my, 2)}.${my.length < rest.length ? too(cut, plus) : off.length ? ` Остальное в бюджет не помещается.${full ? ` Хватит на всё с ${money(full.n)}.` : ''}` : ''}`;
    if (full && full.t) return `${cap([cut, plus].filter(Boolean).join(', '))}.`;
    return (!plain && cut && EV.budgetOf() != null && d < 0 ? `Чтобы уложиться в бюджет, ${cut}.${plus ? too(plus) : ''}` : too(plus, cut)).trim();
  };
  /* от новых гостей, дня или города кейтеринг или площадка перестали помещаться: называем это прямо и подбираем сумму, на которую хватит всего, что было в смете.
     Сумму проверяем самим подбором: ставим её, смотрим, всё ли вошло, и возвращаем как было */
  const onG = (n) => `на ${guestsTxt(n).replace(/гость$/, 'гостя')}`;
  function enough(p0, got) {
    const b0 = EV.budgetOf(), W = EV.waits(), over = EV.est().left < 0; if (!(got.guests || got.city || got.dateMode) || b0 == null || !(over || W.includes('catering') || W.includes('venue'))) return 0;
    const L = EV.asked().filter((k) => p0[k] || ((EV.inSum(k) || W.includes(k)) && (EV.needs().length || !['video', 'coord'].includes(k)))), out = L.filter((k) => !EV.inSum(k)), left = L.filter((k) => EV.inSum(k)), h = held(); if (!out.length) return 0;
    const next = (n) => { const q = n >= 2e6 ? 1e5 : n >= 4e5 ? 5e4 : n >= 1e5 ? 1e4 : 5e3; return (Math.floor(n / q) + 1) * q; };
    let n = Math.max(EV.withBrief({ ...S.brief, need: L }, () => EV.budgetSteps().full), next(b0)), ok = false;
    for (let i = 0; i < 12 && !ok; i += 1) { Object.assign(S.brief, { bmode: 'total', budget: n }); EV.refit(); ok = EV.est().left >= 0 && L.every((k) => EV.inSum(k)); unheld(h); if (!ok) n = next(n); }
    if (!ok) return 0;
    const x = lostNm(out, Object.fromEntries(out.map((k) => [k, p0[k] || EV.slot(k).pick]))), at = cap(got.guests ? onG(S.brief.guests) : got.city ? P().ci.prep : EV.whenPrep() || onG(S.brief.guests)), sum = `в ${money(b0)}`;
    return { n, c: `Бюджет ${money(n)}`, t: over ? '' : `${out.length > 3 && left.length < 4 ? `${at} ${sum} ${left.length > 1 ? 'помещаются' : 'помещается'} только ${EV.partsTxt(left, 0)}` : `${got.guests || !got.city ? `${at} ${sum} ${x.t}` : `${at} ${x.t} ${sum}`} не ${x.pl ? 'помещаются' : 'помещается'}`}. Хватит на всё с ${money(n)}.` };
  }
  /* площадка сменилась вместе с условиями: говорим, почему прежняя ушла и что теперь первое */
  EV.movedTxt = (x, v) => {
    if (!EV.inSum('venue')) return x && (S.chosen || {}).venue === x.id && EV.inPlace(x) ? (whyNot('venue', x) || { t: '' }).t : '';
    const here = x && EV.inPlace(x), eat = here && EV.foodKind(x) === 'only' && EV.foodKind(v) !== 'only' && ((S.brief.conds || []).includes(EV.ANYC) || EV.have().includes('catering')), no = here && !eat ? whyNot('venue', x) : null, l = EV.budgetOf() == null ? null : EV.limitOf();
    if (here && !eat && !no && l != null && EV.totalWith('venue', x.id) > l) return `Под вашу сумму больше подходит ${v.short}: ${plc(v)}.`;
    const t = eat ? `${x.short} работает только со своим кейтерингом. ` : no ? `${no.t} ` : '';
    return `${t}${t ? 'Теперь первой' : 'Первой теперь'} стоит ${v.short}: ${plc(v)}.`;
  };
  const TERRACE = 'Терраса или веранда';
  EV.isPlace = (place, v) => EV.withBrief({ ...S.brief, place, styles: [] }, () => EV.whyVenue(v, 9).some((t) => /как вы просили/.test(t)));
  /* без бюджета сумма уровня зависит от гостей и списка разделов: из-за неё одной остальных не меняем */
  const relist = () => { if (S.sig) S.sig.limit = EV.limitOf(); return EV.refit(); };
  function change(got) {
    const was = EV.total(), v0 = S.b.venue.pick, p0 = picks(), fresh = got.fresh || []; delete got.fresh;
    EV.snap(); Object.assign(S.brief, got); const ask = got.dateMode ? dayAsk() : '', gone = got.bmode ? EV.refit() : relist(); S.step = EV.nextStep();
    const w = [], v = EV.venue(S.b.venue.pick);
    if (got.guests) w.push(guestsTxt(got.guests)); if (got.city) w.push(got.city); if (got.dateMode) w.push(got.dateMode === 'none' ? 'дата пока открыта' : EV.whenTxt()); if (got.bmode) w.push(got.bmode === 'none' ? 'без бюджета' : `бюджет ${EV.budgetTxt()}`);
    const far = got.place && EV.inSum('venue') && !EV.isPlace(got.place, v) ? EV.byPlace(got.place) : null, st = (got.styles || []).filter((x) => !far || x !== got.place);
    if (st.length) w.push(low(st.join(', '))); if (got.place && !far && !st.includes(got.place)) w.push(low(got.place)); if (got.format) w.push(low(got.format)); if (fresh.length) w.push(fresh.join(', ').toLowerCase());
    const moved = v.id === v0 ? '' : EV.movedTxt(gone[0] || EV.venue(v0), v), day = got.dateMode && !got.guests && !got.city && !got.bmode && EV.total() >= was;
    const e = EV.est(), full = enough(p0, got);
    return { t: [`Учёл: ${w.join(', ')}. ${tail(was)}${got.bmode && e.budget && e.total > e.budget ? apart(e) : ''}`, moved, full && full.t, others(p0, day, full), EV.relaxTxt(), far && far.t, ask].filter(Boolean), c: [...(full ? [full.c] : []), ...(far ? (far.c || []).slice(0, full ? 1 : 3) : dayChip(ask)), ...UNDO], full, ...(far && far.v ? { v: far.v } : {}), far: far && far.t, ch: 1 };
  }

  /* в смете только выбранное человеком, и оно выше бюджета: убрать или заменить решает он сам */
  const allMine = (e) => {
    const L = inEst(); if (!e.budget || e.left >= 0 || !L.length || !L.every(EV.chosenIn)) return null;
    const out = L.filter((k) => k !== 'venue' && e.left + cost(k, EV.slot(k).pick) >= 0).slice(-2);
    return { t: [budgetSay('').t, 'В ней только то, что выбрали вы. Чтобы уложиться, уберите или замените кого-то.'], c: out.map((k) => `Убери ${itemTxt(k)}`) };
  };
  /* «уложи в бюджет»: пересобираем то, что выбрали не вы, и говорим, что поменялось */
  const FITR = / (?:улож[а-я]*|впиш[а-я]*|втисн[а-я]*|подгон[а-я]*|вмест[а-я]*|пересоб[а-я]*) (?:[а-я]+ ){0,3}бюджет[а-я]* | в бюджет (?:улож[а-я]*|впиш[а-я]*|подгон[а-я]*) /;
  function fitIn() {
    const e = EV.est(), was = e.total, p0 = picks(), v0 = S.b.venue.pick;
    if (!e.budget) return budgetSay('');
    if (e.left >= 0) return { t: beyond(e) || `Уже укладываемся: по смете ${ofTxt(e)}.${apart(e)}` };
    EV.snap(); const gone = EV.refit(), v = EV.venue(S.b.venue.pick); if (EV.total() >= was) { EV.unsnap(); return allMine(e) || budgetSay(''); }
    return { t: [`Готово. ${tail(was)}`, v.id === v0 ? '' : EV.movedTxt(gone[0] || EV.venue(v0), v), others(p0)].filter(Boolean), c: UNDO, ch: 1 };
  }
  /* кого можно взять подешевле и каким станет итог: два самых выгодных */
  const thrifty = (e) => {
    const least = (k) => Math.min(...(k === 'venue' ? EV.venuePool().fit : k === 'catering' ? [...(EV.foodKind(EV.ven()) === 'both' ? [{ id: 'own' }] : []), ...EV.caterPool()] : EV.teamPool(k)).map((x) => EV.sumWith(k, x.id)));
    return EV.asked().filter((k) => k !== 'coord' && EV.inSum(k) && !(k === 'catering' && only())).map((k) => ({ k, sum: least(k) })).filter((x) => x.sum < e.total).sort((a, b) => a.sum - b.sum).slice(0, 2);
  };
  const thriftTxt = (L) => (L.length ? `Если взять ${RN[L[0].k].acc} подешевле, выйдет ${money(L[0].sum)}${L[1] ? `, а если ${RN[L[1].k].acc}, то ${money(L[1].sum)}` : ''}.` : ''), thriftC = (L) => L.map((x) => `${cap(RN[x.k].acc)} подешевле`);
  /* что упростить, никого не меняя: два самых выгодных, каждое отвечает на свою фразу из THRIFT */
  const ease = () => {
    if (S.sentAt || S.past) return [];
    const corp = P().corp, L = [['bar', 'свой алкоголь', 'Алкоголь купим сами', EV.inSum('catering') && EV.ownBar(EV.ven())], ['cake2', 'торт в два яруса', 'Торт в два яруса', P().wed && EV.inSum('catering')], ['clip', corp ? 'только ролик без записи вечера' : 'только клип без фильма', corp ? 'Только ролик' : 'Только клип', EV.inSum('video') && !EV.clipOnly(S.b.team.roles.video.pick)]], s0 = S.save, now = EV.total();
    const sum = (id) => { S.save = { ...s0, [id]: true }; try { return EV.total(); } finally { S.save = s0; } };
    return L.filter((x) => x[3] && !(s0 || {})[x[0]]).map(([id, nm, say]) => ({ id, nm, say, sum: sum(id) })).filter((x) => x.sum < now).sort((a, b) => a.sum - b.sum).slice(0, 2);
  };
  /* «на чём сэкономить?»: спрашивать есть о чём, только если в смете кейтеринг или видео */
  EV.canSave = () => EV.inSum('catering') || EV.inSum('video');
  /* «сделай дешевле», а нынешний раздел и так самый недорогой: берём подешевле там, где выйдет меньше всего */
  const lower = () => { const L = thrifty(EV.est()); return L.length ? other(L[0].k, true) : saveSay(); };
  const saveSay = () => {
    const L = thrifty(EV.est()), E = ease(), t = [thriftTxt(L), E.length ? `${L.length ? 'Можно и никого не менять' : 'Дешевле можно так'}: ${E.map((x) => `${x.nm}, выйдет ${money(x.sum)}`).join('; ')}.` : ''].filter(Boolean);
    return !t.length && allMine(EV.est()) || { t: t.length ? t : 'Дешевле не собрать: в смете уже самые недорогие варианты.', c: [...thriftC(L).slice(0, E.length ? 2 : 3), ...E.map((x) => x.say)].slice(0, 3) };
  };
  /* бюджет это про подрядчиков, свои расходы человек вписал сам: называем их порознь, итог один */
  const apart = (e) => { const o = EV.ownSum(); return o ? ` Подбор ${money(e.work)}, ваши расходы ${money(o)}.` : ''; };
  const beyond = (e) => { const o = EV.ownSum(), ag = withAg(), m = ag ? agMax() : e.total, up = ag ? 'до ' : ''; return o && e.budget && e.left >= 0 && m > e.budget ? `Подбор${ag ? ' вместе с агентством' : ''} укладывается: ${up}${EV.num(m - o)} из ${money(e.budget)}. С вашими расходами, ${money(o)}, выходит ${up}${money(m)}.` : ''; };
  /* «укладываемся?», «сколько осталось?»: сколько сейчас по смете, какой бюджет и на чём выйдет меньше */
  function budgetSay(T) {
    const e = EV.est(), far = beyond(e), now = far || `По смете сейчас ${ofTxt(e)}.${apart(e)}`, out = S.past ? [] : EV.waits(), on = EV.asked().filter((k) => EV.inSum(k));
    if (!e.budget) return { t: `Бюджет вы не назвали. ${now}` };
    /* в смете не всё, что просили: сумма честная, только если сказать, что в ней есть */
    const part = !out.length ? '' : `${on.length && on.length < 4 ? ` Это ${EV.partsTxt(on)}.` : ''} Если добавить ${out.length < 3 ? EV.partsTxt(out, 2) : 'остальное'}, итог вырастет.`;
    if (e.left >= 0) return { t: `${far || / оста/.test(T) ? now : `${/ (?:превы|вылез|выход|вышл|больше|дороже)/.test(T) ? 'Нет' : 'Да'}, укладываемся: по смете ${ofTxt(e)}.${apart(e)}`}${part}` };
    if (S.sentAt || S.past) return { t: now };
    const L = thrifty(e); return { t: `${now}${L.length ? ` ${thriftTxt(L)}` : ''}`, c: ['Уложи в бюджет', ...thriftC(L)] };
  }
  /* «площадку подороже»: следующая по цене, а не самая дорогая */
  const UP = / (?:подороже|дороже|получше|побогаче|пошикарнее|роскошнее|пороскошнее) /;
  function richer(w) {
    const k = w === 'concept' ? 'decor' : w; if (!(k === 'venue' || k === 'catering' || k === 'decor' || k === 'tech' || team(k)) || !EV.slot(k)) return null; if (idle(k)) return EV.idleSay(k); if (k === 'catering' && only()) return other(k, false);
    const cur = pickOf(k), cost1 = (x) => (k === 'venue' ? EV.totalWith('venue', x.id) : k === 'catering' ? EV.perGuest(x) : EV.mPrice(x)), now = k === 'venue' ? EV.total() : cost1(cur);
    const L = (k === 'venue' ? EV.venuePool().fit : k === 'catering' ? EV.caterPool() : EV.teamPool(k)).filter((x) => x.id !== cur.id && cost1(x) > now && !whyNot(k, x)).sort((a, b) => cost1(a) - cost1(b));
    return L.length ? take(k, L[0]) : { t: 'Дороже под ваш запрос ничего нет.' };
  }
  /* «площадка уже есть»: из подбора убираем, дальше ищем остальное */
  const HAVE = { venue: 'площадку', catering: 'кейтеринг', decor: 'декор', tech: 'звук и свет' };
  const keyOf = (w) => (w === 'concept' ? 'decor' : w);
  const GOT = / (?:уже (?:есть|нашл[а-я]*|нашел|выбрал[а-я]*|взял[а-я]*|договорил[а-я]*)|нашл[а-я]*|нашел|(?:уже )?заброниров[а-я]*|есть сво[йяие][а-я]*|у (?:меня|нас) (?:уже )?(?:есть|сво[йяие][а-я]*)) /;
  const SELFV = '(?:най(?:дем|ду)|организу(?:ем|ю)|привез(?:ем|у)|пригла(?:сим|шу)|привед(?:ем|у)|зака(?:жем|жу)|возьм(?:ем|у)|позов(?:ем|у)|буд(?:ем|у) (?:искать|организовывать|заказывать))', SELF = new RegExp(` ${SELFV} (?:[а-я]+ )?(?:сами|сам|сама) | (?:сами|сам|сама) (?:[а-я]+ )?${SELFV} `);
  const BACK = / (?:верн[а-я]*|добав[а-я]*|подбер[а-я]*|найд[а-я]*|поищ[а-я]*|ищем|ищите|нужен|нужна|нужны|не (?:нашл[а-я]*|нашел|выбрал[а-я]*|заброниров[а-я]*|взял[а-я]*|договорил[а-я]*)) /;
  const itemNom = (k) => ({ venue: 'Площадка', catering: 'Кейтеринг', decor: 'Декоратор', tech: 'Звук и свет' }[k] || cap(RN[k].nom));
  const itemTxt = (k) => HAVE[k] || (OFF[k] && S.b.team.roles[k] ? OFF[k] : RN[k].acc);
  const every = () => [...Object.keys(HAVE), ...EV.withBrief({ ...S.brief, need: [], have: [] }, () => EV.roles().map((r) => r.id))];
  /* раздел просили, но в смете его нет: говорим, что будет, если добавить */
  const idle = (k) => { const x = !S.past && S.b && every().includes(k) && EV.need(k) && EV.slotOf(k); return !!x && !x.self && !EV.inSum(k); };
  /* роль ещё не подбирали: лучший из тех, с кем проект в бюджете, иначе самый недорогой */
  const offer = (k) => { const L = EV.teamPool(k), left = EV.est().left; return left == null ? L[0] : L.find((x) => EV.mPrice(x) <= left) || [...L].sort((x, y) => EV.mPrice(x) - EV.mPrice(y))[0]; };
  EV.idleSay = (k, cheap) => {
    if (!EV.need(k) && !cheap && !S.sentAt) {
      const u = S.undo, sub = S.sub;
      if (bring(k, '')) { const x = EV.inSum(k) && pickOf(k), r = x && addTxt(k, x, EV.total()); EV.unsnap(); S.undo = u; S.sub = sub; if (r) return r; }
    }
    if (!EV.need(k)) return EV.withBrief({ ...S.brief, ...wanted(k) }, () => EV.idleSay(k, cheap));
    const has = EV.slotOf(k), was = (has || {}).pick, id = (was === 'mine' ? k === 'catering' && food1() : was) || (team(k) || ['decor', 'tech'].includes(k) ? offer(k).id : ''), sum = (x) => (has ? EV.sumWith(k, x.id) : EV.total() + EV.mPrice(x)), pool = () => (k === 'venue' ? EV.venuePool().fit : k === 'catering' ? EV.caterPool() : EV.teamPool(k));
    const x = (!cheap && (k === 'venue' ? EV.venue(id) : k === 'catering' ? EV.caterer(id) : EV.member(k, id))) || [...pool()].sort((a, b) => sum(a) - sum(b))[0];
    return addTxt(k, x, sum(x), cheap);
  };
  const addTxt = (k, x, sum, cheap) => {
    const what = `${x.id === 'own' ? ' от площадки: ' : `: ${EV.nx(nameOf(k, x))}, `}${money(k === 'catering' ? EV.withPick(k, x.id) : k === 'venue' ? x.price : EV.mPrice(x))}`;
    return { t: `${cap(EV.partsTxt([k], 1))} в смете пока нет. Можно добавить${what}, тогда итог станет ${money(sum)}.`, c: [cheap ? `Беру${/^«/.test(nameOf(k, x)) ? '' : ':'} ${EV.nx(nameOf(k, x))}` : `Добавь ${k === 'music' ? 'музыку' : itemTxt(k)}`] };
  };
  /* свой кейтеринг передумали: первым кейтеринг площадки, иначе самый недорогой */
  const food1 = () => (EV.inSum('venue') && EV.foodKind(EV.ven()) !== 'none' ? 'own' : [...EV.caterPool()].sort((x, y) => EV.sumWith('catering', x.id) - EV.sumWith('catering', y.id))[0].id);
  /* роли в проекте нет: говорим, что будет, если её добавить */
  const none = EV.none = (k) => (S.past || !every().includes(k) || EV.have().includes(k) ? { t: 'Такой роли в смете нет.' } : EV.idleSay(k));
  /* поставить раздел в смету или убрать: то же, что кнопка в ряду */
  const flip = (k, on) => { const x = EV.slotOf(k); if (k !== 'venue') x.off = !on; else if (on) EV.setVenue(x.pick); else EV.dropVenue(); x.self = false; x.by = 1; };
  const listed = () => (S.brief.need || []).some((x) => x !== 'agency');
  /* бриф, в котором этот раздел ищем */
  const wanted = (k) => ({ have: EV.have().filter((x) => x !== k), need: listed() ? [...new Set([...S.brief.need, k])] : S.brief.need });
  const asked = () => (listed() ? S.brief.need : every().filter((x) => !EV.have().includes(x)));
  /* подрядчик в мероприятии один: говорим о нём, а не обо «всех» */
  const sole = EV.sole = () => { const L = EV.vendors(); return L.length === 1 ? L[0] : null; };
  /* просили убрать: на освободившиеся деньги никого сами не добавляем. Кто ждал рядом со сметой, ждёт и дальше */
  function shrink(need, add) {
    const p0 = picks(), part = S.b.part || []; Object.assign(S.brief, { need }, add || {}); const gone = relist(); let more = 0;
    Object.entries(picks()).forEach(([k, id]) => { if (!id || p0[k]) return; more = 1; if (k === 'venue') EV.dropVenue(); else EV.slotOf(k).off = true; if (part.includes(k)) S.b.part = [...(S.b.part || []), k]; });
    /* ради тех, кого не добавили, алкоголь и торт не урезаем */
    if (more) { const s1 = S.save; S.save = { ...p0.save }; if (EV.est().left < 0) S.save = s1; }
    return gone;
  }
  function without(k, say, add, need) {
    const nm = itemTxt(k); if (!EV.need(k)) return { t: `${cap(nm)} и так не ищем.` };
    if (EV.isLast(k)) return { t: LAST, c: ['Что нужно подобрать'] };
    const was = EV.total(), p0 = picks(), v0 = S.b.venue.pick; EV.snap();
    const gone = shrink(need || asked().filter((x) => x !== k), add), v = EV.venue(S.b.venue.pick); delete p0[k];
    return { t: [`${say || `Хорошо, ${nm} больше не ищем.`} ${tail(was)}`, k === 'venue' || v.id === v0 ? '' : EV.movedTxt(gone[0] || EV.venue(v0), v), others(p0)].filter(Boolean), c: UNDO, ch: 1 };
  }
  const alone = (k) => (k === 'host' ? ' За временем тогда придётся следить самим.' : '');
  const already = (k) => {
    const h = [...new Set([...EV.have(), k])];
    if (!EV.need(k)) { const known = EV.have().includes(k); if (!known) { EV.snap(); S.brief.have = h; } return { t: `${known ? 'Помню' : 'Хорошо'}, ${itemTxt(k)} не ищем.`, ch: known ? 0 : 1 }; }
    return without(k, `Хорошо, ${itemTxt(k)} больше не ищем.`, { have: h }, listed() ? null : S.brief.need);
  };
  /* «без фотографа»: просьбу выполняем, а не отговариваем */
  function drop(w) {
    const k = keyOf(w); if (!HAVE[k] && !every().includes(k)) return { t: 'Такой роли в смете нет.' };
    if (k === 'catering' && only()) return { t: `${onlyTxt()} Отдельно его не убрать.`, c: ['Хочу другой кейтеринг'] };
    if (dry && idle(k)) return { t: `${cap(genOf([k]))} в смете и так нет.` };
    return without(k, `${idle(k) ? `Хорошо, ${itemTxt(k)} не ищем.` : `Убрал ${itemTxt(k)}.`}${alone(k)}`);
  }
  /* «без ведущего и фотографа»: убираем всех названных сразу, одной отменой */
  function several(T) {
    if (VENFOOD.test(T) || / (?:но|с|со|оставь|оставьте|кроме|вместо|только|или) /.test(T) || BACK.test(T.replace(/ не нуж[а-я]*/g, ''))) return null;
    const all = [...new Set([...WHAT.filter(([, re]) => re.test(T)).map(([id]) => keyOf(id)), ...(djNow() && DJQ.test(T) ? ['music'] : [])])]; if (all.length < 2) return null;
    const L = all.filter((k) => EV.need(k) && (EV.inSum(k) || EV.waits().includes(k)) && !(k === 'catering' && only())), no = L.length && !L.some((k) => EV.inSum(k));
    if (L.length < 2) return L.length ? toggle(L[0], false) : null;
    const left = asked().filter((x) => !L.includes(x)); if (!left.some((x) => x !== 'agency')) return { t: 'Тогда подбирать будет нечего. Отметьте, что оставить.', c: ['Что нужно подобрать'] };
    const was = EV.total(), p0 = picks(), nm = L.flatMap((k) => (k === 'tech' ? ['звук', 'свет'] : itemTxt(k))); EV.snap(); shrink(left); L.forEach((k) => { delete p0[k]; });
    return { t: [`${no ? `Хорошо, ${list2(nm)} не ищем` : `Убрал ${list2(nm)}`}. ${tail(was)}`, others(p0)].filter(Boolean), c: UNDO, ch: 1 };
  }
  /* «оставь только площадку и фотографа», «убери всех, кроме ведущего» */
  function keepOnly(T) {
    if (!/ только | кроме /.test(T) || !/ (?:остав[а-я]*|нуж(?:ен|на|ны|но)|убер[а-я]*|убрать|исключ[а-я]*) /.test(T)) return null;
    /* кроме названных разделов, в просьбе нет ничего: «фотографа только на церемонию» сюда не попадает */
    const X = T.trim().split(' ').filter((x) => !/^(?:а|и|ну|да|нам|мне|нуж(?:ен|на|ны|но)|только|лишь|пока|кроме|остав[а-я]*|убер[а-я]*|убрать|исключ[а-я]*|все|всех|остальн[а-я]*|в|из|смет[аеуы]|проект[а-я]?|пожалуйста|давай|давайте|если|можно|живую|живая)$/.test(x)), of = (x) => (DJQ.test(` ${x} `) ? (djNow() ? 'music' : '') : (WHAT.find(([, re]) => re.test(` ${x} `)) || [])[0]);
    if (!X.length || !X.every(of) || (X.length < 2 && of(X[0]) === 'tech')) return null;
    const keep = [...new Set(X.map((x) => keyOf(of(x))))].filter((k) => EV.inSum(k)); if (!keep.length) return null;
    const L = Object.keys(picks()).filter((k) => EV.inSum(k) && !keep.includes(k) && !(k === 'catering' && only())), left = asked().filter((x) => keep.includes(x) || (x === 'catering' && only()));
    if (!L.length) return { t: `В смете и так только ${EV.partsTxt(keep, 0)}.` };
    const was = EV.total(), p0 = picks(); EV.snap(); shrink(left); L.forEach((k) => { delete p0[k]; });
    return { t: [`Оставил ${EV.partsTxt(keep, 2)}. ${tail(was)}`, only() && keep.includes('venue') && !keep.includes('catering') ? onlyTxt() : '', others(p0)].filter(Boolean), c: UNDO, ch: 1 };
  }
  /* слова о сделанном в словах о том, что будет */
  const SOON = { добавил: 'добавлю', поменял: 'поменяю', убрал: 'уберу', подобрал: 'подберу', оставил: 'оставлю' };
  const soon = (t) => t.replace(/Теперь первой стоит|Первой теперь стоит/, 'Первой станет').replace(/(^| )(добавил|поменял|убрал|подобрал|оставил)(?= )/gi, (m, a, b) => a + (SOON[b] || cap(SOON[b.toLowerCase()])));
  const VENFOOD = / (?:кейтеринг|кухн)[а-я]* от (?:самой )?площадки /;
  const genOf = (L) => list2(L.map((k) => EV.partsTxt([k], 1)));
  const NEEDQ = (T, w) => / (?:нуж(?:ен|на|ны|но)|зачем|обязател(?:ен|ьна|ьны|ьно)) /.test(T) && T.trim().split(' ').filter((x) => !/^(?:а|и|ли|нам|мне|вообще|точно|тут|там|зачем|брать|нуж(?:ен|на|ны|но)|обязател(?:ен|ьна|ьны|ьно))$/.test(x)).length < (w === 'tech' ? 3 : 2);
  /* «нужен ли ведущий?»: говорим, что выйдет без него, и ничего не убираем */
  function ifNo(w) {
    const k = keyOf(w), gen = genOf([k]); if (idle(k)) return { t: `${cap(gen)} в смете и так нет.` };
    const was = EV.total(), u0 = S.undo, sub = S.sub; S.undo = null; const r = toggle(w, false); if (!S.undo) { S.undo = u0; return r; }
    const t = EV.total(), rest = [].concat(r.t).slice(1).map(soon); EV.unsnap(); S.undo = u0; S.sub = sub;
        return { t: [`${itemNom(k)} уже в смете. Без ${gen} ${t === was ? 'итог не изменится' : `итог станет ${money(t)}`}.${alone(k)}`, ...rest], c: [`Без ${gen}`] };
  }
  /* кого убрали последней правкой: «верни ведущего» возвращает его, а не нового */
  const gonePick = (k) => { if (!S.undo) return ''; const b = S.b; S.b = JSON.parse(S.undo).b; const x = EV.slotOf(k); S.b = b; return x && !x.off && !x.self ? x.pick : ''; };
  /* «Добавил DJ: Тимофей Лис», без второго «DJ» */
  const noDJ = (t, k) => (itemTxt(k) === 'DJ' ? t.replace(/^DJ\s/, '') : t);
  /* «верни фотографа»: и после «свой», и после «без», и если его не было в списке */
  function bring(w, T) {
    const k = keyOf(w), x = EV.slotOf(k), here = EV.need(k); if (!every().includes(k) || (here && !(x && (x.off || x.self)))) return null;
    const was = EV.total(), p0 = picks(), old = gonePick(k); EV.snap(); const u = S.undo;
    /* в бюджет вошло бы только новое, а просили добавить: прежних оставляем, самых недорогих */
    let had = [], both = false;
    if (!here) { const h = EV.have().filter((y) => y !== k), n = [...new Set([...asked(), k])]; S.brief.have = h; had = every().filter((y) => EV.inSum(y)); S.brief.need = every().every((y) => h.includes(y) || n.includes(y)) && !n.includes('agency') ? [] : n; relist(); both = had.length > 0 && !had.some((y) => EV.inSum(y)); if (both) had.forEach((y) => { flip(y, true); const m = [...EV.poolOf(y)].sort((a, z) => EV.sumWith(y, a.id) - EV.sumWith(y, z.id))[0]; if (m) { EV.choose(`${y}/${m.id}`, 1); EV.slotOf(y).by = 0; } }); S.undo = u; }
    const r = EV.slotOf(k); if (r && (r.off || r.self)) flip(k, true); if (old && r && r.pick !== old && !EV.cantPut(k, EV.getOf(k, old))) { EV.choose(`${k}/${old}`, 1); S.undo = u; } if (team(k)) open('team', ''); delete p0[k];
    const y = EV.inSum(k) && pickOf(k), nm = !y ? '' : k === 'venue' ? ` ${y.short}` : k === 'catering' ? (own() ? ' от площадки' : ` ${y.short}`) : `: ${noDJ(EV.nx(y.name), k)}`;
    const end = both && EV.budgetOf() != null ? `${tail(was).replace(/\.$/, '')}, бюджет ${money(EV.budgetOf())}.` : tail(was);
    return { t: [`${/ верн[а-я]* /.test(T) ? 'Вернул' : 'Добавил'} ${itemTxt(k)}${nm}. ${end}`, others(p0, both)].filter(Boolean), c: UNDO, ch: 1 };
  }

  /* «площадка уже есть, нужны ведущий и фотограф»: кого нашли сами, а кого искать. Одним шагом назад */
  const isOut = (k) => { const x = EV.slotOf(k); return !EV.need(k) || !!(x && (x.off || x.self)); };
  const REST = / (?:(?:добав|подбер|постав)[а-я]* (?:[а-я]+ )?(?:остальн(?:ое|ые|ых)|все)|верн[а-я]* (?:все )?остальн(?:ое|ые|ых))(?: остальное| остальные| сразу| в смету| в проект)* $/;
  function bringAll() {
    const L = EV.asked().filter((k) => !EV.inSum(k) && !(EV.slotOf(k) || {}).self); if (!L.length) return { t: 'Всё, что вы просили, уже в смете.' };
    const was = EV.total(); EV.snap(); L.forEach((k) => flip(k, true));
    return { t: `Добавил ${L.length > 3 ? 'всё, что вы просили' : EV.partsTxt(L, 2)}. ${tail(was)}`, c: UNDO, ch: 1 };
  }
  function both(raw) {
    if (/ (?:где|чтоб|чтобы|котор[а-я]*) /.test(norm(raw))) return null;
    const got = [], back = []; let m = '';
    String(raw).split(/[,.;!]| но | а | зато /i).forEach((c) => {
      const T = norm(c), b = BACK.test(T) || / нет /.test(T), g = GOT.test(T) || (!b && / есть /.test(T)); m = g && !b ? 'g' : b && !g ? 'b' : g ? '' : m; if (!m) return;
      WHAT.filter(([, re]) => re.test(T)).forEach(([id]) => { const k = keyOf(id), l = m === 'g' ? got : back; if (every().includes(k) && k !== 'tech' && !l.includes(k)) l.push(k); });
    });
    const named = got.length + back.length; if (named < 2 || got.some((k) => back.includes(k))) return null;
    const mine = got.filter((k) => !EV.have().includes(k)), add = back.filter(isOut);
    if (!mine.length && !add.length) return { t: got.length ? `Помню, ${list2(got.map(itemTxt))} не ищем.` : `${cap(list2(back.map((k) => itemNom(k).toLowerCase())))} уже в смете.` };
    if (mine.length + add.length === 1) return add.length ? bring(add[0], ' добав ') : already(mine[0]);
    const left = asked().filter((x) => !mine.includes(x)); if (!add.length && !left.some((x) => x !== 'agency')) return { t: 'Тогда подбирать будет нечего. Отметьте, что оставить.', c: ['Что нужно подобрать'] };
    const was = EV.total(), p0 = picks(), h = [...new Set([...EV.have().filter((x) => !add.includes(x)), ...mine])], n = [...new Set([...left, ...add])]; EV.snap();
    S.brief.have = h; S.brief.need = every().every((y) => h.includes(y) || n.includes(y)) && !n.includes('agency') ? [] : n; relist();
    [...mine, ...add].forEach((k) => { const r = EV.slotOf(k); if (r && add.includes(k) && (r.off || r.self)) flip(k, true); delete p0[k]; });
    return { t: [`${mine.length ? `Хорошо, ${list2(mine.map(itemTxt))} больше не ищем. ` : ''}${add.length ? `${/ верн[а-я]* /.test(norm(raw)) ? 'Вернул' : 'Добавил'} ${list2(add.map(itemTxt))}. ` : ''}${tail(was)}`, others(p0)].filter(Boolean), c: UNDO, ch: 1 };
  }

  /* ---------------- разговор о конкретном варианте ---------------- */
  /* у кейтеринга от площадки своей заявки нет, но и его меняет новая заявка */
  EV.swapTxt = (k) => `${EV.free(k) || !(EV.vendorOf(k) || byVen(k)) ? 'Выберите замену' : 'Выберите, кому написать'}. Под ценой указан новый итог.`;
  const ask2 = (k) => { setTimeout(() => ACT.swap(k), 200); return { t: EV.swapTxt(k) }; };
  /* назвали, кого поставить вместо того, у кого заявка: то же окно, что на его странице. Письма уходят после «Заменить» */
  EV.insteadOf = (k, id) => ({ t: 'Проверьте замену: под ценой указан новый итог.', c: [], fn: () => ACT.instead({ dataset: { v: `${k}/${id}` } }) });
  const blk = (k) => (['venue', 'catering', 'tech'].includes(k) ? k : ['concept', 'decor'].includes(k) ? 'concept' : 'team');
  /* кейтеринг от площадки идёт в её заявке */
  const byVen = EV.byVen = (k) => k === 'catering' && !!S.sentAt && !S.past && own() && EV.inSum(k);
  const putSent = (x) => (only() ? { t: onlyTxt(), c: ['Другая площадка'] } : whyNot('catering', x) || EV.insteadOf('catering', x.id));
  /* кто отказался после отправки и кто теперь вместо него */
  EV.gone = (k) => (S.sentAt && !S.past ? ((S.deals[k] || {}).nos || []).map((i) => EV.getOf(k, i)).filter(Boolean) : []);
  EV.goneTxt = (k, L = EV.gone(k)) => {
    const v = EV.vendorOf(k), one = L.length < 2 && L[0], st = { ok: 'дата подтверждена', ask: 'ждёт вашего ответа', wait: 'ждём ответ' }[(S.deals[k] || {}).st];
    return [one ? `${one.name} ${low(EV.ansTxt(k, one.id))}.` : `${cap(list2(L.map((x) => x.name)))} заняты ${EV.whenPrep()}.`, !v ? '' : st ? `Вместо ${one ? gv(one, ['него', 'неё', 'него', 'них']) : 'них'} ${EV.nx(EV.nm(v))}, ${money(v.sum)}: ${st}.` : `Нужно выбрать ${EV.otherOf(k)}.`].filter(Boolean).join(' ');
  };
  /* «у Красной линии есть парковка?»: отвечаем так же, как на её странице */
  /* раньше закладки назывались избранным, понимаем оба слова */
  const FAV = EV.FAV = / (?:избранн|заклад(?:к|ок|оч))[а-я]* /;
  const LOOK = / (?:посмотреть|посмотрим|посмотрю|глянуть|взглянуть|увидеть|покажи|покажите|открой|откройте) /;
  const ofHim = (k, x, T) => {
    const n = !S.sentAt && !S.past && names().find((y) => y.k === k && y.x === x), t = n && T.replace(n.re, ' ').replace(/ (?:а|у|в|во|на|про|лофт[а-я]*|ресторан[а-я]*|усадьб[а-я]*|площадк[а-я]*|зал[а-я]*) (?=\S)/g, ' ').trim().replace(/ (?:до|от|с|у|в|на|за)$/, '');
    const a = t && t.includes(' ') ? EV.itemAnswer(`${t}?`, [k, x.id]) : null;
    return a && a.t && !a.go && !a.ch && !/^(?:Записал|Учёл)/.test([].concat(a.t)[0]) ? { ...a, c: a.c || [] } : null;
  };
  function about({ k, x, to, out }, T, q) {
    const nm = nameOf(k, x);
    const tell = / (?:(?:по)?подробнее|расскажи(?:те)?) /.test(T);
    if (k === 'agency') return S.sentAt && !tell ? null : { t: `«${x.name}» берёт ${x.fee}%. Всё вместе под ключ выйдет в ${money(EV.agencySum(x))}.`, go: `agency/${x.id}`, c: [] };
    const sl = EV.slot(k), on = sl.pick === x.id && !sl.off;
    /* «убери из закладок»: смета от этого не меняется. То же на «убери…», если вариант только в закладках */
    const M = (S.b.mine || {})[k] || [], fav = M.includes(x.id), nope = out || (!to && NOPE.test(T));
    if (FAV.test(T) ? nope || / (?:удали|удалить|сними|снять|не нуж[а-я]*) /.test(T) : fav && !on && nope) {
      if (fav) { S.b.mine = { ...S.b.mine, [k]: M.filter((i) => i !== x.id) }; EV.reserve(k); }
      return { t: fav ? `Убрал из закладок: ${nm}.` : `${cap(nm)} и так не в закладках.`, ch: fav };
    }
    if (EV.gone(k).includes(x) && !CALL.test(T) && !(on && (out || NOPE.test(T)))) return { t: EV.goneTxt(k, [x]), c: on ? [EV.anew[k] || cap(EV.otherOf(k))] : [] };
    if (nope) {
      if (S.sentAt) return on && EV.vendorOf(k) && !S.past ? ask2(k) : null;
      if (on) return other(k, false);
      const had = sl.short.includes(x.id); if (had) sl.short = sl.short.filter((i) => i !== x.id);
      return { t: had ? `Убрал из ваших вариантов: ${nm}.` : `${cap(nm)} и так не в смете.`, ch: had };
    }
    if (CALL.test(T)) return phone(k, x);
    if (q && !on && !S.sentAt && !S.past && / (?:выйдет|станет|получится|будет) (?:[а-я]+ )?(?:с|со) /.test(T)) return take(k, x);
    /* «сколько гостей вмещает», «сколько ехать от метро» спрашивают не о цене */
    const many = / сколько (?:[а-я]+ )?(?:гост|человек|людей|мест|метр|минут|ехать|идти|машин|зал|отзыв)/.test(T) && !/ (?:цена|цену|стоит|стоимость|почем|берет) /.test(T);
    if (!many && / (?:сколько|цена|цену|стоит|стоимость|почем|берет) /.test(T)) { if (on) return price(k, T); const d = ['venue', 'catering'].includes(k) && !S.sentAt && !EV.cantPut(k, x) ? EV.sumWith(k, x.id) : 0; return { t: `${nm}: ${priceOf(k, x) || 'цена зависит от декоратора'}.${d ? (k === 'catering' && EV.movesOf(x.id) ? ` Вместе с ним сменится площадка, итог станет ${money(d)}.` : ` Всё вместе с этим вариантом выйдет в ${money(d)}.`) : ''}`, c: S.sentAt ? [] : [`Беру${/^«/.test(nm) ? '' : ':'} ${EV.nx(nm)}`] }; }
    if (q && / свобод/.test(T) && !S.sentAt && !['concept', 'agency', 'coord'].includes(k)) { const g = EV.got(T), no = k === 'venue' && !EV.inPlace(x) ? whyNot(k, x) : null; if (no) return no; return g.dateMode && g.dateMode !== 'none' ? freeIn({ dateMode: g.dateMode, date: g.date, month: g.month, season: g.season, year: g.year }, k, x) : oneDay(`${k}/${x.id}`, false) || dates(); }
    if ((tell || / (?:почему|чем) /.test(T)) && k !== 'coord') return { ...why(k, x), go: `item/${k}/${x.id}` };
    if (/ (?:просмотр|съездить|приехать|встретиться|записаться|запиши|созвон[а-я]*|дегустац[а-я]*) /.test(T)) return visit(k, x);
    if ((FAV.test(T) || / (?:добавь|добавить|сохрани|отложи|запомни|запасн[а-я]*|резерв[а-я]*) /.test(T)) && EV.free(k)) {
      const no = EV.cantPut(k, x); if (no) return no; if (fav) return { t: `${nm} уже в закладках.` };
      if (!sl.short.includes(x.id)) sl.short.push(x.id); S.b.mine = { ...(S.b.mine || {}), [k]: [...M, x.id] }; return { t: `Добавил в закладки: ${nm}. Если первый откажет, спрошу и здесь.`, ch: 1 };
    }
    if (q && !S.sentAt && !S.past && / если /.test(T)) return on ? { t: `${cap(nm)} уже в смете.` } : take(k, x);
    if (q && !to && !SOFT.test(T)) return ofHim(k, x, T) || { t: `Открыл страницу: ${nm}. Там фото, условия и телефон.`, go: `item/${k}/${x.id}`, c: [] };
    /* «хочу посмотреть Красную линию»: посмотреть, а не поставить в смету */
    if (!to && !PICK.test(T) && LOOK.test(T)) return { t: `Открыл страницу: ${nm}.`, go: `item/${k}/${x.id}`, c: [] };
    if (S.past && !tell) { const v = EV.vendorOf(k); return v && on ? { t: `Открыл переписку: ${EV.nm(v)}.`, go: `messages/${v.key}`, c: [] } : null; }
    /* заявки ещё не было: вариант меняется сразу в смете */
    if (S.sentAt && !tell) { const v = EV.vendorOf(k), fr = v && EV.free(k); if (on) return fr ? inSay(v, nm) : { t: `${nm} уже в смете, запрос у ${gv(x, ['него', 'неё', 'него', 'них'])}.` }; if (!fr) return v ? (to || PICK.test(T) ? EV.insteadOf(k, x.id) : ask2(k)) : byVen(k) ? putSent(x) : null; }
    if (to || PICK.test(T) || SOFT.test(T) || / (?:добавь|нужен|нужна) /.test(T)) return on && EV.isOk(blk(k)) ? { t: `${cap(nm)} уже в смете.`, ch: 1 } : take(k, x);
    return { t: `${nm}: ${priceOf(k, x) || low(x.line || '')}. Открыл страницу.`, go: `item/${k}/${x.id}`, c: [] };
  }

  /* ---------------- ответы ---------------- */
  const first = (s) => s.split(',')[0];
  const PERH = / (?:на|за|с) (?:[а-я]+ )?(?:гостя|человека|персону) /, onAll = () => guestsTxt(EV.eaters());
  function price(w, T = '') {
    if (idle(keyOf(w))) return EV.idleSay(keyOf(w)); if (team(w) && !S.b.team.roles[w]) return none(w);
    const e = EV.est(), id = { decor: 'concept', concept: 'concept', tech: 'tech' }[w] || w, s = e.sections.find((x) => x.id === (team(w) ? 'team' : id)); if (!s) return null;
    if (w === 'venue') { const v = EV.venue(S.b.venue.pick); return { t: `${v.short}: ${money(s.sum)}, ${EV.plain(v.unit)}.` }; }
    if (w === 'catering' && PERH.test(T)) return { t: EV.foodSay() };
    if (w === 'catering') return { t: `Кейтеринг выйдет в ${money(s.sum)} на ${onAll()}. Из чего складывается: ${s.rows.filter((r) => r.sum > 0).map((r) => `${low(first(r.who))} ${money(r.sum)}`).join(', ')}.` };
    if (w === 'tech') { const r = s.rows[0]; return { t: `${r.who}: ${money(r.sum)}, ${r.calc}.` }; }
    if (w === 'decor' || w === 'concept') { const m = pickOf('decor'); return { t: `Декор и флористика: ${money(s.sum)}. ${gv(m, ['Соберёт', 'Соберёт', 'Соберёт', 'Соберут'])} ${low(m.name)}.` }; }
    const x = S.b.team.roles[w];
    const m = EV.member(w, x.pick); if (x.off) return { t: `Сейчас этой роли в смете нет. Если вернуть, это ${money(EV.mPrice(m))}: ${m.name}.`, c: S.sentAt || !OFF[w] ? [] : [`Верни ${OFF[w].split(' ')[0]}`] };
    const r = s.rows.find((y) => y.role === w); return { t: `${m.name}: ${money(r.sum)}. В пакете: ${low(EV.plain(r.calc))}.` };
  }
  function phone(k, x) {
    if (!EV.need(k) || !x || (x.manager && !x.manager.name)) return { t: `${cap(RN[k].nom)} у вас ${k === 'venue' ? 'своя' : 'свой'}, контактов у меня нет.` };
    const v = S.sentAt && EV.vendorOf(k), n = EV.phoneOf(x), m = x.manager;
    return { t: `${m ? `${m.name}, ${m.role}` : x.name}: ${n}.`, c: v ? [`Написать ${RN[k].dat}`] : [] };
  }
  function visit(k, x) { setTimeout(() => ACT.visit({ dataset: { v: `${k}/${x.id}` }, closest: () => null }), 420); return { t: k === 'venue' ? 'Выберите день просмотра, площадка подтвердит время.' : k === 'catering' ? `Выберите день дегустации.${x.tasting ? ` ${P().wed ? 'Для пары она' : 'Она'} бесплатная.` : ''}` : 'Выберите, когда удобно созвониться.', go: `item/${k}/${x.id}`, c: [] }; }
  /* дни, когда площадка из сметы не занята по своему календарю. За остальных не обещаем: их спросим */
  const WEEK = [[/ воскресен/, [0], 'воскресеньям'], [/ понедельник/, [1], 'понедельникам'], [/ вторник/, [2], 'вторникам'], [/ четверг/, [4], 'четвергам'], [/ пятниц/, [5], 'пятницам'], [/ суббот/, [6], 'субботам'], [/ будн/, [1, 2, 3, 4, 5], 'будням'], [/ выходн/, [0, 6], 'выходным']];
  function dates(T = '', keep) {
    const b = S.brief, now = EV.T, v = EV.venue(S.b.venue.pick), ven = EV.inSum('venue') && P().region === 'msk'; let y, m;
    if (b.dateMode === 'date' && b.date) { const a = b.date.split('-').map(Number); y = a[0]; m = a[1] - 1; } else if (b.dateMode === 'month') { y = b.year; m = b.month; } else {
      const L = (b.dateMode === 'season' ? EV.SEAS[b.season].m : P().wed ? [4, 5, 6, 7, 8] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).filter((i) => EV.inSeason(v, { dateMode: 'month', month: i }));
      const d = new Date(now); d.setMonth(d.getMonth() + (P().wed ? 4 : 1), 1); while (L.length && !L.includes(d.getMonth())) d.setMonth(d.getMonth() + 1); y = d.getFullYear(); m = d.getMonth(); if (P().wed && b.dateMode === 'none' && m === 4) m = 5;
    }
    const cur = b.dateMode === 'date' && b.date ? +b.date.slice(8) : 0, dow = (d) => new Date(y, m, d).getDay(), W = WEEK.find(([re]) => re.test(T));
    const all = (keep ? EV.freeDays(v.id, y, m).filter(keep) : W ? EV.freeDays(v.id, y, m).filter((d) => W[1].includes(dow(d))) : EV.commonDays(y, m)).filter((d) => new Date(y, m, d) > now && d !== cur).sort((p, q) => p - q).slice(0, 5);
    const far = new Date(y, m, 28) - now > 330 * 864e5, tx = (d) => `${d} ${EV.MGEN[m]}${far ? ` ${y}` : ''}`, same = cur && W && W[1].includes(dow(cur));
    /* «а если в субботу?»: какой день недели сейчас и когда ещё такие дни не заняты */
    const day = W && cur ? `${cap(EV.whenPrep())} это ${same && W[1].length < 2 ? 'и есть ' : ''}${new Date(y, m, cur).toLocaleDateString('ru', { weekday: 'long' })}. ` : '', at = `В ${EV.MPREP[m]}${cur ? '' : ` ${y}`}${W ? ` по ${W[2]}` : ''}`;
    const t = !all.length ? `${day}${at} ${ven ? `площадка ${v.short} занята` : 'подходящих дней нет'}.` : `${day}${at} ${ven ? `площадка ${v.short} по календарю не занята ${cur ? 'ещё ' : ''}` : 'удобные дни: '}${list2(all)} ${EV.MGEN[m]}. ${cur ? 'Если перенести, цены пересчитаю, а про новый день спросим всех заново.' : 'Выберите день, и узнаем, кто свободен.'}`;
    return { t: W || !cur ? t : [whoSay('').t[0], t], c: all.slice(0, 3).map(tx) };
  }
  /* «ведущий свободен в августе?», «а 14 августа свободны?»: отвечаем про эти дни, бриф не трогаем.
     Раздел, о котором спросили; кухня площадки отвечает вместе с ней */
  const dayOf = (w) => { const k = keyOf(w); return !k ? '' : k === 'catering' && own() ? 'venue' : EV.inSum(k) ? k : ''; };
  /* другой день только примеряем: бриф и список подтвердивших остаются прежними */
  const tryOn = (b, fn) => { const o = S.open; try { return EV.withBrief(b, fn); } finally { S.open = o; } };
  function freeIn(g, k, x) {
    if (g.dateMode === 'date' && S.brief.dateMode === 'date' && g.date === S.brief.date) return (x && oneDay(`${k}/${x.id}`, false)) || whoSay(k || '');
    const v = k === 'venue' && x ? x : EV.venue(S.b.venue.pick), ven = k === 'venue' || (EV.inSum('venue') && !k), b = { ...S.brief, date: null, month: null, season: null, ...g }, dt = g.dateMode === 'date' ? g.date.split('-').map(Number) : null, L = dt ? [dt[1] - 1] : g.dateMode === 'season' ? EV.SEAS[g.season].m : [g.month];
    const to = toTxt(g), mv = EV.exactDate() ? 'Перенести на' : 'Выбрать', go = [`${mv} ${to}`], when = EV.exactDate() ? 'если перенесёте' : 'когда выберете день';
    if (ven && !L.some((m) => EV.inSeason(v, { dateMode: 'month', month: m }))) return { t: `Площадка ${v.short} работает ${EV.seasonTxt(v)}. ${dt || L.length === 1 ? `На ${low(EV.MNOM[L[0]])}` : 'На это время'} подберу другую.`, c: go };
    return tryOn(b, () => {
      if (dt && ven && EV.busyOnDate(v)) { const f = EV.nearDays(v).sort((p, q) => p - q); return { t: `${cap(EV.whenPrep())} площадка ${v.short} занята.${f.length ? ` Рядом не заняты ${EV.daysTxt(f)}.` : ''}`, c: f.map((i) => `${mv} ${EV.dayShort(i)}`) }; }
      const on = x ? [cardOf(`${k}/${x.id}`)] : EV.vendors().filter((y) => !k || y.id === k), f = on.filter((y) => EV.avail(y.key).st === 'free'); if (!dt && !f.length && !k) return dates();
      return { t: `${f.length ? freeTxt(f) : x ? `${x.name} про ${to} ещё не ${gv(x, ['отвечал', 'отвечала', 'отвечало', 'отвечали'])}.` : `Про ${to} ${k && on[0] ? accv(on[0]) : 'никого'} ещё не спрашивали.`}${on.length > f.length ? ` ${f.length ? 'Остальных спросим' : 'Спросим'}, ${when}.` : ''}`, c: go };
    });
  }
  /* «как добираться зимой?» спрашивают про дорогу, «а если зимой?» — про дату. Дату меняем, только когда в вопросе нет ничего, кроме неё */
  const WHEN = / (?:а|и|ну|в|во|на|к|если|что|как|насчет|про|тебе|вам|можно|может|лучше|хочу|хотим|давай|давайте|перенес[а-я]*|перенос[а-я]*|сдвин[а-я]*|передвин[а-я]*|дешевле|дороже|сколько|стоит|стоить|будет|выйдет|обойдется|получится|изменится|это|нам|мы|у|нас|свад[а-я]*|корпоратив[а-я]*|праздник[а-я]*|мероприяти[а-я]*|юбиле[а-я]*|день|дня|рождения|сыграть|сделать|провести|проведем|устроить|отметить|цен[аыу]|стоимость|смета|или|тогда|все|же|бы|ли|проект|посчита[а-я]*|посмотр[а-я]*|целиком|начале|середине|конце|подойд[а-я]*|подходит|годится|удобно|решил[аи]|определил[а-я]*|передумал[аи]|выбрал[аи]|договорил[а-я]*|назначил[аи]|планируем|точно|окончательно|наконец|то|таки|именно|банкет[а-я]*|торжеств[а-я]*|понедельник[а-я]*|вторник[а-я]*|четверг[а-я]*|пятниц[а-я]*|суббот[а-я]*|воскресень[а-я]*|дат[ауые]|числ[оа]|пусть|ставь|ставим|поставь|поставьте|измени|поменяй|поменяйте|новая|новую|новый|теперь|хорошо|да|нет|ок|пожалуйста|женимся|поженимся|пожениться|играем|сыграем|гуляем|празднуем|проводим|пройдет|состоится|час[а-я]*|утра|вечера|наш[а-я]*|я|зим[а-я]*|лет[а-я]{1,2}|весн[а-я]*|осен[а-я]*|январ[а-я]*|феврал[а-я]*|март[а-я]*|апрел[а-я]*|ма[йяею]|июн[а-я]*|июл[а-я]*|август[а-я]*|сентябр[а-я]*|октябр[а-я]*|ноябр[а-я]*|декабр[а-я]*|\d+|год[а-я]*|г)(?= )/g;
  EV.onlyWhen = (T) => !T.replace(WHEN, '').trim();

  const COND_Q = [[/ парков/, 'Парковка'], [/ (?:алкогол|сво[а-я]+ напит|вино |вина |спиртн|пробков)/, 'Свой алкоголь'], [/ (?:ночев|переноч|ночлег|номера |остаться на ночь |на ночь остат)/, 'Ночёвка'], [/ (?:регистрац|церемон)/, 'Выездная регистрация'], [/ (?:свой|своего) торт/, 'Свой торт'], [/ гардероб/, 'Гардероб'], [/ сцен[аыу] /, 'Сцена']];

  /* то, что в проекте уже решено, Брифик знает сам: кто, где, какое меню */
  const FILL = / (?:а|и|ну|у|с|со|насчет|про|нас|меня|вас|наш|наша|наше|наши|мой|моя|мое|будет|сейчас|там|это|в|на|по|проекте|смете|подборке|нашей|нашем|стоит|выбран|выбрана|выбрали|напомни|напомните|скажи|подскажи|свадьбе|мероприятии|корпоративе|празднике)(?= )/g;
  const DOES = [...WHAT.map(([k, re]) => [k, { test: (T) => / кто (?:[а-я]+ )*(?:занимает|займет)ся /.test(T) && re.test(T) }]), ['video', / кто (?:[а-я]+ )*(?:снимает|снимет|снимать) (?:[а-я]+ )*видео /], ['photo', / кто (?:[а-я]+ )*(?:снимает|снимет|снимать|фотографир[а-я]*) /], ['host', / кто (?:[а-я]+ )*(?:ведет|вести|проведет|проводит) /], ['music', / кто (?:[а-я]+ )*(?:играет|играть|сыграет|поет|петь|споет) /], ['catering', / кто (?:[а-я]+ )*(?:готовит|приготовит|готовить|кормит|накормит) /], ['decor', / кто (?:[а-я]+ )*(?:украшает|украсит|украшать|оформляет|оформит|оформлять) /], ['tech', / кто (?:[а-я]+ )*(?:звук|звуком|свет|светом|технику|техникой|экран|колонки) /]];
  const reasons = (k, x, n) => (k === 'venue' ? EV.whyVenue(x, 5) : k === 'catering' ? EV.whyCater(x, 4) : k === 'concept' ? EV.whyConcept(x) : EV.whyMember(x, 4)).filter((s) => !/^Свобод/.test(s)).slice(0, n).map((s) => ` ${s}.`).join('');
  function menu() {
    if (!EV.inSum('catering')) return whoIs('catering');
    if (own()) { const v = pickOf('venue'); S.ask = { k: 'venue', t: 'Какие блюда будут на банкете?' }; return { t: `Кейтеринг от площадки, меню ${money(EV.ownPer(v))} на гостя. Спросить, какие будут блюда?`, c: ['Спросить площадку'] }; }
    const c = pickOf('catering'), p = (c.packs || []).find((x) => new RegExp(S.brief.format || 'Банкет', 'i').test(x.name)) || (c.packs || [])[0];
    return { t: `${p ? `${p.name}: ${p.note}. ` : ''}${cap(EV.cMenu(c))}. Обслуживание и бар посчитаны отдельно.` };
  }
  function whoIs(k) {
    if (idle(k)) return EV.idleSay(k);
    if (k !== 'concept' && !EV.need(k)) return EV.have().includes(k) ? { t: `${cap(RN[k].nom)} у вас ${RN[k].pl ? 'свои, в смету не входят' : `${k === 'venue' ? 'своя' : 'свой'}, в смету не входит`}.` } : S.past ? { t: `${itemNom(k)} в смету не ${RN[k].pl ? 'входят' : 'входит'}.` } : none(k);
    if (k === 'concept') { const c = pickOf(k); return { t: `Концепция «${c.name}».${reasons(k, c, 2)}` }; }
    if (k === 'catering' && own()) { const v = pickOf('venue'), s = EV.est().sections.find((x) => x.id === 'catering'); return { t: `Кейтеринг от площадки ${v.short}: ${money(s.sum)} на ${onAll()}.${only() ? ' Другой сюда пригласить нельзя.' : ` Другой тоже можно, ${EV.foodOf(v).fee ? `сбор ${money(EV.foodOf(v).fee)} с гостя` : 'без сбора'}.`}`, c: S.sentAt ? undefined : [only() ? 'Хочу другой кейтеринг' : 'Другой кейтеринг'] }; }
    if (team(k)) { const x = S.b.team.roles[k]; if (!x) return none(k); if (x.self) return { t: `${cap(RN[k].nom)} у вас ${RN[k].pl ? 'свои' : 'свой'}, в смету не ${RN[k].pl ? 'входят' : 'входит'}.` }; if (x.off) return price(k); }
    const v = S.sentAt && EV.vendorOf(k), d = v && S.deals[v.id];
    if (v) return { t: `${v.role}: ${EV.nx(EV.nm(v))}, ${money(v.sum)}.${S.past || !d ? '' : ` ${EV.dealTxt(d)}.`} Телефон ${v.phone}.`, c: S.past ? [] : [`Написать ${RN[k].dat}`] };
    const x = pickOf(k);
    if (k === 'venue') return { t: `${x.name}: ${plc(x)}, ${money(x.price)}.${reasons(k, x, 2)}` };
    if (k === 'catering') { const s = EV.est().sections.find((y) => y.id === 'catering'); if (!s) return { t: 'Кейтеринга в смете нет.', c: ['Добавь кейтеринг'] }; return { t: `${x.short}: ${money(s.sum)} на ${onAll()}.${reasons(k, x, 1)}` }; }
    return { t: `${k === 'decor' ? 'Декоратор' : k === 'tech' ? 'Звук и свет' : EV.roleOf({ id: k, name: EV.roleName(k) }, x)}: ${EV.nx(x.name)}, ${money(EV.mPrice(x))}.${reasons(k, x, 2)}` };
  }
  /* где площадка и сколько до неё ехать */
  const wayTxt = (v) => `${v.short}: ${v.where.replace(' · ', ', ')}.${/^~/.test(v.road) ? ` Дорога из центра займёт около ${v.road.replace(/^~/, '').replace(' из центра', '')}.` : /\d/.test(v.road) && !v.where.includes(v.road) ? ` Это ${v.road}.` : ''}${v.metro && !v.where.includes(v.metro) ? ` Рядом метро «${v.metro}».` : ''}`;
  /* программу дня составляет организатор, до неё у нас только ориентир. Где нужен один фотограф, время обсуждают с ним самим */
  const exact = () => ` Точное время ${!EV.progFits() ? 'согласуете с подрядчиком' : byAg() ? 'поставит агентство' : P().kind === 'event' ? 'поставит ведущий' : 'поставит координатор'}.`;
  /* во сколько подрядчик будет на площадке */
  function come(k) {
    const id = k === 'concept' ? 'decor' : k, v = EV.vendorOf(id), L = EV.timing(); if (!v || !L.length) return null;
    const x = L.find((i) => i.who.includes(id)), n = cap(EV.nm(v)), e = EV.tm.early();
    if (id === 'decor' || id === 'tech') return { t: `${n}: монтаж с ${e}, к приезду гостей всё будет готово.`, c: [] };
    if (id === 'coord') return { t: `${n} на площадке с ${e}, с самого монтажа.`, c: [] };
    if (id === 'photo' || id === 'video') { const z = EV.shootEnd(v); return { t: z ? `${n}: съёмка с ${L[0].t} до ${z}.` : `${n}: съёмка с ${L[0].t}, когда собираются гости.`, c: [] }; }
    return x ? { t: `${n} ${gv(v, ['начинает', 'начинает', 'начинает', 'начинают'])} примерно в ${x.t}, это «${x.title}».`, c: [] } : null;
  }
  /* когда что по программе: до отправки это ориентир */
  const PART = [[/ (?:церемон|регистрац|роспис)/, /регистрац/i], [/ (?:банкет|ужин|застоль|тост)/, /Банкет|Ужин|тост/i], [/ (?:фуршет|фотосесс)/, /Фуршет|фотосесс/i], [/ (?:танец|танц|дискотек)/, /танец|танц/i], [/ торт/, /Торт/i], [/ награжд/, /Награжд/i], [/ (?:сбор гостей|собираются|собираемся|съезжаются|гости (?:[а-я]+ )?(?:приед|приезж|прид|приход)[а-я]*|(?:приед|приезж|прид|приход)[а-я]* гости) /, /Сбор/i], [/ открыти/, /Открыти/i]];
  /* сколько работает: ведущий, съёмка, музыка, аренда */
  function stay(w) {
    if (w === 'venue') { const v = EV.venue(S.b.venue.pick); return { t: `${v.short}: ${v.unit}.`, c: [] }; }
    const v = team(w) && EV.vendorOf(w); if (!v) return null;
    const n = cap(EV.nm(v)), h = (/(\d+)\s*ч/.exec(v.what) || [])[1];
    if (w === 'photo' || w === 'video') { const r = come(w); return r && h ? { t: r.t.replace(': ', `: ${h}\u00a0${plural(+h, ['час', 'часа', 'часов'])}, `), c: [] } : r; }
    return h ? { t: `${n}: ${w === 'host' ? EV.packTxt(v) : low(EV.plain(v.what))}.`, c: [] } : / сет/.test(v.what) ? { t: `${n}: ${low(EV.plain(v.what))}.`, c: [] } : come(w);
  }
  function hours(T) {
    const L = EV.timing(); if (!L.length) return null;
    if (/ (?:закончи[а-я]*|заканчива[а-я]*|кончится|финал[а-я]*|заверш[а-я]*|разъед[а-я]*|разъезж[а-я]*|разойд[а-я]*|расходятся|уед[а-я]*|уезжа[а-я]*|домой) /.test(T)) return { t: `Ориентир: финал в ${L[L.length - 1].end}.${exact()}`, c: [] };
    /* «что после ужина?» — следующий этап, «что будет в 18:00?» — тот, что идёт в это время */
    const say = (x) => x && { t: `${x.title}: примерно с ${x.t} до ${x.end}.${exact()}`, c: [] }, p = PART.find(([re]) => re.test(T)), i = p ? L.findIndex((x) => p[1].test(x.title)) : -1, near = / что (?:[а-я]+ ){0,3}(после|перед|до) /.exec(T), at = !p && CLOCKQ.exec(T);
    if (at) { const from = (s) => { const [h, m] = s.split(':'); return (h * 60 + +m - L[0].t.split(':')[0] * 60 - L[0].t.split(':')[1] + 1440) % 1440; }, o = from(`${+at[1] < 12 && !/ утра $/.test(T) && !(+at[1] < 6 && / ночи $/.test(T)) ? +at[1] + 12 : at[1]}:${at[2] || 0}`); return say(L.find((x) => from(x.t) <= o && o < from(x.end))) || { t: `Мероприятие идёт с ${L[0].t} до ${L[L.length - 1].end}.`, c: [] }; }
    if (near && p && i >= 0) return say(L[near[1] === 'после' ? i + 1 : i - 1]) || { t: near[1] === 'после' ? `После этого финал, в ${L[i].end}.` : `С этого всё начинается, в ${L[i].t}.`, c: [] };
    /* выездной регистрации может и не быть: тогда называем начало */
    return say(L[i]) || (p && P().wed && p[1].test('регистрация') ? { t: `Выездной регистрации сейчас нет: начало в ${L[0].t}, ${low(L[0].title)}.`, c: EV.ven().ceremony ? ['Добавь выездную регистрацию'] : [] } : null);
  }
  const CLOCKQ = / что (?:(?:будет|у|нас|там|идет|происходит|по|программе|начинается|начнется) )*(?:в|к) (\d{1,2})(?:[: .](\d\d))?(?: час(?:а|ов)?)?(?: (?:утра|дня|вечера|ночи))? $/;
  const HOW = / (?:когда|через сколько|как быстро|как скоро|сколько ждать|срок[а-я]*|долго) /, HOUR = / (?:когда|во сколько|в котором часу|к скольки|со скольки|с какого времени) /, COME = / (?:приед[а-я]*|приезж[а-я]*|придет|придут|приход[а-я]*|подъед[а-я]*|начн[а-я]*|начин[а-я]*|начало|заед[а-я]*|заезж[а-я]*|на площадке|на месте) /;
  /* «сколько всего выходит?», «какая общая сумма?», «во сколько это обойдётся?» */
  const PERG = EV.PERG = / (?:на|за|с) (?:одного |каждого )?(?:гостя|человека) /;
  const TOTAL = / сколько (?:(?:это|все|весь|вся|нам|мне|мы|у|нас|вместе|всего|в|целом|общем|итоге|сумме|сейчас|теперь|уже|проект|свадьба|праздник|корпоратив|мероприятие|денег|рублей|примерно|тогда) ){0,5}(?:выходит|вышло|получилось|получится|обойд[а-я]*|обход[а-я]*|уйдет|уходит|ушло|потрат[а-я]*|тратим|заплат[а-я]*|платим|насчитал[а-я]*) | (?:какая|какова|какой|общая|итоговая|полная|общий|итоговый) (?:(?:сейчас|теперь|у|нас|будет|выходит|получается|получилась|вышла|итоговая|общая|полная|вся|общий) )*(?:сумма|стоимость|цена|итог) | сколько (?:(?:это|все|выходит|получается) )*(?:в (?:итоге|сумме|целом)|итого) /;
  const LONG = / (?:сколько (?:по времени |времени )?(?:длится|длиться|продлится|будет длиться|идет|будет идти|займет|(?:будет |будут )?(?:работа|снима|игра)(?:ет|ют|ть)|вед[её]т|будет вести)|как долго|сколько часов|до скольки|до какого часа|до которого часа) /, ALLDAY = / (?:свадьб[а-я]*|корпоратив[а-я]*|праздник[а-я]*|мероприяти[а-я]*|вечер[а-я]*|программ[а-я]*|юбиле[а-я]*|день рождения|все|гуля[а-я]*) /;
  /* «во сколько приедет ведущий», «когда банкет», «когда пришлют фото»: одинаково до и после отправки */
  EV.hourAnswer = (T, w) => {
    if (S.past || / (?:плат[а-я]*|оплат[а-я]*|предоплат[а-я]*|дегустац[а-я]*|эскиз[а-я]*|договор[а-я]*|приглас[а-я]*|приглаш[а-я]*|меню|выбира[а-я]*|выбрать|закр[а-я]*) /.test(T)) return null;
    if ((w === 'photo' || w === 'video') && HOW.test(T) && / (?:готов[а-я]*|отдад[а-я]*|отда[а-я]*|пришл[а-я]*|получим|срок[а-я]*|ждать|будут) /.test(T)) { const v = EV.vendorOf(w), r = v && EV.readyAt(w, v.key.split('/')[1]); if (r) return { t: `${cap(EV.nm(v))}: ${r}.`, c: [] }; }
    if (w === 'tech' && EV.inSum('tech')) { const r = EV.kitSay(T, pickOf('tech')); if (r) return r; }
    if (LONG.test(T)) { const L = EV.timing(); if (PART.some(([re]) => re.test(T))) return hours(T); if (L.length && (!w || w === 'concept') && ALLDAY.test(T)) return { t: `Примерно с ${L[0].t} до ${L[L.length - 1].end}.${exact()}`, c: [] }; if (w && (['photo', 'video', 'host', 'coord'].includes(w) || (w === 'music' && / (?:музыкант[а-я]*|групп[а-я]*|дуэт[а-я]*|вокалист[а-я]*|саксофонист[а-я]*) /.test(T)) || !/ (?:до скольки|до какого часа|до которого часа|ехать|добираться|доехать|шуметь|гулять) /.test(T))) { const r = stay(w); if (r) return r; } }
    if (CLOCKQ.test(T) || (/ что (?:[а-я]+ ){0,3}(?:после|перед|до) /.test(T) && PART.some(([re]) => re.test(T)))) return EV.asked().length > 1 ? hours(T) : null;
    if (!HOUR.test(T)) return null;
    return (w && w !== 'venue' && COME.test(T) && come(w)) || hours(T);
  };
  function known(T, w, q) {
    const hr = q && EV.hourAnswer(T, w); if (hr) return hr;
    const p = P(), g = guestsTxt(S.brief.guests), bare = T.replace(FILL, '').trim().split(' '), wh = /^(?:кто|какой|какая|какое|какие|что|есть)$/.test(bare[0]);
    if (/ (?:что|какое|какая|какие|чем|есть) (?:[а-я]+ ){0,2}(?:меню|еда|еды|едим|кормят|накормят|кормить|блюда|столе|столах|(?:будем|будут|будет) (?:есть|кушать)) /.test(T) && !/ (?:детск|веган|вегет|аллерг|халял|кошер|постн)/.test(T)) return menu();
    if ((q || / (?:сколько|почем|цена) /.test(T)) && / торт/.test(T) && !/ (?:свой|своего|принести|привезти|заказать) /.test(T)) { const r = ((EV.est().sections.find((x) => x.id === 'catering') || {}).rows || []).find((x) => /^Торт/.test(x.who)); if (r) return { t: `${r.who}, ${money(r.sum)}. ${own() ? 'Печёт кондитер площадки.' : 'Начинку выберете на дегустации.'}` }; }
    const does = (DOES.find(([, re]) => re.test(T)) || [])[0], k = does || (wh && w && bare.length === 2 && !/^какие$/.test(bare[0]) ? w : null);
    if (k) return whoIs(k);
    if (S.sentAt && !S.past && w && / (?:лучше|лучший|лучшая|посовет[а-я]*|советуешь|советуете|порекоменд[а-я]*|рекоменд[а-я]*|какие|кто еще|еще есть) /.test(T)) {
      if (w === 'catering' && own()) return whoIs(w);
      const id = w === 'concept' ? 'decor' : w, v = EV.vendorOf(id); if (v && EV.anew[id]) return { t: `${v.role} у вас уже есть: ${EV.nx(EV.nm(v))}. Если хотите, покажу и других.`, c: [EV.anew[id]] };
    }
    if (w && !S.past && w !== 'concept' && !EV.inSum(keyOf(w)) && / (?:лучше|лучший|лучшая|посовет[а-я]*|советуешь|советуете|порекоменд[а-я]*|рекоменд[а-я]*) /.test(T)) return none(keyOf(w));
    if (w && EV.slot(w) && !S.sentAt && / (?:лучше|лучший|лучшая|посовет[а-я]*|советуешь|советуете|порекоменд[а-я]*|рекоменд[а-я]*) /.test(T)) {
      if (w === 'catering' && only()) return { t: onlyTxt(), c: ['Хочу другой кейтеринг'] };
      const x = w === 'venue' ? EV.venue(EV.slot(w).short[0]) : w === 'catering' ? EV.caterer(EV.slot(w).short[0]) : w === 'concept' ? EV.concept(EV.slot(w).short[0]) : EV.member(w, EV.slot(w).short[0]);
      if (x) return { t: `Мой совет: ${nameOf(w, x)}.${reasons(w, x, 2)}` };
    }
    if (q && (ROOM.test(T) || (/ мест[ао]? /.test(T) && / хват/.test(T)) || / (?:сколько|максимум) (?:[а-я]+ ){0,2}(?:гостей|людей|человек) (?:[а-я]+ )?(?:можно|максимум|войдет|разреш[а-я]*) | максимум (?:гостей|людей|человек) /.test(T))) { const v = EV.venue(S.b.venue.pick), n = EV.read(T).guests, ok = v.cap >= n; if (n && n !== S.brief.guests) return { t: `${ok ? 'Да' : 'Нет'}, площадка ${v.short} принимает до ${v.cap} гостей.${ok || S.sentAt ? '' : ` На ${n} подберу другую.`}`, c: S.past ? [] : [!ok && S.sentAt ? `Другая площадка на ${guestsTxt(n)}` : `Будет ${guestsTxt(n)}`] }; return { t: `Площадка ${v.short} принимает до ${v.cap} гостей, у вас ${g.replace(/\s+гост[а-я]*$/, '')}.` }; }
    if (q && / сколько (?:у нас |у меня |будет |всего )*(?:гостей|человек) | сколько нас(?: всего| будет)* $/.test(T)) return { t: !EV.headsTxt() ? 'Число гостей вы не называли. На цены в вашей смете оно не влияет.' : S.past ? `Было ${g}.` : S.sentAt ? `Сейчас ${g}. Напишите другое число, и я передам его подрядчикам.` : `${S.brief.guestsKnown ? 'В брифе' : 'Число гостей вы не называли, пока считаю примерно на'} ${g}. Напишите ${S.brief.guestsKnown ? 'другое' : 'своё'} число, и я пересчитаю смету.` };
    if (/ (?:сколько|что|чего) (?:вы|ты) (?:берете|берешь|стоите|стоишь) | (?:стоит|стоят|стоимость|цена) (?:ваш[а-я]* |этот |сам )*(?:сервис[а-я]*|платформ[а-я]*|услуг[а-я]*|ивентариум[а-я]*|подписк[а-я]*) | ваш[а-я]* (?:услуг[а-я]*|комисси[а-я]*) /.test(T)) return { t: 'Для вас бесплатно: комиссию платит подрядчик. С подрядчиками вы рассчитываетесь напрямую, по их ценам.' };
    if (/ (?:монтаж[а-я]*|заезд[а-я]*|застройк[а-я]*) /.test(T) && q) return { t: `Монтаж обычно начинают за четыре часа до сбора гостей, это около ${EV.tm.early()}.${exact()}` };
    if (!w && / (?:кому|куда) (?:[а-я]+ )?(?:по)?звон[а-я]* /.test(T)) {
      const c = S.sentAt && EV.vendorOf('coord'); if (S.past) return { t: 'Телефоны подрядчиков остались в сообщениях.', go: 'messages', c: [] };
      return c ? { t: `Координатор ${c.name}, ${c.phone}: решает всё, что касается дня ${p.wed ? 'свадьбы' : 'мероприятия'}. Телефоны остальных в сообщениях.`, c: ['Написать координатору'] } : S.sentAt ? { t: sole() ? 'Телефон в сообщениях, в шапке переписки.' : 'Телефоны всех подрядчиков в сообщениях, у каждого в шапке переписки.', go: 'messages', c: [] } : { t: `Пока никому: написать могу я. Если хотите поговорить напрямую, телефон есть на странице ${sole() ? 'подрядчика' : 'каждого'}.`, c: [EV.restChip()].filter(Boolean) };
    }
    if (/ (?:дресс код|дресскод|что (?:лучше )?наде(?:ть|вать)|во что одеться|как одеться) /.test(T)) {
      const L = (EV.concept(S.b.concept.pick).palette || []).map((x) => x[1]).filter((x) => !(p.wed && /^бел/.test(x))); if (L.length) return { t: `Гостям подойдут цвета оформления: ${L.join(', ')}.${p.wed ? ' Белый лучше оставить невесте.' : ''}` };
    }
    if (!S.sentAt) {
      if (/ (?:договор[а-я]*|контракт[а-я]*) /.test(T)) return { t: 'Договор подпишете с каждым подрядчиком напрямую, когда он подтвердит дату. Сроки и напоминания соберу в план.' };
      if (/ (?:оплат[а-я]*|плат(?:ить|им|ит|ят)|заплат[а-я]*|предоплат[а-я]*|аванс[а-я]*|рассчит[а-я]*с[яь]) /.test(T)) {
        const how = `Сейчас платить не нужно. Подрядчикам платите напрямую по договору: сначала предоплата, остаток перед ${p.w.done && p.wed ? 'свадьбой' : 'мероприятием'}.`, sum = w && / сколько /.test(T) && EV.inSum(keyOf(w)) && price(w);
        return { t: sum ? [].concat(sum.t, how) : how };
      }
      if (/ (?:во сколько|когда|в котором часу) (?:[а-я]+ ){0,2}(?:начало|начина[а-я]*|начнем|начнется|старт|сбор|приезжать|приезжают) /.test(T)) { const L = EV.timing(); if (L.length) return { t: `Ориентир: в ${L[0].t} ${low(L[0].title)}, финал в ${L[L.length - 1].end}.${exact()}` }; }
    }
    return null;
  }

  /* условие площадки обычной фразой */
  const condSay = (n, t) => {
    if (n === 'Ночёвка') return t === 'нет' ? 'Остаться на ночь здесь нельзя.' : `Да, можно остаться на ночь: ${t}.`;
    if (n === 'Парковка') return /^на \d/.test(t) ? `Своя парковка ${t}.` : `Парковка ${t}.`;
    if (n === 'Свой алкоголь') return t === 'нельзя' ? 'Свой алкоголь привозить нельзя.' : `Свой алкоголь привозить можно${t === 'можно' ? '' : `, ${t}`}.`;
    if (n === 'Свой торт') return 'Да, свой торт привезти можно.';
    if (n === 'Выездная регистрация') return `Регистрация проходит ${t}.`;
    return `${n}: ${t}.`;
  };
  /* общие вопросы о проекте («что вообще нужно?», «с чего начать?») знаем сами, площадку о них не спрашиваем */
  const FEST = '(?:свадьб|мероприяти|праздник|корпоратив|юбиле|вечеринк|торжеств|организаци)[а-я]*';
  const WHOLE = new RegExp(`^ (?:(?:а|и|ну|скажи|подскажи) )*(?:что|чего|кто|какие|кого)(?: (?:еще|вообще|уже|нам|мне|нибудь|обычно|подрядчики|специалисты|я|мы|у|нас|меня|тут|сейчас|из))* (?:нужно|нужны|нужен|надо|требуется|потребуется|понадобится|понадобятся|не хватает|забыл[аи]?|забыто|упустил[аи]?|готово|сделано|подобрано|есть)(?: (?:еще|уже|вообще|нам|мне|для|на|к|в|нашей|нашего|проекте|проект|смете|подрядчики|${FEST}))* $`);
  /* «что ещё посоветуешь?», «что ещё добавить?» */
  const ANYELSE = /^ (?:(?:а|и|ну) )*(?:что|кого|чего) (?:(?:ты|вы|можешь|можете|можно|стоит|нам|мне) )*еще (?:(?:ты|вы|можешь|можете|можно|стоит|нам|мне) )*(?:посовет|предлож|порекоменд|добав)[а-я]* (?:(?:нам|мне|в|к|смету|смете) )*$|^ (?:(?:а|и|ну) )*что (?:ты |вы )?(?:можешь |можете |стоит |можно )?(?:посовет|предлож|порекоменд|добав)[а-я]* еще $/;
  const BASE = ['venue', 'catering', 'host', 'photo', 'music', 'decor', 'tech'];
  /* в смете раздел называется «Оформление» */
  const parts = (L, f) => EV.partsTxt(L, f).replace(/декора?(?![а-я])/, f === 1 ? 'оформления' : 'оформление');
  function common(T, w) {
    if (S.past) return null;
    const sent = !!S.sentAt;
    if (!w && / (?:скидк[а-я]*|(?:по)?торг(?:у[а-я]*|ова[а-я]*)?) /.test(T)) return { t: 'Скидку каждый подрядчик решает сам. Напишите, у кого её попросить, и я передам.', c: ['Как сэкономить?'] };
    if (!w && (WHOLE.test(T) || ANYELSE.test(T) || / (?:все ли|ничего не) (?:[а-я]+ )?(?:готово|учли|учтено|забыл[аи]?|упустил[аи]?) /.test(T))) {
      const all = every(), mine = EV.have(), on = EV.asked().filter((k) => EV.inSum(k)); if (!on.length) return null;
      const need = BASE.filter((k) => all.includes(k)), free = (k) => !EV.inSum(k) && !mine.includes(k), no = need.filter(free), more = no.length ? no : all.filter((k) => !BASE.includes(k) && free(k));
      const sum = money(EV.total()), head = / (?:вообще|обычно|для) /.test(T), few = head && no.length < 4;
      const his = mine.length ? `${cap(EV.partsTxt(mine, 0))} у вас ${EV.partsGv(mine, ['свой', 'своя', 'свои'])}. ` : '', els = his && ' остальное';
      const now = !few ? `В смете уже ${parts(on, 0)}: ${sum}.` : no.length ? `В смете уже всё${els}, кроме ${parts(no, 1)}: ${sum}.` : `Всё${els || ' это'} уже в смете: ${sum}.`;
      return { t: [head ? `Обычно это ${parts(need, 0)}.` : '', `${his}${now}${more.length && !(few && no.length) ? ` ${no.length ? 'Можно' : 'Ещё можно'} добавить ${parts(more, 2)}.` : ''}`].filter(Boolean), c: more.length ? [`Добавь ${parts([more[0]], 2)}`] : undefined };
    }
    if (/ (?:с чего|с кого) (?:[а-я]+ ){0,3}нач[а-я]* | первым делом | (?:что|кого) (?:[а-я]+ ){0,2}(?:сначала|в первую очередь) /.test(T)) return sent ? EV.answer('Что дальше?') : byAg() ? { t: nx(), ...nxC() } : EV.inSum('venue') && !EV.settledIn('venue') ? { t: ['Начните с площадки: от неё зависят дата и кейтеринг.', 'Потом посмотрите остальных и узнайте, кто свободен.'], c: ['Сравни площадки'] } : { t: ['Посмотрите, кто в смете, и замените, кого хочется.', nx()] };
    if (/ (?:заброниров[а-я]*|брониров[а-я]*|бронь) /.test(T) && / (?:когда|за сколько|заранее|пора|рано|поздно|успе[а-я]*) /.test(T)) { if (sent) return { t: 'Подрядчикам уже написали. Окончательно дату закрепят договор и предоплата.', c: ['Что дальше?'] }; const n = EV.daysLeft(); return n ? { t: `Лучше не откладывать: до ${P().w.gen} ${n} ${plural(n, ['день', 'дня', 'дней'])}. ${sole() ? 'Могу спросить про дату: ответ придёт за сутки.' : 'Могу написать всем сразу: за сутки узнаете, кто свободен.'}`, c: [EV.restChip()].filter(Boolean) } : { t: `Чем раньше, тем больше выбор. Могу спросить${sole() ? '' : ' у всех'}, какие дни ${sole() ? '' : 'у них '}свободны.`, c: [EV.restChip(), 'Когда лучше?'].filter(Boolean) }; }
    if (w === 'venue' && / как (?:[а-я]+ ){0,2}выб[а-я]* /.test(T)) { const n = sent ? 0 : EV.venuePool().fit.length; return { t: ['Сначала вместимость и дата, потом кейтеринг и дорога.', n > 1 ? `По вашему запросу ${plural(n, ['подходит', 'подходят', 'подходят'])} ${n} ${plural(n, ['площадка', 'площадки', 'площадок'])}, их можно поставить рядом и сравнить.` : ''].filter(Boolean), c: sent ? ['Другая площадка'] : n > 1 ? ['Сравни площадки'] : [] }; }
    if (P().wed && / (?:загс[а-я]*|расписаться|расписываться) /.test(T)) { const x = EV.inSum('venue') && EV.ven(); return { t: !x ? 'Заявление в ЗАГС подаёте сами, это отдельно от подрядчиков.' : x.ceremony ? `Заявление в ЗАГС подаёте сами, а церемонию можно провести на площадке: регистрация ${EV.cer(x)}.` : 'Заявление в ЗАГС подаёте сами. На этой площадке выездной регистрации нет: распишетесь в ЗАГСе, а гости приедут сразу на праздник.' }; }
    return null;
  }
  /* что привезёт прокат: состав, экран, микрофоны, когда монтаж и до скольки остаётся техник */
  const KITQ = / (?:экран|проектор|презентац|слайд|микрофон|колонк|пульт|генератор)[а-я]* /;
  EV.kitSay = (T, x) => {
    if (/ (?:почему|цен[ауые]|стоимость|стоит|стоят|почем|телефон|номер|свобод[а-я]*|занят[а-я]*|отзыв[а-я]*|друг[а-я]*|дешев[а-я]*|подешев[а-я]*|сво[а-я]+|посуд[а-я]*|скатерт[а-я]*|салфет[а-я]*|официант[а-я]*|уборк[а-я]*) /.test(T)) return null;
    const c = EV.kitOf(x), L = c.items.map((i) => low(i[0]));
    if (/ (?:монтаж[а-я]*|смонтир[а-я]*|привез[а-я]*|приед[а-я]*|постав[а-я]*|настро[а-я]*) /.test(T) && / (?:когда|во сколько|за сколько|успе[а-я]*) /.test(T)) { const m = (c.conds || []).find((i) => i[0] === 'Монтаж'); return m ? { t: `${x.short}: монтаж ${m[1]}.` } : null; }
    if (/ (?:техник|техники|остан[а-я]*|остает[а-я]*|уед[а-я]*|уезжа[а-я]*|весь вечер|до конца) /.test(T)) return { t: ['Техник смонтирует и настроит всё до гостей, на вечер не остаётся.', 'Техник останется на весь вечер.', 'Два техника останутся на весь вечер.'][x.kit.stay] };
    const one = [[/ (?:экран|проектор|презентац|слайд)/, /экран/i], [/ (?:микрофон|колонк)/, /звук/i], [/ генератор/, /генератор/i]].find(([re]) => re.test(T)), t = one && L.find((i) => one[1].test(i));
    if (one) return t ? { t: `${/ (?:есть|будет|ли) /.test(T) && !/ (?:как[а-я]+|сколько) /.test(T) ? `Да, ${t}` : cap(t)} уже в комплекте.` } : null;
    return / (?:входит|включен[ао]?|включает|состав[а-я]*|комплект[а-я]*|привезут) /.test(T) || / (?:что за|как(?:ой|ая|ие|ое)) (?:[а-я]+ ){0,2}(?:техник|звук|свет|оборудован|аппаратур|комплект)[а-я]* /.test(T) ? { t: `${x.short}: ${L.join(', ')}. ${c.man}.` } : null;
  };
  /* «что нужно от меня?», «как дела?» */
  EV.TODO = / что (?:(?:мне|нам|сейчас|еще|теперь|нужно|надо) )*(?:делать|сделать) | (?:теперь|дальше|потом) что $| что (?:(?:сейчас|еще|теперь|тебе|вам) )*(?:нужно|надо|требуется) от (?:меня|нас) | от (?:меня|нас) (?:(?:что то|что нибудь|еще|сейчас) )*(?:нужно|надо|требуется) /;
  EV.HOWIS = / как (?:там |идут |обстоят )?(?:(?:у нас|у вас|наши|мои) )?(?:дела|успехи|подготовка) | все (?:ли )?(?:(?:у нас|там|идет|сейчас) )*(?:в порядке|хорошо|нормально|по плану|ок|готово) /;
  EV.fact = (T, w, q, raw = T) => {
    if (w && outOf(T) && EV.inSum(keyOf(w))) return null;
    const B = S.b, v = EV.venue(B.venue.pick), e = EV.est();
    if (/ (?:кто ты|ты кто|как тебя зовут|ты (?:робот|бот|человек|живой)) /.test(T)) return { t: 'Я Брифик, помощник Ивентариума: подбираю подрядчиков, считаю смету и веду план до самого мероприятия.' };
    if (CALLME.test(T)) return HERE;
    const C = common(T, w); if (C) return C;
    if (/ (?:оператор|живой человек|живого человека|поддержк[аиу]) /.test(T)) return { t: 'Подрядчику можно позвонить самому: телефон на его странице. Если хотите отдать организацию целиком, есть агентства.', c: S.sentAt || EV.howOf() === 'self' ? [] : ['Сколько возьмёт агентство?'] };
    if (!S.past && !EV.inSum('venue') && !idle('venue') && (!w || w === 'venue') && / (?:адрес[а-я]*|где (?:[а-я]+ ){0,2}(?:свадьб|праздн|мероприят|площадк|это|она|банкет)[а-я]*|доехат[а-я]*|далеко|парков[а-я]*|вмест[а-я]*|вмеща[а-я]*|помест[а-я]*|влез[а-я]*|шуметь|до скольки|до какого часа|дожд[а-я]*|погод[а-я]*|непогод[а-я]*|собак[а-я]*|животн[а-я]*) /.test(T)) return EV.have().includes('venue') ? { t: 'Площадка у вас своя: это лучше уточнить там напрямую.', c: [] } : none('venue');
    if (!w && idle('venue') && / (?:адрес[а-я]*|где|куда|добрат[а-я]*|добират[а-я]*|доехат[а-я]*|ехать|далеко|парков[а-я]*|ночев[а-я]*|переноч[а-я]*|ночлег[а-я]*|номера|гардероб[а-я]*|вмест[а-я]*|вмеща[а-я]*|помест[а-я]*|помещ[а-я]*|влез[а-я]*|шуметь|до скольки|до какого часа|метро|мкад|дожд[а-я]*|погод[а-я]*|непогод[а-я]*|церемони[а-я]*|регистрац[а-я]*|алкогол[а-я]*|сцен[аыу]) /.test(T)) { const z = EV.idleSay('venue'); return { t: ['Это зависит от площадки.', z.t], c: z.c }; }
    if ((q || / нуж(?:ен|на|ны) /.test(T)) && !S.past && (w === 'tech' || (!w && KITQ.test(T))) && EV.inSum('tech')) { const r = EV.kitSay(T, pickOf('tech')); if (r) return r; }
    if (q && !w && KITQ.test(T) && idle('tech')) return EV.idleSay('tech');
    const K = known(T, w, q); if (K) return K;
    if (/ (?:это|сервис|все|тут|здесь|ивентариум) (?:[а-я]+ )?(?:бесплатн[а-я]*|платн[а-я]*) | бесплатно для | комисси[яюи] | за сервис | чем (?:вы )?зарабатыва/.test(T)) return { t: 'Для вас бесплатно: комиссию платит подрядчик. С подрядчиками вы рассчитываетесь напрямую, по их ценам.' };
    if (/ (?:кто|(?:вы|ты) (?:(?:сами|сам|все|это|будете) )*сами?) (?:это |все |всё |всем |этим |будет |тогда )*(?:организу|организов|(?:занимает|займет)[а-я]*(?: (?:все|всем|этим|организацией|подготовкой|свадьбой|праздником|мероприятием|у|нас|здесь|тут))* $|координиру|контролир|управля|следит за (?:всем|подрядчик|срок)|за все отвеча|отвечает за все)/.test(T)) return bossSay();
    if (!S.sentAt && / (?:когда|как скоро|как быстро|сколько|долго) (?:[а-я]+ ){0,2}(?:ответ[а-я]*|подтверд[а-я]*|ждать) /.test(T)) return { t: `На ответ ${sole() ? '' : 'у каждого '}сутки. ${EV.exactDate() ? `${sole() ? 'Если подрядчик' : 'Кто'} откажет или промолчит, вместо него встанет запасной вариант.` : 'Занятого можно скрыть, тогда вместо него встанет другой вариант.'}` };
    if (/ как (?:это |тут |здесь |все |всё )*(?:работает|устроено|пользоваться|происходит) | что (?:мне |тут |здесь )*делать (?!дальше |теперь |потом |сейчас )/.test(T)) return S.sentAt ? null : byAg() ? { t: nx(), ...nxC() } : { t: [`${sole() ? 'Я подобрал варианты. Отмеченный уже' : 'Я подобрал варианты по каждому пункту. Отмеченные уже'} в смете: нажмите на другой, и она пересчитается.`, `Чтобы узнать, свободен ли подрядчик, нажмите «Узнать доступность» на его карточке.${sole() ? '' : ' Или скажите «напиши всем», и я спрошу каждого, кто в смете.'}`] };
    if ((/ (?:что|куда|а|делать) дальше | (?:следующий|какой) шаг | (?:что|делать) (?:теперь|потом|сейчас) /.test(T) || (EV.TODO.test(T) && !/ (?:если|чтобы|дешевл[а-я]*) /.test(T))) && !S.sentAt) return { t: nx(), ...nxC() };
    if (!S.sentAt && EV.HOWIS.test(T) && (q || / как /.test(T))) return { t: [`Всё в порядке: смета собрана, итог ${money(EV.total())}.`, nx()] };
    if (/ (?:когда|какую дату|какой день|на какое число|какие (?:дни|даты)|свободн[а-я]* (?:дни|дней|дат[а-я]*|суббот[а-я]*))/.test(T) && / (?:лучше|выбрать|свободн|какую дату|какой день|какие|на какое)/.test(T) && !S.sentAt && !/ (?:посмотреть|приехать|просмотр) /.test(T)) return dates();
    /* записаться, позвонить */
    if (!/ со? (?:собак|кошк|животн|питомц|ребен|детьми|коляск)| не смо[а-я]+ приехать (?!.*просмотр)/.test(T) && / (?:просмотр|съездить|приехать|записаться|запиши[а-я]*|осмотр[а-я]*|познакомиться|созвон[а-я]*) | когда (?:можно )?(?:[а-я]+ )?посмотреть /.test(T)) { const k = w && w !== 'concept' ? w : 'venue'; if (k === 'catering' && own()) return visit('venue', v); if (!EV.slot(k)) return null; return visit(k, pickOf(k)); }
    if (CALL.test(T) && !/ (?:приглашен|гостям |гостей |пожелани)/.test(T) && !(S.sentAt && / напис|напиши/.test(T))) { const st = S.step || EV.nextStep(), k = w && w !== 'concept' ? w : sole() ? sole().id : st === 'catering' && !own() ? 'catering' : 'venue'; if (k === 'catering' && own()) return phone('venue', v); const s = EV.slot(k); return s && !s.off ? phone(k, pickOf(k)) : null; }
    if (/ сколько (?:еще |у нас |осталось |до [а-я]+ )*(?:дней|времени|месяцев|недель) | (?:дней|времени|сколько) (?:еще |осталось )*до (?:свадьбы|мероприятия|корпоратива|праздника|дня рождения) /.test(T)) { const n = EV.daysLeft(); return { t: n === null ? 'Точную дату вы пока не выбрали.' : n ? `До ${P().w.gen} ${n} ${plural(n, ['день', 'дня', 'дней'])}.` : `${cap(P().w.nom)} сегодня.` }; }
    if (/ если [а-я -]*(?:откаж|занят|не ответ|не смож|не смог|не подтверд|заболе|передума)/.test(T)) return EV.agNow() ? agRisk() : { t: S.sentAt || EV.exactDate() ? ['Сразу спрошу следующего из ваших вариантов и пересчитаю итог.', 'Если вариантов не останется, подберу новых и покажу вам.'] : 'Нажмите «Скрыть», и вместо него встанет другой вариант, а итог пересчитается.' };
    /* цифры */
    if (/ (?:уложимся|укладываемся|влезаем) | влезем (?:в|по) бюджет | (?:вписыва[а-я]*|впишемся|попада[а-я]*|превы[а-я]*|выход[а-я]*|вышли|вылез[а-я]*|больше|дороже) (?:[а-я]+ ){0,2}бюджет[а-я]* | бюджет[а-я]* (?:[а-я]+ ){0,2}превы[а-я]* /.test(T) || (/ (?:хватит|хватает) /.test(T) && (!w || / (?:бюджет|денег|деньг)/.test(T)))) return budgetSay(T);
    if (/ (?:сколько|что) (?:еще |у меня |у нас |у )*(?:остал[а-я]*|остается|останется) | остаток /.test(T) && !/ (?:дней|времени|платить|оплат[а-я]*) /.test(T)) return budgetSay(' осталось ');
    /* «сколько стоит подбор» спрашивают и о нашей работе, и о подрядчиках */
    if (/ (?:сколько|почем) (?:[а-я]+ ){0,3}(?:стоит|стоят|выходит|выходят|будет|будут) (?:[а-я]+ ){0,2}(?:подбор|подобранн[а-я]*|подрядчик[а-я]*) | почем (?:[а-я]+ )?(?:подрядчик[а-я]*|все) /.test(T)) return { t: `${/ подбор /.test(T) ? 'Сам подбор для вас бесплатный. ' : ''}Подрядчики в смете сейчас стоят ${money(e.work)}${EV.ownSum() ? `, с вашими расходами всего ${money(e.total)}` : ''}.` };
    if (/ (?:какой|сколько|напомни) (?:у нас |у меня |мой |наш )*бюджет /.test(T)) return { t: `${e.budget ? `Бюджет ${EV.budgetTxt()}, всё` : 'Бюджет вы не назвали. Всё'} вместе сейчас стоит ${money(e.total)}.${apart(e)}` };
    if (/ (?:какая|какое|напомни|когда) (?:у нас |у меня |наша |наше )*(?:дата|дату|число|свадьба|мероприятие) /.test(T) && q) return { t: S.brief.dateMode === 'none' ? 'Дату вы пока не выбрали.' : `${cap(EV.whenTxt())}.`, c: S.brief.dateMode === 'date' ? undefined : ['Когда лучше?'] };
    if (/ (?:вместим[а-я]*|вмеща[а-я]*|вместит[а-я]*|вместят[а-я]*|поместимся|поместятся|помещ[а-я]*) /.test(T) || ROOM.test(T) || (/ сколько (?:человек|гостей|людей|мест) /.test(T) && w === 'venue')) return { t: `${v.short} принимает до ${v.cap} гостей. У вас ${guestsTxt(S.brief.guests)}${v.cap >= S.brief.guests * 1.15 ? ', будет свободно' : ''}.` };
    if (/ (?:сколько|цена|цену|цены|стоит|стоимость|почем) /.test(T) && w && !/ (?:без|дешевле) | во сколько | сколько (?:ехать|добираться|минут|времени|дней|часов|километр[а-я]*|км|длится|идет|работает|вариантов) /.test(T)) return price(w, T);
    const INC = / (?:входит|входят|включен[аоы]?|включает) /.test(T);
    if (!w && (INC || / (?:складыва[а-я]*|состоит) /.test(T)) && (/ (?:смет|проект|итог|сумм|стоимост|цен|бюджет)[а-я]* /.test(T) || (!EV.inSum('venue') && / (?:что|чего) (?:[а-я]+ )?(?:входит|включено) $/.test(T)))) {
      const on = EV.asked().filter((k) => EV.inSum(k)), out = S.sentAt || S.past ? [] : EV.waits();
      if (on.length) return { t: `В смете ${parts(on, 0)}${EV.agNow() || EV.ownSum() ? `, а ещё ${[EV.agNow() && 'работа агентства', EV.ownSum() && 'ваши расходы'].filter(Boolean).join(' и ')}` : ''}: всего ${money(e.total)}.${apart(e)}${out.length ? ` Можно добавить ${parts(out, 2)}.` : ''}`, c: out.length ? [`Добавь ${parts([out[0]], 2)}`] : undefined };
    }
    if ((INC || / (?:что|чего) (?:еще )?в пакете /.test(T)) && (w || q) && !DJQ.test(T)) {
      const k = keyOf(w) || (/ (?:обслуж|официант|напит|меню )/.test(T) ? 'catering' : 'venue');
      /* «посуда входит?»: этого в смете не видно, ответит площадка или кейтеринг */
      if (!w && k === 'venue' && !/ (?:что|чего) /.test(T)) return EV.askOf(T, / (?:посуд|скатерт|текстил|салфет|приб[оё]р)/.test(T) ? 'catering' : 'venue', raw);
      if (idle(k)) return EV.idleSay(k);
      if (k !== 'venue' && EV.inSum(k)) return { t: EV.packSay(k) };
      if (k === 'venue' && EV.inSum(k)) return { t: `${cap(v.unit)}${v.tent ? ' вместе с шатром' : ''}.${EV.inSum('tech') ? ` Звук${EV.inSum('decor') ? ', свет и оформление' : ' и свет'} посчитаны отдельно.` : ''}` };
    }
    /* про площадку */
    if (q && P().wed && / (?:регистрац[а-я]*|церемони[а-я]*|роспис[а-я]*) /.test(T) && / (?:где|будет|проходит|пройдет|место|какая) /.test(T) && !HOUR.test(T)) return { t: v.ceremony ? `Регистрация ${EV.cer(v)}.${EV.wet(v) ? ` Если дождь, ${low(v.rain)}.` : ''}` : 'Выездной регистрации на этой площадке нет: распишетесь в ЗАГСе, а гости приедут сразу на праздник.' };
    if (/ (?:где (?:находится|это|она|площадка|будет)|адрес|как (?:туда |до нее |до него |до площадки )?(?:добрат|добират|доехат|доезжат|проехат|ехать)|далеко|(?:сколько|долго) (?:времени |туда |до площадки )?(?:ехать|добират|доезжат|км )|(?:сколько|долго) (?:[а-я]+ ){0,3}метро |до метро (?:[а-я]+ ){0,2}(?:сколько|долго|идти|пешком) |дорога |километр[а-я]*)/.test(T)) return { t: wayTxt(v) };
    if (/ (?:до скольки|до какого (?:часа|времени)|во сколько (?:[а-я]+ )?(?:закр|заканчив)|закрывается|закрывают|как долго (?:можно |будет )?(?:шуметь|гулять|музыка|играть|играет)) /.test(T.replace(/(закр|заканчив)[а-я]*/g, '$1 ').replace(/ +/g, ' ')) || / закрывается | закрывают /.test(T)) { const c = (v.conds || []).find((x) => /^Музыка/.test(x[0])); return c ? { t: `${v.short}: ${low(c[0])} ${/^до/.test(c[1]) ? `разрешена ${c[1]}` : c[1]}.` } : !w || w === 'venue' || w === 'music' ? EV.askOf(T, 'venue', 'До скольки разрешена музыка?') : null; }
    if ((q && / (?:дожд|погод|непогод|гроз|холодно )/.test(T)) || / (?:если|а вдруг|какая) [а-я ]{0,12}(?:дожд|погод|непогод)| на случай (?:дожд|непогод)/.test(T)) return { t: `${EV.wet(v) && !/ на случай /.test(T) ? 'Прогноз появится за неделю. ' : ''}${EV.rainTxt(v)}` };
    if (/ сво[а-я]+ (?:алкогол|напит)/.test(T)) { const c = (v.conds || []).find((x) => x[0] === 'Свой алкоголь'); return c ? { t: condSay(c[0], c[1]) } : EV.askOf(T, 'venue', T); }
    if (q || / (?:есть|можно) /.test(T)) for (const [re, n] of COND_Q) if (re.test(T) && !(n === 'Выездная регистрация' && HOUR.test(T))) { const c = (v.conds || []).find((x) => x[0] === n) || (n === 'Ночёвка' && !v.night && [n, 'нет']); if (c) return { t: condSay(n, n === 'Выездная регистрация' && v.cold && !EV.warm() ? EV.cer(v) : c[1]) }; }
    if (DJQ.test(T)) {
      const mr = B.team.roles.music, mu = mr && !mr.off && !mr.self && EV.member('music', mr.pick);
      /* DJ уже в смете: этим отвечаем на «нужен диджей» и «а диджей есть?», остальное о нём разбираем как о любом подрядчике */
      if (mr && djNow() && !(mu && T.trim().split(' ').every((x) => /^(?:dj|дидже[а-я]*|а|и|ну|у|нас|нам|мне|мы|я|ли|уже|еще|там|в|смет[еу]|цен[еу]|входит|включен|есть|нуж(?:ен|на|ны)|хо(?:чу|тим|тел[а-я]*)|бы|надо|будет|добав[а-я]*|подбери|найди|ищ(?:у|ем))$/.test(x)))) return null;
      if (mu && /^DJ/.test(mu.name)) return (LONG.test(T) && stay('music')) || { t: `${mu.name} уже в смете: ${money(EV.mPrice(mu))}, ${low(EV.plain(EV.mPack(mu)))}.` };
      if (!q && !S.sentAt && / (?:сво[йяиею][а-я]*|наш[а-я]*|уже есть) /.test(T)) {
        const h = B.team.roles.host, m = h && !h.off && !h.self && EV.need('host') && EV.member('host', h.pick), inc = (y) => /\+ DJ/.test(EV.mPack(y)); if (!m || !inc(m)) return { t: 'Хорошо, DJ свой, искать его не буду.' };
        const L = EV.teamPool('host').filter((y) => !inc(y) && !whyNot('host', y)).slice(0, 2); return { t: `Хорошо, DJ свой. Но в цену ${gv(m, ['этого ведущего', 'этой ведущей', 'этой команды', 'этой команды'])} DJ уже входит.${L.length ? ` Без DJ ${L.length > 1 ? 'работают' : 'работает'} ${list2(L.map((y) => `${y.name}, ${money(EV.mPrice(y))}`))}.` : ''}`, c: L.map((y) => `Беру: ${y.name}`) };
      }
      const dm = mr && !S.sentAt && EV.teamPool('music').find((y) => /^DJ/.test(y.name));
      if (dm) return { t: `DJ есть среди вариантов: ${dm.name}, ${money(EV.mPrice(dm))}, ${low(EV.plain(EV.mPack(dm)))}.`, c: [`Беру: ${dm.name}`] };
      const x = B.team.roles.host; if (!x || x.off) return null; const m = EV.member('host', x.pick), dj = (y) => /\+ DJ/.test(EV.mPack(y));
      if (dj(m)) return { t: `DJ уже есть: ${m.name} работает с ним в паре, в цену он входит.` };
      const L = EV.teamPool('host').filter(dj); return { t: `У ${gv(m, ['этого ведущего', 'этой ведущей', 'этой команды', 'этой команды'])} DJ в пакет не входит.${L.length ? ` С DJ работают: ${L.map((y) => y.name).join(', ')}.` : ''}`, c: S.sentAt ? [] : L.slice(0, 2).map((y) => `Беру: ${y.name}`) };
    }
    if (/ почему /.test(T)) { const k = w || 'venue'; if (/ (?:дорог[а-я]*|дороже|так много|столько) /.test(T)) return w ? price(w) : null; if (k === 'catering' && own()) return { t: only() ? onlyTxt() : 'Готовят прямо на площадке: ничего не нужно везти, обо всём договариваетесь с площадкой.', c: [only() ? 'Хочу другой кейтеринг' : 'Другой кейтеринг'] }; const s = EV.slot(k); return s && !s.off && k !== 'coord' ? why(k, pickOf(k)) : null; }
    return null;
  };

  /* кто точно ответит на вопрос, которого я не знаю */
  const TOPIC = [
    ['catering', / (?:торт|веган|вегетари|аллерг|халял|кошер|постн|алкогол|вино |вина |шампанск|бар |бара |баре |напитк|коктейл|аперитив|закуск|десерт|горяч|блюд|порци|официант|посуд|сервировк|фрукт|кофе|детск[а-я]+ меню)/],
    ['music', / (?:песн|трек|плейлист|репертуар|танец|танца)/], ['host', / (?:конкурс|сценари|программ|шутк|тост|игр[аыу] |интерактив)/], ['decor', / (?:цвет[а-я]*|пион[а-я]*|роз[ыу]? |ромашк|лаванд|букет|арк[аиу] |свеч|гирлянд|ткан|скатерт|баннер|фотозон)/],
    ['photo', / (?:фото|кадр|снимк|съемк|альбом)/], ['venue', / (?:жарк|душно|кондиционер|отоплен|отаплив|прохладн|шумн|комар|туалет|розетк|электричеств|фейерверк(?! на сцене)|салют|бенгал|пиротехн)/], ['tech', / (?:экран|проектор|презентац|дым |фейерверк на сцене)/],
  ];
  /* о чём спрашивают саму площадку; остального, чего не знаю, она тоже не знает */
  const VENQ = / (?:можно |разреш|пуска|пустят|запре|нельзя |парков|машин|шум|громк|музык|алкогол|напит|спиртн|пробк|детск|ребен|детей |дети |животн|собак|кошк|питом|переоде|комнат|гримерк|кальян|кур(?:ить|ени|илк)|салют|фейерверк|конфетти|свеч|огон|огн|дым|украс|оформ|креп|повес|шар(?:ы|ик|ов)|пандус|лифт|ступен|коляск|инвалид|вай ?фай|wi ?fi|интернет|трансляц|гардероб|охран|заезд|заех|приех|приезж|раньше |накануне |монтаж|разгруз|туалет|розетк|электрич|кондицион|отоплен|тепло|жарк|душно|холодн|террас|веранд|двор|шатер|шатр|крыш|бассейн|пляж|берег|депозит|залог|продл|остаться|ночев|переноч|уборк|уберет |мусор|прибер|сцен|экран|проектор|мебел|стол|стул|диван|дрон|фотозон|зал|этаж|вход|въезд|уборк|персонал|аренд|вернут|отмен|танц|мест[оа] )/;
  /* «есть ли у площадки проектор?»: спрашивают саму площадку, а не прокат */
  const ATVEN = / (?:у|в|на) (?:самой |самом |нашей |нашем |этой |этом )?(?:площадк|ресторан|усадьб|лофт|зал)[а-я]* /;
  const topic = (T, w) => { const k = (ATVEN.test(T) && VENQ.test(T) && EV.vendorOf('venue') && 'venue') || (/ (?:клип|ролик)/.test(T) && 'video') || (TOPIC.find(([, re]) => re.test(T)) || [])[0] || (w === 'concept' ? 'decor' : w) || (/ (?:можно|есть|разреш[а-я]*|пуска[а-я]*|пустят|запрещ[а-я]*|где|нельзя) /.test(T) || !S.b.team.roles.coord || S.b.team.roles.coord.off ? 'venue' : 'coord'), r = S.b.team.roles[k]; return k === 'catering' && own() ? 'venue' : k === 'music' && w !== k && (!r || r.off) && EV.inSum('host') ? 'host' : k; };
  const dunno = () => ({ t: S.sentAt ? 'Про это не знаю. Если вопрос к подрядчику, скажите, к кому, и я передам.' : 'Про это не знаю. Отвечаю про подрядчиков, даты и смету.', lost: 1 });
  EV.askOf = (T, w, raw) => {
    const k = topic(T, w), r = RN[k];
    if (!w && ['venue', 'coord'].includes(k) && !VENQ.test(T) && !TOPIC.some(([, re]) => re.test(T)) && !WRITE.test(T)) { S.ask = null; return dunno(); }
    S.ask = { k, t: letter(raw) || cap(w && keyOf(w) === k ? toHim(raw.trim()) : raw.trim()) };
    if (!EV.vendorOf(k) && !EV.have().includes(k)) { S.ask.idle = 1; const z = none(k); return { t: / (?:сколько|цен[аыу]|стоит|стоимость|итог) /.test(T) ? z.t : [`Точно ${r.pl ? 'ответят' : 'ответит'} ${r.nom}.`, z.t], c: z.c }; }
    return EV.vendorOf(k) ? { t: `Точно ${r.pl ? 'ответят' : 'ответит'} ${r.nom}. Спросить?`, c: [`Спросить ${r.acc}`] } : { t: `Точно ${r.pl ? 'ответят' : 'ответит'} ${r.nom}. ${r.pl ? 'Они у вас свои, спросите их' : k === 'venue' ? 'Она у вас своя, спросите там' : 'Он у вас свой, спросите его'} напрямую.`, c: [] };
  };
  /* пожелание после отправки: кому передать, если это ясно из текста */
  EV.wishFor = (T, w, raw) => { S.ask = null; if (!w && !TOPIC.some(([, re]) => re.test(T))) return ''; const k = topic(T, w); if (!EV.vendorOf(k)) return ''; S.ask = { k, t: cap(raw.trim()), wish: 1 }; return RN[k].dat; };
  /* «напиши ведущему, есть ли у него костюм»: открываю переписку, текст уже в поле, отправляет человек */
  const END = '(?=[\\s,.?!]|$)', START = 'во сколько|до скольки|сколько|когда|где|куда|откуда|как|какой|какая|какое|какие|кто|чем|почему';
  const SHORT = { свободен: 'свободны', свободна: 'свободны', готов: 'готовы', готова: 'готовы', согласен: 'согласны', согласна: 'согласны', хочет: 'хотите' };
  const verb = (x) => SHORT[x] || x.replace(/гут$/, 'жете').replace(/([её]т|ут|ют)$/, (e) => (e[0] === 'ё' ? 'ёте' : 'ете')).replace(/(ит|ят|ат)$/, 'ите').replace(/л[аи]?$/, 'ли');
  const toYou = (x) => x.replace(new RegExp(`([а-яё]+) ли (?:он|она|они)${END}`, 'gi'), (m, a) => `${verb(a.toLowerCase())} ли вы`)
    .replace(new RegExp(`(^|\\s)(?:он|она|они)( не)? ([а-яё]+)${END}`, 'gi'), (m, a, no, b) => `${a}вы${no || ''} ${verb(b.toLowerCase())}`)
    .replace(new RegExp(`(^|\\s)у (?:него|не[её]|них)${END}`, 'gi'), '$1у вас').replace(new RegExp(`(^|\\s)с (?:ним|ней|ними)${END}`, 'gi'), '$1с вами').replace(new RegExp(`(^|\\s)(?:ему|ей|им)${END}`, 'gi'), '$1вам');
  /* «есть ли у фотографа дрон?» самому фотографу: «есть ли у вас дрон?» */
  const GENS = 'фотографа|видеографа|оператора|ведущего|ведущей|диджея|dj|музыкантов|группы|дуэта|декоратора|флориста|координатора|кейтеринга|повара|площадки|ресторана|зала|усадьбы|лофта|проката', NOMS = 'фотограф|видеограф|оператор|ведущий|ведущая|диджей|dj|музыканты|декоратор|флорист|координатор';
  const toHim = (x) => toYou(x.replace(new RegExp(`(^|\\s)у (?:(?:наш|эт|сам)[а-яё]+ )?(?:${GENS})${END}`, 'gi'), '$1у него').replace(new RegExp(`(^|\\s)(?:(?:наш|эт)[а-яё]* )?(?:${NOMS})( не)? ([а-яё]+(?:[еёи]т|[уюая]т))${END}`, 'gi'), '$1он$2 $3'));
  /* «у ведущего есть своя аппаратура?», «музыканты приедут со своим звуком?», «декоратор сам всё увезёт?»: спрашивают о самом подрядчике */
  const HIMQ = new RegExp(` у (?:(?:наш|эт|сам)[а-я]+ )?(?:${GENS}) (?:[а-я]+ ){0,2}сво[а-я]+ | у (?:(?:наш|эт|сам)[а-я]+ )?(?:${GENS}) сво[а-я]+ | (?:${NOMS}) (?:[а-я]+ ){0,3}(?:сво(?:им|ей|ими|ем|ю|и|е|й)|сам|сама|сами) `); EV.himQ = (t) => HIMQ.test(norm(t));
  const aboutHim = (T, w, q) => q && w && HIMQ.test(T) && !/ (?:можно|если|мы|нас|нам) /.test(T) && EV.inSum(keyOf(w));
  function letter(raw) {
    const m = /^.*?(напиши(?:те)?|написать|спроси(?:те)?|спросить|передай(?:те)?|передать|уточни(?:те)?|уточнить)(?=[\s,:]|$)(.*)$/is.exec(raw.replace(/,?\s*пожалуйста(?=[\s,.?!]|$),?/gi, ' ')); if (!m) return '';
    let x = ((new RegExp(`^[^,:—–]*?(?:[,:—–]\\s*|\\s(?=(?:что|чтобы?|если|про|насч[её]т|по поводу|[а-яё]+ ли|${START})\\s))(.+)$`, 'is').exec(m[2]) || [])[1] || '').trim().replace(/[\s.?!]+$/, ''); if (!x) return '';
    if (/^(?:про|насч[её]т|по поводу)\s/i.test(x)) return `Подскажите, пожалуйста, ${low(x)}.`;
    const q = / ли /.test(` ${x} `) || new RegExp(`^(?:${START})\\s`, 'i').test(x) || (/^(?:спро|уточ)/i.test(m[1]) && /^что\s/i.test(x));
    if (/^чтобы?\s/i.test(x)) return `Хотим, ${low(toYou(x)).replace(/^(чтобы?) (не )?([а-яё]+л[аи]?)(?=\s|$)(?! [а-яё]*л[аио]?(?:\s|$))/, (a, c, no, b) => `${c} вы ${no || ''}${verb(b)}`)}.`;
    x = toYou(q ? x : x.replace(/^что\s+/i, '')); return `${cap(x)}${q ? '?' : '.'}`;
  }
  const fill = (id, t) => { const f = EV.$(id); if (!f) return; if (t) { f.value = t; f.dispatchEvent(new Event('input', { bubbles: true })); } if (!EV.isMob() || t) f.focus(); };
  const hello = (k) => (((S.talks || {})[k] || { msgs: [] }).msgs.length ? '' : 'Здравствуйте! ');
  EV.writeTo = (key, raw) => {
    const c = EV.talkCard(key); if (!c) return null;
    const x = letter(raw), nm = EV.nm({ ...c, id: key.split('/')[0] }); setTimeout(() => fill('#tkT', x && hello(key) + x), 420);
    return { t: x ? `Подготовил сообщение: ${nm}. Проверьте и отправьте.` : `Открыл переписку: ${nm}.`, go: `messages/${key}`, c: [] };
  };
  function write(T, raw, w, n) {
    if (!WRITE.test(T) || / (?:приглашен|гостям |гостей |пожелани|тост|сценари|поздравлен)/.test(T.replace(/^(.*? (?:что|чтобы|есть|можно|когда|сколько|как)) .*$/, '$1 '))) return null;
    if (isRude(letter(raw))) return { t: EV.NOSEND };
    if (n && n.k !== 'concept') return EV.writeTo(`${n.k}/${n.x.id}`, raw);
    const ag = !w && / агентств[а-я]* /.test(T) && ourAg(); if (ag) return EV.writeTo(`agency/${ag.id}`, raw);
    if (!w && / агентств[а-я]* /.test(T)) return { t: 'Какому агентству написать?', c: EV.agencyList().slice(0, 3).map((a) => `Написать «${a.name}»`) };
    const k = w === 'concept' ? 'decor' : w; if (!k) return letter(raw) ? EV.askOf(T, null, raw) : { t: 'Кому написать?', c: EV.vendors().slice(0, 3).map((v) => `Написать ${(RN[v.id] || RN.venue).dat}`) };
    const own1 = k === 'catering' && own(), v = EV.vendorOf(own1 ? 'venue' : k); return v ? EV.writeTo(v.key, raw) : S.sentAt && !EV.have().includes(k) ? { t: 'Этой роли в смете уже нет.' } : phone(k, null);
  }
  /* ответы на мои же вопросы: спросить подрядчика, добавить в заявку */
  function mineAsk(T) {
    const a = S.ask; if (!a || a.idle) return null;
    if (/^ добавить (?:вопрос )?в заявку $|^ (?:да )?добав(?:ь|ьте|ить) $/.test(T) && !S.sentAt) { S.ask = null; S.brief.wishes = [...(S.brief.wishes || []), a.t]; return { t: 'Добавил. Ответ придёт вместе с подтверждением.' }; }
    const v = /^ (?:да )?(?:спрос|переда(?:й|ть) (?!всем ))/.test(T) && (EV.vendorOf(a.k) || EV.vendorOf('venue')); if (!v) return null;
    S.ask = null;
    if (a.food) { const was = EV.total(), y = told(() => cutOwn('catering')); return { t: `Кейтеринг из сметы убрал${y ? ', площадке написал: у неё остаётся аренда' : ''}. ${tail(was)}`, ...(y ? { go: `messages/${v.key}`, c: [] } : {}), ch: 1 }; }
    setTimeout(() => ACT.talkAsk({ dataset: { v: a.t } }), 380);
    return { t: a.wish ? `Передал: ${EV.nm(v)}.` : `Спросил. Ответ придёт в переписку: ${EV.nm(v)}.`, go: `messages/${v.key}`, c: [] };
  }
  EV.wishTo = (T, w) => `передам ${RN[topic(T, w)].dat}`;
  const LISTS = / (?:покажи|покажите|показать|посмотреть|посмотрим|открой|открыть|все|какие|список|варианты|кто еще|еще) /;
  function list(w) {
    /* этот список уже на экране: остаёмся на месте */
    const at = EV.cur() === 'list' && EV.listOn() === (w === 'concept' ? 'decor' : w);
    if (w === 'venue') { const n = EV.venuePool().fit.length; return { t: `Под ваш запрос ${plural(n, ['подходит', 'подходят', 'подходят'])} ${n} ${plural(n, ['площадка', 'площадки', 'площадок'])}. ${at ? 'Все на этой странице.' : 'Открыл список.'}`, ...(at ? {} : { go: 'list/venue', c: [] }) }; }
    if (w === 'catering') return { t: only() ? EV.ownNote() : `${at ? 'Все на этой странице' : 'Открыл список'}: везде видно цену за гостя и меню.`, ...(at ? {} : { go: 'list/catering', c: [] }) };
    if (w !== 'concept' && !EV.slotOf(w)) return none(w);
    if (team(w) && S.b.team.roles[w].off && !idle(w)) return { t: 'Сейчас этой роли в смете нет.', c: OFF[w] ? [`Верни ${OFF[w].split(' ')[0]}`] : [] };
    if (w === 'concept') return style();
    return { t: `Вот ${RN[w].all}: видно цену и оценку.`, ...(at ? {} : { row: w }) };
  }

  /* ---------------- кабинет: мероприятия, разделы, кто сейчас в сети ---------------- */
  const OPENS = / (?:откр[а-я]*|покаж[а-я]*|показать|посмотреть|глянуть|перейди|перейти|зайди|зайти|где|переключ[а-я]*) /;
  const NEWEV = / (?:нов(?:ое|ый|ую|ого)|еще одн[оау]|втор(?:ое|ой|ую)|друг(?:ое|ой|ую)|следующ(?:ее|ий|ую)|отдельн(?:ое|ый|ую)) (?:[а-я]+ )?(?:мероприяти[ея]|проект|праздник|свадьб[ау]|корпоратив|юбилей|день рождени[ея]|вечеринк[ау]|конференци[яю]) /;
  const SPEED = / (?:как (?:быстро|скоро|долго)|за сколько|быстро ли|долго ли|когда) (?:[а-я«»]+ ){0,4}(?:отвеч|ответ)[а-я]* | (?:быстро|долго) отвеча[а-я]* /;
  const LIVEQ = / (?:в сети|на связи) | онлайн (?!трансл|созвон|встреч|просмотр|показ|регистр)| кто (?:[а-я]+ ){0,2}(?:быстрее|быстрей|скорее|раньше|дольше) (?:[а-я]+ )?(?:отвеч|ответ)[а-я]* /;
  /* «ты на связи?» это к Брифику; после отправки на «когда ответит» отвечает статус заявки */
  EV.liveAsk = (T) => (LIVEQ.test(T) && !/ (?:ты|вы) (?:[а-я]+ )?(?:в сети|онлайн|на связи) /.test(T)) || (SPEED.test(T) && !(S.sentAt && / когда /.test(T)) && !/ гост/.test(T));
  EV.liveSay = (x, nm) => { const l = EV.live(x); return { t: `${nm} ${l.on ? 'сейчас в сети. Можно написать прямо здесь' : `${low(l.t)}. Написать можно уже сейчас`}.` }; };
  function liveAll(T) {
    const L = EV.vendors(), on = L.filter((v) => EV.live(v).on), n = on.length, cut = n > 4 ? 3 : n; if (!L.length) return null;
    if (sole()) return { t: `${EV.liveSay(EV.getOf(...L[0].key.split('/')), nmOf(L[0])).t}${SPEED.test(T) ? ' Ответит в течение суток.' : ''}`, c: [`Написать ${RN[L[0].id].dat}`] };
    return { t: `${!n ? 'Сейчас никого нет в сети. Напишите, ответят утром.' : n === L.length ? 'Сейчас все в сети: напишите любому, ответ придёт в переписку.' : `Сейчас в сети ${list2([...on.slice(0, cut).map(called), ...(n > cut ? [`ещё ${n - cut}`] : [])])}. Остальные ответят утром, написать им можно уже сейчас.`}${SPEED.test(T) ? ' На ответ у каждого сутки.' : ''}`, c: [...on, ...L.filter((v) => !on.includes(v))].slice(0, 3).map((v) => `Написать ${RN[v.id].dat}`) };
  }
  /* «поменяй число гостей», «другой бюджет», «перенеси свадьбу»: на что менять, не сказано, поэтому спрашиваем */
  const ALTER = / (?:(?:с|под|от)?корректир|поменя|измен|смен[иуя]|сменить|увелич|уменьш|сократ|подн[яи]|сниз|повыс|исправ|пересмотр)[а-я]* | (?:друг(?:ой|ое|ая|ую)|нов(?:ый|ое|ая|ую)) /, SHIFT = / (?:перенес(?:и|ите|ем|ти)|перенести|сдвин(?:ь|ьте|уть|ем)|отложи(?:ть|м|те)?) (?:[а-я]+ )?(?:свадьб|мероприят|праздник|корпоратив|день|юбиле|дат|все |ее |его )/;
  const OUTOF = /^(?!.* (?:если|почему|когда|чтобы|кто|раньше|позже) )(?= (?:[а-яa-z0-9]+ ){1,6}$).* (?:отказал[а-я]*|заболел[а-я]*|занят[аоы]?|пропал[а-я]*|не смо(?:жет|гут|г|гла|гли)|не мо(?:жет|гут)(?: в этот день)?(?= $)|не (?:прий?д|прие)[а-я]*) /;
  /* «диджей заболел, что делать?» */
  const outOf = (T) => OUTOF.test(T.replace(/ (?:и )?(?:что|как) (?:(?:нам|мне|теперь|тогда|дальше) )*(?:делать|быть) $/, ' '));
  const SOMEG = new RegExp(` (?:не ${TOCOME}|не смо(?:жет|гут|г|гла|гли) (?:прийти|придти|приехать|прилететь)|не все (?:[а-я]+ )?${TOCOME}|${TOCOME} (?:не все|еще)|еще ${TOCOME}) `);
  /* круглые суммы рядом с нынешним бюджетом: поменьше, если на неё хватит на всё, и побольше. Бюджета нет: три уровня из опросника */
  const NEAT = [1, 1.2, 1.5, 1.8, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9], neat = [1e4, 1e5, 1e6, 1e7].flatMap((p) => NEAT.map((n) => Math.round(n * p)));
  EV.askBudget = () => {
    const b = EV.budgetOf(), low = b && neat.filter((n) => n <= b * .92 && n >= EV.budgetSteps().full).slice(-1), L = b ? [...low, ...neat.filter((n) => n >= b * 1.07).slice(0, 3 - low.length)] : EV.LEVELS.map(([l]) => EV.levelSum(l));
    return { t: [`${ASKB} на ${P().wed ? 'всю свадьбу' : 'всё'}?${b ? ` Сейчас ${money(b)}.` : ''}`], c: L.map((n) => money(n)), h: b ? 'Новый бюджет' : 'Ваш бюджет' };
  };
  function toWhat(T, w, raw) {
    if (!w && SOMEG.test(T) && !isQ(T, raw) && EV.got(raw).guests === undefined && !/ (?:он|она|они|я|мы|вы|если|никто|подрядчик[а-я]*|просмотр[а-я]*|встреч[а-я]*|автобус[а-я]*|такси|курьер|дожд[а-я]*) /.test(T)) return EV.headsTxt() ? { t: `${ASKG} Сейчас ${S.brief.guests}.`, c: [] } : { t: 'Число гостей вы не называли. На цены в вашей смете оно не влияет.', c: [] };
    if (w || /\d/.test(inNum(T)) || / (?:не|если|сколько|почему|зачем|когда|штраф[а-я]*|неустойк[а-я]*|спис[а-я]*|на другой|в) /.test(T) || T.trim().split(' ').length > 7) return null;
    const ch = ALTER.test(T), to = / (?:больше|меньше|прибавил[а-я]*|убавил[а-я]*|прибавит[а-я]*|убавит[а-я]*) /.test(T);
    if ((ch && / (?:числ|количеств)[а-я]* (?:гост|чел|люд)| (?:гостей|людей) /.test(T)) || (to && / (?:нас|гостей|людей|народу) /.test(T)) || / (?:добав|прибав|убав)[а-я]* (?:еще |немного )?(?:гостей|людей) /.test(T)) return { t: `${ASKG} Сейчас ${S.brief.guests}.`, c: [] };
    if ((ch || to) && / бюджет[а-я]* /.test(T)) return EV.askBudget();
    return (ch && / дат[ауы] /.test(T)) || SHIFT.test(T) ? S.sentAt ? { t: `На какую дату перенести? Сейчас ${EV.whenTxt()}.`, c: [] } : dates() : null;
  }
  /* кого в подборе нет: честно говорим и предлагаем не забыть */
  const NOROLE = [[/ (?:визажист|гример(?!к)|макияж)/, 'Визажистов', 'визажиста'], [/ (?:стилист(?!ик)|парикмахер|прическ)/, 'Стилистов', 'стилиста'], [/ аниматор/, 'Аниматоров', 'аниматора'], [/ (?:фокусник|иллюзионист)/, 'Фокусников', 'фокусника'], [/ (?:няня|няню|няни) /, 'Нянь', 'няню'], [/ (?:хореограф|постановщик)/, 'Хореографов', 'хореографа'], [/ (?:лимузин|кортеж)| машин[ауы] (?:для|с водител|молодож)/, 'Машин для молодожёнов', 'машину']];
  /* про сам проект: кто в нём уже есть, сохранится ли он, твёрдая ли цена и кого здесь не ищут */
  const FIRM = / (?:цен|стоимост|сумм|итог)[а-я]* (?:[а-я]+ ){0,3}?(?:окончательн|финальн|фиксир|закреп|измен(?:ится|иться|ятся|яться)|поменя(?:ется|ются|ться)|вырас|подорож)| (?:окончательн|финальн|точн|фиксир)[а-я]* (?:цен|стоимост|сумм|итог)/;
  EV.firmQ = (text) => FIRM.test(norm(text));
  function whole0(T, w, q, raw) {
    const few = T.trim().split(' ').length, k = w && keyOf(w), wants = / (?:хочу|хотим|хотелось|нуж[а-я]*|найди|найдите|найти|подбери|добавь|есть|можно|ищу|ищем|где) /.test(T) || few < 3;
    if (!w && / (?:нач(?:ать|ни|ните|нем)|давай|давайте) (?:[а-я]+ )?(?:заново|сначала|с нуля) /.test(T)) return { t: 'Новое мероприятие начинается с чистого листа, а это останется в списке вверху.', c: ['Новое мероприятие'] };
    if (!S.sentAt && !q && / (?:поторопи|подгони|напомни)(?:те)? (?:[а-я]+ )?$/.test(T) && !/ мне /.test(T)) return waitSay() || { t: `Пока никому не писали. Когда напишем, на ответ ${sole() ? 'будут' : 'у каждого будут'} сутки.`, c: [EV.restChip()].filter(Boolean) };
    if (!w && / (?:со?храни[а-я]*|сохран(?:ен|ено|ится|ятся)) /.test(T) && !FAV.test(T) && !/ (?:картин|дат[ауы] )/.test(T)) return { t: 'Всё сохраняется само, вернуться можно в любой день.', c: [] };
    if (!w && / (?:кто (?:у нас |уже |сейчас |есть )*(?:в команде|в смете|в проекте|выбран[а-я]*)|(?:что|кого) (?:мы |я |вы |у нас |уже )*(?:выбра[а-я]*|взяли)|(?:список|сколько|все) (?:у нас |всего |всех |наших |моих )*подрядчик(?:ов|и)|состав команды) /.test(T) && !/ (?:ответ|свобод|дешев|дорог|дорож|нужн|еще |друг|лучш|в сети|напис|напиш|пиш|молч|отказ|соглас|подтверд)/.test(T)) {
      const L = EV.vendors();
      return L.length ? { t: `В смете ${L.length} ${plural(L.length, ['подрядчик', 'подрядчика', 'подрядчиков'])}: ${list2(L.map(roleNm))}. Всего ${money(EV.est().work)}.`, c: [] } : null;
    }
    if (!w && FIRM.test(T)) {
      const c = S.sentAt && EV.dealCount();
      return { t: !c ? 'Это цены самих подрядчиков. Точную сумму каждый подтвердит в переписке, потом она закрепляется в договоре.' : c.ask ? `Цены подтвердили все, кроме одного: ${EV.nm(c.ask)} просит доплату. Потом сумма закрепляется в договоре.` : c.wait.length ? `${c.wait.length < c.n ? 'Кто ответил, цену подтвердил. Остальные назовут её в ответе' : 'Точную сумму каждый назовёт в ответе'}, потом она закрепляется в договоре.` : 'Подрядчики подтвердили цены. Дальше сумма закрепляется в договоре.' };
    }
    if (!w && / (?:что|чего) (?:ты |вы |мне |нам |бы )*(?:посовет|порекоменд)[а-я]* (?:мне |нам )?$| дай(?:те)? совет /.test(T)) return S.sentAt ? EV.answer('Что дальше?') : { t: EV.inSum('venue') ? 'Начните с площадки: от неё зависят дата и кейтеринг. Потом ведущий и фотограф, хороших бронируют раньше всех.' : nx(), c: [EV.inSum('venue') && 'Какая площадка лучше?', 'Как сэкономить?'].filter(Boolean) };
    if (/ кто (?:[а-я]+ ){0,2}(?:встре[тч]|рассад|рассаж)[а-я]* (?:[а-я]+ )?гостей /.test(T)) { const v = EV.vendorOf('coord'); return v ? { t: `Гостей ${gv(v, ['встретит', 'встретит'])} координатор, ${called(v)}.`, c: [`Написать ${RN.coord.dat}`] } : { t: 'Гостей обычно встречает координатор. Сейчас его в смете нет.', c: ['Добавь координатора'] }; }
    const no = !/ (?:задач[а-я]*|напомни) /.test(T) && wants && NOROLE.find(([re]) => re.test(T)); if (no) return { t: `${no[1]} здесь нет, их придётся найти отдельно. Чтобы не забыть, добавлю это в план.`, c: [`Добавь задачу найти ${no[2]}`] };
    if (!S.sentAt && /^\s*(?:добав|запиш|постав|созда)[а-яё]*\s+(?:новую\s+|в\s+план\s+)?(?:задач|напоминани)|^\s*напомни(?:те)?\s+мне\s/i.test(raw)) return EV.planAnswer(raw.toLowerCase(), w, { T, q, raw });
    if (q && (!w || w === 'catering') && EV.inSum('catering') && / (?:алкогол[а-я]*|напитк[а-я]*|бар) /.test(T) && / (?:вход[а-я]*|включ[а-я]*|учт[а-я]*|посчита[а-я]*|что с|в смете|в цене|есть) /.test(T)) {
      const x = (EV.est().sections.find((y) => y.id === 'catering') || { rows: [] }).rows.find((y) => /^(?:Бар|Напитки)/.test(y.who)), can = !S.sentAt && EV.ownBar(EV.ven());
      if (x) return S.save.bar ? { t: `Безалкогольные напитки в смете есть, ${money(x.sum)}. Алкоголь за вами.`, c: can ? ['Верни алкоголь в смету'] : [] } : { t: `Да, бар и напитки уже в смете: ${money(x.sum)} на ${onAll()}.`, c: can ? ['Алкоголь купим сами'] : [] };
    }
    if (!w || !EV.need(k) || (team(w) && !EV.vendorOf(w))) return null;
    const x = w === 'concept' ? null : pickOf(k);
    /* «покажи фото площадки», «хочу посмотреть работы фотографа» */
    if (x && !idle(k) && / (?:покаж|откр|посмотр|глянуть|где)[а-я]* (?:[а-я]+ ){0,2}(?:фото|фотки|фотографии|снимки|кадры|работы|портфолио|страниц[ауы]) /.test(T) && !/ (?:друг|еще |вариант|все |гост)/.test(T) && (w !== 'photo' || / фотограф(?!и)/.test(T))) return { t: `Открыл страницу: ${EV.nx(k === 'venue' ? x.short : x.name)}.`, go: `item/${k}/${x.id}`, c: [] };
    if (k === 'venue' && !idle(k) && / (?:можно|хочу|хотим|хотелось|могу|можем|когда|как|хотели) (?:[а-я]+ ){0,3}(?:посмотреть|увидеть|глянуть|осмотреть) (?:[а-я]+ )?(?:площадку|зал|место|усадьбу|ресторан|лофт) /.test(T) && !/ (?:друг|еще |вариант|карт|фото)/.test(T)) return visit('venue', x);
    /* «я передумал насчёт декора» */
    if (/ передума[а-я]* (?:[а-я]+ )?(?:насчет|про|по поводу|с|на счет) /.test(T) && !idle(k) && EV.otherOf(k)) { const out = (S.deals || {})[k] ? `Отозвать запрос ${RN[k].dat}` : `Без ${genOf([k])}`, sw = { ...EV.anew, video: 'Другой видеограф', music: djNow() ? 'Другой DJ' : 'Другие музыканты' }[k]; return k === 'venue' ? { t: `Можно выбрать ${EV.otherOf(k)}.`, c: [sw] } : { t: `Можно ${S.sentAt ? 'отозвать запрос' : `убрать ${itemTxt(k)} из сметы`} или выбрать ${EV.otherOf(k)}.`, c: [out, sw].filter(Boolean) }; }
    if (/ (?:за что|почему|откуда) (?:[а-я]+ ){0,3}\d/.test(T) && !/ (?:доплат|просит)/.test(T)) return price(w);
    /* «хочу кавер-группу», а в смете DJ */
    if (!S.sentAt && w === 'music' && djNow() && wants && !DJQ.test(T) && / (?:кавер|групп[ауы] |жив(?:ую|ая|ой) |саксофон|скрип|вокал|певи|музыкант|дуэт|трио)/.test(T)) { const L = EV.teamPool('music').filter((m) => !isDJ(m.id)).sort((a, b) => EV.mPrice(a) - EV.mPrice(b)).slice(0, 3); return L.length ? { t: `Вместо DJ есть ${list2(L.map((m) => `${EV.nx(m.name)}, ${money(EV.mPrice(m))}`))}.`, c: L.map((m) => `Беру: ${EV.nx(m.name)}`) } : null; }
    return null;
  }
  const called = (v) => (v.id === 'venue' ? EV.venue(S.b.venue.pick).short : EV.nm(v).replace(/^(?:Вокалист|[А-ЯЁ][а-яё-]+(?= «))/, (m) => low(m)));
  function cabin(T, w, q, n) {
    const L = EV.events(), cur = L.find((x) => x.on), one = T.trim().split(' ').length < 3, open = OPENS.test(T) || one;
    if (NEWEV.test(T) && !/ (?:сколько|перенес)/.test(T)) return { t: `Открываю вопросы для нового мероприятия.${cur ? ` ${cur.name} останется в списке вверху.` : ''}`, fn: () => EV.newEvent(), c: [] };
    if (/ (?:мои|все|список|другие|остальные) мероприяти[яй] /.test(T)) return L.length > 1 ? { t: `У вас ${L.length} ${plural(L.length, ['мероприятие', 'мероприятия', 'мероприятий'])}. Список открывается вверху, рядом с логотипом.`, c: L.filter((x) => !x.on).slice(0, 2).map((x) => `Открыть: ${x.name}`) } : { t: `Пока одно: ${low(cur ? cur.name : 'это')}.`, c: ['Новое мероприятие'] };
    const to = L.length > 1 && (OPENS.test(T) || / верн/.test(T)) && L.find((x) => !x.on && (T.includes(` ${low(x.name).replace(/ё/g, 'е')} `) || T.includes(` ${low(x.name).split(' ')[0].slice(0, 6)}`)));
    if (to && !w && !n) return { t: `Открываю: ${low(to.name)}.`, fn: () => EV.openEvent(to.id), c: [] };
    /* закладки: показываем карточками прямо в чате */
    if (FAV.test(T) && !n) {
      if (/ (?:добав[а-я]*|сохрани[а-я]*|отложи[а-я]*|убери|убрать|удали[а-я]*) /.test(T)) return { t: `Кого ${/ (?:убери|убрать|удали[а-я]*) /.test(T) ? 'убрать из закладок' : 'добавить в закладки'}? Назовите вариант или нажмите на значок закладки у карточки.`, c: [] };
      const k0 = w && keyOf(w), F = Object.entries(S.b.mine || {}).flatMap(([k, ids]) => (ids || []).map((id) => [k, id])).filter(([k, id]) => (!k0 || k === k0) && EV.getOf(k, id));
      return F.length ? { t: `В закладках ${F.length} ${plural(F.length, ['вариант', 'варианта', 'вариантов'])}.`, v: F.slice(0, 6).map((x) => x.join('/')), c: [] } : { t: 'В закладках пока пусто. Нажмите на значок закладки у карточки, и вариант останется там.', c: [] };
    }
    /* программу дня составляет не сервис */
    if (/ (?:тайминг[а-я]*|расписани[а-я]*|поминутн[а-я]*|программ[а-я]* (?:дня|вечера|праздника|свадьбы|мероприятия)) | (?:составит|составь|сделай|соберет|собери|напиши) (?:[а-я]+ )?программ[а-я]* /.test(T)) return EV.progAsk();
    /* как быстро отвечают: часов не обещаем, говорим, кто сейчас в сети */
    if (EV.liveAsk(T) && !(w && !n && idle(keyOf(w)))) {
      const k0 = n ? n.k : w && w !== 'concept' && EV.need(keyOf(w)) && (team(w) ? EV.vendorOf(w) : true) ? keyOf(w) : null, k = k0 === 'catering' && !n && own() ? 'venue' : k0, x = n ? n.k !== 'concept' && n.x : k && pickOf(k);
      return x ? { t: `${EV.liveSay(x, cap(k === 'agency' ? `«${x.name}»` : nameOf(k, x))).t}${SPEED.test(T) ? ' На ответ есть сутки.' : ''}`, c: n ? [] : [`Написать ${RN[k].dat}`] } : liveAll(T);
    }
    if (PERG.test(T) && !w && !/ (?:вы|ты) бер[а-я]* /.test(T) && / (?:вход|включ|складыва|считает|из чего|сколько|почему|почем |цена |стоит )/.test(T)) {
      if (!EV.headsTxt()) return { t: `Число гостей вы не называли, на цену оно не влияет. Вся смета ${money(EV.total())}.`, c: [] };
      const e = EV.est(), L = e.sections.filter((x) => x.sum > 0).map((x) => low(x.title));
      return { t: `Это вся смета, поделённая на ${onAll()}: сейчас ${money(e.perGuest)} на каждого. Внутри ${L.join(', ')}.`, c: [] };
    }
    if (n) return null;
    /* «расскажи про ведущего» */
    if (w && / (?:расскаж[а-я]*|что за|кто так(?:ой|ая|ие)|подробнее|подробности) /.test(T) && EV.need(keyOf(w)) && (!team(w) || EV.vendorOf(w))) { const k = keyOf(w), x = pickOf(k); if (x) return { ...why(k, x), go: `item/${k}/${x.id}`, c: [] }; }
    if (w && !S.sentAt && w !== 'concept' && / (?:расскаж[а-я]*|кто так(?:ой|ая|ие)|подробнее|подробности) /.test(T)) { const k = keyOf(w); if (EV.have().includes(k)) return mineTxt(k); if (idle(k) || !EV.need(k)) return none(k); }
    /* «открой переписку с ведущим»: ещё не писали, но поле уже можно открыть */
    if (w && open && w !== 'concept' && / (?:переписк|чат|диалог|сообщени)[а-я]* (?:с|со) /.test(T) && EV.inSum(keyOf(w))) { const k = w === 'catering' && own() ? 'venue' : keyOf(w), v = EV.vendorOf(k), x = pickOf(k), r = (v || x) && EV.writeTo(v ? v.key : `${k}/${x.id}`, ''); if (r) return r; }
    /* разделы открыты с первого дня */
    if (!w && / (?:сообщени[а-я]*|переписк[а-я]*|чаты|диалоги) /.test(T) && open) return { t: 'Открыл сообщения. Написать можно любому подрядчику.', go: 'messages', c: [] };
    if (S.sentAt) return null;
    if (!w && / (?:план|плана|плану|задач[а-я]*|чек лист[а-я]*|чеклист[а-я]*) /.test(T) && (open || / (?:какие|что|впереди|дальше) /.test(T))) return { t: 'Открыл план: задачи по порядку, каждая со своим сроком.', go: 'plan', c: [] };
    if (!w && / (?:проект|проекту|подбор[а-я]*|вариант[а-я]*) /.test(T) && / (?:откр[а-я]*|перейди|верн[а-я]*) /.test(T) && !/ как было /.test(T)) return { t: 'Вот весь подбор.', go: 'project', c: [] };
    return null;
  }
  /* ---------------- кейтеринг: чей, можно ли другой, сколько сбор ---------------- */
  const EAT = '(?:кейтеринг[а-я]*|кухн[а-я]*|еда|еды|еду|едой|повар[а-я]*)', WHOSE = '(?:сво(?:й|я|е|и|его|ю|ей|им|ими|их)|друг(?:ой|ая|ую|ого|им|ом)|люб(?:ой|ая|ую|ым|ого)|чуж[а-я]+|сторонн[а-я]+)';
  const MYFOOD = new RegExp(` ${WHOSE} (?:[а-я]+ )?${EAT} | ${EAT} (?:[а-я]+ ){0,2}(?:${WHOSE}|со стороны) | (?:привезти|принести|пригласить|заказать) (?:[а-я]+ )?(?:еду|кейтеринг|повара) `);
  const KITCH = / (?:кейтеринг|кухн)[а-я]* (?:[а-я]+ )?(?:от|у|на) (?:самой |этой |нашей )?площадк[а-я]* | (?:у|на) (?:самой |этой |нашей )?площадк[а-я]* (?:[а-я]+ ){0,2}(?:кухн|кейтеринг)[а-я]* | есть (?:ли |там |здесь |своя |у них )*кухн[а-я]* | кухн[а-я]* (?:там |здесь )?есть /;
  const CAN = / (?:можно|нельзя|разреш[а-я]*|пуска[а-я]*|пустят) /, PRICEQ = / (?:сколько|почем|цена|цену|цены|стоит|стоимость) /, OTHERQ = / (?:почему|какой|какая|какое|какие|какую|покажи[а-я]*|посоветуй[а-я]*|дешевле|подешевле|дороже|лучше|выгоднее) /;
  const feeTxt = (f) => (f.fee ? `сбор ${money(f.fee)} с гостя` : 'без сбора');
  /* «можно свой кейтеринг?»: отвечаем про площадку и ничего не меняем */
  function foodCan(T) {
    const v = EV.ven(), f = EV.foodOf(v), c = S.sentAt || S.past || !EV.need('catering') ? [] : [/ сво/.test(T) ? 'У нас свой кейтеринг' : 'Другой кейтеринг'];
    if (!EV.need('venue')) return { t: 'Площадка у вас своя, поэтому кейтеринг любой. Про сбор уточните там.', c };
    if (idle('venue')) return { t: 'Да, можно любой: площадки в смете пока нет.', c };
    if (f.kind === 'only') return { t: `Нет. ${onlyTxt()}`, c: c.length ? ['Хочу другой кейтеринг'] : [] };
    return { t: f.fee ? `Да, можно. ${v.short} берёт за это ${money(f.fee)} с гостя, на ${guestsTxt(f.n)} выйдет ${money(f.fee * f.n)}.` : `Да, можно. ${v.short} пускает любой кейтеринг, без сбора.`, c };
  }
  function feeSay(x) {
    const v = x || EV.ven(), f = EV.foodOf(v), here = !x || (EV.inSum('venue') && x.id === S.b.venue.pick);
    if (!x && !EV.need('venue')) return { t: 'Площадка у вас своя: берёт ли она сбор за кейтеринг, спросите там.', c: [] };
    if (!x && idle('venue')) return { t: 'Сбора нет: площадки в смете пока нет.' };
    if (!f.fee) return { t: `Сбора нет: ${v.short} ${f.kind === 'only' ? 'работает только со своим кейтерингом' : 'пускает любой кейтеринг'}.` };
    return { t: `${v.short} берёт за ${f.kind === 'none' ? '' : 'другой '}кейтеринг ${money(f.fee)} с гостя, на ${guestsTxt(f.n)} это ${money(f.fee * f.n)}.${!here ? '' : own() ? ' Сейчас стоит кейтеринг от площадки, с ним сбора нет.' : EV.feeSum() || EV.have().includes('catering') ? ' В смете он уже есть.' : ''}` };
  }
  function kitchenSay() {
    const v = EV.ven(), f = EV.foodOf(v), on = own() && EV.inSum('catering');
    if (!EV.need('venue')) return { t: 'Площадка у вас своя, про кухню спросите там.', c: [] };
    if (idle('venue')) return EV.idleSay('venue');
    if (f.kind === 'none') return { t: `У площадки ${v.short} своей кухни нет, кейтеринг приглашают любой, ${feeTxt(f)}.` };
    return { t: `Да, есть: меню ${money(f.per)} на гостя${on ? ', оно сейчас в смете' : ''}. ${f.kind === 'only' ? 'Другой кейтеринг сюда нельзя.' : `Другой кейтеринг тоже можно, ${feeTxt(f)}.`}`, c: S.sentAt || !EV.need('catering') ? [] : [f.kind === 'only' ? 'Хочу другой кейтеринг' : on ? 'Другой кейтеринг' : 'Кейтеринг от площадки'] };
  }
  function foodAsk(T, q, n) {
    if (WRITE.test(T)) return null;
    if (/ сбор(?:а|у|ом|ы|ов)? /.test(T) && (q || / (?:кейтеринг|площадк|гостя)/.test(T)) && !/ сбор[а-я]* гост| (?:во сколько|когда|где|время|место|начало) /.test(T)) return feeSay(n && n.k === 'venue' ? n.x : null);
    if (n || !(q || CAN.test(T))) return null;
    const at = KITCH.test(T);
    if (at && PRICEQ.test(T)) { const f = EV.foodOf(EV.ven()); return !f.sum ? null : { t: `Кейтеринг от площадки: ${money(f.sum)} на ${guestsTxt(f.n)}, меню ${money(f.per)} на гостя.`, c: own() || S.sentAt ? [] : ['Кейтеринг от площадки'] }; }
    if (PRICEQ.test(T) || OTHERQ.test(T)) return null;
    if (MYFOOD.test(T) && (!at || (CAN.test(T) && / (?:сво|друг|люб|чуж|сторон)/.test(T)))) return foodCan(T);
    return at ? kitchenSay() : null;
  }
  /* у человека свой кейтеринг, а площадка пускает только свой: вместе с ним меняем и площадку */
  function myFood() {
    if (!EV.need('catering') || !only()) { const r = already('catering'), f = r.ch && EV.inSum('venue') ? EV.foodOf(EV.ven()) : null; if (f && f.fee) r.t = [...[].concat(r.t), `Сбор площадки за ваш кейтеринг, ${money(f.fee * f.n)}, уже в сумме.`]; return r; }
    const v0 = EV.ven(), was = EV.total(), p0 = picks(); if (EV.settledIn('venue')) return { t: `${v0.short} работает только со своим кейтерингом. С вашим нужна другая площадка.`, c: ['Другая площадка'] };
    EV.snap(); S.b.venue.by = 0; delete p0.catering;
    shrink(listed() ? S.brief.need.filter((x) => x !== 'catering') : S.brief.need, { have: [...new Set([...EV.have(), 'catering'])], conds: [...new Set([...S.brief.conds, EV.ANYC])] });
    const v = EV.ven(); return { t: [`Хорошо, кейтеринг больше не ищем. ${tail(was)}`, v.id === v0.id ? `${v0.short} работает только со своим кейтерингом, другой площадки под ваши условия нет.` : `${v0.short} работает только со своим, поэтому площадка теперь ${v.short}: ${plc(v)}.`, others(p0)].filter(Boolean), c: UNDO, ch: 1 };
  }
  /* площадка с заявкой начинает или перестаёт кормить: письмо ей уходит само (EV.sentFix). Возвращает, ушло ли оно */
  function told(fn) { const d = S.deals.venue, at = d && d.at; if (d && d.own === undefined) d.own = own(); fn(); EV.sentFix(); return !!d && d.at !== at; }
  function ownIn(say, was, fn) { const y = told(fn); return { t: `${say} кейтеринг от площадки${y ? ', попросил её подтвердить новую сумму' : ''}. ${tail(was)}`, c: askIf('venue'), ch: 1 }; }
  /* кейтеринг в проекте больше не ищем: заявку ему, если она ушла, отзываем */
  function cutOwn(k) { S.brief.have = [...new Set([...EV.have(), k])]; if (listed()) S.brief.need = S.brief.need.filter((x) => x !== k); EV.sentFix(); }
  /* убрать из сметы вместе с заявкой */
  const dropSent = (k) => { if (k === 'catering') return cutOwn(k); EV.dropRole(k, k === 'venue' && (() => { S.brief.have = [...new Set([...EV.have(), k])]; if (listed()) S.brief.need = S.brief.need.filter((x) => x !== k); })); };
  /* итог без этих разделов: пробуем и возвращаем как было */
  const sumNo = (...K) => { const X = [...new Set([...K.map((k) => EV.slotOf(k)), S.b.catering, S.b.tech])], was = X.map((x) => ({ ...x })); K.forEach((k) => { if (k === 'venue') EV.dropVenue(); else EV.slotOf(k).off = true; }); const t = EV.total(); X.forEach((x, i) => { Object.keys(x).forEach((y) => delete x[y]); Object.assign(x, was[i]); }); return t; };
  /* после отправки: добавить подрядчика или вернуть. Остальных не трогаем, у них уже заявки */
  function addSent(k, T) {
    if (!every().includes(k)) return null;
    const was = EV.total(), man = team(k) || k === 'decor', L = man ? EV.teamPool(k).map((x) => x.id) : k === 'venue' ? EV.venuePool().fit.map((x) => x.id) : ['']; if (!L.length) return null;
    Object.assign(S.brief, wanted(k));
    if (man && !(EV.slotOf(k) || {}).pick) (k === 'decor' ? S.b.concept : S.b.team.roles)[k] = { pick: offer(k).id, short: L.slice(0, 3) };
    if (k === 'venue' && !L.includes(S.b.venue.pick)) S.b.venue.pick = L[0];
    if (k === 'catering' && S.b.catering.pick === 'mine') S.b.catering.pick = food1();
    if (k === 'catering' && EV.inSum('venue') && { only: S.b.catering.pick !== 'own', none: S.b.catering.pick === 'own' }[EV.foodKind(EV.ven())]) EV.setVenue(S.b.venue.pick);
    const say = / верн[а-я]* /.test(T) ? 'Вернул' : 'Добавил', r = k === 'catering' && S.b.catering.pick === 'own' && ownIn(say, was, () => flip(k, true)); if (r) return r;
    flip(k, true); EV.sentFix(); const v = EV.vendorOf(k); if (!v) return null;
    return { t: `${say} ${itemTxt(k)}: ${noDJ(EV.nx(EV.nm(v)), k)}, ${money(v.sum)}. ${tail(was)}`, c: askIf(k), ch: 1 };
  }
  /* после отправки: свой подрядчик вместо найденного, кейтеринг площадки, повторная просьба отправить */
  /* «площадка уже есть», «фотографа нашли сами», «площадку не ищем»: подрядчик у людей свой */
  const HASOWN = / уже (?:есть|нашл[а-я]*|нашел) | (?:договорил[а-я]*(?: с [а-я]+)? сам[аи]?|сам[аи]? договорил[а-я]*) | (?:нашл[а-я]*|нашел) (?:[а-я]+ ){0,2}сам[аи]? | сам[аи]? (?:[а-я]+ ){0,2}(?:нашл[а-я]*|нашел) | не (?:ищем|ищу|ищи|ищите|подбирай[а-я]*) | (?:нашл[а-я]*|нашел) (?:(?:себе|хорош[а-я]*|друг[а-я]*|уже) )?(?:площадк|ресторан|зал |лофт|усадьб|ведущ|фотограф|видеограф|дидже|dj |декоратор|координатор|кейтеринг|повар)| у (?:меня|нас) (?:уже )?есть (?:(?:зал|место) $|площадк|ресторан|ведущ|фотограф|видеограф|музык|дидже|dj |декоратор|координатор|техник|звук|кейтеринг|повар)/;
  /* площадка: «у нас свой зал», а не «со своим алкоголем»; «фотограф на площадке» не о площадке */
  const PL = '(?:площадк[а-я]*|зал|зала|зале|залом|залы|место|ресторан[а-я]*|усадьб[а-я]*|помещени[а-я]*|лофт[а-я]*)', OWNPL = new RegExp(` сво(?:й|я|е|ю|и|его) (?:[а-я]+ )?${PL} | ${PL} (?:у (?:нас|меня) |уже |тоже |будет |есть )*сво(?:й|я|е|и) `), ATPL = new RegExp(` (?:на|в|от|для|из|к|ко|по) (?:[а-я]+ )?${PL} `);
  /* at: подрядчика назвали по имени */
  function sentOwn(T, w, q, no, at) {
    const k = keyOf(w), v = w && EV.vendorOf(k), own1 = !q && HASOWN.test(T) && !/ (?:вопрос|просьб|пожелан|замечан|проблем|ответ|смет)[а-я]* /.test(T), mine = k === 'venue' ? OWNPL.test(T) || (own1 && !ATPL.test(T)) : / сво(?:й|я|е|и|его|ю|их|им|ими) /.test(T) || own1, few = T.trim().split(' ').length;
    if (!w && !q && !EV.unsent().length && / (?:отправ[а-я]*|разошли[а-я]*|пошли|пошлите) (?:[а-я]+ )?(?:заяв[а-я]*|всем|остальн[а-я]*) /.test(T)) return { t: sole() ? `${cap(datv(sole()))} уже написали.` : EV.vendors().every((v) => EV.wrote(v.key, 'me')) ? 'Всем подрядчикам уже написали.' : 'Писать больше некому: остальные сами подтвердили дату.', c: ['Кто ответил?'] };
    if (!w && !q && REST.test(T) && EV.asked().every((i) => EV.inSum(i))) return { t: 'Всё, что вы просили, уже в смете.' };
    if (WRITE.test(T)) return null;
    /* «нужен ли ведущий?»: если он в проекте, говорим, что выйдет без него, если нет, то что выйдет с ним */
    const out0 = w && !v && !byVen(k) && every().includes(k), plus = q && / добав[а-я]* /.test(T);
    if (no && out0 && !WHAT.some(([id, re]) => re.test(T) && EV.vendorOf(keyOf(id)))) return { t: `${cap(genOf([k]))} в смете и так нет.` };
    if (q && !no && out0 && (plus || NEEDQ(T, w)) && !EV.have().includes(k)) return EV.idleSay(k);
    if (mine && out0 && !no) { if (q) return { t: `Да, можно. В смету ${EV.partsGv([k], ['он тогда не входит', 'она тогда не входит', 'они тогда не входят'])}.`, c: [] }; if (EV.have().includes(k)) return mineTxt(k); cutOwn(k); return { t: `Хорошо, ${itemTxt(k)} не ищем.`, ch: 1 }; }
    if (plus && v && few < 6 && !mine) return { t: `${itemNom(k)} уже в смете: ${EV.nx(EV.nm(v))}.` };
    if (q && !no && w && NEEDQ(T, w) && (v || byVen(k))) {
      const on = byVen(k) ? 'Кейтеринг уже в смете, готовит площадка.' : `${itemNom(k)} уже в смете: ${EV.nx(EV.nm(v))}.`;
      if (k === 'venue') return { t: on };
      return k === 'catering' && only() ? { t: `${on} ${onlyTxt()}` } : { t: `${on} Без ${genOf([k])} итог станет ${money(sumNo(k))}.`, c: [S.deals[k] ? `Отозвать запрос ${RN[k].dat}` : `Без ${genOf([k])}`] };
    }
    if (byVen(k)) {
      if (few < 2) return EV.answer('Что с кейтерингом?');
      if (/ (?:друг(?:ой|ого|им)|замени[а-я]*|поменя[а-я]*|смени[а-я]*|дешевл[а-я]*|подешевле|не нравится|вариант[а-я]*|покаж[а-я]*) /.test(T)) return only() ? { t: onlyTxt(), c: ['Другая площадка'] } : ask2(k);
      if (q && !no) return null;
      if (!no && !mine && (KITCH.test(T) || (BACK.test(T) && few < 4))) return { t: 'Кейтеринг от площадки уже в смете.', c: ['Другой кейтеринг'] };
      if (!no && !mine) return null;
      if (only()) return { t: onlyTxt(), c: ['Другая площадка'] };
      if (q) return { t: `Можно. Итог станет ${money(sumNo(k))}.`, c: ['Без кейтеринга'] };
      const p = EV.ven(), f = EV.foodOf(p); S.ask = { k: 'venue', t: 'Кейтеринг у нас будет свой, от вас он не понадобится.', wish: 1, food: 1 };
      return { t: no ? 'Хорошо. Убрать кейтеринг из сметы и передать это площадке?' : `Можно: ${p.short} ${f.fee ? `берёт за это ${money(f.fee)} с гостя` : 'пускает любой кейтеринг, без сбора'}. Убрать из сметы кейтеринг площадки и сказать ей, что будет ваш?`, c: ['Передать площадке'] };
    }
    /* «без ведущего и звука»: отзываем заявки у всех названных, а не у первого */
    const recall = / (?:отозв[а-я]*|отзови|отзовите) /.test(T), bez = no && !/ (?:убер|убир|убр|не нуж|откаж|исключ)/.test(T) && (T.match(/ без (.*)$/) || [])[1];
    /* «ведущий без конкурсов», «убери конкурсы у ведущего»: это пожелание, а не отказ от ведущего */
    const Z = bez ? ` ${bez}` : T.replace(/ у (?!нас |меня )[а-я]+(?= )/g, ''), L = at ? [k] : !(no || recall) ? [] : [...new Set(WHAT.filter(([id, re]) => re.test(Z) || (id === 'music' && djNow() && DJQ.test(Z))).map(([id]) => keyOf(id)))].filter((i) => (team(i) || ['decor', 'catering', 'tech'].includes(i) || (i === 'venue' && !ATPL.test(T))) && EV.vendorOf(i));
    if (bez && (!L.length || / (?:после|до|во время|пока) /.test(Z))) return null;
    /* отзывать можно только то, что отправляли: кто подтвердил дату сам, заявки не получал */
    const J = L.length ? L : [k]; if (recall && !q && v && J.every((i) => RN[i] && !S.deals[i] && !EV.wrote((EV.vendorOf(i) || {}).key, 'me'))) return { t: `${cap(list2(J.map((i) => RN[i].dat)))} ещё не писали, отзывать нечего.`, c: J.length > 1 ? [] : [newOf(J[0]), `Без ${genOf(J)}`].filter(Boolean) };
    /* сразу все заявки: по одной, чтобы лишнего не отменить */
    if (recall && / (?:все|всех|всем|заявки|запросы) /.test(T) && !L.length) { const M = EV.vendors().filter((x) => (S.deals || {})[x.id] && RN[x.id]); return { t: M.length ? 'Отзываю по одному, чтобы не отменить лишнего. С кого начать?' : 'Отзывать сейчас нечего.', c: M.slice(0, 3).map((x) => `Отозвать запрос ${RN[x.id].dat}`) }; }
    if (L.length === 1 && L[0] !== k) return sentOwn(T, L[0], q, no);
    if (L.length > 1 && q) return { t: `Можно. Итог станет ${money(sumNo(...L))}.`, c: L.some((i) => S.deals[i]) ? [`Отозвать запросы ${list2(L.map((i) => RN[i].dat))}`] : [] };
    if (L.length > 1) {
      const D = recall ? L.filter((i) => S.deals[i]) : L, names = list2(D.map((i) => EV.nx(EV.nm(EV.vendorOf(i))))), out = L.some((i) => S.deals[i]); if (out && !recall) return { t: `Хорошо. Отозвать запросы: ${names}?`, c: [`Отозвать запросы ${list2(L.map((i) => RN[i].dat))}`] };
      const was = EV.total(); D.forEach(dropSent); return { t: `${out ? `Отозвал ${D.length > 1 ? 'запросы' : 'запрос'}` : 'Убрал из сметы'}: ${names}. ${tail(was)}`, ch: 1 };
    }
    if (w && !v && !q && !no && !mine && !EV.inSum(k) && (BACK.test(T) || (k === 'catering' && KITCH.test(T)))) return addSent(k, T);
    if (w && few < 2 && every().includes(k)) return whoIs(k);
    if (!v) return !out0 || w === 'concept' ? null : EV.have().includes(k) ? mineTxt(k) : EV.idleSay(k);
    if (!q && !no && / верн[а-я]* /.test(T) && / (?:прежн|стар|предыдущ|прошл|перв)[а-я]* /.test(T)) return ask2(k);
    if (!q && !no && / (?:добав|верн)[а-я]* /.test(T) && few < (k === 'tech' ? 5 : 4)) return { t: `${itemNom(k)} уже в смете: ${EV.nx(EV.nm(v))}.` };
    if (!team(k) && !['venue', 'decor', 'catering', 'tech'].includes(k)) return null;
    const nm = EV.nm(v), was = EV.total(), out = !!S.deals[k], take = `Отозвать запрос ${RN[k].dat}`;
    /* вместе с площадкой уходит и кейтеринг от неё */
    const fed = k === 'venue' && own() && EV.inSum('catering');
    const drop = () => { dropSent(k); const y = fed && EV.vendorOf('catering'), t = `${out ? 'Отозвал запрос' : 'Убрал из сметы'}: ${EV.nx(nm)}. ${tail(was)}`; return { t: y ? [t, `Кейтеринг был от площадки, теперь он отдельно: ${EV.nm(y)}, ${money(y.sum)}.`] : t, ...(y ? { c: askIf('catering') } : {}), ch: 1 }; }, sure = () => (out ? { t: `Хорошо. Отозвать запрос: ${EV.nx(nm)}?${fed ? ' Вместе с площадкой уйдёт и её кейтеринг, подберу другой.' : ''}`, c: [take] } : drop());
    if (recall && !q) return drop();
    if (k === 'catering' && KITCH.test(T) && !q && !no && !mine) {
      if (!EV.inSum('venue')) return EV.need('venue') ? EV.idleSay('venue') : { t: 'Площадка у вас своя. Если там есть кухня, отметьте кейтеринг как свой.', c: ['У нас свой кейтеринг'] };
      if (EV.foodKind(EV.ven()) === 'none') return { t: `У площадки ${EV.ven().short} своей кухни нет, кейтеринг приглашаем отдельно.` };
      return out ? EV.insteadOf('catering', 'own') : ownIn('Поставил', was, () => EV.put('catering/own'));
    }
    if (mine && (q || own1 || (few < 3 && !/ фото /.test(T)) || / (?:у (?:меня|нас)|нашл[а-я]*|нашел|есть|будет|буд[уе]т|возьм[а-я]*|позов[а-я]*|приглас[а-я]*) /.test(T))) return q ? { t: `Да, можно. Итог станет ${money(sumNo(k))}.`, c: [out ? take : k === 'venue' ? 'Площадка уже есть' : `У нас ${RN[k].pl ? 'свои' : 'свой'} ${RN[k].nom}`] } : sure();
    if (no && L.includes(k)) return q ? { t: `Можно. Итог станет ${money(sumNo(k))}.`, c: [out ? take : `Без ${genOf([k])}`] } : sure();
    return null;
  }
  const foodWant = (T) => (/ сво/.test(T) ? myFood() : only() ? freeFood() : / люб/.test(T) ? foodCan(T) : other('catering', false));
  /* «есть ли запас?», «на непредвиденное»: отдельного запаса в итоге нет. «А если что-то пойдёт не так?», «а если фотограф не приедет?»: замена и договор */
  const riskSay = (T) => {
    const bad = / (?:если|вдруг) (?:вдруг )?(?:что (?:то|нибудь|либо)|все) (?:[а-я]+ )?(?:пойдет|случится|произойдет|сорвется|сломается)| гаранти[а-я]* | (?:если|вдруг) (?:вдруг )?(?:подрядчик[а-я]*|кто (?:то|нибудь)|ведущ[а-я]*|фотограф[а-я]*|видеограф[а-я]*|диджей|декоратор|музыкант[а-я]*|он|она|они) (?:вдруг |просто )?(?:не (?:приед|прид|яв)|заболе|подвед|пропад)[а-я]* /.test(T);
    if (WRITE.test(T) || !(bad || / непредвид/.test(T) || (/ запас(?:а|ом|у)? /.test(T) && !/ в запас | времени | места /.test(T)))) return null;
    if (bad && EV.agNow()) return agRisk();
    if (bad) return { t: ['Если кто-то откажет, сразу спрошу следующего из ваших вариантов.', 'Договор вы подписываете с каждым подрядчиком напрямую: за свою работу отвечает он сам.'], c: [] };
    const e = EV.est(), L = S.sentAt || S.past || !e.budget ? [] : thrifty(e);
    return { t: `Итог складывается только из сумм подрядчиков, отдельного запаса в нём нет. Сейчас ${ofTxt(e)}.${L.length ? ` ${thriftTxt(L)}` : ''}`, c: thriftC(L) };
  };

  /* ---------------- как организовать ----------------
     сами, через агентство или оба варианта рядом. Порядок блоков меняется только вместе со страницей проекта, поэтому открываем её */
  const POLITE = / (?:с?може(?:шь|те)|сделай(?:те)?|убери(?:те)?|перенеси(?:те)?|поставь(?:те)?|поменяй(?:те)?|замени(?:те)?|добавь(?:те)?|верни(?:те)?|уложи(?:те)?|подбери(?:те)?|найди(?:те)?|давай(?:те)?|пожалуйста) /;
  const ALONE = /^ (?:(?:мы|я|давай|давайте|лучше|хочу|хотим|будем|буду|все|пока|тогда|ну|да|нет) )*(?:сами|сам|сама|самостоятельно)(?: (?:все|всем|этим|справимся|справлюсь|организуем|организую|сделаем|займемся|будем|организовывать|организовать|хотим|хочу))* $|^ (?:(?:мы|я|все|всем|этим|лучше|тогда) )*(?:сделаем|сделаю|справимся|справлюсь|займемся|займусь) (?:(?:все|всем|этим) )*(?:сами|сам|сама) $/;
  const TWO = / (?:и так и (?:так|этак|эдак)|оба (?:варианта|способа)|и с агентством и без(?: него| агентства)?|и сами и (?:через|с) агентств[а-я]*|и через агентство и сами) /;
  const NOAG = / (?:убер[а-я]*|убрать|скрой[а-я]*|скрыть|спрячь[а-я]*|не показыва[а-я]*|не нуж[а-я]*|не надо|не интересу[а-я]*|обойд[а-я]* без) (?:[а-я]+ ){0,2}агентств[а-я]* | агентств[а-я]* (?:[а-я]+ ){0,2}(?:не нуж[а-я]*|не надо|не интересу[а-я]*|убер[а-я]*|убрать) /;
  const MOREAG = / (?:верн[а-я]*|добав[а-я]*) (?:[а-я]+ ){0,2}агентств[а-я]* /;
  /* на странице агентства: «берём их», «нам подходит» */
  const THEY = /^ (?:(?:да|ок|хорошо|мы|нам|давай|давайте) )*(?:хочу|хотим|берем|беру|выбираем|выбираю|подходит|подходят|нравится|нравятся|согласны)(?: (?:это|этот|эти|их|агентство|нам|через них|с ними|очень))* $/;
  /* «гости доберутся сами», «вы сами всё организуете?», «торт привезём сами» — не про способ */
  const NOTUS = / (?:вы|ты|он|она|они|кто|гост[а-я]*|подрядчик[а-я]*|родител[а-я]*|друзья|молодые) (?:[а-я]+ ){0,3}сам(?:а|и)? | сам(?:а|и)? (?:[а-я]+ ){0,2}(?:вы|ты|он|она|они|гост[а-я]*) | (?:церемони|регистраци|конкурс|программ|торт|десерт|алкогол|напитк|шампанск|приглаш|рассад|тан[ец]|украс|украш)[а-я]* /;
  EV.wayAsk = (raw) => {
    const T = norm(raw), w = S.b && whatIs(T), ag = / агентств[а-я]* /.test(T), at = EV.cur() === 'agency';
    if (!S.b || S.past || (w && !ag) || (!ag && !/ под ключ /.test(T) && NOTUS.test(T)) || WRITE.test(T)) return null;
    const why = ag && / (?:зачем|смысл|стоит ли|нужн[а-я]*|обязательно) /.test(T), cmp = ag && / (?:или|дорого|дороже|дешевле|выгодн[а-я]*|(?:сравн[а-я]*|разниц[а-я]*) (?:[а-я]+ )*(?:сам|сами|самим|самостоятельно|без)) /.test(T);
    const way = EV.wayOf(raw) || (TWO.test(T) ? 'both' : ALONE.test(T) || NOAG.test(T) ? 'self' : MOREAG.test(T) ? 'more' : ''), q = !POLITE.test(T) && (isQ(T, raw) || cmp || / (?:ли|зачем) /.test(T));
    if (!(way || (q && (why || cmp))) || named(T, raw, w)) return null;
    delete S.what;
    if (S.sentAt && !q) return way === 'self' ? { t: 'Так и есть: вы общаетесь с подрядчиками напрямую, без агентства.' } : reply('агентство');
    /* «покажи оба варианта» на странице варианта или под карточками — про сами карточки */
    const last = S.chat.filter((m) => m.w === 'b').pop(); if (/ оба варианта /.test(T) && !ag && (EV.cur() === 'item' || EV.cmpOn() || (last && last.v))) return null;
    const a = lowAg(), sum = money(EV.agencySum(a)), mine = money(EV.total()), solo = EV.howOf() === 'self' ? [] : ['Организуем сами'];
    if (q) {
      if (at && !way) return null;
      const fit = S.sentAt ? '' : agFit(a);
      if (why || way === 'self') return { t: `${/ зачем /.test(T) ? 'Агентство берёт на себя подрядчиков, договоры и сам день.' : 'Можно и без него: подрядчики уже подобраны, написать им могу я.'} ${fit ? 'С теми же подрядчиками самим' : 'Самим'} выйдет ${mine}, с агентством от ${sum}.`, c: [...solo, 'Покажи агентства'] };
      if (cmp || way === 'both') return { t: `Самим дешевле: ${mine} против ${sum} с ${fit ? 'теми же подрядчиками и ' : ''}самым недорогим агентством, «${a.name}». Зато агентство возьмёт на себя подрядчиков, договоры и сам день.${fit}`, c: [...solo, 'Хочу через агентство'] };
      return { t: `Да, можно. Агентство возьмёт на себя подрядчиков, договоры и сам день. ${fit ? 'С теми же подрядчиками и' : 'С'} самым недорогим, «${a.name}», выйдет ${sum}, самим ${mine}.${fit}`, c: ['Хочу через агентство'] };
    }
    if (at && way === 'agency') return agTake(EV.agency(EV.args()[0]));
    /* «30 гостей, через агентство»: сначала сам проект, потом способ */
    const g = EV.got(raw), first = g.guests || g.dateMode || g.city || g.bmode ? change(g) : null;
    /* «верни агентства» после «скрой агентства»: возвращаем как было. Подбор ради них заново не собираем */
    if (way === 'more' && S.brief.how === 'self' && / верн/.test(T)) { const u = S.undo ? JSON.parse(S.undo) : {}; return u.way ? wayBack(u) : agFee(); }
    return goWay(way !== 'more' ? way : EV.howOf() === 'agency' ? 'agency' : 'both', a, first);
  };
  /* отмена обычной правки способ не трогает, поэтому в снимке отмечаем, что вернуть нужно и его.
     Работа агентства входит в бюджет: если вместе с ней смета уже не помещается, подбор собирается заново, и мы говорим, что в нём стало другим */
  function setHow(way, same) {
    if (same) return [];
    const was = EV.total(), p0 = picks(); S.undo = JSON.stringify({ ...JSON.parse(S.undo), way: 1 }); const [say, ...L] = EV.setWay(way), o = say && others(p0);
    return !say ? [] : [o ? `${o.replace('уложиться в бюджет', 'вместе с работой агентства уложиться в бюджет')} Смета ${money(EV.total())} вместо ${money(was)}.` : say, ...L];
  }
  /* то же самое, но только посчитать: проект остаётся прежним */
  function agFit(a) {
    const h = held(), roll = EV.rollFrom, L = EV.setWay('both'), sum = money(EV.agencySum(a)); unheld(h); EV.rollFrom = roll;
    return L.length ? ` Чтобы остаться в бюджете, подберу подрядчиков заново: вместе с агентством выйдет ${sum}.` : '';
  }
  function goWay(way, a, first) {
    const was = EV.howOf(), same = S.brief.how === way || (way === 'both' && was === way);
    if (!same && !first) EV.snap(); const re = setHow(way, same), sum = money(EV.agencySum(a)), on = EV.agencyOn();
    const t = way === 'agency' ? `${same ? 'Агентства уже сразу под сметой.' : 'Поставил агентства сразу под сметой, подрядчики ниже.'} ${EV.waits().length ? `То, что сейчас в смете, с агентством «${a.name}» выйдет в` : `С самым недорогим, «${a.name}», всё вместе выйдет в`} ${sum}.`
      : way === 'both' ? `Оба варианта на странице: подрядчики под сметой, агентства в самом конце. Самим выйдет ${money(EV.total())}, с агентством от ${sum}.`
      : same ? 'Так и отмечено: организуете сами, без агентства.' : was === 'agency' ? `Отметил: организуете сами. Подрядчики теперь сразу под сметой${on ? ', агентства в конце страницы' : ''}.`
      : `Отметил: организуете сами.${on ? ' Агентства остались в самом конце страницы, на случай если передумаете.' : ''}`;
    return { t: [...(first ? first.t : []), ...re, t], go: way === 'agency' ? 'agencies' : same && way === 'self' && !first ? '' : 'project', ...(!same || first ? { c: UNDO, ch: 1 } : way === 'both' ? { c: ['Покажи агентства'] } : {}) };
  }
  function wayBack(u) {
    const was = EV.howOf(), sum = EV.total(); EV.unsnap(); S.brief.how = u.brief.how || null; const h = EV.howOf();
    return { t: `Вернул как было: ${h === 'agency' ? 'агентства снова сразу под сметой' : was === 'agency' && EV.agencyOn() ? 'агентства снова в конце страницы' : h === 'both' ? 'на странице оба варианта' : 'организуете сами'}.${EV.total() === sum ? '' : ` Итог ${money(EV.total())}.`}`, go: 'project', ch: 1 };
  }
  /* ---------------- выбранное агентство ----------------
     Его выбирают, меняют и отменяют теми же словами, что и подрядчика. Выбрать можно, когда оно ответило на смету или вы уже созвонились */
  const AGPICK = / (?:выб(?:ер|ир|ра)[а-я]*|беру|берем|возьм[а-я]*|взять|бронир[а-я]*|утвер[а-я]*|остан[ао][а-я]+ на|(?:хочу|хотим|давай|давайте)(?= (?:их|этих|это) )) /, AGOFF = / (?:отмен[а-я]*|убер[а-я]*|убрать|передума[а-я]*|отка[а-я]+|без|не (?:нужн[а-я]*|надо|хо[а-я]+|будем|буду)|сним[а-я]*|расхоте[а-я]*) /, AGSWAP = / (?:друг[а-я]*|поменя[а-я]*|смени[а-я]*|замени[а-я]*|остальн[а-я]*) /, AGTOLD = / (?:что|чего) (?:[а-я]+ ){0,3}(?:ответил[а-я]*|пишет|пишут|написал[а-я]*|сказал[а-я]*) | ответил[а-я]* /;
  const AGMANY = / агентств(?:а|ам|ами|ах)? /, AGONE = / (?:у|от|из|для|про|кроме|работ[а-я]+|телефон|номер|договор[а-я]*|команд[а-я]*|отзыв[а-я]*|процент|комисси[а-я]*|цен[а-я]+|услуг[а-я]*|смет[а-я]*|ответ[а-я]*|наш[а-я]*|этого|выбранного) агентства /g;
  /* названный стоит в смете: у агентства и концепции своего раздела там нет */
  const onN = (n) => !!n && !['concept', 'agency'].includes(n.k) && EV.isOnOf(n.k, n.x.id);
  const AGFIRM = / (?:выб(?:ер|ир|ра)[а-я]*|утвер[а-я]*|беру|берем|возьм[а-я]*) /, LIKED = / (?:нрав|подход|устра)[а-я]* /;
  const agTo = (x) => `агентство «${x.name}»`;
  const agDeal = () => (EV.agNow() && EV.dealsDone() ? { t: `Договор с агентством «${EV.agNow().name}» уже подписан.`, c: [] } : EV.agNow() ? { t: `Договор подписываете с агентством «${EV.agNow().name}»: с подрядчиками оно договорится само.`, c: ['Напиши агентству'] } : { t: 'Договор подпишете с тем агентством, которое выберете. Условия можно обсудить с ним в переписке.', c: ['Покажи агентства'] });
  const agFee = () => { const L = seenAg(), a = lowAg(); return agAll(L.length > 1 ? `Агентства берут от ${a.fee} до ${Math.max(...L.map((x) => x.fee))}% от суммы подрядчиков.` : `Агентство «${a.name}» берёт ${a.fee}% от суммы подрядчиков.`); };
  const agRun = (G) => ({ t: `Всё это берёт на себя ${agTo(G)}: подрядчиков, договоры с ними и сам день.`, c: nxC().c });
  const agPay = () => { const G = EV.agNow(), done = G && EV.dealsDone(); return `${done ? '' : 'Сейчас платить не нужно. '}${G ? `Платите по договору с агентством «${G.name}»: ${money(EV.agWith(G, EV.est().work))} под ключ, сроки ${done ? 'указаны' : 'укажут'} в нём.` : 'Сроки оплаты укажут в договоре с агентством, которое выберете.'}`; };
  /* подрядчик отказал, а их ведёт выбранное агентство */
  const agRisk = () => ({ t: `Подрядчиков ведёт агентство «${EV.agNow().name}»: если кто-то откажет, замену найдёт оно.`, c: ['Напиши агентству'] });
  /* о каком агентстве речь, если его не назвали: на его странице о нём, иначе о выбранном или о том единственном, с кем уже говорили */
  function ourAg() { const L = myAg(); return (EV.cur() === 'agency' && EV.agency(EV.args()[0])) || EV.agNow() || (L.length === 1 ? L[0] : null); }
  const agKeep = () => { const x = EV.agNow(); EV.snap(); S.undo = JSON.stringify({ ...JSON.parse(S.undo), ag: { id: x ? x.id : '', was: S.agWas, deal: (S.tasks || {}).agdeal } }); };
  const agBack = ({ id, was, deal }) => {
    if (id) { EV.settle(`agency/${id}`); S.agWas = was; if (deal) S.tasks = { ...S.tasks, agdeal: deal }; } else EV.unsettle('agency');
    S.undo = null; EV.drawTabs(); return { t: `${id ? `Вернул ${agTo(EV.agNow())}.` : 'Вернул как было: агентство не выбрано.'} Итог ${money(EV.total())}.`, c: [], ch: 1, stay: 1 };
  };
  /* how — если человек сам сказал, как организует дальше; иначе возвращается то, что было до выбора */
  const agDrop = (x, how) => { agKeep(); EV.unsettle('agency'); if (how) { S.brief.how = how; EV.persist(); } EV.drawTabs(); return `Выбор отменён: ${agTo(x)}. Итог сейчас ${money(EV.total())}.`; };
  const agTake = (x) => {
    const key = `agency/${x.id}`, was = EV.agNow(); if (was && was.id === x.id) return { t: `${cap(agTo(x))} уже выбрано. Всё вместе ${money(EV.total())}.`, c: nxC().c };
    if (EV.agCan(x.id)) { agKeep(); EV.settle(key); EV.drawTabs(); return { t: [`Готово, ${agTo(x)} выбрано. Вместе с его работой выходит ${money(EV.total())}.`, EV.nextLine()], c: UNDO, ch: 1, stay: 1 }; }
    if ((S.agency || {})[x.id]) return { t: `Смета у агентства «${x.name}», ответ придёт в «Сообщения». После него сможете выбрать.`, c: [] };
    return { t: `${cap(agTo(x))} берёт ${x.fee}%, всё вместе под ключ выйдет в ${money(EV.agencySum(x))}. Отправьте ему смету: после ответа сможете выбрать.`, ...(EV.cur() === 'agency' && EV.args()[0] === x.id ? {} : { go: key }), c: [] };
  };
  const agAll = (say) => { const a = lowAg(); return { t: `${say} ${seenAg().length > 1 ? `С самым недорогим, «${a.name}», всё` : 'Всё'} вместе выйдет в ${money(EV.agencySum(a))}.`, go: EV.agencyOn() ? 'agencies' : `agency/${a.id}`, c: [] }; };
  /* «кому поручить всё», «не хотим заниматься сами», «сделайте всё за нас», «нужен организатор»: мероприятие целиком берёт на себя агентство */
  const GIVE = '(?:(?:поруч|довер|перелож)[а-я]*|(?:от|пере)да(?:ть|м|дим)) ', ITALL = '(?:все|всю|(?:организаци|подготовк)[а-я]*) ', RUNS = '(?:с?дела|с?организ|устро|устра|подготов|зай[мд]|занима)[а-я]* ', FORUS = '(?:за|вместо) (?:нас|меня) ', GAP = '(?:[а-я]+ ){0,3}?';
  const TURN = new RegExp(` (?:${GIVE}${GAP}${ITALL}|${ITALL}${GAP}${GIVE}|${RUNS}${GAP}${FORUS}|${FORUS}${GAP}${RUNS}|(?:сделай|организуй|устрой|подготовь|займи)(?:те|сь|тесь)? (?:(?:все|всем|это|этим|свадьбу|праздник|мероприятие) )*сами? |(?:попросить|можете|можешь|сможете|сможешь) ${GAP}(?:организовать|устроить|подготовить) |(?:нуж|ищ|най|посовет|хо[тч])[а-я]+ ${GAP}организатор[а-я]* )`);
  const BUSYUS = / (?:не (?:хо[тч][а-я]*|мо(?:гу|жем)|успева[а-я]*|готов[аы]?|буд[а-я]+)|некогда|нет (?:времени|сил|желания)|лень|устал[аи]?|тяжело|сложно) (?:[а-я]+ ){0,2}?(?:(?:заниматься|организовывать|организовать|разбираться|вникать|возиться) (?:(?:с|со|в|во|все|всем|это|этим|сами|сам|сама|самим|организацией|подготовкой|свадьбой|праздником|мероприятием) )*|сам(?:и|а|им|ому|ой)? )$/;
  const PAYS = / (?:плат(?:ить|им|ит|ят|ите|еж[а-я]*)|(?:о|за|предо)плат[а-я]*|оплач[а-я]*|аванс[а-я]*|рассчит[а-я]*с[яь]) /, FEE = / (?:сколько|почем|процент[а-я]*|комисси[а-я]*|берут|бер[её]т) /;
  function agTalk(T, raw, w, n, q) {
    const G = EV.agNow(), ag = / агентств[а-я]* /.test(T), at = EV.cur() === 'agency', on = at && EV.agency(EV.args()[0]), x = n && n.k === 'agency' ? n.x : null, todo = / (?:напомн|добав|задач|постав|отмет|запиш)[а-я]* /.test(T), pays = PAYS.test(T) && !todo && !/\d/.test(T);
    /* агентство выбрано: договор и оплата теперь у него, с кем бы из подрядчиков ни был вопрос */
    if (G && !x && pays && !(ag && FEE.test(T))) { const sum = w && FEE.test(T) && EV.inSum(keyOf(w)) && price(w); return { t: sum ? [].concat(sum.t, agPay()) : agPay(), c: [] }; }
    if (G && !x && / (?:договор(?:а|у|ы|ов|ом|ам|ами|е)?|контракт[а-я]*) /.test(T)) {
      const say = !q && !w && !/ не /.test(T) && (/ (?:отмет|подписал|подписан|заключил|заключен)[а-я]* /.test(T) ? 'отметь договор с агентством' : todo && raw);
      return (say && EV.planAnswer(say, '', {})) || agDeal();
    }
    if ((n && !x) || (w && !ag && !x) || WRITE.test(T) || EV.got(raw).guests) return null;
    const off = AGOFF.test(T), many = AGMANY.test(T.replace(AGONE, ' ')), way = / (?:вы|ты) (?:[а-я]+ )?сами? /.test(T) ? '' : EV.wayOf(raw) || (ALONE.test(T) || NOAG.test(T) ? 'self' : TWO.test(T) ? 'both' : ''), here = x || (on && (ag ? / (?:это|этого|этим|этому) агентств/.test(T) : THEY.test(T) || few2(T)) ? on : null), meh = / не (?:[а-я]+ )?(?:подход|нрав|устра)[а-я]* /.test(T), less = ag && (!q || / как(?:ое|ие) (?:из )?агентств[а-я]* /.test(T)) && !x && !/ (?:или|дороже|через [а-я]+ дешевле) /.test(T) && / (?:подешевле|дешевле|дешев[а-я]*|недорог[а-я]*) /.test(T) && lowAg();
    if (!ag && !x && !w && EV.agencyOn() && (TURN.test(T) || BUSYUS.test(T))) return G ? agRun(G) : agAll('Всё целиком берёт на себя агентство: подрядчиков, договоры с ними и сам день.');
    if (ag && / (?:договор|контракт)[а-я]* /.test(T)) return agDeal();
    if (ag && !x && !G && / (?:сколько|почем|как(?:ая|ой|ие|ова)|цен[аыу]|стоимость) /.test(T) && (pays || / (?:услуг|комисси|процент|стоимост|цен[аыу] |обойд|сто[ия]т|возьм|бер[её]т|берут|отда|выйд|получ)[а-я]* /.test(T)) && !/ (?:свадеб|мероприятий|лет|человек|времени|при[ех][а-я]+|дороже|(?:по)?дешевле) |\d/.test(T)) return agFee();
    if (ag && !x && pays && !FEE.test(T)) return { t: / (?:или|подрядчик[а-я]*) /.test(T) ? 'Если выберете агентство, платите ему по одному договору. Если организуете сами, платите каждому подрядчику напрямую.' : agPay(), c: [] };
    if (ag && !x && (((many || / как(?:ое|ие) (?:из )?агентств/.test(T)) && / (?:сравн|отзыв|оцен|рейтинг|лучш|отлича|разниц)[а-я]* /.test(T)) || (!G && / сколько (?:[а-я]+ )*(?:лет|свадеб|мероприятий) /.test(T)))) return { t: seenAg().map((y) => `«${y.name}»: ${y.fee}%, оценка ${EV.mark(y.rating)}, ${y.count} ${y.countW} с ${y.since} года.`), ...(G ? { c: [] } : { go: 'agencies', c: [] }) };
    if (ag && !x && / (?:сво|наш|эт|тех|мо|подобранн|выбранн)[а-я]* (?:же )?(?:подрядчик|специалист)[а-я]* /.test(T)) return { t: 'Да. Подрядчики из сметы останутся, договариваться с ними будет агентство.', c: [] };
    if (ag && !x && (AGSWAP.test(T) || / меня[а-я]* /.test(T)) && / (?:подрядчик|специалист|исполнител)[а-я]* /.test(T)) return { t: 'Да. Выберите в смете другого, а договариваться с ним будет агентство.', c: [] };
    /* об агентствах вообще, а говорили с несколькими или ни с кем: отвечаем о каждом */
    const tel = CALL.test(T) || / (?:телефон|контакт)[а-я]* /.test(T);
    if (ag && !x && !on && !ourAg() && (tel || / (?:команд[а-я]*|кто (?:там|у них|работает)|сколько (?:[а-я]+ )*(?:человек|людей)) /.test(T))) return { t: seenAg().map((y) => `«${y.name}»: ${tel ? `${y.people[0][0]}, ${EV.phoneOf({ id: y.id, name: y.name })}` : y.people.map(([m, r]) => `${m}, ${low(r)}`).join('; ')}.`), c: [] };
    /* выбор: названное агентство, это на его странице или единственное, которое ответило */
    if (less && G) return less === G ? { t: `«${G.name}» и так самое недорогое агентство: ${G.fee}% от суммы подрядчиков.`, c: [] } : { t: `Самое недорогое агентство «${less.name}»: ${less.fee}%, всё вместе ${money(EV.agencySum(less))}.`, c: [`Открой «${less.name}»`] };
    if (!q && !off && !meh && here && LIKED.test(T)) return EV.agCan(here.id) && here !== G ? { t: `Выбрать ${agTo(here)}? Вместе с его работой выйдет ${money(EV.agencySum(here))}.`, c: [`Выбираем «${here.name}»`] } : agTake(here);
    if (!q && !off && !meh && (AGPICK.test(T) || (x && / (?:хочу|хотим|давай|давайте) /.test(T))) && !/ (?:какое|какого|которое|через|посмотр[а-я]*|показ[а-я]*|покаж[а-я]*) /.test(T)) {
      const L = seenAg().filter((y) => EV.agCan(y.id)), y = here || (ag && !AGSWAP.test(T) && AGFIRM.test(T) ? less || G || (L.length === 1 ? L[0] : null) : null);
      if (y) return agTake(y);
    }
    if (!G && (less || (ag && !q && !x && AGSWAP.test(T)))) return EV.answer('Покажи агентства');
    if (on && !G && meh && !q && !x && !w) return EV.bureau(on.id, norm('другое агентство'), raw, null, false);
    if (G) {
      const mine = ag || x === G || (at && on === G && few2(T));
      if (!q && way && way !== 'agency') return { t: `${way === 'self' ? 'Отметил: организуете сами.' : 'Отметил: оба варианта.'} ${agDrop(G, way)}`, c: UNDO, ch: 1, go: 'project' };
      if (mine && !q && (AGSWAP.test(T) || meh)) return { t: `${agDrop(G)} Ниже остальные: у каждого своя итоговая сумма.`, c: UNDO, ch: 1, go: 'agencies' };
      if (mine && !q && off) return { t: agDrop(G), c: UNDO, ch: 1, stay: 1 };
      if ((q || / или /.test(T)) && ag && !many && / (?:дешевле|дороже|дорого|выгодн[а-я]*|или|зачем|смысл) /.test(T)) return { t: `Самим вышло бы ${money(EV.total() - EV.agWork(G))}, с агентством «${G.name}» ${money(EV.total())}. Зато оно берёт на себя подрядчиков, договоры и сам день.`, c: ['Организуем сами'] };
      if (ag && many) { const L = seenAg().filter((y) => y !== G); return { t: L.length ? `Сейчас выбрано «${G.name}». Ещё есть ${list2(L.map((y) => `«${y.name}», ${y.fee}%`))}.` : `Сейчас выбрано «${G.name}», других агентств нет.`, c: L.slice(0, 2).map((y) => `Открой «${y.name}»`) }; }
      if (way === 'agency' || (ag && / какое /.test(T)) || (q && !w && (/ (?:организатор[а-я]*|организу[а-я]*) /.test(T) || (ag && / (?:как(?:ое|ие)|кто|кого|что за) (?:[а-я]+ ){0,3}(?:выбра[а-я]*|вед[а-я]+|агентство) /.test(T)))) || (ag && / (?:сколько|почем|стои[а-я]*|цен[аыу]|процент[а-я]*|комисси[а-я]*) /.test(T) && !/ (?:свадеб|мероприятий|лет|человек|людей|времени|при[ех][а-я]+) /.test(T))) return { t: `Организует ${agTo(G)}. Берёт ${G.fee}% от суммы подрядчиков: ${money(EV.agWork(G))}, всё вместе ${money(EV.total())}.`, c: nxC().c };
    } else if ((ag && !x && (/ (?:как(?:ое|ие)|кого) (?:[а-я]+ ){0,3}(?:выбрал[а-я]*|выбран[а-я]*|ведет|организует) /.test(T) || (off && !q && !way && / (?:отмен[а-я]*|передума[а-я]*|сним[а-я]*) /.test(T)))) || (on && / отмен[а-я]* (?:[а-я]+ )?выбор /.test(T))) return { t: 'Агентство вы ещё не выбирали.', c: ['Покажи агентства'] };
    else if (q && !ag && !n && !w && / организатор[а-я]* /.test(T)) return EV.answer('Кто организует?');
    if ((ag || x || (at && !w)) && / если (?:[а-я]+ ){0,3}(?:отка[а-я]+|подвед[а-я]*|пропад[а-я]*|исчез[а-я]*|сорв[а-я]*|не (?:[а-я]+ )?(?:сможет|ответит|справ[а-я]*|приедет|понрав[а-я]*)) /.test(T)) return { t: 'Выберете другое агентство или организуете сами: подобранные подрядчики останутся в смете.', c: [] };
    /* слова самого агентства и вопросы о нём */
    const y = x || (ag && ourAg()), key = y && `agency/${y.id}`; if (!y || at) return null;
    if (AGTOLD.test(T)) { const m = ((S.talks || {})[key] || { msgs: [] }).msgs.filter((i) => i.w !== 'me').pop(); return m ? { t: `${cap(agTo(y))}: «${m.t}»`, c: ['Напиши агентству'] } : { t: (S.agency || {})[y.id] ? `Ответа от агентства «${y.name}» пока нет, он придёт в «Сообщения».` : `Агентству «${y.name}» вы ещё не писали.`, c: [] }; }
    const r = !AGSWAP.test(T) && !many && EV.bureau(y.id, T.replace(/ агентств[а-я]*(?= )/g, ''), raw, null, q); return r ? { ...r, c: r.c.map((c) => (AGASK[c] ? AGASK[c](ourAg() === y ? 'агентство' : agTo(y)) : c)) } : null;
  }
  /* подсказки со страницы агентства в других местах: там «они» непонятно, поэтому называем */
  const AGASK = { 'Что они берут на себя?': (a) => `Что берёт на себя ${a}?`, 'Сколько стоит их работа?': (a) => `Сколько берёт ${a}?`, 'Какие отзывы?': (a) => `Какие отзывы у ${a.replace('агентство', 'агентства')}?`, 'Кто в команде?': (a) => `Кто в команде ${a.replace('агентство', 'агентства')}?`, 'Написать им': (a) => `Напиши ${a.replace('агентство', 'агентству')}` };
  const few2 = (T) => T.trim().split(' ').length < 4;
  /* «Изменить» под просьбой об агентстве возвращает и порядок блоков */
  const edit0 = ACT.chatEdit;
  ACT.chatEdit = (...a) => { const was = EV.howOf(); edit0(...a); if (EV.howOf() !== was && EV.cur() === 'project') EV.VIEWS.project(); };

  /* ---------------- «а если…?» ----------------
     вопрос проект не меняет: считаем, возвращаем всё как было и предлагаем сделать */
  const DOIT = /^ (?:(?:да|ок|окей|хорошо|ну|тогда|и|давай|давайте) )*(?:да|давай(?:те)?(?: так)?|(?:с?дела(?:ть|й|йте|ем)|(?:по)?став(?:ь|ьте|им)|примени(?:те)?)(?: так| это)?|пусть будет так|меняй(?:те)?) $/;
  /* согласились на расчёт: о чём спрашивали и на какой странице. sure: спрашивать ещё раз не нужно, dry: только считаем */
  let sure = 0, dry = 0;
  /* «давай 45» после «Поставить 45 гостей» */
  const THAT = /^ (?:(?:да|ок|окей|хорошо|ну|тогда|давай|давайте|пусть|будет|нас|поставь|поставьте|ставь|ставьте|сделай|сделайте|считай) )*(\d+)(?: (?:гост[а-я]*|человек[а-я]*|чел))? $/;
  EV.doIt = (text) => { const w = S.what, T = norm(text); if (!w || S.sentAt || !(T === norm(w.c) || DOIT.test(T) || new RegExp(`^Поставить ${(THAT.exec(T) || [])[1]}\\sгост`).test(w.c))) return null; delete S.what; return w; };
  EV.doNow = (fn) => { sure = 1; try { return fn(); } finally { sure = 0; } };
  const ASIDE = ['chat', 'ask', 'what'], held = () => JSON.stringify({ ...S, chat: 0, ask: 0, what: 0 });
  const unheld = (s) => { const o = JSON.parse(s); Object.keys(S).forEach((k) => { if (!(k in o)) delete S[k]; }); Object.keys(o).forEach((k) => { if (!ASIDE.includes(k)) S[k] = o[k]; }); };
  const BRIEF = ['guests', 'dateMode', 'date', 'month', 'season', 'year', 'city', 'bmode', 'budget', 'format', 'place', 'conds', 'styles'], BYF = { Банкет: 'банкетом', Фуршет: 'фуршетом', 'Банкет и фуршет': 'банкетом и фуршетом' };
  const view = () => ({ brief: Object.fromEntries(BRIEF.map((k) => [k, JSON.stringify(S.brief[k] === undefined ? null : S.brief[k])])), save: ['clip', 'cake2', 'bar'].map((k) => !!(S.save || {})[k]), on: picks(), need: JSON.stringify([S.brief.need || [], EV.have()]), v: EV.inSum('venue') ? S.b.venue.pick : '', mine: JSON.stringify(S.b.mine || {}), relax: S.relax || '', sum: EV.total() });
  const viewKey = (x) => JSON.stringify([x.brief, x.save, x.on, x.need, x.v]);
  EV.wonder = (raw, fn, item) => {
    if (sure) return fn();
    delete S.what; if (!S.b || S.sentAt || S.past) return fn();
    const T = norm(raw), calc = / (?:посчита[а-я]*|рассчита[а-я]*|прикин[а-я]*) /.test(T); if (!calc && (POLITE.test(T) || !(isQ(T, raw) || / (?:если|сколько|насколько) /.test(T)))) return fn();
    const h = held(), a = view(); let r; dry = 1; try { r = fn(); } finally { dry = 0; } if (!r || r.stay) return r;
    const b = view(); if (a.mine !== b.mine) return r; // закладки это не правка сметы
    /* порядок карточек в списке: проект прежний, ответ оставляем */
    if (viewKey(a) === viewKey(b)) { if (!r.ch || !/^Учёл/.test([].concat(r.t)[0])) return r; unheld(h); return { t: `Так и посчитано. Итог ${money(a.sum)}.` }; }
    if (!r.ch) { unheld(h); return r; }
    const z = iffy(T, a, b, r); unheld(h); S.what = { t: raw, item, c: z.c }; return { t: z.t, c: [z.c] };
  };
  /* заявки ушли: вопрос тоже только считает, подрядчикам пишем, когда нажали пилюлю */
  const CALC = / (?:посчита[а-я]*|рассчита[а-я]*|прикин[а-я]*) /, IFS = / если | сколько (?:[а-я]+ )?(?:будет|выйдет|стоит|стоить|обойдется|получится|получается) /, FITQ = / (?:уложиться|уложимся|укладываемся|влезаем|влезем|впишемся|хватит|хватает) /;
  const twoF = (T) => / фуршет/.test(T) && / банкет/.test(T) && !/ (?:без|вместо|или) /.test(T);
  const fmtOf = (T) => (twoF(T) ? 'Банкет и фуршет' : / фуршет/.test(T) && !/ (?:без|вместо) фуршет/.test(T) ? 'Фуршет' : / банкет[а-я]? /.test(T) ? 'Банкет' : '');
  function sentIf(T, raw) {
    if (POLITE.test(T) && !CALC.test(T)) return null;
    const B = S.brief, g = EV.got(raw), v = EV.ven(), b = { ...B }, L = [], C = [], f = fmtOf(T);
    if (g.guests && v && g.guests > v.cap) return null;
    if (g.guests && g.guests !== B.guests) { b.guests = g.guests; L.push(`на ${guestsTxt(g.guests)}`); C.push(`Гостей будет ${g.guests}`); }
    if (f && f !== B.format) { b.format = f; L.push(`с ${BYF[f]}`); C.push(`Поставить ${low(f)}`); }
    if (L.length) { const n = EV.withBrief(b, () => EV.total()), d = n - EV.total(); return { t: `${cap(L.join(' и '))} ${d ? `выйдет ${money(n)} вместо ${money(EV.total())}` : `итог не изменится: ${money(n)}`}. Передать это подрядчикам?`, c: C }; }
    if (!g.bmode || g.dateMode || g.city) return null;
    const [e, txt] = EV.withBrief({ ...b, bmode: g.bmode, budget: g.budget }, () => [EV.est(), EV.budgetTxt()]), now = `по смете сейчас ${money(e.total)}`;
    if (!e.budget) return { t: `Итог не изменится: ${now}.`, c: ['Без бюджета'] };
    return e.work <= e.budget ? { t: `${e.total > e.budget ? 'Подбор уложится' : 'Да, уложимся'}: ${now}.${apart(e)}`, c: txt === EV.budgetTxt() ? [] : [`Поставить бюджет ${txt}`] } : { t: `${cap(now)}. Чтобы вышло меньше, можно заменить кого-то из команды.`, c: ['Как сэкономить?', `Поставить бюджет ${txt}`] };
  }
  /* подрядчикам пишет тот же пересчёт, что и при правке брифа, его слова и есть ответ */
  const retell = (from) => { const say = EV.say; let t = []; EV.say = (x) => { t = x; }; try { EV.onBrief(from); } finally { EV.say = say; } return [].concat(t); };
  /* оба формата после отправки */
  function sentTwo() {
    if (S.brief.format === 'Банкет и фуршет') return { t: 'И банкет, и фуршет уже учтены.' };
    const from = EV.total(); S.brief.format = 'Банкет и фуршет'; return { t: retell(from), ch: 1 };
  }
  /* «12 июня, гостей 30»: после отправки обе правки уходят одним письмом, ни одна не теряется.
     Дата рядом с посторонним словом бывает делом: «примерка 12 января, бюджет 50 тысяч» */
  const MANYW = / (?:гост[а-я]*|человек|людей|персон|бюджет[а-я]*|тыс[а-я]*|млн|миллион[а-я]*|руб[а-я]*|дат[а-я]*|числ[а-я]*|фуршет[а-я]*|банкет[а-я]*|теперь|пусть|поменя[а-я]*|поставь[а-я]*|измени[а-я]*|нужно|надо|от|до|за|с|из|всего|около|примерно|не|больше|максимум|\d+)(?= )/g;
  function sentMany(T, g) {
    const B = S.brief, f = fmtOf(T), v = EV.ven(), on = g.dateMode && g.dateMode !== 'none';
    if ([f, g.guests, on, g.bmode].filter(Boolean).length < 2 || (g.guests && v && g.guests > v.cap)) return null;
    if (on && T.replace(MANYW, '').replace(WHEN, ' ').replace(MANYW, '').trim()) return null;
    const from = EV.total(); if (f) B.format = f; if (g.guests) Object.assign(B, { guests: g.guests, guestsKnown: true }); if (g.bmode) Object.assign(B, { bmode: g.bmode, budget: g.budget });
    if (on) Object.assign(B, { dateMode: g.dateMode, date: g.date, season: null, ...(g.date ? { year: +g.date.slice(0, 4), month: g.date.slice(5, 7) - 1 } : {}) });
    const t = retell(from), e = EV.est();
    if (g.bmode) t.push(`${e.budget ? `Бюджет теперь ${EV.budgetTxt()}` : 'Хорошо, считаю без бюджета'}.${e.budget && e.total > e.budget ? apart(e) : ''}`);
    return { t: t.length ? t : 'Это уже учтено.', ch: 1 };
  }
  /* бюджет после отправки: подрядчиков он не касается, состав прежний */
  function sentMoney(g) { Object.assign(S.brief, { bmode: g.bmode, budget: g.budget }); const e = EV.est(); return { t: `${e.budget ? `Бюджет теперь ${EV.budgetTxt()}` : 'Хорошо, считаю без бюджета'}. По смете сейчас ${money(e.total)}.${e.budget && e.total > e.budget ? apart(e) : ''}`, ch: 1 }; }
  const partNm = (k, id) => (k === 'music' ? (isDJ(id) ? 'DJ' : 'музыканты') : RN[k].nom);
  /* что не вошло в бюджет: «кейтеринг и фотограф», «кейтеринг, звук и свет»; pl — глагол во множественном */
  const lostNm = (L, on) => { const D1 = L.filter((k) => k !== 'tech').map((k) => partNm(k, on[k])), tech = L.includes('tech'); return { t: tech ? [...D1, 'звук и свет'].join(', ') : list2(D1), pl: L.length > 1 || tech || (L[0] === 'music' && !isDJ(on.music)) }; };
  const later = (t, by) => soon(t).replace(/ в смете(?=[:.])/, '').replace(/^Поставил ([а-яё])/, (m, c) => c.toUpperCase()).replace(/^Теперь это /, 'Есть ').replace(/^Готово\. /, 'Да. ').replace(': теперь ', ': будет ').replace(/Итог сейчас ([^₽]+₽), ((?:вместе )?(?:с|со|без) [^.]+)(?=\.)/, `Итог $2 станет $1${by}`).replace(/Итог сейчас ([^₽]+₽)/, `Итог станет $1${by}`).replace(/Итог прежний, ([^₽]+₽)/, 'Итог не изменится: $1');
  /* вызывается в новом состоянии, пока старое не вернули; отдаёт абзацы ответа и подсказку, которая это сделает */
  function iffy(T, a, b, r) {
    const B = S.brief, e = EV.est(), ch = (...L) => L.some((k) => a.brief[k] !== b.brief[k]), d = b.sum - a.sum, by = d ? ` вместо ${money(a.sum)}` : '';
    const said = new Set([...WHAT.filter(([, re]) => re.test(T)).map(([k]) => keyOf(k)), ...(DJQ.test(T) ? ['music'] : [])]);
    const lost = Object.keys(a.on).filter((k) => a.on[k] && !b.on[k]), came = Object.keys(b.on).filter((k) => b.on[k] && !a.on[k]), off = lost.filter((k) => said.has(k)), add = came.filter((k) => said.has(k)), when = ch('dateMode', 'date', 'month', 'season', 'year'), L = [], C = [], put2 = (t, c) => { L.push(t); C.push(c); };
    const day = () => (B.dateMode === 'date' ? `${+B.date.slice(8)} ${EV.MGEN[B.date.slice(5, 7) - 1]}` : B.dateMode === 'month' ? low(EV.MNOM[B.month]) : EV.SEAS[B.season].nom.toLowerCase().replace(/а$/, 'у'));
    if (ch('guests')) put2(onG(B.guests), `Поставить ${guestsTxt(B.guests)}`);
    if (ch('format')) put2(`с ${BYF[B.format]}`, `Поставить ${low(B.format)}`);
    if (ch('bmode', 'budget')) put2(e.budget ? `с бюджетом ${EV.budgetTxt()}` : 'без бюджета', e.budget ? `Поставить бюджет ${EV.budgetTxt()}` : 'Без бюджета');
    if (ch('city')) put2(P().ci.prep, `Искать ${P().ci.prep}`);
    if (when) put2(B.dateMode === 'none' ? 'без точной даты' : EV.whenPrep(), B.dateMode === 'none' ? 'Дата пока открыта' : `Перенести на ${day()}`);
    if (off.length) { const g = genOf(off); put2(`без ${g}`, off.length > 2 ? 'Сделать так' : `Без ${g}`); }
    if (a.save[0] !== b.save[0]) put2(b.save[0] ? 'только с клипом' : 'с фильмом', b.save[0] ? 'Только клип' : 'Верни фильм');
    if (a.save[1] !== b.save[1]) { const g = b.save[1] ? 'два' : 'три'; put2(`с тортом в ${g} яруса`, `Торт в ${g} яруса`); }
    const barNew = a.save[2] !== b.save[2] && a.on.catering && b.on.catering, barAsk = barNew && ALCO.test(T); if (barAsk) put2(b.save[2] ? 'со своим алкоголем' : 'с алкоголем в смете', b.save[2] ? 'Алкоголь купим сами' : 'Верни алкоголь в смету');
    if (ch('conds')) { const n = B.conds.filter((x) => !(JSON.parse(a.brief.conds) || []).includes(x)); if (n.length) put2(`с условием «${n.join('», «')}»`, `Добавить условие: ${low(n.join(', '))}`); }
    if (add.length) put2(`если добавить ${EV.partsTxt(add, 2)}`, `Добавь ${EV.partsTxt(add, 2)}`);
    if (!L.length && /^Учёл/.test([].concat(r.t)[0])) L.push('тогда');
    const moved = a.v && b.v && a.v !== b.v, swap = Object.keys(b.on).filter((k) => a.on[k] && b.on[k] && a.on[k] !== b.on[k]), k1 = moved ? 'venue' : swap.find((k) => said.has(k)) || swap[0], id1 = moved ? b.v : b.on[k1], nm1 = k1 && nameOf(k1, EV.getOf(k1, id1));
    const c = C.length === 1 ? C[0] : C.length || !nm1 ? 'Сделать так' : id1 === 'own' ? 'Кейтеринг от площадки' : `Беру${/^«/.test(nm1) ? '' : ':'} ${EV.nx(nm1)}`;
    if (!L.length) return { t: [].concat(r.t).filter(Boolean).map((t) => later(t, by)), c };
    const over = e.left < 0, money0 = / (?:бюджет|денег|хват|улож|уклад|впиш)/.test(T), fit = / (?:хват|улож|уклад|впиш)/.test(T) && e.budget && !over && lost.every((k) => said.has(k));
    const out = `${fit ? (e.total > e.budget ? 'Подбор уложится. ' : 'Да, уложимся. ') : / можно /.test(T) && (off.length || barAsk) ? 'Можно. ' : ''}${cap(L.reduce((x, y) => `${x}${/^если /.test(y) ? ',' : ''} ${y}`))}${add.length ? ',' : ''} ${!by ? `итог не изменится: ${money(b.sum)}` : `выйдет ${money(b.sum)}${over && money0 ? `, ${withAg() ? `вместе с агентством до ${money(agMax())}, ` : ''}бюджет ${money(e.budget)}` : by}`}.${money0 && e.budget ? apart(e) : ''}`, N = [], one = [];
    if (off.includes('host')) N.push('За временем тогда придётся следить самим.');
    if (when && a.v && a.v === b.v && B.dateMode === 'date' && !EV.busyOnDate(EV.venue(b.v))) N.push('По календарю площадка в этот день не занята.');
    if (moved) N.push(soon(EV.movedTxt(EV.venue(a.v), EV.venue(b.v))).replace(/, а у вас [^.]+(?=\.)/, ''));
    if (b.relax && b.relax !== a.relax) N.push(EV.relaxTxt());
    const drop1 = lost.filter((k) => !said.has(k)), plus = off.length ? [] : came.filter((k) => !said.has(k));
    if (swap.length > 3) one.push('остальных подберу заново'); else if (swap.length) one.push(swap.length === 1 && b.on[swap[0]] === 'own' ? 'кейтеринг будет от площадки' : `${list2(swap.map((k) => partNm(k, b.on[k])))} ${swap.length > 1 || RN[swap[0]].pl ? 'будут другие' : 'будет другой'}`);
    if (drop1.length) { const x = lostNm(drop1, a.on); one.push(`${x.t} в бюджет не ${x.pl ? 'поместятся' : 'поместится'}`); }
    if (barNew && !barAsk) one.push(b.save[2] ? 'алкоголь купите сами' : 'алкоголь будет в смете');
    if (one.length) N.push(`${cap(one.join(', '))}.${r.full && drop1.length ? ` Хватит на всё с ${money(r.full.n)}.` : ''}`);
    if (plus.length) N.push(`В бюджет ${plus.length > 1 || plus[0] === 'tech' || RN[plus[0]].pl ? 'поместятся' : 'поместится'} ещё ${list2(plus.map((k) => (k === 'tech' ? 'звук и свет' : partNm(k, b.on[k]))))}.`);
    if (r.far) N.push(r.far);
    return { t: [out, N.join(' ')].filter(Boolean), c };
  }

  /* «ведущий», «бюджет», «звук и свет»: это вопрос, а не пожелание. Отвечаем и в бриф ничего не пишем */
  const BARE = [[/^(?:бюджет|деньги)$/, 'Какой бюджет?'], [/^(?:дат[аы]|сроки?|когда)$/, 'Какая дата?'], [/^(?:(?:число |количество )?гостей|гости)$/, 'Сколько гостей?'], [/^(?:цен[аы]|стоимость|сумма|итого?)$/, 'Сколько стоит?'], [/^(?:меню|еда|блюда)$/, 'Какое меню?'], [/^торт$/, 'Какой торт?'], [/^(?:напитки|алкоголь|бар)$/, 'Напитки входят?'], [/^(?:экран|проектор)$/, 'Будет ли экран?'], [/^погода$/, 'Что с погодой?'], [/^скидк[аи]$/, 'Есть скидка?']], AFTER = [[/^парковк[аи]$/, 'Есть парковка?'], [/^метро$/, 'Какой адрес?']];
  const mineTxt = (k) => ({ t: `${cap(EV.partsTxt([k], 0))} у вас ${EV.partsGv([k], ['свой', 'своя', 'свои'])}, в смету не ${EV.partsGv([k], ['входит', 'входит', 'входят'])}.` });
  function bare(T) {
    const x = T.trim(), hit = [...BARE, ...(S.sentAt ? AFTER : [])].find(([re]) => re.test(x)); if (hit) return reply(hit[1]);
    if (x === 'заявки') return S.sentAt ? reply('Кто ответил?') : askAll();
    const L = [...new Set(x.split(' ').filter((i) => !/^(?:и|живая)$/.test(i)).map((i) => (/^(?:букет|оформлен)/.test(i) ? 'decor' : i === 'группа' ? 'music' : /^(?:банкет|фуршет|ресторан|лофт|усад|аренд)/.test(i) ? null : whatIs(` ${i} `))))]; if (!L.length || L.includes(null)) return null;
    const R = L.map((k) => (k === 'concept' || EV.need(k) ? whoIs(k) : EV.have().includes(k) ? mineTxt(k) : none(k)));
    return R.length < 2 ? R[0] : { t: R.flatMap((r) => r.t) };
  }

  /* «давай 20 как было»: прежнее число гостей возвращаем вместе со всем, что с ним ушло */
  const prev = (T) => { const m = !S.sentAt && S.undo && / (?:как (?:было|раньше)|обратно) /.test(T) && T.match(/\d+/g), was = m && JSON.parse(S.undo).brief.guests; return !!m && m.length === 1 && +m[0] === was && was !== S.brief.guests; };
  /* «площадку не меняй», «оставь как есть» */
  const keepAll = (T) => (/ не (?:надо|нужно|стоит|хочу|хотим|будем) (?:[а-я]+ ){0,2}(?:менять|трогать) | не (?:меняй|меняйте|трогай|трогайте) | остав(?:ь|ьте|им|ляем) (?:[а-я]+ ){0,2}как есть /.test(T) && !/\d| (?:а|но|только|кроме|если|чтобы|поменя[а-я]*|замени[а-я]*|убер[а-я]*|добав[а-я]*|постав[а-я]*|сдела[а-я]*|найд[а-я]*|подбер[а-я]*) /.test(T) && T.trim().split(' ').length < 8 ? { t: 'Хорошо, оставляю как есть.' } : null);
  /* «у нас не свадьба, а день рождения»: это уже другой проект */
  const KINDS = 'свадьб|корпоратив|конференц|тимбилдинг|юбиле|вечеринк|праздник|презентац|выпускн|день\\s+рожден';
  function otherType(raw, T) {
    const x = raw.replace(new RegExp(`(^|[^а-яё])не\\s+(?:${KINDS})[а-яё]*`, 'gi'), '$1 ');
    if (x === raw && !(new RegExp(`^ (?:(?:а|но|вообще то|на самом деле) )*(?:это|у нас|мы (?:делаем|празднуем|отмечаем|проводим)) (?:(?:вообще то|на самом деле|будет|же) )*(?:${KINDS.replace('\\s+', ' ')})`).test(T) && T.trim().split(' ').length < 6)) return null;
    const v = EV.read(x).type || (EV.read(raw).type === S.brief.type && T.trim().split(' ').length < 5 ? 'другое' : ''); return v && v !== S.brief.type ? { t: 'Для этого нужен отдельный подбор: площадки, команда и цены будут другими. Это мероприятие останется в списке вверху.', c: ['Новое мероприятие'] } : null;
  }
  /* «а если передумаем, деньги вернут?» */
  function refund(T, w) {
    if (WRITE.test(T) || !((/ (?:деньг[а-я]*|денег|предоплат[а-я]*|аванс[а-я]*|задат[а-я]*) /.test(T) && / (?:верн[а-я]*|возвра[а-я]*|пропад[а-я]*|сгор[а-я]*|удерж[а-я]*) /.test(T)) || (!w && / если (?:(?:мы|я|вдруг|все|совсем) )*(?:передума(?:ем|ю|ли|ла|л)|отмен(?:им|ю|ить|яем)) /.test(T)))) return null;
    const v = EV.inSum('venue') && EV.ven(), all = 'перенос бесплатно за 30 дней, при отмене позже удерживают 30% предоплаты';
    return { t: ['До договора вы ничего не платите и можете отказаться в любой момент.', v && v.cancel ? `После предоплаты действует договор. Площадка ${v.short}: ${low(v.cancel).replace(/\. При/, ', при')} У остальных ${all}.` : `После предоплаты действует договор: ${all}.`] };
  }
  /* «хочу ведущую женщину», «есть ведущие женщины?» */
  const sexOf = (T, w) => (S.sentAt || !['host', 'photo', 'video', 'decor'].includes(w) || !EV.need(w) || / (?:не|без|для|друг[а-я]*) /.test(T) ? '' : / (?:женщин[а-я]*|девушк[а-я]*) | (?:хочу|хотим|нужна|лучше|найди) (?:[а-я]+ )?ведущ(?:ую|ая) /.test(T) ? 'f' : / (?:мужчин[а-я]*|пар(?:ень|ня|ней|ни)) /.test(T) ? 'm' : '');
  EV.sexAsk = (text) => { const T = norm(text); return !!sexOf(T, whatIs(T)); };
  /* «убери диджея» тоже просьба, а не поиск похожих */
  EV.cutDJ = (text) => { const T = norm(text), w = whatIs(T); return DJQ.test(T) && / (?:без|убер[а-я]*|убир[а-я]*|убрать|не нуж[а-я]*|исключ[а-я]*) /.test(T) && (!w || w === 'music'); };
  /* «ведущий не дороже 30 тысяч»: это предел цены одного подрядчика, бюджет проекта прежний */
  const OFALL = { venue: 'площадок', catering: 'кейтеринга', host: 'ведущих', photo: 'фотографов', video: 'видеографов', music: 'музыкантов', decor: 'декораторов', coord: 'координаторов', tech: 'прокатов' };
  const SWAPV = / (?:поменя[а-я]*|меня[а-я]*|смени[а-я]*|замени[а-я]*|друг[а-я]*) /, LESSV = / (?:по)?дешевле | недорог[а-я]* /;
  function capFor(T, w, q, c) {
    const k = keyOf(w); if (!every().includes(k) || EV.have().includes(k) || !EV.need(k)) return null;
    const cur = EV.inSum(k) ? pickOf(k) : null, lim = EV.limitOf(), per = c.per && k === 'catering', u = per ? ' за гостя' : '', top = `До ${money(c.v)}${u}`, kind = k === 'catering' && EV.foodKind(EV.ven());
    const all = k === 'venue' ? EV.venuePool().fit : k === 'catering' ? [...(['only', 'both'].includes(kind) ? [EV.caterer('own')] : []), ...(kind === 'only' ? [] : EV.caterPool())] : EV.teamPool(k); if (!all.length) return null;
    const cost = (x) => (per ? EV.perGuest(x) : EV.withPick(k, x.id)), nm = (x) => (k === 'catering' ? eatNm(x) : k === 'venue' ? x.short : EV.nx(x.name)), one = (x) => `${k === 'catering' ? low(nm(x)) : nm(x)}, ${money(cost(x))}${u}`, is = (x) => !!cur && x.id === cur.id;
    const chips = (L) => L.slice(0, 2).map((x) => `Беру${/^«/.test(nm(x)) ? '' : ':'} ${EV.nx(nm(x))}`), L = all.filter((x) => cost(x) <= c.v), rest = L.filter((x) => !is(x)).slice(0, 3), on = !!cur && L.some(is), cheap = LESSV.test(T);
    if (!L.length) { const x = [...all].sort((p, r) => cost(p) - cost(r))[0]; return { t: `${top} ${OFALL[k]} нет. ${team(k) ? 'Дешевле всех' : 'Дешевле всего'} ${k === 'catering' ? low(nm(x)) : nm(x)}: ${money(cost(x))}${u}${is(x) ? ', уже в смете' : ''}.`, c: is(x) ? [] : chips([x]) }; }
    if (q) return on && !rest.length ? { t: `${top} только ${one(cur)}, уже в смете.` } : { t: `${top}: ${list2([...(on ? [cur] : []), ...rest].slice(0, 3).map(one))}.${on ? ` ${cap(nm(cur))} уже в смете.` : ''}`, c: chips(rest) };
    if (on && !SWAPV.test(T) && !cheap) return { t: `${cap(nm(cur))} и так укладывается: ${money(cost(cur))}${u}.${rest.length ? ` ${top} есть ещё ${list2(rest.slice(0, 2).map(one))}.` : ''}`, c: chips(rest) };
    const M = cheap && cur ? rest.filter((x) => cost(x) < cost(cur)) : rest; if (!M.length) return cheap ? other(w, true) : { t: `${top} только ${one(cur)}, уже в смете.` };
    const x = M.find((y) => !lim || EV.sumWith(k, y.id) <= lim); if (x) return take(k, x);
    return { t: `${top}: ${list2(M.map(one))}. Всё вместе тогда выйдет в ${money(EV.sumWith(k, M[0].id))}, это выше бюджета.`, c: chips(M) };
  }
  /* «убери всё дороже 100 тысяч»: это про цены подрядчиков, а не новый бюджет */
  function dearer(T, raw) {
    if (S.sentAt || S.past || !/ (?:убери|уберите|убрать|исключи|исключите|скрой|скройте|спрячь|не (?:показывай|показывайте|предлагай|предлагайте|ставь|нужны)|без) (?:[а-я]+ ){0,3}дороже /.test(T)) return null;
    const v = EV.got(raw).budget; if (!v) return null; const cost = (k) => EV.withPick(k, pickOf(k).id), nom = (k) => low(itemNom(k));
    const L = every().filter((k) => EV.inSum(k) && pickOf(k) && cost(k) > v).sort((a, b) => cost(b) - cost(a)), top = `Дороже ${money(v)} в смете`, all = `Бюджет на всё ${money(v)}`;
    return L.length ? { t: `${top} ${L.length < 2 ? `только ${nom(L[0])}: ${money(cost(L[0]))}` : list2(L.map((k) => `${nom(k)} за ${money(cost(k))}`))}.`, c: [...L.slice(0, 2).map((k) => `${itemNom(k)} дешевле`), all] } : { t: `${top} ничего нет.`, c: [all] };
  }
  /* в той же фразе бывает и новое число гостей, и новый бюджет на всё: сначала они, потом подрядчик */
  function capSay(T, w, q, c, got) {
    const cheap = LESSV.test(T); if (c.all && (q || !(cheap || SWAPV.test(T)))) return null;
    const g = { ...got }; if (!c.all) { delete g.bmode; delete g.budget; }
    if (!(g.guests || g.dateMode || g.city || g.bmode)) return c.all ? null : capFor(T, w, q, c); if (q) return null;
    EV.snap(); const u = S.undo, r = change(g), s = (c.all ? other(w, cheap) : capFor(T, w, q, c)) || { t: [] }; S.undo = u;
    const head = [].concat(r.t); if (s.ch) head[0] = head[0].replace(/ Итог (?:сейчас|прежний).*$/, '');
    return { ...r, t: [...head, ...[].concat(s.t)], c: s.c && s.c.length ? s.c : UNDO, ch: 1 };
  }
  /* «гостей будет 25, хотим длинный стол»: сначала число гостей, потом тот, кого назвали */
  function both(n, T, q, raw) {
    if (q || S.sentAt || S.past || n.k === 'agency' || !n.x) return null; const g = EV.got(raw).guests; if (!g || g === S.brief.guests) return null;
    EV.snap(); const u = S.undo, r = change({ guests: g }), s = about(n, T, q); S.undo = u; if (!s) return r;
    const head = [].concat(r.t).filter((x) => x && !(s.ch && x.startsWith('Заодно поменял'))); if (s.ch) head[0] = head[0].replace(/ Итог (?:сейчас|прежний).*$/, '');
    return { ...r, ...s, t: [...head, ...[].concat(s.t)], c: s.ch ? UNDO : s.c || UNDO, ch: 1 };
  }
  function bySex(T, w, q) {
    const k = w, s = sexOf(T, w); if (!s) return null;
    const lim = EV.limitOf(), L = EV.teamPool(k).filter((y) => (y.g || 'm') === s), cur = EV.inSum(k) && pickOf(k); if (!L.length) return { t: 'Под ваши условия таких сейчас нет.' };
    if (cur && (cur.g || 'm') === s && !q) return { t: `Так и есть: в смете ${cur.name}.` };
    if (q) { const M = L.slice(0, 3); return { t: `Да: ${list2(M.map((y) => `${EV.nx(y.name)}, ${money(EV.mPrice(y))}`))}.${M.includes(cur) ? ` ${M.length > 1 ? EV.nx(cur.name) : s === 'f' ? 'Она' : 'Он'} уже в смете.` : ''}`, c: M.filter((y) => y !== cur).slice(0, 2).map((y) => `Беру: ${EV.nx(y.name)}`) }; }
    return take(k, L.find((y) => !lim || EV.sumWith(k, y.id) <= lim) || [...L].sort((a, b) => EV.mPrice(a) - EV.mPrice(b))[0]);
  }

  const reply = (text) => {
    const raw = text.trim(), t = raw.toLowerCase().replace(/ё/g, 'е').replace(/видеосъемк/g, 'видео'), T = norm(raw), w = whatIs(T), q = isQ(T, raw), B = S.b;
    if (!S.sentAt && / (?:что|чего) (?:еще )?(?:нужно |надо )?(?:подобрать|подбирать) | список подбора /.test(T)) return { t: 'Отметьте, что нужно, и подборка обновится.', fn: () => EV.editBrief('need', 'project'), c: [] };
    const ma = mineAsk(T); if (ma) return ma;
    if (!q && YEP.test(T) && !EV.payOn()) { const c = EV.yesTo(); if (c) return EV.answer(c); }
    if (S.sentAt && !S.past && RECALL.test(T)) { const c = EV.yesTo(); return /^Отозвать/.test(c) ? EV.answer(c) : { t: WHICH, c: [] }; }
    if (S.sentAt && EV.saidTxt() === WHICH && !q && T.trim().split(' ').length < 4 && (w || named(T, raw, w))) return EV.answer(`Убери ${raw}`);
    if (!q && (NAY.test(T) ? !EV.payOn() : / (?:отмена|отбой|стоп) $/.test(T) && T.trim().split(' ').length < 3 && /\?$/.test(EV.saidTxt()))) { S.ask = S.wish = null; return { t: 'Хорошо, оставляю как есть.', ...(!S.sentAt && S.undo && / передума/.test(T) ? { c: UNDO } : {}) }; }
    if (!S.past) { const r = keepAll(T) || otherType(raw, T) || refund(T, w); if (r) return r; }
    const n = named(T, raw, w), back = prev(T) || / (?:верни|верните|вернуть|вернись|отмени|отменить|отмена|остав(?:ь|ьте) (?:[а-я]+ ){0,2}как было) /.test(T) && !/ к (?:подбор|проект|вариант)/.test(T);
    if (!S.past && !n) { const r = bare(T); if (r) return r; }
    const fd = foodAsk(T, q, n) || riskSay(T); if (fd) return fd;
    if (!S.sentAt && !w && !n && !q && REST.test(T)) return bringAll();
    if (back && !n && !(w && (team(w) || isOut(keyOf(w)) || (S.sentAt && EV.inSum(keyOf(w))))) && !/ банкет /.test(T)) {
      const u = !S.sentAt && S.undo ? JSON.parse(S.undo) : {}; if (u.way) return wayBack(u);
      /* «верни 5 июня», а последним меняли другое: ставим то, что назвали */
      const G = !S.sentAt && / верн(?:и|ите|уть) /.test(T) ? EV.got(raw) : {}, mon = (b) => (b.dateMode === 'date' && b.date ? +b.date.slice(5, 7) - 1 : b.month);
      const like = (b) => (!G.guests || G.guests === b.guests) && (!G.budget || G.budget === b.budget) && (G.dateMode === 'date' ? G.date === b.date : G.dateMode !== 'month' || G.month === mon(b));
      if (G.guests || G.budget || ['date', 'month'].includes(G.dateMode)) {
        if (like(S.brief)) return { t: `Так и стоит: ${[G.dateMode && EV.whenTxt(), G.guests && guestsTxt(G.guests), G.budget && `бюджет ${EV.budgetTxt()}`].filter(Boolean).join(', ')}.` };
        if (!like(u.brief || S.brief)) return change(G);
      }
      if (S.sentAt) { if (/ как было /.test(T) || T.split(' ').length < 5) return { t: 'Подрядчикам уже написали. Скажите, что вернуть: число гостей, дату или кого-то из команды.' }; } else return EV.unsnap() ? (delete S.dayTold, { t: `Вернул как было. Итог ${money(EV.total())}.`, ch: 1, stay: 1 }) : { t: w ? `${itemNom(keyOf(w))} уже в смете.` : 'Пока возвращать нечего.' };
    }
    /* «ведущий не сможет», «площадка занята»: до отправки об этом знает только сам человек, поэтому предлагаем замену */
    const out = !S.past && (!q || / (?:делать|быть) $/.test(T)) && outOf(T) && (n ? isIn(n) && n.k : w);
    if (out && EV.inSum(out) && !(out === 'catering' && own())) return { t: `Поставить ${EV.otherOf(out)}?`, c: [EV.anew[out] || cap(EV.otherOf(out))] };
    if (!S.past && !n) { const r = toWhat(T, w, raw) || whole0(T, w, q, raw); if (r) return r; }
    const cab = cabin(T, w, q, n) || write(T, raw, w, n); if (cab) return cab;
    if (S.sentAt && !S.past && (IFS.test(T) || CALC.test(T) || (FITQ.test(T) && EV.got(raw).bmode))) { const r = sentIf(T, raw); if (r) return r; }
    if (S.sentAt && !S.past) {
      if (aboutHim(T, w, q)) return EV.askOf(T, w, raw);
      /* «отзови заявку Громову»: названный по имени стоит в смете */
      const at = onN(n) && / (?:убер[а-я]*|убир[а-я]*|убрать|не нуж[а-я]*|откаж(?:емся|усь)|исключ[а-я]*|отозв[а-я]*|отзови|отзовите) /.test(T) && !/ у (?!нас |меня )[а-я]/.test(T);
      const r = (!n || at) && sentOwn(T, n ? n.k : w, q, / (?:без|убер[а-я]*|убир[а-я]*|убрать|не нуж[а-я]*|откаж(?:емся|усь)|исключ[а-я]*) /.test(T), at); if (r) return r;
    }
    if (S.sentAt) { const r = EV.sentAnswer(t, w, { T, q, raw, k: onN(n) && n.k, n: n && (() => about(n, T, q)) }); if (r) return r; }
    if (n && n.k === 'venue' && !q && !S.sentAt) { const g = EV.got(raw); if (g.dateMode === 'date') return takeOn(n.x, g); }
    /* «отправь проект агентству»: он уходит с его страницы. Названному сразу открываем окно отправки, чат убираем: он стоит поверх кнопки */
    if ((n ? n.k === 'agency' : / агентств/.test(T)) && (!q || / как /.test(T)) && / (?:отправ|отда|переда|высл|пошл|скин)[а-я]* (?:[а-я]+ ){0,2}?(?:проект|смет|заявк|бриф)/.test(T)) {
      const a = n ? myAg().find((x) => x === n.x) : !/ (?:всем|друг[а-я]*|остальн[а-я]*|еще) /.test(T) && myAg()[0];
      return a ? { t: `Смета уже отправлена агентству «${a.name}», переписка в «Сообщениях».`, go: `messages/agency/${a.id}`, c: [] } : n ? { t: 'Открыл отправку: проверьте смету и подтвердите.', fn: () => { EV.nav(`agency/${n.x.id}`); setTimeout(() => { if (EV.cur() !== 'agency') return; ACT.chatClose(); ACT.agAsk({ dataset: { v: n.x.id } }); }, 450); }, c: [] } : { t: 'Выберите агентство: смета отправляется с его страницы.', go: 'agencies', c: [] };
    }
    if (n) { const r = both(n, T, q, raw) || about(n, T, q); if (r) return r; }
    if (/ агентств[а-я]* /.test(T) || (!w && / под ключ /.test(T))) {
      if (q && / (?:само|сами|сам|за что|что (?:оно |они )?(?:дела[а-я]*|возьм[а-я]*|бер[а-я]*|входит)|чем (?:оно |они )?(?:занима[а-я]*|помо[а-я]*)|все (?:сдела[а-я]*|возьм[а-я]*)|найд[а-я]*|ищ[а-я]*|подбер[а-я]*|приведет|напиш[а-я]*|свяж[а-я]*|договор[а-я]*) /.test(T)) return { t: 'Агентство берёт на себя подрядчиков, договоры с ними и координацию самого дня. Вам остаётся выбирать и согласовывать.', c: ['Сколько возьмёт агентство?'] };
      return agFee();
    }
    const dear = dearer(T, raw); if (dear) return dear;
    const got = EV.got(raw), day = q && !S.sentAt && got.dateMode && got.dateMode !== 'none' && !got.guests && !got.city && !got.bmode && (/ свобод/.test(T) || T.replace(WHEN, '').trim()) ? { dateMode: got.dateMode, date: got.date, month: got.month, season: got.season, year: got.year } : null;
    if (!S.sentAt && !S.past && w && w !== 'concept') { const c = EV.capOf(raw), r = c && capSay(T, w, q, c, got); if (r) return r; }
    /* «музыканты свободны?», когда музыки в смете нет: говорим о ней, а не о площадке */
    if (q && !S.sentAt && w && / свобод/.test(T)) { const k = keyOf(w); if (every().includes(k) && !EV.inSum(k) && !EV.have().includes(k)) return none(k); }
    /* «свадьба в июне», когда стоит 5 июня: точный день не теряем */
    if (!q && !S.past && EV.exactDate() && /^(?:month|season)$/.test(got.dateMode || '') && ourDay(raw) && !LOOSE.test(T)) { ['dateMode', 'date', 'month', 'season', 'year'].forEach((k) => delete got[k]); if (EV.onlyWhen(T)) return { t: `Дата уже такая: ${EV.whenTxt()}.`, c: [] }; }
    if (day) { if (/ свобод/.test(T)) return freeIn(day, dayOf(w)); ['dateMode', 'date', 'month', 'season', 'year'].forEach((k) => delete got[k]); }
    if (q && !S.sentAt && !got.dateMode && / свобод(?:на|ен|но|ны) /.test(T) && !/ (?:какие|какой|какая) /.test(T)) {
      const k = dayOf(w) || 'venue', x = EV.slot(k); return (w && x && oneDay(`${k}/${x.pick}`, false)) || (w ? dates() : whoSay(''));
    }
    /* «хватит ли бюджета на 40 гостей?»: считаем на 40, а не отвечаем про нынешнюю смету */
    if (q && !S.sentAt && got.guests && !ROOM.test(T) && !/ мест /.test(T) && (got.bmode || / (?:бюджет|денег|деньг|тысяч|улож|уклад|хватит|впиш)/.test(T))) return change(got);
    if (q && !(S.sentAt && w) && !got.dateMode && / (?:суббот|воскресен|пятниц|будн|выходн|понедельник|вторник|четверг)[а-я]* /.test(T)) return dates(T);
    if (!S.sentAt && !got.guests && / если /.test(T) && / гост[а-я]* /.test(T) && / (?:больше|меньше|прибав[а-я]*|добав[а-я]*) /.test(T)) return { t: `Скажите, сколько станет, и я пересчитаю смету.${EV.inSum('venue') ? ` ${EV.ven().short} принимает до ${EV.ven().cap} гостей.` : ''}` };
    /* «поместится 140 гостей?» — вопрос о зале, число гостей не меняем */
    if (q && got.guests && (ROOM.test(T) || / хват/.test(T)) && !got.dateMode && !got.city) { const r = EV.fact(T, w, q, raw); if (r) return r; }
    const sets = got.guests || got.dateMode || got.city || got.bmode;
    /* «пригласим ещё 10 друзей» о числе гостей, «пригласи мужа» о ссылке */
    const inv = / приглас(?!ительн)[а-я]* /.test(T) && !/ гост/.test(T) && !w && !got.guests, pals = inv && / (еще )?(?:[а-я]+ )?(\d{1,3}) (?:[а-я]+ )?(?:друз|подруг|родствен|коллег|знаком|человек|люд)[а-я]* /.exec(T); if (pals) return EV.answer(`${pals[1] ? 'Ещё ' : ''}${pals[2]} гостей`);
    if (inv) { setTimeout(() => ACT.share && ACT.share(), 250); return { t: 'Отметьте, чем поделиться.', c: [] }; }
    if (!S.sentAt) {
      if (/^ (?:да |ок |окей |хорошо |ну )*(?:беру|берем|выбираю|выбираем|утвер[а-я]*|соглас[а-я]*|подходит|годится|устраивает|давай|давайте|дальше|далее|поехали|следующий шаг|следующий|оставь|оставляем|оставим|ок|окей|да|хорошо)(?: (?:ее|его|эту|этот|этого|эти|это|их|как есть|дальше|площадку|кейтеринг|команду|концепцию|стиль|декор|ведущего|фотографа|видеографа))* $/.test(T) && !/ (?:все|всех|весь подбор) /.test(T) && !OKAY.test(T)) return accept();
      if (/ (?:утверди|утвердить|принима[а-я]*|остав[а-я]*|берем|беру|устраивает) (?:[а-я]+ )?(?:все|всех|подбор) | (?:все|всех|всё) (?:утверждаю|устраивает|подходит|берем|беру) /.test(T) || PICKALL.test(T)) { if (EV.inSum('venue') && EV.busyOnDate(EV.venue(B.venue.pick))) return whyNot('venue', EV.venue(B.venue.pick)); EV.blocks().forEach((b) => { B[b.id].ok = true; }); S.sub = {}; S.step = 'send'; return { ...allIn(), ch: 1 }; }
      if (/ (?:отправ[а-я]*|разошли|разослать) (?:[а-я]+ )?(?:заяв|всем|проект )| сформир/.test(T)) return askAll();
    } else if (!q && !w && !/ не /.test(T) && (PICKALL.test(T) || / (?:утверди|утвердить|берем|беру) (?:[а-я]+ )?(?:все|всех) | (?:все|всех) (?:утверждаю|берем|беру|устраива[а-я]+|подход[а-я]+) $/.test(T))) return allIn();
    if (/ сравн/.test(T)) { if (w && (team(w) || ['decor', 'concept', 'tech'].includes(w))) return list(w); if (w === 'catering' && only()) return list(w); return { t: 'Поставил рядом: видно, чем отличаются и сколько стоят.', fn: () => EV.cmpSelf(w === 'catering' ? 'catering' : 'venue'), c: [] }; }
    const no = / (?:без|убер[а-я]*|убир[а-я]*|убрать|не нуж[а-я]*|откаж(?:емся|усь|ись|итесь)|отказ(?:аться|ываемся|ываюсь)|исключ[а-я]*) /.test(T), cheap = / (?:дешевл[а-я]*|подешевле|попроще|недорог[а-я]*|эконом[а-я]*|сэконом[а-я]*|бюджетн[а-я]*) /.test(T);
    /* «DJ не нужен», когда его в смете и нет */
    if (no && !w && !sets && DJQ.test(T)) { const m = EV.inSum('host') && pickOf('host'); return { t: m && /DJ/.test(EV.mPack(m).replace(/без DJ/, '')) ? `DJ входит в цену ведущего: ${EV.nx(m.name)}, ${low(EV.plain(EV.mPack(m)))}.` : 'DJ в смете и так нет.' }; }
    if (!S.sentAt && !sets && !cheap) { const r = ((dry || sure || !q) && keepOnly(T)) || (!no && bySex(T, w, q)); if (r) return r; }
    if (!S.sentAt) {
      if (!q && no && !sets && VENFOOD.test(T)) return drop('catering');
      if (!q && !no && VENFOOD.test(T) && EV.need('catering')) { const x = EV.caterer('own'); return !EV.need('venue') ? { t: 'Площадка у вас своя. Если там есть кухня, отметьте кейтеринг как свой.', c: ['У нас свой кейтеринг'] } : idle('venue') ? EV.idleSay('venue') : !x ? { t: `У площадки ${EV.ven().short} своей кухни нет, кейтеринг приглашаем отдельно.` } : own() && EV.inSum('catering') ? { t: 'Кейтеринг от площадки уже в смете.' } : take('catering', x); }
      if (w && !q && !sets && !no && !cheap && !/ не (?:ищ|подбира)/.test(T)) { const r = !/ еще /.test(T) && both(text); if (r) return r; }
      if (w && !q && !sets && !no && !cheap && !/ не (?:ищ|подбира)/.test(T)) {
        const k = keyOf(w), off = isOut(k);
        if (BACK.test(T) && !SELF.test(T)) { const r = off && bring(w, T); if (r) return r; if (!off && / (?:верн|добав)/.test(T) && T.trim().split(' ').length < 4) return { t: `${itemNom(k)} уже в смете.` }; }
        else if (GOT.test(T) || SELF.test(T)) return k === 'catering' ? myFood() : already(k);
      }
      if (w && !EV.need(keyOf(w)) && !sets && !no && (cheap || UP.test(T) || LISTS.test(T) || / (?:друг(?:ой|ая|ую|ие|ого|их)|замени[а-я]*|поменя[а-я]*|смени[а-я]*|не нравится) /.test(T))) return { t: `${cap(itemTxt(keyOf(w)))} сейчас не ищем.`, c: [`Добавь ${itemTxt(keyOf(w))}`] };
      if (!q && !sets && !no && w === 'catering' && (/ у (?:меня|нас) (?:уже |есть )*сво[йяиею][а-я]* (?:кейтеринг|кухн|повар|ед)/.test(T) || / кейтеринг (?:уже |у нас )?(?:есть|свой|наш|выбран|заказан) /.test(T))) return myFood();
      if (w === 'catering' && !q && !sets && !no && !cheap && MYFOOD.test(T)) return foodWant(T);
      /* «можно своего фотографа?»: это просьба к нам, подрядчика спрашивать не о чем */
      if (!sets && !no && aboutHim(T, w, q)) return EV.askOf(T, w, raw);
      if (q && !sets && !no && w && !['catering', 'tech'].includes(w) && every().includes(w) && / сво(?:й|я|е|и|его|ю|ей|их|им|ими) /.test(T) && (w !== 'venue' || / (?:можно|если) (?:[а-я]+ ){0,3}сво[а-я]+ (?:площадк|зал|мест|ресторан)/.test(T))) {
        const r = RN[w], mine = w === 'venue' ? 'Площадка уже есть' : `У нас ${r.pl ? 'свои' : 'свой'} ${itemNom(w).replace(/^[А-ЯЁ](?=[а-яё])/, (x) => x.toLowerCase())}`;
        return EV.inSum(w) ? { t: `Да, конечно. Тогда ${itemTxt(w)} искать не буду и уберу из сметы.`, c: [mine] } : { t: `Да, можно. В смету ${r.pl ? 'они тогда не входят' : w === 'venue' ? 'она тогда не входит' : 'он тогда не входит'}.`, c: [] };
      }
      if (w && w !== 'concept' && !sets && !no && idle(keyOf(w)) && !LISTS.test(T) && (q || cheap || UP.test(T) || CALL.test(T) || / (?:друг(?:ой|ая|ую|ие|ого|их)|замени[а-я]*|поменя[а-я]*|смени[а-я]*|не нравится|ближе|поближе) /.test(T)) && !/ (?:договор|оплат|предоплат|платить|аванс|бесплатн|агентств)/.test(T)) return EV.idleSay(keyOf(w), cheap);
      if (q && !sets && !no && w && EV.inSum(keyOf(w)) && / добав[а-я]* (?:[а-я]+ и )?[а-я]+ $/.test(T)) return { t: `${itemNom(keyOf(w))} уже в смете.` };
      if (q && !sets && !no && w && NEEDQ(T, w)) return EV.need(keyOf(w)) ? ifNo(w) : { t: `${cap(itemTxt(keyOf(w)))} сейчас не ищем.`, c: [`Добавь ${itemTxt(keyOf(w))}`] };
      if (!q && !sets && FITR.test(T)) return fitIn();
      if (!sets && w && UP.test(T)) { const r = richer(w); if (r) return r; }
      if (!q && !n && !sets && !no && (got.fresh || []).length) return change(got);
      if (q && / сколько (?:[а-я]+ )?(?:алкогол|вина |шампанск|напитк)/.test(T)) return EV.askOf(T, 'catering', raw);
      const E = !sets && thrift(T, w, q); if (E) return E;
      const F = !sets && !no && (tune(T, cheap) || EV.fact(T, w, q, raw)); if (F) return F;
      if (LISTS.test(T) && w && !cheap && !/ друг/.test(T)) return list(w);
    }
    if (/ (?:на чем|как) [а-я ]{0,10}(?:сэконом|уложи)| сэкономить | уложиться | (?:что|кого|без (?:чего|кого)) (?:(?:еще|можно|лучше|стоит|бы) )+(?:убрать|вычеркнуть|обойтись|не брать) /.test(T) && !w && !(got.bmode === 'total' && / уложиться /.test(T))) return saveSay();
    if ((/ (?:смет[а-я]*|сколько (?:(?:это|все|весь|вся|нам|мне|вместе|всего|в|целом|итоге|сейчас|теперь|проект|свадьба|праздник|корпоратив|мероприятие|денег|рублей|примерно|тогда|будет) ){0,4}(?:стоит|стоить|стоят|будет|выйдет|получается)|какой итог|итого) |^ (?:(?:а|и|ну) )*сколько (?:это )?(?:всего|все вместе|вместе)(?: (?:вместе|денег|рублей))? $/.test(T) || (TOTAL.test(T) && !/ (?:предоплат|аванс|доплат|остал|гост)/.test(T))) && !w && !sets && !/ (?:фуршет|банкет|торт)/.test(T) && !PERG.test(T)) {
      const plus = [EV.agNow() && 'работой агентства', EV.ownSum() && 'вашими расходами'].filter(Boolean), now = `Сейчас ${money(EV.total())}${plus.length ? ` вместе с ${list2(plus)}` : ''}${withAg() ? `, с агентством от ${money(EV.agencySum(lowAg()))}` : ''}.`; return EV.cur() === 'messages' || !/ смет[а-я]* /.test(T) ? { t: now, ...(EV.cur() === 'project' || EV.cur() === 'messages' ? {} : { c: ['Открой смету'] }) } : EV.cur() === 'project' ? { t: `${now} Из чего складывается сумма, видно вверху страницы.`, c: [] } : { t: `${now} Открыл смету.`, go: 'project', c: [] };
    }
    if (S.sentAt) {
      const day = EV.dayKey(), many = !q && !S.past && sentMany(T, got);
      if (!many && !S.past) { const r = q ? sentIf(T, raw) : twoF(T) && sentTwo(); if (r) return r; if (got.bmode && !got.guests && !got.dateMode && !/ (?:фуршет|банкет)/.test(T)) return sentMoney(got); }
      const r = many || EV.sentElse(T, w, q, raw), ask = r && EV.dayKey() !== day ? dayAsk() : ''; return ask ? { ...r, t: [...[].concat(r.t), ask], c: [...dayChip(ask), ...(r.c || [])] } : r;
    }
    /* свой подрядчик и своя кухня */
    if (/ (?:уже есть|уже нашл[а-я]*|уже выбрал[а-я]*|уже заброниров[а-я]*|не ищем|не ищи|не подбирай[а-я]*) /.test(T) && !q && w && !team(w)) return already(keyOf(w));
    if (/ (?:не ищем|не ищи|не подбирай[а-я]*) /.test(T) && !q && team(w)) return toggle(w, false);
    if (/ (?:свой|своя|свои|своего|наш|наша|нашего) /.test(T) && !q && (w === 'decor' || / оформлен/.test(T))) return already('decor');
    if (/ (?:свой|своя|свои|своего|своих|свою|наш|наша|нашего|уже есть) /.test(T) && !q && team(w)) return already(w);
    if (/ (?:площадка|место|зал) (?:уже )?(?:есть|своя|свое|свой|выбрана|забронирована) | (?:своя|уже есть) (?:площадка|место) /.test(T) && !q) return already('venue');
    if (sets && / (?:фуршет|банкет)/.test(T)) return change({ ...got, format: fmtOf(T) || 'Банкет' });
    if (twoF(T)) { if (S.brief.format === 'Банкет и фуршет') return { t: 'И банкет, и фуршет уже в смете.' }; const was = EV.total(); EV.snap(); S.brief.format = 'Банкет и фуршет'; return { t: `Будет и банкет, и фуршет. ${tail(was)}`, c: UNDO, ch: 1 }; }
    if (/ фуршет/.test(T) && !/ (?:без|вместо) фуршет/.test(T)) { if (S.brief.format === 'Фуршет') return { t: 'Фуршет уже в смете.' }; const was = EV.total(); EV.snap(); S.brief.format = 'Фуршет'; if (!own()) open('catering'); return { t: `Сделал фуршет вместо банкета. ${tail(was)}`, c: UNDO, ch: 1 }; }
    if (/ банкет[а-я]? /.test(T)) { if (S.brief.format === 'Банкет') return { t: 'Банкет уже в смете.' }; const was = EV.total(); EV.snap(); S.brief.format = 'Банкет'; return { t: `Вернул банкет с рассадкой. ${tail(was)}`, c: UNDO, ch: 1 }; }
    /* «ведущий без конкурсов» это пожелание к ведущему, а не просьба его убрать */
    if (no && w && !sets && !/^ (?:[а-я]+ )*(?:ведущ|фотограф|видеограф|музык|декоратор|координатор)[а-я]* без /.test(T)) return several(T) || toggle(w, false);
    if (/ (?:верн[а-я]*|добавь|добавить|добавим|нужен|нужна|нужны|хочу|хотим) /.test(T) && w && !sets) { if (team(w) && !S.b.team.roles[w] && !every().includes(w)) return { t: `Для ${P().w.gen} ${RN[w].acc} не подбираем.` }; const r = bring(w, T); if (r) return r; }
    if (/ (?:ближе|поближе|недалеко|рядом с москв[а-я]*) /.test(T) || (!sets && (w === 'venue' || (!w && T.trim().split(' ').length < 7)) && / (?:в (?:самом )?центре|центр[а-я]* (?:москвы|города)) /.test(T))) {
      if (idle('venue')) return EV.idleSay('venue');
      const cur = EV.venue(B.venue.pick), city = !EV.byRoad(), x = [...EV.venuePool().fit].sort((a, b) => a.km - b.km)[0], was = EV.total();
      if (!x || x.id === cur.id || x.km >= cur.km) return { t: `Ближе подходящих площадок нет: ${cur.short}${city ? '' : `, ${cur.km} км от МКАД,`} уже самая близкая.` };
      EV.snap(); put(B.venue, x.id); open('venue');
      return { t: `Ближе всего ${x.short}: ${city || !x.out ? plc(x) : `${x.km} км от МКАД вместо ${cur.km}`}. ${tail(was)}`, c: UNDO, ch: 1 };
    }
    /* «поменяй площадку на усадьбу», «другая площадка за городом»: такая, а не следующая по списку */
    const such = (sets || got.place) && (!w || w === 'venue');
    if (cheap && !sets && !such) {
      const k = w || { venue: 'venue', catering: 'catering', concept: 'decor', team: (S.sub && S.sub.team) || 'host' }[S.step || EV.nextStep()], r = k && other(k === 'concept' ? 'decor' : k, true);
      return r && (w || r.ch) ? r : lower();
    }
    if (!such && / (?:друг(?:ой|ая|ую|ие|ого|их)|замени[а-я]*|поменя[а-я]*|смени[а-я]*|еще вариант[а-я]*|не нравится) /.test(T) && (w || / вариант| не нравится/.test(T))) { const k = w || { venue: 'venue', catering: 'catering', concept: (S.sub && S.sub.concept) || 'concept', team: (S.sub && S.sub.team) || 'host' }[S.step || EV.nextStep()]; if (k) return other(k, false); }
    if (/ (?:ночевк[а-я]*|переночев[а-я]*|остаться на ночь|на ночь) /.test(T) && EV.need('venue') && (q || !(got.fresh || []).length) && !sets) return { t: `${EV.venue(B.venue.pick).name}. ${condSay('Ночёвка', ((EV.venue(B.venue.pick).conds || []).find((x) => x[0] === 'Ночёвка') || ['', 'нет'])[1])}` };
    if (such && got.place && !sets && !q && w === 'venue' && / (?:друг(?:ую|ая)|замени[а-я]*|поменя[а-я]*|смени[а-я]*) /.test(T) && !idle('venue')) { const r = EV.byPlace(got.place), L = (r.v || []).map((x) => EV.venue(x.split('/')[1])), x = L.find((v) => / усадьб/.test(T) && !/ресторан/i.test(v.kind)) || L[0]; return x ? take('venue', x) : r; }
    if (got.place && !sets && !(got.fresh || []).length && !(got.styles || []).some((x) => x !== got.place)) return q && got.place === TERRACE && w !== 'venue' && / есть /.test(T) && !idle('venue') && !EV.isPlace(TERRACE, EV.ven()) ? EV.askOf(T, 'venue', raw) : EV.byPlace(got.place, q);
    if ((got.fresh || []).length || sets || got.styles || got.place) return change(got);
    if (got.conds) return { t: `Это уже в условиях: ${EV.whyVenue(EV.venue(B.venue.pick), 5).filter((x) => !/^Свобод/.test(x)).slice(0, 4).map(low).join('; ')}.` };
    return talk(T, w, q, raw) || EV.askOf(T, w, raw);
  };
  /* ---------------- узнать, кто свободен ----------------
     каждого спрашивают кнопкой на его карточке. Всем сразу пишет только Брифик, и только после «Написать».
     «Свободен» говорим лишь о тех, кто сам подтвердил день (EV.avail).
     Здесь же «скрой», доступ по ссылке и то, чего сервис не подбирает: это разбираем раньше остального */
  const ASKFREE = 'Узнать, кто свободен', YES = 'Написать', SHARE = 'Открыть «Поделиться»', NOLINK = 'Доступа по ссылке сейчас нет: смету видите только вы.', BACKH = 'Верни скрытых';
  const cardOf = (key) => ({ ...(/\/own/.test(key) ? {} : EV.talkCard(key) || {}), id: key.split('/')[0], key });
  /* «площадка «Летний зал»», «ведущий Илья Громов», «DJ Тимофей Лис», «мастерская «Ваза»» */
  const roleNm = (v) => { const [k, id] = v.key.split('/'); if (k === 'venue') return `площадка ${EV.venue(id).short}`; if (k === 'catering') return id === 'own' ? 'кейтеринг от площадки' : `кейтеринг ${EV.caterer(id).short}`; const x = called(v); return /^[«А-ЯЁ]/.test(x) && !/^DJ/.test(x) ? `${low(v.role)} ${x}` : x; };
  const nmOf = (v) => { const [k, id] = v.key.split('/'), x = id && EV.getOf(k, id); return x ? x.name : v.name; };
  /* set выбрали, free свободен, wait ждём ответ, busy занят, '' не спрашивали */
  const stand = (v) => { const { st } = EV.avail(v.key); return EV.settled(v.key) && !['busy', 'wait'].includes(st) ? 'set' : st; };
  const those = (...st) => EV.vendors().filter((v) => st.includes(stand(v)));
  const unasked = () => those('').filter((v) => !EV.hidden(v.key));
  const datv = (v) => (v.id === 'tech' ? 'прокату звука и света' : RN[v.id].dat), accv = (v) => (v.id === 'tech' ? 'прокат звука и света' : RN[v.id].acc);
  const newOf = (k) => ({ ...EV.anew, video: 'Другой видеограф', coord: 'Другой координатор', music: djNow() ? 'Другой DJ' : 'Другие музыканты' }[k]);
  const says = (nm, t) => `${nm}${/^(?:Есть|Нет) /.test(t) ? ':' : ''} ${low(t)}.`;
  const daysIn = (v) => { const f = EV.avail(v.key).f || []; return f.length ? ` (${EV.daysTxt(f.map((i) => new Date(`${i}T00:00`)))})` : ''; };
  const freeTxt = (L) => { const at = EV.whenPrep(), t = EV.avail(L[0].key).t; return L.length < 2 && t ? says(nmOf(L[0]), t) : EV.exactDate() ? `${cap(at)} ${L.length > 1 ? 'свободны' : 'свободен'} ${list2(L.map(roleNm))}.` : `${at ? `Есть даты ${at}` : 'Назвали свободные дни'}: ${list2(L.map((v) => roleNm(v) + daysIn(v)))}.`; };
  const byG = (v, forms) => gv(v.id === 'venue' ? { g: 'f' } : v.id === 'catering' ? {} : EV.getOf(...v.key.split('/')), forms);
  const waitTxt = (L) => `Ждём ответ: ${list2(L.map(roleNm))}.`;
  const busyTxt = (L) => (EV.exactDate() ? L.map((v) => says(nmOf(v), EV.avail(v.key).t || `Занят ${EV.whenPrep()}`)).join(' ') : `Нет дат ${EV.whenPrep()}: ${list2(L.map(roleNm))}.`);
  const waitSay = () => { const L = those('wait'); return L.length ? { t: `${waitTxt(L)} На ответ ${L.length > 1 ? 'у каждого ' : ''}сутки.` } : null; };
  const silent = () => waitSay() || { t: ['Вы ещё никого не спрашивали.', 'Вам уже ответили.'][Object.keys(S.avail || {}).length] || 'Все, кого вы спросили, ответили.', c: unasked().length && !byAg() ? [ASKFREE] : [] };
  const askTxt = () => { const at = EV.whenPrep(); return EV.exactDate() ? `попрошу подтвердить ${at} и сумму` : at ? `спрошу, какие дни свободны ${at}` : 'спрошу про ближайшие свободные дни'; };
  /* дату сменили здесь, а не в опроснике: выбранных о ней надо спросить заново (film.js, EV.newDay). Говорим один раз, в конце ответа */
  const dayAsk = () => { if (dry) return ''; const t = EV.newDay(); S.dayTold = EV.dayKey(); return t; };
  const dayChip = (t) => { const L = t ? EV.stale() : []; return L.length > 1 ? [ASKFREE] : L.map((key) => askChip(key.split('/')[0])); };
  const askStale = () => { const L = EV.stale(); if (L.length === 1) return oneDay(L[0], true); const ok = L.filter(askOne); return ok.length ? { sent: 1, t: `Написал: ${list2(ok.map((key) => roleNm(cardOf(key))))}. Ответы придут в «Сообщения».`, c: [] } : { t: 'Сообщения не ушли. Попробуйте ещё раз.', c: [] }; };
  function nobody() {
    const L = EV.vendors(), w = those('wait'), b = those('busy');
    if (!L.length) return { t: 'Писать некому: в смете пока никого нет.', c: EV.waits().length ? ['Подобрать остальное'] : [] };
    if (L.length === 1) return stand(L[0]) === 'set' ? { t: `${cap(accv(L[0]))} вы уже выбрали. Дальше договор, он в «Плане».`, c: [] } : oneDay(L[0].key, false);
    if (those('set').length === L.length) return { t: 'Писать некому: всех в смете вы уже выбрали. Дальше договоры, они в «Плане».', c: [] };
    if (!w.length && !b.length) return { t: `Писать некому: ${EV.exactDate() ? `все уже подтвердили ${EV.whenPrep()}` : 'все уже назвали свободные дни'}. Кто нравится, нажмите «Выбрать» на карточке.`, c: [] };
    return { t: ['Писать некому, всех уже спросили.', [w.length && waitTxt(w), b.length && busyTxt(b)].filter(Boolean).join(' ')], c: S.sentAt ? undefined : b.map((v) => newOf(v.id)).filter(Boolean) };
  }
  /* сначала показываем, кому напишем: без тех, кто уже ответил, кого спросили, выбрали или скрыли */
  function askAll(only) {
    if (byAg()) return noSend();
    const x = EV.inSum('venue') && pickOf('venue'), no = x && EV.busyOnDate(x) && whyNot('venue', x); if (no) return no;
    const L = unasked().filter((v) => !only || only(v.id));
    if (!L.length) {
      if (!only || !unasked().length) return nobody(); if (!only.named) return NOONE;
      const by = (st) => those(st).filter((v) => only(v.id)), a = by('free'), z = by('wait'), b = by('busy'); return { t: [a.length && freeTxt(a), z.length && waitTxt(z), b.length && busyTxt(b)].filter(Boolean).join(' ') || 'Им уже написали.', c: [ASKFREE] };
    }
    const f = those('free'), w = those('wait');
    return { t: [[f.length && freeTxt(f), w.length && waitTxt(w)].filter(Boolean).join(' '), `Напишу ${list2(L.map(datv))}: ${askTxt()}. Отправить?`].filter(Boolean), c: [YES, 'Не надо'] };
  }
  /* то же сообщение, что и по кнопке на карточке */
  const askOne = (key) => { if (EV.sayTo(key, EV.askTo(key)) === false) return false; if (!EV.avail(key).st) EV.askDay(key); return true; };
  function sendNow(L) {
    const all = L.length === unasked().length, first = !S.sentAt; if (all) { ACT.sendAll(); if (first && S.sentAt) S.hinted = 'go'; }
    L.filter((v) => !stand(v)).forEach((v) => askOne(v.key));
    if (!L.some(stand)) return { t: 'Сообщения не ушли. Попробуйте ещё раз.', c: [ASKFREE] };
    const at = EV.whenPrep();
    return { sent: 1, ...(S.sentAt ? {} : { c: [] }), t: L.length === 1 ? `Отправил. ${nmOf(L[0])} ответит в течение 24 часов, ответ придёт в «Сообщения».` : all && S.sentAt ? 'Отправил. Ответят в течение 24 часов. Кто откажет или промолчит, вместо него встанет запасной вариант.' : EV.exactDate() ? 'Отправил. Ответят в течение 24 часов, ответы придут в «Сообщения».' : `Отправил. Ответят в течение 24 часов и назовут ${at ? `свободные дни ${at}` : 'ближайшие свободные дни'}. Если дат не будет, подберу замену.` };
  }
  const notYet = (x) => `${x.name} ${EV.exactDate() ? `дату ещё не ${gv(x, ['подтверждал', 'подтверждала', 'подтверждало', 'подтверждали'])}` : `ещё не ${gv(x, ['называл', 'называла', 'называло', 'называли'])} свободные дни`}`;
  /* один подрядчик: говорим, что известно. Если ничего, go спрашивает его сразу, без go предлагаем спросить */
  function oneDay(key0, go) {
    if (byAg()) return noSend();
    const key = EV.askKey(key0), [k, id] = key.split('/'), x = EV.getOf(k, id); if (!x) return null; EV.hear(key); const a = EV.avail(key), at = EV.whenPrep();
    if (a.st === 'free') return { t: `${a.t ? says(x.name, a.t) : `${x.name} на связи и ждёт дату.`}${go ? ' Спрашивать не нужно.' : ''}`, c: [] };
    if (a.st === 'wait') return { t: `${x.name} пока не ${gv(x, ['ответил', 'ответила', 'ответило', 'ответили'])}. Ответ придёт в «Сообщения».`, c: [] };
    if (a.st === 'busy') return { t: says(x.name, a.t), c: EV.isOnOf(k, id) && newOf(k) ? [newOf(k)] : [] };
    if (k === 'venue' && EV.busyOnDate(x)) return whyNot('venue', x);
    if (go) return askOne(key) ? { sent: 1, t: `Написал: ${EV.nx(x.name)}. ${EV.exactDate() ? `Спросил про ${at}` : at ? `Спросил, какие дни свободны ${at}` : 'Спросил про ближайшие свободные дни'}, ответ придёт в «Сообщения».`, c: [] } : { t: 'Сообщение не ушло. Попробуйте ещё раз.', c: [] };
    return { t: `${notYet(x)}. Спросить?`, c: [EV.isOnOf(k, id) || (EV.cur() === 'item' && EV.args()[1] === id) ? askChip(k) : `Узнай, ${gv(x, ['свободен', 'свободна', 'свободно', 'свободны'])} ли ${EV.nx(x.name)}`] };
  }
  const PICKALL = / (?:утвержда[а-я]*|выбира[а-я]*|выбери|выберите|выбрать|бронир[а-я]*|забронир[а-я]*) (?:(?:их|сразу) )?(?:все|всех)(?! еще) | (?:все|всех) (?:утверждаем|выбираем|выбираю|бронируем) /;
  const CHOOSE = / (?:выбираю|выбираем|выбрали|беру|берем|утвер[а-я]*|бронир[а-я]*|забронир[а-я]*|подтверди|подтверждаю|подтверждаем) /;
  function choose(key, sureQ) {
    EV.hear(key); const v = cardOf(key), k = v.id, d = S.sentAt && (S.deals || {})[k]; if (EV.settled(key)) return { t: `Уже ${byG(v, ['выбран', 'выбрана', 'выбрано', 'выбраны'])}: ${roleNm(v)}.`, c: [] };
    /* просит доплату: выбрать его и значит согласиться, поэтому сначала спрашиваем. Ответ разбирает deals.js */
    if (d && d.key === key && d.st === 'ask') return { t: `Согласиться на доплату? ${nmOf(v)} просит ещё ${money(d.plus)}.`, c: ['Согласиться', newOf(k)] };
    if (EV.avail(key).st !== 'free') return oneDay(key, false);
    if (sureQ) return { t: `${says(nmOf(v), EV.avail(key).t || 'Есть свободные дни')} Выбираем?`, c: [`Выбираем ${accv(v)}`, 'Не надо'] };
    EV.settle(key); return EV.settled(key) ? { t: [`Готово, ${byG(v, ['выбран', 'выбрана', 'выбрано', 'выбраны'])}: ${roleNm(v)}.`, EV.nextLine()], c: [], ch: 1, stay: 1 } : null;
  }
  const askChip = (k) => `Узнай, ${k === 'venue' ? 'свободна ли площадка' : `${RN[k].pl ? 'свободны' : 'свободен'} ли ${RN[k].nom}`}`;
  /* подсказка «Узнай, свободен ли …»: только про того, кого ещё не спрашивали */
  const askIf = (k) => { const v = EV.vendorOf(k); return v && !stand(v) && !byAg() ? [askChip(k)] : []; };
  const inSay = (v, nm) => { const st = stand(v), t = EV.avail(v.key).t; return { t: st === 'set' ? `${cap(nm)} уже ${byG(v, ['выбран', 'выбрана', 'выбрано', 'выбраны'])}.` : `${cap(nm)} уже в смете${st === 'wait' ? ', ждём ответ про дату' : st && t ? `: ${low(t)}` : ', про дату ещё не спрашивали'}.`, c: askIf(v.id) }; };
  const notAsked = (U, n) => (!U.length ? '' : U.length === n ? 'Про дату ещё никого не спрашивали.' : `Про дату ещё не спрашивали ${list2(U.map(accv))}.`);
  /* «выбираем всех»: за всех сразу Брифик не решает, показывает, кого уже можно выбрать */
  const allIn = () => { const f = those('free'), U = unasked(), c = U.length && !byAg() ? [ASKFREE] : []; return f.length ? { t: [`${freeTxt(f)} Кто нравится, нажмите «Выбрать» на карточке.`, notAsked(U)].filter(Boolean), c } : { t: EV.nextLine(), c }; };
  /* «кого осталось выбрать?», «кого мы уже выбрали?» */
  function pickedSay(rest) {
    const L = EV.vendors(), s = L.filter((v) => stand(v) === 'set'), R = L.filter((v) => !s.includes(v)); if (!L.length) return null;
    const left = R.length && `${s.length || rest ? 'Осталось выбрать' : 'Пока никого не выбрали. В смете'} ${list2(R.map(s.length || rest ? accv : (v) => roleNm(v)))}.`;
    if (!R.length) return { t: `Все выбраны: ${list2(s.map(roleNm))}.`, c: [] };
    const U = unasked(), w = those('wait'), b = those('busy'), all = !U.length && !w.length && !b.length;
    return { t: [`${!rest && s.length ? `Уже ${s.length > 1 ? 'выбраны' : byG(s[0], ['выбран', 'выбрана', 'выбрано', 'выбраны'])}: ${list2(s.map(roleNm))}. ` : ''}${left}`, all ? `${EV.exactDate() ? (R.length > 1 ? 'Все подтвердили дату' : `${nmOf(R[0])} дату ${byG(R[0], ['подтвердил', 'подтвердила', 'подтвердило', 'подтвердили'])}`) : 'Свободные дни известны'}: на карточке есть «Выбрать».` : [b.length && `${busyTxt(b)} Выберите замену.`, w.length && waitTxt(w), notAsked(U, R.length)].filter(Boolean).join(' ')], c: [EV.restChip()].filter(Boolean) };
  }
  /* кто свободен: сначала те, кто в смете, следом остальные, кто подтвердил сам */
  function whoSay(k, busyQ) {
    const ks = k ? [k] : every().filter((i) => EV.need(i) && EV.slot(i) && !EV.slot(i).self); if (!busyQ) ks.forEach((i) => EV.openIn(i).forEach((id) => EV.hear(`${i}/${id}`)));
    const on = EV.vendors().filter((v) => !k || v.id === k || (k === 'catering' && own() && v.id === 'venue'));
    const off = ks.flatMap((i) => EV.poolOf(i).map((x) => `${i}/${x.id}`)).filter((key) => !key.endsWith('/own') && !on.some((v) => v.key === key) && !EV.hidden(key) && EV.avail(key).st === 'free').map(cardOf);
    const f = on.filter((v) => EV.avail(v.key).st === 'free'), s = on.filter((v) => stand(v) === 'set' && !f.includes(v)), w = on.filter((v) => stand(v) === 'wait'), b = on.filter((v) => stand(v) === 'busy'), U = unasked().map((v) => v.key), u = on.filter((v) => U.includes(v.key)), at = EV.whenPrep(), day = EV.exactDate();
    if (!busyQ && sole() && on.length === 1 && !off.length && !s.length) return oneDay(on[0].key, false);
    const none1 = day ? 'Дату ещё никто не подтвердил.' : 'Свободные дни ещё никто не назвал.';
    if (k && !busyQ && u.length === 1 && !f.length && !off.length && !w.length && !b.length && !byAg()) return { t: `${none1} В смете ${nmOf(u[0])}. Спросить?`, c: [askChip(u[0].id)] };
    const but = f.length > 1 ? 'Кроме них' : f.length ? `Кроме ${gv(EV.getOf(...f[0].key.split('/')), ['него', 'неё', 'него', 'них'])}` : cap(at), one = off.length < 2, did = one && off[0] ? byG(off[0], ['подтвердил', 'подтвердила', 'подтвердило', 'подтвердили']) : 'подтвердили';
    const more = off.length ? `${day ? `${but} ${did}` : f.length ? but : `Есть даты${at ? ` ${at}` : ''}`}${day && one ? '' : ':'} ${list2([...off.slice(0, 3).map((v) => roleNm(v) + daysIn(v)), ...(off.length > 3 ? [`ещё ${off.length - 3}`] : [])])}.` : '';
    const others = k && !busyQ && !byAg() && EV.poolOf(k).some((x) => { const key = `${k}/${x.id}`; return x.id !== 'own' && !on.some((v) => v.key === key) && !EV.hidden(key) && !EV.avail(key).st; });
    /* отказали, и в смете их уже заменили */
    const no = busyQ ? [...new Set([...Object.keys(S.avail || {}), ...Object.values(S.deals || {}).filter((d) => d && d.was && d.was.no).map((d) => d.was.key)])].filter((key) => (!k || key.startsWith(`${k}/`)) && EV.avail(key).st === 'busy' && !on.some((v) => v.key === key)).map(cardOf) : [], now = no.length === 1 && on.find((v) => v.id === no[0].id);
    const p1 = busyQ ? (b.length || no.length ? `${busyTxt([...b, ...no])}${b.length || !no.length ? '' : now ? ` В смете теперь ${nmOf(now)}.` : ` В смете ${no.length > 1 ? 'их' : gv(EV.getOf(...no[0].key.split('/')), ['его', 'её', 'его', 'их'])} уже нет.`}` : 'Занятых нет.') : [f.length ? freeTxt(f) : off.length ? '' : none1, more].filter(Boolean).join(' ');
    const p2 = [!busyQ && s.length && `Уже ${s.length > 1 ? 'выбраны' : gv(s[0], ['выбран', 'выбрана', 'выбрано', 'выбраны'])}: ${list2(s.map(roleNm))}.`, w.length && waitTxt(w), !busyQ && b.length && busyTxt(b), u.length && (k ? `${notYet(EV.getOf(...u[0].key.split('/')))}.` : `Ещё не спрашивали ${list2(u.map(accv))}.`), others && 'Остальных можно спросить на карточке, кнопкой «Узнать доступность».'].filter(Boolean).join(' ');
    return { t: [p1, p2].filter(Boolean), c: u.length && !byAg() ? [k || u.length === 1 ? askChip(u[0].id) : ASKFREE] : b.map((v) => newOf(v.id)).filter(Boolean), ...(k && !busyQ && (f.length || off.length) ? { v: [...f, ...off].slice(0, 6).map((v) => v.key) } : {}) };
  }
  EV.oneDay = oneDay; EV.whoSay = whoSay; EV.restChip = () => { const U = byAg() ? [] : unasked(); return U.length === 1 ? askChip(U[0].id) : U.length ? ASKFREE : ''; };
  /* что делать дальше, пока никого не выбрали */
  const dayLine = () => {
    const at = EV.whenPrep(), w = those('wait'), b = those('busy'), f = those('free');
    if (!EV.vendors().length) return 'Добавьте в смету тех, кто нравится, и узнаем, кто из них свободен.';
    if (b.length) return `${busyTxt(b)} Выберите замену.`;
    if (w.length) return `${waitTxt(w)} Кто подтвердит дату, того можно выбрать.`;
    if (unasked().length === 1) { const v = unasked()[0]; return `Дальше узнайте, ${at ? '' : 'когда '}${byG(v, ['свободен', 'свободна', 'свободно', 'свободны'])}${at ? ' ли' : ''} ${EV.nx(nmOf(v))}${at ? ` ${at}` : ''}: на карточке есть «Узнать доступность». Или попросите меня, и я спрошу.`; }
    if (unasked().length && !at) return 'Дальше выберите день, от него зависит, кто свободен. Спросите «Когда лучше?», и я подскажу.';
    if (unasked().length) return `Дальше узнайте, кто свободен ${at}: на карточке есть «Узнать доступность». Или скажите «напиши всем», и я спрошу каждого.`;
    return f.length ? `${freeTxt(f)} Кто нравится, нажмите «Выбрать» на карточке.` : 'Все выбраны. Дальше договоры и оплаты, они в «Плане».';
  };

  /* ---------------- доступ по ссылке ----------------
     Код появляется, когда ссылку скопировали. Закрыть доступ значит убрать код; закрытую словами ссылку словами же и возвращаем */
  const shown = () => { const o = { est: true, price: true, msg: false, plan: true, ...(S.share || {}) }; return [['est', 'смета'], ['price', 'цены'], ['msg', 'сообщения'], ['plan', 'план']].filter(([k]) => o[k] && (k !== 'price' || o.est)).map((x) => x[1]); };
  const openShare = (t = 'Отметьте, чем поделиться.') => { setTimeout(() => ACT.share && ACT.share(), 250); return { t, c: [] }; };
  const REOPEN = 'Вернуть доступ', KIN = '(?:мам|пап|родител|муж|жен[аеуы]|жених|невест|подруг|сестр|брат|друз|коллег|начальни|директор)[а-я]*';
  const LOOKS = new RegExp(` (?:видят|увидят|увидит) (?:это |смету )?(?:другие|${KIN}) | (?:что|как) (?:[а-я]+ )?(?:другие|${KIN}) (?:это )?(?:вид|увид)(?:ят|ит) | как (?:[а-я]+ ){0,2}выглядит (?:[а-я]+ ){0,2}(?:по ссылке|ссылка) `), TOKIN = new RegExp(` (?:поделит[а-я]*|поделись|(?:покажи|показать|отправь|отправить|перешли|переслать|скинь|скинуть) (?:это |проект |смету )?${KIN}|чтоб[а-я]* (?:[а-я]+ ){0,2}(?:видел[аи]?|смотрел[аи]?|посмотрел[аи]?)) `);
  let shutOff = ''; (EV.resets = EV.resets || []).push(() => { shutOff = ''; });
  const setCode = (code) => { const { code: was, ...o } = S.share || {}; S.share = code ? { ...o, code } : o; EV.persist(); return was; };
  function linkSay(T, q, w, n, few) {
    if (T === norm(SHARE)) return openShare();
    /* «видит ли ведущий наш бюджет»: в письмах его нет */
    if (q && (/ (?:подрядчик|исполнител)[а-я]* | они /.test(T) || w || n) && / (?:вид(?:ит|ят|но|на|ны)|увид(?:ит|ят)|зна(?:ет|ют)|узна(?:ет|ют)) /.test(T) && / (?:бюджет|смет|цен|сумм|проект)/.test(T)) return { t: 'Нет. Подрядчики видят только переписку с вами: бюджета и чужих цен в ней нет.', c: [] };
    const L = shown(), code = (S.share || {}).code, link = / ссылк/.test(T) && !/ (?:сайт|портфолио|соцсет|карт|видео|договор)/.test(T), acc = / доступ(?:а|у|ом|е|ы)? /.test(T) && !/ (?:коляс|инвалид|ступен|крыш|лифт|пандус|парков|площадк|зал|вод[аеуы] |террас|веранд|кухн|электр|интернет)/.test(T), doc = / (?:проект|смет|план|мероприяти|подборк)[а-я]* /.test(T);
    if (w || n) return null;
    if ((link || acc) && !q && / (?:верн|восстанов|откр|возобнов)[а-я]* /.test(T)) {
      if (code) return { t: `Доступ и сейчас открыт. По ссылке ${L.length > 1 ? 'видны' : 'видно'}: ${list2(L)}.`, c: [SHARE] };
      if (shutOff) { setCode(shutOff); shutOff = ''; return { t: 'Доступ снова открыт: прежняя ссылка работает.', c: [] }; }
      return openShare('Отметьте, чем поделиться, и скопируйте новую ссылку.');
    }
    if ((/ (?:скр[ыо]|спряч)[а-я]* | не (?:показыва(?:й|йте|ть)|у?вид(?:ел[аи]?|ит|ят)) /.test(T) || ((link || acc) && / (?:убер|убра)[а-я]* /.test(T))) && (/ (?:цен|сумм|стоимост|бюджет|план)[а-я]* /.test(T) || ((link || acc || / чтоб/.test(T)) && / (?:переписк|сообщени|смет)[а-я]* /.test(T))) && !/ дорог| дорож/.test(T)) return openShare('Снимите галочку у того, что показывать не нужно.');
    if (!q && ((/ (?:закр|отключ|отозв|отзов|запрет|огранич|сброс|удал|убер|убра)[а-я]* /.test(T) && (acc || link)) || (/ (?:закр|приватн)[а-я]* /.test(T) && doc))) {
      if (!code) return { t: NOLINK, c: [SHARE] };
      shutOff = setCode(''); return { t: 'Доступ закрыт: по старой ссылке больше ничего не видно.', c: [REOPEN] };
    }
    if (LOOKS.test(T)) return openShare('Скопируйте ссылку и откройте её сами: вы увидите то же, что и другие.');
    if ((link || acc) && / (?:скин|дай|дать|пришл|отправ|скопир|подел|перешл|сдела|созда|получить)[а-я]* /.test(T)) return openShare();
    if (/ (?:кто|кому|кого) (?:[а-я]+ ){0,3}(?:вид(?:ит|ят|еть|но|на|ны|ен)|увид(?:ит|ят|еть)|смотр(?:ит|ят|еть)|посмотреть|открыт[аоы]?) /.test(T) && (doc || / (?:цен|переписк|бюджет)/.test(T) || few < 4) || (link && / (?:видно|видят|увидят|открыто) /.test(T)) || (acc && (q || / (?:кто|кого|кому) /.test(T)))) return !code ? { t: / что /.test(T) ? NOLINK : 'Только вы: доступа по ссылке сейчас нет.', c: [SHARE] } : { t: `Вы и те, у кого есть ссылка. ${L.length ? `По ней ${L.length > 1 ? 'видны' : 'видно'}: ${list2(L)}` : 'Сейчас по ней ничего не видно'}.`, c: ['Закрой доступ', SHARE] };
    if (/ (?:скача[а-я]*|распечат[а-я]*|pdf|пдф|excel|эксел[а-я]*|почт[уыае]|имейл|email) /.test(T) && (/ (?:смет|проект|подборк|расчет)/.test(T) || few < 3)) return { t: 'Скачать или распечатать смету здесь нельзя. Её можно показать по ссылке.', c: [SHARE] };
    return TOKIN.test(T) ? openShare() : null;
  }

  /* ---------------- свои расходы ----------------
     Платье, кольца, дорога: мы такого не подбираем, но в смету человек вписывает это словами. «Фотограф 70 000» остаётся подбором.
     [слово в тексте, винительный падеж, 1 — без суммы об этом отвечает подбор] */
  const OWN = [
    [/ (?:плать(?:е|я|ем|ю)|платьев) /, 'платье'], [/ костюм(?:а|ы|ов|ом)? /, 'костюм'], [/ (?:фат(?:а|ы|у|ой)|вуаль) /, 'фату'], [/ (?:туфл[а-я]*|обувь) /, 'туфли'], [/ (?:кольц[а-я]*|колец) /, 'кольца'], [/ лимузин[а-я]* /, 'лимузин'], [/ машин[ауы] /, 'машину'], [/ (?:кортеж|автомобил)[а-я]* /, 'машину'],
    [/ (?:путешестви[еяю]|медов[а-я]+ месяц[а-я]*) /, 'путешествие'], [/ (?:подар(?:ок|ки|ков|ка)|бонбоньерк[а-я]*|сувенир[а-я]*) /, 'подарки'], [/ (?:отел[ьяи]|гостиниц[ауы]) /, 'отель'],
    [/ (?:визажист|гример(?!к)|макияж)[а-я]* /, 'визажиста', 1], [/ (?:стилист(?!ик)|парикмахер|прическ)[а-я]* /, 'стилиста', 1], [/ аниматор[а-я]* /, 'аниматора', 1], [/ (?:фокусник|иллюзионист)[а-я]* /, 'фокусника', 1], [/ нян[яюи] /, 'няню', 1], [/ (?:хореограф|постановщик)[а-я]* /, 'хореографа', 1], [/ (?:фейерверк|салют)[а-я]* /, 'салют', 1], [/ торт[а-я]* /, 'торт', 1], [/ (?:алкогол[а-я]*|спиртн[а-я]*|вин[оа]|шампанск[а-я]*|пив[оа]) /, 'алкоголь', 1],
    [/ (?:приглашени(?:я|й|е)|пригласительн[а-я]*|открыт(?:ки|ок)|фотокниг[а-я]*|украшени(?:я|й|е)|аксессуар[а-я]*|бель[ея]|галстук[а-я]*|маникюр[а-я]*|педикюр[а-я]*|наряд[а-я]*|букет[а-я]* дублер[а-я]*|девичник[а-я]*|мальчишник[а-я]*|билет(?:ы|ов)|карава[йяюе]|голуб(?:и|ей)|свеч(?:и|ей)|бокал(?:ы|ов)|чаевы[ехм]|пошлин[ауы]|загс[а-я]*|приз(?:ы|ов)|непредвиденн[а-я]*) /, 'это', 1],
  ];
  const SIP = / (?:алкогол|спиртн|вин[оа] |шампанск|пив[оа] )/, ROAD = 'Дорога для гостей', ROADW = / (?:автобус|микроавтобус|маршрутк|трансфер|перевозчик|такси|проезд)[а-я]* | дорог[ауи] /, isRoad = (t) => ROADW.test(norm(t));
  const ADDV = / (?:добав[а-я]*|учти|учтите|учесть|внеси|внесите|внести|включи|включите|заложи|заложите|запиши|запишите|записать|впиши|впишите|прибав[а-я]*|приплюсуй|(?:на|до|за|в|под)?кин[а-я]*|вбей|вбейте) /, INOWN = / (?:в|к|из) (?:(?:мои|свои|моим|своим|моих|своих|наши|нашим|наших|личные|личных) )?(?:расход|трат)[а-я]* /;
  const MONEYW = /^(?:мож[а-я]*|смож[а-я]*|готов[а-я]*|получ[а-я]*|решил[а-я]*|буд[а-я]*|тыс[а-я]*|тыщ[а-я]*|к|k|р|руб[а-я]*|млн|миллион[а-я]*|бюджет[а-я]*|смет[а-я]*|сумм[а-я]*|итог[а-я]*|еще|сверху|плюс|пожалуйста|в|на|за|и|мне|нам|туда|сюда)$/;
  /* числа словами: «сто двадцать тысяч» → «120 тысяч», «полторы тысячи» → «1500». «Одно платье» остаётся как есть */
  const NUMO = { ...NUMW, ...nums('11 одиннадцать 13 тринадцать 14 четырнадцать 16 шестнадцать 17 семнадцать 18 восемнадцать 19 девятнадцать 200 двести 300 триста 400 четыреста 500 пятьсот 600 шестьсот 700 семьсот 800 восемьсот 900 девятьсот') };
  const digit = (raw) => String(raw).replace(/[\u00A0\u202F]/g, ' ').replace(/полтор(?:ы|а) (?=тыс|млн|милл)/gi, '1.5 ').replace(/полмиллиона/gi, '500 тысяч').replace(/полтинник/gi, '50 тысяч').replace(/[а-яё]+(?: [а-яё]+)*/gi, (run) => {
    const W = run.split(' '), out = []; let i = 0, j, v; const at = (x) => NUMO[x.toLowerCase().replace(/ё/g, 'е')];
    while (i < W.length) { for (j = i, v = 0; j < W.length && at(W[j]); j += 1) v += at(W[j]); if (j > i && (/^(?:тыс|тыщ|млн|милл|руб|косар)/i.test(W[j] || '') || (j === W.length && v > 9))) out.push(v); else { j = Math.max(j, i + 1); out.push(...W.slice(i, j)); } i = j; }
    return out.join(' ');
  });
  /* все числа текста: big — точно деньги, остальные решает место в фразе */
  const SUMR = /(\d{1,3}(?:[ .,]\d{3})+(?!\d)|\d+(?:[.,]\d+)?)\s*(тыс[а-яё]*\.?|тыщ[а-я]*|косар[а-я]*|к(?![а-яё])|k(?![a-z])|т\.? ?р\.?(?![а-яё])|млн\.?|миллион[а-я]*)?\s*(руб[а-яё]*\.?|₽|р\.?(?![а-яё]))?/gi;
  const sums = (text) => [...text.matchAll(SUMR)].map((m) => { const v = /^\d{1,3}(?:[ .,]\d{3})+$/.test(m[1]) ? +m[1].replace(/\D/g, '') : parseFloat(m[1].replace(',', '.')), u = m[2] || ''; return { at: m.index, end: m.index + m[0].length, v, sum: Math.round(/^м/i.test(u) ? v * 1e6 : u && v < 1e4 ? v * 1e3 : v), big: !!(u || m[3]) || (v >= 1000 && (v < 2020 || v > 2040)) }; }).filter((x) => x.sum < 1e8);
  /* название строки: слова человека без глаголов, предлогов и «в смету» по краям, в именительном падеже */
  const EDGE = /^(?:а|и|ну|да|же|ка|бы|то|что|чтобы|по|в|во|на|о|об|с|со|к|до|за|от|про|у|нам|мне|мы|я|нас|меня|вы|он|она|оно|они|его|ее|их|вот|это|там|тут|туда|сюда|уже|еще|тоже|также|плюс|примерно|где|около|ровно|всего|итого|пожалуйста|давай|давайте|пусть|надо|нужно|нужен|нужна|нужны|можно|можешь|можете|хочу|хотим|сейчас|сразу|теперь|потом|мой|моя|мое|мои|моих|моим|мою|свой|своя|свое|свои|своих|своим|свою|наш|наша|наше|наши|одно|один|одна|одну|если|тогда|смет[аыуе]|расход[а-я]*|трат[аыу]?|стать[яюи]|строк[ауио]й?|пункт[а-я]*|отдельно|отдельной|сумм[аыу]|цен[аыу]|ценой|стоимость[ю]?|рублей|руб|р|тысяч[а-я]*|тыс|оплат[аыу]|покупк[ауи]|дорож[а-я]*|дешев[а-я]*|спасибо|(?:куп|взя|нашл|наше?л|заказа|выбра|потрат|отда|заплат|отлож|залож|ушл|уйд|выйд|вышл|выход|обойд|обош|сто[ия]|стоил|будет|будут|получ|планир|выдел|рассчит|счита|добав|запиш|запис|внес|внос|впиш|вписа|включ|учт|учест|учит|прибав|приплюс|(?:на|до|за|в|под)?кин(?!о)|вбей|вбит|постав|занес|исправ|измен|поменя|обнов|подорож|подешев)[а-я]*)$/;
  const MANW = /^(визажист|стилист|гример|гримёр|парикмахер|аниматор|фокусник|иллюзионист|хореограф|постановщик|бармен|кондитер|повар|регистратор|танцор|артист|художник|каллиграф|охранник|помощник|администратор|организатор|координатор|декоратор|оператор|музыкант|официант|водител|[а-яё]*(?:щик|граф|лог|ист))[ая]$/i, STAYW = /^(?:шоу|меню|рагу|интервью|ревю)$/i;
  const nomi = (t) => { let on = true; return t.split(' ').map((x) => { if (!on) return x; if (/[ую]ю$/.test(x)) return x.replace(/ую$/, 'ая').replace(/юю$/, 'яя'); on = false; const m = MANW.exec(x); return m ? m[1] + (/л$/i.test(m[1]) ? 'ь' : '') : /^голубей$/i.test(x) ? 'голуби' : /^ведущего$/i.test(x) ? 'ведущий' : STAYW.test(x) ? x : x.replace(/у$/, 'а').replace(/ю$/, 'я'); }).join(' '); };
  const title = (text) => {
    const W = text.replace(/[«»"„“]?[,;:!?()]+[«»"„“]?/g, ' ').split(/\s+/).map((x) => x.replace(/^[—–.-]+|[—–.-]+$/g, '')).filter(Boolean), e = (x) => EDGE.test(x.toLowerCase().replace(/ё/g, 'е')) || !/[a-zа-яё]/i.test(x);
    /* «мама хочет салют»: название начинается после глагола */
    const vb = W.reduce((n, x, i) => (/^(?:хочет|хотят|просит|просят|решил[аи]?|влез[а-я]*|вместит[а-я]*|хватит|потян[а-я]*|берет|берем|беру|бер[её]м|куп(?:ил[аи]?|ит|им|лю|или)|подар(?:ил[аи]?|ит|им|ю|ят)|закаж[а-я]*|заказал[аи]?)$/i.test(x) ? i : n), -1); if (vb >= 0 && vb < W.length - 1) W.splice(0, vb + 1);
    while (W.length && e(W[0])) W.shift(); while (W.length && e(W[W.length - 1])) W.pop();
    if (W.length > 1 && /^(?:гостям|родителям|маме|папе|друзьям|свидетелям|детям)$/i.test(W[0])) W.push(low(W.shift()));
    while (W.join(' ').length > 60) W.pop(); const t = W.join(' '), left = norm(t).replace(/ такси /, ' ! ').replace(ROADW, ' ').trim().split(' ').filter((x) => x && !/^(?:\d+|для|на|и|гост[а-я]*|человек|людей|мест[ао]?|туда|обратно|всех|до|от|площадк[а-я]*|метро|из|с|по|центр[а-я]*|город[а-я]*|дом[а-я]*|загород[а-я]*|вокзал[а-я]*)$/.test(x));
    return isRoad(t) && !left.length ? ROAD : cap(nomi(t));
  };
  /* слова, с которыми сумма это бюджет, а не покупка. Остальные называют вещь: «шатёр 60 000», «кальянщик 15 000» */
  const BUDW = /^(?:свадьб|мероприят|праздник|банкет|фуршет|торжеств|вечер|вместе|общ|максим|миним|лимит|предел|потол|порог|планк|рамк|ден[ье]г|денеж|бюджет|итог|тысч|больше|меньше|мало|много|хват|есть$|дас[тш]|дад|дай|дел|добав|буд|оста|потрат|трат|мож|смож|мог|готов|хот|хоч|сто[ия]|выход|выйд|уклад|улож|ужм|потян|влез|вмест|отда|плат|заплат|получ|дума|рассчит|расчит|планир|имее|распол|выдел|наш[ае]?л|найд|ищ|сдел|счита|посчит|сброс|скин|сним|убер|убра|убав|умень|сокра|увелич|подн|сниз|измен|помен|покаж|подбер|собер|предпоч|устро|ориент|пример|около|верхн|нижн|перв|втор|как|так|этот|этог|эту|эти$|кто|где|когда|почему|зачем|сколько|июн|июл|январ|феврал|март|апрел|ма[йя]$|август|сентябр|октябр|ноябр|декабр|лет[оау]|зим|весн|осен|москв|предопл|аванс|задат|залог|депозит|комисс|процент|скидк|гост|человек|чел$|персон|люд)/;
  const alien = (T) => T.trim().split(' ').filter((x) => x.length > 2 && !/\d/.test(x) && !MONEYW.test(x) && !FILLW.test(x) && !EDGE.test(x) && !NUMO[x] && !BUDW.test(x));
  /* «подарок фотографу», «чаевые официантам», «цветы маме»: платит человек сам, а кому — только уточнение. Это не подбор */
  const TOWHOM = / (?:(?:подар(?:ок|ки)|чаевы[а-я]*|преми[а-я]*|сувенир[а-я]*|благодарност[а-я]*|конверт[а-я]*|открытк[а-я]*|цвет[а-я]*|букет[а-я]*) (?:(?:для|наш[а-я]*|всем|всей) )*(?:фотограф|видеограф|оператор|ведущ|координатор|организатор|декоратор|дидже|dj|музыкант|официант|повар|бармен|команд|подрядчик)[а-я]*|(?:цвет[а-я]*|букет[а-я]*) (?:(?:для|наш[а-я]*|мо[а-я]*|сво[а-я]*) )*(?:мам|пап|родител|бабуш|дедуш|свекр|тещ|тест|сестр|подруг|учител)[а-я]*)(?= )/g;
  const smallSum = (v) => v < (EV.budgetOf() || EV.total()) * .5;
  /* «платье 80000, кольца 60 тысяч», «80 тысяч на платье», «2 кольца по 30 тысяч» → пары «что и сколько» */
  function pairs(raw) {
    const s = digit(raw.replace(PHONE, ' ')), all = sums(s), any = all.some((x) => x.big), L = [];
    const M = all.filter((x) => { if (x.big) return true; const after = s.slice(x.end), before = s.slice(0, x.at); if (x.v < 10 || x.v > 999 || !/^\s*(?:$|[,.;!?]|(?:и|на|за|в) )/.test(after) || isRoad(before) || !(any || OWN.some(([re]) => re.test(norm(before))))) return false; x.sum = x.v * 1000; return true; });
    let from = 0;
    M.forEach((m, i) => {
      const pre = s.slice(from, m.at), to = i + 1 < M.length ? M[i + 1].at : s.length, qty = /(\d{1,3})\s+[а-яё ]+?\s+по\s*$/i.exec(pre); let t = title(pre), end = m.end;
      if (!t) { const post = s.slice(m.end, to), cutAt = i + 1 < M.length ? post.search(/[,;]| и /) : -1, part = cutAt > 0 ? post.slice(0, cutAt) : post; t = title(part); if (t) end = m.end + part.length; }
      from = end; L.push({ t, sum: m.sum * (qty ? +qty[1] : 1) });
    });
    return L;
  }
  /* о какой строке речь: чем больше её слов во фразе, тем вернее; из равных берём ту, где лишних слов нет */
  const root = (x) => (/^колец/.test(x) ? 'кольц' : x.slice(0, 5).replace(/[аеиоуыюяйь]+$/, '')), roots = (t) => norm(t).trim().split(' ').filter((x) => x.length > 2 && !/^(?:для|дорого[а-я]*|дорогая|дорогие|дороже|гост[а-я]*|свадеб[а-я]*|день|второ[а-я]*|перв[а-я]*)$/.test(x)).map(root);
  const rowIn = (t) => { const P0 = roots(t), road = isRoad(t), R = EV.ownList().map((x) => { const r = roots(x.t); return { x, n: r.filter((y) => P0.includes(y)).length + (road && isRoad(x.t) ? 1 : 0), r: r.length }; }).filter((y) => y.n); return (R.sort((a, b) => b.n - a.n || a.r - b.r)[0] || {}).x; };
  /* та же строка, а не другая с похожим словом: «платье на второй день» это не «Платье» */
  const same = (t) => { if (t === ROAD) return EV.ownList().find((x) => title(x.t) === ROAD); const x = rowIn(t); if (!x) return null; const a = norm(x.t).trim().split(' ').map(root); return norm(t).trim().split(' ').map(root).every((y) => a.includes(y)) ? x : null; };
  const ownTxt = (L) => (L.length === 1 ? `${low(L[0].t)}, ${money(L[0].sum)}` : list2(L.map((x) => `${low(x.t)} ${money(x.sum)}`)));
  /* правки расходов помним отдельно от подбора: [id, строка до правки или null, её место] */
  const ownKeep = (ops) => { EV.snap(); S.undo = JSON.stringify({ ...JSON.parse(S.undo), own: ops }); };
  function ownBack(ops) {
    const L = EV.ownList(); EV.unsnap();
    [...ops].reverse().forEach(([id, was, at]) => { const i = L.findIndex((x) => x.id === id); if (was && i >= 0) Object.assign(L[i], was); else if (was) L.splice(Math.min(at, L.length), 0, was); else if (i >= 0) L.splice(i, 1); });
    EV.persist(); return { t: `Вернул как было. Итог ${money(EV.total())}.`, ch: 1, stay: 1 };
  }
  function ownPut(L, plus) {
    const was = EV.total(), ops = [], add = [], fix = [], kept = [];
    L.forEach((y) => { const x = y.x || (!plus && same(y.t)), t = y.x ? y.t : x && x.t, sum = x && y.by ? x.sum + y.by * y.sum : y.sum; if (x && x.sum === sum && x.t === t) { kept.push(x); return; } if (x) { ops.push([x.id, { ...x }, 0]); fix.push(EV.ownAdd(t, sum, x.id)); } else { const z = EV.ownAdd(plus && same(y.t) ? `Ещё ${/[ое]$/.test(y.t) ? 'одно' : /[ая]$/.test(y.t) ? 'одна' : /[ыи]$/.test(y.t) ? 'одни' : 'один'} ${low(y.t)}` : y.t, sum); if (z) { ops.push([z.id, null, 0]); add.push(z); } } });
    if (!ops.length) return { t: `Уже в смете: ${ownTxt(kept)}.`, c: [] };
    ownKeep(ops);
    /* свой алкоголь: тот, что в кейтеринге, второй раз не считаем, а если площадка против своего, так и говорим */
    const sip = add.some((x) => SIP.test(norm(x.t))) && !S.sentAt && EV.inSum('catering') && !(S.save || {}).bar, free = sip && EV.ownBar(EV.ven()), rule = sip && !free && (EV.ven().conds || []).find((x) => x[0] === 'Свой алкоголь');
    if (free) S.save = { ...S.save, bar: true };
    return { t: `${[add.length && `Добавил: ${ownTxt(add)}.`, fix.length && `Исправил: ${ownTxt(fix)}.`, free && 'Алкоголь из кейтеринга убрал, чтобы не считать дважды.', rule && `Условие площадки про свой алкоголь: ${rule[1]}.`].filter(Boolean).join(' ')} ${tail(was)}`, c: UNDO, ch: 1, stay: 1 };
  }
  function ownCut(L) {
    const was = EV.total(), all = EV.ownList(), ops = L.map((x) => [x.id, { ...x }, all.indexOf(x)]); L.forEach((x) => EV.ownDel(x.id));
    ownKeep(ops); return { t: `Убрал: ${ownTxt(L)}. ${tail(was)}`, c: UNDO, ch: 1, stay: 1 };
  }
  const SAYSUM = 'Назовите сумму, и я запишу её в смету.', ownAsk = (t) => ({ t: `${t}: какую сумму записать?`, c: [] }), LATER = / (?:не знаю|не знаем|незнаю|пока нет|позже|потом|не надо|не нужно|отмена|забудь|не помню|не решили|не выбрали) /;
  /* мы спросили сумму, и пришло число: «80», «80 тысяч» */
  function ownSum1(T, raw, last) {
    const m = /(?:^|[.!»] )([^.!?]+): какую сумму записать\?$/.exec(last) || /Чтобы учесть (.+) в смете, назовите сумму\.$/.exec(last) || (last.endsWith(SAYSUM) && (/^(.+?) мы не подбираем/.exec(last) || [0, ROAD])), z = /^На что записать (\d[\d\s]*)\s₽\?$/.exec(last);
    if (z && !sums(raw).length && !LATER.test(T)) { const t = title(raw); return t && T.trim().split(' ').length < 7 && !isQ(T, raw) ? ownPut([{ t, sum: +z[1].replace(/\D/g, '') }]) : null; }
    if (!m) return null; const L = sums(digit(raw)), x = L[0], own1 = pairs(raw).filter((y) => y.t);
    if (!x) return LATER.test(T) && T.trim().split(' ').length < 6 ? { t: 'Хорошо. Когда узнаете цену, напишите, и я добавлю.', c: [] } : null;
    if (L.length > 1 || (own1.length && !same1(own1[0].t, m[1])) || / (?:гост|человек|бюджет)/.test(T)) return null;
    return ownPut([{ t: m[1] === ROAD ? ROAD : cap(nomi(low(m[1]))), sum: x.big || x.v > 300 ? x.sum : x.v * 1000 }]);
  }
  const same1 = (a, b) => { const p = roots(a), r = roots(b); return p.some((x) => r.includes(x)) || (isRoad(a) && isRoad(b)); };
  function ownSay(T, raw, w, q, n, few) {
    if (/ (?:задач[а-я]*|напомни[а-я]*) | (?:в|из) (?:[а-я]+ )?(?:программ|тайминг|расписани)[а-я]* /.test(T) || (/ (?:напиш|написа|спрос|переда(?:й|ть)|уточн|сообщ|скажи|попрос)/.test(T) && !INOWN.test(T))) return null;
    const R = EV.ownList(), K = OWN.filter(([re]) => re.test(T)), inOwn = INOWN.test(T), road = ROADW.test(T) && !w, cutV = / (?:убер[а-я]*|убрать|убираем|удал[а-я]*|вычеркн[а-я]*|исключ[а-я]*|сотри|стереть|выкин[а-я]*|очист[а-я]*|отмени[а-я]*|без|не (?:нужн[а-я]*|нужен|надо|буд(?:ет|ем|у)|покупа[а-я]*|бер[а-я]*)) /.test(T);
    /* в словах остался ещё и подрядчик: это подбор. «Аренда машины» и «фотокнига» сюда не относятся */
    const rest = whatIs(K.reduce((t, [re]) => t.replace(re, ' '), T.replace(TOWHOM, ' ')).replace(/ (?:аренд|прокат)[а-я]* /g, ' ')), gift = n && new RegExp(` (?:подар(?:ок|ки)|чаевы[а-я]*|преми[а-я]*|цвет[а-я]*|букет[а-я]*)(?: [а-я]+)?${n.re.source}`).test(T), pick = !inOwn && !/ подар(?:им|ю|ит|ят) /.test(T) && (!!rest || (!!n && !gift)), ask = / (?:сколько|какой|какая|какую|какие|почем|что|есть ли) /.test(T), L = pairs(raw), sum = L.reduce((a, x) => a + x.sum, 0);
    const add = ADDV.test(T) || inOwn, mine = / (?:сво[а-я]+|мои|моих|наши|наших|личн[а-я]*) (?:[а-я]+ )?(?:расход|трат)[а-я]* | (?:расход[а-я]*|трат[а-я]*) (?:[а-я]+ )?(?:я|мы|сам[аи]?) |^ (?:(?:все|покажи|покажите|открой|откройте|дай|где|общие|список|а|и) )*(?:расход|трат|затрат)[а-я]*(?: (?:мои|наши|свои))? $|^ (?:(?:хочу|хотим|можно|надо|нужно|давай|мне|нам) )*(?:добав|запи[шс]|внес|впи[шс])[а-я]* (?:(?:еще|один|новы[йе]|сво[йи]|наши?) )*расход(?:ы|ов|а)? $/.test(T), hit = !pick && rowIn(T);
    if (!sum && (mine || (inOwn && !K.length && !road)) && !pick) {
      if (/ (?:что такое|что значит|зачем|для чего) /.test(T)) return { t: 'Это то, что вы покупаете сами: платье, кольца, дорога для гостей. Напишите название и сумму, и я добавлю их в смету.', c: [] };
      if (cutV && !hit) return R.length ? (/ (?:все|всё|мои|свои|моих|своих|наши) /.test(T) ? ownCut([...R]) : { t: `Такого расхода в смете нет. Сейчас там: ${ownTxt(R)}.`, c: [] }) : { t: 'Своих расходов в смете нет.', c: [] };
      if (!cutV && !hit) {
        if (ADDV.test(T) && !q) { const t = title(raw); if (t) return ownAsk(t); setTimeout(() => ACT.ownNew({ dataset: {} }), 250); return { t: 'Впишите название и сумму.', c: [] }; }
        if (!R.length) return { t: 'Своих расходов пока нет. Напишите, что это и сколько стоит: «платье 80 000».', c: [] };
        if (/ (?:покажи|покажите|открой|откройте|измени|изменить|исправь|поменяй|править|поправить) /.test(T)) { setTimeout(() => EV.ownOpen(), 250); return { t: `Свои расходы: ${ownTxt(R)}.`, c: [] }; }
        return { t: `Свои расходы: ${ownTxt(R)}.${R.length > 1 ? ` Вместе ${money(EV.ownSum())}.` : ''}`, c: [] };
      }
    }
    /* «фотограф 70 000» значит «до 70 000» */
    if (pick && w && !n && !q && !add && !cutV && L.length === 1 && few < 5 && alien(T).every((x) => whatIs(` ${x} `) === w)) {
      const k = keyOf(w), x = S.sentAt && EV.inSum(k) && pickOf(k); if (!S.sentAt) return EV.doNow(() => reply(`${L[0].t} до ${sum} рублей`));
      if (x && EV.withPick(k, x.id) <= sum) return { t: `${cap(roleNm(cardOf(`${k}/${x.id}`)))} и так укладывается: ${money(EV.withPick(k, x.id))}.`, c: [] };
    }
    if (pick) return null;
    /* «замени автобус на такси 25 тысяч», «поменяй платье на 95 000», «серьги вместо колец 40 000»: строка та же, меняются название и сумма */
    const sv = /([а-яё]+)\s+вместо\s+([а-яё]+)\s+(.*\d.*)$/i.exec(raw), sw = !q && sum && (sv ? [0, sv[2], `${sv[1]} ${sv[3]}`] : /(?:замен|поменя|смен|измен|исправ)[а-яё]*\s+(.+?)\s+на\s+(.+)$/i.exec(raw) || /вместо\s+([а-яё]+)\s+(.+)$/i.exec(raw));
    if (sw) { const x = rowIn(sw[1]), to = pairs(sw[2]), y = to.length === 1 && (to[0].t ? to[0] : x && { t: x.t, sum: to[0].sum }); if (y) return ownPut([{ ...y, t: isRoad(sw[1]) && isRoad(y.t) ? (x || { t: ROAD }).t : y.t, x }]); }
    /* убрать: «платье не нужно», «убери кольца» */
    if (cutV && !sum && (hit || ((K.some((x) => !x[2]) || road) && (inOwn || / (?:убер|убрать|удал|вычеркн|выкин|не нуж|не надо|без )/.test(T))))) { if (hit) return q ? { t: `Тогда итог станет ${money(EV.total() - hit.sum)}.`, c: [`Убери ${title(hit.t) === ROAD ? 'дорогу для гостей' : `из расходов: ${low(hit.t)}`}`] } : ownCut([hit]); return { t: road ? 'Дороги для гостей в смете и так нет.' : `Такого расхода в смете нет.${R.length ? ` Сейчас там: ${ownTxt(R)}.` : ''}`, c: [] }; }
    if (/ бюджет/.test(T) && !(ADDV.test(T) && K.length)) return null;
    if (!sum) {
      if (road) return null;
      if (hit && (ask || q)) return { t: `${cap(hit.t)} в ваших расходах: ${money(hit.sum)}.`, c: [] };
      const x = K.find((y) => !y[2]); if (!x && !(K.length && ADDV.test(T) && !q)) return null;
      const t = title(raw), nm = x ? cap(x[1]) : '', task = x ? [`Добавь задачу выбрать ${x[1]}`] : [];
      if (ADDV.test(T) && !(q && ask)) { if (K[0][1] === 'торт' || (hit && !/ (?:еще|второ[а-я]*|друго[а-я]*) /.test(T))) return hit ? { t: `Уже в смете: ${ownTxt([hit])}.`, c: [] } : null; return few < 9 && t ? ownAsk(t) : null; }
      if (q && ask) return / сто[ия]/.test(T) || / почем /.test(T) || / (?:подбер|подбира|найд|помож)/.test(T) ? { t: `${nm} мы не подбираем, поэтому цену не подскажу. ${SAYSUM}`, c: task } : null;
      if (x && !q && few < 8 && / (?:купил[аи]?|куплен[аоы]?|заказал[аи]?|нашл[аи]|нашел|выбрал[аи]?|уже есть) /.test(T)) return { t: `Отлично. Чтобы учесть ${x[1]} в смете, назовите сумму.`, c: [] };
      if (few > 3 && !/ (?:хочу|хотим|нуж[а-я]*|найди|найдите|подбери|подберите|ищу|ищем|купить|заказать) /.test(T)) return null;
      return { t: `${nm} мы не подбираем. ${SAYSUM}`, c: task };
    }
    const to = L.filter((x) => x.t);
    /* сумма без названия: «добавь 50 тысяч» это к бюджету, «запиши расход 17 000» спрашиваем, на что */
    if (!to.length) { if (inOwn || mine || / расход/.test(T)) return { t: `На что записать ${money(sum)}?`, c: [] }; if (!add || S.sentAt || / (?:гост|человек|чел |персон)/.test(T)) return null; return T.trim().split(' ').every((x) => /^\d/.test(x) || MONEYW.test(x) || ADDV.test(` ${x} `) || FILLW.test(x)) ? EV.doNow(() => reply(`Увеличь бюджет на ${sum} рублей`)) : null; }
    /* «родители добавят 100 тысяч»: это прибавка к бюджету */
    if (!K.length && !road && !inOwn && / (?:даст|дадут|дают|добавит|добавят|подкин[а-я]*|подар(?:ит|ят|или)|помогут|поможет) /.test(T)) return q ? null : EV.doNow(() => reply(`Увеличь бюджет на ${sum} рублей`));
    const odd = !q && few < 7 && smallSum(sum) && L.length === to.length && alien(T).length > 0 && T.trim().split(' ').every((x) => !BUDW.test(x));
    if (!add && !K.length && !road && !odd && !(hit && to.length === 1 && same(to[0].t))) return null;
    if (K.length === 1 && K[0][1] === 'торт' && !inOwn && EV.inSum('catering') && ((EV.est().sections.find((x) => x.id === 'catering') || {}).rows || []).some((x) => /^Торт/.test(x.who))) return EV.progOn() && /(?:^|\s)\d{1,2}:\d\d(?!\d)/.test(raw) ? null : { t: 'Торт входит в кейтеринг, отдельно добавлять его не нужно.', c: [] };
    if (q && / (?:если|влез[а-я]*|вместит[а-я]*|впиш[а-я]*|улож[а-я]*|хватит|потян[а-я]*|помест[а-я]*) /.test(T)) return { t: `Если добавить ${ownTxt(to)}, итог станет ${money(EV.total() + sum)}.`, c: [`Добавь ${to.map((x) => `${low(x.t)} ${money(x.sum)}`).join(', ')}`] };
    if (q && ask && !add) return null;
    if (to.length === 1 && hit && / (?:дороже|дешевле|подорожал[а-я]*|подешевел[а-я]*) (?:[а-я]+ )?на /.test(T)) to[0].by = / (?:дешевле|подешевел[а-я]*) /.test(T) ? -1 : 1;
    return ownPut(to, / (?:еще (?:одн[а-я]*|дв[а-я]*)|второ[йея]|другое|другой) /.test(T));
  }

  /* дорога для гостей: перевозчиков мы не подбираем и цену не придумываем. Говорим, как далеко площадка, а сумму человек называет сам */
  const TOGO = / (?:добер|добир|добра|доед|доезж|доех|приед|приех|приезж|достав|довез|довоз|привез|отвез|отвоз|повез|везет|развез|развоз|уед|уех|уезж|поед|едут|едем|ехать)[а-я]* /, ALLG = / (?:гост(?:и|ей|ям)|все|всех|всем|люд(?:и|ей|ям)|родственник[а-я]*|родител[а-я]*|бабушк[а-я]*|дедушк[а-я]*|пожил[а-я]*) /;
  const OURWAY = / (?:поедем|доедем|доберемся|приедем|добираемся|едем) (?:[а-я]+ )?сами $| сами (?:[а-я]+ )?(?:поедем|доедем|доберемся|приедем|добираемся|едем) $/;
  const CARRY = / (?:достав|довез|довоз|привез|отвез|отвоз|повез|развез|развоз)[а-я]* /, RIDERS = / (?:гост(?:и|ей|ям)|нас|всех|люд(?:и|ей|ям)|родственник[а-я]*|родител[а-я]*|бабушк[а-я]*|дедушк[а-я]*|пожил[а-я]*|молодожен[а-я]*|домой|домам|метро|обратно|за город) /;
  function roadSay(T, raw, w, q, n) {
    const bring = CARRY.test(T), car = ROADW.test(T) || OURWAY.test(T) || (bring && RIDERS.test(T)), g = EV.got(raw), stay = / (?:не (?:нуж|над|буд|хо[чт]|потреб)[а-я]*|без|обойд[а-я]*|сами|сам|самостоятельно|своим ходом) /.test(T), on = / (?:автобус|микроавтобус|маршрутк|трансфер|такси)[а-я]* (?:[а-я]+ )?на \d+ /.test(T);
    if (n || (w && w !== 'venue') || !(car || (!bring && TOGO.test(T) && ALLG.test(T) && !HOUR.test(T))) || (!on && (g.guests || g.dateMode || g.bmode || g.city)) || / (?:задач|напомни|напиш|написа|спрос|переда(?:й|ть)|уточн|парков|стоянк|въезд|заед|заех|разверн)/.test(T)) return null;
    const x = same(ROAD), v = !idle('venue') && EV.need('venue') && EV.ven(), way = v ? `${wayTxt(v)} ` : '', price = car && / (?:сколько|почем|цена|стоимость|сто[ия]т) /.test(T);
    if (x && / (?:замен|поменя|смени|вместо|только|обратно|исправ|измен)[а-я]* /.test(T)) return { t: `Сейчас в смете ${money(x.sum)}. ${ownAsk(ROAD).t}`, c: [] };
    if (x && stay && !q) return { t: `${ROAD} сейчас в смете: ${money(x.sum)}. Убрать её?`, c: ['Убери дорогу для гостей'] };
    if (x) return { t: car && price ? `${ROAD} в ваших расходах: ${money(x.sum)}.` : `${q ? way : ''}${ROAD} уже в смете: ${money(x.sum)}.`, c: [] };
    if (stay && !q) return { t: `Хорошо, дорогу ${OURWAY.test(T) ? '' : 'для гостей '}в смету не записываю.`, c: [] };
    if (ADDV.test(T) || / верн[а-я]* /.test(T)) return ownAsk(ROAD);
    if (!car && v && !v.out) return { t: way.trim(), c: [] };
    return { t: `${price ? '' : way}Автобус или такси вы заказываете сами${price ? ', поэтому цену не подскажу' : ''}. ${SAYSUM}`, c: [] };
  }

  /* ---------------- чего здесь нет и где это теперь ----------------
     Гостей по именам и приглашений в кабинете нет, столы двигают на схеме, предоплаты стоят среди задач, фотографии отдаёт фотограф.
     Говорим об этом прямо и ведём туда, где это есть: подрядчикам такое не передаём */
  const SEAT = / рассад[а-я]* | (?:рас|по|пере)сад(?:и|ить|ите|им) | кто (?:[а-я]+ )?где (?:[а-я]+ )?сид[а-я]* | (?:схем[ауы]?|план[а-я]{0,2}) (?:[а-я]+ ){0,2}(?:зала?|столов|столы) | (?:покажи|покажите|открой|откройте) (?:[а-я]+ )?(?:зал|столы) | (?:зал|столы) (?:покажи|покажите|открой|откройте) $| где (?:[а-я]+ )?столы $| столы где $| зал (?:[а-я]+ )?(?:3 ?[dд]|в объеме|сверху) | (?:постав|добав|передвин|подвин|сдвин|расстав|поверн|убер|убра|скольк|как(?:ие|ой|им|ими)|кругл|длинн)[а-я]* (?:[а-я]+ ){0,3}стол(?:а|ы|ов|ик|ики|иков|ом|ами)? /;
  const NOSEAT = / (?:сладк|фуршетн|десертн|детск|шведск|украс|укра[шс]|цвет|сервир|скатер|текстил|декор|оформ|накр)[а-я]* | (?:сто[ия]т|стоить|цена) /;
  const INVW = / (?:приглашени|пригласительн)[а-я]* /, INVT = 'Напиши текст приглашения';
  const CALLG = / (?:напиш|написа|напомн|сообщ|предупред|позв|позов|созва|созов|обзвон|пригла[сш]|разошл|разосл|отправ|оповест)[а-я]* (?:[а-я]+ ){0,2}(?:гост(?:ям|ей|и)|друз(?:ей|ьям)|родственник(?:ам|ов)|родн(?:ым|ых)) | (?:гостям|друзьям) (?:[а-я]+ ){0,2}(?:напиш|напомн|сообщ|разошл|отправ)[а-я]* | сайт[а-я]* (?:[а-я]+ ){0,2}(?:свадьб|гост|приглаш|мероприят|праздник)[а-я]* /;
  const COMEQ = / (?:кто|все|всё) (?:[а-я]+ ){0,3}(?:не )?(?:прид[а-я]*|приед[а-я]*|подтверд[а-я]*|ответил[а-я]*|соглас[а-я]*|отказал[а-я]*) | гост(?:и|ей|ям) (?:[а-я]+ ){0,2}(?:подтверд|ответ|соглас|отказ)[а-я]* | ответ(?:ы|ов|ам)? (?:[а-я]+ )?гостей /;
  const PICS = / (?:фото|фотографи[а-я]*|снимк[а-я]*) (?:с|со) (?:[а-я]+ )?(?:свадьбы|мероприятия|праздника|корпоратива|юбилея) | (?:фото)?альбом[а-я]* | скача[а-я]* (?:[а-я]+ )?(?:фото|фотографии|снимки) /;
  const DAYQ = / (?:что|как) (?:(?:там|у|нас|все|будет|происходит|произойдет|проходит|пройдет) ){0,4}в день (?:свадьбы|мероприятия|праздника) | (?:открой|откройте|покажи|покажите) (?:[а-я]+ )?(?:день|дня) (?:свадьбы|мероприятия|праздника) /;
  const ASKQ = / (?:какие|какой|что|чего|чем) (?:[а-я]+ ){0,3}(?:спросить|спрашивать|уточнить|уточнять|обсудить|задать) | вопрос(?:ы|ов) (?:[а-я]+ )?(?:для|к|ко) /;
  const ASKT = { venue: 'что входит в аренду, до какого часа можно праздновать и сколько стоит продление', catering: 'что входит в цену на гостя, сколько будет официантов и можно ли попробовать меню', decor: 'что входит в цену, кто привозит и убирает декор и когда будет эскиз', tech: 'что входит в цену, кто настраивает звук и свет и останется ли техник на весь вечер', agency: 'что входит в процент, кто будет вести ваше мероприятие и как согласуют изменения в смете' };
  /* «выбери за нас», «на твой вкус», «кого бы ты взял?»: советуем раздел, о котором речь, а если он не назван, лучшие уже в смете */
  const YOURS = / (?:(?:выбери|реши|определи|подбери)(?:те)? (?:[а-я]+ ){0,2}(?:сами?|за (?:нас|меня)|лучш[а-я]*)|сами? (?:выбери|реши|определи|подбери)(?:те)?|на (?:твой|ваш|твое|ваше) (?:вкус|выбор|усмотрение)|доверя(?:ю|ем)(?:сь|ся)? (?:тебе|вам|(?:твоему|вашему) вкусу)|полага(?:юсь|емся) на (?:тебя|вас)) | кого (?:ты |вы )?(?:посовет|порекоменд)[а-я]* $| (?:кого|что|какой|какие|какую) (?:(?:вариант[а-я]*|из|них|бы) )*(?:(?:ты|вы) (?:бы )?(?:выбрал|взял)|(?:выбрал|взял)[аи]? бы (?:ты|вы))[аи]? $| (?:кто|какой|какие) (?:(?:вариант[а-я]*|из|них) )*(?:лучший|лучшие|лучше)(?: всех| всего)? $/;
  const WANTS = /^ (?:(?:а|и|ну|еще|мне|нам|тоже|очень) )*(?:нуж(?:ен|на|но|ны)|хо(?:чу|тим|чется)|ищ(?:у|ем)|надо|(?:пригласи|позови)(?:те|м)?) (?:хорош[а-я]* )?[а-я]+ $/;
  /* «кто за всё отвечает», «кто будет на площадке в сам день», «с кем общаться», «кто им напишет»: выбранное агентство, иначе Брифик, а в сам день координатор */
  const OVERALL = '(?:(?:за |с |на |в )?(?:все(?:м|ми|х)?|всю|их|подрядчик[а-я]*|срок[а-я]*|врем[а-я]*|порядк[а-я]*|организаци[а-я]*|подготовк[а-я]*|процесс[а-я]*|площадке|месте|там|вопрос[а-я]*|проблем[а-я]*|это|этим|свадьб[а-я]*|праздник[а-я]*|мероприяти[а-я]*|(?:сам(?:ый|ом)? |этот |наш )?(?:день|дне)(?: свадьбы| праздника| мероприятия)?) )';
  const BOSS = new RegExp(`^ (?:(?:а|и|ну|тогда) )*кто (?:(?:у нас|тут|здесь|будет) |${OVERALL})*(?:(?:контролир|координир|управля|руковод|след|прослед|провер|встре[тч]|реша|реши|разрул)[а-я]* |главный |отвеча[а-я]* |(?=(?:на площадке|на месте|там) ))${OVERALL}*$`);
  const TOWHO = /^ (?:(?:а|и|ну|так) )*(?:с кем|к кому|кому) (?:(?:нам|мне|теперь|потом|тогда|дальше|лучше|можно|надо|нужно) )*(?:общаться|связ[а-я]+|обра[щт][а-я]+|говорить|разговаривать|договариваться|созваниваться|переписываться|писать|(?:по)?звонить(?= .*(?:день|дне) ))(?: (?:(?:по|если|с|со|в|во|о|об|насчет) .*|теперь|потом|дальше))? $/;
  const WHOPEN = /^ (?:(?:а|и|ну) )*кто (?:(?:им|это|будет|теперь|всем|с ними|потом) )*(?:пишет|напишет|писать|звонит|позвонит|договарива[а-я]*|договорится|общается|связывается|свяжется|спросит|спрашивает)(?: (?:с |со )?(?:им|ними|всем|всеми|подрядчик[а-я]*))* $/;
  const ONDAY = / (?:площадке|месте|там|день|дне|врем[а-я]*|встре[тч][а-я]*|провер[а-я]*|разрул[а-я]*|вопрос[а-я]*|проблем[а-я]*) /;
  const theDay = () => (EV.inSum('coord') ? { t: `В день ${P().w.gen} всем управляет координатор, ${EV.getOf('coord', EV.pickedIn('coord')).name}: встречает подрядчиков и следит за временем.`, c: [] } : { t: 'Для этого есть координатор: встречает подрядчиков, следит за временем и решает всё, что идёт не по плану. Сейчас его в смете нет.', c: ['Добавь координатора'] });
  function bossSay() {
    const G = EV.agNow(); if (G) return agRun(G);
    return { t: ['Вы выбираете, остальное делаю я: пишу подрядчикам, слежу за сроками и веду план.', EV.inSum('coord') ? theDay().t : ''].filter(Boolean), c: S.sentAt || EV.howOf() === 'self' ? [] : ['Сколько возьмёт агентство?'] };
  }
  function whoDoes(T) {
    const G = EV.agNow(), one = sole(), day = ONDAY.test(T); if (S.past || (one && day)) return null;
    if (/^ (?:а )?(?:вы|ты) (?:(?:все|это|всем|сами|сам) )+(?:с?дела[а-я]*|организу[а-я]*|займ[а-я]*)(?: (?:все|это|всем|сами|сам))* $/.test(T)) return bossSay();
    if (BOSS.test(T) && !/ кто (?:будет )?отвеча[а-я]* $/.test(T)) return !G && day ? theDay() : bossSay();
    if (TOWHO.test(T) || (G && / кому (?:[а-я]+ )?(?:по)?звон[а-я]* /.test(T))) return G ? { t: `${/ кому /.test(T) ? 'Агентству' : 'С агентством'} «${G.name}»: с подрядчиками общается оно.`, c: ['Напиши агентству'] } : day ? theDay() : { t: `С ${one ? 'подрядчиком' : 'подрядчиками'} переписка идёт в «Сообщениях». Если нужно что-то поменять, напишите мне.`, c: [] };
    if (WHOPEN.test(T)) return G ? { t: `Подрядчикам пишет ${agTo(G)}, самим ничего делать не нужно.`, c: ['Напиши агентству'] } : S.sentAt ? { t: `${one ? 'Уже написали, ответ приходит' : 'Им уже написали, ответы приходят'} в «Сообщения».`, c: [] } : { t: `Напишу я, когда попросите: спрошу ${one ? '' : 'каждого '}про дату и цену. Или напишите сами с карточки подрядчика.`, c: one || !unasked().length ? [] : [ASKFREE] };
    return null;
  }
  /* те же вопросы другими словами */
  const SAME = [
    [/ кто (?:из них )?(?:за )?что (?:[а-я]+ )?(?:дела|отвеча)[а-я]* $/, 'Кто в команде'],
    [/ (?:цена|стоимость) не ?(?:важна|главное|имеет значения) | не ?важно (?:[а-я]+ )?(?:сколько|цена) | сколько (?:[а-я]+ )?сто[ия]т не ?важно /, 'Без бюджета'],
    [/^ (?:(?:а|и|ну|так) )*(?:что|а|и) (?:(?:я|мы|мне|нам|нас|теперь|самому|самой|самим|сами|остается|осталось) )+(?:(?:должен|должна|должны|надо|нужно|будем|буду) )?(?:что )?(?:дела(?:ть|ем|ю)|остается)(?: (?:самому|самой|самим|теперь))? $|^ (?:а )?что (?:остается|осталось) (?:нам|мне)(?: делать)? $/, 'Что дальше?'],
    [/^ (?:(?:а|и|ну|так) )*(?:что|какие (?:дела|задачи)) (?:[а-я]+ ){0,3}(?:не ?сдела(?:но|ли)|не ?готово|не успели|остались) $/, 'Что дальше?'],
    [/^ (?:(?:а|и|ну|так) )*(?:что (?:[а-я]+ ){0,2}(?:просрочено|срочно(?:е|го)?|горит|в плане)|(?:ближайш|срочн|просроченн)[а-я]* (?:дел[ао]|задач[аи])|сколько (?:[а-я]+ ){0,2}(?:дел|задач)(?: осталось)?|(?:что (?:[а-я]+ ){0,2}(?:делать|сделать|успеть|нужно|надо|должны|закрыть)|какие (?:дела|задачи)) (?:[а-я]+ ){0,3}(?:до|к|в|на) (?:[а-я]+ )?(?:нового года|(?:январ|феврал|март|апрел|ма[йея]|июн|июл|август|сентябр|октябр|ноябр|декабр)[а-я]*|недел[а-я]*)|что (?:[а-я]+ ){0,2}(?:сделать|делать|успеть) (?:сегодня|завтра)) $/, 'Какие задачи'],
    [/ (?:что|за что|чего) (?:[а-я]+ ){0,3}(?:\d+ )?процент[а-я]* $/, 'Что делает агентство?'],
    [/ кто (?:[а-я]+ ){0,2}(?:плат|оплач|заплат|рассчит)[а-я]* | (?:надо|нужно|пора) (?:ли )?(?:[а-я]+ )?(?:плат|оплач|заплат)[а-я]* | (?:как|когда) (?:[а-я]+ )?рассчит[а-я]*с[яь] /, 'Когда платить?'],
    [/^ календарь $/, 'Какая у нас дата?'], [/ какая дата (?:[а-я]+ )?лучше $/, 'Какой день лучше?'],
    [/ (?:переда|внес|отда|заплат|оплат)[а-я]* (?:[а-я]+ )?предоплат[а-я]* /, 'Когда предоплата?'], [/^ (?:покажи|открой|где) (?:[а-я]+ )?документы $/, 'Где договоры?'],
    [/^ (?:а |и )?какие (?:у (?:нас|меня) |сейчас |есть )*(?:расход|трат|затрат)[а-я]* $/, 'На что уходят деньги?'],
    [/^ (?:(?:по|под|пере)?считай)(?:те)?(?: (?:все|смету|итог|сумму))* $/, 'Сколько всего?'], [/^ (?:все |ну )*хватит(?: пока| уже)? $/, 'Понятно'],
  ];
  function yoursSay(T, k, n) {
    if (k && !n && RN[k] && WANTS.test(T)) { if (EV.inSum(k)) return whoIs(k); if (/ (?:приглас|позов)/.test(T)) return none(k); }
    const who1 = !n && whoDoes(T); if (who1) return who1;
    const same1 = !n && SAME.find(([re]) => re.test(T)); if (same1) return EV.itemAnswer(same1[1], null) || EV.answer(same1[1]);
    if (!n && !k && /^ (?:а |и )?(?:какие|что) (?:еще|потом|дальше) (?:[а-я]+ )*(?:расход[а-я]*|трат[а-я]*|затрат[а-я]*|купить|покупать|оплатить|оплачивать)(?: будут)? $/.test(T)) return { t: 'Сверх сметы обычно бывают платье, кольца и дорога для гостей. Напишите название и сумму, и я добавлю их в смету.', c: [] };
    if (!n && !k && /^ (?:а )?кого (?:можно |лучше )?(?:по|за|с)менять $/.test(T)) { const r = EV.answer('Кто в команде'); return { ...r, t: [...[].concat(r.t), 'Скажите, кого поменять.'], c: [] }; }
    if (!n && !k && / (?:не ?видно|не вижу|где) (?:посмотреть |написаны |указаны )?цен[ыау]? $/.test(T)) return { t: `Цена стоит на каждой карточке в «Смете». Итог сейчас ${money(EV.total())}.`, c: [] };
    if (!n && / (?:готовить|готовим|приготовим|наготовим) (?:[а-я]+ ){0,2}сами | сами (?:[а-я]+ ){0,2}(?:готовить|готовим|приготовим|наготовим) /.test(T)) return / не /.test(T) ? (EV.inSum('catering') ? whoIs('catering') : none('catering')) : EV.answer('У нас свой кейтеринг');
    /* после отправки «покажи фото» и «покажи ведущего» открывают страницу того, кто в смете, а не окно замены */
    if (S.sentAt) {
      const one = k && RN[k] && /^ (?:(?:а|и|ну) )*(?:покажи|покажите|открой|откройте) (?:(?:мне|нам|нашего|нашу|наш|наше) )*([a-zа-я]+) $/.exec(T), many = one && one[1] !== RN[k].acc && /(?:[оеё]в|их|ки|ги|ы|меню|еду|блюда)$/.test(one[1]);
      const pics = !n && / (?:фото|фотки|фотографии|снимки) /.test(T) && T.trim().split(' ').every((x) => /^(?:а|и|все|всю|его|ее|мне|нам|еще|покажи|покажите|открой|посмотреть|где|фото|фотки|фотографии|снимки)$/.test(x));
      const s = pics ? 'photo' : one && !many ? k : '', v = s && EV.inSum(s) && EV.vendorOf(s); if (v) return { t: `Открыл страницу: ${EV.nx(EV.nm(v))}.`, go: `item/${v.key}`, c: [] };
      if (s && EV.inSum(s)) return whoIs(s);
    }
    if (!n && !k && / не (?:решай|выбирай)(?:те)? (?:[а-я]+ ){0,2}за (?:нас|меня) |^ (?:(?:нет|мы|я|давай|лучше|потом|все) )*сами? (?:(?:все|потом) )*(?:выбер(?:ем|у)|реш(?:им|у)) $/.test(T)) return { t: 'Хорошо, выбираете вы. Итог в смете сразу пересчитается.', c: [] };
    if (!n && !k && (/ (?:выбери|реши|определи|подбери|посоветуй|порекомендуй|предложи)(?:те)? (?:[а-я]+ ){0,3}(?:дат[ауы]|день) /.test(T) || (S.sentAt && / как(?:ой день|ую дату) (?:[а-я]+ )?(?:лучше|выбрать) $/.test(T)))) return EV.answer(S.sentAt ? 'Перенеси дату' : 'Какую дату выбрать?');
    if (n || !YOURS.test(T) || / (?:не|агентств[а-я]*) /.test(T)) return null;
    const one = k || (sole() ? sole().key.split('/')[0] : ''); if (one && RN[one]) { const t = `Посоветуй ${RN[one].acc}`; return EV.itemAnswer(t, null, '') || EV.answer(t); }
    if (EV.listOn()) return EV.itemAnswer('Кого посоветуешь?', null, '');
    const r = EV.answer('Что дальше?'); return { ...r, t: ['В смете уже те, кто лучше всего подходит под ваш запрос и бюджет.', ...[].concat(r.t)] };
  }
  function goneSay(T, raw, w, q, n, few) {
    const p = P(), G = EV.headsTxt() ? S.brief.guests : 0, ours = !n && !w && !ALLW.test(T), inv = INVW.test(T);
    const map = !n && EV.hallFits() && / схем[ауы] /.test(T), here = EV.hash() === 'plan/hall', told = map && / (?:отправил|отправлен|послал|получил|видел|ушл)[а-я]* /.test(T);
    if (told && EV.hallSent()) return { t: 'Схема зала уже в переписке с площадкой.', c: ['Напиши площадке'] };
    if (told || (map && / (?:отправ|пришл|перешл|скинь|скин|переда|покаж)[а-я]* /.test(T) && w === 'venue')) return { t: `${told ? 'Схему зала площадке ещё не отправляли. ' : ''}${here ? 'Под схемой' : 'Открыл схему зала, под ней'} есть кнопка «Отправить площадке».`, go: 'plan/hall', c: [] };
    if (!n && SEAT.test(T) && !NOSEAT.test(T)) return EV.hallFits() ? { t: `${here ? 'Схема перед вами' : 'Открыл схему зала'}: столы можно двигать, добавлять и убирать.${/ (?:когда|пора|до какого|срок[а-я]*|за сколько) /.test(T) && EV.dueBy('seats') ? ` Проверить её лучше ${EV.dueBy('seats')}.` : ''}`, go: 'plan/hall', c: [] } : { t: `Рассадку обсудите с площадкой: здесь вы подбираете только ${EV.partsTxt(EV.asked(), 2)}.`, c: [] };
    if (inv && / (?:текст[а-я]*|напиш[а-я]*|написать|придума[а-я]*|состав[а-я]*|сочин[а-я]*) /.test(T)) return EV.exactDate() ? { t: [EV.planAnswer('текст приглашения', null).t[0], EV.need('venue') && !EV.pickedIn('venue') && 'Место и время проверьте, когда выберете площадку.'], c: [] } : { t: `Для приглашения нужна точная дата. Какого числа ${low(p.w.nom)}?`, c: [] };
    if ((inv && !w) || (ours && (CALLG.test(T) || (/ (?:когда|за сколько|пора) /.test(T) && / (?:звать|зовут|созывать) /.test(T))) && !EV.got(raw).guests)) {
      const by = / (?:когда|за сколько|пора|до какого|срок[а-я]*) /.test(T) && EV.dueBy('invite');
      return { t: by ? `Приглашения лучше отправить ${by}, этот срок стоит в плане. Гостей вы зовёте сами, а текст могу написать я.` : 'Гостей вы зовёте сами: отсюда им ничего не приходит. Могу написать текст приглашения.', c: [INVT] };
    }
    if (ours && / (?:списо?к[а-я]* (?:[а-я]+ )?гост[а-я]*|гост[а-я]* (?:[а-я]+ )?списк[а-я]*|имена (?:[а-я]+ )?гостей) /.test(T)) return { t: G ? `Имена гостей здесь не нужны, достаточно числа. Сейчас их ${G}.` : 'Гостей здесь вести не нужно: на цены в вашей смете они не влияют.', c: [] };
    const one = ours && / (добав|впиш|внес|запиш|убер|убра|вычеркн|удал)[а-я]* (?:[а-я]+ )?(?:гостя|гостью) /.exec(T);
    if (one && G) return EV.answer(`гостей будет ${G + (/^(?:уб|вы|уд)/.test(one[1]) ? -1 : 1)}`);
    if (ours && !HOUR.test(T) && COMEQ.test(T) && (/ гост/.test(T) || (few < 4 && / прид[а-я]* /.test(T)))) return { t: `Ответы гостей собираете вы сами. ${G ? 'Когда число изменится, напишите мне, и я пересчитаю смету.' : 'На цены в вашей смете они не влияют.'}`, c: [] };
    if (/ меню (?:для )?(?:[а-я]+ )?гост(?:ей|ям) | кто что (?:ест|выбрал[аи]?|заказал[аи]?) /.test(T)) return EV.doNow(() => reply('какое будет меню'));
    if (ours && / (?:оплаты|оплатам?|оплат|платежи|платежей|платежам|предоплаты|предоплат) /.test(T) && / (?:где|покаж[а-я]*|откр[а-я]*|график[а-я]*|календар[а-я]*|список|раздел|вкладк[а-я]*|все|какие) /.test(T)) return { t: 'Предоплаты стоят в плане среди задач, каждая со своим сроком.', go: 'plan', c: [] };
    if (ours && DAYQ.test(T)) return EV.progAsk();
    if (PICS.test(T) && !n) return EV.doNow(() => reply('когда будут готовы фотографии'));
    if (ASKQ.test(T) && !/ (?:передать|ответ[а-я]*|нам|мне|вам) /.test(T)) {
      const it = EV.cur() === 'item' && EV.args(), k = n ? n.k : w && w !== 'concept' ? keyOf(w) : it ? it[0] : '';
      return { t: `Спросите, ${ASKT[k] || 'что входит в цену, сколько стоит лишний час и кто заменит, если что-то случится'}.`, c: !it && k && RN[k] && EV.need(k) && EV.vendorOf(k) ? [`Написать ${RN[k].dat}`] : [] };
    }
    return null;
  }

  /* ---------------- сам сервис: профиль, корзина, каталог, переписка ----------------
     Аккаунт и корзину меняет только сам человек: чат открывает нужное место и говорит, что там нажать */
  const PROF = [
    [/ (?:удал|стер|стир|закр|снес)[а-я]* (?:[а-я]+ ){0,2}(?:аккаунт|профил|учетк|учетн|кабинет)[а-я]* /, '«Удалить аккаунт» в самом низу'],
    [/ парол[а-я]* | устройств[а-я]* /, 'пароль и устройства в разделе «Вход и безопасность»'],
    [/ (?:приватност|конфиденциальн)[а-я]* | персональн[а-я]* данн[а-я]* /, 'это раздел «Приватность»'],
    [/ (?:уведомлени|оповещени)[а-я]* /, 'что и куда присылать, решаете в разделе «Уведомления»'],
    [/ (?:скача|выгруз|экспорт|сохран)[а-я]* (?:[а-я]+ ){0,2}(?:мои|свои|наши|все) (?:[а-я]+ )?данные /, '«Скачать мои данные» в самом низу'],
    [/ (?:выйти|выйди|выйдите|разлогин[а-я]*) (?:из|с) (?:[а-я]+ ){0,2}(?:аккаунт|профил|кабинет|сайт)[а-я]* /, 'кнопка «Выйти» в самом низу'],
    [/ (?:смен|помен|измен|обнов|исправ)[а-я]* (?:[а-я]+ ){0,2}(?:почт|имейл|email|телефон|номер|имя|фамили)[а-я]* | (?:моя|мой|новая|новый) (?:почт|имейл|email)[а-я]* | меня зовут /, 'имя, телефон и почта в самом начале'],
    [/ (?:аккаунт|профил|личн[а-я]* кабинет|настройк)[а-я]* /, 'здесь ваши данные, вход и уведомления'],
  ];
  const EVN = 'мероприяти|свадьб|праздник|корпоратив|юбиле|день рождения|дня рождения|проект|подборк', KILL = ' (?:удал|сотр|стер|стир|снес)[а-я]* ';
  /* «передумали, свадьбы не будет», «отменяем свадьбу» */
  const OVER = / (?:свадьбы|мероприятия|праздника|корпоратива|юбилея|дня рождения) (?:[а-я]+ )?не будет | не будет (?:[а-я]+ )?(?:свадьбы|мероприятия|праздника|корпоратива|юбилея|дня рождения) | (?:свадьб[ау]|мероприятие|праздник|корпоратив|юбилей|день рождения) (?:[а-я]+ ){0,2}отмен[а-я]* | отмен[а-я]* (?:[а-я]+ ){0,2}(?:свадьб[ауы]|мероприятие|праздник|корпоратив|юбилей|день рождения) /;
  const KILLE = new RegExp(`${KILL}(?:[а-я]+ ){0,2}(${EVN})[а-я]* `), KILLA = new RegExp(`${KILL}(?:[а-я]+ )?все | все ${KILL.trim()} `);
  const FOUND = / (?:найди|найдите|найти|поищи|поищите|ищи|ищите|поиск|где|кто) /, SAIDW = / (?:писал|написал|говорил|обсуждал|упоминал|спрашивал|договаривал|сказал)[а-я]* /, TALKS = / (?:переписк|сообщени|чат|диалог)[а-я]* /;
  const NOTQ = /^(?:найди|найдите|найти|поищи|поищите|ищи|ищите|искать|поиск|где|кто|что|кому|когда|мы|я|вы|они|он|она|мне|нам|нас|у|про|о|об|насчет|по|в|во|на|с|со|и|там|тот|то|это|слов[оа]|место|момент|было|был[аи]?|покажи|все|всех|всем|пожалуйста|можешь|(?:писал|написал|говорил|обсуждал|упоминал|спрашивал|договаривал|сказал|переписк|сообщени|чат|диалог|подрядчик)[а-я]*)$/;
  /* поиск по переписке: то же поле, что и в «Сообщениях», с уже набранным словом */
  const seekTalk = (y) => { EV.nav('messages'); setTimeout(() => { const f = document.getElementById('tkW'); if (!f) return; f.focus({ preventScroll: true }); f.value = y; f.dispatchEvent(new Event('input', { bubbles: true })); }, 500); };
  function siteSay(T, w, q, n, few) {
    const own1 = !n && !w;
    if (own1 && / (?:войти|зайти|вход[а-я]*|залогин[а-я]*|авториз[а-я]*|регистр[а-я]*) /.test(T) && / (?:гугл[а-я]*|google|яндекс[а-я]*|телефон[а-я]*|почт[а-я]*|аккаунт[а-я]*|компьютер[а-я]*|ноутбук[а-я]*|устройств[а-я]*|не могу) /.test(T)) return { t: `${/ (?:гугл[а-я]*|google) /.test(T) ? 'Через Google входа нет. ' : ''}Войти можно с Яндекс ID, по номеру телефона или по почте.`, c: [] };
    const at = own1 && !/\d{5}/.test(T) && PROF.find(([re]) => re.test(T)); if (at) return { t: `Открыл профиль: ${at[1]}.`, go: 'profile', c: [] };
    /* мероприятие уходит в корзину, насовсем оттуда удаляет только сам человек */
    const L = EV.events(), me = L.find((x) => x.on), kill = own1 && KILLE.exec(T);
    if (kill) {
      const any = /^(?:меро|праз|прое|подб)/.test(kill[1]), x = any ? me : L.find((y) => norm(y.name).includes(` ${kill[1].slice(0, 5)}`)); if (!x) return { t: 'Такого мероприятия в списке нет.', c: [] };
      setTimeout(() => { const r = EV.dropEvent(x.id); if (r) EV.toast('Мероприятие в\u00a0корзине', { btn: 'Вернуть', ms: 7000, onBtn: () => EV.undrop(r.id, r.on) }); }, 300);
      return { t: 'Убрал в корзину. Насовсем удалить можно только там.', c: [] };
    }
    if (own1 && me && OVER.test(T) && !/ (?:если|вдруг|верн[а-я]*|предоплат[а-я]*|аванс[а-я]*|штраф[а-я]*|неустойк[а-я]*|деньг[а-я]*|кто|как|когда|сколько|можно) /.test(T)) return { t: ['Жаль.', `Убрать «${me.name}» в корзину? Оттуда можно вернуть в любой день.`, Object.keys(S.chosen || {}).length ? 'Тех, кого вы уже выбрали, предупредите в «Сообщениях».' : ''].filter(Boolean), c: ['Удали мероприятие'] };
    if (own1 && KILLA.test(T) && few < 5) return { t: `Убрать «${me.name}» в корзину? Оттуда можно вернуть в любой день.`, c: ['Удали мероприятие'] };
    if (own1 && (/ корзин[а-я]* /.test(T) || (/ (?:верн|восстанов)[а-я]* /.test(T) && new RegExp(` (?:удаленн|${EVN})[а-я]* `).test(T) && !/ (?:как было|проект|подборк[а-я]*|деньги|денег|деньгами|(?:пред)?оплат[а-я]*|аванс[а-я]*|задат[а-я]*) /.test(T))) && !/ (?:цвет|фрукт|подароч)[а-я]* /.test(T)) { if (!EV.binned().length) return { t: 'Корзина пуста.', c: [] }; setTimeout(EV.openBin, 250); return { t: 'Открыл корзину.', c: [] }; }
    if (own1 && / (?:копи[юяи]|дубл[а-я]*|скопир[а-я]*|архив[а-я]*) /.test(T) && (few < 4 || new RegExp(` (?:${EVN})[а-я]* `).test(T)) && !/ ссылк/.test(T)) return / архив/.test(T) ? { t: 'Архива нет: прошедшие мероприятия остаются в списке вверху. Ненужное можно удалить, оно полежит в корзине.', c: [] } : { t: 'Копий у мероприятия нет: новое собирается с чистого листа.', c: ['Новое мероприятие'] };
    /* каталог живёт на главной, здесь только те, кто подходит */
    if (/ каталог[а-я]* /.test(T)) { const k = n ? n.k : w && w !== 'concept' && keyOf(w); return k && RN[k] && !/ где /.test(T) ? { t: `Открыл ${EV.allTxt(k)}: видно цену и оценку.`, go: `list/${k}`, c: [] } : { t: 'Каталог открывается в меню на главной. Здесь только те, кто подходит вам.', c: [] }; }
    /* сообщения: найти слово, скачать, пожаловаться, закрепить */
    const key = n ? `${n.k}/${n.x.id}` : w && w !== 'concept' && EV.need(keyOf(w)) && (EV.vendorOf(keyOf(w)) || {}).key, talk = key ? { go: `messages/${key}` } : { go: 'messages' }, menu = (t) => ({ t: key ? `Открыл переписку: ${t} в меню «…» справа вверху.` : `Откройте нужную переписку: ${t} в меню «…» справа вверху.`, ...talk, c: [] });
    if (/ (?:скача|выгруз|экспорт|сохран|распечат)[а-я]* /.test(T) && TALKS.test(T)) return menu('«Скачать переписку»');
    if (/ (?:пожалов[а-я]*|(?:по)?жалу(?:юсь|емся)|жалоб[а-я]*) /.test(T)) return menu('«Пожаловаться»');
    if (/ закреп[а-я]* /.test(T) && (TALKS.test(T) || few < 3 || key)) return { t: 'Закрепить можно важное сообщение: нажмите на него в переписке и выберите «Закрепить».', ...talk, c: [] };
    if (FOUND.test(T) && (TALKS.test(T) || SAIDW.test(T)) && !/ (?:мне|нам) (?:уже )?(?:на)?писал/.test(T)) {
      const y = T.trim().split(' ').filter((x) => !NOTQ.test(x)).join(' '); if (!y && / (?:поиск|поищ[а-я]*) /.test(T)) return { t: 'Открыл сообщения: поиск над списком.', fn: () => seekTalk(''), c: [] };
      if (y && !(key && few < 5 && !SAIDW.test(T))) return EV.talkFind(y) ? { t: `Открыл сообщения и нашёл там «${y}».`, fn: () => seekTalk(y), c: [] } : { t: `Про «${y}» в сообщениях ничего нет.`, c: [] };
    }
    return null;
  }

  /* ---------------- скрыть и вернуть ---------------- */
  let backHide = null;
  function hideOne(key, page) {
    const [k, id] = key.split('/'), on = EV.isOnOf(k, id); if (!EV.getOf(k, id)) return null;
    if (S.sentAt && on && (S.deals || {})[k]) return EV.answer(`Убери ${RN[k].acc}`);
    const r = EV.hideIt(k, id); if (!r) return null; if (!r.ok) return { t: 'Других вариантов пока нет, поэтому оставил как есть.', c: [] };
    backHide = r.back; return { ok: 1, t: `${r.t.replace(/^Скрыли/, 'Скрыл')}.${on && !/ Всего /.test(r.t) ? ` ${tail(r.from)}` : ''}`, c: on ? UNDO : [BACKH], ...(on ? { ch: 1, stay: 1 } : {}), ...(page ? { go: 'project' } : {}) };
  }
  /* у агентств свой раздел, и на смету он не влияет: прячем и возвращаем без пересчёта */
  const hidNm = (key) => { const a = key.startsWith('agency/') && EV.agencyList().find((x) => `agency/${x.id}` === key); return a ? `агентство «${a.name}»` : roleNm(cardOf(key)); };
  function hideAg(T, n, few) {
    const on = EV.cur() === 'agency' && (few < 3 || / агентств/.test(T)), id = n ? n.k === 'agency' && n.x.id : on && EV.args()[0], key = id ? `agency/${id}` : '', H = EV.hiddenAll().filter((x) => (key ? x === key : x.startsWith('agency/')));
    if (H.length && / верн(?:уть|и|ите) /.test(T) && (key || / агентств/.test(T))) { H.forEach((x) => EV.unhide(x)); return { t: `Вернул ${list2(H.map(hidNm))}.`, c: [], ch: 1, stay: 1 }; }
    if (key && / (?:скрой|скройте|скрыть|спрячь|спрячьте|спрятать|убери|уберите|убрать|откаж(?:ись|итесь|емся|усь)|отказ(?:аться|ываемся|ываюсь)|не (?:[а-я]+ )?(?:показывай|показывайте|предлагай|предлагайте|хо[а-я]+|нуж[а-я]*|подход[а-я]*|нрав[а-я]*)) /.test(T)) { const led = EV.settled(key); if (led) EV.unsettle('agency'); EV.hide(key); backHide = () => { EV.unhide(key); if (led) EV.settle(key); }; return { t: `Скрыл ${hidNm(key)}.${led ? ` Итог сейчас ${money(EV.total())}.` : ''}`, c: [BACKH], ch: 1, stay: 1, ...(on ? { go: 'project' } : {}) }; }
    return !n && / (?:скрой|скройте|скрыть|спрячь|спрячьте|не (?:показывай|показывайте|предлагай|предлагайте)) (?:[а-я]+ ){0,2}агентств[а-я]* /.test(T) ? EV.answer('Убери агентства') : null;
  }
  function hideBusy() {
    const on = those('busy'); if (S.sentAt && on.length) return { t: `${busyTxt(on)} Выберите замену.`, c: on.map((v) => newOf(v.id)).filter(Boolean) };
    const L = Object.keys(S.avail || {}).filter((key) => EV.avail(key).st === 'busy' && !EV.hidden(EV.hidKey(...key.split('/')))); if (!L.length) return { t: 'Занятых сейчас нет.', c: [] };
    const nm = L.map((key) => roleNm(cardOf(key))), was = EV.total(), ks = on.map((v) => v.id), p0 = on.map((v) => v.key), back = [], ok = L.map((key) => { const r = hideOne(key) || {}; if (r.ok) back.unshift(backHide); return !!r.ok; }), done = nm.filter((x, i) => ok[i]);
    if (!done.length) return { t: 'Заменить занятых пока некем, поэтому оставил как есть.', c: [] };
    backHide = () => back.forEach((f) => f()); const now = ks.map((k) => (k === 'catering' && S.b.catering.pick === 'own' ? { id: k, key: 'catering/own' } : EV.vendors().find((v) => v.id === k && !p0.includes(v.key)))).filter(Boolean).map(roleNm);
    return { t: `Скрыл: ${list2(done)}.${now.length ? ` В смете теперь ${list2(now)}. ${tail(was)}` : ''}`, c: now.length ? UNDO : [BACKH], ch: 1, stay: 1 };
  }

  /* ---------------- разбор ---------------- */
  const WH = Object.fromEntries(WHAT);
  /* о ком из сметы речь: разделы и имена */
  const inTxt = (T) => { const N = names(); return EV.vendors().filter((v) => (WH[v.id] || /$^/).test(T) || (v.id === 'music' && DJQ.test(T)) || (v.id === 'venue' && own() && WH.catering.test(T)) || N.some((n) => `${n.k}/${n.x.id}` === v.key && n.re.test(T))); };
  /* имена тех, кто в смете, заменяем разделом: «Громову» → «@host» */
  const noNm = (T) => { const on = EV.vendors().map((v) => v.key); return names().reduce((t, n) => (on.includes(`${n.k}/${n.x.id}`) && n.re.test(t) ? t.replace(n.re, ` @${n.k} `).replace(n.first || /$^/, ' ') : t), T); };
  /* кому писать из названных: «только ведущему», «всем, кроме фотографа», «фотографа не надо», «ведущему, но не фотографу» */
  const whom = (T) => {
    const on = [], out = []; let bad = 0, used = 0, run = [], prev = '';
    noNm(T).trim().split(' ').forEach((x) => {
      const L = x[0] === '@' ? [x.slice(1)] : inTxt(` ${x} `).map((v) => v.id);
      if (L.length) { if (used && !/^(?:и|ни|или)$/.test(prev)) bad = 0; (bad ? out : on).push(...L); if (!bad) run.push(...L); }
      else if (/^(?:кроме|без|исключая)$/.test(x)) { bad = /^ник(?:ого|ому)$/.test(prev) ? 0 : 1; used = 0; run = []; }
      else if (/^(?:не|нет)$/.test(x)) { used = run.length; out.push(...on.splice(on.length - used, used)); bad = 1; run = []; }
      else if (/^(?:а|но|только|лишь)$/.test(x)) { bad = used = 0; run = []; }
      else if (!/^(?:и|ни|или|пока|уже|тоже|точно|совсем|больше)$/.test(x)) run = [];
      prev = x;
    });
    if (!on.length && !out.length) return null;
    const named = on.length && !/ (?:всем|всех|остальн[а-я]*|каждому) /.test(T) ? 1 : 0;
    return Object.assign((id) => (named ? on.includes(id) : !out.includes(id)), { named, out });
  };
  const ASKV = / (?:узна[а-я]*|выясни[а-я]*|спрос[а-я]*|спраш[а-я]*|уточни[а-я]*|провер[а-я]*|запрос[а-я]*|запраш[а-я]*|напиш[а-я]*|написать|пиши|пишите|свяж[а-я]*|связаться|обзвон[а-я]*|опрос[а-я]*|отправ[а-я]*|отошл[а-я]*|разошл[а-я]*|разослать|рассыл[а-я]*|пошли|пошлите) /, DAYW = / (?:свобод[а-я]*|занят[а-я]*|доступн[а-я]*|доступен|дат[ауые]|датам|день|дни|число|числа|может|могут|сможет|смогут) /;
  const FREEW = / (?:свобод(?:ен|на|но|ны|ные|ный|ных|ная)|доступ(?:ен|на|но|ны)|подтверд[а-я]*|откликнул[а-я]*) /, BUSYW = / (?:занят[аоы]?|отказал[а-я]*) | не (?:может|могут|сможет|смогут|свобод[а-я]+) /, ALLW = / (?:всем|всеми|всех|каждому|каждого|каждым|остальн[а-я]+|подрядчик[а-я]*|исполнител[а-я]*|команд(?:е|у|ой)) /;
  const FILLW = /^(?:а|и|ну|да|же|ка|бы|ли|то|по|в|на|о|об|у|с|со|к|до|за|от|про|насчет|для|нам|мне|мы|я|они|он|она|ты|вы|их|им|его|ее|ей|ему|ними|ним|нее|него|нами|наш|наши|нашим|наших|нашу|наша|нашего|пожалуйста|давай|давайте|можешь|можно|можете|надо|нужно|хочу|хотим|сейчас|уже|сразу|точно|правда|вообще|действительно|теперь|тогда|просто|срочно|сам|сама|сами|кроме|без|только|не|но|всем|всеми|всех|все|каждому|каждого|каждым|остальн[а-я]*|подрядчик[а-я]*|исполнител[а-я]*|команд[а-я]*|кто|кого|кому|напиш[а-я]*|напис[а-я]*|пиши[а-я]*|отправ[а-я]*|отошл[а-я]*|разошл[а-я]*|разосл[а-я]*|рассыл[а-я]*|рассылк[а-я]*|пошли[а-я]*|спрос[а-я]*|спраш[а-я]*|опрос[а-я]*|узна[а-я]*|выясни[а-я]*|уточн[а-я]*|провер[а-я]*|свяж[а-я]*|связаться|запрос[а-я]*|запраш[а-я]*|обзвон[а-я]*|сделай[а-я]*|сообщени[а-я]*|письм[а-я]*|заявк[а-я]*|заявок|доступн[а-я]*|доступен|свобод[а-я]*|занят[а-я]*|может|могут|сможет|смогут|подтверд[а-я]*|дат[ауые]?|датам|день|дня|дни|число|числа|этот|эту|этого|этом|этой|эти|это|будут|будет|есть|ответ[а-я]*|отвеча[а-я]*|молч[а-я]*|пусть|цен[а-я]*|сумм[а-я]*)$/;
  /* слова, которых мы не поняли: значит, просят передать что-то ещё */
  const extra = (T) => { const at = norm(`${EV.whenPrep()} ${EV.whenTxt()}`); return T.trim().split(' ').filter((x) => x && x[0] !== '@' && !FILLW.test(x) && !at.includes(` ${x} `) && !WHAT.some(([, re]) => re.test(` ${x} `)) && !DJQ.test(` ${x} `)); };
  const more = (T) => extra(noNm(T)).some((x) => !/^(?:лишь|пока|лучше|одному|одной|хватит|достаточно|исключая|трогай|трогайте|беспокой|беспокойте|никого|ни|нет|тоже|больше|точно)$/.test(x));
  /* речь о том же дне, что стоит в брифе, или день не назван */
  const ourDay = (raw) => { const g = EV.got(raw), b = S.brief, d = b.dateMode === 'date' && b.date ? b.date.split('-').map(Number) : null; return !g.dateMode || g.dateMode === 'none' || (d && (!g.year || g.year === d[0]) && (g.dateMode === 'month' ? g.month === d[1] - 1 : g.dateMode === 'season' && EV.SEAS[g.season].m.includes(d[1] - 1))) || (g.dateMode === b.dateMode && (g.dateMode === 'date' ? g.date === b.date : g.dateMode === 'month' ? g.month === b.month : g.season === b.season)); };
  const YESW = /^ (?:(?:да|ок|окей|хорошо|давай|давайте|конечно|ага|угу|можно|пожалуйста|ну|тогда|все|всем|всех|им|каждому|согласен|согласна|согласны|верно|отлично|пиши|пишите|напиши|напишите|написать|отправь|отправьте|отправить|отправляй|отправляйте|шли|разошли|спроси|спросите|спросить|узнай|узнайте|действуй|вперед|поехали|сразу|сейчас) )+$/, YESK = / (?:да|всем|каждому|ок|окей|хорошо|давай|давайте|конечно|ага|угу|можно|согласен|согласна|согласны|верно|отлично|пиши|пишите|напиши|напишите|написать|отправ[а-я]*|шли|разошли|спроси|спросите|спросить|узнай|узнайте|действуй|вперед|поехали) /;
  const NOW1 = /^ (?:(?:нет|не|ой|а|ну|может|быть|наверное|пожалуй|давай|давайте|все|спасибо|пока|лучше|стоп|отмена|отбой|отмени|потом|позже|попозже|рано|надо|нужно|стоит|пиши|пишите|писать|отправляй|отправляйте|отправлять|никому|ничего|им|всем|сейчас|еще|передумал|передумала|передумали|подожди|подождите|погоди|погодите|я|мы|сам|сама|сами|напишу|напишем) )+$/, NOW2 = / (?:нет|не|стоп|отмена|отбой|отмени|потом|позже|попозже|рано|передумал[аи]?|подожди|подождите|погоди|погодите|сам|сама|сами) /;
  const yes = (T) => YESW.test(T) && YESK.test(T), nope = (T) => NAY.test(T) || (NOW1.test(T) && NOW2.test(T)), NOONE = { t: 'Хорошо, никому не пишу.', c: [] };
  const HEW = / (?:он|она|его|ее|ему|ей|него|нее|нем|ней) /, HEDO = / (?:убери|уберите|поменяй|поменяйте|замени|замените|смени|покажи|покажите|открой|откройте|напиши|напишите|позвони|позвоните|расскажи|расскажите|отложи|отложите|сохрани|возьми|возьмем|берем|беру) /;
  /* о ком речь: он один в последнем ответе, подходит по роду или только что встал в смету */
  const him = (t, T = '') => {
    const low = t.toLowerCase(), at = (n) => low.indexOf((/«[^»]+»/.exec(n.x.name) || [n.x.name])[0].toLowerCase()), she = / (?:она|ее|ей|нее|ней) /.test(T);
    const L = names().filter((n) => RN[n.k] && at(n) >= 0).sort((a, b) => at(a) - at(b)), G = T ? L.filter((n) => n.k === 'venue' || !!gv(n.x, [0, 1, 0, 1]) === she) : [], key = (n) => (n ? `${n.k}/${n.x.id}` : ''), one = (l) => new Set(l.map(key)).size === 1;
    return one(L) ? key(L[0]) : one(G) ? key(G[0]) : /^(?:Теперь (?:это|площадка)|Поменял площадку|Есть ещё) /.test(t) ? key(L[0]) : '';
  };
  /* «Точно ответит ведущий. Спросить?» → «узнай», «ну спроси», «напиши ему» это согласие, а «узнай, свободен ли он» тоже о нём */
  const ASKW = /^ (?:(?:да|ну|а|ок|хорошо|давай|давайте|конечно|тогда|лучше) )*(?:узнай|узнайте|уточни|уточните|спроси|спросите|напиши|напишите|пиши|пишите|отправь|отправьте)(?: (?:(?:у )?(?:него|нее|них)|ему|ей|им|его|ее|их|это|пожалуйста|сейчас))* $/;
  const asked1 = (t) => (/ Спросить(?:,[^.!?]*)?\?$/.test(t) && S.ask && !S.ask.idle && (S.ask.key || (EV.vendorOf(S.ask.k) || {}).key)) || '';
  /* «отказались от фотографа» то же, что «убери фотографа» */
  const NOVEN = /^\s*(?:(?:а|и|ну|мы|я|тогда|решили|давай|давайте)\s+)*отка[а-яё]+\s+от\s+(?:этой\s+|нашей\s+)?площадки[\s.!]*$/i, DROPT = /^\s*(?:(?:а|и|ну|мы|я|тогда|решили)\s+)*отка(?:зались|залась|зался|зываемся|зываюсь|жемся|жусь|жись|житесь|заться)\s+от\s+(?=(?:наш[а-яё]*\s+)?(?:фотограф|видеограф|ведущ|дидже|музык|декорат|оформлен|координат))/i;
  /* «давай», «да, добавь», «убирай» после ответа с одной своей кнопкой: согласились на неё */
  const OFFER = /^(?:(?:Добавь|Напиши|Написать|Покажи|Спроси|Узнай|Без|Записаться|Перенести|Пересчитать|Выбрать|Друг(?:ой|ая|ое|ие)) |Бюджет \d)/;
  const agreed = (T) => {
    const m = !S.ask && [...S.chat].reverse().find((x) => x.w === 'b'), C0 = (m && !m.it && m.c) || [], sum = /^Бюджет \d/.test(C0[0]), C = sum ? C0.filter((x) => x !== UNDO[0]) : C0, c = C.length === 1 && OFFER.test(C[0]) ? C[0] : ''; if (!c) return '';
    const v = c.toLowerCase(), W = T.trim().split(' ').filter((x) => !/^(?:ну|тогда|и|а|пожалуйста|его|ее|их|это|так|мне|нам)$/.test(x));
    return W.length && W.every((x) => /^(?:да|давай|давайте|конечно|можно)$/.test(x) || (v.startsWith('без ') ? /^(?:убирай|убирайте|убери|уберите)$/.test(x) : sum ? /^(?:увелич(?:ь|ьте|ивай|им)|подним(?:и|ите|ай|ем)|постав(?:ь|ьте|им)|ставь|бюджет)$/.test(x) : x.length > 4 && x.slice(0, 4) === v.slice(0, 4))) ? c : '';
  };
  /* «верни как было» сразу после «Добавил видеографа…», когда подрядчикам уже написали */
  const REDO = /^ (?:(?:нет|ой|а|и|ну|лучше|не надо) )*(?:верни|верните|вернуть|отмени|отмените|отмена)(?: (?:как|было|обратно|назад|это|все))* $/;
  const added = (T) => { const m = S.sentAt && REDO.test(T) && /^Добавил ([а-яё]+)(?: на [а-яё]+)?(?::| «)/.exec(EV.saidTxt()); return m ? `Убери ${m[1]}` : ''; };
  /* кто назван в ответе. Названия в кавычках ищем целиком: «кадры» и «свет» это не студия «Кадр» и не «Свет» */
  const saidIn = (t) => { const s = norm(t), low = t.toLowerCase(); return names().filter((n) => { const q = /«[^»]+»/.exec(n.x.name); return q ? low.includes(q[0].toLowerCase()) : n.re.test(s); }); };
  /* «расскажи подробнее» после ответа, где назван один подрядчик: это о нём */
  const MORE = /^ (?:(?:а|и|ну|можно|давай|хочу|пожалуйста) )*(?:(?:расскажи|покажи|скажи)(?:те)? )?(?:(?:мне|нам|еще|чуть|немного) )*(?:(?:по)?подробнее|подробно|побольше|детали|подробности|(?:о|об|про) (?:нем|ней|них|него|нее))(?: (?:о|об|про) (?:нем|ней|них|него|нее))?(?: пожалуйста)? $/;
  const tellMore = (T) => { if (!MORE.test(T)) return ''; const L = saidIn(EV.saidTxt()), one = L.length && L.every((y) => y.x === L[0].x) && L[0]; return one ? `Расскажи про ${nameOf(one.k, one.x)}` : ''; };
  /* «бюджет», «это расход» в ответ на наш вопрос о сумме: то же, что кнопка */
  const sumPick = (T) => { const m = /(?:Что сделать с этой суммой|это новый бюджет или свой расход)\?$/.test(EV.saidTxt()) && T.trim().split(' ').length < 5 && !/ не |\d/.test(T) && [...S.chat].reverse().find((x) => x.w === 'b'), y = / бюджет/.test(T) ? /бюджет/i : / (?:расход|трат)/.test(T) ? /расход/ : 0; return (m && y && (m.c || []).find((c) => y.test(c))) || ''; };
  /* «давай подешевле» сразу после ответа об одном подрядчике: это о нём, а не о всей смете */
  const LESS = /^ (?:(?:а|и|ну|да|нет|давай|давайте|нужно|надо|нужен|нужна|хочу|хотим|хотелось|хочется|можно|есть|найди|найдите|покажи|покажите|подбери|подберите|поищи|поищите|бы|что|нибудь|то|кого|нам|мне|еще|вариант[а-я]*|пожалуйста) )*(?:подешевле|дешевле|бюджетнее|недорого|попроще)(?: (?:есть|найди|можно|бы|пожалуйста|вариант[а-я]*))* $/;
  const lessOf = (T) => { const k = LESS.test(T) && him(EV.saidTxt()).split('/')[0]; return k && RN[k] && (EV.cur() !== 'list' || EV.args()[0] === k) ? `Есть ${RN[k].nom} подешевле?` : ''; };
  /* «а она свободна», «занят» без вопросительного знака: всё равно вопрос */
  const HEFREE = /^ (?:(?:а|и|ну) )*(?:(?:он|она|они) )?(?:(?:точно|уже|еще|в этот день) )*(?:свобод(?:ен|на|ны)|занят[аы]?)(?: (?:он|она|они))?(?: (?:в этот день|тогда|сейчас|уже))? $/;
  const freeQ = (T) => { const h = HEFREE.test(T) && him(EV.saidTxt()), [k, id] = h ? h.split('/') : [], x = h && EV.getOf(k, id); return x ? `${nameOf(k, x)} ${gv(x, ['свободен', 'свободна', 'свободен', 'свободны'])}?` : ''; };
  EV.askWord = (t) => agreed(norm(t)) || sumPick(norm(t)) || added(norm(t)) || tellMore(norm(t)) || lessOf(norm(t)) || freeQ(norm(t)) || (ASKW.test(norm(t)) && asked1(EV.saidTxt()) ? 'спроси' : NOVEN.test(t) ? 'передумали насчёт площадки' : t.replace(DROPT, 'убери '));
  const INW = /^(?:есть|смет[аеуы]|проект[аеу]?|вход(?:ит|ят)|включен[аоы]?|учтен[аоы]?|добавлен[аоы]?)$/, ISIN = / (?:есть|в (?:смет[еу]|проект[е]?)|вход(?:ит|ят)|включен[аоы]?|учтен[аоы]?|добавлен[аоы]?) /, ISROLE = / (?:ведущ[а-я]*|фотограф[а-я]*|видеограф[а-я]*|координатор[а-я]*|кейтеринг[а-я]*|площадк[а-я]*|декоратор[а-я]*|оформлени[а-я]*|музык[а-я]*|диджей|dj) /;
  const dealt = (key) => { const [a, b] = EV.askKey(key).split('/'); return !!(S.sentAt && (S.deals || {})[a] && EV.isOnOf(a, b)); };
  const PLAN = /(?:^|[.!»] )(Напишу [^?]*Отправить\?)$/;
  /* ---------------- дело с датой ----------------
     «Примерка платья 12 января», «мама приедет 3 июня», «12 июня не можем»: мероприятие остаётся на своём дне, дело предлагаем
     записать в план. День мероприятия меняем, только когда речь о нём самом; об остальном спрашиваем */
  const MONW = '(?:январ|феврал|март|апрел|ма[йяе](?![а-яё])|июн|июл|август|сентябр|октябр|ноябр|декабр)[а-яё]*', WDW = '(?:понедельник|вторник|сред[уы]|четверг|пятниц[уы]|суббот[уы]|воскресень[ея])';
  const DAYCUT = new RegExp(`(^|\\s)(?:(?:до|к|на|с|в|во)\\s+)?(?:${WDW},?\\s+)?(?:\\d{1,2}(?:\\s*-?\\s*(?:го|е|ое)(?![а-яё]))?\\s*${MONW}(?:\\s+20\\d\\d(?:\\s*г(?:ода|\\.)?(?![а-яё]))?)?|\\d{1,2}[./]\\d{1,2}(?:[./]\\d{2,4})?|послезавтра|завтра|через\\s+(?:\\d+\\s+)?(?:ден|дн|недел|месяц)[а-яё]*|${WDW}|${MONW}|летом|зимой|весной|осенью)(?=[\\s,.:;!)]|$)`, 'gi'), DAY1 = new RegExp(DAYCUT.source, 'i');
  const DN = '\\d{1,2}(?:\\s*-?\\s*(?:го|е|ое)(?![а-яё]))?', ONED = `(?:${DN}(?:\\s+${MONW})?|${MONW})`, NEWD = `(?:(?:в|на)\\s+)?(?:${DN}\\s+)?${MONW}`;
  /* «с 5 июня на 12 июня», «не 5, а 12 июня», «12 июня, а не 5»: из двух дней оставляем новый */
  const FROMD = new RegExp(`(^|\\s)с\\s+${ONED}\\s+(?=на\\s+(?:${DN}\\s+)?${MONW})`, 'gi'), NOTD = new RegExp(`(^|[\\s,])не\\s+(?:(?:в|на)\\s+)?${ONED},?\\s+а\\s+(?=${NEWD})`, 'gi'), ELSED = new RegExp(`(${NEWD}),?\\s+(?:а\\s+)?не\\s+(?:(?:в|на)\\s+)?(?:(?:${DN}\\s+)?${MONW}|${DN})(?=\\s*(?:[,.!]|$))`, 'gi');
  const newDay = (s) => s.replace(FROMD, '$1').replace(NOTD, '$1').replace(ELSED, '$1');
  const DEED = / (?:встреч[аиеу]|встречаемся|созвон[а-я]*|позвонить|примерк[а-я]*|дегустац[а-я]*|пробн[а-я]+|репетиц[а-я]*|просмотр|(?:по)?смотреть (?:[а-я]+ )?(?:зал|площадку|ресторан|лофт|усадьбу|платье|костюм|кольца)|(?:при|за)ез[дж][а-я]*|(?:при|у|за|вы)ед(?:ет|ут|ем|у)|уезжа[а-я]*|(?:по)?едем|(?:при|вы|у)ле[тч][а-я]*|заселен[а-я]*|монтаж[а-я]*|застройк[а-я]*|девичник[а-я]*|мальчишник[а-я]*|помолвк[а-я]*|фотосесс[а-я]*|(?:о|за|до)платить|внести|внесем|аванс[а-я]*|предоплат[а-я]*|договор[ау]?|подписать|подписание|забрать|заберем|заберу|купить|купим|врач[а-я]*|маникюр[а-я]*|прическ[а-я]*|макияж[а-я]*|визажист[а-я]*|парикмахер[а-я]*|доставк[а-я]*|привез[а-я]*|консультац[а-я]*) /,
    /* загс и роспись бывают и самим днём свадьбы: пока точного дня нет, это он и есть */
    ZAGS = / (?:загс[а-я]*|роспис[ьи]|распис(?:ыв|ат|ал)[а-я]*|распишемся|венчан[а-я]*|регистрац[а-я]*) /,
    AWAYW = / (?:отпуск[а-я]*|командировк[а-я]*|экзамен[а-я]*|каникул[а-я]*|сесси[яию]|работаю|работаем|на работе|переезд[а-я]*|переезжаем|ремонт[а-я]*|операци[а-я]*|занят[аы]?|не в городе) /, FEAST = / (?:день рождения|юбиле[а-я]*|годовщин[а-я]*|выпускн[а-я]*|второй день|свадьба (?:у|подруг[а-я]*|друз[а-я]*|брата|сестры)) /,
    DONEW = / (?:купил[аи]?|(?:о|за)платил[аи]?|внесл[аи]|внес|подписал[аи]?|познакомил[а-я]*|встретил[а-я]*|был[аио]?|прошл[аио]|прошел|сходил[аи]?|съездил[аи]?|забрал[аи]?|заказал[аи]?|посмотрел[аи]?|обручил[а-я]*|расписал[а-я]*) /,
    CANT = / (?:не (?:подход|подойд|получ|мож|смож|смог|буд|удоб|хо[тч]|надо|нужн|вариант|ставь|выйд|успе|устра)[а-я]*|нельзя|неудобн[а-я]*|никак|отпада[а-я]*|исключ[а-я]*) | не (?:на |в |во )?(?:\d|январ|феврал|март|апрел|ма[йяе] |июн|июл|август|сентябр|октябр|ноябр|декабр|лет[оа]м? |зим|весн|осен)/,
    EVENTW = / (?:свадьб[а-я]*|банкет[а-я]*|фуршет[а-я]*|торжеств[а-я]*|праздн[а-я]*|мероприяти[а-я]*|женимся|пожениться|поженимся|замуж|корпоратив[а-я]*|юбиле[а-я]*|дат[ауые]|выездн[а-я]*) /, ABOUT = / (?:до|перед|после|накануне|на|для|к) (?:(?:наш|сам|эт)[а-я]+ )?(?:свадьб|мероприят|банкет|праздник|торжеств)[а-я]*(?= )/,
    TELLW = / (?:напиш|напис|переда[йт]|скаж|сообщ|спрос|узна|уточн|предупред|попрос)[а-я]* /, MOVEW = / (?:перенес|перенест|сдвин|передвин|отлож)[а-я]* /,
    WISHW = / (?:хочу|хотим|хотел[а-я]*|хотелось|давай|давайте|лучше|перенос[а-я]*|пусть|поставь|поставьте|ставь|измени[а-я]*|поменя[а-я]*|решил[аи]|передумал[аи]|выбрал[аи]|определил[а-я]*|договорил[а-я]*|назначил[аи]|планиру[а-я]*|можно|теперь|будет|нужн[аоы]?|надо) /,
    LOOSE = / (?:без|просто|люб[а-я]+|неважн[а-я]*|не (?:важн[а-я]*|знаем|знаю|решили|определил[а-я]*|уверен[а-я]*)|точн[а-я]+|какой нибудь|главное|примерно) /;
  const COLDW = / (?:жарко|холодно|прохладно|ветрено|сыро|слякот[а-я]*|дожд[а-я]*|снег[а-я]*|гроз[а-я]*) /, WARMW = / (?:тепло|солнечно|красиво|зелено|светло) /;
  const TOPLAN = /(?:^|\s)Записать в план: «(.+?)», (\d{1,2}\s[а-я]+)\?/, NAMEDAY = /^Назовите день, и запишу в план: «(.+)»\.$/;
  const PAIDW = / (?:(?:о|за|пред)платил[аи]?|оплачен[аоы]?|внес(?:ли|ла)?|перевел[аи]?) /;
  /* «напомни про примерку платья» → «Примерка платья» */
  const toNom = (s) => s.replace(/((?:^|\s)(?:про|об?)\s+)((?:[а-яё]+[ую]ю\s+)?)([а-яё]{4,})/i, (m, p, a, b) => p + a.replace(/ую(?=\s)/, 'ая').replace(/юю(?=\s)/, 'яя') + b.replace(/у$/, 'а').replace(/ю$/, 'я').replace(/(к|ч|плат)е$/, '$1а').replace(/ии$/, 'ия'));
  const deedT = (s) => cap(toNom(s).replace(DAYCUT, '$1').replace(/(?:^|[\s,]+)(?:и\s+)?(?:(?:запиши|добавь|внеси|поставь)(?:те)?\s+)?(?:это\s+)?в\s+план(?![а-яё])/gi, ' ').replace(/\s+/g, ' ').replace(/^[\s,.:;-]+/, '').replace(/^(?:(?:а|и|ну|у|нас|меня|мне|нам|надо|нужно|мы|я|ещё|еще|будет|запиши|запишите|добавь|добавьте|внеси|внесите|поставь|напомни|напомните|про|что|чтобы|задачу|задача)(?![а-яё])[\s,.:;-]*)+/i, '').replace(/[\s,.:;!-]+$/, ''));
  const anew = (s) => EV.itemAnswer(s, null) || EV.answer(s);
  const dayKept = () => ({ t: S.brief.dateMode === 'none' ? 'Хорошо. Назовите день или месяц, который подходит.' : `Хорошо, дата прежняя: ${EV.whenTxt()}.`, c: [] });
  /* дегустация: день выбирают в окне, и до отправки, и после. Кухню площадки пробуют там же */
  const TASTE = / (?:дегустаци[а-я]*|попробовать (?:[а-я]+ )?(?:меню|еду|блюда|кухню|закуски)) /;
  function tasteSay(T, q, n) {
    if (!EV.inSum('catering') || (n && n.k !== 'catering') || TELLW.test(T) || / (?:торт[а-я]*|начинк[а-я]*|не|прошла|была|были) /.test(T)) return null;
    const x = pickOf('catering'), free = x.tasting && `Дегустация ${P().wed ? 'для пары ' : ''}бесплатная.`, c = ['Записаться на дегустацию'];
    if (/ (?:бесплатн[а-я]*|сколько|платн[а-я]*|стоит) /.test(T)) return { t: free || `Стоимость дегустации уточню у ${own() ? 'площадки' : 'кейтеринга'}, когда запишу вас.`, c };
    if (q) return { t: `${free ? `Да. ${free}` : 'Да, дегустацию можно назначить до договора.'}`, c };
    return { t: `Выберите день дегустации.${free ? ` ${P().wed ? 'Для пары она' : 'Она'} бесплатная.` : ''}`, fn: () => ACT.visit({ dataset: { v: `catering/${x.id}` }, closest: () => null }), c: [] };
  }
  /* отказались от нашего же дня: показываем соседние, а от месяца или сезона целиком — спрашиваем другой */
  const otherDay = (day) => { if (!day || !EV.exactDate()) return { t: `${EV.exactDate() ? `Сейчас стоит ${EV.whenTxt()}. ` : ''}Назовите другой день или месяц, и я пересчитаю смету.`, c: [] }; const r = dates(); return { ...r, t: ['Давайте выберем другой день.', [].concat(r.t).pop()] }; };
  const inPlan = (t, d, now) => { const day = EV.dayShort(d); return !t || !EV.dueIn(day) ? dayKept() : now ? EV.planAnswer(`добавь задачу ${t} ${day}`, '') : { t: `Записать в план: «${t}», ${day}?`, c: ['Записать в план'] }; };
  /* «не раньше 12 июня», «12 или 13 июня», «до 15 июня»: называем подходящие дни, а не ставим первый попавшийся */
  function spanOf(T, raw, g) {
    const [y, m, d] = g.date.split('-').map(Number), two = new RegExp(`(?<!\\d)(\\d{1,2})\\s*(?:[-–—]|или|либо|и|по|до)\\s*(\\d{1,2})(?:\\s*-?\\s*го)?\\s+${MONW}`, 'i').exec(raw), one = / (не раньше|не ранее|начиная с|после|позже|позднее|не позже|не позднее|до|раньше) \d{1,2} (?:го )?[а-я]/.exec(T);
    const [a, b] = two && +two[1] < +two[2] ? [+two[1], +two[2]] : !one ? [0, 0] : /^(?:не раньше|не ранее|начиная с)$/.test(one[1]) ? [d, 31] : /^(?:после|позже|позднее)$/.test(one[1]) ? [d + 1, 31] : [1, one[1] === 'раньше' ? d - 1 : d];
    if (!b || T.replace(/ (?:не|раньше|ранее|позже|позднее|начиная|с|после|между|либо|или|по|до)(?= )/g, '').replace(ABOUT, ' ').replace(WHEN, '').trim()) return null;
    const cur = EV.exactDate() ? S.brief.date.split('-').map(Number) : [], same = cur[0] === y && cur[1] === m; if (same && cur[2] >= a && cur[2] <= b) return { t: `Дата и так подходит: ${EV.whenTxt()}.`, c: [] };
    const f = () => dates('', (x) => x >= a && x <= b && (b - a < 4 || [0, 5, 6].includes(new Date(y, m - 1, x).getDay()))), r = same ? f() : tryOn({ ...S.brief, dateMode: 'month', date: null, month: m - 1, year: y, season: null }, f);
    return r.c.length ? { ...r, t: [].concat(r.t).pop() } : { t: `В эти дни площадка ${EV.ven().short} занята.`, c: [] };
  }
  const toTxt = (g) => (g.dateMode === 'date' ? `${+g.date.slice(8)} ${EV.MGEN[g.date.slice(5, 7) - 1]}` : g.dateMode === 'month' ? low(EV.MNOM[g.month]) : EV.SEAS[g.season].nom.toLowerCase().replace(/а$/, 'у'));
  function daySay(T, raw, w, q, n, last) {
    const g = EV.got(raw), on = /^(?:date|month|season)$/.test(g.dateMode || ''), exact = g.dateMode === 'date', was = TOPLAN.exec(last), ask = NAMEDAY.exec(last), few = T.trim().split(' ').length;
    if (was && few < 5 && (yes(T) || / (?:запиши|запишите|записать|записывай|добавь|добавьте) /.test(T))) return EV.planAnswer(`добавь задачу ${was[1]} ${was[2]}`, '');
    if ((was || ask) && nope(T)) return { t: 'Хорошо.', c: [] };
    const wd = !on && WEEK.find(([re, l]) => l.length < 2 && re.test(T)), due = exact ? new Date(`${g.date}T00:00`) : wd ? new Date(+EV.T + ((wd[1][0] - EV.T.getDay() + 7) % 7 || 7) * 864e5) : EV.dueIn(raw.toLowerCase());
    if (ask && due && EV.onlyWhen(T)) return inPlan(ask[1], due, true);
    /* после «не занята ещё 12, 19 и 26 июня» достаточно числа: «19». «Давай 19-го» понятно и так: месяц тот, о котором говорим */
    const num = /^ (?:(?:а|и|ну|да|давай|давайте|лучше|пусть|можно|хотим|на|тогда|берем|подходит|будет|если) )*(\d{1,2})(?: (?:го|е|ое|число|числа|подходит|подойдет|удобно|пожалуйста))* $/.exec(T);
    if (num) {
      const b = S.brief, nth = / (?:го|е|ое|числ[оа]) /.test(T), said = (nth ? new RegExp(`\\d (${EV.MGEN.join('|')})`) : /\d ([а-я]+)\. (?:Если перенести|Выберите день)/).exec(last);
      const mon = said ? said[1] : nth && EV.MGEN[EV.exactDate() ? b.date.slice(5, 7) - 1 : b.dateMode === 'month' ? b.month : -1];
      if (mon) return anew(`${num[1]} ${mon}${q ? '?' : ''}`);
      if (nth) return { t: 'Назовите день вместе с месяцем.', c: [] };
    }
    if (q || !(on || due) || TELLW.test(T)) return null;
    /* «5 июня не можем, давайте 12 июня», «роспись 3 июня, банкет 5 июня»: у каждой даты своё дело */
    const L = raw.split(/[,;.]\s+|\s+(?:а|и|но|потом|зато)\s+/i).filter((x) => DAY1.test(x)), side = (x) => { const y = norm(x); return DEED.test(y) || ZAGS.test(y) || CANT.test(y) || COLDW.test(y); }, main = L.filter((x) => !side(x));
    if (L.length > 1 && main.length === 1) return ourDay(main[0]) ? daySay(norm(L.find(side)), L.find(side), whatIs(norm(L.find(side))), false, null, '') : anew(main[0]);
    const T1 = T.replace(ABOUT, ' '), ev = EVENTW.test(T1), crew = w && RN[keyOf(w)] ? keyOf(w) : n && RN[n.k] ? n.k : '', cut = raw.replace(DAYCUT, '$1').replace(/\s+/g, ' ').trim();
    if (/ (?:в план|задач[уи]) /.test(T) || (/ (?:запиши|запишите|внеси|внесите|напомни|напомните) /.test(T) && !/ (?:просмотр|дегустац[а-я]*|созвон|(?:запиши|запишите) (?:нас |меня )?на) /.test(T))) return due ? inPlan(deedT(raw), due, true) : { t: `Назовите день, и запишу в план: «${deedT(raw)}».`, c: [] };
    if (MOVEW.test(T) && !ev && DEED.test(T1)) return { t: 'Сроки меняются в плане: нажмите на задачу.', go: 'plan', c: [] };
    if (CANT.test(T) && !/ бы не /.test(T)) {
      if (!ourDay(raw)) return dayKept(); if (!crew || !EV.inSum(crew)) return otherDay(exact); if (S.sentAt) return anew(cut);
      return { t: `Поставить ${EV.otherOf(crew)}?`, c: [EV.anew[crew] || cap(EV.otherOf(crew))] };
    }
    const sp = exact && !DEED.test(T1) && spanOf(T, raw, g); if (sp) return sp;
    if (on && few < 7 && (COLDW.test(T) || WARMW.test(T))) return COLDW.test(T) && ourDay(raw) ? otherDay(false) : dayKept();
    if (ev) return null;
    if (AWAYW.test(T) || (P().wed && FEAST.test(T))) return ourDay(raw) && on ? otherDay(false) : dayKept();
    const mine = OWN.some(([re]) => re.test(T));
    if (DONEW.test(T) && !/ бы /.test(T)) return ((crew || mine) && anew(cut)) || dayKept();
    if ((DEED.test(T1) && !(/ фотосес/.test(T) && EV.crewOnly())) || mine || (ZAGS.test(T) && EV.exactDate())) {
      if (crew === 'venue' && / (?:(?:по)?смотреть|просмотр|съездить|едем|поедем) /.test(T)) return anew('записаться на просмотр площадки');
      const eat = TASTE.test(T) && tasteSay(T, false, n); if (eat) return eat;
      if (crew && / созвон/.test(T)) return anew(cut);
      if (due) { const at = raw.split(/[,;.]\s+/).find((x) => DAY1.test(x)) || raw; return inPlan(deedT(at) || deedT(raw), due); }
      return { t: `Назовите день, и запишу в план: «${deedT(raw)}».`, c: [] };
    }
    /* «мама сказала 12 июня», «фотограф 12 июня»: сам день не переносим, спрашиваем */
    if (S.sentAt || !on || !EV.exactDate() || ourDay(raw) || g.guests || g.city || g.bmode || g.place || g.conds || g.styles || fmtOf(T) || WISHW.test(T) || EV.onlyWhen(T)) return null;
    return crew && EV.inSum(crew) ? freeIn(g, crew, n && n.x) : { t: `Перенести ${P().w.acc} на ${toTxt(g)}?`, c: [`Перенести на ${toTxt(g)}`] };
  }
  /* «зал на 100», «кейтеринг на 80 человек»: смету не пересчитываем молча, сначала спрашиваем */
  const HALLN = /^ (?:(?:а|и|ну|мне|нам|пожалуйста|добав(?:ь|ьте|ить)|нужен|нужна|нужно|хочу|хотим|ищу|ищем|найди|найдите|покажи|покажите|подбери|подберите|давай|давайте|есть|лучше|тогда|просторн[а-я]*|больш[а-я]*|друг[а-я]*) )*(?:зал|площадк[аиу]|ресторан|место|лофт|усадьб[ау]|помещение|посадка|(кейтеринг|ужин|еда|еду)) (?:(?:побольше|поменьше|просторн[а-я]*|вместимостью) )?(?:(?:на|для) (\d{1,4}) (?:(?:гост|чел|персон|люд|мест)[а-я]* )?|до (\d{1,4}) (?:гост|чел|персон|люд|мест)[а-я]* )$/;
  function hallSay(T) {
    const m = HALLN.exec(inNum(T)), n = m && +(m[2] || m[3]), now = S.brief.guests, k = m && m[1] ? 'catering' : 'venue'; if (!m || n < 2 || (n < 10 && !/ (?:гост|чел|персон|люд)/.test(T))) return null;
    const lack = () => (EV.need(k) ? null : EV.have().includes(k) ? mineTxt(k) : EV.idleSay(k));
    if (!S.brief.guestsKnown) { const r = change({ guests: n, guestsKnown: true }), a = lack(); return a ? { ...r, t: [...r.t, a.t], c: [...(a.c || []), ...r.c] } : r; }
    const no = lack(); if (no && n === now) return no;
    return n === now ? { t: `Так и считаем: ${onG(now)}.`, c: EV.cur() === 'list' ? [] : [k === 'venue' ? 'Покажи площадки' : 'Покажи кейтеринг'] } : { t: [no && no.t, `Сейчас считаем ${onG(now)}. Пересчитать на ${n}?`].filter(Boolean), c: [...((no && no.c) || []), `Пересчитать ${onG(n)}`] };
  }
  /* «500 евро»: считаем в рублях, курс не придумываем */
  const FX = /(?:\d[\d\s.,]*(?:тыс[а-яё]*\.?\s*|к\s*)?(?:€|\$|евро(?![а-яё])|eur|usd|доллар[а-яё]*|бакс[а-яё]*)|[€$]\s*\d[\d\s.,]*)/gi, FXW = /^(?:евро|eur|usd|доллар[а-я]*|бакс[а-я]*)$/;
  const onlySum = (T) => T.trim().split(' ').every((x) => /^\d/.test(x) || MONEYW.test(x) || FILLW.test(x) || FXW.test(x) || NUMO[x]);
  function fxSay(T, raw, q, n, last) {
    if (raw.search(FX) < 0 || / (?:напиш|написа|спрос|переда(?:й|ть)|уточн|сообщ|скажи|попрос)/.test(T)) return null;
    const bare = onlySum(T), say = 'Смету считаем в рублях.', ask = /(?:^|[.!»] )([^.!?]+: какую сумму записать\?)$/.exec(last), t = bare || n || whatIs(T.replace(TOWHOM, ' ')) ? '' : title(raw.replace(FX, ' '));
    if (q || / курс/.test(T)) return { t: say, c: [] };
    if (ask) return { t: `${say} ${ask[1]}`, c: [] };
    if (/ бюджет/.test(T) || last.startsWith(ASKB)) return { t: `${ASKB}? ${say}`, c: [] };
    return bare ? { t: `${say} Что сделать с этой суммой?`, c: ['Поменять бюджет', 'Записать расход'] } : { t: `${say} ${t ? ownAsk(t).t : 'Напишите то же в рублях.'}`, c: [] };
  }
  /* голые «50 000», когда до бюджета далеко: не угадываем, спрашиваем */
  function sumSay(T, raw, q, last) {
    if (q || EV.cur() === 'list' || S.ask || last.startsWith(ASKB) || last.startsWith(ASKG) || / (?:бюджет|смет|итог|еще|сверху|плюс)/.test(T) || !onlySum(T)) return null;
    const L = sums(digit(raw)), v = L.length === 1 && L[0].big && L[0].sum; if (!v || !smallSum(v)) return null;
    return / Впишите название и сумму\.$/.test(` ${last}`) ? { t: `На что записать ${money(v)}?`, c: [] } : { t: `${money(v)}: это новый бюджет или свой расход?`, c: [`Бюджет ${money(v)}`, `Записать расход ${money(v)}`] };
  }
  /* «утверждаю», когда программы ещё нет: утверждать нечего, говорим, от кого она придёт */
  const PROGOK = /^ (?:(?:да|ну|все|я|мы|нас|нам|мне|эту|программ[а-я]*|расписани[а-я]*|дня) )*(?:утвержда[а-я]*|утверд[а-я]*|согласов[а-я]*|соглас(?:ен|на|ны)|подходит|устраивает|годится|принима[а-я]*|принято|одобря[а-я]*|одобр[а-я]*|нравится|ок|окей|да|дальше)(?: (?:все|нас|нам|мне|программ[а-я]*|расписани[а-я]*|дня))* $/;
  function progNo(T, last) {
    const here = EV.cur() === 'plan' && EV.args()[0] === 'program'; if (EV.progOn() || !PROGOK.test(T) || !(here || / программ/.test(T)) || S.ask || /\?$/.test(last)) return null;
    const r = EV.progAsk(); return { ...r, go: here ? undefined : r.go, t: /^Программу дня составит /.test(r.t) ? r.t.replace(/^Программу дня составит /, 'Программы пока нет: её составит ') : /^Программ/.test(r.t) ? r.t : `Программы пока нет. ${r.t}` };
  }
  /* «расскажи подробнее» не об одном подрядчике: продолжаем ту же тему, а если она неясна, спрашиваем, о чём */
  function moreSay(last) {
    const L = [...new Set(saidIn(last).filter((n) => RN[n.k]).map((n) => nameOf(n.k, n.x)))];
    if (L.length > 1) return { t: 'О ком рассказать подробнее?', c: L.slice(0, 3) };
    if (/ссылк|поделиться/i.test(last)) return { t: 'По ссылке смету можно только смотреть. Что показать, отметьте в «Поделиться»: цены, сообщения или план.', c: [SHARE] };
    if (/программ/i.test(last)) { const r = EV.progAsk(); return EV.progOn() || !last.includes(EV.progSay()) ? r : { ...r, t: 'Это расписание дня по часам: что, во сколько и кто за это отвечает. Составьте его сами или поручите организатору, поменять можно в любой момент.' }; }
    if (/агентств/i.test(last) || EV.cur() === 'agency') return EV.answer(/^Агентство берёт на себя/.test(last) ? 'Сколько возьмёт агентство?' : 'Что делает агентство?');
    const k = EV.cur() === 'list' && EV.args()[0]; if (k && RN[k] && EV.slot(k)) return { t: 'О ком рассказать подробнее?', c: EV.slot(k).short.slice(0, 3).map((id) => EV.getOf(k, id)).filter(Boolean).map((x) => nameOf(k, x)) };
    if (/(?:сейчас|итог|смет|бюджет)[^.]*₽|₽[^.]*(?:итог|смет|бюджет)/i.test(last)) return EV.answer('Из чего складывается смета?');
    return { t: 'О чём рассказать подробнее?', c: [EV.inSum('venue') ? 'Расскажи про площадку' : '', 'Из чего складывается смета?'].filter(Boolean) };
  }
  function reach(raw0) {
    if (dry || sure || !S.b || S.past) return null;
    const raw = EV.unslip(raw0), but = / ник(?:ого|ому) (?:[а-я]+ )?кроме /, t0 = norm(raw).replace(/ без исключени[а-я]* /, ' '), nb = but.test(t0) && ASKV.test(t0);
    /* «никому, кроме ведущего, не пиши» значит «напиши только ведущему» */
    const T = nb ? t0.replace(but, ' только ').replace(/ не /g, ' ') : t0, w = whatIs(T), n = named(T, raw, w), k = w ? keyOf(w) : '', q = isQ(T, raw) || / ли /.test(T), few = T.trim().split(' ').length, item = EV.cur() === 'item' ? EV.args().slice(0, 2) : null, last = EV.saidTxt();
    if (HELLO.test(T)) return hiSay(); if (CALLME.test(T)) return HERE;
    if (!item && MORE.test(T)) return moreSay(last);
    const r1 = progNo(T, last) || hallSay(T) || fxSay(T, raw, q, n, last); if (r1) return r1;
    if (!w && !n && (MAIL.test(T) || (NEWS.test(T) && !(S.sentAt && NEWW.test(T)))) && !/ (?:про|о|об|насчет|где|напиши|пиши) /.test(T)) return newsSay(T);
    if (!q && raw.search(PHONE) >= 0) return { t: 'Телефон никому не передаю. Подрядчики отвечают здесь, в «Сообщениях».', c: [] };
    /* свои расходы: сумма в ответ на наш вопрос и «верни как было» после них */
    const paid = ownSum1(T, raw, last), u = !q && !n && S.undo ? JSON.parse(S.undo) : {}, uo = u.own; if (paid) return paid;
    const sum1 = sumSay(T, raw, q, last); if (sum1) return sum1;
    if (u.ag && / (?:верн(?:и|ите|уть)) /.test(T) && (/ агентств/.test(T) || !T.replace(/ (?:верн(?:и|ите|уть)|как|было|обратно|назад|все|это|пожалуйста)(?= )/g, '').trim())) return agBack(u.ag);
    const led = agTalk(T, raw, w, n, q); if (led) return led;
    if (uo && / (?:верн(?:и|ите|уть)|отмен(?:и|ите|ить|а)) /.test(T)) { const rest = T.replace(/ (?:верн(?:и|ите|уть)|отмен(?:и|ите|ить|а)|как|было|обратно|назад|все|это|последн[а-я]+|правк[а-я]|расход[а-я]*|пожалуйста|в|смету)(?= )/g, '').trim(); if (!rest || uo.some(([, x]) => x && same1(x.t, rest))) return ownBack(uo); }
    /* «Отправить?»: ждём согласия. Кому пишем, видно из самого вопроса */
    const p = PLAN.exec(last);
    if (p) {
      const was = norm(p[1]), to = unasked().filter((v) => was.includes(norm(datv(v)))), ids = inTxt(T).map((v) => v.id);
      /* показали не всех, а человек просит всем: сначала полный список */
      if (/ (?:всем|всех|каждому) /.test(T) && to.length < unasked().length && !ids.length && (yes(T) || ASKV.test(T))) return askAll();
      if (yes(T) || T === norm('Да, написать')) { if (to.length && was.includes(norm(askTxt()))) return sendNow(to); const r = askAll(); return r.c && r.c[0] === YES ? { ...r, c: ['Да, написать', 'Не надо'] } : r; }
      const f = (!q || / (?:только|лишь|кроме|без) /.test(T)) && !more(T) && whom(T);
      if (f) return askAll(Object.assign((id) => f(id) && (f.named || to.some((v) => v.id === id)), { named: f.named }));
      if (nope(T)) return NOONE;
      if (/ обяз(?:ыва|ан|ател)/.test(T)) return { t: [`Нет, вы только узнаете ${EV.exactDate() ? 'про дату и сумму' : 'про даты'}. Выбрать или отказаться можно потом.`, p[1]], c: [YES, 'Не надо'] };
      if (q && / (?:что|какой|о чем) /.test(T) && / (?:напиш|спрос|отправ|скаж|текст|сообщ)/.test(T)) return { t: [EV.exactDate() ? 'Расскажу, какой праздник, когда он, сколько гостей и что вам важно.' : 'Расскажу, какой праздник и сколько гостей.', p[1]], c: [YES, 'Не надо'] };
    }
    /* «Узнайте, свободен ли 12 июня Илья Громов.» → «узнай», «спроси его» */
    if (/(?:^|[.!»] )Узнайте, свобод[а-я]+ ли /.test(last) && EV.stale().length && yes(T.replace(/ (?:у )?(?:него|нее|них|его|ее|их|ему|ей) /, ' '))) return askStale();
    /* «Илья Громов дату ещё не подтверждал. Спросить?» → «узнай», «спроси» */
    if (/ Спросить\?$/.test(last) && ASKV.test(T) && yes(T) && him(last)) return oneDay(him(last), true);
    /* просто «узнай», «спроси»: на странице подрядчика его, иначе показываем, кого спросим */
    if (!/\?$/.test(last) && /^ (?:(?:ну|а|да|давай|тогда|пожалуйста|сам) )*(?:узнай|узнайте|спроси|спросите|спрашивай|спрашивайте)(?: (?:пожалуйста|сам|сами|сейчас))* $/.test(T)) return item ? oneDay(item.join('/'), true) : askAll();
    if (/ не (?:пиши|пишите|отправляй|отправляйте|рассылай|спрашивай|спрашивайте) /.test(T)) {
      const L = inTxt(T); if (!L.length && (/ (?:никому|всем|пока|им) /.test(T) || few < 3)) return NOONE;
      if (L.length && !ALLW.test(T) && !whom(T).named && !more(T)) return { t: `Хорошо, ${list2(L.map(datv))} ${L.some(stand) ? 'больше ' : ''}не пишу.`, c: [] };
    }
    /* «внесли предоплату за площадку»: это отметка в плане */
    if (!q && PAIDW.test(T) && ISROLE.test(T) && k && EV.inSum(k) && !/ (?:не|если|бы|агентств[а-я]*|изменени[а-я]*|правк[а-я]*) /.test(T)) { const r = EV.planAnswer(T.trim(), w, { T, q, raw }); if (r) return r; }
    if (TASTE.test(T)) { const r = tasteSay(T, q, n); if (r) return r; }
    /* сумма рядом с датой: сначала свои расходы */
    const cash = sums(digit(raw)).some((x) => x.big), day0 = () => daySay(T, raw, w, q, n, last);
    const r0 = (!cash && day0()) || linkSay(T, q, w, n, few) || ownSay(T, raw, w, q, n, few) || roadSay(T, raw, w, q, n) || goneSay(T, raw, w, q, n, few) || siteSay(T, w, q, n, few) || yoursSay(T, k, n) || (cash && day0()); if (r0) return r0;
    /* скрыть и вернуть */
    const H = EV.hiddenAll(), H1 = H[H.length - 1] || '', same = few < 4 && / верн(?:уть|и|ите) /.test(T) && (n ? EV.hidKey(n.k, n.x.id) === H1 : !!k && H1.startsWith(`${k}/`));
    if ((same || /^ (?:а |нет |ой )?верн(?:уть|и|ите)(?: [а-я]+){0,2} (?:как было|его|ее|их|обратно|назад) $/.test(T)) && /^Скрыл/.test(last) && (backHide || H1)) { if (backHide) { backHide(); backHide = null; } else EV.unhide(H1); return { t: H1.startsWith('agency/') ? `Вернул ${hidNm(H1)}.` : `Вернул как было. Итог ${money(EV.total())}.`, ch: 1, stay: 1 }; }
    if (/ (?:скрыт(?:ых|ые|ый|ая|ую|ы|а|о)?|спрятанн?[а-я]*) | (?:кого|что) (?:[а-я]+ )?(?:скрыл[аи]?|спрятал[аи]?) /.test(T)) {
      const L = H.filter((key) => (/ агентств/.test(T) ? key.startsWith('agency/') : !k || key.startsWith(`${k}/`))), nm = list2(L.map(hidNm)); if (!L.length) return { t: 'Скрытых нет.', c: [] };
      if (!/ (?:верн|восстанов)[а-я]* /.test(T)) return { t: `Скрыты: ${nm}. ${L.every((key) => key.startsWith('agency/')) ? 'Вернуть?' : 'Вернуть можно здесь или в «Смотреть все».'}`, c: [BACKH] };
      L.forEach((key) => EV.unhide(key)); return { t: `Вернул в подборку: ${nm}.`, c: [] };
    }
    const ag = hideAg(T, n, few); if (ag) return ag;
    /* «кому мы писали?», «какие запросы отправлены?»: сначала кому, потом кто ответил. «Что писал фотограф?» то же, что «что ответил» */
    if (/ кому (?:[а-я]+ ){0,3}(?:писал|написал|отправил|отправлял)[аи]? | (?:какие|сколько|где) (?:[а-я]+ ){0,2}(?:запросы?|запросов|заявк[а-я]*|заявок) | что (?:там )?(?:с|по) (?:ответ|запрос|заявк)[а-я]* /.test(T) && !w && !n) { const A = EV.answer('Кто ответил?'); const me = EV.vendors().filter((v) => EV.wrote(v.key, 'me')); return S.sentAt && A.t ? { ...A, t: [me.length ? `Вы написали: ${list2(me.map(datv))}.` : '', ...[].concat(A.t)] } : A; }
    if (w && S.sentAt && / (?:что|чего) (?:[а-я]+ )?(?:писал|пишет|написал|сказал|говорит)[аи]? /.test(T)) return EV.answer(`Что ответил ${RN[k] ? RN[k].nom : ''}?`);
    const dayW = (ASKV.test(T) && DAYW.test(T)) || FREEW.test(T) || BUSYW.test(T);
    const he = !n && !item && !k && !w && HEW.test(T) && !ALLW.test(T) ? him(last, T) || (dayW && S.ask && RN[S.ask.k] && asked1(last)) || (sole() || {}).key || '' : '';
    /* «напиши им»: тому, о ком только что говорили, а если их несколько, спрашиваем, кому */
    if (/^ (?:(?:ну|а|и|да|тогда|лучше|давай|давайте) )*(?:напиши|напишите|свяжись с|свяжитесь с|спроси у|спросите у) (?:им|ним|них|ними) $/.test(T) && !item && EV.cur() !== 'agency') { const one = him(last); return one ? EV.writeTo(one, '') : EV.answer('напиши'); }
    const key = n && RN[n.k] ? `${n.k}/${n.x.id}` : item && (!k || k === item[0]) ? item.join('/') : he ? he : k && EV.inSum(k) && EV.slot(k) ? `${k}/${k === 'catering' && own() ? 'own' : EV.slot(k).pick}` : '';
    if (/ (?:убери|убрать|уберите|скрой|скрыть|скройте|спрячь) (?:[а-я]+ ){0,3}(?:занят(?:ых|ые|ы)?|отказал[а-я]*|отказавш[а-я]*) /.test(T)) return hideBusy();
    /* «скрой ведущих дороже 50 000»: то же самое, что «ведущий до 50 000» */
    const DEAR = / (?:скрой|скройте|скрыть|спрячь|спрячьте|убери|уберите|убрать|не (?:показывай|показывайте|предлагай|предлагайте)) ((?:[а-я]+ ){1,3})дороже /;
    if (k && !n && DEAR.test(T) && /\d/.test(T)) { const s = T.replace(DEAR, ' $1до ').trim(); return (EV.cur() === 'list' && EV.args()[0] === k && EV.itemAnswer(`покажи ${s}`, null, '')) || EV.answer(s); }
    if (!q && !w && !n && !/\d| (?:из|с|со) /.test(T) && / (?:убери|уберите|убрать|сними|снимите|снять|отмени|отмените|отменить) (?:[а-я]+ ){0,2}(?:бюджет|лимит|ограничени)[а-я]* /.test(T)) return EV.answer('Без бюджета');
    if (!(EV.cmpOn && EV.cmpOn()) && / (?:скрой|скройте|скрыть|спрячь|спрячьте|спрятать|не показывай|не показывайте) /.test(T) && !/ (?:дорог|дорож|дешев|цен)/.test(T) && !/\d/.test(T)) return key ? hideOne(key, !!item) : k ? null : { t: 'Кого скрыть? Назовите вариант.', c: [] };
    /* до общей заявки отзывать нечего */
    if (!S.sentAt && / (?:отзови|отзовите|отозвать|отмени|отмените|отменить) /.test(T) && / (?:заявк[а-я]*|запрос[а-я]*|рассылк[а-я]*|сообщени[а-я]*|письм[а-я]*) /.test(T)) { const L = those('wait'), was = Object.keys(S.avail || {}).length; return was ? { t: `Вы только спросили про дату, это ни к чему не обязывает.${L.length ? ` ${waitTxt(L)}` : ''}`, c: [] } : { t: 'Пока никому не писали, отзывать нечего.', c: [ASKFREE] }; }
    /* «сколько он стоит?», «напиши ей», «поменяй его»: то же самое, но по имени */
    if (he && few < 8 && !(dayW && ourDay(raw)) && (q || dayW || HEDO.test(T))) {
      const [a, b] = he.split('/'); if (/ (?:поменяй|поменяйте|замени|замените|смени) /.test(T)) return EV.answer(EV.otherOf(a));
      return EV.answer(T.trim().replace(/(^| )(?:(?:у|к|с|про|о|об|на) )?(?:он|она|его|ее|ему|ей|него|нее|нем|ней)(?= |$)/, `$1${nameOf(a, EV.getOf(a, b))}`) + (q ? '?' : ''));
    }
    const dayQ = / когда | (?:какие|какой|какая|какого|каких|ближайш[а-я]*) (?:[а-я]+ ){0,2}(?:дн|день|дат|числ|суббот|воскрес|пятниц|выходн)/.test(T); if (!ourDay(raw) || dayQ || / если /.test(T)) return null;
    if (!S.sentAt && !n && !k && / (?:не ответил[аи]?|молчит|молчат|не отвеча[а-я]+) /.test(T) && / (?:кто|кого|все|подрядчик[а-я]*) /.test(T)) return silent();
    if (!w && !n && !byAg() && / (?:кто|кого|что|кем) /.test(T) && (/ (?:осталось|остались|остался|еще|уже|не|надо|нужно|мы|я) /.test(T) || / (?:кто|кого) (?:[а-я]+ ){0,2}выбран[аоы]? $/.test(T)) && / (?:выбрать|выбрали|выбрал|выбрала|выбран[аоы]?|невыбранн[а-я]*) /.test(T) && !/ (?:лучше|посовету[а-я]*|порекоменду[а-я]*|стоит|если) /.test(T)) { const r = pickedSay(/ (?:осталось|остались|остался|еще|не|надо|нужно|невыбранн[а-я]*) /.test(T)); if (r) return r; }
    if (S.sentAt && !n && !k && / (?:молчит|молчат) /.test(T) && / (?:кто|кого|все) /.test(T)) return EV.answer('Кто не ответил?');
    /* кто свободен, кто подтвердил, кто занят */
    const at = k || (EV.cur() === 'list' ? EV.args()[0] : '');
    if (!ASKV.test(T) && !n && (FREEW.test(T) || BUSYW.test(T) || / (?:ответил[аи]?|молчит|молчат|спросили|спрашивали|написали|писали) /.test(T)) && (/ (?:кто|кого|кому|все|всех|всем|какие|какой|какая|каких|подрядчики|остальные|команда) /.test(T) || / (?:есть|покажи|список) (?:[а-я]+ )?свободн/.test(T))) return (S.sentAt && (k || !(FREEW.test(T) || BUSYW.test(T)))) || (k && !EV.inSum(k)) ? null : whoSay(at, BUSYW.test(T) && !FREEW.test(T));
    const T1 = n ? T.replace(n.re, ' ').replace(n.first || /$^/, ' ').replace(/ (?:мастерск[а-я]*|(?:фото|видео)?студи[а-я]*|дуэт[а-я]*|групп[а-я]*)(?= )/, ' ').replace(/ +/g, ' ') : T, odd = extra(noNm(T1)).length, ids = inTxt(T).map((v) => v.id);
    /* всем сразу: сначала показываем кому */
    const let1 = / пусть (?:все|каждый|они|подрядчики|остальные) (?:[а-я]+ ){0,2}(?:ответ|подтверд|скаж|сообщ)/.test(T);
    if (!odd && (!n || nb || ids.length > (ALLW.test(T) ? 0 : 1)) && (let1 || ASKV.test(T.replace(/ рассылк[а-я]* /, ' рассылай '))) && (nb || let1 || ALLW.test(T) || (!k && / (?:заявк[а-я]*|заявок|рассылк[а-я]*) /.test(T)) || (/ кто /.test(T) && DAYW.test(T)) || (!k && !key && / (?:доступн|свобод|занят)/.test(T)) || ids.length > 1)) {
      if (S.sentAt && !unasked().length) return DAYW.test(T) ? whoSay('') : null;
      if (k && ids.length < 2 && / (?:всем|всех|каждому|каждого) /.test(T) && !/ (?:кроме|без|исключая|не|нет) /.test(T)) return { t: 'Каждого можно спросить кнопкой «Узнать доступность» на карточке.', ...(at === k && EV.cur() === 'list' ? {} : { row: k }) };
      return askAll(whom(T));
    }
    /* «выбираем площадку», «утверди ведущего»: то же, что «Выбрать» на карточке. «Помоги выбрать площадку»: советуем */
    if (!q && key && !byAg() && !/ не /.test(T)) {
      if (/ (?:отмени|отмените|отменить|сними|снять) (?:[а-я]+ )?выбор /.test(T)) { const was = EV.settled(key), v = cardOf(key); if (was) EV.unsettle(v.id); return { t: was ? `Выбор отменён: ${roleNm(v)}. В смете всё по-прежнему.` : `${cap(accv(v))} вы ещё не выбирали.`, c: [], ...(was ? { ch: 1, stay: 1 } : {}) }; }
      const pick1 = / (?:выбери|выберите|выбрать) /.test(T), on = EV.isOnOf(...key.split('/'));
      if ((pick1 || CHOOSE.test(T)) && !extra(T1).some((x) => !CHOOSE.test(` ${x} `) && !/^(?:выбери|выберите|выбрать|помоги|помогите|помочь|нравится|подходит|устраивает)$/.test(x))) {
        if (pick1 && k && !n && !item && !/ (?:этого|эту|этот|его|ее|их) /.test(T)) return EV.answer(`Посоветуй ${RN[k].acc}`);
        if (on) return choose(key, pick1 || / выбрали /.test(T));
      }
    }
    /* «ведущий уже в смете?», «фотограф есть?» */
    if (q && key && !S.sentAt && ids.length < 2 && !/ у /.test(T) && ISIN.test(T1) && extra(noNm(T1)).every((x) => INW.test(x)) && (n || ISROLE.test(T))) { const v = cardOf(key); return k === 'catering' && own() ? { t: 'Да, кейтеринг от площадки уже в смете.', c: [] } : inSay(v, team(v.id) ? roleNm(v) : nmOf(v)); }
    /* «что пишет площадка?» до отправки: последние слова, если она уже писала */
    if (key && !S.sentAt && few < 6 && / (?:что|чего) (?:[а-я]+ ){0,2}(?:(?:на)?писал|пишет|пишут|сказал|говорит|говорят|ответил|отвеча)[а-я]* /.test(T) && !/ (?:про|о|об|насчет|по|на) /.test(T)) { const m = (((S.talks || {})[key] || {}).msgs || []).filter((y) => y.w === 'them' && y.t).pop(); return m ? { t: [`${EV.nm(cardOf(key))}, последнее сообщение:`, m.t], go: `messages/${key}`, c: [] } : oneDay(key, false); }
    if (!key || odd) return null;
    const deal = dealt(key);
    if (ASKV.test(T) && (DAYW.test(T) || / заявк/.test(T) || (/ Спросить\?$/.test(last) && him(last, T) === key))) return oneDay(key, true);
    /* заявка уже у него: отвечаем, что с ней */
    if (q && (FREEW.test(T) || BUSYW.test(T))) return !deal || EV.got(raw).dateMode ? oneDay(key, false) : n || he ? EV.answer(`${RN[EV.askKey(key).split('/')[0]].nom} ответил?`) : null;
    if ((q || few < 4) && !deal && / (?:ответил[аи]?|отвечал[аи]?|не отвеча[а-я]+|молчит|молчат) /.test(T)) return oneDay(key, false);
    return null;
  }
  /* спросили между делом, пока ждём «Отправить?»: отвечаем и снова предлагаем написать */
  EV.keepAsk = (r, text) => {
    const p = PLAN.exec(EV.saidTxt()), t = [].concat(r.t).filter(Boolean);
    if (!p || r === NOONE || r.ch || r.go || r.fn || r.row || r.sent || (r.v && r.v.length) || !t.length || /\?$/.test(t[t.length - 1]) || !isQ(norm(text), text)) return r;
    return { ...r, t: [...t, p[1]], c: [YES, 'Не надо'] };
  };
  EV.reach = (raw) => { const r = reach(raw); if (r) { delete S.what; S.ask = null; } return r; };
  EV.answer = (text) => { const z = EV.reach(text); if (z) return z; const w = !sure && EV.doIt(text); return w ? EV.doNow(() => reply(w.t)) : sure ? reply(text) : EV.wayAsk(text) || EV.wonder(text, () => reply(text)); };
  /* «понятно», «ок», «не знаю»: в пожелания подрядчикам это не идёт */
  const OKAY = /^ (?:(?:все|ну|а|да|и|мне|теперь|спасибо) )*(?:ок|окей|хорошо|ладно|понятно|ясно|понял|поняла|поняли|принято|договорились|ага|угу)(?: (?:все|спасибо|теперь|ок|хорошо|ясно|понятно))* $/;
  /* «отзови заявку», а чью, не сказано */
  const RECALL = /^ (?:(?:да|ну|хорошо|ок|тогда|давай) )*(?:отзови|отзовите|отзывай|отзывайте|отзываем|отозвать)(?: (?:эту|этот|ее|его|их|заявку|заявки|запросы?|пожалуйста))* $/, WHICH = 'Чей запрос отозвать?';
  const YEP = /^ (?:(?:да|ага|угу|ок|окей|хорошо|давай|давайте|конечно|можно|пожалуйста) )+$/;
  /* «не надо», «нет», «передумал»: ничего не меняем и подрядчикам не пишем */
  /* растерялся, закончил, просит показать то, чего нет: пожелания тут нет, записывать и передавать нечего */
  const PUZZLED = /^ (?:(?:я|мы|мне|нам|все|уже|совсем|что то|как то|тут|здесь|очень|слишком|пока|ничего|но|а|и|ну|это|так) )*(?:не (?:понимаю|понял[аи]?|разобрал[а-я]*|разобраться)|запутал[а-я]*|потерял(?:ся|ась|ись)|растерял[а-я]*|сложно|трудно|непонятно)(?: (?:все|ничего|это|тут|здесь|совсем|в этом|немного))* $/;
  const ENOUGH = /^ (?:(?:ну|а|и|я|мы|вроде|пока|уже|теперь|спасибо|хорошо|ок|да|нет|мне|нам|это|все) )*(?:все|готово|готовы|закончил[аи]?|достаточно|больше ничего|ничего(?: больше)?)(?: (?:не (?:надо|нужно|хочу|хотим)|пока|спасибо|уже|больше|на сегодня))* $/;
  const HERE = { t: 'Да, я на связи. Напишите, что поменять или узнать.' };
  const hiSay = () => ({ t: S.sentAt ? 'Здравствуйте! Слежу за подготовкой. Спросите, что дальше, или попросите заменить любого подрядчика.' : 'Здравствуйте! Скажите, что поменять: площадку, число гостей, дату или бюджет.' });
  /* «что нового?», «кто мне написал?»: пока запросы не отправлены, новое бывает только в «Сообщениях». Дальше отвечает deals.js, кроме прямого вопроса о новых сообщениях */
  const MAIL = / (?:нов[а-я]+|непрочитанн[а-я]+|входящ[а-я]+) (?:сообщени|пис(?:ь|е)м)[а-я]* | (?:сообщени|пис(?:ь|е)м)[а-я]* (?:новы[а-я]+|есть|пришл[а-я]+) | (?:есть|пришл[а-я]+|приходил[а-я]*) (?:ли )?(?:[а-я]+ )?(?:сообщени|письм)[а-я]* | непрочитанн[а-я]+ /;
  const NEWS = / (?:что|чего) (?:(?:там|у нас|сегодня|то|еще|есть) )*(?:нового|новенького) |^ (?:(?:а|ну|и|есть|какие|ли|нет|там|у нас|еще|уже|сегодня|какие то|что то|хорошие|свежие) )*новост(?:и|ей)(?: (?:есть|ли|там|какие|у нас|сегодня|нет|какие то|от подрядчиков))* $| (?:кто|никто|мне|нам) (?:(?:кто|то|нибудь|мне|нам|уже|еще|из|них|подрядчиков|не|сегодня) )*(?:(?:на)?писал[аи]?|пишет|пишут|откликнул(?:ся|ись)|отозвал(?:ся|ись)) | (?:что|чего) (?:[а-я]+ ){0,2}(?:пишут|написали) /;
  const NEWW = / нов(?:ого|енького|ости|остей) /;
  function newsSay(T) {
    const L = Object.entries(S.talks || {}).filter(([, k]) => !k.off && k.msgs.slice(k.read).some((m) => m.w === 'them' && !m.q));
    if (L.length) return { t: `${L.length > 1 ? 'Вам написали' : 'Новое сообщение'}: ${list2(L.map(([, k]) => k.c.name))}.`, go: L.length > 1 ? 'messages' : `messages/${L[0][0]}`, c: [] };
    return NEWW.test(T) && !S.sentAt ? EV.answer('Как дела?') : S.sentAt && !MAIL.test(T) ? EV.answer('Кто ответил?') : { t: 'Новых сообщений пока нет.', c: [] };
  }
  const SHOWIT = /^ (?:(?:а|ну|еще|пожалуйста) )*(?:покажи|открой|расскажи|скажи|объясни|подскажи|повтори)(?:те)? (?!.*(?:чтобы|что бы) )|^ (?:по)?подробнее $/;
  const NAY = /^ (?:(?:нет|ой|а|ну|все|спасибо|пока|уже|лучше|мы|я) )*(?:нет|не (?:надо|нужно|стоит|хочу|хотим|будем|буду)|передумал[аи]?|забудь(?:те)?)(?: (?:пока|спасибо|не надо|не нужно|не меняй(?:те)?))* $/;
  /* приветствие, спасибо, пожелание; вопрос в пожелания не пишем */
  const NOISE = /^(?:[ыьъ].*|.*(.)\1\1.*|.*[бвгджзйклмнпрстфхцчшщ]{6,}.*|.*(?:йцук|цуке|фыва|ывап|ячсм|чсми|qwer|asdf|zxcv).*)$/;
  const LOST = 'Не понял. Напишите, что поменять: площадку, число гостей, дату или бюджет.';
  /* на грубость не обижаемся и ничего не записываем */
  const ANYONE = /^ (?:(?:хочу|хотим|давай|давайте|надо|нужно|пора|будем|теперь|а|и|ну|пожалуйста|мне|нам) )*(?:(?:выб|подо|подб|подыщ)[а-я]*|весь|вся|всю|все) [а-я]+ $/;
  const rude = (w) => { const k = w && keyOf(w), c = k && { ...EV.anew, video: 'Другой видеограф', music: djNow() ? 'Другой DJ' : 'Другие музыканты' }[k]; return c && EV.inSum(k) ? { t: `Понимаю. Могу подобрать ${EV.otherOf(k)}.`, c: [c] } : { t: 'Простите, если ответил не так. Напишите, что поменять: площадку, число гостей, дату или бюджет.' }; };
  function talk(T, w, q, raw) {
    if (!w && T.trim().split(' ').every((x) => NOISE.test(x) || /^(?:блин|млин|капец|пипец|короче|э+м+)$/.test(x))) return { t: LOST };
    if (isRude(T)) return rude(w);
    if (!w && / (?:анекдот[а-я]*|пошути[а-я]*|сказк[а-я]*|стих[а-я]*|спой) /.test(T)) return { t: 'Отвечаю про подрядчиков, даты и смету.' };
    if (HELLO.test(T)) return hiSay();
    if (!q && /^ (?:(?:ну|все|ок|хорошо|спасибо|ладно) )*(?:до (?:свидания|встречи|завтра|связи)|пока|всего (?:доброго|хорошего)|увидимся)(?: (?:пока|спасибо|брифик))* $/.test(T)) return { t: `До свидания. ${S.sentAt ? 'Новые ответы подрядчиков будут в сообщениях.' : 'Всё сохранено, вернуться можно в любой день.'}`, c: [] };
    if (!q && / (?:спасибо|благодар[а-я]*|отлично|супер|класс|круто|здорово) /.test(T) && T.length < 48) return { t: S.sentAt ? 'Рад помочь.' : ['Рад помочь.', nx()] };
    if (!q && (OKAY.test(T) || ENOUGH.test(T))) return { t: S.sentAt ? 'Хорошо.' : ['Хорошо.', nx()] };
    if (PUZZLED.test(T)) return EV.answer('Не понимаю, что делать');
    if (!q && /^ (?:(?:я|мы|даже|пока|еще|все|ну|а) )*(?:не (?:знаю|знаем|уверен[а-я]*|решил[а-я]*)|сомнева[а-я]*|затрудня[а-я]*|(?:дай(?:те)? |надо |нужно |хочу |хотим )?подума(?:ть|ю|ем)|дума(?:ю|ем)|выбира(?:ю|ем)|позже|потом|не сейчас) $/.test(T)) return { t: S.sentAt ? 'Можно решить позже.' : 'Можно пока ничего не менять: варианты уже подобраны под ваш запрос.' };
    if (/ (?:что|чем|как) (?:ты |вы |еще )*(?:умее(?:шь|те)|може(?:шь|те)(?: помочь| делать| сделать)?|поможе(?:шь|те)|помочь) $| (?:кто|что) (?:ты|вы) (?:такой |такая |такие )?$|^ (?:(?:мне|нам|можешь|можете|пожалуйста|а|ну) )*(?:помоги|помогите|помочь|помощь|нужна (?:твоя |ваша )?помощь)(?: (?:мне|нам|пожалуйста|разобраться))* $/.test(T)) return { t: S.sentAt ? 'Слежу за ответами подрядчиков, отвечаю на вопросы и помогаю заменить любого из них.' : sole() ? 'Меняю варианты, дату и бюджет по вашим словам и отвечаю на вопросы о подрядчиках.' : 'Меняю подборку и смету по вашим словам: площадку, кейтеринг, команду, дату, гостей и бюджет. И отвечаю на вопросы о каждом подрядчике.' };
    if (!S.sentAt && DOIT.test(T)) return { t: 'Напишите, что поменять: площадку, число гостей, дату или бюджет.' };
    if (q) return null;
    if ((T.match(/[а-яa-z]/g) || []).length < 4 || !/[аеиоуыэюяaeiouy]/.test(T)) return { t: LOST };
    /* «выбрать координатора», «вся техника»: кого именно, не сказали, поэтому показываем всех */
    if (w && ANYONE.test(T)) return list(w);
    if (!w && SHOWIT.test(T)) return dunno();
    if (S.sentAt) return null;
    /* пожелание к тому, кого не просили подбирать: передавать некому */
    const L = new Set([...TOPIC.filter(([, re]) => re.test(T)).map(([id]) => id), ...(w ? [keyOf(w)] : [])]), k = L.size === 1 ? topic(T, w) : ''; if (k && !EV.need(k)) return EV.have().includes(k) ? mineTxt(k) : none(k);
    EV.snap(); S.brief.wishes = [...(S.brief.wishes || []), cap(raw)]; return { t: `Записал. ${k && !idle(k) ? `${cap(EV.wishTo(T, w))}.` : 'Передам подрядчикам.'}` };
  }
  EV.talk = talk;
})();
