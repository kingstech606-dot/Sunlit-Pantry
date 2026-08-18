// js/favorites.js
import { initNav } from './nav.js';
import { supabase } from './supabaseClient.js';
import { requireAuth } from './auth.js';
import { getRecipeVisualHtml } from './imageHelper.js';
import { ICONS } from './icons.js';

initNav('favorites');

const favoritesLoading = document.getElementById('favorites-loading');
const favoritesEmpty = document.getElementById('favorites-empty');
const favoritesGrid = document.getElementById('favorites-grid');

async function init() {
  // Protected: redirect to login if not authenticated
  const user = await requireAuth();
  if (!user) return;

  await loadFavorites(user.id);
}

async function loadFavorites(userId) {
  try {
    // Join favorites with recipes (and the recipe's profile)
    const { data, error } = await supabase
      .from('favorites')
      .select(`
        recipe_id,
        created_at,
        recipes:recipe_id (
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
            id,
            username,
            avatar_url
          )
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    favoritesLoading.style.display = 'none';

    if (error) {
      console.error('Error loading favorites:', error);
      favoritesEmpty.style.display = 'flex';
      return;
    }

    // Filter out any nulls (deleted recipes)
    const validFavorites = (data || []).filter(f => f.recipes);

    if (validFavorites.length === 0) {
      favoritesEmpty.style.display = 'flex';
      return;
    }

    favoritesGrid.style.display = 'grid';
    favoritesGrid.innerHTML = validFavorites.map(fav => {
      const recipe = fav.recipes;
      const authorName = recipe.profiles?.username || 'Pantry Chef';
      const authorId = recipe.profiles?.id || recipe.user_id;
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
                  <a href="profile.html?id=${encodeURIComponent(authorId)}"
                     onclick="event.stopPropagation()"
                     style="color:var(--plum); font-weight:700; font-size:0.85rem; transition:color 0.2s;"
                     onmouseover="this.style.color='var(--tomato)'"
                     onmouseout="this.style.color='var(--plum)'"
                  >${escapeHtml(authorName)}</a>
                </div>
                <span style="font-weight: 700; color: var(--tomato);">Read →</span>
              </div>
            </div>
          </a>
        </article>
      `;
    }).join('');

  } catch (err) {
    console.error('Unexpected error loading favorites:', err);
    favoritesLoading.style.display = 'none';
    favoritesEmpty.style.display = 'flex';
  }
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
