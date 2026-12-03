import React, { useState } from "react";
import { Eye, EyeOff, UserPlus, Camera } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import "./Register.css";

const DOMAIN = "zepmail.com";
const MAX_IMAGE_SIZE_MB = 2;

function Register() {
  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    password: "",
    confirmPassword: "",
  });

  const navigate = useNavigate();

  const [profileImage, setProfileImage] = useState(null); // Base64 preview & storage
  const [profileFile, setProfileFile] = useState(null);   // Raw File for Java multipart API
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  // Strict JPG validation + Base64 conversion
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isJpgMime = file.type === "image/jpeg";
    const isJpgExt = /\.(jpg|jpeg)$/i.test(file.name);

    if (!isJpgMime || !isJpgExt) {
      setMessage("Only JPG / JPEG images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      setMessage(`Image must be smaller than ${MAX_IMAGE_SIZE_MB} MB.`);
      e.target.value = "";
      return;
    }

    setProfileFile(file);
    setMessage("");

    // Convert to Base64 so Dashboard keeps the image even after page refresh
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const cleanUser = formData.username
      .trim()
      .toLowerCase()
      .replace(`@${DOMAIN}`, "")
      .replace(/[^a-z0-9._-]/g, "");

    if (cleanUser.length < 3) {
      setMessage("Username must be at least 3 valid characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setMessage("Passwords do not match!");
      return;
    }

    if (formData.password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    const fullEmail = `${cleanUser}@${DOMAIN}`;

    // Save registered user (including Base64 JPG) for Dashboard display
    const userPayload = {
      name: formData.fullName.trim(),
      email: fullEmail,
      image: profileImage,
    };
    sessionStorage.setItem("userProfile", JSON.stringify(userPayload));

    // When connecting Java Spring Boot API later, send FormData:
    // const payload = new FormData();
    // payload.append("fullName", userPayload.name);
    // payload.append("email", userPayload.email);
    // payload.append("password", formData.password);
    // if (profileFile) payload.append("profileImage", profileFile);

    navigate("/dashboard");
  };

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
          <p>Register your new @{DOMAIN} mailbox</p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Profile Picture (JPG Only) */}
          <div className="profile-upload">
            <label htmlFor="profileImage" className="avatar-label">
              {profileImage ? (
                <img src={profileImage} alt="Profile Preview" />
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
              accept=".jpg,.jpeg,image/jpeg"
              onChange={handleImageChange}
              hidden
            />

            <p>Upload profile picture (JPG only, max 2 MB)</p>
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

          {/* Locked Domain Email Input */}
          <div className="form-group">
            <label>Email Address</label>
            <div className="register-domain-group">
              <input
                type="text"
                name="username"
                placeholder="Choose username"
                value={formData.username}
                onChange={handleChange}
                required
              />
              <span className="register-domain-tag">@{DOMAIN}</span>
            </div>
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
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="eye-button"
              >
                {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {message && <p className="register-message">{message}</p>}

          <button type="submit" className="register-button">
            Create Account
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