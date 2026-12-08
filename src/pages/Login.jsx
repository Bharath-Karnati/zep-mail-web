import { useState } from "react";
import { Check, Eye, EyeOff, LockKeyhole, Mail, Zap } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  extractAuthToken,
  extractUserProfile,
  loginUserApi,
} from "../services/api";
import { getUserProfile, setAuthSession } from "../utils/authStorage";
import { DOMAIN, parseZepmailUsername } from "../utils/validation";
import "./Login.css";

const FEATURES = [
  `Custom @${DOMAIN} Address`,
  "JPG Profile Avatar Support",
  "End-to-End Encryption",
  "Team Collaboration Tools",
];

function Login() {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const hasUrlError = searchParams.has("error");

  const initialEmail = location.state?.prefillEmail || "";
  const initialUsername = initialEmail.endsWith(`@${DOMAIN}`)
    ? initialEmail.slice(0, -(DOMAIN.length + 1))
    : initialEmail;

  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(
    location.state?.notice ||
      (hasUrlError ? "Authentication failed. Please sign in again." : "")
  );
  const [isError, setIsError] = useState(hasUrlError);

  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setIsError(false);

    const parsed = parseZepmailUsername(username, { strict: false });
    if (parsed.error) {
      setIsError(true);
      setMessage(parsed.error);
      return;
    }

    if (!password.trim()) {
      setIsError(true);
      setMessage("Please enter your password.");
      return;
    }

    const fullEmail = parsed.email;
    setLoading(true);

    try {
      const data = await loginUserApi(fullEmail, password);
      const token = extractAuthToken(data) || `session-${Date.now()}`;
      const saved = getUserProfile() || {};

      const userProfile = extractUserProfile(data, {
        name:
          saved.email === fullEmail && saved.name
            ? saved.name
            : parsed.username.charAt(0).toUpperCase() + parsed.username.slice(1),
        email: fullEmail,
        image: saved.email === fullEmail ? saved.image || null : null,
        cover: saved.email === fullEmail ? saved.cover || null : null,
      });

      setAuthSession(token, userProfile);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setIsError(true);
      setMessage(err.message || "Invalid username or password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <Link to="/login" className="login-brand">
        <Zap size={24} className="login-brand-bolt" />
        <span>ZepMail</span>
      </Link>

      <div className="login-card">
        <div className="login-heading">
          <h1>Welcome back</h1>
          <p>Sign in to continue to your @{DOMAIN} mailbox</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-username">Mailbox Address</label>
            <div className="login-input domain-locked-group">
              <Mail size={17} />
              <input
                id="login-username"
                type="text"
                name="username"
                placeholder="Enter username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <span className="domain-tag">@{DOMAIN}</span>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <div className="login-input">
              <LockKeyhole size={17} />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="login-eye"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            <div className="forgot-password-below">
              <Link to="/forgot-password">Forgot Password?</Link>
            </div>
          </div>

          {message && (
            <p
              className={isError ? "login-error" : "login-success"}
              role="alert"
            >
              {message}
            </p>
          )}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="register-link">
          Don&apos;t have an account? <Link to="/register">Create Account</Link>
        </div>

        <div className="login-features">
          {FEATURES.map((item) => (
            <div key={item} className="login-feature-item">
              <span className="login-feature-check" aria-hidden="true">
                <Check size={11} />
              </span>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="login-credit">
        Composition by <Link to="/register">ZepMail</Link>
      </div>
    </div>
  );
}

export default Login;