const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const multer = require("multer");
const { parse } = require("csv-parse/sync");

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json());

// ─── Test SMTP connection ───────────────────────────────────────────────────
app.post("/api/test-connection", async (req, res) => {
  const { host, port, secure, user, pass } = req.body;
  try {
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(port),
      secure: secure === true || secure === "true",
      auth: { user, pass },
      tls: { rejectUnauthorized: false },
    });
    await transporter.verify();
    res.json({ ok: true, message: "Connection successful!" });
  } catch (err) {
    res.status(400).json({ ok: false, message: err.message });
  }
});

// ─── Parse CSV upload ───────────────────────────────────────────────────────
app.post("/api/parse-csv", upload.single("file"), (req, res) => {
  try {
    const text = req.file.buffer.toString("utf-8");
    const records = parse(text, { skip_empty_lines: true, trim: true });

    const emails = [];
    for (const row of records) {
      // Accept any column that looks like an email
      for (const cell of row) {
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cell)) {
          emails.push(cell.toLowerCase());
        }
      }
    }
    const unique = [...new Set(emails)];
    res.json({ ok: true, emails: unique, count: unique.length });
  } catch (err) {
    res.status(400).json({ ok: false, message: err.message });
  }
});

// ─── Send emails one-by-one ─────────────────────────────────────────────────
app.post("/api/send", async (req, res) => {
  const { smtp, from, subject, body, recipients, replyTo } = req.body;

  if (!recipients || recipients.length === 0) {
    return res.status(400).json({ ok: false, message: "No recipients provided" });
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: parseInt(smtp.port),
    secure: smtp.secure === true || smtp.secure === "true",
    auth: { user: smtp.user, pass: smtp.pass },
    tls: { rejectUnauthorized: false },
  });

  const results = [];

  for (const to of recipients) {
    try {
      await transporter.sendMail({
        from: from,
        to: to,
        replyTo: replyTo || from,
        subject,
        text: body,
      });
      results.push({ email: to, status: "sent" });
      console.log(`✓ Sent to ${to}`);
    } catch (err) {
      results.push({ email: to, status: "failed", error: err.message });
      console.error(`✗ Failed ${to}: ${err.message}`);
    }

    // Small delay between sends to avoid rate limits
    await new Promise((r) => setTimeout(r, 300));
  }

  const sent = results.filter((r) => r.status === "sent").length;
  const failed = results.filter((r) => r.status === "failed").length;

  res.json({ ok: true, results, summary: { sent, failed, total: recipients.length } });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`\n🚀 Email Broadcaster server running on http://localhost:${PORT}`);
  console.log("   Ready to send emails via SMTP\n");
});
