import React, { useState } from "react";
import { Camera, Pencil, Trash2, LogOut, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();

  // Get registered user's details
  const savedUser = JSON.parse(sessionStorage.getItem("userProfile")) || {};

  const [user, setUser] = useState({
    name: savedUser.name || "Your Name",
    email: savedUser.email || "your@email.com",
    image: savedUser.image || null,
  });

  const [cover, setCover] = useState(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);

  const handleImage = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== "image/jpeg") {
      alert("Please upload a JPG / JPEG image only.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Img = reader.result;
      if (type === "profile") {
        const updatedUser = { ...user, image: base64Img };
        setUser(updatedUser);
        sessionStorage.setItem("userProfile", JSON.stringify(updatedUser));
      } else {
        setCover(base64Img);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setUser({ ...user, name, email });
    setEditing(false);
  };

  const initials = user.name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="dashboard">

      <header className="dashboard-header">
        <h2>UserSpace</h2>

        <button onClick={() => navigate("/login")}>
          <LogOut size={17} /> Logout
        </button>
      </header>

      <main className="dashboard-main">

        {/* Cover banner */}
        <section className="profile-cover">
          {cover && <img src={cover} alt="Cover" />}

          <label htmlFor="cover-upload" className="cover-edit">
            <Camera size={16} />
            Edit cover photo
          </label>

          <input
            type="file"
            id="cover-upload"
            accept="image/*"
            hidden
            onChange={(e) => handleImage(e, "cover")}
          />
        </section>

        {/* Profile section */}
        <section className="profile-section">

          <div className="profile-picture">
            {user.image ? (
              <img src={user.image} alt="Profile" />
            ) : (
              <span>{initials || <User size={45} />}</span>
            )}

            <label htmlFor="profile-upload" title="Change profile picture">
              <Camera size={17} />
            </label>

            <input
              type="file"
              id="profile-upload"
              accept="image/*"
              hidden
              onChange={(e) => handleImage(e, "profile")}
            />
          </div>

          <div className="profile-details">
            <div>
              <h1>{user.name}</h1>
              <p>{user.email}</p>
            </div>

            {!editing && (
              <button
                className="edit-profile"
                onClick={() => setEditing(true)}
              >
                <Pencil size={16} /> Edit Profile
              </button>
            )}
          </div>

          {editing && (
            <form className="edit-form" onSubmit={handleSave}>
              <label>Full Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <div className="form-buttons">
                <button type="submit">Save Changes</button>
                <button type="button" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="profile-divider"></div>

          <button
            className="delete-account"
            onClick={() => {
              if (window.confirm("Are you sure you want to delete your account?")) {
                navigate("/login");
              }
            }}
          >
            <Trash2 size={17} /> Delete Account
          </button>

        </section>
      </main>
    </div>
  );
}

export default Dashboard;