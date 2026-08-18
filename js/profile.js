// js/profile.js
import { initNav } from './nav.js';
import { supabase } from './supabaseClient.js';
import { getCurrentUser } from './auth.js';
import { getRecipeVisualHtml } from './imageHelper.js';
import { ICONS } from './icons.js';

initNav();

const profileLoading = document.getElementById('profile-loading');
const profileError = document.getElementById('profile-error');
const profileContent = document.getElementById('profile-content');

const profileAvatarCircle = document.getElementById('profile-avatar-circle');
const profileUsername = document.getElementById('profile-username');
const profileBioEl = document.getElementById('profile-bio');
const statRecipes = document.getElementById('stat-recipes');
const statFollowers = document.getElementById('stat-followers');
const statFollowing = document.getElementById('stat-following');

const followWrap = document.getElementById('follow-wrap');
const btnFollow = document.getElementById('btn-follow');

const editProfileWrap = document.getElementById('edit-profile-wrap');
const editProfileForm = document.getElementById('edit-profile-form');
const editBio = document.getElementById('edit-bio');
const editAvatarUrl = document.getElementById('edit-avatar-url');
const editProfileAlert = document.getElementById('edit-profile-alert');
const btnSaveProfile = document.getElementById('btn-save-profile');

const profileRecipesLoading = document.getElementById('profile-recipes-loading');
const profileRecipesEmpty = document.getElementById('profile-recipes-empty');
const profileRecipesGrid = document.getElementById('profile-recipes-grid');
const profileRecipesHeading = document.getElementById('profile-recipes-heading');

const urlParams = new URLSearchParams(window.location.search);
const profileId = urlParams.get('id');

let currentUser = null;
let profileData = null;
let isFollowing = false;
let followerCount = 0;

async function init() {
  if (!profileId) {
    showError();
    return;
  }

  currentUser = await getCurrentUser();

  // Fetch profile
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, username, bio, avatar_url')
    .eq('id', profileId)
    .single();

  profileLoading.style.display = 'none';

  if (error || !profile) {
    showError();
    return;
  }

  profileData = profile;
  document.title = `${profile.username} — Sunlit Pantry`;

  // Fetch follower count, following count, and recipe count in parallel
  const [followersRes, followingRes, recipesRes] = await Promise.all([
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', profileId),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', profileId),
    supabase.from('recipes').select('*', { count: 'exact', head: true }).eq('user_id', profileId),
  ]);

  followerCount = followersRes.count || 0;
  const followingCount = followingRes.count || 0;
  const recipeCount = recipesRes.count || 0;

  // Check if current user follows this profile
  if (currentUser && currentUser.id !== profileId) {
    const { data: followRow } = await supabase
      .from('follows')
      .select('follower_id')
      .eq('follower_id', currentUser.id)
      .eq('following_id', profileId)
      .single();
    isFollowing = !!followRow;
  }

  // Render sidebar
  renderProfileSidebar(profile, followerCount, followingCount, recipeCount);

  // Show appropriate controls
  if (currentUser && currentUser.id === profileId) {
    // Own profile: show edit form
    editProfileWrap.style.display = 'block';
    followWrap.style.display = 'none';
    editBio.value = profile.bio || '';
    editAvatarUrl.value = profile.avatar_url || '';
    editProfileForm.addEventListener('submit', handleSaveProfile);
  } else if (currentUser) {
    // Logged-in visitor: show follow button
    followWrap.style.display = 'block';
    editProfileWrap.style.display = 'none';
    updateFollowButton();
    btnFollow.addEventListener('click', handleFollowToggle);
  } else {
    // Guest: show nothing extra
    followWrap.style.display = 'none';
    editProfileWrap.style.display = 'none';
  }

  // Load recipes
  await loadProfileRecipes(profile.username, recipeCount);

  profileContent.style.display = 'grid';
}

function renderProfileSidebar(profile, followers, following, recipes) {
  // Avatar
  if (profile.avatar_url) {
    profileAvatarCircle.innerHTML = `<img src="${escapeHtml(profile.avatar_url)}" alt="${escapeHtml(profile.username)}" onerror="this.parentElement.textContent='${escapeHtml(profile.username.charAt(0).toUpperCase())}'">`;
  } else {
    profileAvatarCircle.textContent = profile.username.charAt(0).toUpperCase();
  }

  profileUsername.textContent = profile.username;

  if (profile.bio) {
    profileBioEl.textContent = profile.bio;
    profileBioEl.style.display = 'block';
  } else {
    profileBioEl.style.display = 'none';
  }

  statRecipes.textContent = recipes;
  statFollowers.textContent = followers;
  statFollowing.textContent = following;
}

