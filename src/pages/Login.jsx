import React, { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { loginUserApi } from "../services/api";
import "./Login.css";

const DOMAIN = "zepmail.com";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    const cleanUser = username.trim().toLowerCase().replace(`@${DOMAIN}`, "");
    if (!cleanUser || !password) {
      setMessage("Please enter your username and password.");
      return;
    }

    const fullEmail = `${cleanUser}@${DOMAIN}`;
    setLoading(true);

    try {
      const data = await loginUserApi(fullEmail, password);

      const saved = JSON.parse(sessionStorage.getItem("userProfile")) || {};
      const userProfile = {
        name:
          saved.email === fullEmail && saved.name
            ? saved.name
            : cleanUser.charAt(0).toUpperCase() + cleanUser.slice(1),
        email: fullEmail,
        image: saved.email === fullEmail ? saved.image : data.image || null,
      };

      sessionStorage.setItem("authToken", data.token || "dummy-token-123");
      sessionStorage.setItem("userProfile", JSON.stringify(userProfile));
      navigate("/dashboard");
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

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <div className="login-input domain-locked-group">
              <Mail size={18} />
              <input
                type="text"
                name="username"
                placeholder="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <span className="domain-tag">@{DOMAIN}</span>
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="login-input">
              <LockKeyhole size={18} />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="login-eye"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="forgot-password-below">
              <Link to="/forgot-password">Forgot Password?</Link>
            </div>
          </div>

          {message && <p className="login-error">{message}</p>}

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