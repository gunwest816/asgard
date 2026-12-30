import { icon } from './icons.js'
import { chip } from './panels.js'
import { worlds } from './yggdrasil.js'
import { flags } from './walk.js'
export const districts = [
  ['market', 'district', 'Улица мастеров', 'Прилавки и фонари'],
  ['tavern', 'door', 'Янтарный рог', 'Таверна у аркады'],
  ['forge', 'hammer', 'Кузница', 'Горн и наковальня'],
  ['hall', 'throne', 'Тронный зал', 'Дворцовые галереи'],
  ['library', 'archive', 'Библиотека', 'Зал летописей'],
  ['chamber', 'palace', 'Покои', 'Личный зал правителя'],
  ['roof', 'sun', 'Высокий шпиль', 'Панорама столицы'],
  ['vault', 'gem', 'Сокровищница', 'Пять реликвий'],
  ['city', 'castle', 'Парадная лестница', 'Подъём во дворец'],
  ['palace', 'door', 'Дворец Одина', 'Верхние ворота'],
  ['bridge', 'bridge', 'Биврёст', 'Радужный мост'],
  ['observatory', 'orb', 'Обсерватория', 'Путь в иные миры'],
]
export const eraNames = ['Золотой век', 'Начало Рагнарёка', 'После Рагнарёка']
export function roadsUI(era) {
  const routes = era === 2 ? [['ruins', 'castle', 'Последняя терраса', 'Пепел и руины дворца']] : districts
  return (
    '<div class="routegrid">' +
    routes
      .map(
        ([key, ico, name, desc]) =>
          '<button data-road="' +
          key +
          '">' +
          icon(ico) +
          '<span>' +
          name +
          '<small>' +
          desc +
          '</small></span>' +
          icon('next') +
          '</button>',
      )
      .join('') +
    '</div><p class="note">' +
    (era === 2
      ? 'Для прогулок по целому городу вернись в Золотой век.'
      : 'У дверей появится подсказка. Нажми её или Enter, чтобы войти. Гулять можно и в других мирах.') +
    '</p><div class="shortcuts">' +
    chip('atlas', 'map', 'Карта') +
    chip('passage', 'orb', 'Врата миров') +
    chip('eras', 'history', 'Эпохи') +
    '</div>'
  )
}
export function passageUI(records) {
  return (
    '<p class="note">Кольца Биврёста доставят тебя на поверхность. Отыщи светящуюся печать в каждом из восьми миров.</p><div class="routegrid portals">' +
    worlds
      .slice(1)
      .map(
        (w, i) =>
          '<button data-travel="' +
          (i + 1) +
          '"><i class="jewel" style="--orb:#' +
          w.color.toString(16).padStart(6, '0') +
          '"></i><span>' +
          w.name +
          '<small>' +
          w.title +
          '</small></span>' +
          icon(records.includes(i + 1) ? 'check' : 'next') +
          '</button>',
      )
      .join('') +
    '</div><div class="shortcuts">' +
    chip('journal', 'archive', 'Печати · ' + records.length + ' / 8') +
    chip('backTree', 'tree', 'Иггдрасиль') +
    chip('homegate', 'castle', 'Асгард') +
    '</div>'
  )
}
export function journalUI(records) {
  return (
    '<p class="note">' +
    (records.length === 8
      ? 'Ты собрал все восемь печатей. Теперь из любой летописи можно вернуться прямо к памятнику.'
      : 'Подойди к светящемуся кольцу и коснись печати. Найденные летописи хранятся в этом браузере.') +
    '</p><div class="routegrid">' +
    worlds
      .slice(1)
      .map(
        (w, i) =>
          '<button ' +
          (records.includes(i + 1) ? 'data-seal' : 'data-travel') +
          '="' +
          (i + 1) +
          '">' +
          icon(records.includes(i + 1) ? 'check' : 'orb') +
          '<span>' +
          w.name +
          '<small>' +
          (records.includes(i + 1) ? flags[i + 1][3] : 'Отправиться на поиски') +
          '</small></span>' +
          icon('next') +
          '</button>',
      )
      .join('') +
    '</div><div class="shortcuts">' +
    chip('passage', 'bridge', 'Врата миров') +
    '</div>'
  )
}
export function eraUI(era) {
  return (
    '<div class="ageList">' +
    eraNames
      .map(
        (name, i) =>
          '<button data-era="' +
          i +
          '" aria-pressed="' +
          (i === era) +
          '">' +
          icon(['sun', 'fire', 'moon'][i]) +
          '<span>' +
          name +
          '<small>' +
          [
            'Праздничные знамёна, торговцы и паруса над городом.',
            'Огонь у стен, тревожное небо и бегство жителей по мосту.',
            'Последняя терраса, обломки башен и потухший мост.',
          ][i] +
          '</small></span>' +
          icon(era === i ? 'check' : 'next') +
          '</button>',
      )
      .join('') +
    '</div><div class="shortcuts">' +
    chip('omen', 'fire', 'Смотреть падение города') +
    chip('roads', 'walk', 'Прогулки') +
    '</div>'
  )
}
export const weatherNames = ['Ясно', 'Дождь', 'Гроза']
export function hostUI(zone, records) {
  const stay = chip('done', 'walk', 'Остаться')
  let line, link
  if (zone === 'forge') {
    line = records.includes(6)
      ? 'Узнаю клеймо Нидавеллира. Видел огромные кольца? Зубцы на них идут попарно. Когда я был подмастерьем, меня учили бить в том же ритме.'
      : 'Посмотри на металл между ударами. Узкая синяя жилка остаётся даже в огне. Такую руду везут из Нидавеллира. Ступай по круглой галерее вдоль шестерён, там увидишь клеймо старой кузни.'
    link = '<button class="chip" data-travel="6">' + icon('bridge') + 'В Нидавеллир</button>'
  } else if (zone === 'library') {
    const id = worlds.findIndex((w, i) => i > 0 && !records.includes(i))
    line =
      id < 0
        ? 'У всех восьми печатей снова есть оттиски. Я вписала твоё имя в конец летописи. Листай её, когда захочешь вернуться к любому из памятников.'
        : records.length
          ? 'Вот твои оттиски. В летописи их уже ' +
            records.length +
            ' из восьми. На следующем пустом листе стоит название «' +
            worlds[id].name +
            '». Открою туда врата.'
          : 'Видишь восемь пустых листов? На каждом должен быть оттиск печати. Начни с Альвхейма. Там, под цветущими деревьями, ищи маленькое светящееся кольцо.'
    link =
      (id > 0
        ? '<button class="chip" data-travel="' + id + '">' + icon('bridge') + 'Открыть врата</button>'
        : '') + chip('journal', 'archive', 'Летопись')
  } else {
    line =
      'Мне по вечерам и часы не нужны. Как только с моста снимают последнюю вахту, здесь не найти свободной лавки. Хочешь увидеть, куда уходят корабли? Поднимись на шпиль, лучше к закату.'
    link = '<button class="chip" data-road="roof">' + icon('sun') + 'На шпиль</button>'
  }
  return '<p class="copy">«' + line + '»</p><div class="shortcuts">' + link + stay + '</div>'
}
export function hours(t) {
  const m = Math.floor(t * 60) % 1440
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
}
export function skyUI(weather, hour, cycle) {
  return (
    '<div class="eyebrow">Погода над столицей</div><div class="segmented climate">' +
    weatherNames
      .map(
        (name, i) =>
          '<button data-weather="' +
          i +
          '" aria-pressed="' +
          (i === weather) +
          '">' +
          icon(['sun', 'cloud', 'bolt'][i]) +
          name +
          '</button>',
      )
      .join('') +
    '</div><div class="line"><label for="hour">Время</label><input type="range" id="hour" min="0" max="1439" step="1" value="' +
    Math.floor(hour * 60) +
    '"><output id="hourValue">' +
    hours(hour) +
    '</output></div><div class="line"><span>Смена дня и ночи</span><button class="toggle" data-action="cycle" aria-label="Смена дня и ночи" aria-pressed="' +
    cycle +
    '"></button></div><p class="note">Сутки проходят за шесть минут. Часы и погода действуют под открытым небом Асгарда. В Рагнарёке действует особое освещение.</p>' +
    chip('done', 'check', 'Готово', 'plate gold action')
  )
}
export const readings = {
  tavern: [
    'Расписание пристани',
    'Утренние корабли швартуются у восточной стены. Последний парус уходит, как только зажигаются фонари на Биврёсте. С высокого шпиля видно весь путь.',
  ],
  forge: [
    'Надпись на клинке',
    'Удары кузнеца задают ритм огню. Синие борозды в закалённой стали выдают руду Нидавеллира. За ней отправляются из обсерватории.',
  ],
  library: [
    'Летопись восьми печатей',
    'Хранители оставили восемь печатей по ту сторону моста. В каждом кольце заключена память о месте, где оно стоит.',
  ],
  chamber: [
    'Записка на столе',
    'Ключ к подъёмнику я оставил в тронном зале. Ищи дверь слева от трона. Лучшее время для подъёма наступает с первыми звёздами.',
  ],
  roof: [
    'Высокий шпиль',
    'За внешней стеной столицы видны шесть островов. С этой площадки сигнальные огни у моря складываются в единое кольцо.',
  ],
}
