import { useEffect, useMemo, useState } from "react";
import AccountMenuPopup from "../components/AccountMenuPopup";
import {
  getActiveToken,
  saveAccountSession,
  signOutAllAccounts,
} from "../utils/accountStore";
import {
  Archive,
  ArrowLeft,
  Bell,
  ChevronLeft,
  Printer,
  Camera,
  Download,
  ChevronRight,
  Clock,
  Edit3,
  FileText,
  Forward,
  Inbox,
  LogOut,
  Mail,
  Moon,
  Paperclip,
  Pencil,
  Reply,
  ReplyAll,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Star,
  Sun,
  Tag,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  deleteAccountApi,
  extractUserProfile,
  getCurrentUserApi,
  logoutUserApi,
  updateUserProfileApi,
  uploadCoverImageApi,
  uploadProfileImageApi,
  // Uncomment when enabling backend Inbox APIs tomorrow:
  getInboxEmailsApi,
  markEmailAsReadApi,
  starEmailApi,
  unstarEmailApi,
  getStarredEmailsApi,
  getSentEmailsApi,
  getDraftsApi,
  getSnoozedEmailsApi,
  getArchivedEmailsApi,
  getSpamEmailsApi,
  getTrashEmailsApi,
  restoreEmailApi,
  permanentlyDeleteEmailApi,
  getUnreadEmailsApi,
  markEmailAsUnreadApi,
  replyEmailApi,
  forwardEmailApi,
  getConversationApi,
  getEmailAttachmentsApi,
  downloadEmailAttachmentApi,
  snoozeEmailApi,
  unsnoozeEmailApi,
} from "../services/api";
import {
  clearAuthSession,
  getUserProfile,
  saveUserProfile,
} from "../utils/authStorage";
import {
  DOMAIN,
  MAX_IMAGE_SIZE_MB,
  getInitials,
  parseZepmailUsername,
  validateFullName,
  validateJpgImage,
} from "../utils/validation";
import ComposeEmail from "../components/ComposeEmail";
import InboxPanel from "../components/dashboard/Inbox";
import ContactList from "../components/dashboard/ContactList";
import "./Dashboard.css";

// Sidebar mailbox folders. Only "inbox" is active today; others are planned for tomorrow.
const SIDEBAR_FOLDERS = [
  { id: "inbox", label: "Inbox", icon: Inbox, activeToday: true },
  { id: "sent", label: "Sent", icon: Send, activeToday: true },
  { id: "drafts", label: "Drafts", icon: FileText, activeToday: true },
  { id: "starred", label: "Starred", icon: Star, activeToday: true },
  { id: "snoozed", label: "Snoozed", icon: Clock, activeToday: true },
  { id: "scheduled", label: "Scheduled", icon: Sparkles, activeToday: true },
  { id: "archive", label: "Archive", icon: Archive, activeToday: true },
  { id: "spam", label: "Spam", icon: ShieldAlert, activeToday: true },
  { id: "trash", label: "Trash", icon: Trash2, activeToday: true },
  { id: "unread", label: "Unread", icon: Mail },
];

// Extra sidebar sections scheduled for tomorrow.
const SIDEBAR_EXTRAS = [
  { id: "contacts", label: "Contacts", icon: Users },
  { id: "labels", label: "Labels", icon: Tag },
  { id: "settings", label: "Settings", icon: Settings },
];

// Sample inbox emails used today until the backend /api/emails/inbox endpoint is created.
const SAMPLE_INBOX_EMAILS = [
  {
    id: "sample-1",
    senderName: "Aarav Sharma",
    senderEmail: `aarav@${DOMAIN}`,
    subject: "ZepMail Dashboard — Today's Inbox Milestone",
    preview:
      "Today we are adding the Inbox view and keeping extra features for tomorrow...",
    time: "10:15 AM",
    unread: true,
    starred: true,
    category: "Inbox",
    to: `you@${DOMAIN}`,
    attachments: ["inbox-checklist.pdf"],
    body: "Hi,\n\nToday we are focusing only on the Dashboard and Inbox functionality.\nSent, Drafts, Compose, Contacts, and Settings will be added tomorrow.\n\nBest,\nAarav",
  },
  {
    id: "sample-2",
    senderName: "Priya Nair",
    senderEmail: `priya@${DOMAIN}`,
    subject: "JWT Authentication & Profile Check",
    preview:
      "JWT bearer token is attached automatically to protected requests...",
    time: "Yesterday",
    unread: false,
    starred: false,
    category: "Updates",
    to: `you@${DOMAIN}`,
    attachments: [],
    body: "Hello,\n\nYour JWT session check and user profile sync are working cleanly.\nLet's continue building the remaining mailbox features tomorrow.\n\nRegards,\nPriya",
  },
];

// Extract the part before "@zepmail.com" when editing the username input.
function extractLocalPart(email) {
  const lower = String(email ?? "").trim().toLowerCase();
  const suffix = `@${DOMAIN}`;
  return lower.endsWith(suffix) ? lower.slice(0, -suffix.length) : lower;
}

// Uncomment this helper tomorrow once GET /api/emails/inbox is implemented on the backend.
// normalizeInboxEmails

const normalizeInboxEmails = (response) => {
  // Handle different API response formats
  const emails = Array.isArray(response)
    ? response
    : response?.emails ||
      response?.inbox ||
      response?.content ||
      response?.data ||
      [];

  if (!Array.isArray(emails)) {
    return [];
  }

  return emails.map((email) => {
    const sender = email.sender || {};

    const createdAt = email.createdAt || email.sentAt || email.updatedAt;

    return {
      id: email.id,
      threadId: email.threadId,
      senderName:
        email.senderName ||
        sender.username ||
        sender.fullName ||
        email.senderEmail ||
        sender.email ||
        "Unknown Sender",

      senderEmail: email.senderEmail || sender.email || "",

      subject: email.subject || "(No Subject)",
      body: email.body || email.textBody || "",
      htmlBody:
        email.htmlBody ||
        email.bodyHtml ||
        email.htmlContent ||
        email.contentHtml ||
        "",
      preview: (email.body || "").slice(0, 100),

      time: createdAt ? new Date(createdAt).toLocaleString() : "",

      unread: email.read === false,
      starred: email.starred || false,

      category: email.category || "Primary",
      to: email.to || [],
      cc: email.cc || [],
      bcc: email.bcc || [],
      attachments: email.attachments || [],
    };
  });
};

