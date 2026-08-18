// js/imageHelper.js
/**
 * Sunlit Pantry — Image Resolution & Clean Placeholder Utilities
 * Provides resilient image handling, category-based SVG icons,
 * and pure offline DOM placeholders to prevent broken image displays.
 */
import { ICONS } from './icons.js';

/**
 * Returns a clean SVG culinary icon based on recipe category/title
 */
export function getRecipeSvgIcon(recipe = {}, size = 38) {
  const text = `${recipe.title || ''} ${recipe.category || ''} ${recipe.cuisine || ''} ${Array.isArray(recipe.ingredients) ? recipe.ingredients.join(' ') : ''}`.toLowerCase();

  if (text.includes('soup') || text.includes('stew') || text.includes('ramen') || text.includes('broth')) {
    return ICONS.soup(size, 'svg-icon-tomato');
  }
  if (text.includes('coffee') || text.includes('tea') || text.includes('beverage') || text.includes('drink')) {
    return ICONS.coffee(size, 'svg-icon-amber');
  }
  if (text.includes('bread') || text.includes('bakery') || text.includes('toast') || text.includes('focaccia') || text.includes('sourdough')) {
    return ICONS.bread(size, 'svg-icon-amber');
  }
  if (text.includes('dessert') || text.includes('cake') || text.includes('cookie') || text.includes('sweet') || text.includes('cupcake')) {
    return ICONS.dessert(size, 'svg-icon-tomato');
  }
  if (text.includes('pasta') || text.includes('noodle') || text.includes('spaghetti') || text.includes('salad') || text.includes('brunch') || text.includes('egg')) {
    return ICONS.utensils(size, 'svg-icon-sage');
  }

  return ICONS.cookingPot(size, 'svg-icon-tomato');
}

/**
 * Checks if a string is a legitimate image URL and NOT a broken dummy text placeholder
 */
export function isValidImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length < 8) return false;

  // Detect corrupted or third-party placeholder services with unencoded/broken text
  if (trimmed.includes('placehold.co') || 
      trimmed.includes('via.placeholder') || 
      trimmed.includes('dummyimage.com') ||
      trimmed.includes('placeholder.com')) {
    return false;
  }

  // Detect form field leaks / invalid strings
  if (trimmed.includes('\n') || trimmed.includes('\r')) return false;

  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('./')
  );
}

/**
 * Returns the HTML string for the clean glassmorphic placeholder with SVG icon
 */
export function getPlaceholderHtml(recipe = {}, isHero = false) {
  const iconSvg = getRecipeSvgIcon(recipe, isHero ? 48 : 34);
  const category = recipe.category || recipe.cuisine || 'Kitchen Creation';
  const title = recipe.title || 'Sunlit Recipe';
  const heroClass = isHero ? 'hero-placeholder' : '';

  return `
    <div class="recipe-img-placeholder ${heroClass}" role="img" aria-label="${escapeHtml(title)}">
      <div class="placeholder-glow-blob"></div>
      <div class="placeholder-content">
        <div class="placeholder-icon-circle">
          <span class="placeholder-emoji" style="display:flex;align-items:center;justify-content:center;">${iconSvg}</span>
        </div>
        <span class="placeholder-category-badge">${escapeHtml(category)}</span>
        <span class="placeholder-title">${escapeHtml(title)}</span>
      </div>
    </div>
  `;
}

/**
 * Returns the complete HTML markup for a recipe card or hero visual.
 * If recipe has a valid image_url, renders <img> with seamless fallback to clean placeholder.
 * If no image (or invalid placeholder string), renders the clean placeholder directly.
 */
export function getRecipeVisualHtml(recipe = {}, isHero = false) {
  const hasValidImage = isValidImageUrl(recipe?.image_url);

  if (!hasValidImage) {
    return getPlaceholderHtml(recipe, isHero);
  }

  const cleanUrl = escapeHtml(recipe.image_url.trim());
  const cleanTitle = escapeHtml(recipe.title || 'Recipe visual');
  const imgClass = isHero ? 'hero-img' : 'card-img';

  return `
    <img 
      src="${cleanUrl}" 
      alt="${cleanTitle}" 
      class="${imgClass}"
      loading="${isHero ? 'eager' : 'lazy'}"
      onerror="if(!this.dataset.failed){this.dataset.failed='true';var p=this.parentElement;if(p){p.innerHTML=\`${getPlaceholderHtml(recipe, isHero).replace(/\n\s*/g, ' ')}\`;}}"
    >
  `;
}

/**
 * Renders a clean DOM placeholder inside the target container
 */
export function renderDomPlaceholder(container, recipe = {}, isHero = false) {
  if (!container) return;
  container.innerHTML = getPlaceholderHtml(recipe, isHero);
}

/**
 * Fully handles loading a recipe image on the recipe detail page (recipe.html)
 */
export function setupRecipeImage(imgEl, recipe = {}, wrapperEl = null) {
  if (!wrapperEl && imgEl) {
    wrapperEl = imgEl.parentElement;
  }
  if (!wrapperEl) return;

  const hasValidImage = isValidImageUrl(recipe?.image_url);

  if (!hasValidImage) {
    renderDomPlaceholder(wrapperEl, recipe, false);
    return;
  }

  // User provided a valid image URL
  const targetUrl = recipe.image_url.trim();
  if (imgEl) {
    imgEl.alt = recipe.title || 'Recipe preview';
    imgEl.onerror = () => {
      imgEl.onerror = null;
      renderDomPlaceholder(wrapperEl, recipe, false);
    };
    imgEl.src = targetUrl;
  } else {
    wrapperEl.innerHTML = `
      <img id="recipe-img" src="${escapeHtml(targetUrl)}" alt="${escapeHtml(recipe.title || 'Recipe preview')}" class="recipe-detail-img">
    `;
    const newImg = wrapperEl.querySelector('img');
    if (newImg) {
      newImg.onerror = () => {
        newImg.onerror = null;
        renderDomPlaceholder(wrapperEl, recipe, false);
      };
    }
  }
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
