// js/recipe.js
import { initNav } from './nav.js';
import { supabase } from './supabaseClient.js';
import { getCurrentUser } from './auth.js';
import { setupRecipeImage } from './imageHelper.js';
import { ICONS } from './icons.js';

initNav();

// ── DOM refs ──────────────────────────────────────────────────────────────────
const recipeLoading   = document.getElementById('recipe-loading');
const recipeError     = document.getElementById('recipe-error');
const recipeErrorMsg  = document.getElementById('recipe-error-msg');
const recipeContent   = document.getElementById('recipe-content');

const recipeTags      = document.getElementById('recipe-tags');
const recipeTitle     = document.getElementById('recipe-title');
const recipeDesc      = document.getElementById('recipe-desc');
const recipeImg       = document.getElementById('recipe-img');
const recipeImgWrap   = document.getElementById('recipe-img-wrap');
const recipeMetaChips = document.getElementById('recipe-meta-chips');
const authorAvatar    = document.getElementById('author-avatar');
const authorNameLink  = document.getElementById('author-name-link');
const recipeDate      = document.getElementById('recipe-date');

const ingredientsList = document.getElementById('ingredients-list');
const stepsList       = document.getElementById('steps-list');

const ownerActions    = document.getElementById('owner-actions');
const btnEditRecipe   = document.getElementById('btn-edit-recipe');
const btnDeleteRecipe = document.getElementById('btn-delete-recipe');
const deleteModal     = document.getElementById('delete-modal');
const btnCancelDelete = document.getElementById('btn-cancel-delete');
const btnConfirmDelete= document.getElementById('btn-confirm-delete');

// Social
const avgStars        = document.getElementById('avg-stars');
const avgRatingText   = document.getElementById('avg-rating-text');
const btnFavorite     = document.getElementById('btn-favorite');
const favCount        = document.getElementById('fav-count');

// Meal Plan
const mealPlanWrap    = document.getElementById('meal-plan-wrap');
const mealPlanDate    = document.getElementById('meal-plan-date');
const btnAddToPlan    = document.getElementById('btn-add-to-plan');
const mealPlanConfirm = document.getElementById('meal-plan-confirm');

// Reviews
const reviewFormWrap  = document.getElementById('review-form-wrap');
const reviewLoginNudge= document.getElementById('review-login-nudge');
const reviewForm      = document.getElementById('review-form');
const reviewFormTitle = document.getElementById('review-form-title');
const reviewComment   = document.getElementById('review-comment');
const reviewFormAlert = document.getElementById('review-form-alert');
const btnSubmitReview = document.getElementById('btn-submit-review');
const reviewsList     = document.getElementById('reviews-list');

const urlParams  = new URLSearchParams(window.location.search);
const recipeId   = urlParams.get('id');

// State
let currentUser    = null;
let currentRecipe  = null;
let allReviews     = [];
let isFavorited    = false;
let existingReview = null;

// ── Boot ──────────────────────────────────────────────────────────────────────
async function loadRecipe() {
  if (!recipeId) { showError('No recipe specified in the URL.'); return; }

  try {
    currentUser = await getCurrentUser();

    const { data: recipe, error } = await supabase
      .from('recipes')
      .select(`
        id, user_id, title, description, ingredients, steps,
        cook_time_minutes, servings, cuisine, category, difficulty,
        image_url, created_at,
        profiles:user_id ( id, username, avatar_url, bio )
      `)
      .eq('id', recipeId)
      .single();

    recipeLoading.style.display = 'none';

    if (error || !recipe) {
      showError('Could not find this recipe. It may have been deleted or the link is invalid.');
      return;
    }

    currentRecipe = recipe;

    await Promise.all([ loadReviews(), loadFavoriteState() ]);

    renderRecipe(recipe);

  } catch (err) {
    console.error(err);
    showError(err.message || 'An unexpected error occurred.');
  }
}

// ── Reviews ───────────────────────────────────────────────────────────────────
async function loadReviews() {
  const { data, error } = await supabase
    .from('reviews')
    .select(`id, rating, comment, created_at, user_id,
             profiles:user_id ( id, username, avatar_url )`)
    .eq('recipe_id', recipeId)
    .order('created_at', { ascending: false });

  if (!error && data) {
    allReviews = data;
    if (currentUser) existingReview = data.find(r => r.user_id === currentUser.id) || null;
  }
}

