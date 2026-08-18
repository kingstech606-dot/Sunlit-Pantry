// js/recipe-form.js
import { initNav } from './nav.js';
import { requireAuth } from './auth.js';
import { supabase } from './supabaseClient.js';
import { ICONS } from './icons.js';
import { isValidImageUrl } from './imageHelper.js';

let currentUser = null;
let editRecipeId = null;

// Form DOM Elements
const form = document.getElementById('recipe-form');
const formHeading = document.getElementById('form-heading');
const formAlert = document.getElementById('form-alert');
const btnSubmit = document.getElementById('btn-submit-form');

const inputTitle = document.getElementById('recipe-title-input');
const inputDesc = document.getElementById('recipe-desc-input');
const selectCategory = document.getElementById('recipe-category-input');
const inputCuisine = document.getElementById('recipe-cuisine-input');
const selectDifficulty = document.getElementById('recipe-difficulty-input');
const inputCookTime = document.getElementById('recipe-cooktime-input');
const inputServings = document.getElementById('recipe-servings-input');
const inputImage = document.getElementById('recipe-image-input');
const imgPreviewContainer = document.getElementById('image-preview-container');
const imgPreviewEl = document.getElementById('image-preview-img');

// Dynamic Containers
const ingredientsContainer = document.getElementById('ingredients-container');
const stepsContainer = document.getElementById('steps-container');
const btnAddIngredient = document.getElementById('btn-add-ingredient');
const btnAddStep = document.getElementById('btn-add-step');

async function init() {
  currentUser = await requireAuth();
  if (!currentUser) return;

  initNav(editRecipeId ? '' : 'create');

  // Check URL parameters for edit mode
  const urlParams = new URLSearchParams(window.location.search);
  editRecipeId = urlParams.get('id');

  if (editRecipeId) {
    setupEditMode(editRecipeId);
  } else {
    setupCreateMode();
  }

  setupEventListeners();
}

function setupCreateMode() {
  document.title = 'Share a Recipe — Sunlit Pantry';
  formHeading.textContent = 'Share a New Recipe';
  btnSubmit.textContent = 'Publish Recipe';

  // Seed default empty rows
  addIngredientRow('');
  addIngredientRow('');
  addIngredientRow('');

  addStepRow('');
  addStepRow('');
}

async function setupEditMode(id) {
  document.title = 'Edit Recipe — Sunlit Pantry';
  formHeading.textContent = 'Edit Your Recipe';
  btnSubmit.textContent = 'Save Changes';

  try {
    const { data: recipe, error } = await supabase
      .from('recipes')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !recipe) {
      showAlert('Recipe not found or you do not have permission to edit it.', 'error');
      setTimeout(() => { window.location.href = 'my-recipes.html'; }, 1500);
      return;
    }

    if (recipe.user_id !== currentUser.id) {
      showAlert('You are not authorized to edit this recipe.', 'error');
      setTimeout(() => { window.location.href = 'index.html'; }, 1500);
      return;
    }

    // Populate Fields
    inputTitle.value = recipe.title || '';
    inputDesc.value = recipe.description || '';
    selectCategory.value = recipe.category || '';
    inputCuisine.value = recipe.cuisine || '';
    selectDifficulty.value = recipe.difficulty || 'Medium';
    inputCookTime.value = recipe.cook_time_minutes || '';
    inputServings.value = recipe.servings || '';
    const cleanImgUrl = isValidImageUrl(recipe.image_url) ? recipe.image_url.trim() : '';
    inputImage.value = cleanImgUrl;

    if (cleanImgUrl) {
      updateImagePreview(cleanImgUrl);
    }

    // Populate Ingredients
    let ingList = [];
    try {
      ingList = Array.isArray(recipe.ingredients) ? recipe.ingredients : JSON.parse(recipe.ingredients || '[]');
    } catch (e) {
      ingList = [];
    }

    if (ingList.length > 0) {
      ingList.forEach(ing => addIngredientRow(ing));
    } else {
      addIngredientRow('');
    }

    // Populate Steps
    let stepList = [];
    try {
      stepList = Array.isArray(recipe.steps) ? recipe.steps : JSON.parse(recipe.steps || '[]');
    } catch (e) {
      stepList = [];
    }

    if (stepList.length > 0) {
      stepList.forEach(st => addStepRow(st));
    } else {
      addStepRow('');
    }

  } catch (err) {
    showAlert('Error loading recipe details: ' + err.message, 'error');
  }
}

function setupEventListeners() {
  btnAddIngredient.addEventListener('click', () => addIngredientRow(''));
  btnAddStep.addEventListener('click', () => addStepRow(''));

  inputImage.addEventListener('input', () => {
    const val = inputImage.value.trim();
    if (isValidImageUrl(val)) {
      updateImagePreview(val);
    } else {
      imgPreviewContainer.style.display = 'none';
    }
  });

  form.addEventListener('submit', handleSubmit);
}

function updateImagePreview(url) {
  if (url && isValidImageUrl(url)) {
    imgPreviewEl.src = url;
    imgPreviewContainer.style.display = 'flex';
    imgPreviewEl.onerror = () => {
      imgPreviewContainer.style.display = 'none';
    };
  } else {
    imgPreviewContainer.style.display = 'none';
  }
}

