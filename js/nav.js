// js/nav.js
import { getSession, signOut } from './auth.js';
import { supabase } from './supabaseClient.js';
import { ICONS } from './icons.js';

/**
 * Initialize and render the site-wide navbar into #nav-placeholder
 */
export async function initNav(activePage = '') {
  const container = document.getElementById('nav-placeholder');
  if (!container) return;

  const session = await getSession();
  const user = session?.user;

  let username = '';
  let avatarUrl = '';
  if (user) {
    try {
      const { data } = await supabase
        .from('profiles')
        .select('username, avatar_url')
        .eq('id', user.id)
        .single();
      username = data?.username || user.user_metadata?.username || user.email?.split('@')[0] || 'Chef';
      avatarUrl = data?.avatar_url || '';
    } catch (e) {
      username = user.user_metadata?.username || user.email?.split('@')[0] || 'Chef';
    }
  }

  const initialLetter = (username || 'C').charAt(0).toUpperCase();

  const isFeed        = activePage === 'feed'        || window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/');
  const isMyRecipes   = activePage === 'my-recipes'  || window.location.pathname.includes('my-recipes');
  const isFavorites   = activePage === 'favorites'   || window.location.pathname.includes('favorites');
  const isPlanner     = activePage === 'planner'     || window.location.pathname.includes('meal-planner');
  const isLogin       = activePage === 'login'       || window.location.pathname.includes('login');

  const avatarInnerHtml = avatarUrl
    ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(username)}" onerror="this.style.display='none';this.nextSibling.style.display='flex'"><span style="display:none;width:100%;height:100%;align-items:center;justify-content:center;">${escapeHtml(initialLetter)}</span>`
    : escapeHtml(initialLetter);

  container.innerHTML = `
    <header class="site-header" role="banner">
      <nav class="glass nav-container" aria-label="Main Navigation">
        <a href="index.html" class="brand-link" title="Sunlit Pantry Homepage">
          <span class="brand-icon" aria-hidden="true" style="display:flex;align-items:center;justify-content:center;">
            ${ICONS.honeyJar(20)}
          </span>
          <span>Sunlit Pantry</span>
        </a>

        <button class="nav-mobile-toggle" id="nav-mobile-toggle" aria-label="Toggle navigation menu" aria-expanded="false">
          ☰
        </button>

        <ul class="nav-links" id="nav-links">
          <li>
            <a href="index.html" class="nav-link ${isFeed ? 'active' : ''}">Browse</a>
          </li>
          ${user ? `
            <li>
              <a href="my-recipes.html" class="nav-link ${isMyRecipes ? 'active' : ''}">My Recipes</a>
            </li>
            <li>
              <a href="favorites.html" class="nav-link ${isFavorites ? 'active' : ''}">
                <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                  ${ICONS.heart(14)}
                  <span>Favorites</span>
                </span>
              </a>
            </li>
            <li>
              <a href="meal-planner.html" class="nav-link ${isPlanner ? 'active' : ''}">
                <span style="display:inline-flex;align-items:center;gap:0.35rem;">
                  ${ICONS.calendar(14)}
                  <span>Meal Planner</span>
                </span>
              </a>
            </li>
            <li>
              <a href="recipe-form.html" class="btn btn-primary btn-sm">
                ${ICONS.plus(14)} Share Recipe
              </a>
            </li>
            <li>
              <a href="profile.html?id=${user.id}" class="nav-user-badge" title="View your profile — ${escapeHtml(username)}" id="nav-profile-link">
                <span class="avatar-circle" style="width:28px;height:28px;font-size:0.8rem;">${avatarInnerHtml}</span>
                <span>${escapeHtml(username)}</span>
              </a>
            </li>
            <li>
              <button id="btn-logout" class="btn btn-glass btn-sm" title="Log out of your account">
                Log Out
              </button>
            </li>
          ` : `
            <li>
              <a href="recipe-form.html" class="btn btn-glass btn-sm">
                ${ICONS.plus(14)} Share Recipe
              </a>
            </li>
            <li>
              <a href="login.html" class="nav-link ${isLogin ? 'active' : ''}">Log In</a>
            </li>
            <li>
              <a href="login.html?mode=signup" class="btn btn-primary btn-sm">Sign Up</a>
            </li>
          `}
        </ul>
      </nav>
    </header>
  `;

  const toggleBtn = document.getElementById('nav-mobile-toggle');
  const navLinks  = document.getElementById('nav-links');
  if (toggleBtn && navLinks) {
    toggleBtn.addEventListener('click', () => {
      const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
      toggleBtn.setAttribute('aria-expanded', !isExpanded);
      toggleBtn.innerHTML = isExpanded ? '☰' : '✕';
      navLinks.classList.toggle('open');
    });
  }

  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      logoutBtn.disabled = true;
      logoutBtn.textContent = 'Logging out...';
      await signOut();
      window.location.href = 'index.html';
    });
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
