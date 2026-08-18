// js/meal-planner.js
import { initNav }     from './nav.js';
import { supabase }    from './supabaseClient.js';
import { requireAuth } from './auth.js';

initNav('planner');

// ── DOM ───────────────────────────────────────────────────────────────────────
const plannerLoading   = document.getElementById('planner-loading');
const plannerContent   = document.getElementById('planner-content');
const plannerWeekGrid  = document.getElementById('planner-week-grid');
const plannerWeekLabel = document.getElementById('planner-week-label');
const plannerWeekEmpty = document.getElementById('planner-week-empty');
const shoppingPanel    = document.getElementById('shopping-list-panel');
const shoppingBody     = document.getElementById('shopping-list-body');
const btnPrev          = document.getElementById('btn-prev-week');
const btnNext          = document.getElementById('btn-next-week');

// ── State ─────────────────────────────────────────────────────────────────────
let currentUser   = null;
let allRecipes    = [];        // [{ id, title, ingredients }]
let weekOffset    = 0;         // 0 = this week, -1 = last, +1 = next, …
let weekEntries   = [];        // meal_plan_entries for the visible week

// ── Date helpers ──────────────────────────────────────────────────────────────
/** Return Monday of the week containing `date`, shifted by `offset` weeks */
function getWeekMonday(offset = 0) {
  const d = new Date();
  // Move to Monday of current week
  const day = d.getDay(); // 0=Sun … 6=Sat
  const diff = (day === 0 ? -6 : 1 - day); // days to subtract to reach Monday
  d.setDate(d.getDate() + diff + offset * 7);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function formatDate(date) {
  return date.toLocaleDateString(undefined, { month:'short', day:'numeric' });
}

function formatDateLong(date) {
  return date.toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' });
}

const DAY_NAMES = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

// ── Boot ──────────────────────────────────────────────────────────────────────
async function init() {
  currentUser = await requireAuth();
  if (!currentUser) return;

  // Fetch all recipes once (for the <select>)
  const { data: recipes, error: recErr } = await supabase
    .from('recipes')
    .select('id, title, ingredients')
    .order('title', { ascending: true });

  if (recErr) console.error('Recipe load error:', recErr);
  allRecipes = recipes || [];

  plannerLoading.style.display = 'none';
  plannerContent.style.display = 'block';

  btnPrev.addEventListener('click', () => { weekOffset--; renderWeek(); });
  btnNext.addEventListener('click', () => { weekOffset++; renderWeek(); });

  await renderWeek();
}

// ── Fetch entries for the visible week ────────────────────────────────────────
async function fetchWeekEntries() {
  const monday = getWeekMonday(weekOffset);
  const sunday = addDays(monday, 6);
  const from   = toISODate(monday);
  const to     = toISODate(sunday);

  const { data, error } = await supabase
    .from('meal_plan_entries')
    .select(`
      id, plan_date, recipe_id,
      recipes:recipe_id ( id, title, ingredients )
    `)
    .eq('user_id', currentUser.id)
    .gte('plan_date', from)
    .lte('plan_date', to)
    .order('created_at', { ascending: true });

  if (error) { console.error('Week fetch error:', error); return []; }
  return data || [];
}

// ── Render whole week ─────────────────────────────────────────────────────────
async function renderWeek() {
  plannerWeekGrid.innerHTML = '<p style="padding:1rem;color:var(--charcoal-light);">Loading…</p>';
  plannerWeekEmpty.style.display  = 'none';
  shoppingPanel.style.display     = 'none';

  weekEntries = await fetchWeekEntries();

  // Week heading
  const monday = getWeekMonday(weekOffset);
  const sunday = addDays(monday, 6);
  plannerWeekLabel.textContent = `${formatDateLong(monday)} – ${formatDateLong(sunday)}`;

  // Build grid HTML
  plannerWeekGrid.innerHTML = '';
  for (let i = 0; i < 7; i++) {
    const dayDate  = addDays(monday, i);
    const dateStr  = toISODate(dayDate);
    const dayName  = DAY_NAMES[i];
    const isToday  = dateStr === toISODate(new Date());

    const dayCard  = document.createElement('div');
    dayCard.className  = 'glass planner-day-card' + (isToday ? ' planner-day-today' : '');
    dayCard.dataset.date = dateStr;

    renderDayCard(dayCard, dayDate, dayName, isToday);
    plannerWeekGrid.appendChild(dayCard);
  }

  // Empty state / shopping list
  const hasAnything = weekEntries.length > 0;
  plannerWeekEmpty.style.display = hasAnything ? 'none' : 'flex';
  if (hasAnything) renderShoppingList();
}

// ── Render a single day card ──────────────────────────────────────────────────
function renderDayCard(cardEl, dayDate, dayName, isToday) {
  const dateStr   = toISODate(dayDate);
  const entries   = weekEntries.filter(e => e.plan_date === dateStr);

  // Build <select> options
  const options = allRecipes.map(r =>
    `<option value="${escapeHtml(r.id)}">${escapeHtml(r.title)}</option>`
  ).join('');

  const selectId = `select-${dateStr}`;
  const btnId    = `add-btn-${dateStr}`;

  cardEl.innerHTML = `
    <div class="planner-day-header">
      <span class="planner-day-name${isToday ? ' planner-today-badge' : ''}">${dayName}</span>
      <span class="planner-day-date">${formatDate(dayDate)}</span>
    </div>

    <ul class="planner-recipe-list" id="list-${dateStr}">
      ${entries.length === 0
        ? '<li class="planner-no-recipes">Nothing planned</li>'
        : entries.map(entry => renderEntryHtml(entry)).join('')}
    </ul>

    ${allRecipes.length > 0 ? `
      <div class="planner-add-row">
        <select id="${selectId}" class="planner-recipe-select">
          <option value="">— pick a recipe —</option>
          ${options}
        </select>
        <button id="${btnId}" class="btn btn-primary btn-sm planner-add-btn" type="button" data-date="${dateStr}">Add</button>
      </div>
    ` : `<p class="text-muted" style="font-size:0.85rem;">No recipes in the pantry yet.</p>`}
  `;

  // Wire up remove buttons
  cardEl.querySelectorAll('.planner-remove-btn').forEach(btn => {
    btn.addEventListener('click', () => handleRemoveEntry(btn.dataset.entryId, dateStr));
  });

  // Wire up Add button
  const addBtn = cardEl.querySelector(`#${CSS.escape(btnId)}`);
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      const sel = cardEl.querySelector(`#${CSS.escape(selectId)}`);
      handleAddEntry(dateStr, sel?.value, cardEl);
    });
  }
}

