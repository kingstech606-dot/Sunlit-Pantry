// js/login.js
import { initNav } from './nav.js';
import { signIn, signUp, redirectIfAuth } from './auth.js';

// If already signed in, go directly to index or redirect target
const urlParams = new URLSearchParams(window.location.search);
const redirectTarget = urlParams.get('redirect') ? decodeURIComponent(urlParams.get('redirect')) : 'index.html';
redirectIfAuth(redirectTarget);

// Initialize Navigation
initNav('login');

const tabSignIn = document.getElementById('tab-signin');
const tabSignUp = document.getElementById('tab-signup');
const formSignIn = document.getElementById('form-signin');
const formSignUp = document.getElementById('form-signup');
const alertBox = document.getElementById('auth-alert');

const btnSubmitSignIn = document.getElementById('btn-submit-signin');
const btnSubmitSignUp = document.getElementById('btn-submit-signup');

// Preselect tab if requested in URL
if (urlParams.get('mode') === 'signup') {
  setTab('signup');
}

tabSignIn.addEventListener('click', () => setTab('signin'));
tabSignUp.addEventListener('click', () => setTab('signup'));

function setTab(mode) {
  clearAlert();
  if (mode === 'signin') {
    tabSignIn.classList.add('active');
    tabSignIn.setAttribute('aria-selected', 'true');
    tabSignUp.classList.remove('active');
    tabSignUp.setAttribute('aria-selected', 'false');

    formSignIn.style.display = 'block';
    formSignUp.style.display = 'none';
  } else {
    tabSignUp.classList.add('active');
    tabSignUp.setAttribute('aria-selected', 'true');
    tabSignIn.classList.remove('active');
    tabSignIn.setAttribute('aria-selected', 'false');

    formSignUp.style.display = 'block';
    formSignIn.style.display = 'none';
  }
}

import { ICONS } from './icons.js';

function showAlert(message, type = 'error') {
  alertBox.className = `alert alert-${type}`;
  const icon = type === 'error' ? ICONS.alertCircle(16) : (type === 'success' ? ICONS.check(16) : ICONS.info(16));
  alertBox.innerHTML = `<span style="display:inline-flex;align-items:center;gap:0.45rem;">${icon} <span>${escapeHtml(message)}</span></span>`;
  alertBox.style.display = 'flex';
}

function clearAlert() {
  alertBox.style.display = 'none';
  alertBox.textContent = '';
}

// Handle Sign In Submission
formSignIn.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const email = document.getElementById('signin-email').value.trim();
  const password = document.getElementById('signin-password').value;

  if (!email || !password) {
    showAlert('Please enter both your email address and password.');
    return;
  }

  btnSubmitSignIn.disabled = true;
  btnSubmitSignIn.textContent = 'Signing in...';

  try {
    const { data, error } = await signIn(email, password);

    if (error) {
      showAlert(error.message || 'Invalid login credentials.');
      btnSubmitSignIn.disabled = false;
      btnSubmitSignIn.textContent = 'Sign In';
      return;
    }

    showAlert('Welcome back! Opening pantry...', 'success');
    setTimeout(() => {
      window.location.href = redirectTarget;
    }, 400);
  } catch (err) {
    showAlert(err.message || 'An unexpected error occurred.');
    btnSubmitSignIn.disabled = false;
    btnSubmitSignIn.textContent = 'Sign In';
  }
});

// Handle Sign Up Submission
formSignUp.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const username = document.getElementById('signup-username').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;

  if (!username) {
    showAlert('Please choose a chef username for your profile.');
    return;
  }

  if (!email || !password) {
    showAlert('Please provide your email address and a password.');
    return;
  }

  if (password.length < 6) {
    showAlert('Password must be at least 6 characters long.');
    return;
  }

  btnSubmitSignUp.disabled = true;
  btnSubmitSignUp.textContent = 'Creating account...';

  try {
    const { data, error } = await signUp(email, password, username);

    if (error) {
      showAlert(error.message || 'Could not complete registration.');
      btnSubmitSignUp.disabled = false;
      btnSubmitSignUp.textContent = 'Join the Pantry';
      return;
    }

    // Check if session was created directly or if email confirmation is required
    if (data?.session) {
      showAlert('Account created! Welcome to Sunlit Pantry.', 'success');
      setTimeout(() => {
        window.location.href = redirectTarget;
      }, 500);
    } else {
      showAlert('Account registered! Please check your email inbox to confirm your account, then sign in.', 'info');
      setTab('signin');
      btnSubmitSignUp.disabled = false;
      btnSubmitSignUp.textContent = 'Join the Pantry';
    }
  } catch (err) {
    showAlert(err.message || 'An unexpected error occurred during signup.');
    btnSubmitSignUp.disabled = false;
    btnSubmitSignUp.textContent = 'Join the Pantry';
  }
});

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
