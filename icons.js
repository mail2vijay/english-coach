'use strict';
// Simple line icons, drawn on a 24 x 24 grid.

const ICONS = {
  home: 'M3 11l9-8 9 8M5.5 9.5V20h5v-6h3v6h5V9.5',
  talk: 'M4 5h16v11h-9l-5 4v-4H4zM8 9.5h8M8 12.5h5',
  history: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3.5 2',
  situations: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3.5 3 3.5 15 0 18M12 3c-3.5 3-3.5 15 0 18',
  routines: 'M11 6h9M11 12h9M11 18h9M3.5 6l1.5 1.5L8 4.5M3.5 12l1.5 1.5L8 10.5M3.5 18l1.5 1.5L8 16.5',
  book: 'M12 6C10 4 7 4 4 5v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zM12 6v13',
  words: 'M3 18l5-12 5 12M5 14h6M15 8h6l-6 9h6',
  speak: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7',
  grammar: 'M4 6h12M4 11h9M4 16h6M13 16l3 3 5-6',
  writing: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  mistakes: 'M20 11a8 8 0 0 0-14-5L4 8M4 3.5V8h4.5M4 13a8 8 0 0 0 14 5l2-2M20 20.500V16h-4.500',
  settings: 'M4 6h9M19 6h1M4 12h3M13 12h7M4 18h10M16 4a2 2 0 1 0 0 4a2 2 0 1 0 0-4M10 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4M17 16a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
  learn: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6',
  path: 'M6 16a3 3 0 1 0 0 6a3 3 0 1 0 0-6M18 2a3 3 0 1 0 0 6a3 3 0 1 0 0-6M9 19h8a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h8',
  listen: 'M4 15v-3a8 8 0 0 1 16 0v3M4 14h4v6H6a2 2 0 0 1-2-2zM20 14h-4v6h2a2 2 0 0 0 2-2z',
  progress: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  design: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
  ask: 'M4 4h16v13h-9l-5 4v-4H4zM10 8.5a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.4M12 14.2v.1',
  review: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-4-4M8 11l2 2 4-4',
};

function icon(name) {
  const make = (tag, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  };
  const svg = make('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' });
  svg.append(make('path', { d: ICONS[name] }));
  return svg;
}