function renderAverageRating() {
  if (allReviews.length === 0) {
    avgStars.innerHTML = '';
    avgRatingText.textContent = 'No reviews yet';
    return;
  }
  const avg = allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length;
  const rounded = Math.round(avg * 10) / 10;
  const full = Math.round(avg);
  avgStars.innerHTML = [1,2,3,4,5].map(i => `<span class="${i<=full?'star-filled':'star-empty'}">${ICONS.star(14, i<=full)}</span>`).join('');
  avgRatingText.textContent = `${rounded} · ${allReviews.length} ${allReviews.length===1?'review':'reviews'}`;
}

function renderReviewsList() {
  if (allReviews.length === 0) {
    reviewsList.innerHTML = `<p class="no-reviews-state">No reviews yet — be the first to share your thoughts!</p>`;
    return;
  }
  reviewsList.innerHTML = allReviews.map(review => {
    const author    = review.profiles?.username || 'Pantry Chef';
    const authorId  = review.profiles?.id || review.user_id;
    const initial   = author.charAt(0).toUpperCase();
    const avatarUrl = review.profiles?.avatar_url || '';
    const avatarInner = avatarUrl
      ? `<img src="${escapeHtml(avatarUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" onerror="this.style.display='none'">`
      : escapeHtml(initial);
    const date  = new Date(review.created_at).toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' });
    const stars = [1,2,3,4,5].map(i=>`<span class="${i<=review.rating?'star-filled':'star-empty'}">${ICONS.star(14, i<=review.rating)}</span>`).join('');
    return `
      <div class="glass review-item">
        <div class="review-header">
          <a href="profile.html?id=${encodeURIComponent(authorId)}" class="review-author">
            <span class="avatar-circle" style="width:28px;height:28px;font-size:0.75rem;">${avatarInner}</span>
            <span>${escapeHtml(author)}</span>
          </a>
          <div class="review-meta">
            <span class="stars-visual">${stars}</span>
            <span class="review-date">${escapeHtml(date)}</span>
          </div>
        </div>
        ${review.comment ? `<p class="review-comment">${escapeHtml(review.comment)}</p>` : ''}
      </div>`;
  }).join('');
}

function setupReviewForm() {
  if (!currentUser) {
    reviewLoginNudge.style.display = 'block';
    return;
  }
  if (currentRecipe.user_id === currentUser.id) return;

  reviewFormWrap.style.display = 'block';
  if (existingReview) {
    reviewFormTitle.textContent = 'Edit Your Review';
    btnSubmitReview.textContent = 'Update Review';
    const radio = document.querySelector(`input[name="rating"][value="${existingReview.rating}"]`);
    if (radio) radio.checked = true;
    reviewComment.value = existingReview.comment || '';
  }

  reviewForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    reviewFormAlert.style.display = 'none';
    const ratingInput = document.querySelector('input[name="rating"]:checked');
    if (!ratingInput) { showReviewAlert('Please select a star rating.', 'error'); return; }

    const rating  = parseInt(ratingInput.value, 10);
    const comment = reviewComment.value.trim() || null;
    btnSubmitReview.disabled = true;
    btnSubmitReview.textContent = 'Saving…';

    let error;
    if (existingReview) {
      ({ error } = await supabase.from('reviews')
        .update({ rating, comment, updated_at: new Date().toISOString() })
        .eq('recipe_id', recipeId).eq('user_id', currentUser.id));
    } else {
      ({ error } = await supabase.from('reviews')
        .insert({ recipe_id: recipeId, user_id: currentUser.id, rating, comment }));
    }

    if (error) {
      showReviewAlert('Could not save review: ' + error.message, 'error');
    } else {
      await loadReviews();
      renderAverageRating();
      renderReviewsList();
      reviewFormTitle.textContent = 'Edit Your Review';
      btnSubmitReview.textContent = 'Update Review';
      showReviewAlert(existingReview ? 'Review updated!' : 'Review submitted — thank you!', 'success');
    }
    btnSubmitReview.disabled = false;
  });
}

function showReviewAlert(msg, type) {
  reviewFormAlert.style.display = 'flex';
  reviewFormAlert.className = `alert alert-${type}`;
  const icon = type === 'success' ? ICONS.check(14) : ICONS.alertCircle(14);
  reviewFormAlert.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.4rem;">${icon} <span>${escapeHtml(msg)}</span></span>`;
}

// ── Favorites ─────────────────────────────────────────────────────────────────
async function loadFavoriteState() {
  const { count } = await supabase
    .from('favorites')
    .select('*', { count: 'exact', head: true })
    .eq('recipe_id', recipeId);
  favCount.textContent = count || 0;

  if (currentUser) {
    const { data } = await supabase.from('favorites')
      .select('user_id').eq('recipe_id', recipeId).eq('user_id', currentUser.id).single();
    isFavorited = !!data;
    updateFavButton();
  }
}

