import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { isAuthenticated } from "../utils/authStorage";
import "./Login.css";

function NotFound() {
  const target = isAuthenticated() ? "/dashboard" : "/login";
  const label = isAuthenticated() ? "Back to Dashboard" : "Back to Login";

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-heading">
          <div className="login-icon">
            <Compass size={26} />
          </div>
          <h1>Page Not Found</h1>
          <p>The page you requested does not exist.</p>
        </div>

        <Link to={target} className="login-button auth-link-button">
          {label}
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
