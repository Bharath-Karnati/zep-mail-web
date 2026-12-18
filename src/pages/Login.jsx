import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  extractAuthToken,
  extractUserProfile,
  loginUserApi,
} from "../services/api";
import {
  getStoredAccounts,
  saveAccountSession,
} from "../utils/accountStore";
import { getUserProfile, setAuthSession } from "../utils/authStorage";
import { DOMAIN, parseZepmailUsername } from "../utils/validation";
import "./Login.css";
function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const navigate = useNavigate();
  const location = useLocation();
  const routeNotice = location.state?.notice || "";

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    const parsed = parseZepmailUsername(username);
    if (parsed.error) {
      setMessage(parsed.error);
      return;
    }

    if (!password) {
      setMessage("Please enter your password.");
      return;
    }

    const fullEmail = parsed.email;
    const defaultName =
      parsed.username.charAt(0).toUpperCase() + parsed.username.slice(1);

    setLoading(true);
    try {
      const data = await loginUserApi(fullEmail, password);
      const token = extractAuthToken(data);

      if (!token) {
        throw new Error(
          "Sign-in failed: authentication token missing from server response."
        );
      }

      const cached = getUserProfile();
      const storedMatch = getStoredAccounts().find(
        (acc) => acc.email === fullEmail
      );
      const sameAccount =
        cached?.email === fullEmail ? cached : storedMatch || null;

      const userProfile = extractUserProfile(data, {
        name: sameAccount?.name || defaultName,
        email: fullEmail,
        role: sameAccount?.role || "Pro",
        image: sameAccount?.image || null,
        cover: sameAccount?.cover || null,
      });

      setAuthSession(token, userProfile);
      saveAccountSession({ ...userProfile, token });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setMessage(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-heading">
          <div className="login-icon">
            <LockKeyhole size={26} />
          </div>
          <h1>Welcome Back!</h1>
          <p>Sign in to continue to your @{DOMAIN} account</p>
        </div>

        {routeNotice && !message && (
          <p className="login-success" role="status">
            {routeNotice}
          </p>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-username">Email Address</label>
            <div className="login-input domain-locked-group">
              <Mail size={18} aria-hidden="true" />
              <input
                id="login-username"
                type="text"
                name="username"
                placeholder="username"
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
              <LockKeyhole size={18} aria-hidden="true" />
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
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="forgot-password-below">
              <Link to="/forgot-password">Forgot Password?</Link>
            </div>
          </div>

          {message && (
            <p className="login-error" role="alert">
              {message}
            </p>
          )}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="register-link">
          Don't have an account? <Link to="/register">Create Account</Link>
        </div>
      </div>
    </div>
  );
}

export default Login;