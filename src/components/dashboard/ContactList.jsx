import { useEffect, useMemo, useState } from "react";
import { Mail, Search, Users } from "lucide-react";
import { getInboxEmailsApi, getSentEmailsApi } from "../../services/api";
import "./ContactList.css";

function unwrapEmails(response) {
  const list = Array.isArray(response)
    ? response
    : response?.emails ||
      response?.content ||
      response?.data?.emails ||
      response?.data?.content ||
      response?.data ||
      [];
  return Array.isArray(list) ? list : [];
}

function getAddress(value) {
  if (typeof value === "string") {
    const match = value.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    return match ? match[0].trim().toLowerCase() : "";
  }
  if (!value || typeof value !== "object") return "";
  return getAddress(
    value.email || value.emailAddress || value.address || value.recipientEmail || value.username
  );
}

function getDisplayName(value, email) {
  if (value && typeof value === "object") {
    const name = value.fullName || value.name || value.displayName || value.username;
    if (name && !String(name).includes("@")) return String(name);
  }
  return email || "Unknown contact";
}

function getTimestamp(email) {
  const value = email?.sentAt || email?.createdAt || email?.updatedAt || email?.timestamp;
  const parsed = value ? new Date(value).getTime() : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

function getSentRecipients(email) {
  const candidates = [
    email?.to,
    email?.recipients,
    email?.recipient,
    email?.recipientEmail,
    email?.toEmails,
    email?.cc,
    email?.bcc,
  ].flatMap((value) => (Array.isArray(value) ? value : value == null ? [] : [value]));

  return candidates
    .map((item) => {
      const address = getAddress(item);
      return address
        ? { email: address, name: getDisplayName(item, address) }
        : null;
    })
    .filter(Boolean);
}

function getSender(email) {
  const sender = email?.sender || email?.from || email?.senderDetails || {};
  const address = getAddress(
    email?.senderEmail || email?.fromEmail || email?.from || sender
  );
  if (!address) return null;
  return {
    email: address,
    name: email?.senderName || email?.fromName || getDisplayName(sender, address),
  };
}

function getInitials(name = "") {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "?";
}

function ContactList() {
  const [search, setSearch] = useState("");
  const [sentEmails, setSentEmails] = useState([]);
  const [receivedEmails, setReceivedEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadContactSources() {
      setLoading(true);
      setError("");
      const [sentResult, receivedResult] = await Promise.allSettled([
        getSentEmailsApi(),
        getInboxEmailsApi(),
      ]);

      if (cancelled) return;

      if (sentResult.status === "fulfilled") {
        setSentEmails(unwrapEmails(sentResult.value));
      } else {
        setSentEmails([]);
        setError(sentResult.reason?.message || "Could not load sent recipients.");
      }

      if (receivedResult.status === "fulfilled") {
        setReceivedEmails(unwrapEmails(receivedResult.value));
      } else {
        setReceivedEmails([]);
        // Received messages are only an optional search source; don't block sent contacts.
      }

      setLoading(false);
    }

    loadContactSources();
    return () => {
      cancelled = true;
    };
  }, []);

  const sentContacts = useMemo(() => {
    const byEmail = new Map();
    sentEmails.forEach((message) => {
      const timestamp = getTimestamp(message);
      getSentRecipients(message).forEach((recipient) => {
        const previous = byEmail.get(recipient.email);
        if (!previous || timestamp >= previous.timestamp) {
          byEmail.set(recipient.email, {
            ...recipient,
            timestamp,
            sourceLabel: "Sent recently",
          });
        }
      });
    });
    return [...byEmail.values()].sort((a, b) => b.timestamp - a.timestamp);
  }, [sentEmails]);

  const visibleContacts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return sentContacts;

    // Only when the user searches do we include senders from received emails.
    const matches = new Map();
    sentContacts
      .filter((contact) =>
        `${contact.name} ${contact.email}`.toLowerCase().includes(query)
      )
      .forEach((contact) => matches.set(contact.email, contact));

    receivedEmails.forEach((message) => {
      const sender = getSender(message);
      if (!sender || !`${sender.name} ${sender.email}`.toLowerCase().includes(query)) return;
      const timestamp = getTimestamp(message);
      const previous = matches.get(sender.email);
      if (!previous || timestamp > previous.timestamp) {
        matches.set(sender.email, {
          ...sender,
          timestamp,
          sourceLabel: "Received email",
        });
      }
    });

    return [...matches.values()].sort((a, b) => b.timestamp - a.timestamp);
  }, [search, sentContacts, receivedEmails]);

  return (
    <aside className="zm-contacts-panel" aria-label="Contact list">
      <div className="zm-contacts-heading">
        <div>
          <div className="zm-contacts-eyebrow">PEOPLE</div>
          <h2>Contact list</h2>
        </div>
      </div>

      <label className="zm-contacts-search">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search people or email..."
          aria-label="Search contacts"
        />
      </label>

      <div className="zm-contacts-list">
        {loading ? (
          <div className="zm-contacts-state">
            <span className="zm-contacts-spinner" />
            <strong>Loading contacts</strong>
            <span>Finding your recent recipients...</span>
          </div>
        ) : visibleContacts.length === 0 ? (
          <div className="zm-contacts-state">
            <div className="zm-contacts-empty-icon">
              {search.trim() ? <Search size={22} /> : <Users size={22} />}
            </div>
            <strong>{search.trim() ? "No matching contacts" : "No sent recipients yet"}</strong>
            <span>
              {search.trim()
                ? "Try another name or email address."
                : "People you email will appear here."}
            </span>
          </div>
        ) : (
          visibleContacts.map((contact) => (
            <div className="zm-contact-item" key={contact.email}>
              <div className="zm-contact-avatar">{getInitials(contact.name)}</div>
              <div className="zm-contact-copy">
                <strong title={contact.name}>{contact.name}</strong>
                <span title={contact.email}>{contact.email}</span>
                <small>
                  <Mail size={11} /> {contact.sourceLabel}
                </small>
              </div>
            </div>
          ))
        )}
      </div>
      {error && <p className="zm-contacts-error" role="status">{error}</p>}
    </aside>
  );
}

export default ContactList;
