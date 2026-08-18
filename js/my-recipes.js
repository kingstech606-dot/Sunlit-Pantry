// js/my-recipes.js
import { initNav } from './nav.js';
import { requireAuth } from './auth.js';
import { supabase } from './supabaseClient.js';
import { getRecipeVisualHtml } from './imageHelper.js';
import { ICONS } from './icons.js';

const loadingEl = document.getElementById('my-recipes-loading');
const emptyEl = document.getElementById('my-recipes-empty');
const gridEl = document.getElementById('my-recipes-grid');

const deleteModal = document.getElementById('delete-modal');
const btnCancelModal = document.getElementById('btn-cancel-modal');
const btnConfirmModal = document.getElementById('btn-confirm-modal');

let recipeToDeleteId = null;

async function init() {
  const user = await requireAuth();
  if (!user) return;

  initNav('my-recipes');
  await loadUserRecipes(user.id);
}

async function loadUserRecipes(userId) {
  try {
    const { data: recipes, error } = await supabase
      .from('recipes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    loadingEl.style.display = 'none';

    if (error) {
      console.error('Error fetching user recipes:', error);
      loadingEl.style.display = 'block';
      loadingEl.innerHTML = `
        <div class="empty-state-icon" style="color:var(--tomato);">${ICONS.alertCircle(48)}</div>
        <h3>Failed to load your recipes</h3>
        <p class="text-muted">${escapeHtml(error.message)}</p>
      `;
      return;
    }

    if (!recipes || recipes.length === 0) {
      emptyEl.style.display = 'flex';
      gridEl.style.display = 'none';
      return;
    }

    emptyEl.style.display = 'none';
    gridEl.style.display = 'grid';
    renderRecipeCards(recipes);

  } catch (err) {
    console.error('Unexpected error:', err);
    loadingEl.style.display = 'block';
    loadingEl.innerHTML = `
      <div class="empty-state-icon" style="color:var(--tomato);">${ICONS.alertCircle(48)}</div>
      <h3>Something went wrong</h3>
      <p class="text-muted">${escapeHtml(err.message)}</p>
    `;
  }
}

function renderRecipeCards(recipes) {
  gridEl.innerHTML = recipes.map(recipe => {
    const diffClass = getDifficultyClass(recipe.difficulty);
    const visualHtml = getRecipeVisualHtml(recipe, false);

    return `
      <article class="glass recipe-card" id="recipe-card-${recipe.id}">
        <div class="card-img-wrap">
          ${visualHtml}
        </div>

        <div class="card-body">
          <div class="card-tags">
            ${recipe.category ? `<span class="tag-badge tag-category">${escapeHtml(recipe.category)}</span>` : ''}
            ${recipe.cuisine ? `<span class="tag-badge tag-cuisine">${escapeHtml(recipe.cuisine)}</span>` : ''}
          </div>

          <h3 class="card-title font-display">
            <a href="recipe.html?id=${recipe.id}">${escapeHtml(recipe.title)}</a>
          </h3>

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
            <a href="recipe.html?id=${recipe.id}" class="btn btn-glass btn-sm">
              View
            </a>
            <div class="card-actions">
              <a href="recipe-form.html?id=${recipe.id}" class="btn btn-secondary btn-sm" title="Edit recipe">
                ${ICONS.edit(13)} Edit
              </a>
              <button 
                class="btn btn-danger-glass btn-sm btn-delete-item" 
                data-id="${recipe.id}" 
                title="Delete recipe"
                type="button"
                style="display:inline-flex;align-items:center;justify-content:center;padding:0.45rem 0.65rem;"
              >
                ${ICONS.trash(14)}
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');

  // Attach delete button listeners
  gridEl.querySelectorAll('.btn-delete-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      recipeToDeleteId = btn.getAttribute('data-id');
      deleteModal.classList.add('open');
    });
  });
}

// Modal handling
btnCancelModal.addEventListener('click', () => {
  recipeToDeleteId = null;
  deleteModal.classList.remove('open');
});

btnConfirmModal.addEventListener('click', async () => {
  if (!recipeToDeleteId) return;

  btnConfirmModal.disabled = true;
  btnConfirmModal.textContent = 'Deleting...';

  try {
    const { error } = await supabase
      .from('recipes')
      .delete()
      .eq('id', recipeToDeleteId);

    if (error) {
      alert('Could not delete recipe: ' + error.message);
    } else {
      // Remove card from UI
      const card = document.getElementById(`recipe-card-${recipeToDeleteId}`);
      if (card) card.remove();

      // Check if grid is now empty
      if (gridEl.children.length === 0) {
        gridEl.style.display = 'none';
        emptyEl.style.display = 'flex';
      }
    }
  } catch (err) {
    alert('Error: ' + err.message);
  } finally {
    btnConfirmModal.disabled = false;
    btnConfirmModal.textContent = 'Yes, Delete';
    deleteModal.classList.remove('open');
    recipeToDeleteId = null;
  }
});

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
