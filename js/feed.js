// js/feed.js
import { initNav } from './nav.js';
import { supabase } from './supabaseClient.js';
import { getRecipeVisualHtml } from './imageHelper.js';
import { ICONS } from './icons.js';

// Initialize navigation
initNav('feed');

// Main Layout Sections & Containers
const heroSection = document.getElementById('hero-section');
const feedGrid = document.getElementById('feed-grid');
const feedLoading = document.getElementById('feed-loading');
const emptyState = document.getElementById('empty-state');
const noResultsState = document.getElementById('no-results-state');

// Filter & Search Controls
const filterPanel = document.getElementById('filter-panel');
const searchInput = document.getElementById('feed-search-input');
const btnSearchClear = document.getElementById('btn-search-clear');
const selectCategory = document.getElementById('filter-category');
const selectCuisine = document.getElementById('filter-cuisine');
const selectDifficulty = document.getElementById('filter-difficulty');
const selectCookTime = document.getElementById('filter-cooktime');
const selectSortBy = document.getElementById('sort-by');

// Results Meta Bar & Clear Buttons
const resultsMetaBar = document.getElementById('results-meta-bar');
const resultsCount = document.getElementById('results-count');
const btnClearFilters = document.getElementById('btn-clear-filters');
const btnNoResultsClear = document.getElementById('btn-no-results-clear');

// State Tracking
let totalDatabaseCount = 0;
let isInitialLoad = true;
let debounceTimer = null;

async function init() {
  setupEventListeners();
  await loadFeed();
}

function setupEventListeners() {
  // Search input with 350ms debounce
  searchInput.addEventListener('input', () => {
    const hasText = searchInput.value.trim().length > 0;
    btnSearchClear.style.display = hasText ? 'flex' : 'none';

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      loadFeed();
    }, 350);
  });

  // Search clear button
  btnSearchClear.addEventListener('click', () => {
    searchInput.value = '';
    btnSearchClear.style.display = 'none';
    searchInput.focus();
    loadFeed();
  });

  // Filter & Sort dropdown changes
  const dropdowns = [selectCategory, selectCuisine, selectDifficulty, selectCookTime, selectSortBy];
  dropdowns.forEach(dropdown => {
    dropdown.addEventListener('change', () => {
      loadFeed();
    });
  });

  // Clear filters action buttons
  btnClearFilters.addEventListener('click', resetAllFilters);
  btnNoResultsClear.addEventListener('click', resetAllFilters);
}

function resetAllFilters() {
  searchInput.value = '';
  btnSearchClear.style.display = 'none';
  selectCategory.value = '';
  selectCuisine.value = '';
  selectDifficulty.value = '';
  selectCookTime.value = '';
  selectSortBy.value = 'newest';
  loadFeed();
}

function isFilterOrSearchActive() {
  const search = searchInput.value.trim();
  const category = selectCategory.value;
  const cuisine = selectCuisine.value;
  const difficulty = selectDifficulty.value;
  const cookTime = selectCookTime.value;
  const sortBy = selectSortBy.value;

  return Boolean(search || category || cuisine || difficulty || cookTime || sortBy !== 'newest');
}

