import { useState } from "react";
import { Eye, EyeOff, UserPlus, Camera } from "lucide-react";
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
  getInitials,
  parseZepmailUsername,
  validateFullName,
  validateJpgImage,
} from "../utils/validation";
import "./Register.css";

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
            notice:
              data?.message || "Account created successfully! Please sign in.",
          },
        });
      }
    } catch (err) {
      setMessage(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const initials = getInitials(formData.fullName);

  return (
    <div className="register-page">
      <div className="register-card">
        <div className="register-heading">
          <div className="register-icon">
            <UserPlus size={26} />
          </div>
          <h1>Create Account</h1>
          <p>Register your new @{DOMAIN} mailbox</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="profile-upload">
            <label
              htmlFor="profileImage"
              className="avatar-label"
              aria-label="Upload profile picture"
            >
              {profileImage ? (
                <img src={profileImage} alt="Profile Preview" />
              ) : (
                <span>{initials || "U"}</span>
              )}
              <div className="camera-icon" aria-hidden="true">
                <Camera size={16} />
              </div>
            </label>

            <input
              type="file"
              id="profileImage"
              accept=".jpg,.jpeg,image/jpeg"
              onChange={handleImageChange}
              hidden
            />
            <p>Upload profile picture (JPG only, max {MAX_IMAGE_SIZE_MB} MB)</p>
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
            <label htmlFor="register-username">Email Address</label>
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

          <div className="form-group">
            <label htmlFor="register-password">Password</label>
            <div className="password-field">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Create a password"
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
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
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
                placeholder="Confirm your password"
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
                {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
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
          Already have an account? <Link to="/login">Login</Link>
        </div>
      </div>
    </div>
  );
}

export default Register;
