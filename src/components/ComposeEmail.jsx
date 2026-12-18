import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  X, Minus, Maximize2, Minimize2, Send, Paperclip, Trash2,
  FileText, LoaderCircle, CheckCircle2,
} from "lucide-react";
import {
  saveDraftApi,
  sendDraftApi,
  deleteDraftApi,
  uploadEmailAttachmentsApi,
  getEmailAttachmentsApi,
  deleteEmailAttachmentApi,
  downloadEmailAttachmentApi,
} from "../services/api";
import "./ComposeEmail.css";

const EMAIL_REGEX = /^[^\s@]+@zepmail\.com$/i;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [
  ".pdf", ".png", ".jpg", ".jpeg", ".txt", ".csv",
  ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
];

function parseRecipients(value) {
  return value.split(/[;,\n]/).map((item) => item.trim()).filter(Boolean);
}

function getResponseData(response) {
  return response?.data ?? response?.email ?? response ?? {};
}

function getAttachmentName(file) {
  return file?.fileName || file?.filename || file?.name || "Attachment";
}

function formatBytes(bytes) {
  if (!Number.isFinite(Number(bytes))) return "";
  const size = Number(bytes);
  return size < 1024 * 1024
    ? `${(size / 1024).toFixed(1)} KB`
    : `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function ComposeEmail({
  darkMode = false,
  onClose,
  onSent,
  onDraftSaved,
  draft = null,
}) {
  const [to, setTo] = useState(() => (draft?.to || []).join(", "));
  const [cc, setCc] = useState(() => (draft?.cc || []).join(", "));
  const [bcc, setBcc] = useState(() => (draft?.bcc || []).join(", "));
  const [subject, setSubject] = useState(draft?.subject || "");
  const [body, setBody] = useState(draft?.body || "");
  const [draftId, setDraftId] = useState(draft?.id || null);
  const [attachments, setAttachments] = useState([]);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [showCc, setShowCc] = useState(Boolean(draft?.cc?.length));
  const [showBcc, setShowBcc] = useState(Boolean(draft?.bcc?.length));
  const [minimized, setMinimized] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const fileInputRef = useRef(null);

  const values = useMemo(() => ({
    to: parseRecipients(to),
    cc: parseRecipients(cc),
    bcc: parseRecipients(bcc),
    subject: subject.trim(),
    body: body.trim(),
  }), [to, cc, bcc, subject, body]);

  const hasContent = Boolean(
    to.trim() || cc.trim() || bcc.trim() || subject.trim() || body.trim() ||
    pendingFiles.length || attachments.length
  );

  const payload = useMemo(() => ({
    ...(draftId ? { emailId: draftId } : {}),
    to: values.to,
    cc: values.cc,
    bcc: values.bcc,
    subject: values.subject,
    body: values.body,
  }), [draftId, values]);

  const validateRecipients = useCallback(() => {
    if (values.to.length === 0) return "Please enter at least one To recipient.";
    const all = [...values.to, ...values.cc, ...values.bcc];
    const invalid = all.filter((email) => !EMAIL_REGEX.test(email));
    if (invalid.length) return `Invalid email address: ${invalid.join(", ")}. Use @zepmail.com addresses.`;
    const normalized = all.map((email) => email.toLowerCase());
    if (new Set(normalized).size !== normalized.length) {
      return "The same recipient cannot appear in To, Cc or Bcc more than once.";
    }
    return "";
  }, [values]);

  const saveDraft = useCallback(async () => {
    setError("");
    setSavingDraft(true);
    try {
      const response = await saveDraftApi(payload);
      const saved = getResponseData(response);
      const id = saved.id ?? saved.emailId ?? draftId;
      if (!id) throw new Error("The server saved the draft but did not return its ID.");
      setDraftId(id);
      setStatus("Draft saved");
      onDraftSaved?.();
      return id;
    } catch (err) {
      setError(err.message || "Failed to save draft.");
      throw err;
    } finally {
      setSavingDraft(false);
    }
  }, [payload, draftId, onDraftSaved]);

  const uploadPendingFiles = useCallback(async (id) => {
    if (!pendingFiles.length) return;
    setUploading(true);
    try {
      await uploadEmailAttachmentsApi(id, pendingFiles);
      setPendingFiles([]);
      const response = await getEmailAttachmentsApi(id);
      const list = Array.isArray(response)
        ? response
        : response?.attachments || response?.data || [];
      setAttachments(Array.isArray(list) ? list : []);
      setStatus("Attachments uploaded");
    } finally {
      setUploading(false);
    }
  }, [pendingFiles]);

  useEffect(() => {
    if (!draftId) return undefined;
    let cancelled = false;
    async function loadAttachments() {
      try {
        const response = await getEmailAttachmentsApi(draftId);
        const list = Array.isArray(response)
          ? response
          : response?.attachments || response?.data || [];
        if (!cancelled) setAttachments(Array.isArray(list) ? list : []);
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load draft attachments.");
      }
    }
    loadAttachments();
    return () => { cancelled = true; };
  }, [draftId]);

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape" && !busy && !savingDraft && !uploading) {
        handleClose();
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  });

  async function handleClose() {
    if (busy || savingDraft || uploading) return;
    if (hasContent) {
      const shouldSave = window.confirm(
        "Save this message as a draft before closing? Choose Cancel to discard it."
      );
      if (shouldSave) {
        try {
          const id = await saveDraft();
          await uploadPendingFiles(id);
          onClose?.();
        } catch {
          // Keep the composer open so the user can retry.
        }
        return;
      }
      const discard = window.confirm("Discard this message?");
      if (!discard) return;
      if (draftId) {
        try {
          await deleteDraftApi(draftId);
        } catch (err) {
          setError(err.message || "Could not discard the saved draft.");
          return;
        }
      }
    }
    onClose?.();
  }

  function handleFilesSelected(event) {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    const accepted = [];
    const rejected = [];
    selected.forEach((file) => {
      const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        rejected.push(`${file.name}: unsupported file type`);
      } else if (file.size > MAX_FILE_SIZE) {
        rejected.push(`${file.name}: exceeds 5 MB`);
      } else if (pendingFiles.some((item) => item.name === file.name && item.size === file.size)) {
        rejected.push(`${file.name}: already selected`);
      } else {
        accepted.push(file);
      }
    });
    if (accepted.length) setPendingFiles((previous) => [...previous, ...accepted]);
    setError(rejected.length ? rejected.join("; ") : "");
    setStatus("");
  }

  async function handleRemoveUploadedAttachment(attachment) {
    const attachmentId = attachment.id ?? attachment.attachmentId;
    if (!draftId || !attachmentId) return;
    setError("");
    try {
      await deleteEmailAttachmentApi(draftId, attachmentId);
      setAttachments((previous) => previous.filter((item) => (item.id ?? item.attachmentId) !== attachmentId));
    } catch (err) {
      setError(err.message || "Failed to remove attachment.");
    }
  }

  async function handleDownloadAttachment(attachment) {
    const attachmentId = attachment.id ?? attachment.attachmentId;
    if (!draftId || !attachmentId) return;
    try {
      const blob = await downloadEmailAttachmentApi(draftId, attachmentId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = getAttachmentName(attachment);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Failed to download attachment.");
    }
  }

  async function handleSaveDraft() {
    try {
      const id = await saveDraft();
      await uploadPendingFiles(id);
    } catch {
      // Error is displayed in the composer.
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setStatus("");
    const recipientError = validateRecipients();
    if (recipientError) return setError(recipientError);
    if (!values.body) return setError("Please enter your email message.");
    setBusy(true);
    try {
      // Attachments can only be uploaded to an existing draft on this backend.
      const id = await saveDraft();
      await uploadPendingFiles(id);
      await sendDraftApi(id);
      onSent?.();
    } catch (err) {
      setError(err.message || "Failed to send email.");
    } finally {
      setBusy(false);
    }
  }

  const isWorking = busy || savingDraft || uploading;

  return (
    <div className={`zm-compose-overlay ${maximized ? "is-maximized" : ""}`}>
      <form
        className={`zm-compose-window ${darkMode ? "zm-compose-dark" : ""} ${maximized ? "is-maximized" : ""} ${minimized ? "is-minimized" : ""}`}
        onSubmit={handleSubmit}
      >
        <div className="zm-compose-header">
          <div className="zm-compose-heading">
            <strong>{draftId ? "Draft" : "New Message"}</strong>
            {status && <span className="zm-compose-status"><CheckCircle2 size={13} />{status}</span>}
          </div>
          <div className="zm-compose-header-actions">
            <button type="button" title={minimized ? "Restore" : "Minimize"} onClick={() => setMinimized((v) => !v)} disabled={isWorking}>
              {minimized ? <Maximize2 size={16} /> : <Minus size={16} />}
            </button>
            <button type="button" title={maximized ? "Restore size" : "Maximize"} onClick={() => { setMaximized((v) => !v); setMinimized(false); }} disabled={isWorking}>
              {maximized ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button type="button" title="Close" onClick={handleClose} disabled={isWorking}><X size={17} /></button>
          </div>
        </div>

        {!minimized && (
          <>
            <div className="zm-compose-fields">
              <div className="zm-compose-recipient-row">
                <input type="text" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Recipients" autoFocus />
                <div className="zm-compose-recipient-actions">
                  <button type="button" onClick={() => setShowCc((v) => !v)}>Cc</button>
                  <button type="button" onClick={() => setShowBcc((v) => !v)}>Bcc</button>
                </div>
              </div>
              {showCc && <input type="text" value={cc} onChange={(e) => setCc(e.target.value)} placeholder="Cc" />}
              {showBcc && <input type="text" value={bcc} onChange={(e) => setBcc(e.target.value)} placeholder="Bcc" />}
              <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" />
            </div>

            <textarea className="zm-compose-body" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your message..." />

            {(attachments.length > 0 || pendingFiles.length > 0) && (
              <div className="zm-compose-attachments">
                {attachments.map((file) => (
                  <div className="zm-compose-attachment" key={file.id ?? file.attachmentId ?? getAttachmentName(file)}>
                    <FileText size={15} />
                    <button type="button" className="zm-compose-file-name" onClick={() => handleDownloadAttachment(file)} title="Download attachment">
                      <span>{getAttachmentName(file)}</span>
                      <small>{formatBytes(file.fileSize ?? file.size)}</small>
                    </button>
                    <button type="button" className="zm-compose-remove-file" onClick={() => handleRemoveUploadedAttachment(file)} title="Remove attachment"><X size={14} /></button>
                  </div>
                ))}
                {pendingFiles.map((file, index) => (
                  <div className="zm-compose-attachment is-pending" key={`${file.name}-${file.lastModified}-${index}`}>
                    <FileText size={15} />
                    <span className="zm-compose-file-name"><span>{file.name}</span><small>{formatBytes(file.size)} · Pending upload</small></span>
                    <button type="button" className="zm-compose-remove-file" onClick={() => setPendingFiles((previous) => previous.filter((_, i) => i !== index))} title="Remove selected file"><X size={14} /></button>
                  </div>
                ))}
              </div>
            )}

            {error && <div className="zm-compose-error" role="alert">{error}</div>}

            <div className="zm-compose-footer">
              <div className="zm-compose-footer-left">
                <button type="submit" disabled={isWorking} className="zm-compose-send-btn">
                  {busy ? <LoaderCircle size={15} className="zm-compose-spinner" /> : <Send size={15} />}
                  {busy ? "Sending..." : "Send"}
                </button>
                <button type="button" className="zm-compose-tool-btn" onClick={() => fileInputRef.current?.click()} disabled={isWorking} title="Attach files">
                  <Paperclip size={17} />
                </button>
                <input ref={fileInputRef} type="file" multiple hidden accept={ALLOWED_EXTENSIONS.join(",")} onChange={handleFilesSelected} />
                <button type="button" className="zm-compose-save-btn" onClick={handleSaveDraft} disabled={isWorking}>
                  {savingDraft || uploading ? "Saving..." : "Save Draft"}
                </button>
              </div>
              <div className="zm-compose-footer-right">
                {draftId && <button type="button" className="zm-compose-discard-btn" onClick={async () => {
                  if (!window.confirm("Move this draft to Trash?")) return;
                  try { await deleteDraftApi(draftId); onClose?.(); }
                  catch (err) { setError(err.message || "Failed to delete draft."); }
                }} disabled={isWorking} title="Delete draft"><Trash2 size={17} /></button>}
                <button type="button" onClick={handleClose} disabled={isWorking} className="zm-compose-close-btn" title="Close composer"><X size={18} /></button>
              </div>
            </div>
            <p className="zm-compose-hint">Separate recipients with commas or semicolons. Attachments: PDF, images, text, CSV, Word, Excel or PowerPoint (max 5 MB each).</p>
          </>
        )}
      </form>
    </div>
  );
}

export default ComposeEmail;
