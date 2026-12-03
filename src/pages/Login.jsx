import React, { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";

const DOMAIN = "zepmail.com";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    // Strip @zepmail.com if user accidentally types the full address
    const cleanUser = username.trim().toLowerCase().replace(`@${DOMAIN}`, "");

    if (!cleanUser || !password) {
      setMessage("Please enter your username and password.");
      return;
    }

    const fullEmail = `${cleanUser}@${DOMAIN}`;

    // Save session details so Dashboard displays the logged-in user
    const existingProfile = JSON.parse(sessionStorage.getItem("userProfile")) || {};
    sessionStorage.setItem(
      "userProfile",
      JSON.stringify({
        name:
          existingProfile.email === fullEmail && existingProfile.name
            ? existingProfile.name
            : cleanUser.charAt(0).toUpperCase() + cleanUser.slice(1),
        email: fullEmail,
        image: existingProfile.email === fullEmail ? existingProfile.image : null,
      })
    );

    // Later, replace this with your Java Spring Boot API call: POST /api/auth/login
    navigate("/dashboard");
  };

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

            {/* Moved below the password field */}
            <div className="forgot-password-below">
              <Link to="/forgot-password">Forgot Password?</Link>
            </div>
          </div>

          {message && <p className="login-error">{message}</p>}

          <button type="submit" className="login-button">
            Sign In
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