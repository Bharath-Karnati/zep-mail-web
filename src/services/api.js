const API_URL =
  import.meta.env.VITE_API_BASE_URL || "https://jsonplaceholder.typicode.com";

// 1. Login API
export async function loginUserApi(email, password) {
  const endpoint = API_URL.includes("jsonplaceholder.typicode.com")
    ? `${API_URL}/posts`
    : `${API_URL}/auth/login`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Invalid email or password.");
  }
  return data;
}

// 2. Register API (supports JPG file upload via FormData)
export async function registerUserApi({ fullName, email, password, profileFile }) {
  const endpoint = API_URL.includes("jsonplaceholder.typicode.com")
    ? `${API_URL}/posts`
    : `${API_URL}/auth/register`;

  const payload = new FormData();
  payload.append("fullName", fullName);
  payload.append("email", email);
  payload.append("password", password);
  if (profileFile) {
    payload.append("profileImage", profileFile);
  }

  const response = await fetch(endpoint, {
    method: "POST",
    body: payload,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Registration failed.");
  }
  return data;
}