async function loadFeed() {
  const search = searchInput.value.trim();
  const category = selectCategory.value;
  const cuisine = selectCuisine.value;
  const difficulty = selectDifficulty.value;
  const cookTime = selectCookTime.value;
  const sortBy = selectSortBy.value;

  const isFiltered = isFilterOrSearchActive();

  // Sync toolbar visibility
  btnSearchClear.style.display = search ? 'flex' : 'none';
  btnClearFilters.style.display = isFiltered ? 'inline-flex' : 'none';

  try {
    // Initial fetch to check total recipes & populate dynamic cuisines
    if (isInitialLoad) {
      await loadInitialMetadata();
      isInitialLoad = false;
    }

    // State 1: No recipes exist at all in database
    if (totalDatabaseCount === 0) {
      feedLoading.style.display = 'none';
      filterPanel.style.display = 'none';
      resultsMetaBar.style.display = 'none';
      heroSection.style.display = 'none';
      feedGrid.style.display = 'none';
      noResultsState.style.display = 'none';
      emptyState.style.display = 'flex';
      return;
    }

    // Display controls and results toolbar
    emptyState.style.display = 'none';
    filterPanel.style.display = 'flex';
    resultsMetaBar.style.display = 'flex';

    // Construct single unified Supabase query
    let query = supabase
      .from('recipes')
      .select(`
        id,
        title,
        description,
        cook_time_minutes,
        servings,
        difficulty,
        cuisine,
        category,
        image_url,
        created_at,
        profiles:user_id (
          username,
          avatar_url
        )
      `);

    // 1. Search Query: case-insensitive partial match on title OR description
    if (search) {
      const sanitized = search.replace(/[,()]/g, ' ').trim();
      if (sanitized) {
        query = query.or(`title.ilike.%${sanitized}%,description.ilike.%${sanitized}%`);
      }
    }

    // 2. Category Filter
    if (category) {
      query = query.eq('category', category);
    }

    // 3. Cuisine Filter
    if (cuisine) {
      query = query.eq('cuisine', cuisine);
    }

    // 4. Difficulty Filter
    if (difficulty) {
      query = query.eq('difficulty', difficulty);
    }

    // 5. Cook Time Filter (Under X minutes)
    if (cookTime) {
      const maxTime = parseInt(cookTime, 10);
      if (!isNaN(maxTime)) {
        query = query.lte('cook_time_minutes', maxTime);
      }
    }

    // 6. Sort Order
    if (sortBy === 'quickest') {
      query = query.order('cook_time_minutes', { ascending: true, nullsFirst: false });
    } else if (sortBy === 'alphabetical') {
      query = query.order('title', { ascending: true });
    } else {
      // Default: Newest first
      query = query.order('created_at', { ascending: false });
    }

    const { data: recipes, error } = await query;

    feedLoading.style.display = 'none';

    if (error) {
      console.error('Error fetching recipes:', error);
      showFeedError(error.message);
      return;
    }

    const count = recipes ? recipes.length : 0;

    // Update Result Count text
    if (isFiltered) {
      resultsCount.textContent = `${count} ${count === 1 ? 'recipe' : 'recipes'} found`;
    } else {
      resultsCount.textContent = `${count} ${count === 1 ? 'recipe' : 'recipes'} in the pantry`;
    }

    // State 2: Recipes exist in DB, but none match current search/filters
    if (!recipes || recipes.length === 0) {
      heroSection.style.display = 'none';
      feedGrid.style.display = 'none';
      noResultsState.style.display = 'flex';
      return;
    }

    noResultsState.style.display = 'none';

    // When filters/search/non-default sort are active, show all matches directly in grid
    if (isFiltered) {
      heroSection.style.display = 'none';
      renderGrid(recipes, false);
    } else {
      // Default unfiltered feed: Featured Hero for most recent recipe + Grid for rest
      const featuredRecipe = recipes[0];
      renderHero(featuredRecipe);

      const gridRecipes = recipes.length > 1 ? recipes.slice(1) : recipes;
      renderGrid(gridRecipes, recipes.length === 1);
    }

  } catch (err) {
    console.error('Unexpected error loading feed:', err);
    showFeedError(err.message);
  }
}

async function loadInitialMetadata() {
  try {
    const { data, error, count } = await supabase
      .from('recipes')
      .select('id, cuisine', { count: 'exact' });

    if (!error && data) {
      totalDatabaseCount = count !== null ? count : data.length;

      // Extract and de-duplicate unique non-empty cuisines
      const cuisines = data
        .map(r => r.cuisine)
        .filter(c => typeof c === 'string' && c.trim().length > 0)
        .map(c => c.trim());

      const uniqueCuisines = Array.from(new Set(cuisines)).sort((a, b) => a.localeCompare(b));

      // Populate dynamic cuisine options
      const currentSelection = selectCuisine.value;
      selectCuisine.innerHTML = '<option value="">All Cuisines</option>' + 
        uniqueCuisines.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');

      if (currentSelection && uniqueCuisines.includes(currentSelection)) {
        selectCuisine.value = currentSelection;
      }
    }
  } catch (err) {
    console.warn('Could not fetch initial cuisine metadata:', err);
  }
}

