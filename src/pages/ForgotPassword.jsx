
import { Link } from "react-router-dom";

function ForgotPassword() {
  return (
    <div>
      <h1>Forgot Password?</h1>
      <p>We'll help you recover your account.</p>
      <Link to="/login">Back to Login</Link>
    </div>
  );
}

export default ForgotPassword;