function updateFollowButton() {
  if (isFollowing) {
    btnFollow.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.35rem;">${ICONS.check(14)} <span>Following</span></span>`;
    btnFollow.classList.add('following');
    btnFollow.title = 'Click to unfollow';
  } else {
    btnFollow.innerHTML = 'Follow';
    btnFollow.classList.remove('following');
    btnFollow.title = '';
  }
}

async function handleFollowToggle() {
  const wasFollowing = isFollowing;
  isFollowing = !isFollowing;

  // Optimistic update
  followerCount += isFollowing ? 1 : -1;
  statFollowers.textContent = followerCount;
  updateFollowButton();
  btnFollow.disabled = true;

  try {
    let error;
    if (wasFollowing) {
      const { error: delErr } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', currentUser.id)
        .eq('following_id', profileId);
      error = delErr;
    } else {
      const { error: insErr } = await supabase
        .from('follows')
        .insert({ follower_id: currentUser.id, following_id: profileId });
      error = insErr;
    }

    if (error) {
      // Revert
      isFollowing = wasFollowing;
      followerCount += isFollowing ? 1 : -1;
      statFollowers.textContent = followerCount;
      updateFollowButton();
      console.error('Follow toggle error:', error);
    }
  } catch (err) {
    isFollowing = wasFollowing;
    followerCount += isFollowing ? 1 : -1;
    statFollowers.textContent = followerCount;
    updateFollowButton();
    console.error('Follow toggle error:', err);
  } finally {
    btnFollow.disabled = false;
  }
}

async function handleSaveProfile(e) {
  e.preventDefault();
  clearEditAlert();

  const newBio = editBio.value.trim() || null;
  const newAvatarUrl = editAvatarUrl.value.trim() || null;

  btnSaveProfile.disabled = true;
  btnSaveProfile.textContent = 'Saving…';

  try {
    const { error } = await supabase
      .from('profiles')
      .update({ bio: newBio, avatar_url: newAvatarUrl })
      .eq('id', currentUser.id);

    if (error) {
      showEditAlert('Could not save: ' + error.message, 'error');
      btnSaveProfile.disabled = false;
      btnSaveProfile.textContent = 'Save Changes';
      return;
    }

    // Update displayed bio and avatar live
    profileData.bio = newBio;
    profileData.avatar_url = newAvatarUrl;

    if (newAvatarUrl) {
      profileAvatarCircle.innerHTML = `<img src="${escapeHtml(newAvatarUrl)}" alt="${escapeHtml(profileData.username)}" onerror="this.parentElement.textContent='${escapeHtml(profileData.username.charAt(0).toUpperCase())}'">`;
    } else {
      profileAvatarCircle.textContent = profileData.username.charAt(0).toUpperCase();
    }

    if (newBio) {
      profileBioEl.textContent = newBio;
      profileBioEl.style.display = 'block';
    } else {
      profileBioEl.style.display = 'none';
    }

    showEditAlert('Profile saved!', 'success');
    btnSaveProfile.disabled = false;
    btnSaveProfile.textContent = 'Save Changes';
  } catch (err) {
    showEditAlert('Unexpected error: ' + err.message, 'error');
    btnSaveProfile.disabled = false;
    btnSaveProfile.textContent = 'Save Changes';
  }
}

function showEditAlert(msg, type) {
  editProfileAlert.style.display = 'flex';
  editProfileAlert.className = `alert alert-${type}`;
  editProfileAlert.style.marginBottom = '0.75rem';
  const icon = type === 'success' ? ICONS.check(14) : ICONS.alertCircle(14);
  editProfileAlert.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.4rem;">${icon} <span>${escapeHtml(msg)}</span></span>`;
}

function clearEditAlert() {
  editProfileAlert.style.display = 'none';
}

async function loadProfileRecipes(username, recipeCount) {
  profileRecipesHeading.textContent = `${username}'s Recipes`;

  if (recipeCount === 0) {
    profileRecipesLoading.style.display = 'none';
    profileRecipesEmpty.style.display = 'block';
    return;
  }

  const { data: recipes, error } = await supabase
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
      created_at
    `)
    .eq('user_id', profileId)
    .order('created_at', { ascending: false });

  profileRecipesLoading.style.display = 'none';

  if (error || !recipes || recipes.length === 0) {
    profileRecipesEmpty.style.display = 'block';
    return;
  }

  profileRecipesGrid.style.display = 'grid';
  profileRecipesGrid.innerHTML = recipes.map(recipe => {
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
              <span class="text-muted" style="font-size:0.8rem;">
                ${new Date(recipe.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
              <span style="font-weight: 700; color: var(--tomato);">Read →</span>
            </div>
          </div>
        </a>
      </article>
    `;
  }).join('');
}

function showError() {
  profileLoading.style.display = 'none';
  profileError.style.display = 'flex';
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
