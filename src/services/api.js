import { getActiveToken } from "../utils/accountStore";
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
    // Prefer multi-account active token, fallback to legacy authStorage token
    const token = getActiveToken() || getAuthToken();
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
    name: source.fullName || source.name || source.username || fallback.name || "",
    email: source.email || fallback.email || "",
    role: source.role || fallback.role || "Pro",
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

/** Authenticate an existing user (supports both (email, password) and ({ email, password })). */
export function loginUserApi(emailOrPayload, password) {
  const payload =
    typeof emailOrPayload === "object" && emailOrPayload !== null
      ? {
          email: emailOrPayload.email,
          password: emailOrPayload.password,
        }
      : { email: emailOrPayload, password };

  return request("/auth/login", {
    method: "POST",
    body: payload,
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

/** Fetch Inbox emails for the signed-in user using the JWT token. */
export function getInboxEmailsApi() {
  return request("/emails/inbox", {
    method: "GET",
    auth: true,
    fallbackError: "Failed to load inbox emails.",
  });
}

/** Mark a specific email as read. */
export function markEmailAsReadApi(emailId) {
  return request(`/emails/${encodeURIComponent(emailId)}/read`, {
    method: "PUT",
    auth: true,
    fallbackError: "Failed to mark email as read.",
  });
}

/** Star an email for the signed-in user. */
export function starEmailApi(emailId) {
  return request(`/emails/${encodeURIComponent(emailId)}/star`, {
    method: "PUT",
    auth: true,
    fallbackError: "Failed to star email.",
  });
}

/** Remove the star from an email. */
export function unstarEmailApi(emailId) {
  return request(`/emails/${encodeURIComponent(emailId)}/unstar`, {
    method: "PUT",
    auth: true,
    fallbackError: "Failed to unstar email.",
  });
}

/** Fetch starred emails for the signed-in user. */
export function getStarredEmailsApi() {
  return request("/emails/starred", {
    method: "GET",
    auth: true,
    fallbackError: "Failed to load starred emails.",
  });
}

/** Fetch sent emails for the signed-in user. */
export function getSentEmailsApi() {
  return request("/emails/sent", {
    method: "GET",
    auth: true,
    fallbackError: "Failed to load sent emails.",
  });
}

/** Fetch draft emails for the signed-in user. */
export function getDraftsApi() {
  return request("/emails/drafts", {
    method: "GET",
    auth: true,
    fallbackError: "Failed to load drafts.",
  });
}

/** Fetch snoozed emails for the signed-in user. */
export function getSnoozedEmailsApi() {
  return request("/emails/snoozed", {
    method: "GET",
    auth: true,
    fallbackError: "Failed to load snoozed emails.",
  });
}

/** Fetch archived emails for the signed-in user. */
export function getArchivedEmailsApi() {
  return request("/emails/archived", {
    method: "GET",
    auth: true,
    fallbackError: "Failed to load archived emails.",
  });
}

/** Fetch spam emails for the signed-in user. */
export function getSpamEmailsApi() {
  return request("/emails/spam", {
    method: "GET",
    auth: true,
    fallbackError: "Failed to load spam emails.",
  });
}

/** Move an email to Trash. */
export function moveToTrashApi(emailId) {
  return request(`/emails/${encodeURIComponent(emailId)}/trash`, {
    method: "PUT",
    auth: true,
    fallbackError: "Failed to move email to Trash.",
  });
}

/** Fetch trashed emails. */
export function getTrashEmailsApi() {
  return request("/emails/trash", {
    method: "GET",
    auth: true,
    fallbackError: "Failed to load Trash emails.",
  });
}

/** Restore an email from Trash. */
export function restoreEmailApi(emailId) {
  return request(`/emails/trash/${encodeURIComponent(emailId)}/restore`, {
    method: "PUT",
    auth: true,
    fallbackError: "Failed to restore email.",
  });
}

/** Permanently delete an email from Trash. */
export function permanentlyDeleteEmailApi(emailId) {
  return request(`/emails/trash/${encodeURIComponent(emailId)}/permanent`, {
    method: "DELETE",
    auth: true,
    fallbackError: "Failed to permanently delete email.",
  });
}

export function getUnreadEmailsApi() {
  return request("/emails/unread", {
    method: "GET",
    auth: true,
    fallbackError: "Failed to load unread emails.",
  });
}

export function markEmailAsUnreadApi(emailId) {
  return request(`/emails/${encodeURIComponent(emailId)}/unread`, {
    method: "PUT",
    auth: true,
    fallbackError: "Failed to mark email as unread.",
  });
}

export function sendEmailApi(emailData) {
  return request("/emails/send", {
    method: "POST",
    body: emailData,
    auth: true,
    fallbackError: "Failed to send email.",
  });
}

export function replyEmailApi(emailId, replyData) {
  return request(`/emails/${encodeURIComponent(emailId)}/reply`, {
    method: "POST",
    body: replyData,
    auth: true,
    fallbackError: "Failed to reply to email.",
  });
}

export function forwardEmailApi(emailId, forwardData) {
  return request(`/emails/${encodeURIComponent(emailId)}/forward`, {
    method: "POST",
    body: forwardData,
    auth: true,
    fallbackError: "Failed to forward email.",
  });
}

export function getConversationApi(threadId) {
  return request(`/emails/conversation/${encodeURIComponent(threadId)}`, {
    method: "GET",
    auth: true,
    fallbackError: "Failed to load conversation.",
  });
}

export function snoozeEmailApi(emailId, snoozedUntil) {
  return request(`/emails/${encodeURIComponent(emailId)}/snooze`, {
    method: "PUT",
    body: { snoozedUntil },
    auth: true,
    fallbackError: "Failed to snooze email.",
  });
}

export function unsnoozeEmailApi(emailId) {
  return request(`/emails/${encodeURIComponent(emailId)}/unsnooze`, {
    method: "PUT",
    auth: true,
    fallbackError: "Failed to unsnooze email.",
  });
}

/* ================================
   COMPOSE EMAIL - DRAFT APIs
================================ */

/**
 * Save a new draft or update an existing draft.
 * If emailId is provided, the existing draft is updated.
 */
export function saveDraftApi(draftData) {
  return request("/emails/drafts", {
    method: "POST",
    body: draftData,
    auth: true,
    fallbackError: "Failed to save draft.",
  });
}

/**
 * Send an existing saved draft.
 * Backend endpoint: PUT /api/emails/drafts/{emailId}/send
 */
export function sendDraftApi(emailId) {
  return request(
    `/emails/drafts/${encodeURIComponent(emailId)}/send`,
    {
      method: "PUT",
      auth: true,
      fallbackError: "Failed to send draft.",
    }
  );
}

/**
 * Delete a draft by moving it to Trash.
 */
export function deleteDraftApi(emailId) {
  return request(`/emails/drafts/${encodeURIComponent(emailId)}`, {
    method: "DELETE",
    auth: true,
    fallbackError: "Failed to delete draft.",
  });
}

/* ================================
   COMPOSE EMAIL - ATTACHMENT APIs
================================ */

/**
 * Upload one or more files to an existing draft.
 * Backend expects multipart field name: files
 */
export function uploadEmailAttachmentsApi(emailId, files) {
  const formData = new FormData();

  Array.from(files).forEach((file) => {
    formData.append("files", file);
  });

  return request(
    `/emails/${encodeURIComponent(emailId)}/attachments`,
    {
      method: "POST",
      body: formData,
      auth: true,
      fallbackError: "Failed to upload attachments.",
    }
  );
}

/**
 * Get all attachments belonging to an email.
 */
export function getEmailAttachmentsApi(emailId) {
  return request(
    `/emails/${encodeURIComponent(emailId)}/attachments`,
    {
      method: "GET",
      auth: true,
      fallbackError: "Failed to load attachments.",
    }
  );
}

/**
 * Delete an attachment from a draft.
 */
export function deleteEmailAttachmentApi(emailId, attachmentId) {
  return request(
    `/emails/${encodeURIComponent(emailId)}/attachments/${encodeURIComponent(attachmentId)}`,
    {
      method: "DELETE",
      auth: true,
      fallbackError: "Failed to delete attachment.",
    }
  );
}

/**
 * Download an attachment.
 * This uses fetch directly because the response is a binary file,
 * not JSON.
 */
export async function downloadEmailAttachmentApi(emailId, attachmentId) {
  const baseUrl = getApiBaseUrl();
  const token = getActiveToken() || getAuthToken();

  if (!token) {
    const error = new Error("Session expired. Please sign in again.");
    error.status = 401;
    throw error;
  }

  let response;

  try {
    response = await fetch(
      `${baseUrl}/emails/${encodeURIComponent(emailId)}/attachments/${encodeURIComponent(attachmentId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  } catch {
    throw new Error(
      "Unable to reach the server. Please check your connection and backend API."
    );
  }

  if (!response.ok) {
    const error = new Error(
      `Failed to download attachment. (HTTP ${response.status})`
    );
    error.status = response.status;
    throw error;
  }

  return response.blob();
}