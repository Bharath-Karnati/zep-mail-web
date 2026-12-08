import { getAuthToken } from "../utils/authStorage";

const RAW_API_URL = (import.meta.env.VITE_API_BASE_URL || "")
  .trim()
  .replace(/\/+$/, "");

function getApiBaseUrl() {
  if (!RAW_API_URL) {
    throw new Error(
      "Backend API URL is not configured. Set VITE_API_BASE_URL in your .env file."
    );
  }
  return RAW_API_URL;
}

async function parseResponseBody(response) {
  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  if (!text) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const trimmed = text.trim();

  if (
    contentType.includes("application/json") ||
    trimmed.startsWith("{") ||
    trimmed.startsWith("[")
  ) {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  if (!trimmed.startsWith("<")) {
    return { message: trimmed };
  }

  return null;
}

async function request(
  path,
  { method = "GET", body, auth = false, fallbackError = "Request failed." } = {}
) {
  const baseUrl = getApiBaseUrl();
  const headers = {};

  if (auth) {
    const token = getAuthToken();
    if (!token) {
      const authError = new Error("Session expired. Please sign in again.");
      authError.status = 401;
      throw authError;
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: isFormData
        ? body
        : body !== undefined
          ? JSON.stringify(body)
          : undefined,
    });
  } catch {
    throw new Error(
      "Unable to reach the server. Please check your connection and backend API."
    );
  }

  const data = await parseResponseBody(response);

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      `${fallbackError} (HTTP ${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data ?? {};
}

/** Extract an auth token from common backend response shapes. */
export function extractAuthToken(data) {
  const candidate =
    data?.token ??
    data?.accessToken ??
    data?.jwt ??
    data?.data?.token ??
    data?.data?.accessToken ??
    null;

  return typeof candidate === "string" && candidate.trim()
    ? candidate.trim()
    : null;
}

/** Extract normalized user profile fields from common backend response shapes. */
export function extractUserProfile(data, fallback = {}) {
  const source = data?.user ?? data?.data?.user ?? data?.data ?? data ?? {};

  return {
    name: source.fullName || source.name || fallback.name || "",
    email: source.email || fallback.email || "",
    image:
      source.profileImageUrl ||
      source.profileImage ||
      source.imageUrl ||
      source.avatar ||
      source.image ||
      fallback.image ||
      null,
    cover:
      source.coverImageUrl ||
      source.coverImage ||
      source.coverUrl ||
      source.cover ||
      fallback.cover ||
      null,
  };
}

/** Authenticate an existing user. */
export function loginUserApi(email, password) {
  return request("/auth/login", {
    method: "POST",
    body: { email, password },
    fallbackError: "Invalid email or password.",
  });
}

/** Register a new user account with optional JPG profile image. */

export function registerUserApi({
  fullName,
  email,
  password,
  confirmPassword,
  profileFile,
}) {
  const payload = new FormData();

  payload.append("username", fullName);
  payload.append("email", email);
  payload.append("password", password);
  payload.append("confirmPassword", confirmPassword);

  if (profileFile) {
    payload.append("profileImage", profileFile);
  }

  return request("/auth/register", {
    method: "POST",
    body: payload,
    fallbackError: "Registration failed.",
  });
}


/** Request a password reset email/flow for a ZepMail account. */
export function forgotPasswordApi(email) {
  return request("/auth/forgot-password", {
    method: "POST",
    body: { email },
    fallbackError: "Unable to process password reset request.",
  });
}

/** Notify the backend to invalidate the current session if supported. */
export function logoutUserApi() {
  return request("/auth/logout", {
    method: "POST",
    auth: true,
    fallbackError: "Logout failed.",
  });
}

/** Fetch the signed-in user's profile. */
export function getCurrentUserApi() {
  return request("/users/me", {
    method: "GET",
    auth: true,
    fallbackError: "Failed to load user profile.",
  });
}

/** Update the signed-in user's display name and email address. */
export function updateUserProfileApi({ fullName, email }) {
  return request("/users/me", {
    method: "PUT",
    auth: true,
    body: { fullName, email },
    fallbackError: "Failed to update profile.",
  });
}

/** Upload a new profile picture for the signed-in user. */
export function uploadProfileImageApi(file) {
  const payload = new FormData();
  payload.append("profileImage", file);

  return request("/users/me/profile-image", {
    method: "PUT",
    auth: true,
    body: payload,
    fallbackError: "Failed to upload profile image.",
  });
}

/** Upload a new cover photo for the signed-in user. */
export function uploadCoverImageApi(file) {
  const payload = new FormData();
  payload.append("coverImage", file);

  return request("/users/me/cover-image", {
    method: "PUT",
    auth: true,
    body: payload,
    fallbackError: "Failed to upload cover photo.",
  });
}

/** Permanently delete the signed-in user's account. */
export function deleteAccountApi() {
  return request("/users/me", {
    method: "DELETE",
    auth: true,
    fallbackError: "Failed to delete account.",
  });
}