function updateFavButton() {
  const heart = btnFavorite.querySelector('.heart-icon');
  if (isFavorited) {
    btnFavorite.classList.add('favorited');
    heart.innerHTML = ICONS.heart(16, true, 'svg-icon-tomato');
    btnFavorite.setAttribute('aria-label', 'Remove from favorites');
  } else {
    btnFavorite.classList.remove('favorited');
    heart.innerHTML = ICONS.heart(16, false);
    btnFavorite.setAttribute('aria-label', 'Add to favorites');
  }
}

function setupFavoriteButton() {
  btnFavorite.addEventListener('click', async () => {
    if (!currentUser) {
      window.location.href = `login.html?redirect=${encodeURIComponent('recipe.html?id=' + recipeId)}`;
      return;
    }
    const was = isFavorited;
    isFavorited = !isFavorited;
    favCount.textContent = parseInt(favCount.textContent, 10) + (isFavorited ? 1 : -1);
    updateFavButton();

    const { error } = was
      ? await supabase.from('favorites').delete().eq('recipe_id', recipeId).eq('user_id', currentUser.id)
      : await supabase.from('favorites').insert({ recipe_id: recipeId, user_id: currentUser.id });

    if (error) {
      isFavorited = was;
      favCount.textContent = parseInt(favCount.textContent, 10) + (isFavorited ? 1 : -1);
      updateFavButton();
    }
  });
}

// ── Meal Plan ─────────────────────────────────────────────────────────────────
function setupMealPlanControl() {
  if (!currentUser) return;

  mealPlanWrap.style.display = 'block';

  // Default to today (local date)
  const today = new Date();
  const yyyy  = today.getFullYear();
  const mm    = String(today.getMonth() + 1).padStart(2, '0');
  const dd    = String(today.getDate()).padStart(2, '0');
  mealPlanDate.value = `${yyyy}-${mm}-${dd}`;

  btnAddToPlan.addEventListener('click', async () => {
    const chosenDate = mealPlanDate.value;
    if (!chosenDate) { alert('Please pick a date first.'); return; }

    btnAddToPlan.disabled = true;
    btnAddToPlan.textContent = '…';

    const { error } = await supabase.from('meal_plan_entries').insert({
      user_id:   currentUser.id,
      recipe_id: recipeId,
      plan_date: chosenDate,
    });

    btnAddToPlan.disabled = false;
    btnAddToPlan.textContent = 'Add';

    if (error) {
      // Unique constraint violation = already planned that day
      if (error.code === '23505') {
        mealPlanConfirm.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.35rem;">${ICONS.check(14)} <span>Already on your plan for that day</span></span>`;
        mealPlanConfirm.style.color = 'var(--charcoal-muted)';
      } else {
        mealPlanConfirm.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.35rem;">${ICONS.alertCircle(14)} <span>Could not add: ${escapeHtml(error.message)}</span></span>`;
        mealPlanConfirm.style.color = 'var(--tomato)';
      }
    } else {
      // Format the date nicely
      const [y, m, d] = chosenDate.split('-').map(Number);
      const nice = new Date(y, m - 1, d).toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' });
      mealPlanConfirm.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.35rem;">${ICONS.check(14)} <span>Added to your plan for ${escapeHtml(nice)}</span></span>`;
      mealPlanConfirm.style.color = '#234E1D';
    }

    mealPlanConfirm.style.display = 'block';
    // Auto-hide after 4 s
    setTimeout(() => { mealPlanConfirm.style.display = 'none'; }, 4000);
  });
}