function renderEntryHtml(entry) {
  const title = entry.recipes?.title || 'Recipe';
  return `
    <li class="planner-recipe-entry" data-entry-id="${entry.id}">
      <a href="recipe.html?id=${encodeURIComponent(entry.recipe_id)}" class="planner-recipe-title">${escapeHtml(title)}</a>
      <button class="planner-remove-btn" data-entry-id="${entry.id}" type="button" aria-label="Remove ${escapeHtml(title)} from this day" title="Remove">×</button>
    </li>`;
}

// ── Add entry ─────────────────────────────────────────────────────────────────
async function handleAddEntry(dateStr, recipeId, cardEl) {
  if (!recipeId) { alert('Please select a recipe first.'); return; }

  const addBtn = cardEl.querySelector('.planner-add-btn');
  if (addBtn) { addBtn.disabled = true; addBtn.textContent = '…'; }

  const { data, error } = await supabase
    .from('meal_plan_entries')
    .insert({ user_id: currentUser.id, recipe_id: recipeId, plan_date: dateStr })
    .select(`id, plan_date, recipe_id, recipes:recipe_id ( id, title, ingredients )`)
    .single();

  if (addBtn) { addBtn.disabled = false; addBtn.textContent = 'Add'; }

  if (error) {
    if (error.code === '23505') {
      alert('That recipe is already planned for this day.');
    } else {
      alert('Could not add: ' + error.message);
    }
    return;
  }

  // Update local state
  weekEntries.push(data);

  // Re-render just this day card
  const [y, m, d] = dateStr.split('-').map(Number);
  const dayDate  = new Date(y, m - 1, d);
  const dayIndex = (dayDate.getDay() + 6) % 7; // 0=Mon … 6=Sun
  const isToday  = dateStr === toISODate(new Date());
  renderDayCard(cardEl, dayDate, DAY_NAMES[dayIndex], isToday);

  // Update shopping list
  plannerWeekEmpty.style.display = 'none';
  renderShoppingList();
  shoppingPanel.style.display = 'block';
}

