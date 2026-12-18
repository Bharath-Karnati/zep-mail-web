import { useMemo, useState } from "react";
import {
  Check,
  CheckSquare,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Search,
  Square,
  Star,
} from "lucide-react";
import "./Inbox.css";

function getInitials(name = "") {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "?";
}

function getAvatarColor(value = "") {
  const colors = [
    "avatar-violet",
    "avatar-blue",
    "avatar-teal",
    "avatar-rose",
    "avatar-amber",
    "avatar-indigo",
  ];
  const index = Array.from(String(value)).reduce(
    (total, character) => total + character.charCodeAt(0),
    0
  );
  return colors[index % colors.length];
}

function hasAttachments(email) {
  return Array.isArray(email.attachments) && email.attachments.length > 0;
}

function Inbox({
  activeNav,
  filteredEmails = [],
  loadingInbox,
  selectedIds = [],
  activeEmail,
  handleSelectEmail,
  handleToggleCheck,
  handleToggleStar,
  handleSelectAllVisible,
}) {
  const [activeFilter, setActiveFilter] = useState("all");

  const visibleEmails = useMemo(() => {
    switch (activeFilter) {
      case "unread":
        return filteredEmails.filter((email) => email.unread);
      case "starred":
        return filteredEmails.filter((email) => email.starred);
      case "attachments":
        return filteredEmails.filter(hasAttachments);
      default:
        return filteredEmails;
    }
  }, [filteredEmails, activeFilter]);

  const allVisibleSelected =
    visibleEmails.length > 0 &&
    visibleEmails.every((email) => selectedIds.includes(email.id));

  const unreadCount = filteredEmails.filter((email) => email.unread).length;
  const starredCount = filteredEmails.filter((email) => email.starred).length;
  const attachmentCount = filteredEmails.filter(hasAttachments).length;

  return (
    <section className="zm-list-panel" aria-label={`${activeNav} email list`}>
      <div className="zm-inbox-heading">
        <div className="zm-inbox-heading-copy">
          <div className="zm-inbox-eyebrow">MAILBOX / {activeNav.toUpperCase()}</div>
          <h1 className="zm-list-title">
            {activeNav.charAt(0).toUpperCase() + activeNav.slice(1)}
          </h1>
          <p className="zm-list-subtitle">
            {filteredEmails.length} {filteredEmails.length === 1 ? "message" : "messages"}
            {unreadCount > 0 && (
              <span className="zm-inbox-unread-summary">
                <span className="zm-inbox-unread-dot" />
                {unreadCount} unread
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="zm-inbox-toolbar">
        <button
          type="button"
          className={`zm-inbox-select-all${allVisibleSelected ? " is-selected" : ""}`}
          onClick={handleSelectAllVisible}
          disabled={visibleEmails.length === 0 || loadingInbox}
          aria-label={allVisibleSelected ? "Clear selection" : "Select all visible emails"}
          title={allVisibleSelected ? "Clear selection" : "Select all"}
        >
          {allVisibleSelected ? <CheckSquare size={17} /> : <Square size={17} />}
        </button>
        <span className="zm-inbox-toolbar-divider" />
        {selectedIds.length > 0 ? (
          <span className="zm-inbox-selection-label">
            {selectedIds.length} selected
          </span>
        ) : (
          <span className="zm-inbox-toolbar-label">Your messages</span>
        )}
        <span className="zm-inbox-toolbar-spacer" />
      </div>

      <div className="zm-inbox-filters" role="tablist" aria-label="Filter emails">
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === "all"}
          className={`zm-inbox-filter${activeFilter === "all" ? " is-active" : ""}`}
          onClick={() => setActiveFilter("all")}
        >
          All <span>{filteredEmails.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === "unread"}
          className={`zm-inbox-filter${activeFilter === "unread" ? " is-active" : ""}`}
          onClick={() => setActiveFilter("unread")}
        >
          Unread <span>{unreadCount}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === "starred"}
          className={`zm-inbox-filter${activeFilter === "starred" ? " is-active" : ""}`}
          onClick={() => setActiveFilter("starred")}
        >
          Starred <span>{starredCount}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === "attachments"}
          className={`zm-inbox-filter${activeFilter === "attachments" ? " is-active" : ""}`}
          onClick={() => setActiveFilter("attachments")}
        >
          <Paperclip size={13} /> Files <span>{attachmentCount}</span>
        </button>
      </div>

      <div className="zm-inbox-list-scroll">
        {loadingInbox ? (
          <div className="zm-inbox-state">
            <div className="zm-inbox-loading-mark" />
            <strong>Loading your messages</strong>
            <span>Please wait a moment…</span>
          </div>
        ) : visibleEmails.length === 0 ? (
          <div className="zm-inbox-state">
            <div className="zm-inbox-empty-icon">
              {activeFilter === "attachments" ? (
                <Paperclip size={23} />
              ) : activeFilter === "starred" ? (
                <Star size={23} />
              ) : (
                <Search size={23} />
              )}
            </div>
            <strong>
              {activeFilter === "all"
                ? "Your inbox is clear"
                : activeFilter === "unread"
                  ? "No unread messages"
                  : activeFilter === "starred"
                    ? "No starred messages"
                    : "No messages with files"}
            </strong>
            <span>
              {activeFilter === "all"
                ? "New messages will appear here."
                : "Try another filter to find your messages."}
            </span>
            {activeFilter !== "all" && (
              <button
                type="button"
                className="zm-inbox-clear-filter"
                onClick={() => setActiveFilter("all")}
              >
                Show all messages
              </button>
            )}
          </div>
        ) : (
          <ul className="zm-email-list">
            {visibleEmails.map((emailItem) => {
              const isActive = activeEmail?.id === emailItem.id;
              const isChecked = selectedIds.includes(emailItem.id);
              const sender = emailItem.senderName || emailItem.senderEmail || "Unknown sender";

              return (
                <li
                  key={emailItem.id}
                  className={`zm-email-item${isActive ? " is-active" : ""}${
                    emailItem.unread ? " is-unread" : ""
                  }${isChecked ? " is-checked" : ""}`}
                >
                  <button
                    type="button"
                    className="zm-email-open"
                    onClick={() => handleSelectEmail(emailItem)}
                    aria-label={`Open email from ${sender}: ${emailItem.subject || "No subject"}`}
                  >
                    <span className={`zm-email-avatar ${getAvatarColor(sender)}`}>
                      {getInitials(sender)}
                      {emailItem.unread && <span className="zm-email-unread-indicator" />}
                    </span>
                    <span className="zm-email-meta">
                      <span className="zm-email-top-row">
                        <span className="zm-sender-name">{sender}</span>
                        <span className="zm-email-time">{emailItem.time}</span>
                      </span>
                      <span className="zm-email-subject">
                        {emailItem.subject || "(No subject)"}
                      </span>
                      <span className="zm-email-preview">
                        {emailItem.preview || emailItem.body || "No message preview"}
                      </span>
                      {hasAttachments(emailItem) && (
                        <span className="zm-email-attachment-indicator">
                          {emailItem.attachments.some((file) =>
                            String(file.fileType || file.file_type || "").startsWith("image/")
                          ) ? <ImageIcon size={12} /> : <FileText size={12} />}
                          {emailItem.attachments.length} {emailItem.attachments.length === 1 ? "attachment" : "attachments"}
                        </span>
                      )}
                    </span>
                  </button>

                  <div className="zm-email-row-actions">
                    <button
                      type="button"
                      onClick={(event) => handleToggleCheck(event, emailItem.id)}
                      aria-label={isChecked ? "Deselect email" : "Select email"}
                      aria-pressed={isChecked}
                      className={`zm-mini-icon-btn zm-row-check${isChecked ? " is-checked" : ""}`}
                    >
                      {isChecked ? <CheckSquare size={17} /> : <Square size={17} />}
                    </button>
                    <button
                      type="button"
                      onClick={(event) => handleToggleStar(event, emailItem.id)}
                      aria-label={emailItem.starred ? "Unstar email" : "Star email"}
                      aria-pressed={Boolean(emailItem.starred)}
                      className={`zm-mini-icon-btn zm-row-star${emailItem.starred ? " is-starred" : ""}`}
                    >
                      <Star size={17} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="zm-inbox-footer">
        <span>Showing {visibleEmails.length} of {filteredEmails.length} messages</span>
      </div>
    </section>
  );
}

export default Inbox;
