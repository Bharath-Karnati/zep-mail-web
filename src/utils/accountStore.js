import {
  clearAuthSession,
  getAuthToken,
  getUserProfile,
  setAuthSession,
} from "./authStorage";

const ACCOUNTS_KEY = "zepmail_accounts";
const ACTIVE_EMAIL_KEY = "zepmail_active_email";

function normalizeAccount(acc) {
  if (!acc || !acc.email) return null;
  const email = acc.email.trim().toLowerCase();
  return {
    name: acc.name || acc.username || email.split("@")[0],
    email,
    role: acc.role || "Pro",
    image: acc.image || acc.profileImage || null,
    cover: acc.cover || acc.coverImage || null,
    token: acc.token || "",
  };
}

export function getStoredAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const normalized = Array.isArray(list)
      ? list.map(normalizeAccount).filter(Boolean)
      : [];

    // If an active session exists in authStorage but isn't in localStorage yet, seed it
    if (normalized.length === 0) {
      const token = getAuthToken();
      const profile = getUserProfile();
      if (token && profile?.email) {
        const seeded = normalizeAccount({ ...profile, token });
        if (seeded) {
          localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([seeded]));
          localStorage.setItem(ACTIVE_EMAIL_KEY, seeded.email);
          return [seeded];
        }
      }
    }

    return normalized;
  } catch {
    return [];
  }
}

export function getActiveEmail() {
  return (localStorage.getItem(ACTIVE_EMAIL_KEY) || "").trim().toLowerCase();
}

export function getActiveAccount() {
  const accounts = getStoredAccounts();
  const activeEmail = getActiveEmail();
  return (
    accounts.find((acc) => acc.email === activeEmail) || accounts[0] || null
  );
}

export function getActiveToken() {
  const active = getActiveAccount();
  return active?.token || getAuthToken() || "";
}

/** Add or update a signed-in account and set it as active in both localStorage and authStorage */
export function saveAccountSession(accountData) {
  const entry = normalizeAccount(accountData);
  if (!entry || !entry.token) return null;

  const others = getStoredAccounts().filter((acc) => acc.email !== entry.email);
  const nextAccounts = [entry, ...others];

  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(nextAccounts));
  localStorage.setItem(ACTIVE_EMAIL_KEY, entry.email);

  setAuthSession(entry.token, {
    name: entry.name,
    email: entry.email,
    role: entry.role,
    image: entry.image,
    cover: entry.cover,
  });

  return entry;
}

/** Switch active account without logging out other saved accounts */
export function switchAccountSession(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const target = getStoredAccounts().find(
    (acc) => acc.email === normalizedEmail
  );
  if (!target) return null;

  localStorage.setItem(ACTIVE_EMAIL_KEY, normalizedEmail);
  setAuthSession(target.token, {
    name: target.name,
    email: target.email,
    role: target.role,
    image: target.image,
    cover: target.cover,
  });

  return target;
}

/** Remove one account; switches to another saved account if available */
export function removeAccountSession(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const remaining = getStoredAccounts().filter(
    (acc) => acc.email !== normalizedEmail
  );
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(remaining));

  if (remaining.length > 0) {
    return switchAccountSession(remaining[0].email);
  }

  localStorage.removeItem(ACTIVE_EMAIL_KEY);
  clearAuthSession();
  return null;
}

/** Sign out of all accounts */
export function signOutAllAccounts() {
  localStorage.removeItem(ACCOUNTS_KEY);
  localStorage.removeItem(ACTIVE_EMAIL_KEY);
  clearAuthSession();
}