// Dynamic Ingredient Row Helpers
function addIngredientRow(value = '') {
  const row = document.createElement('div');
  row.className = 'dynamic-row ingredient-row';
  row.innerHTML = `
    <input 
      type="text" 
      class="form-input ingredient-input" 
      placeholder="e.g. 1 tbsp smoked paprika" 
      value="${escapeHtml(value)}"
      required
    >
    <button type="button" class="btn-remove-row" title="Remove ingredient" aria-label="Remove ingredient">
      ✕
    </button>
  `;

  row.querySelector('.btn-remove-row').addEventListener('click', () => {
    if (ingredientsContainer.querySelectorAll('.ingredient-row').length > 1) {
      row.remove();
    } else {
      row.querySelector('.ingredient-input').value = '';
    }
  });

  ingredientsContainer.appendChild(row);
}

// Dynamic Step Row Helpers
function addStepRow(value = '') {
  const row = document.createElement('div');
  row.className = 'dynamic-row step-row';
  row.innerHTML = `
    <span class="row-index">1</span>
    <textarea 
      class="form-textarea step-input" 
      rows="2" 
      placeholder="Describe this cooking step in detail..."
      required
    >${escapeHtml(value)}</textarea>
    <button type="button" class="btn-remove-row" title="Remove step" aria-label="Remove step">
      ✕
    </button>
  `;

  row.querySelector('.btn-remove-row').addEventListener('click', () => {
    if (stepsContainer.querySelectorAll('.step-row').length > 1) {
      row.remove();
      updateStepNumbers();
    } else {
      row.querySelector('.step-input').value = '';
    }
  });

  stepsContainer.appendChild(row);
  updateStepNumbers();
}

function updateStepNumbers() {
  const rows = stepsContainer.querySelectorAll('.step-row');
  rows.forEach((row, idx) => {
    const numEl = row.querySelector('.row-index');
    if (numEl) numEl.textContent = idx + 1;
  });
}

// Form Submission
async function handleSubmit(e) {
  e.preventDefault();
  clearAlert();

  const title = inputTitle.value.trim();
  const description = inputDesc.value.trim();
  const category = selectCategory.value;
  const cuisine = inputCuisine.value.trim();
  const difficulty = selectDifficulty.value;
  const cookTime = inputCookTime.value ? parseInt(inputCookTime.value, 10) : null;
  const servings = inputServings.value ? parseInt(inputServings.value, 10) : null;
  const imageUrl = inputImage.value.trim() || null;

  if (!title) {
    showAlert('Please enter a recipe title.', 'error');
    inputTitle.focus();
    return;
  }

  // Collect Ingredients
  const ingredients = Array.from(ingredientsContainer.querySelectorAll('.ingredient-input'))
    .map(input => input.value.trim())
    .filter(val => val.length > 0);

  if (ingredients.length === 0) {
    showAlert('Please add at least one ingredient to the recipe.', 'error');
    return;
  }

  // Collect Steps
  const steps = Array.from(stepsContainer.querySelectorAll('.step-input'))
    .map(textarea => textarea.value.trim())
    .filter(val => val.length > 0);

  if (steps.length === 0) {
    showAlert('Please provide at least one instruction step.', 'error');
    return;
  }

  const recipePayload = {
    title,
    description: description || null,
    category: category || null,
    cuisine: cuisine || null,
    difficulty,
    cook_time_minutes: cookTime,
    servings: servings,
    image_url: imageUrl,
    ingredients,
    steps,
    updated_at: new Date().toISOString()
  };

  btnSubmit.disabled = true;
  btnSubmit.textContent = editRecipeId ? 'Saving...' : 'Publishing...';

  try {
    let resultId = null;

    if (editRecipeId) {
      // Update existing
      const { error } = await supabase
        .from('recipes')
        .update(recipePayload)
        .eq('id', editRecipeId)
        .eq('user_id', currentUser.id);

      if (error) throw error;
      resultId = editRecipeId;
    } else {
      // Create new
      recipePayload.user_id = currentUser.id;
      const { data, error } = await supabase
        .from('recipes')
        .insert([recipePayload])
        .select('id')
        .single();

      if (error) throw error;
      resultId = data.id;
    }

    showAlert(editRecipeId ? 'Recipe updated successfully!' : 'Recipe published successfully!', 'success');

    setTimeout(() => {
      window.location.href = `recipe.html?id=${resultId}`;
    }, 600);

  } catch (err) {
    console.error('Submission error:', err);
    showAlert('Failed to save recipe: ' + (err.message || 'Unknown database error'), 'error');
    btnSubmit.disabled = false;
    btnSubmit.textContent = editRecipeId ? 'Save Changes' : 'Publish Recipe';
  }
}

function showAlert(message, type = 'error') {
  formAlert.className = `alert alert-${type}`;
  const icon = type === 'error' ? ICONS.alertCircle(16) : ICONS.check(16);
  formAlert.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.45rem;">${icon} <span>${escapeHtml(message)}</span></span>`;
  formAlert.style.display = 'flex';
  window.scrollTo({ top: formAlert.offsetTop - 100, behavior: 'smooth' });
}

function clearAlert() {
  formAlert.style.display = 'none';
  formAlert.textContent = '';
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
