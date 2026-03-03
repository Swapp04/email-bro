import { useState, useRef } from "react";
import "./App.css";

const API = "http://localhost:3001";

/* ── Inline SVG Icons ─────────────────────────────────────────────────── */
const Icon = {
  Mail: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  Upload: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
  Send: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  ),
  Target: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" />
    </svg>
  ),
  Check: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  AlertTriangle: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  Broadcast: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="2" /><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14" />
    </svg>
  ),
  File: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  ),
};

/* ── Preset SMTP configs ──────────────────────────────────────────────── */
const SMTP_PRESETS = {
  gmail: { host: "smtp.gmail.com", port: "587", secure: false, label: "Gmail" },
  outlook: { host: "smtp.office365.com", port: "587", secure: false, label: "Outlook" },
  yahoo: { host: "smtp.mail.yahoo.com", port: "587", secure: false, label: "Yahoo" },
  custom: { host: "", port: "587", secure: false, label: "Custom" },
};

function parseEmailsFromText(text) {
  return [
    ...new Set(
      text
        .split(/[\n,;]+/)
        .map((e) => e.trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    ),
  ];
}

export default function App() {
  const [preset, setPreset] = useState("gmail");
  const [smtp, setSmtp] = useState(SMTP_PRESETS.gmail);
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [fromName, setFromName] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [connStatus, setConnStatus] = useState("none");
  const [connMsg, setConnMsg] = useState("");

  const [pasteText, setPasteText] = useState("");
  const [emails, setEmails] = useState([]);
  const [csvError, setCsvError] = useState("");
  const fileRef = useRef();

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const [step, setStep] = useState("compose");
  const [results, setResults] = useState([]);
  const [sendError, setSendError] = useState("");

  function switchPreset(key) {
    setPreset(key);
    setSmtp(SMTP_PRESETS[key]);
    setConnStatus("none");
  }

  async function testConnection() {
    setConnStatus("testing");
    setConnMsg("");
    try {
      const res = await fetch(`${API}/api/test-connection`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...smtp, user: smtpUser, pass: smtpPass }),
      });
      const data = await res.json();
      setConnStatus(data.ok ? "ok" : "error");
      setConnMsg(data.message);
    } catch {
      setConnStatus("error");
      setConnMsg("Could not reach the local server.");
    }
  }

  function handlePasteAdd() {
    const parsed = parseEmailsFromText(pasteText);
    if (parsed.length === 0) return;
    setEmails((prev) => [...new Set([...prev, ...parsed])]);
    setPasteText("");
  }

  async function handleCsvUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    setCsvError("");
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`${API}/api/parse-csv`, { method: "POST", body: form });
      const data = await res.json();
      if (data.ok) setEmails((prev) => [...new Set([...prev, ...data.emails])]);
      else setCsvError(data.message);
    } catch {
      setCsvError("Server not reachable.");
    }
    e.target.value = "";
  }

  function removeEmail(email) {
    setEmails((prev) => prev.filter((e) => e !== email));
  }

  async function handleSend() {
    if (!smtpUser || !smtpPass) return alert("Enter SMTP credentials first.");
    if (emails.length === 0) return alert("Add at least one recipient.");
    if (!subject.trim()) return alert("Enter a subject.");
    if (!body.trim()) return alert("Enter email body.");

    setStep("sending");
    setResults([]);
    setSendError("");
    try {
      const res = await fetch(`${API}/api/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          smtp: { ...smtp, user: smtpUser, pass: smtpPass },
          from: fromName ? `"${fromName}" <${smtpUser}>` : smtpUser,
          replyTo, subject, body, recipients: emails,
        }),
      });
      const data = await res.json();
      setResults(data.results || []);
      setStep("done");
    } catch {
      setSendError("Server not reachable.");
      setStep("compose");
    }
  }

  const sentCount = results.filter((r) => r.status === "sent").length;
  const failedCount = results.filter((r) => r.status === "failed").length;
  const canSend = smtpUser && smtpPass && emails.length > 0 && subject.trim() && body.trim();

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo-section">
          <div className="logo-icon-wrapper">
            <Icon.Mail />
          </div>
          <span className="logo-title">email bro!</span>
        </div>
        <div className={`status-badge ${connStatus}`}>
          <div className={`status-dot ${connStatus}`}></div>
          <span className="status-text">
            {connStatus === "ok" ? "SMTP Connected" : connStatus === "error" ? "Connection Failed" : connStatus === "testing" ? "Testing..." : "Not Connected"}
          </span>
        </div>
      </header>

      <div className="app-workspace">
        {/* ─── SIDEBAR ─── */}
        <div className="app-sidebar">
          <section className="card-section">
            <div className="card-header">
              <div className="step-number">1</div>
              <h2>Server Configuration</h2>
            </div>

            <div className="presets-group">
              {Object.entries(SMTP_PRESETS).map(([key, val]) => (
                <button key={key} className={`preset-btn ${preset === key ? "active" : ""}`} onClick={() => switchPreset(key)}>
                  {val.label}
                </button>
              ))}
            </div>

            {preset === "custom" && (
              <div className="custom-smtp-group">
                <div className="form-group">
                  <label className="form-label">SMTP Host</label>
                  <input className="input-field" value={smtp.host} onChange={(e) => setSmtp((s) => ({ ...s, host: e.target.value }))} placeholder="mail.example.com" />
                </div>
                <div className="multi-col">
                  <div className="form-group">
                    <label className="form-label">Port</label>
                    <input className="input-field" value={smtp.port} onChange={(e) => setSmtp((s) => ({ ...s, port: e.target.value }))} placeholder="587" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Secure (SSL)</label>
                    <div className="select-wrapper">
                      <select className="input-field select-field" value={smtp.secure ? "true" : "false"} onChange={(e) => setSmtp((s) => ({ ...s, secure: e.target.value === "true" }))}>
                        <option value="false">No (STARTTLS)</option>
                        <option value="true">Yes (SSL/TLS)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Provider Email</label>
              <input type="email" className="input-field" value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} placeholder="hello@domain.com" />
            </div>

            <div className="form-group">
              <label className="form-label">App Password</label>
              <input type="password" className="input-field" value={smtpPass} onChange={(e) => setSmtpPass(e.target.value)} placeholder="App-specific password" />
              {preset === "gmail" && <small className="helper-text">Use a Google App Password, not your account password.</small>}
            </div>

            <button className="btn btn-secondary" onClick={testConnection} disabled={connStatus === "testing"}>
              {connStatus === "testing" ? "Verifying..." : "Verify Connection"}
            </button>
            {connMsg && <div className={`connection-message ${connStatus === "ok" ? "success" : "error"}`}>{connMsg}</div>}
          </section>

          <section className="card-section">
            <div className="card-header">
              <div className="step-number">2</div>
              <div className="card-header-row">
                <h2>Audience Import</h2>
                {emails.length > 0 && <span className="audience-count">{emails.length} valid</span>}
              </div>
            </div>

            <div className="upload-zone" onClick={() => fileRef.current.click()}>
              <div className="upload-icon-wrap"><Icon.Upload /></div>
              <p>Click to upload a CSV file</p>
            </div>
            <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }} onChange={handleCsvUpload} />
            {csvError && <div className="error-text">{csvError}</div>}

            <div className="form-group" style={{ marginTop: "20px" }}>
              <label className="form-label">Manual Entry</label>
              <textarea className="input-field" value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder="Paste comma-separated emails here..." rows={3} style={{ minHeight: "80px", marginBottom: "12px" }} />
              <button className="btn btn-secondary" onClick={handlePasteAdd}>Add Emails</button>
            </div>

            {emails.length > 0 && (
              <div className="email-pill-container">
                {emails.slice(0, 15).map((email) => (
                  <div key={email} className="email-pill">
                    <span className="email-text">{email}</span>
                    <button onClick={() => removeEmail(email)} className="email-remove">&times;</button>
                  </div>
                ))}
                {emails.length > 15 && <div className="email-pill more-pill">+{emails.length - 15} more</div>}
              </div>
            )}
            {emails.length > 0 && (
              <div style={{ textAlign: "right", marginTop: 16 }}>
                <button onClick={() => setEmails([])} className="clear-list-btn">Clear List</button>
              </div>
            )}
          </section>
        </div>

        {/* ─── MAIN ─── */}
        <div className="app-main">
          {step === "compose" && (
            <div className="composer-container">
              <div className="card-header">
                <div className="step-number">3</div>
                <h2>Message Composer</h2>
              </div>

              <div className="card-section composer-card">
                <div className="multi-col">
                  <div className="form-group">
                    <label className="form-label">Sender Name <span className="optional">(Optional)</span></label>
                    <input className="input-field" value={fromName} onChange={(e) => setFromName(e.target.value)} placeholder="Your Name or Company" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reply-To <span className="optional">(Optional)</span></label>
                    <input className="input-field" value={replyTo} onChange={(e) => setReplyTo(e.target.value)} placeholder="support@domain.com" />
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: "24px" }}>
                  <label className="form-label">Subject Line</label>
                  <input className="input-field subject-input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Announcing our latest feature!" />
                </div>

                <div className="form-group body-group">
                  <label className="form-label">Message Body</label>
                  <textarea className="input-field body-textarea" value={body} onChange={(e) => setBody(e.target.value)} placeholder={"Hello,\n\nType your message here..."} />
                </div>
              </div>

              {sendError && <div className="send-error-banner">{sendError}</div>}

              <div className="action-footer">
                <button className={`big-action-btn ${!canSend ? "disabled" : ""}`} onClick={handleSend} disabled={!canSend}>
                  <span className="btn-content">
                    <span className="btn-icon"><Icon.Send /></span>
                    <span className="btn-text">Send to {emails.length} Recipients</span>
                  </span>
                  <div className="btn-shimmer"></div>
                </button>
              </div>
            </div>
          )}

          {step === "sending" && (
            <div className="sending-container">
              <div className="pulse-circle">
                <div className="sending-icon"><Icon.Broadcast /></div>
              </div>
              <h2 className="sending-title">Broadcasting...</h2>
              <p className="sending-subtitle">Delivering your message to {emails.length} recipients.</p>
              <div className="progress-track">
                <div className="progress-bar"></div>
              </div>
            </div>
          )}

          {step === "done" && (
            <div className="composer-container results-container">
              <div className="card-header">
                <h2>Transmission Results</h2>
              </div>

              <div className="stat-grid">
                <div className="stat-card total-card">
                  <div className="stat-icon"><Icon.Target /></div>
                  <h3>{results.length}</h3>
                  <span>Total</span>
                </div>
                <div className="stat-card success-card">
                  <div className="stat-icon"><Icon.Check /></div>
                  <h3>{sentCount}</h3>
                  <span>Delivered</span>
                </div>
                <div className="stat-card error-card">
                  <div className="stat-icon"><Icon.AlertTriangle /></div>
                  <h3>{failedCount}</h3>
                  <span>Failed</span>
                </div>
              </div>

              <div className="results-list">
                {results.map((r) => (
                  <div key={r.email} className={`result-item ${r.status}`}>
                    <div className={`status-dot ${r.status === "sent" ? "ok" : "error"}`}></div>
                    <span className="result-email">{r.email}</span>
                    <span className="result-status">{r.status}</span>
                    {r.error && <span className="result-error-msg" title={r.error}>{r.error}</span>}
                  </div>
                ))}
              </div>

              <div className="action-footer">
                <button className="btn btn-secondary restart-btn" onClick={() => setStep("compose")}>Start New Campaign</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
