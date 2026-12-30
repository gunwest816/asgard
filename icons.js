const paths = {
  walk: 'M15 4a2 2 0 1 0-4 0 2 2 0 1 0 4 0ZM5 13l2-4 5-2 4 5 4 .5M12 7l-2 7 5 3 2 5m-7-8-2 5-4 3',
  cloud: 'M6 18a4 4 0 0 1-.7-8A6 6 0 0 1 17 9a4.5 4.5 0 1 1 1 9Zm1 3h.5m4 0h.5m4 0h.5',
  bolt: 'M14 2 4 14h7l-1 8 10-13h-7z',
  history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 6v6l4 2',
  door: 'M5 21V9a7 7 0 0 1 14 0v12M2 21h20M12 3v18M8 12h1m6 0h1',
  archive: 'M12 6 3 3v15l9 3 9-3V3zM12 6v15',
  save: 'M12 2v14m-6-6 6 6 6-6M3 16v5h18v-5',
  hammer: 'M3 21l9-11m-5-5 4-3 10 9-4 4-6-7-3 1z',
  crest:
    'M22 1 18 9l1 18-5-7-1-9L4 7l6 12 8 12-8-6 3 7 9 9 9-9 3-7-8 6 8-12 6-12-9 4-1 9-5 7 1-18z M22 7v26M5 13 1 11l7 14M39 13l4-2-7 14M22 41v4',
  map: 'M3 5.5 9 3l6 2.5L21 3v15.5L15 21l-6-2.5L3 21zM9 3v15.5M15 5.5V21',
  prev: 'm14.5 4-8 8 8 8M7 12h14',
  next: 'm9.5 4 8 8-8 8M17 12H3',
  music:
    'M8 17V6l12-3v11M8 9l12-3M8 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M20 14a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',
  mute: 'M4 4l16 16M8 17v-5M8 7V6l12-3v11M11 8l9-2M8 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M20 14a3 2.5 0 0 1-.8 1.7M17.7 11.6a3 2.5 0 0 1 2.3 2.4',
  volume: 'M3 9v6h4l5 4V5L7 9zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
  off: 'M3 9v6h4l5 4V5L7 9zM16 10l5 5m-5 0 5-5',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  dusk: 'M2 16h20M5 19h14M8 22h8M6 16a6 6 0 0 1 12 0M12 2v4m-9 0 2 3M21 6l-2 3M2 12h1m18 0h1',
  moon: 'M19 17A9 9 0 0 1 9 3a9.5 9.5 0 1 0 12 13l-2 1M16 2v6M13 5h6m1 4v4m-2-2h4',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink: 'M9 3v6H3m18 0h-6V3m0 18v-6h6m-18 0h6v6',
  gear: 'M3 6h5m4 0h9M3 12h12m4 0h2M3 18h3m4 0h11M12 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  play: 'M6.5 4v16L20 12z',
  pause: 'M7 4h3v16H7zM15 4h3v16h-3z',
  close: 'm5 5 14 14M19 5 5 19',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 7l-2.2 6.8L7 17l3-7zm-6 3 3.8 3.8',
  flight: 'M12 21v-6l5-2 4-8-8 3-1 4-1-4-8-3 4 8 5 2M4 9l-3-1 3 6 5 2m11-7 3-1-3 6-5 2',
  castle:
    'M2 21h20M4 20V10L2 8l3-5 3 5-2 2v10m12 0V10l-2-2 3-5 3 5-2 2v10M9 21V9l3-7 3 7v12m-4 0v-5a1 1 0 0 1 2 0v5',
  bridge: 'M2 17h20M4 17V6l1-2 1 2v11m12 0V6l1-2 1 2v11M6 7q6 12 12 0M9 11v6m6-6v6M3 21l2-4m16 4-2-4',
  orb: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v22M1 12h22M12 4Q3 12 12 20q9-8 0-16M4 4l16 16',
  district: 'M2 20h20M4 20v-9l4-5 4 5v9m0-9 4-7 4 7v9M8 20v-5m8-3v3',
  palace: 'M2 21h20M3 18h18M5 18V9m14 9V9M9 18V9m6 9V9M2 9l10-7L22 9z',
  throne: 'm4 18-1-9 5 3 4-8 4 8 5-3-1 9zM5 21h14m-7-9 1 2-1 2-1-2z',
  gem: 'M3 9l4-5h10l4 5-9 12zm0 0h18M7 4l5 17 5-17M9 9l3-5 3 5',
  tree: 'M12 21V8m0 7L6 9 4 5m8 10 6-6 2-4m-8 5-4-6m4 6 4-6M2 10l6 1m14-1-6 1M5 21l7-4 7 4M3 17h9m0 0h9',
  fire: 'M12 22c-6 0-9-6-6-12 .6 3 3 3 3 3-1-5 5-6 3-11 7 4 4 8 6 9l1-3c4 9-2 14-7 14zm0-1c-4-2 1-4 0-7 4 3 3 6 0 7z',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 17v-6m-1 0h1m0-4h.01',
  pin: 'M12 2l7 9-7 11-7-11zM12 8l2 3-2 3-2-3z',
  undo: 'M3 10a9 9 0 1 1 1 7M3 4v6h6',
  up: 'm4 15 8-8 8 8',
  down: 'm4 9 8 8 8-8',
  eye: 'M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  photo: 'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  check: 'M4 12l5 5L20 6',
  back: 'M19 6v5c0 3-2 5-5 5H4m5 5-5-5 5-5',
}
export const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 ' +
  (name === 'crest' ? '44 46' : '24 24') +
  '" fill="none" stroke="currentColor" stroke-width="' +
  (name === 'crest' ? '1.75' : '1.58') +
  '" stroke-linejoin="round" stroke-linecap="round"><path ' +
  (['play', 'pause'].includes(name) ? 'fill="currentColor" ' : '') +
  'd="' +
  paths[name] +
  '"/></svg>'
export function drawIcons(root = document) {
  root.querySelectorAll('[data-ico]').forEach((el) => (el.innerHTML = icon(el.dataset.ico)))
}
