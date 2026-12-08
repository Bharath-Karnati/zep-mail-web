import { useState } from "react";
import { Camera, Check, Eye, EyeOff, Zap } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  extractAuthToken,
  extractUserProfile,
  registerUserApi,
} from "../services/api";
import { setAuthSession } from "../utils/authStorage";
import {
  DOMAIN,
  MAX_IMAGE_SIZE_MB,
  parseZepmailUsername,
  validateFullName,
  validateJpgImage,
} from "../utils/validation";
import "./Register.css";

const FEATURES = [
  `Custom @${DOMAIN} Address`,
  "JPG Profile Avatar Support",
  "End-to-End Encryption",
  "Team Collaboration Tools",
];

function Register() {
  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    password: "",
    confirmPassword: "",
  });

  const [profileImage, setProfileImage] = useState(null);
  const [profileFile, setProfileFile] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const navigate = useNavigate();

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  function handleImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateJpgImage(file, MAX_IMAGE_SIZE_MB);
    if (!validation.valid) {
      setMessage(validation.error);
      e.target.value = "";
      return;
    }

    setProfileFile(file);
    setMessage("");

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setProfileImage(reader.result);
      }
    };
    reader.onerror = () => {
      setMessage("Unable to preview selected image.");
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    const nameCheck = validateFullName(formData.fullName);
    if (nameCheck.error) {
      setMessage(nameCheck.error);
      return;
    }

    const parsed = parseZepmailUsername(formData.username, { strict: true });
    if (parsed.error) {
      setMessage(parsed.error);
      return;
    }

    if (!formData.password.trim()) {
      setMessage("Password cannot be blank.");
      return;
    }

    if (formData.password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setMessage("Passwords do not match!");
      return;
    }

    const fullEmail = parsed.email;
    setLoading(true);

    try {
      const data = await registerUserApi({
        fullName: nameCheck.value,
        email: fullEmail,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        profileFile,
      });

      const token = extractAuthToken(data);
      if (token) {
        const userProfile = extractUserProfile(data, {
          name: nameCheck.value,
          email: fullEmail,
          image: profileImage || null,
          cover: null,
        });

        setAuthSession(token, userProfile);
        navigate("/dashboard", { replace: true });
      } else {
        navigate("/login", {
          replace: true,
          state: {
            prefillEmail: fullEmail,
            notice:
              typeof data?.message === "string"
                ? data.message
                : "Account created successfully! Please sign in.",
          },
        });
      }
    } catch (err) {
      setMessage(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="register-page">
      <Link to="/register" className="register-brand">
        <Zap size={24} className="register-brand-bolt" />
        <span>ZepMail</span>
      </Link>

      <div className="register-card">
        <div className="register-heading">
          <h1>Create your mailbox</h1>
          <p>Register your new @{DOMAIN} address in seconds</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="profile-upload">
            <label
              htmlFor="profileImage"
              className="avatar-label"
              aria-label="Upload photo"
            >
              {profileImage ? (
                <img src={profileImage} alt="Profile Preview" />
              ) : (
                <>
                  <Camera size={20} />
                  <span>Upload photo</span>
                </>
              )}
            </label>

            <input
              type="file"
              id="profileImage"
              accept=".jpg,.jpeg,image/jpeg"
              onChange={handleImageChange}
              hidden
            />
            {profileFile && (
              <p className="avatar-filename">{profileFile.name}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="register-fullname">Full Name</label>
            <input
              id="register-fullname"
              type="text"
              name="fullName"
              placeholder="Enter your full name"
              autoComplete="name"
              value={formData.fullName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="register-username">Mailbox Address</label>
            <div className="register-domain-group">
              <input
                id="register-username"
                type="text"
                name="username"
                placeholder="Choose username"
                autoComplete="username"
                value={formData.username}
                onChange={handleChange}
                required
              />
              <span className="register-domain-tag">@{DOMAIN}</span>
            </div>
          </div>

          <div className="register-two-col">
            <div className="form-group">
              <label htmlFor="register-password">Password</label>
              <div className="password-field">
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="8+ characters"
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="eye-button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="register-confirm-password">Confirm Password</label>
              <div className="password-field">
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="Confirm password"
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="eye-button"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </div>
          </div>

          {message && (
            <p className="register-message" role="alert">
              {message}
            </p>
          )}

          <button type="submit" className="register-button" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="login-link">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>

        <div className="register-features">
          {FEATURES.map((item) => (
            <div key={item} className="register-feature-item">
              <span className="register-feature-check" aria-hidden="true">
                <Check size={11} />
              </span>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="register-credit">
        Composition by <Link to="/login">ZepMail</Link>
      </div>
    </div>
  );
}

export default Register;