// ── Remove entry ──────────────────────────────────────────────────────────────
async function handleRemoveEntry(entryId, dateStr) {
  const { error } = await supabase
    .from('meal_plan_entries')
    .delete()
    .eq('id', entryId)
    .eq('user_id', currentUser.id);

  if (error) { alert('Could not remove: ' + error.message); return; }

  // Update local state
  weekEntries = weekEntries.filter(e => e.id !== entryId);

  // Re-render that day card
  const cardEl = plannerWeekGrid.querySelector(`[data-date="${dateStr}"]`);
  if (cardEl) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dayDate  = new Date(y, m - 1, d);
    const dayIndex = (dayDate.getDay() + 6) % 7;
    const isToday  = dateStr === toISODate(new Date());
    renderDayCard(cardEl, dayDate, DAY_NAMES[dayIndex], isToday);
  }

  // Show/hide empty state & shopping list
  if (weekEntries.length === 0) {
    plannerWeekEmpty.style.display = 'flex';
    shoppingPanel.style.display    = 'none';
  } else {
    renderShoppingList();
  }
}

// ── Shopping list ─────────────────────────────────────────────────────────────
function renderShoppingList() {
  shoppingPanel.style.display = 'block';

  // Deduplicate recipes (same recipe on multiple days → list once)
  const seen    = new Set();
  const recipes = [];
  for (const entry of weekEntries) {
    if (entry.recipes && !seen.has(entry.recipe_id)) {
      seen.add(entry.recipe_id);
      recipes.push(entry.recipes);
    }
  }

  if (recipes.length === 0) {
    shoppingPanel.style.display = 'none';
    return;
  }

  shoppingBody.innerHTML = recipes.map((recipe, ri) => {
    let ingredients = [];
    try {
      ingredients = Array.isArray(recipe.ingredients)
        ? recipe.ingredients
        : JSON.parse(recipe.ingredients || '[]');
    } catch(e) { ingredients = []; }

    const ingHtml = ingredients.length > 0
      ? ingredients.map((item, ii) => `
          <li class="shopping-ingredient-item">
            <input type="checkbox" id="shop-${ri}-${ii}" class="ingredient-checkbox" style="flex-shrink:0;">
            <label for="shop-${ri}-${ii}" class="ingredient-text">${escapeHtml(item)}</label>
          </li>`).join('')
      : `<li style="color:var(--charcoal-light);font-size:0.9rem;padding:0.25rem 0;">No ingredients listed for this recipe.</li>`;

    return `
      <div class="shopping-recipe-group">
        <div class="shopping-recipe-name">
          <a href="recipe.html?id=${encodeURIComponent(recipe.id)}" class="shopping-recipe-link">${escapeHtml(recipe.title)}</a>
        </div>
        <ul class="shopping-ingredient-list">
          ${ingHtml}
        </ul>
      </div>`;
  }).join('');

  // Checkbox visual feedback (session-only, no persistence needed)
  shoppingBody.querySelectorAll('.ingredient-checkbox').forEach(cb => {
    cb.addEventListener('change', e => {
      const label = e.target.nextElementSibling;
      if (label) {
        label.style.textDecoration = e.target.checked ? 'line-through' : 'none';
        label.style.opacity        = e.target.checked ? '0.5' : '1';
      }
    });
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

init();
