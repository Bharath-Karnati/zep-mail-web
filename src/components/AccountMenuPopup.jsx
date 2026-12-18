import { useEffect, useRef, useState } from "react";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Cloud,
  LogOut,
  Plus,
  X,
} from "lucide-react";
import {
  extractAuthToken,
  extractUserProfile,
  loginUserApi,
} from "../services/api";
import {
  getStoredAccounts,
  removeAccountSession,
  saveAccountSession,
  signOutAllAccounts,
  switchAccountSession,
} from "../utils/accountStore";
import { DOMAIN, getInitials, parseZepmailUsername } from "../utils/validation";

export default function AccountMenuPopup({
  currentUser,
  onClose,
  onOpenFullProfile,
  onAccountSwitched,
  onAllSignedOut,
}) {
  const popupRef = useRef(null);
  const [accounts, setAccounts] = useState(() => getStoredAccounts());
  const [showAccountsList, setShowAccountsList] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");

  // Close popup when clicking outside (unless Add Account modal is open)
  useEffect(() => {
    function handleOutsideClick(e) {
      if (showAddModal) return;
      if (popupRef.current && !popupRef.current.contains(e.target)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [onClose, showAddModal]);

  const otherAccounts = accounts.filter(
    (acc) => acc.email !== currentUser?.email?.toLowerCase()
  );

  function handleSwitch(email) {
    const switched = switchAccountSession(email);
    if (switched) {
      onAccountSwitched(switched);
      onClose();
    }
  }

  async function handleAddAccountSubmit(e) {
    e.preventDefault();
    setAddError("");

    const parsed = parseZepmailUsername(newUsername);
    if (parsed.error) {
      setAddError(parsed.error);
      return;
    }

    if (!newPassword) {
      setAddError("Please enter your password.");
      return;
    }

    const fullEmail = parsed.email;
    const defaultName =
      parsed.username.charAt(0).toUpperCase() + parsed.username.slice(1);

    setAdding(true);
    try {
      const data = await loginUserApi(fullEmail, newPassword);
      const token = extractAuthToken(data);
      if (!token) {
        throw new Error("Authentication token missing from server response.");
      }

      const extracted = extractUserProfile(data, {
        name: defaultName,
        email: fullEmail,
        image: null,
        cover: null,
      });

      const saved = saveAccountSession({
        ...extracted,
        token,
      });

      setAccounts(getStoredAccounts());
      setShowAddModal(false);
      setNewUsername("");
      setNewPassword("");

      if (saved) {
        onAccountSwitched(saved);
      }
      onClose();
    } catch (err) {
      setAddError(err?.message || "Invalid email or password.");
    } finally {
      setAdding(false);
    }
  }

  function handleSignOutCurrent() {
    if (!currentUser?.email) return;
    const nextActive = removeAccountSession(currentUser.email);
    if (nextActive) {
      onAccountSwitched(nextActive);
      onClose();
    } else {
      onAllSignedOut();
    }
  }

  function handleSignOutAll() {
    signOutAllAccounts();
    onAllSignedOut();
  }

  const activeInitials = getInitials(currentUser?.name || "User");

  return (
    <>
      <div
        ref={popupRef}
        style={{
          position: "absolute",
          right: 0,
          top: "calc(100% + 10px)",
          width: "365px",
          borderRadius: "28px",
          background: "#edf2fa",
          padding: "14px",
          boxShadow: "0 18px 40px rgba(15, 23, 42, 0.18)",
          border: "1px solid rgba(148, 163, 184, 0.25)",
          color: "#1e293b",
          zIndex: 1000,
        }}
      >
        {/* Top Row: Centered Email + Close */}
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "4px 0",
          }}
        >
          <span style={{ fontSize: "12px", fontWeight: 500, color: "#475569" }}>
            {currentUser?.email}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account menu"
            style={{
              position: "absolute",
              right: 2,
              background: "transparent",
              border: "none",
              borderRadius: "999px",
              padding: "6px",
              cursor: "pointer",
              color: "#475569",
              display: "flex",
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Active Account Header */}
        <div
          style={{
            marginTop: "10px",
            display: "flex",
            alignItems: "center",
            gap: "14px",
            padding: "0 6px",
          }}
        >
          <div style={{ position: "relative", flexShrink: 0 }}>
            {currentUser?.image ? (
              <img
                src={currentUser.image}
                alt={currentUser.name}
                style={{
                  width: "62px",
                  height: "62px",
                  borderRadius: "999px",
                  objectFit: "cover",
                  border: "2px solid #6366f1",
                }}
              />
            ) : (
              <div
                style={{
                  width: "62px",
                  height: "62px",
                  borderRadius: "999px",
                  background: "#4f46e5",
                  color: "#ffffff",
                  fontSize: "20px",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {activeInitials || "U"}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullProfile();
              }}
              title="Change profile photo"
              style={{
                position: "absolute",
                right: -2,
                bottom: -2,
                width: "24px",
                height: "24px",
                borderRadius: "999px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "#334155",
              }}
            >
              <Camera size={13} />
            </button>
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontSize: "16px",
                fontWeight: 600,
                color: "#0f172a",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {currentUser?.name || "ZepMail User"}
            </div>
            <div
              style={{
                fontSize: "12px",
                color: "#475569",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {currentUser?.email}
            </div>
            <span
              style={{
                marginTop: "4px",
                display: "inline-block",
                padding: "1px 8px",
                fontSize: "11px",
                fontWeight: 600,
                borderRadius: "6px",
                background: "#ffffff",
                border: "1px solid #a5b4fc",
                color: "#4338ca",
              }}
            >
              {currentUser?.role || "Pro"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowAccountsList((v) => !v)}
            title={showAccountsList ? "Hide accounts" : "Show accounts"}
            style={{
              width: "30px",
              height: "30px",
              borderRadius: "999px",
              border: "none",
              background: "rgba(255,255,255,0.85)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "#475569",
            }}
          >
            {showAccountsList ? (
              <ChevronUp size={16} />
            ) : (
              <ChevronDown size={16} />
            )}
          </button>
        </div>

        {/* Manage Account Pill Button */}
        <div style={{ marginTop: "12px", padding: "0 4px" }}>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFullProfile();
            }}
            style={{
              width: "100%",
              padding: "9px 16px",
              borderRadius: "999px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#4338ca",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Manage your ZepMail Account
          </button>
        </div>

        {/* Saved Accounts Switcher & Actions Card */}
        {showAccountsList && (
          <div
            style={{
              marginTop: "12px",
              borderRadius: "22px",
              background: "#ffffff",
              overflow: "hidden",
              boxShadow: "0 1px 3px rgba(15, 23, 42, 0.05)",
            }}
          >
            {otherAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => handleSwitch(acc.email)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "11px 16px",
                  border: "none",
                  borderBottom: "1px solid #f1f5f9",
                  background: "transparent",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                {acc.image ? (
                  <img
                    src={acc.image}
                    alt={acc.name}
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "999px",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "999px",
                      background: "#e2e8f0",
                      color: "#334155",
                      fontSize: "13px",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {getInitials(acc.name) || "U"}
                  </div>
                )}

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: "13px",
                      fontWeight: 600,
                      color: "#0f172a",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {acc.name}
                  </div>
                  <div
                    style={{
                      fontSize: "11px",
                      color: "#64748b",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {acc.email}
                  </div>
                </div>

                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "#4f46e5",
                    background: "#eef2ff",
                    padding: "3px 9px",
                    borderRadius: "999px",
                  }}
                >
                  Switch
                </span>
              </button>
            ))}

            {/* Add Another Account */}
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px 16px",
                border: "none",
                borderBottom: "1px solid #f1f5f9",
                background: "transparent",
                fontSize: "13px",
                fontWeight: 500,
                color: "#1e293b",
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "999px",
                  background: "#eef2ff",
                  color: "#4f46e5",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Plus size={16} />
              </span>
              <span>Add another account</span>
            </button>

            {/* Sign Out */}
            <button
              type="button"
              onClick={
                otherAccounts.length > 0 ? handleSignOutCurrent : handleSignOutAll
              }
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px 16px",
                border: "none",
                background: "transparent",
                fontSize: "13px",
                fontWeight: 500,
                color: "#1e293b",
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "999px",
                  background: "#f1f5f9",
                  color: "#475569",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <LogOut size={15} />
              </span>
              <span>
                {otherAccounts.length > 0
                  ? `Sign out of ${currentUser?.name || "this account"}`
                  : "Sign out"}
              </span>
            </button>
          </div>
        )}

        {/* Storage Footer */}
        <div
          style={{
            marginTop: "10px",
            borderRadius: "18px",
            background: "#ffffff",
            padding: "11px 16px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "12px",
            fontWeight: 500,
            color: "#334155",
          }}
        >
          <Cloud size={16} color="#4f46e5" />
          <span>0% of 1 GB used</span>
        </div>

        <div
          style={{
            marginTop: "10px",
            display: "flex",
            justifyContent: "center",
            gap: "8px",
            fontSize: "11px",
            color: "#64748b",
          }}
        >
          <span>Privacy Policy</span>
          <span>•</span>
          <span>Terms of Service</span>
        </div>
      </div>

      {/* Add Another Account Modal */}
      {showAddModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1100,
            padding: "16px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "380px",
              background: "#ffffff",
              borderRadius: "18px",
              padding: "22px",
              boxShadow: "0 20px 45px rgba(15, 23, 42, 0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "17px", color: "#0f172a" }}>
                Add another ZepMail account
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "#64748b",
                }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ marginTop: "6px", fontSize: "12px", color: "#64748b" }}>
              Sign in with another @{DOMAIN} account to switch between
              mailboxes without logging out.
            </p>

            <form
              onSubmit={handleAddAccountSubmit}
              style={{ marginTop: "14px", display: "grid", gap: "12px" }}
            >
              <div>
                <label className="zm-field-label">Email Username</label>
                <div className="zm-domain-group">
                  <input
                    type="text"
                    placeholder="charan1"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    required
                  />
                  <span className="zm-domain-tag">@{DOMAIN}</span>
                </div>
              </div>

              <div>
                <label className="zm-field-label">Password</label>
                <input
                  type="password"
                  placeholder="Enter password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  className="zm-text-input"
                />
              </div>

              {addError && (
                <p style={{ margin: 0, fontSize: "12px", color: "#dc2626" }}>
                  {addError}
                </p>
              )}

              <div className="zm-form-row" style={{ justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="zm-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="zm-btn-primary"
                >
                  {adding ? "Signing in..." : "Sign in & Switch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}