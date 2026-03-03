# ✉ Email Broadcaster — Local SMTP Tool

A local app to send the same email to any list of recipients via your own SMTP account (Gmail, Outlook, Yahoo, or custom).

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org) v16 or higher

### Run the App

```bash
# 1. Make the start script executable
chmod +x start.sh

# 2. Start both server and frontend
./start.sh
```

Then open **http://localhost:3000** in your browser.

> **Windows users:** Run these two commands in separate terminals instead:
> ```
> cd server && npm install && node index.js
> cd client && npm install && npm start
> ```

---

## 📋 How to Use

### Step 1 — Configure SMTP
1. Select your email provider (Gmail, Outlook, Yahoo, or Custom)
2. Enter your **email address** and **password**
3. Click **TEST CONNECTION** to verify it works

> ⚠️ **Gmail users:** You must use an [App Password](https://myaccount.google.com/apppasswords), not your regular Gmail password.
> - Go to Google Account → Security → 2-Step Verification → App Passwords
> - Create one for "Mail" and paste it here

### Step 2 — Add Recipients
- **CSV Upload:** Upload any CSV file — the app auto-detects any column containing email addresses
- **Paste:** Paste emails separated by commas, semicolons, or new lines

### Step 3 — Compose Your Email
- Write your subject and email body
- Preview how it will look before sending

### Step 4 — Send
- Click **SEND TO X RECIPIENTS**
- View per-email results (sent ✅ / failed ❌)

---

## 🔧 SMTP Settings Reference

| Provider | Host | Port | Secure |
|----------|------|------|--------|
| Gmail | smtp.gmail.com | 587 | No (STARTTLS) |
| Outlook / Office 365 | smtp.office365.com | 587 | No (STARTTLS) |
| Yahoo | smtp.mail.yahoo.com | 587 | No (STARTTLS) |
| iCloud | smtp.mail.me.com | 587 | No (STARTTLS) |

---

## 📁 Project Structure

```
email-broadcaster/
├── server/           ← Node.js + Express backend
│   ├── index.js      ← SMTP sending, CSV parsing API
│   └── package.json
├── client/           ← React frontend
│   ├── src/App.jsx   ← Main UI
│   └── package.json
├── start.sh          ← One-command launcher
└── README.md
```

---

## 🔒 Privacy & Security

- All credentials stay **on your machine** — nothing is sent to any cloud
- SMTP password is only used locally by the Node.js server
- No data is stored between sessions

---

## 💡 Tips

- **Rate limits:** The app adds a 300ms delay between sends to avoid triggering spam filters
- **Bulk sending:** For large lists (500+), consider using a transactional email service (SendGrid, Mailgun) with their SMTP relay
- **Gmail limits:** Free Gmail allows ~500 emails/day; Google Workspace allows ~2000/day
