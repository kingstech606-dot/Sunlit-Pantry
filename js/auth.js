// js/auth.js
import { supabase } from './supabaseClient.js';

/**
 * Get current authenticated user
 */
export async function getCurrentUser() {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) return null;
    return user;
  } catch (err) {
    console.error('Error fetching current user:', err);
    return null;
  }
}

/**
 * Get current session
 */
export async function getSession() {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) return null;
    return session;
  } catch (err) {
    console.error('Error fetching session:', err);
    return null;
  }
}

/**
 * Sign up a new user with email, password, and username.
 * Username is stored in raw_user_meta_data for the database trigger.
 */
export async function signUp(email, password, username) {
  const cleanUsername = (username || '').trim();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        username: cleanUsername
      }
    }
  });

  return { data, error };
}

/**
 * Sign in existing user with email and password
 */
export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password
  });

  return { data, error };
}

/**
 * Sign out current user
 */
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

/**
 * Route guard: requires user to be logged in.
 * If not logged in, redirects to login.html with return target.
 */
export async function requireAuth() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session || !session.user) {
    const pageName = window.location.pathname.split('/').pop() || 'index.html';
    const target = encodeURIComponent(pageName + window.location.search);
    window.location.href = `login.html?redirect=${target}`;
    return null;
  }
  return session.user;
}

/**
 * Route guard: redirect away from auth pages (login) if already logged in.
 */
export async function redirectIfAuth(destination = 'index.html') {
  const { data: { session } } = await supabase.auth.getSession();
  if (session && session.user) {
    window.location.href = destination;
  }
}

/**
 * Subscribe to Supabase auth state changes
 */
export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });
}