// ── Main render ───────────────────────────────────────────────────────────────
function renderRecipe(recipe) {
  document.title = `${recipe.title} — Sunlit Pantry`;

  // Tags
  const tagsHtml = [];
  if (recipe.category) tagsHtml.push(`<span class="tag-badge tag-category">${escapeHtml(recipe.category)}</span>`);
  if (recipe.cuisine)  tagsHtml.push(`<span class="tag-badge tag-cuisine">${escapeHtml(recipe.cuisine)}</span>`);
  recipeTags.innerHTML = tagsHtml.join(' ');

  recipeTitle.textContent = recipe.title;
  recipeDesc.textContent  = recipe.description || 'No description provided.';

  setupRecipeImage(recipeImg, recipe, recipeImgWrap);

  // Meta chips
  const chipsHtml = [];
  if (recipe.cook_time_minutes) chipsHtml.push(`<span class="chip-mono" title="Cook time">${ICONS.clock(13)} ${recipe.cook_time_minutes} minutes</span>`);
  if (recipe.servings)          chipsHtml.push(`<span class="chip-mono" title="Servings">${ICONS.users(13)} ${recipe.servings} ${recipe.servings===1?'serving':'servings'}</span>`);
  if (recipe.difficulty)        chipsHtml.push(`<span class="chip-mono ${getDifficultyClass(recipe.difficulty)}" title="Difficulty">${ICONS.tag(13)} ${escapeHtml(recipe.difficulty)}</span>`);
  recipeMetaChips.innerHTML = chipsHtml.join(' ') || '<span class="text-muted">Standard preparation</span>';

  // Author
  const author      = recipe.profiles?.username || 'Pantry Chef';
  const authorId    = recipe.profiles?.id || recipe.user_id;
  const authorAvUrl = recipe.profiles?.avatar_url || '';
  authorNameLink.textContent = author;
  authorNameLink.href        = `profile.html?id=${encodeURIComponent(authorId)}`;
  authorNameLink.onmouseover = () => authorNameLink.style.color = 'var(--tomato)';
  authorNameLink.onmouseout  = () => authorNameLink.style.color = 'var(--plum)';

  if (authorAvUrl) {
    authorAvatar.innerHTML = `<img src="${escapeHtml(authorAvUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" onerror="this.style.display='none'">`;
  } else {
    authorAvatar.textContent = author.charAt(0).toUpperCase();
  }

  if (recipe.created_at) {
    recipeDate.textContent = new Date(recipe.created_at).toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' });
  }

  // Ingredients
  let ingredients = [];
  try { ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : JSON.parse(recipe.ingredients || '[]'); } catch(e){}
  if (ingredients.length) {
    ingredientsList.innerHTML = ingredients.map((item, i) => `
      <li class="ingredient-item" id="ing-item-${i}">
        <input type="checkbox" id="ing-check-${i}" class="ingredient-checkbox" aria-label="Mark ${escapeHtml(item)} as prepped">
        <label for="ing-check-${i}" class="ingredient-text">${escapeHtml(item)}</label>
      </li>`).join('');
    ingredientsList.querySelectorAll('.ingredient-checkbox').forEach(cb => {
      cb.addEventListener('change', e => e.target.closest('.ingredient-item').classList.toggle('checked', e.target.checked));
    });
  } else {
    ingredientsList.innerHTML = '<li class="text-muted">No specific ingredients listed.</li>';
  }

  // Steps
  let steps = [];
  try { steps = Array.isArray(recipe.steps) ? recipe.steps : JSON.parse(recipe.steps || '[]'); } catch(e){}
  if (steps.length) {
    stepsList.innerHTML = steps.map((step, idx) => `
      <li class="step-item">
        <span class="step-num-badge">${idx+1}</span>
        <div class="step-content">${escapeHtml(step)}</div>
      </li>`).join('');
  } else {
    stepsList.innerHTML = '<li class="text-muted">No step-by-step instructions provided.</li>';
  }

  // Owner controls
  if (currentUser && currentUser.id === recipe.user_id) {
    ownerActions.style.display = 'flex';
    btnEditRecipe.href = `recipe-form.html?id=${recipe.id}`;
    btnDeleteRecipe.addEventListener('click', () => deleteModal.classList.add('open'));
    btnCancelDelete.addEventListener('click',  () => deleteModal.classList.remove('open'));
    btnConfirmDelete.addEventListener('click', async () => {
      btnConfirmDelete.disabled = true;
      btnConfirmDelete.textContent = 'Deleting...';
      const { error } = await supabase.from('recipes').delete().eq('id', recipe.id);
      if (error) {
        alert('Could not delete: ' + error.message);
        btnConfirmDelete.disabled = false;
        btnConfirmDelete.textContent = 'Yes, Delete Recipe';
      } else {
        window.location.href = 'my-recipes.html';
      }
    });
  }

  renderAverageRating();
  renderReviewsList();
  setupReviewForm();
  setupFavoriteButton();
  setupMealPlanControl();

  recipeContent.style.display = 'grid';
}

function showError(msg) {
  recipeLoading.style.display = 'none';
  recipeContent.style.display = 'none';
  recipeErrorMsg.textContent  = msg;
  recipeError.style.display   = 'flex';
}

function getDifficultyClass(diff) {
  if (!diff) return '';
  const d = diff.toLowerCase();
  return d === 'easy' ? 'diff-easy' : d === 'medium' ? 'diff-medium' : d === 'hard' ? 'diff-hard' : '';
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

loadRecipe();