function normalizeAttachments(response) {
  const attachments = Array.isArray(response)
    ? response
    : response?.attachments ||
      response?.data?.attachments ||
      response?.content ||
      response?.data ||
      [];

  if (!Array.isArray(attachments)) return [];

  return attachments.map((attachment) => ({
    id: attachment.id ?? attachment.attachmentId,
    fileName:
      attachment.fileName ||
      attachment.file_name ||
      attachment.name ||
      "Unnamed attachment",
    fileSize: Number(
      attachment.fileSize ?? attachment.file_size ?? attachment.size ?? 0
    ),
    fileType:
      attachment.fileType ||
      attachment.file_type ||
      attachment.contentType ||
      attachment.mimeType ||
      "",
  }));
}

function formatAttachmentSize(bytes) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) return "";

  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function Dashboard() {
  const navigate = useNavigate();

  // Load cached user profile from sessionStorage on first render.
  const cached = getUserProfile();
  const [user, setUser] = useState({
    name: cached?.name || "ZepMail User",
    email: cached?.email || "",
    role: cached?.role || "Pro",
    image: cached?.image || null,
    cover: cached?.cover || null,
  });

  // UI & Inbox states.
  const [darkMode, setDarkMode] = useState(false);
  const [activeNav, setActiveNav] = useState("inbox");
  const [searchQuery, setSearchQuery] = useState("");
  const [emails, setEmails] = useState([]);
  const [selectedEmailId, setSelectedEmailId] = useState(null);
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [showProfilePanel, setShowProfilePanel] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showContactList, setShowContactList] = useState(true);
  const [globalUnreadCount, setGlobalUnreadCount] = useState(0);

  // Profile edit, image upload, delete, and logout states.
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(extractLocalPart(user.email));
  const [saving, setSaving] = useState(false);
  const [uploadingType, setUploadingType] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCompose, setShowCompose] = useState(false);
  const [composeDraft, setComposeDraft] = useState(null);
  const [emailRefreshKey, setEmailRefreshKey] = useState(0);

  const [replyText, setReplyText] = useState("");
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [replyMode, setReplyMode] = useState("reply");
  const [forwardTo, setForwardTo] = useState("");
  const [forwardText, setForwardText] = useState("");
  const [showForwardBox, setShowForwardBox] = useState(false);
  const [conversation, setConversation] = useState([]);
  const [emailAttachments, setEmailAttachments] = useState([]);
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");
  const [downloadingAttachmentId, setDownloadingAttachmentId] = useState(null);

  const [showSnoozePicker, setShowSnoozePicker] = useState(false);
  const [snoozeDateTime, setSnoozeDateTime] = useState("");
  const [snoozing, setSnoozing] = useState(false);

  // Sync logged-in user profile from Spring Boot backend (/users/me).
  useEffect(() => {
    let cancelled = false;

    async function syncProfile() {
      try {
        const data = await getCurrentUserApi();
        if (cancelled) return;

        const fallbackProfile = getUserProfile() || {
          name: "ZepMail User",
          email: "",
          role: "Pro",
          image: null,
          cover: null,
        };
        const synced = extractUserProfile(data, fallbackProfile);
        saveUserProfile(synced);

        const currentToken = getActiveToken();
        if (currentToken && synced.email) {
          saveAccountSession({ ...synced, token: currentToken });
        }

        setUser(synced);
        setName(synced.name);
        setUsername(extractLocalPart(synced.email));
      } catch (err) {
        if (cancelled) return;
        // If token is invalid or expired (401), log out and redirect to /login.
        if (err.status === 401) {
          clearAuthSession();
          navigate("/login", { replace: true });
          return;
        }
        setError(err.message || "Could not load user profile.");
      }
    }

    syncProfile();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  // Uncomment this effect tomorrow once GET /api/emails/inbox is created on Spring Boot.
  useEffect(() => {
    let cancelled = false;

    async function loadEmails() {
      setLoadingInbox(true);
      setError("");

      try {
        let data;

        if (activeNav === "inbox") {
          data = await getInboxEmailsApi();
        } else if (activeNav === "starred") {
          data = await getStarredEmailsApi();
        } else if (activeNav === "sent") {
          data = await getSentEmailsApi();
        } else if (activeNav === "drafts") {
          data = await getDraftsApi();
        } else if (activeNav === "snoozed") {
          data = await getSnoozedEmailsApi();
        } else if (activeNav === "archive") {
          data = await getArchivedEmailsApi();
        } else if (activeNav === "spam") {
          data = await getSpamEmailsApi();
        } else if (activeNav === "trash") {
          data = await getTrashEmailsApi();
        } else if (activeNav === "unread") {
          data = await getUnreadEmailsApi();
        } else {
          return;
        }

        if (cancelled) return;

        const normalized = normalizeInboxEmails(data);

        setEmails(normalized);
        setSelectedEmailId(normalized[0]?.id || null);
        setSelectedIds([]);
      } catch (err) {
        if (cancelled) return;

        if (err.status === 401) {
          clearAuthSession();
          navigate("/login", { replace: true });
          return;
        }

        setError(err.message || "Failed to load emails.");
      } finally {
        if (!cancelled) {
          setLoadingInbox(false);
        }
      }
    }

    if (
      [
        "inbox",
        "starred",
        "sent",
        "drafts",
        "snoozed",
        "archive",
        "spam",
        "trash",
        "unread",
      ].includes(activeNav)
    ) {
      loadEmails();
    } else {
      setLoadingInbox(false);
      setEmails([]);
      setSelectedEmailId(null);
    }

    return () => {
      cancelled = true;
    };
  }, [activeNav, user.email, navigate, emailRefreshKey]);

  // Global unread count across eligible folders.
// Spam, Trash, Drafts and Scheduled are deliberately excluded.
// Starred is included as a folder source but duplicate emails are counted once.
useEffect(() => {
  let cancelled = false;

  async function loadGlobalUnreadCount() {
    const requests = [
      getInboxEmailsApi(),
      getSentEmailsApi(),
      getStarredEmailsApi(),
      getSnoozedEmailsApi(),
      getArchivedEmailsApi(),
    ];

    const results = await Promise.allSettled(requests);

    if (cancelled) return;

    const unreadById = new Map();

    results.forEach((result) => {
      if (result.status !== "fulfilled") return;

      normalizeInboxEmails(result.value).forEach((email) => {
        if (!email.unread) return;

        const fallbackKey = [
          email.senderEmail || email.senderName || "",
          email.subject || "",
          email.time || "",
        ].join("::");

        const key = email.id != null ? String(email.id) : fallbackKey;
        unreadById.set(key, email);
      });
    });

    setGlobalUnreadCount(unreadById.size);
  }

  loadGlobalUnreadCount();

  return () => {
    cancelled = true;
  };
}, [emailRefreshKey, user.email]);

  // Filter inbox emails by search text.
  const filteredEmails = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return emails;

    return emails.filter(
      (item) =>
        item.senderName.toLowerCase().includes(q) ||
        item.senderEmail.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.preview.toLowerCase().includes(q)
    );
  }, [emails, searchQuery]);

  // Currently opened email in the right reading panel.
  const activeEmail = useMemo(
    () =>
      filteredEmails.find((item) => item.id === selectedEmailId) ||
      filteredEmails[0] ||
      null,
    [filteredEmails, selectedEmailId]
  );

  const activeEmailIndex = activeEmail
    ? filteredEmails.findIndex((item) => item.id === activeEmail.id)
    : -1;

  function navigateEmail(direction) {
    const nextIndex = activeEmailIndex + direction;
    if (nextIndex < 0 || nextIndex >= filteredEmails.length) return;
    handleSelectEmail(filteredEmails[nextIndex]);
  }

  // Inbox badge shows unread messages across eligible folders.
  const unreadCount = globalUnreadCount;

  // Handle sidebar clicks (only Inbox is active today).
  function handleNavClick(id) {
    setActiveNav(id);
    setShowProfilePanel(false);
    setShowAccountMenu(false);
    setShowContactList(true);
    setNotice("");
  }

  function handleAccountSwitched(switchedAccount) {
    setUser({
      name: switchedAccount.name,
      email: switchedAccount.email,
      role: switchedAccount.role || "Pro",
      image: switchedAccount.image,
      cover: switchedAccount.cover,
    });
    setName(switchedAccount.name);
    setUsername(extractLocalPart(switchedAccount.email));
    setSelectedEmailId(null);
    setShowProfilePanel(false);
    setShowAccountMenu(false);
    setShowContactList(true);
    setEditing(false);
    setShowReplyBox(false);
    setShowForwardBox(false);
    setShowSnoozePicker(false);
    setError("");
    setNotice(`Switched to ${switchedAccount.email}`);
    setActiveNav("inbox");
  }

  // Open an email in the right panel and mark it as read in UI.
  async function handleSelectEmail(emailItem) {
    if (activeNav === "drafts") {
      setComposeDraft(emailItem);
      setShowCompose(true);
      setShowProfilePanel(false);
      setShowAccountMenu(false);
      return;
    }

    setSelectedEmailId(emailItem.id);
    setShowProfilePanel(false);
    setShowAccountMenu(false);
    setShowContactList(false);

    if (!emailItem.unread) return;

    setEmails((prev) =>
      prev.map((item) =>
        item.id === emailItem.id ? { ...item, unread: false } : item
      )
    );
    setGlobalUnreadCount((previous) => Math.max(0, previous - 1));

    if (!String(emailItem.id).startsWith("sample-")) {
      try {
        await markEmailAsReadApi(emailItem.id);
      } catch (err) {
        setError(err.message || "Failed to mark email as read.");
      }
    }
  }

  async function handleMarkAsUnread(emailId) {
    const targetEmail = emails.find((email) => email.id === emailId);
    try {
      await markEmailAsUnreadApi(emailId);

      setEmails((previous) =>
        previous.map((email) =>
          email.id === emailId ? { ...email, unread: true } : email
        )
      );
      if (targetEmail && !targetEmail.unread) {
        setGlobalUnreadCount((previous) => previous + 1);
      }

      setNotice("Email marked as unread.");

      if (activeNav === "unread") {
        setSelectedEmailId(null);
      }
    } catch (error) {
      setError(error.message || "Failed to mark email as unread.");
    }
  }

  async function handleReply() {
    if (!activeEmail || !replyText.trim()) return;

    setError("");

    try {
      await replyEmailApi(activeEmail.id, {
        body: replyText.trim(),
      });

      setReplyText("");
      setShowReplyBox(false);
      setNotice("Reply sent successfully.");

      // Refresh the current folder
      setActiveNav((current) => current);
    } catch (err) {
      setError(err.message || "Failed to send reply.");
    }
  }

  async function handleForward() {
    if (!activeEmail || !forwardTo.trim()) {
      setError("Please enter a recipient.");
      return;
    }

    const recipients = forwardTo
      .split(",")
      .map((email) => email.trim())
      .filter(Boolean);

    if (
      recipients.some((email) => !/^[^\s@]+@zepmail\.com$/i.test(email))
    ) {
      setError("Recipients must have valid @zepmail.com addresses.");
      return;
    }

    setError("");

    try {
      await forwardEmailApi(activeEmail.id, {
        to: recipients,
        cc: [],
        bcc: [],
        message: forwardText.trim(),
      });

      setForwardTo("");
      setForwardText("");
      setShowForwardBox(false);
      setNotice("Email forwarded successfully.");
    } catch (err) {
      setError(err.message || "Failed to forward email.");
    }
  }

  async function handleSnoozeEmail() {
    if (!activeEmail || !snoozeDateTime) {
      setError("Please select a snooze date and time.");
      return;
    }

    if (new Date(snoozeDateTime) <= new Date()) {
      setError("Please select a future date and time.");
      return;
    }

    setError("");
    setSnoozing(true);

    try {
      await snoozeEmailApi(activeEmail.id, snoozeDateTime);

      setEmails((previous) =>
        previous.filter((email) => email.id !== activeEmail.id)
      );

      setSelectedEmailId(null);
      setShowSnoozePicker(false);
      setSnoozeDateTime("");
      setNotice("Email snoozed successfully.");
    } catch (err) {
      setError(err.message || "Failed to snooze email.");
    } finally {
      setSnoozing(false);
    }
  }

  async function handleUnsnoozeEmail() {
    if (!activeEmail) return;

    setError("");

    try {
      await unsnoozeEmailApi(activeEmail.id);

      setEmails((previous) =>
        previous.filter((email) => email.id !== activeEmail.id)
      );

      setSelectedEmailId(null);
      setNotice("Email removed from Snoozed successfully.");
    } catch (err) {
      setError(err.message || "Failed to unsnooze email.");
    }
  }

  async function loadConversation(threadId) {
    if (!threadId) {
      console.log("No thread ID found.");
      return;
    }

    try {
      const response = await getConversationApi(threadId);

      console.log("CONVERSATION API RESPONSE:", response);

      const messages = Array.isArray(response)
        ? response
        : response?.emails ||
          response?.messages ||
          response?.content ||
          response?.data ||
          [];

      setConversation(messages);
    } catch (err) {
      console.error("CONVERSATION ERROR:", err);
      setError(err.message || "Failed to load conversation.");
    }
  }

  useEffect(() => {
    if (activeEmail?.threadId) {
      loadConversation(activeEmail.threadId);
    } else {
      setConversation([]);
    }
  }, [activeEmail?.threadId]);

  useEffect(() => {
    let cancelled = false;

    async function loadAttachments() {
      setEmailAttachments([]);
      setAttachmentError("");

      if (!activeEmail?.id || String(activeEmail.id).startsWith("sample-")) {
        setLoadingAttachments(false);
        return;
      }

      setLoadingAttachments(true);

      try {
        const response = await getEmailAttachmentsApi(activeEmail.id);
        if (!cancelled) {
          setEmailAttachments(normalizeAttachments(response));
        }
      } catch (err) {
        if (!cancelled) {
          setAttachmentError(err.message || "Failed to load attachments.");
        }
      } finally {
        if (!cancelled) {
          setLoadingAttachments(false);
        }
      }
    }

    loadAttachments();

    return () => {
      cancelled = true;
    };
  }, [activeEmail?.id]);

  async function handleDownloadAttachment(attachment) {
    if (!activeEmail?.id || !attachment?.id) return;

    setAttachmentError("");
    setDownloadingAttachmentId(attachment.id);

    try {
      const blob = await downloadEmailAttachmentApi(
        activeEmail.id,
        attachment.id
      );
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = attachment.fileName || "attachment";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      setAttachmentError(err.message || "Failed to download attachment.");
    } finally {
      setDownloadingAttachmentId(null);
    }
  }

  function handleComposeSent() {
    setShowCompose(false);
    setComposeDraft(null);
    setError("");
    setNotice("Email sent successfully.");
    setActiveNav("sent");
    setEmailRefreshKey((previous) => previous + 1);
  }

  function handleDraftSaved() {
    setEmailRefreshKey((previous) => previous + 1);
  }

  async function handleRestoreEmail(emailId) {
    try {
      await restoreEmailApi(emailId);

      setEmails((previous) =>
        previous.filter((email) => email.id !== emailId)
      );

      setSelectedEmailId(null);
      setNotice("Email restored successfully.");
    } catch (error) {
      setError(error.message || "Failed to restore email.");
    }
  }

  async function handlePermanentDelete(emailId) {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this email?"
    );

    if (!confirmed) return;

    try {
      await permanentlyDeleteEmailApi(emailId);

      setEmails((previous) =>
        previous.filter((email) => email.id !== emailId)
      );

      setSelectedEmailId(null);
      setNotice("Email permanently deleted.");
    } catch (error) {
      setError(error.message || "Failed to permanently delete email.");
    }
  }

  // Toggle star icon on an email row.
  async function handleToggleStar(e, id) {
    e.stopPropagation();

    const emailItem = emails.find((item) => item.id === id);

    if (!emailItem) return;

    const previousStarred = emailItem.starred;
    const nextStarred = !previousStarred;

    // Update UI immediately.
    setEmails((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, starred: nextStarred } : item
      )
    );

    try {
      if (nextStarred) {
        await starEmailApi(id);
      } else {
        await unstarEmailApi(id);
      }
    } catch (err) {
      // Restore previous state if the backend request fails.
      setEmails((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, starred: previousStarred } : item
        )
      );

      if (err.status === 401) {
        clearAuthSession();
        navigate("/login", { replace: true });
        return;
      }

      setError(err.message || "Failed to update email star status.");
    }
  }

  // Toggle checkbox selection on an email row.
  function handleToggleCheck(e, id) {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  // Upload profile picture or cover photo to Spring Boot.
  async function handleImage(e, type) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");
    setNotice("");

    const validation = validateJpgImage(file, MAX_IMAGE_SIZE_MB);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setUploadingType(type);
    try {
      if (type === "profile") {
        await uploadProfileImageApi(file);
      } else {
        await uploadCoverImageApi(file);
      }

      const latestData = await getCurrentUserApi();
      const syncedUser = extractUserProfile(latestData, user);
      saveUserProfile(syncedUser);

      const currentToken = getActiveToken();
      if (currentToken && syncedUser.email) {
        saveAccountSession({ ...syncedUser, token: currentToken });
      }

      setUser(syncedUser);
      setNotice(
        type === "profile"
          ? "Profile picture updated successfully."
          : "Cover photo updated successfully."
      );
    } catch (err) {
      if (err.status === 401) {
        clearAuthSession();
        navigate("/login", { replace: true });
        return;
      }
      setError(err.message || "Failed to upload image.");
    } finally {
      setUploadingType(null);
    }
  }

  function handleStartEdit() {
    setError("");
    setNotice("");
    setName(user.name);
    setUsername(extractLocalPart(user.email));
    setEditing(true);
  }

  function handleCancelEdit() {
    setError("");
    setName(user.name);
    setUsername(extractLocalPart(user.email));
    setEditing(false);
  }

  // Save updated name and @zepmail.com email address.
  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setNotice("");

    const nameCheck = validateFullName(name);
    if (nameCheck.error) {
      setError(nameCheck.error);
      return;
    }

    const parsedEmail = parseZepmailUsername(username, { strict: true });
    if (parsedEmail.error) {
      setError(parsedEmail.error);
      return;
    }

    setSaving(true);
    try {
      const data = await updateUserProfileApi({
        fullName: nameCheck.value,
        email: parsedEmail.email,
      });

      const nextUser = extractUserProfile(data, {
        ...user,
        name: nameCheck.value,
        email: parsedEmail.email,
      });
      saveUserProfile(nextUser);

      const currentToken = getActiveToken();
      if (currentToken && nextUser.email) {
        saveAccountSession({ ...nextUser, token: currentToken });
      }

      setUser(nextUser);
      setName(nextUser.name);
      setUsername(extractLocalPart(nextUser.email));
      setEditing(false);
      setNotice("Profile updated successfully.");
    } catch (err) {
      if (err.status === 401) {
        clearAuthSession();
        navigate("/login", { replace: true });
        return;
      }
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  // Log out user and clear sessionStorage.
  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logoutUserApi();
    } catch {
      // Clear local session even if backend logout fails or is stateless.
    } finally {
      signOutAllAccounts();
      setLoggingOut(false);
      navigate("/login", { replace: true });
    }
  }

  // Permanently delete user account.
  async function handleConfirmDelete() {
    setError("");
    setNotice("");
    setDeleting(true);

    try {
      await deleteAccountApi();
      clearAuthSession();
      navigate("/login", {
        replace: true,
        state: { notice: "Your account has been deleted." },
      });
    } catch (err) {
      if (err.status === 401) {
        clearAuthSession();
        navigate("/login", { replace: true });
        return;
      }
      setError(err.message || "Failed to delete account.");
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  const initials = getInitials(user.name);

  return (
    <div className={`zm-dashboard${darkMode ? " zm-dark" : ""}`}>
      {/* Top Navigation Bar */}
      <header className="zm-header">
        <div className="zm-brand">
          <div className="zm-brand-icon">
            <Mail size={18} />
          </div>
          <div>
            <span className="zm-brand-title">ZepMail</span>
            <span className="zm-brand-tagline">
              Connect. Communicate. Collaborate.
            </span>
          </div>
        </div>

        {/* Search Inbox */}
        <div className="zm-search-wrapper">
          <div className="zm-search-box">
            <Search size={16} className="zm-search-icon" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search inbox emails..."
              className="zm-search-input"
            />
          </div>
        </div>

        {/* Theme, Notifications, Profile Popup, Logout */}
        <div className="zm-header-actions">
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            aria-label="Toggle theme"
            className="zm-icon-btn"
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button
            type="button"
            aria-label="Notifications"
            onClick={() =>
              setNotice("Notifications feature will be added tomorrow.")
            }
            className="zm-icon-btn"
          >
            <Bell size={17} />
          </button>

          <div style={{ position: "relative" }}>
            <button
              type="button"
              onClick={() => setShowAccountMenu((prev) => !prev)}
              className={`zm-profile-chip${
                showAccountMenu || showProfilePanel ? " is-active" : ""
              }`}
            >
              <span className="zm-avatar-mini">
                {user.image ? (
                  <img src={user.image} alt={user.name} />
                ) : (
                  initials || "U"
                )}
              </span>
              <span className="zm-profile-chip-name">{user.name}</span>
            </button>

            {showAccountMenu && (
              <AccountMenuPopup
                currentUser={user}
                onClose={() => setShowAccountMenu(false)}
                onOpenFullProfile={() => {
                  setShowProfilePanel(true);
                  setShowContactList(true);
                }}
                onAccountSwitched={handleAccountSwitched}
                onAllSignedOut={() => navigate("/login", { replace: true })}
              />
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="zm-logout-btn"
          >
            <LogOut size={15} />
            <span className="zm-logout-label">
              {loggingOut ? "Logging out..." : "Logout"}
            </span>
          </button>
        </div>
      </header>

      {/* Error and Info Banners */}
      {(error || notice) && (
        <div className="zm-banners">
          {error && (
            <div role="alert" className="zm-banner zm-banner-error">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
                className="zm-banner-close"
              >
                <X size={16} />
              </button>
            </div>
          )}
          {notice && (
            <div role="status" className="zm-banner zm-banner-info">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Dismiss message"
                className="zm-banner-close"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Three-Panel Dashboard Layout */}
      <div
        className={`zm-workspace${
          !showContactList && !showProfilePanel ? " zm-reading-mode" : ""
        }`}
      >
        {/* Panel 1: Left Sidebar */}
        <aside className="zm-sidebar">
          <button
            type="button"
            onClick={() => {
              setError("");
              setNotice("");
              setShowCompose(true);
            }}
            className="zm-compose-btn"
          >
            <Edit3 size={16} />
            <span>Compose</span>
          </button>

          <nav aria-label="Mailbox folders" className="zm-nav-list">
            {SIDEBAR_FOLDERS.map((item) => {
              const Icon = item.icon;
              const isSelected = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id, item.activeToday)}
                  className={`zm-nav-item${isSelected ? " is-selected" : ""}`}
                >
                  <span className="zm-nav-item-left">
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </span>
                  {item.id === "inbox" && unreadCount > 0 && (
                    <span className="zm-badge-count">{unreadCount}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="zm-nav-list zm-nav-divider">
            {SIDEBAR_EXTRAS.map((item) => {
              const Icon = item.icon;
              const isSelected = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id, false)}
                  className={`zm-nav-item${isSelected ? " is-selected" : ""}`}
                >
                  <span className="zm-nav-item-left">
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </span>
                  <ChevronRight size={14} />
                </button>
              );
            })}
          </div>
        </aside>

        {(showContactList || showProfilePanel) && (
          <InboxPanel
            activeNav={activeNav}
            filteredEmails={filteredEmails}
            loadingInbox={loadingInbox}
            selectedIds={selectedIds}
            activeEmail={activeEmail}
            handleSelectEmail={handleSelectEmail}
            handleToggleCheck={handleToggleCheck}
            handleToggleStar={handleToggleStar}
          />
        )}

        {/* Panel 3: Email Reading Pane or User Profile */}
        <main className="zm-detail-panel">
          {showProfilePanel ? (
            <section className="zm-card zm-profile-card">
              <div className="zm-cover">
                {user.cover && <img src={user.cover} alt="Cover" />}
                <label htmlFor="cover-upload" className="zm-cover-btn">
                  <Camera size={14} />
                  <span>
                    {uploadingType === "cover"
                      ? "Uploading..."
                      : "Edit cover photo"}
                  </span>
                </label>
                <input
                  type="file"
                  id="cover-upload"
                  accept=".jpg,.jpeg,image/jpeg"
                  hidden
                  disabled={uploadingType !== null}
                  onChange={(e) => handleImage(e, "cover")}
                />
              </div>

              <div className="zm-profile-body">
                <div className="zm-profile-top">
                  <div className="zm-avatar-large">
                    {user.image ? (
                      <img src={user.image} alt="Profile" />
                    ) : (
                      initials || <User size={32} />
                    )}
                    <label
                      htmlFor="profile-upload"
                      aria-label="Change profile picture"
                      className="zm-avatar-upload-btn"
                    >
                      <Camera size={12} />
                    </label>
                    <input
                      type="file"
                      id="profile-upload"
                      accept=".jpg,.jpeg,image/jpeg"
                      hidden
                      disabled={uploadingType !== null}
                      onChange={(e) => handleImage(e, "profile")}
                    />
                  </div>

                  <div className="zm-profile-actions">
                    {!editing && (
                      <button
                        type="button"
                        onClick={handleStartEdit}
                        className="zm-btn-secondary"
                      >
                        <Pencil size={15} />
                        <span>Edit Profile</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfilePanel(false);
                        setShowContactList(true);
                      }}
                      className="zm-btn-primary"
                    >
                      Back to Inbox
                    </button>
                  </div>
                </div>

                <h2 className="zm-profile-name">{user.name}</h2>
                <p className="zm-profile-email">{user.email}</p>

                {editing && (
                  <form onSubmit={handleSave} className="zm-edit-form">
                    <div>
                      <label
                        htmlFor="edit-full-name"
                        className="zm-field-label"
                      >
                        Full Name
                      </label>
                      <input
                        id="edit-full-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="zm-text-input"
                      />
                    </div>

                    <div>
                      <label htmlFor="edit-username" className="zm-field-label">
                        Email Username
                      </label>
                      <div className="zm-domain-group">
                        <input
                          id="edit-username"
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          required
                        />
                        <span className="zm-domain-tag">@{DOMAIN}</span>
                      </div>
                    </div>

                    <div className="zm-form-row">
                      <button
                        type="submit"
                        disabled={saving}
                        className="zm-btn-primary"
                      >
                        {saving ? "Saving..." : "Save Changes"}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        disabled={saving}
                        className="zm-btn-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="zm-danger-zone">
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="zm-delete-link"
                    >
                      <Trash2 size={15} />
                      <span>Delete Account</span>
                    </button>
                  ) : (
                    <div className="zm-delete-box">
                      <p>
                        Are you sure you want to delete your account? This
                        cannot be undone.
                      </p>
                      <div className="zm-form-row">
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={handleConfirmDelete}
                          className="zm-btn-danger"
                        >
                          {deleting ? "Deleting..." : "Yes, Delete Account"}
                        </button>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => setConfirmDelete(false)}
                          className="zm-btn-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          ) : showContactList ? (
            <ContactList />
          ) : activeEmail ? (
            <article className="zm-card zm-reader-card">
              <div className="zm-reader-toolbar" aria-label="Email actions">
                <div className="zm-reader-toolbar-left">
                  <button
                    type="button"
                    onClick={() => setShowContactList(true)}
                    className="zm-reader-icon-btn"
                    aria-label="Back to mailbox"
                    title="Back to mailbox"
                  >
                    <ArrowLeft size={19} />
                  </button>
                  <span className="zm-reader-toolbar-divider" />
                  <button
                    type="button"
                    onClick={() => handleMarkAsUnread(activeEmail.id)}
                    className="zm-reader-icon-btn"
                    aria-label="Mark as unread"
                    title="Mark as unread"
                  >
                    <Mail size={18} />
                  </button>
                  {activeNav === "trash" ? (
                    <button
                      type="button"
                      onClick={() => handleRestoreEmail(activeEmail.id)}
                      className="zm-reader-icon-btn"
                      aria-label="Restore email"
                      title="Restore email"
                    >
                      <Archive size={18} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setShowSnoozePicker((previous) => !previous)
                      }
                      className="zm-reader-icon-btn"
                      aria-label="Snooze email"
                      title="Snooze email"
                    >
                      <Clock size={18} />
                    </button>
                  )}
                  {activeNav === "trash" && (
                    <button
                      type="button"
                      onClick={() => handlePermanentDelete(activeEmail.id)}
                      className="zm-reader-icon-btn zm-reader-danger-btn"
                      aria-label="Permanently delete email"
                      title="Permanently delete"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
                <div className="zm-reader-toolbar-right">
                  <span className="zm-reader-position">
                    {activeEmailIndex >= 0 ? activeEmailIndex + 1 : 0} of{" "}
                    {filteredEmails.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigateEmail(-1)}
                    disabled={activeEmailIndex <= 0}
                    className="zm-reader-icon-btn"
                    aria-label="Newer email"
                    title="Newer email"
                  >
                    <ChevronLeft size={19} />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateEmail(1)}
                    disabled={
                      activeEmailIndex < 0 ||
                      activeEmailIndex >= filteredEmails.length - 1
                    }
                    className="zm-reader-icon-btn"
                    aria-label="Older email"
                    title="Older email"
                  >
                    <ChevronRight size={19} />
                  </button>
                </div>
              </div>

              <div className="zm-reader-subject-row">
                <div className="zm-reader-subject-wrap">
                  <h2 className="zm-reader-subject">
                    {activeEmail.subject || "(No subject)"}
                  </h2>
                  <span className="zm-category-pill">
                    {activeEmail.category || "Inbox"}
                  </span>
                </div>
                <div className="zm-reader-utility-actions">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="zm-reader-icon-btn"
                    aria-label="Print email"
                    title="Print email"
                  >
                    <Printer size={18} />
                  </button>
                </div>
              </div>

              <div className="zm-reader-sender-row">
                <div className="zm-reader-sender-avatar">
                  {getInitials(
                    activeEmail.senderName || activeEmail.senderEmail || "?"
                  )}
                </div>
                <div className="zm-reader-sender-details">
                  <div className="zm-reader-sender-primary">
                    <strong>{activeEmail.senderName || "Unknown sender"}</strong>
                    <span className="zm-reader-sender-email">
                      &lt;{activeEmail.senderEmail || "unknown"}&gt;
                    </span>
                  </div>
                  <details className="zm-reader-recipient-details">
                    <summary>to me</summary>
                    <div className="zm-reader-recipient-popover">
                      <p>
                        <strong>From:</strong> {activeEmail.senderName} &lt;
                        {activeEmail.senderEmail}&gt;
                      </p>
                      <p>
                        <strong>To:</strong>{" "}
                        {Array.isArray(activeEmail.to)
                          ? activeEmail.to.join(", ")
                          : activeEmail.to || user.email || "Me"}
                      </p>
                      {activeEmail.cc &&
                        (Array.isArray(activeEmail.cc)
                          ? activeEmail.cc.length
                          : String(activeEmail.cc).length) > 0 && (
                          <p>
                            <strong>Cc:</strong>{" "}
                            {Array.isArray(activeEmail.cc)
                              ? activeEmail.cc.join(", ")
                              : activeEmail.cc}
                          </p>
                        )}
                    </div>
                  </details>
                </div>
                <div className="zm-reader-sender-actions">
                  <time>{activeEmail.time}</time>
                  <button
                    type="button"
                    onClick={(event) => handleToggleStar(event, activeEmail.id)}
                    className={`zm-reader-icon-btn${
                      activeEmail.starred ? " is-starred" : ""
                    }`}
                    aria-label={
                      activeEmail.starred ? "Remove star" : "Add star"
                    }
                    title={activeEmail.starred ? "Remove star" : "Add star"}
                  >
                    <Star size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyMode("reply");
                      setShowReplyBox(true);
                      setShowForwardBox(false);
                    }}
                    className="zm-reader-icon-btn"
                    aria-label="Reply"
                    title="Reply"
                  >
                    <Reply size={18} />
                  </button>
                </div>
              </div>

              <div className="zm-reader-body">
                {activeEmail.htmlBody ? (
                  <iframe
                    title="Email message content"
                    className="zm-reader-html-frame"
                    sandbox=""
                    srcDoc={activeEmail.htmlBody}
                  />
                ) : (
                  <div className="zm-reader-plain-body">
                    {activeEmail.body}
                  </div>
                )}
              </div>

              {conversation.length > 1 && (
                <div className="zm-conversation">
                  <h3>Email Conversation</h3>

                  {conversation.map((message, index) => (
                    <div
                      key={message.id || index}
                      className="zm-conversation-message"
                    >
                      <p>
                        <strong>From:</strong>{" "}
                        {message.senderEmail ||
                          message.sender?.email ||
                          "Unknown"}
                      </p>

                      <p>
                        <strong>Subject:</strong> {message.subject}
                      </p>

                      <p>{message.body}</p>
                    </div>
                  ))}
                </div>
              )}

              {(loadingAttachments ||
                emailAttachments.length > 0 ||
                attachmentError) && (
                <div className="zm-attachments">
                  <p className="zm-attachments-label">Attachments</p>

                  {loadingAttachments && (
                    <p className="zm-attachment-status">
                      Loading attachments...
                    </p>
                  )}

                  {attachmentError && (
                    <p className="zm-attachment-error" role="alert">
                      {attachmentError}
                    </p>
                  )}

                  {!loadingAttachments && emailAttachments.length > 0 && (
                    <div className="zm-attachment-list">
                      {emailAttachments.map((attachment) => (
                        <div
                          key={attachment.id}
                          className="zm-attachment-chip"
                        >
                          <div className="zm-attachment-info">
                            <Paperclip size={14} />
                            <div className="zm-attachment-details">
                              <span
                                className="zm-attachment-name"
                                title={attachment.fileName}
                              >
                                {attachment.fileName}
                              </span>
                              <span className="zm-attachment-meta">
                                {[
                                  formatAttachmentSize(attachment.fileSize),
                                  attachment.fileType,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            className="zm-attachment-download"
                            onClick={() =>
                              handleDownloadAttachment(attachment)
                            }
                            disabled={
                              downloadingAttachmentId === attachment.id
                            }
                            aria-label={`Download ${attachment.fileName}`}
                            title="Download attachment"
                          >
                            {downloadingAttachmentId === attachment.id ? (
                              "..."
                            ) : (
                              <Download size={15} />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {!loadingAttachments &&
                    !attachmentError &&
                    emailAttachments.length === 0 && (
                      <p className="zm-attachment-status">
                        No attachments found.
                      </p>
                    )}
                </div>
              )}

              <div className="zm-reader-actions">
                {activeNav === "trash" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleRestoreEmail(activeEmail.id)}
                      className="zm-btn-primary"
                    >
                      Restore Email
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePermanentDelete(activeEmail.id)}
                      className="zm-btn-secondary"
                    >
                      Permanently Delete
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyMode("reply");
                        setShowReplyBox(true);
                        setShowForwardBox(false);
                      }}
                      className="zm-btn-primary"
                    >
                      <Reply size={14} /> Reply
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setReplyMode("replyAll");
                        setShowReplyBox(true);
                        setShowForwardBox(false);
                      }}
                      className="zm-btn-secondary"
                    >
                      <ReplyAll size={14} /> Reply All
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowForwardBox(true);
                        setShowReplyBox(false);
                      }}
                      className="zm-btn-secondary"
                    >
                      <Forward size={14} /> Forward
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMarkAsUnread(activeEmail.id)}
                      className="zm-btn-secondary"
                    >
                      <Mail size={14} /> Mark as Unread
                    </button>

                    {activeNav === "snoozed" ? (
                      <button
                        type="button"
                        onClick={handleUnsnoozeEmail}
                        className="zm-btn-primary"
                      >
                        <Clock size={14} /> Unsnooze
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setShowSnoozePicker((previous) => !previous);
                          setError("");
                        }}
                        className="zm-btn-secondary"
                      >
                        <Clock size={14} /> Snooze
                      </button>
                    )}
                  </>
                )}
              </div>

              {showSnoozePicker && activeNav !== "snoozed" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSnoozeEmail();
                  }}
                  style={{
                    marginTop: "16px",
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "12px",
                    alignItems: "center",
                  }}
                >
                  <label htmlFor="snooze-date-time">Snooze until:</label>

                  <input
                    id="snooze-date-time"
                    type="datetime-local"
                    value={snoozeDateTime}
                    min={new Date(
                      Date.now() - new Date().getTimezoneOffset() * 60000
                    )
                      .toISOString()
                      .slice(0, 16)}
                    onChange={(e) => setSnoozeDateTime(e.target.value)}
                    required
                    className="zm-text-input"
                  />

                  <button
                    type="submit"
                    disabled={snoozing}
                    className="zm-btn-primary"
                  >
                    {snoozing ? "Snoozing..." : "Confirm Snooze"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSnoozePicker(false);
                      setSnoozeDateTime("");
                    }}
                    className="zm-btn-secondary"
                  >
                    Cancel
                  </button>
                </form>
              )}

              {/* Reply Form */}
              {showReplyBox && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleReply();
                  }}
                  style={{ marginTop: "20px", display: "grid", gap: "12px" }}
                >
                  <h3>{replyMode === "replyAll" ? "Reply All" : "Reply"}</h3>

                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write your reply..."
                    rows={5}
                    required
                    className="zm-text-input"
                  />

                  <div className="zm-form-row">
                    <button type="submit" className="zm-btn-primary">
                      Send Reply
                    </button>

                    <button
                      type="button"
                      className="zm-btn-secondary"
                      onClick={() => {
                        setShowReplyBox(false);
                        setReplyText("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Forward Form */}
              {showForwardBox && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleForward();
                  }}
                  style={{ marginTop: "20px", display: "grid", gap: "12px" }}
                >
                  <h3>Forward Email</h3>

                  <input
                    type="text"
                    value={forwardTo}
                    onChange={(e) => setForwardTo(e.target.value)}
                    placeholder="Recipient email (comma separated)"
                    required
                    className="zm-text-input"
                  />

                  <textarea
                    value={forwardText}
                    onChange={(e) => setForwardText(e.target.value)}
                    placeholder="Add a message (optional)..."
                    rows={5}
                    className="zm-text-input"
                  />

                  <div className="zm-form-row">
                    <button type="submit" className="zm-btn-primary">
                      Forward Email
                    </button>

                    <button
                      type="button"
                      className="zm-btn-secondary"
                      onClick={() => {
                        setShowForwardBox(false);
                        setForwardTo("");
                        setForwardText("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </article>
          ) : null}
        </main>
      </div>

      {showCompose && (
        <ComposeEmail
          darkMode={darkMode}
          draft={composeDraft}
          onClose={() => {
            setShowCompose(false);
            setComposeDraft(null);
            setEmailRefreshKey((previous) => previous + 1);
          }}
          onDraftSaved={handleDraftSaved}
          onSent={handleComposeSent}
        />
      )}
    </div>
  );
}

export default Dashboard;