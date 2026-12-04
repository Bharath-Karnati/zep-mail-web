import { useState } from "react";
import { KeyRound, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { forgotPasswordApi } from "../services/api";
import { DOMAIN, parseZepmailUsername } from "../utils/validation";
import "./Login.css";

function ForgotPassword() {
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setNotice("");

    const parsed = parseZepmailUsername(username);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }

    setLoading(true);
    try {
      const data = await forgotPasswordApi(parsed.email);
      setNotice(
        data?.message ||
          `If an account exists for ${parsed.email}, recovery instructions have been sent.`
      );
    } catch (err) {
      setError(err.message || "Unable to send password reset instructions.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-heading">
          <div className="login-icon">
            <KeyRound size={26} />
          </div>
          <h1>Forgot Password?</h1>
          <p>Enter your @{DOMAIN} username to recover your account</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="forgot-username">Email Address</label>
            <div className="login-input domain-locked-group">
              <Mail size={18} aria-hidden="true" />
              <input
                id="forgot-username"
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

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="login-success" role="status">
              {notice}
            </p>
          )}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? "Sending Request..." : "Send Reset Link"}
          </button>
        </form>

        <div className="register-link">
          Remembered your password? <Link to="/login">Back to Login</Link>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
