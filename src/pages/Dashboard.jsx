import { useEffect, useState } from "react";
import { Camera, Pencil, Trash2, LogOut, User, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  deleteAccountApi,
  extractUserProfile,
  getCurrentUserApi,
  logoutUserApi,
  updateUserProfileApi,
  uploadCoverImageApi,
  uploadProfileImageApi,
} from "../services/api";
import {
  clearAuthSession,
  getUserProfile,
  saveUserProfile,
} from "../utils/authStorage";
import {
  DOMAIN,
  MAX_IMAGE_SIZE_MB,
  getInitials,
  parseZepmailUsername,
  validateFullName,
  validateJpgImage,
} from "../utils/validation";
import "./Dashboard.css";

function extractLocalPart(email) {
  const lower = String(email ?? "").trim().toLowerCase();
  const suffix = `@${DOMAIN}`;
  return lower.endsWith(suffix) ? lower.slice(0, -suffix.length) : lower;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image preview."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read image preview."));
    reader.readAsDataURL(file);
  });
}

function Dashboard() {
  const navigate = useNavigate();

  const cached = getUserProfile();
  const [user, setUser] = useState({
    name: cached?.name || "ZepMail User",
    email: cached?.email || "",
    image: cached?.image || null,
    cover: cached?.cover || null,
  });

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(extractLocalPart(user.email));
  const [saving, setSaving] = useState(false);
  const [uploadingType, setUploadingType] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function syncProfile() {
      try {
        const data = await getCurrentUserApi();
        if (cancelled) return;

        const fallbackProfile = getUserProfile() || {
          name: "ZepMail User",
          email: "",
          image: null,
          cover: null,
        };
        const synced = extractUserProfile(data, fallbackProfile);
        saveUserProfile(synced);
        setUser(synced);
        setName(synced.name);
        setUsername(extractLocalPart(synced.email));
      } catch (err) {
        if (cancelled) return;
        if (err.status === 401) {
          clearAuthSession();
          navigate("/login", { replace: true });
          return;
        }
        setError(err.message || "Could not refresh profile from server.");
      }
    }

    syncProfile();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  async function handleImage(e, type) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");
    setNotice("");

    const validation = validateJpgImage(file, MAX_IMAGE_SIZE_MB);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setUploadingType(type);
    try {
      const data =
        type === "profile"
          ? await uploadProfileImageApi(file)
          : await uploadCoverImageApi(file);

      const extracted = extractUserProfile(data);
      const uploadedUrl =
        type === "profile" ? extracted.image : extracted.cover;
      const finalImage = uploadedUrl || (await readFileAsDataUrl(file));

      const nextUser = {
        ...user,
        ...(type === "profile"
          ? { image: finalImage }
          : { cover: finalImage }),
      };
      saveUserProfile(nextUser);
      setUser(nextUser);
      setNotice(
        type === "profile"
          ? "Profile picture updated."
          : "Cover photo updated."
      );
    } catch (err) {
      if (err.status === 401) {
        clearAuthSession();
        navigate("/login", { replace: true });
        return;
      }
      setError(err.message || "Failed to upload image.");
    } finally {
      setUploadingType(null);
    }
  }

  function handleStartEdit() {
    setError("");
    setNotice("");
    setName(user.name);
    setUsername(extractLocalPart(user.email));
    setEditing(true);
  }

  function handleCancelEdit() {
    setError("");
    setName(user.name);
    setUsername(extractLocalPart(user.email));
    setEditing(false);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setNotice("");

    const nameCheck = validateFullName(name);
    if (nameCheck.error) {
      setError(nameCheck.error);
      return;
    }

    const parsedEmail = parseZepmailUsername(username, { strict: true });
    if (parsedEmail.error) {
      setError(parsedEmail.error);
      return;
    }

    setSaving(true);
    try {
      const data = await updateUserProfileApi({
        fullName: nameCheck.value,
        email: parsedEmail.email,
      });

      const nextUser = extractUserProfile(data, {
        ...user,
        name: nameCheck.value,
        email: parsedEmail.email,
      });
      saveUserProfile(nextUser);
      setUser(nextUser);
      setName(nextUser.name);
      setUsername(extractLocalPart(nextUser.email));

      setEditing(false);
      setNotice("Profile updated successfully.");
    } catch (err) {
      if (err.status === 401) {
        clearAuthSession();
        navigate("/login", { replace: true });
        return;
      }
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logoutUserApi();
    } catch {
      // Clear local session even if the backend is stateless or offline.
    } finally {
      clearAuthSession();
      setLoggingOut(false);
      navigate("/login", { replace: true });
    }
  }

  async function handleConfirmDelete() {
    setError("");
    setNotice("");
    setDeleting(true);

    try {
      await deleteAccountApi();
      clearAuthSession();
      navigate("/login", {
        replace: true,
        state: { notice: "Your account has been deleted." },
      });
    } catch (err) {
      if (err.status === 401) {
        clearAuthSession();
        navigate("/login", { replace: true });
        return;
      }
      setError(err.message || "Failed to delete account.");
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  const initials = getInitials(user.name);

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h2>ZepMail</h2>

        <button type="button" onClick={handleLogout} disabled={loggingOut}>
          <LogOut size={17} /> {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </header>

      <main className="dashboard-main">
        <section className="profile-cover">
          {user.cover && <img src={user.cover} alt="Cover" />}

          <label
            htmlFor="cover-upload"
            className={`cover-edit${uploadingType === "cover" ? " is-disabled" : ""}`}
          >
            <Camera size={16} />
            {uploadingType === "cover" ? "Uploading..." : "Edit cover photo"}
          </label>

          <input
            type="file"
            id="cover-upload"
            accept=".jpg,.jpeg,image/jpeg"
            hidden
            disabled={uploadingType !== null}
            onChange={(e) => handleImage(e, "cover")}
          />
        </section>

        <section className="profile-section">
          <div className="profile-picture">
            {user.image ? (
              <img src={user.image} alt="Profile" />
            ) : (
              <span>{initials || <User size={45} />}</span>
            )}

            <label
              htmlFor="profile-upload"
              title="Change profile picture"
              aria-label="Change profile picture"
              className={uploadingType === "profile" ? "is-disabled" : undefined}
            >
              <Camera size={17} />
            </label>

            <input
              type="file"
              id="profile-upload"
              accept=".jpg,.jpeg,image/jpeg"
              hidden
              disabled={uploadingType !== null}
              onChange={(e) => handleImage(e, "profile")}
            />
          </div>

          {error && (
            <div className="dashboard-banner dashboard-banner-error" role="alert">
              <span>{error}</span>
              <button
                type="button"
                className="banner-close"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {notice && (
            <div className="dashboard-banner dashboard-banner-success" role="status">
              <span>{notice}</span>
              <button
                type="button"
                className="banner-close"
                aria-label="Dismiss message"
                onClick={() => setNotice("")}
              >
                <X size={16} />
              </button>
            </div>
          )}

          <div className="profile-details">
            <div>
              <h1>{user.name}</h1>
              <p>{user.email}</p>
            </div>

            {!editing && (
              <button
                type="button"
                className="edit-profile"
                onClick={handleStartEdit}
              >
                <Pencil size={16} /> Edit Profile
              </button>
            )}
          </div>

          {editing && (
            <form className="edit-form" onSubmit={handleSave}>
              <label htmlFor="edit-full-name">Full Name</label>
              <input
                id="edit-full-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <label htmlFor="edit-username">Email Address</label>
              <div className="dashboard-domain-group">
                <input
                  id="edit-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
                <span className="dashboard-domain-tag">@{DOMAIN}</span>
              </div>

              <div className="form-buttons">
                <button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="profile-divider"></div>

          {!confirmDelete ? (
            <button
              type="button"
              className="delete-account"
              onClick={() => {
                setError("");
                setNotice("");
                setConfirmDelete(true);
              }}
            >
              <Trash2 size={17} /> Delete Account
            </button>
          ) : (
            <div className="delete-confirm-box" role="alert">
              <p>
                Are you sure you want to delete your account? This action cannot
                be undone.
              </p>
              <div className="delete-confirm-actions">
                <button
                  type="button"
                  className="delete-confirm-btn"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                >
                  {deleting ? "Deleting..." : "Yes, Delete Account"}
                </button>
                <button
                  type="button"
                  className="delete-cancel-btn"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
