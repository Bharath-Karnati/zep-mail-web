export const DOMAIN = "zepmail.com";
export const MAX_IMAGE_SIZE_MB = 2;

const STRICT_LOCAL_PART_RE = /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])$/;
const LOGIN_LOCAL_PART_RE = /^[a-z0-9._-]+$/;

/**
 * Validate and normalize a ZepMail username or full @zepmail.com email address.
 * Rejects foreign email domains, spaces, and invalid characters instead of mutating input silently.
 */
export function parseZepmailUsername(input, { strict = false } = {}) {
  const raw = String(input ?? "").trim().toLowerCase();

  if (!raw) {
    return { error: "Please enter your username.", username: "", email: "" };
  }

  if (/\s/.test(raw)) {
    return { error: "Username cannot contain spaces.", username: "", email: "" };
  }

  let localPart = raw;
  if (raw.includes("@")) {
    const parts = raw.split("@");
    if (parts.length !== 2 || parts[1] !== DOMAIN) {
      return {
        error: `Only @${DOMAIN} email addresses are allowed.`,
        username: "",
        email: "",
      };
    }
    localPart = parts[0];
  }

  if (!localPart) {
    return { error: "Please enter a valid username.", username: "", email: "" };
  }

  if (localPart.includes("..")) {
    return {
      error: "Username cannot contain consecutive dots.",
      username: "",
      email: "",
    };
  }

  if (strict) {
    if (localPart.length < 3) {
      return {
        error: "Username must be at least 3 characters.",
        username: "",
        email: "",
      };
    }
    if (!STRICT_LOCAL_PART_RE.test(localPart)) {
      return {
        error:
          "Username must start and end with a letter or number, and contain only letters, numbers, '.', '_', or '-'.",
        username: "",
        email: "",
      };
    }
  } else if (!LOGIN_LOCAL_PART_RE.test(localPart)) {
    return {
      error: "Username can only contain letters, numbers, '.', '_', or '-'.",
      username: "",
      email: "",
    };
  }

  return {
    error: null,
    username: localPart,
    email: `${localPart}@${DOMAIN}`,
  };
}

/** Validate a user's display full name. */
export function validateFullName(value) {
  const trimmed = String(value ?? "").trim();

  if (!trimmed) {
    return { error: "Please enter your full name.", value: "" };
  }
  if (trimmed.length < 2) {
    return { error: "Full name must be at least 2 characters.", value: trimmed };
  }

  return { error: null, value: trimmed };
}

/** Validate that an uploaded file is a JPG/JPEG image within the allowed size limit. */
export function validateJpgImage(file, maxSizeMb = MAX_IMAGE_SIZE_MB) {
  if (!file) {
    return { valid: false, error: "Please select an image file." };
  }

  const isJpgMime = file.type === "image/jpeg";
  const isJpgExt = /\.(jpg|jpeg)$/i.test(file.name);

  if (!isJpgMime || !isJpgExt) {
    return { valid: false, error: "Only JPG / JPEG images are allowed." };
  }

  if (file.size > maxSizeMb * 1024 * 1024) {
    return {
      valid: false,
      error: `Image must be smaller than ${maxSizeMb} MB.`,
    };
  }

  return { valid: true, error: null };
}

/** Derive up to two uppercase initials from a display name. */
export function getInitials(name) {
  return String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
