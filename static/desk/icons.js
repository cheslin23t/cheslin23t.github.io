// Original 24 px line glyphs shared by the desk and the Ches workspaces.
const forms = {
  spade: 'M12 2C9 6 3 8 3 13a4.5 4.5 0 0 0 8 3c0 2-1 4-3 5h8c-2-1-3-3-3-5a4.5 4.5 0 0 0 8-3C21 8 15 6 12 2Z',
  sword: 'm3 21 5-5m-3-3 6 6m-4-4L18 3h3v3L9 17M3 19l2 2',
  tent: 'm10 3 11 17H3L14 3M9 20l3-5 3 5M2 20h20',
  chat: 'M5 5h10q2 0 2 2v6q0 2-2 2H9l-5 4v-4q-2 0-2-2V8q0-3 3-3Zm13 4h1q3 0 3 3v8l-4-2h-6m-5-8h.2m3 0h.2m3 0h.2',
  stamp: 'm12 2 3 2h4l1 4 2 3-2 4-1 4h-4l-3 3-4-3H5l-1-4-2-4 2-3 1-4h4Zm-5 10 3 3 6-6',
  branch: 'M5 3v13m0-1c0-5 13-2 13-8M8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  pulse: 'M2 13h5l3-9 4 16 3-10 2 3h3',

  pin: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
  down: 'M12 4v16m-7-7 7 7 7-7',
  right: 'm9 5 7 7-7 7',
  left: 'm15 5-7 7 7 7',
  chevron: 'm5 9 7 7 7-7',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  upRight: 'M6 18 18 6H7m11 0v11',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  list: 'M4 6h.1M4 12h.1M4 18h.1M9 6h11M9 12h11M9 18h11',
  restore: 'M3 5v6h6M3 11a9 9 0 1 1 2 7',
  maximize: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  zoom: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15 15l6 6M7.5 10.5h6M10.5 7.5v6',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v2q0 2 2 2h12q2 0 2-2v-2',
  upload: 'M12 15V3M7 8l5-5 5 5M4 16v2q0 2 2 2h12q2 0 2-2v-2',
  image: 'M4 4h16v16H4ZM4 16l5-5 5 6 3-4 3 3M16 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  hand: 'M6 13V6a1.6 1.6 0 0 1 3.2 0v5-7a1.6 1.6 0 0 1 3.2 0v7-6a1.6 1.6 0 0 1 3.2 0v7-4a1.6 1.6 0 0 1 3.2 0v7c0 8-9 9-12 5l-4-6c-1-2 1-3 3.2-1Z',
  convert: 'M3 10q0-3 4-3h13l-4-4m4 4-4 4M21 14q0 3-4 3H4l4 4m-4-4 4-4',
  shield: 'M4 5l8-3 8 3v5c0 5-3 9-8 12-5-3-8-7-8-12ZM8 12l3 3 5-6',
  check: 'm4 12 5 5L20 6',
  plus: 'M5 12h14M12 5v14',
  close: 'M6 6l12 12M6 18 18 6',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4v16l13-8Z',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.3',
  folder: 'M3 6q0-2 2-2h4l3 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2ZM3 10h18',
  file: 'M5 2h9l5 5v15H5ZM14 2v6h5M9 13h6M9 17h4',
  files: 'M7 7h10l3 3v11H7ZM4 17H3V3h13v1',
  share: 'M12 15V3M7 8l5-5 5 5M7 11H4v10h16V11h-3',
  link: 'M10 14l4-4m-5 1 4-5a4.5 4.5 0 1 1 6.3 6.3l-2 2m-1.8-1.8-4.5 5.6a4.5 4.5 0 1 1-6.3-6.3l2-2',
  copy: 'M8 8h12v13H8zM15 5V3H4v13h1',
  private: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3c-5 4-5 14 0 18 5-4 5-14 0-18Z',
  sliders: 'M4 7h6m4 0h6M4 17h10m4 0h2M10 4v6m5 4v6',
  dots: 'M5 12h.2m6.7 0h.2m6.7 0h.2',
  sort: 'M4 6h11M4 12h8M4 18h4M18 9v10m-3-3 3 3 3-3',
  calendar: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h2m4 0h2m-8 3h2',
  edit: 'm16 4 4 4M4 20l5-1L21 7l-4-4L5 15Z',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  film: 'M3 4h18v16H3ZM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4',
  music: 'M9 17V6l11-3v11M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM20 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 2v2m6 0h1m0-7h.1',
  github:
    'M9 21v-3.4C5 18.8 5 16 3.5 15M15 21v-4c0-.6-.1-1.1-.6-1.6C18 15 21 13.5 21 9c0-1.3-.4-2.6-1.5-3.5.4-1 .4-2.2 0-3.5-1.5 0-2.8.7-4.1 1.5a14 14 0 0 0-6.8 0C7.3 2.7 6 2 4.5 2c-.4 1.3-.4 2.5 0 3.5C3.4 6.4 3 7.7 3 9c0 4.5 3 6 6.6 6.4-.5.5-.6 1-.6 1.6v4',
};
export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  for (const [key, value] of Object.entries({
    viewBox: '0 0 24 24',
    class: 'symbol',
    'aria-hidden': 'true',
    width: 20,
    height: 20,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': name === 'dots' ? 3.5 : 1.8,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  }))
    svg.setAttribute(key, value);
  path.setAttribute('d', forms[name]);
  svg.append(path);
  return svg;
}
export function drawIcons(root = document) {
  for (const el of root.querySelectorAll('[data-symbol]')) {
    if (!el.querySelector('.symbol')) el.prepend(icon(el.dataset.symbol));
  }
}
