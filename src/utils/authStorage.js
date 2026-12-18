const AUTH_TOKEN_KEY = "authToken";
const USER_PROFILE_KEY = "userProfile";

/** Return the stored bearer token, or null if absent. */
export function getAuthToken() {
  const token = sessionStorage.getItem(AUTH_TOKEN_KEY);
  return token && token.trim() ? token.trim() : null;
}

/** Return the parsed user profile from sessionStorage, or null if missing/corrupt. */
export function getUserProfile() {
  const raw = sessionStorage.getItem(USER_PROFILE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fall through and clear invalid JSON data.
  }

  sessionStorage.removeItem(USER_PROFILE_KEY);
  return null;
}

/** Return true when both a token and valid user profile exist in sessionStorage. */
export function isAuthenticated() {
  return Boolean(getAuthToken() && getUserProfile());
}

/** Persist the user profile in sessionStorage, stripping oversized inline data URLs if quota is exceeded. */
export function saveUserProfile(profile) {
  try {
    sessionStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    const compactProfile = {
      ...profile,
      image:
        typeof profile.image === "string" && profile.image.startsWith("data:")
          ? null
          : (profile.image ?? null),
      cover:
        typeof profile.cover === "string" && profile.cover.startsWith("data:")
          ? null
          : (profile.cover ?? null),
    };

    try {
      sessionStorage.setItem(USER_PROFILE_KEY, JSON.stringify(compactProfile));
    } catch {
      // Ignore if browser storage is unavailable.
    }
  }
}

/** Store the auth token and user profile in sessionStorage. */
export function setAuthSession(token, profile) {
  sessionStorage.setItem(AUTH_TOKEN_KEY, token);
  saveUserProfile(profile);
}

/** Remove all authentication data from sessionStorage. */
export function clearAuthSession() {
  sessionStorage.removeItem(AUTH_TOKEN_KEY);
  sessionStorage.removeItem(USER_PROFILE_KEY);
}
