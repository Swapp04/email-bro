const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const multer = require("multer");
const { parse } = require("csv-parse/sync");
const XLSX = require("xlsx");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const app = express();
const MAX_FILE_SIZE = 1 * 1024 * 1024 * 1024; // 1 GB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 10 },
});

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

// ─── Parse CSV or Excel upload ──────────────────────────────────────────────
app.post("/api/parse-csv", upload.single("file"), (req, res) => {
  try {
    const filename = (req.file.originalname || "").toLowerCase();
    const isExcel = filename.endsWith(".xlsx") || filename.endsWith(".xls");
    const emails = [];

    if (isExcel) {
      const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      for (const sheetName of workbook.SheetNames) {
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, defval: "" });
        for (const row of rows) {
          for (const cell of row) {
            const val = String(cell).trim();
            if (EMAIL_RE.test(val)) emails.push(val.toLowerCase());
          }
        }
      }
    } else {
      const text = req.file.buffer.toString("utf-8");
      const records = parse(text, { skip_empty_lines: true, trim: true });
      for (const row of records) {
        for (const cell of row) {
          if (EMAIL_RE.test(cell)) emails.push(cell.toLowerCase());
        }
      }
    }

    const unique = [...new Set(emails)];
    res.json({ ok: true, emails: unique, count: unique.length });
  } catch (err) {
    res.status(400).json({ ok: false, message: err.message });
  }
});

// ─── Send emails one-by-one (accepts multipart form with file attachments) ──
app.post("/api/send", upload.array("attachments", 10), async (req, res) => {
  // Fields arrive as strings since this is now multipart/form-data
  const smtpRaw = req.body.smtp;
  const smtp = typeof smtpRaw === "string" ? JSON.parse(smtpRaw) : smtpRaw;
  const recipientsRaw = req.body.recipients;
  const recipients = typeof recipientsRaw === "string" ? JSON.parse(recipientsRaw) : recipientsRaw;
  const { from, subject, body, replyTo } = req.body;

  if (!recipients || recipients.length === 0) {
    return res.status(400).json({ ok: false, message: "No recipients provided" });
  }

  // Map uploaded files to Nodemailer attachment format
  const attachments = (req.files || []).map((f) => ({
    filename: f.originalname,
    content: f.buffer,
  }));

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: parseInt(smtp.port),
    secure: smtp.secure === true || smtp.secure === "true",
    auth: { user: smtp.user, pass: smtp.pass },
    tls: { rejectUnauthorized: false },
    pool: true,       // reuse SMTP connections
    maxConnections: 5, // Gmail handles up to 5 well
    rateDelta: 1000,   // spread messages over 1s window
    rateLimit: 5,      // max 5 messages per rateDelta
  });

  const results = [];
  const BATCH_SIZE = 5;

  // Send in parallel batches with a cooldown between batches
  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const batch = recipients.slice(i, i + BATCH_SIZE);
    const batchResults = await Promise.allSettled(
      batch.map((to) =>
        transporter.sendMail({
          from,
          to,
          replyTo: replyTo || from,
          subject,
          text: body,
          attachments,
        }).then(() => {
          console.log(`✓ Sent to ${to}`);
          return { email: to, status: "sent" };
        }).catch((err) => {
          console.error(`✗ Failed ${to}: ${err.message}`);
          return { email: to, status: "failed", error: err.message };
        })
      )
    );
    for (const r of batchResults) {
      results.push(r.value);
    }
    // 1s cooldown between batches to stay within Gmail rate limits
    if (i + BATCH_SIZE < recipients.length) {
      await new Promise((r) => setTimeout(r, 1000));
    }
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
