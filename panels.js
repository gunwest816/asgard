import { places } from './navigation.js'
import { worlds } from './yggdrasil.js'
import { treasures } from './palace.js'
import { icon } from './icons.js'
export const nn = (n) => String(n).padStart(2, '0')
export const chip = (action, glyph, label, style = 'chip') =>
  '<button class="' +
  style +
  '" data-action="' +
  action +
  '">' +
  (glyph ? icon(glyph) : '') +
  label +
  '</button>'
export function mapUI(here) {
  let drawing = ''
  for (const r of [51, 63, 79, 81, 97, 102, 116, 136, 141, 151, 174, 182]) {
    drawing +=
      '<circle cx="225" cy="187" r="' +
      r +
      '" ' +
      ([63, 116, 174].includes(r) ? 'stroke-dasharray="1 6" stroke-width="5"' : '') +
      '/>'
  }
  for (let i = 0; i < 72; i++) {
    let r = i * 5
    drawing +=
      '<path transform="rotate(' + r + ' 225 187)" d="M225 42v' + (i % 6 === 0 ? 36 : 12) + 'm-4 18v11" />'
    if (i % 4 === 0)
      drawing += '<path transform="rotate(' + r + ' 225 187)" d="M225 11V6m0 78v53M221 115l4-9 4 9-4 9Z"/>'
  }
  for (let i = 0; i < 100; i++) {
    let x = 10 + ((i * 31) % 437),
      y = 37 + ((i * 83) % 407)
    drawing += '<circle cx="' + x + '" cy="' + y + '" r="' + (i % 3 === 0 ? 1 : 0.5) + '" opacity=".6"/>'
  }
  const pins = [
    [0, 22, 48],
    [1, 50, 73],
    [2, 50, 88],
    [3, 78, 49],
    [4, 50, 40],
    [5, 33, 21],
    [6, 67, 21],
    [7, 81, 78],
  ]
  const diagram =
    '<div id="chart"><svg viewBox="0 0 450 486" fill="none" stroke="#e8bc727d" stroke-width=".98">' +
    drawing +
    '<path fill="#1c2130" d="M209 310h32v98h-32z"/><path d="M216 314v84m18-84v84M218 327l15 15-15 15 15 15-15 15M165 100l60 87 64-87m-64 87L96 235m129-48 128 48"/><circle cx="225" cy="423" r="38"/><circle cx="225" cy="423" r="32"/><path d="M332 367l27-47 38 37-21 45zm9-1 46-10m-26-29 13 66"/></svg>' +
    pins
      .map(
        ([i, x, y]) =>
          '<button data-loc="' +
          i +
          '" style="left:' +
          x +
          '%;top:' +
          y +
          '%" aria-pressed="' +
          (here === i) +
          '">' +
          icon(places[i].icon) +
          '<span>' +
          places[i].name +
          '</span></button>',
      )
      .join('') +
    '</div>'
  const list =
    '<div id="destinations">' +
    places
      .map(
        (p, i) =>
          '<button data-loc="' +
          i +
          '" class="dest" aria-pressed="' +
          (here === i) +
          '">' +
          icon(p.icon) +
          '<span class="number">' +
          nn(i + 1) +
          '</span><span>' +
          p.name +
          '</span>' +
          icon('next') +
          '</button>',
      )
      .join('') +
    '<button class="dest danger" data-action="omen">' +
    icon('fire') +
    '<span>Рагнарёк</span>' +
    icon('next') +
    '</button></div>'
  return (
    '<div class="shortcuts">' +
    chip('roads', 'walk', 'Прогулки') +
    chip('passage', 'bridge', 'Врата миров') +
    chip('eras', 'history', 'Эпохи') +
    chip('sky', 'cloud', 'Погода') +
    '</div><div id="atlas">' +
    diagram +
    list +
    '</div>'
  )
}
export function infoUI(i, sub) {
  const list = i === 7 ? worlds : treasures
  if (i === 3 && sub === 0)
    return [
      'Нижний ярус',
      'Улица мастеров',
      '<p class="copy">Среди расписных навесов горят подвесные фонари. В конце улицы, над круглой чашей, парит в кольцах маленькая копия портала Биврёста.</p><p class="note">Включи полёт и двигайся вперёд, чтобы рассмотреть лавки поближе.</p>' +
        chip('square', 'district', 'К воротам', 'plate action'),
    ]
  if (i === 7 && sub >= 0) {
    let data = worlds[sub]
    return [
      'Иггдрасиль · ' + data.name,
      data.title,
      '<p class="copy">' + data.story + '</p>' + chip('backTree', 'tree', 'К девяти мирам', 'plate action'),
    ]
  }
  if (i === 6 && sub >= 0)
    return [
      'Сокровищница · ' + nn(sub + 1) + ' / 05',
      treasures[sub][0],
      '<div class="eyebrow">' +
        treasures[sub][1] +
        '</div><p class="copy">' +
        treasures[sub][2] +
        '</p>' +
        chip('relics', 'gem', 'Все реликвии', 'plate action'),
    ]
  let s = '<p class="copy">' + places[i].text + '</p><p class="note">' + places[i].hint + '</p>'
  if (i === 7 || i === 6) {
    s +=
      '<hr><div class="regions">' +
      list
        .map(
          (t, j) =>
            '<button data-item="' +
            j +
            '">' +
            (i === 7
              ? '<span style="--tint:#' + t.color.toString(16).padStart(6, '0') + '"></span>' + t.name
              : icon('gem') + t[0]) +
            '</button>',
        )
        .join('') +
      '</div>'
  } else if (i === 3) s += chip('market', 'district', 'Улица мастеров', 'plate action gold')
  else s += chip('forward', places[i + 1].icon, places[i + 1].name, 'plate action gold')
  return [places[i].tag, places[i].name, s]
}
export function settingsUI(s, playing, full) {
  const toggle = (label, key) =>
    '<div class="line"><span>' +
    label +
    '</span><button class="toggle" data-pref="' +
    key +
    '" aria-label="' +
    label +
    '" aria-pressed="' +
    s[key] +
    '"></button></div>'
  return (
    '<div class="eyebrow">Качество графики</div><div class="segmented">' +
    ['Эконом', 'Баланс', 'Высокое']
      .map(
        (q, i) => '<button data-quality="' + i + '" aria-pressed="' + (s.q === i) + '">' + q + '</button>',
      )
      .join('') +
    '</div><div class="line"><label for="volume">Музыка</label><input id="volume" type="range" min="0" max="100" value="' +
    Math.round(s.volume * 100) +
    '"><button class="circle" aria-label="Музыка" aria-pressed="' +
    playing +
    '" data-action="music">' +
    icon(playing ? 'volume' : 'off') +
    '</button></div>' +
    '<div class="line"><label for="environment">Окружение</label><input id="environment" type="range" min="0" max="100" value="' +
    Math.round(s.ambient * 100) +
    '"><button class="circle" aria-label="Звуки окружения" aria-pressed="' +
    s.environment +
    '" data-action="ambience">' +
    icon(s.environment ? 'volume' : 'off') +
    '</button></div>' +
    toggle('Метки локаций', 'pins') +
    toggle('Плавные переходы', 'motion') +
    '<div class="row">' +
    chip('full', full ? 'shrink' : 'full', full ? 'В окне' : 'На весь экран') +
    chip('photo', 'eye', 'Скрыть интерфейс') +
    chip('reset', 'undo', 'Сбросить ракурс') +
    '</div><hr><div class="eyebrow">Управление</div>' +
    '<dl><dt>Мышь или палец</dt><dd>Вращать камеру</dd><dt>Колесо или щипок</dt><dd>Менять масштаб</dd><dt>← &nbsp; →</dt><dd>Переключать места</dd><dt>V · P · B</dt><dd>Пешком · камера · Врата миров</dd><dt>W A S D</dt><dd>Идти или лететь</dd><dt>Q / E · Shift</dt><dd>Высота в полёте · ускорение</dd><dt>Пробел</dt><dd>Облёт или пауза</dd><dt>G · I · Enter</dt><dd>Карта · описание · войти</dd><dt>Y · R · T</dt><dd>Древо · Рагнарёк · свет</dd><dt>M · F · H</dt><dd>Звук · экран · интерфейс</dd><dt>Esc</dt><dd>Назад или выход из режима</dd></dl>' +
    '<p class="note">Время суток меняется на открытом воздухе в Асгарде. Для других миров и дворцовых залов подобрано собственное освещение.</p><hr><p class="note">ASGARD 2.0 · The Realm Eternal<br>Авторская 3D-интерпретация северных легенд и фантастического Асгарда. Истории мест придуманы для этой прогулки. Музыка и звуки окружения созданы в Sound. Графика на Three.js. Материалы Poly Haven, CC0.</p>'
  )
}
export function omenUI() {
  return (
    '<p class="copy">Над столицей пройдёт огненный дождь. Башни рухнут, а мост погрузится под воду.</p><p class="note">В сцене есть яркие огненные вспышки и движение. В любой момент можно поставить разрушение на паузу, перемотать время и восстановить город.</p>' +
    chip('destroy', 'fire', 'Начать Рагнарёк', 'plate gold action')
  )
}
