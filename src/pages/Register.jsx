
import React, { useState } from "react";
import { Eye, EyeOff, UserPlus, Camera } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./Register.css";

function Register() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [profileImage, setProfileImage] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  // Handle profile image upload
  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (file) {
      if (!file.type.startsWith("image/")) {
        setMessage("Please select a valid image.");
        return;
      }

      setProfileImage(URL.createObjectURL(file));
      setMessage("");
    }
  };

  // Handle registration
  const handleSubmit = (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setMessage("Passwords do not match!");
      return;
    }

    if (formData.password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    setMessage("Registration form submitted successfully!");
    console.log("Registration Data:", formData);
  };

  // Default avatar initials
  const initials = formData.fullName
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="register-page">
      <div className="register-card">

        <div className="register-heading">
          <div className="register-icon">
            <UserPlus size={26} />
          </div>

          <h1>Create Account</h1>
          <p>Register to get started with your account</p>
        </div>

        <form onSubmit={handleSubmit}>

          {/* Profile Picture */}
          <div className="profile-upload">
            <label htmlFor="profileImage" className="avatar-label">
              {profileImage ? (
                <img src={profileImage} alt="Profile" />
              ) : (
                <span>{initials || "U"}</span>
              )}

              <div className="camera-icon">
                <Camera size={16} />
              </div>
            </label>

            <input
              type="file"
              id="profileImage"
              accept="image/*"
              onChange={handleImageChange}
              hidden
            />

            <p>Upload profile picture (optional)</p>
          </div>

          {/* Full Name */}
          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              name="fullName"
              placeholder="Enter your full name"
              value={formData.fullName}
              onChange={handleChange}
              required
            />
          </div>

          {/* Email */}
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          {/* Password */}
          <div className="form-group">
            <label>Password</label>

            <div className="password-field">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Create a password"
                value={formData.password}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="eye-button"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="form-group">
            <label>Confirm Password</label>

            <div className="password-field">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                className="eye-button"
              >
                {showConfirmPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>
          </div>

          {message && (
            <p className="register-message">{message}</p>
          )}

          <button type="submit" className="register-button">
            Create Account
          </button>

        </form>

        <div className="login-link">
          Already have an account? <a href="/login">Login</a>
        </div>

      </div>
    </div>
  );
}

export default Register;