function renderHero(recipe) {
  const authorName = recipe.profiles?.username || 'Pantry Chef';
  const initial = authorName.charAt(0).toUpperCase();
  const diffClass = getDifficultyClass(recipe.difficulty);
  const visualHtml = getRecipeVisualHtml(recipe, true);

  heroSection.style.display = 'block';
  heroSection.innerHTML = `
    <article class="glass hero-card">
      <div class="hero-img-wrap">
        <span class="hero-badge-floating">
          ${ICONS.sparkles(14, 'svg-icon-tomato')}
          <span>Featured Heirloom</span>
        </span>
        ${visualHtml}
      </div>

      <div class="hero-content">
        <div class="hero-tags">
          ${recipe.category ? `<span class="tag-badge tag-category">${escapeHtml(recipe.category)}</span>` : ''}
          ${recipe.cuisine ? `<span class="tag-badge tag-cuisine">${escapeHtml(recipe.cuisine)}</span>` : ''}
        </div>

        <h2 class="hero-title font-display">
          <a href="recipe.html?id=${recipe.id}">${escapeHtml(recipe.title)}</a>
        </h2>

        <p class="hero-description">${escapeHtml(recipe.description || 'A cherished recipe crafted with care and seasonal ingredients.')}</p>

        <div class="hero-meta-row">
          ${recipe.cook_time_minutes ? `
            <span class="chip-mono" title="Cook time">
              ${ICONS.clock(13)} ${recipe.cook_time_minutes}m
            </span>
          ` : ''}
          ${recipe.servings ? `
            <span class="chip-mono" title="Servings">
              ${ICONS.users(13)} ${recipe.servings} ${recipe.servings === 1 ? 'serving' : 'servings'}
            </span>
          ` : ''}
          ${recipe.difficulty ? `
            <span class="chip-mono ${diffClass}" title="Difficulty">
              ${ICONS.tag(13)} ${escapeHtml(recipe.difficulty)}
            </span>
          ` : ''}
        </div>

        <div class="hero-footer">
          <div class="author-chip">
            <span class="avatar-circle">${escapeHtml(initial)}</span>
            <span>By ${escapeHtml(authorName)}</span>
          </div>

          <a href="recipe.html?id=${recipe.id}" class="btn btn-primary">
            View Recipe →
          </a>
        </div>
      </div>
    </article>
  `;
}

function renderGrid(recipesList, isSingleRecipe) {
  feedGrid.style.display = 'grid';

  if (isSingleRecipe) {
    feedGrid.innerHTML = `
      <div class="glass" style="grid-column: 1 / -1; padding: 2rem; text-align: center;">
        <p class="text-charcoal" style="font-weight: 600; font-size: 1.1rem; margin-bottom: 0.75rem;">
          Looking for more inspiration?
        </p>
        <p class="text-muted" style="margin-bottom: 1.25rem;">
          You are viewing our inaugural recipe! Add your own family classics to expand the pantry.
        </p>
        <a href="recipe-form.html" class="btn btn-secondary btn-sm">${ICONS.plus(14)} Share Another Recipe</a>
      </div>
    `;
    return;
  }

  feedGrid.innerHTML = recipesList.map(recipe => {
    const authorName = recipe.profiles?.username || 'Pantry Chef';
    const initial = authorName.charAt(0).toUpperCase();
    const diffClass = getDifficultyClass(recipe.difficulty);
    const visualHtml = getRecipeVisualHtml(recipe, false);

    return `
      <article class="glass glass-interactive recipe-card">
        <a href="recipe.html?id=${recipe.id}" style="display: contents;">
          <div class="card-img-wrap">
            ${visualHtml}
          </div>

          <div class="card-body">
            <div class="card-tags">
              ${recipe.category ? `<span class="tag-badge tag-category">${escapeHtml(recipe.category)}</span>` : ''}
              ${recipe.cuisine ? `<span class="tag-badge tag-cuisine">${escapeHtml(recipe.cuisine)}</span>` : ''}
            </div>

            <h3 class="card-title font-display">${escapeHtml(recipe.title)}</h3>

            ${recipe.description ? `
              <p class="card-desc">${escapeHtml(recipe.description)}</p>
            ` : ''}

            <div class="card-meta-chips">
              ${recipe.cook_time_minutes ? `
                <span class="chip-mono">${ICONS.clock(12)} ${recipe.cook_time_minutes}m</span>
              ` : ''}
              ${recipe.servings ? `
                <span class="chip-mono">${ICONS.users(12)} ${recipe.servings}</span>
              ` : ''}
              ${recipe.difficulty ? `
                <span class="chip-mono ${diffClass}">${ICONS.tag(12)} ${escapeHtml(recipe.difficulty)}</span>
              ` : ''}
            </div>

            <div class="card-footer">
              <div class="author-chip">
                <span class="avatar-circle" style="width: 22px; height: 22px; font-size: 0.65rem;">${escapeHtml(initial)}</span>
                <span>${escapeHtml(authorName)}</span>
              </div>
              <span style="font-weight: 700; color: var(--tomato);">Read →</span>
            </div>
          </div>
        </a>
      </article>
    `;
  }).join('');
}

function showFeedError(message) {
  feedLoading.style.display = 'block';
  feedLoading.innerHTML = `
    <div class="empty-state-icon" style="color:var(--tomato);">${ICONS.alertCircle(48)}</div>
    <h3>Unable to load recipes</h3>
    <p class="text-muted">${escapeHtml(message || 'An unexpected error occurred.')}</p>
  `;
}

function getDifficultyClass(diff) {
  if (!diff) return '';
  const d = diff.toLowerCase();
  if (d === 'easy') return 'diff-easy';
  if (d === 'medium') return 'diff-medium';
  if (d === 'hard') return 'diff-hard';
  return '';
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

init();
