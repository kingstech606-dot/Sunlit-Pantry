// js/icons.js
/**
 * Sunlit Pantry — Crisp SVG Icon System
 * Replaces plain text emojis with modern, elegant SVG icons.
 */

function svg(paths, size = 18, extraClass = '', viewBox = '0 0 24 24', fill = 'none', stroke = 'currentColor') {
  return `<svg class="svg-icon ${extraClass}" width="${size}" height="${size}" viewBox="${viewBox}" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

export const ICONS = {
  // Brand honey / pantry jar
  honeyJar: (size = 20, cls = '') => svg(`
    <path d="M7 3h10v2a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3z" fill="currentColor" fill-opacity="0.2"/>
    <path d="M6 7h12l1 4c.5 2 0 4-1 6l-1 4H8l-1-4c-1-2-1.5-4-1-6l1-4z"/>
    <path d="M12 11c-1 1-1 2-1 3a2 2 0 0 0 4 0c0-1 0-2-1-3l-2-2z" fill="currentColor"/>
  `, size, cls),

  // Search magnifying glass
  search: (size = 18, cls = '') => svg(`
    <circle cx="11" cy="11" r="8"/>
    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
  `, size, cls),

  // Clock / Cook time
  clock: (size = 16, cls = '') => svg(`
    <circle cx="12" cy="12" r="10"/>
    <polyline points="12 6 12 12 16 14"/>
  `, size, cls),

  // Servings / People
  users: (size = 16, cls = '') => svg(`
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  `, size, cls),

  // Tag / Difficulty
  tag: (size = 16, cls = '') => svg(`
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
    <line x1="7" y1="7" x2="7.01" y2="7"/>
  `, size, cls),

  // Calendar / Meal Planner
  calendar: (size = 18, cls = '') => svg(`
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
    <line x1="16" y1="2" x2="16" y2="6"/>
    <line x1="8" y1="2" x2="8" y2="6"/>
    <line x1="3" y1="10" x2="21" y2="10"/>
  `, size, cls),

  // Heart (favorite)
  heart: (size = 18, filled = false, cls = '') => svg(`
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
  `, size, cls, '0 0 24 24', filled ? 'currentColor' : 'none'),

  // Star rating
  star: (size = 16, filled = false, cls = '') => svg(`
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  `, size, cls, '0 0 24 24', filled ? 'currentColor' : 'none'),

  // Trash / Delete
  trash: (size = 16, cls = '') => svg(`
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    <line x1="10" y1="11" x2="10" y2="17"/>
    <line x1="14" y1="11" x2="14" y2="17"/>
  `, size, cls),

  // Edit pencil
  edit: (size = 16, cls = '') => svg(`
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  `, size, cls),

  // Plus
  plus: (size = 16, cls = '') => svg(`
    <line x1="12" y1="5" x2="12" y2="19"/>
    <line x1="5" y1="12" x2="19" y2="12"/>
  `, size, cls),

  // Shopping cart / Basket
  shoppingCart: (size = 22, cls = '') => svg(`
    <circle cx="9" cy="21" r="1"/>
    <circle cx="20" cy="21" r="1"/>
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
  `, size, cls),

  // Recipe book
  book: (size = 36, cls = '') => svg(`
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  `, size, cls),

  // Sparkles / Featured
  sparkles: (size = 16, cls = '') => svg(`
    <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/>
  `, size, cls, '0 0 24 24', 'currentColor'),

  // Checkmark
  check: (size = 16, cls = '') => svg(`
    <polyline points="20 6 9 17 4 12"/>
  `, size, cls),

  // Alert / Warning
  alertCircle: (size = 20, cls = '') => svg(`
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" y1="8" x2="12" y2="12"/>
    <line x1="12" y1="16" x2="12.01" y2="16"/>
  `, size, cls),

  // Info
  info: (size = 18, cls = '') => svg(`
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" y1="16" x2="12" y2="12"/>
    <line x1="12" y1="8" x2="12.01" y2="8"/>
  `, size, cls),

  // Chef Hat
  chefHat: (size = 32, cls = '') => svg(`
    <path d="M6 13.8a4.5 4.5 0 1 1 2.3-8.4 5.5 5.5 0 0 1 7.4 0 4.5 4.5 0 1 1 2.3 8.4"/>
    <path d="M6 17h12a2 2 0 0 1 2 2v2H4v-2a2 2 0 0 1 2-2z"/>
  `, size, cls),

  // Utensils (Cooking placeholder)
  utensils: (size = 38, cls = '') => svg(`
    <path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2"/>
    <line x1="15" y1="11" x2="15" y2="22"/>
    <path d="M6 2v20"/>
    <path d="M9 2v4a3 3 0 0 1-6 0V2"/>
  `, size, cls),

  // Cooking pot
  cookingPot: (size = 38, cls = '') => svg(`
    <path d="M2 12h20"/>
    <path d="M20 12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-6"/>
    <path d="M8 8a4 4 0 0 1 8 0"/>
    <line x1="12" y1="2" x2="12" y2="4"/>
  `, size, cls),

  // Soup bowl
  soup: (size = 38, cls = '') => svg(`
    <path d="M2 12a10 10 0 0 0 20 0H2z"/>
    <path d="M7 4c0 1.5.5 2.5 1.5 3.5"/>
    <path d="M12 3c0 1.5.5 2.5 1.5 3.5"/>
    <path d="M17 4c0 1.5.5 2.5 1.5 3.5"/>
  `, size, cls),

  // Coffee / Beverage
  coffee: (size = 38, cls = '') => svg(`
    <path d="M18 8h1a4 4 0 0 1 0 8h-1"/>
    <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/>
    <line x1="6" y1="1" x2="6" y2="4"/>
    <line x1="10" y1="1" x2="10" y2="4"/>
    <line x1="14" y1="1" x2="14" y2="4"/>
  `, size, cls),

  // Bakery / Bread
  bread: (size = 38, cls = '') => svg(`
    <path d="M4 11c0-4 4-8 8-8s8 4 8 8c0 3-1 6-3 8H7c-2-2-3-5-3-8z"/>
    <line x1="9" y1="7" x2="8" y2="10"/>
    <line x1="15" y1="7" x2="16" y2="10"/>
  `, size, cls),

  // Dessert / Cake
  dessert: (size = 38, cls = '') => svg(`
    <path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/>
    <path d="M4 16s2-1 4-1 4 1 4 1 2-1 4-1 4 1 4 1"/>
    <circle cx="12" cy="4" r="2"/>
    <line x1="12" y1="6" x2="12" y2="11"/>
  `, size, cls)
};
