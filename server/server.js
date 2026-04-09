import "dotenv/config";
import express from "express";
import cors from "cors";
import crypto from "crypto";
import mailjet from "node-mailjet";
import OpenAI from "openai";
import { toFile } from "openai/uploads";

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: "25mb" }));
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

const PORT = process.env.PORT || 8787;
const OTP_TTL_MS = 5 * 60 * 1000;

const mailjetClient = mailjet.apiConnect(
  process.env.MAILJET_API_KEY || "",
  process.env.MAILJET_API_SECRET || ""
);

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || "" });
const OPENROUTER_BASE_URL = process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";

const otpStore = new Map();

function ensureEnv() {
  const missing = [];
  if (!process.env.MAILJET_API_KEY) missing.push("MAILJET_API_KEY");
  if (!process.env.MAILJET_API_SECRET) missing.push("MAILJET_API_SECRET");
  if (!process.env.MAILJET_FROM_EMAIL) missing.push("MAILJET_FROM_EMAIL");
  if (missing.length) {
    const msg = `Missing env: ${missing.join(", ")}`;
    throw new Error(msg);
  }
}

function ensureOpenRouter() {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("Missing env: OPENROUTER_API_KEY");
  }
}

function ensureOpenAI() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("Missing env: OPENAI_API_KEY");
  }
}

function generateOtp() {
  return String(crypto.randomInt(1000, 10000));
}

async function sendOtpEmail(email, code) {
  const fromEmail = process.env.MAILJET_FROM_EMAIL;
  const fromName = process.env.MAILJET_FROM_NAME || "StudyBuddy";
  await mailjetClient.post("send", { version: "v3.1" }).request({
    Messages: [
      {
        From: { Email: fromEmail, Name: fromName },
        To: [{ Email: email }],
        Subject: "StudyBuddy OTP Verification",
        TextPart: `Your StudyBuddy OTP is ${code}. It expires in 5 minutes.`,
        HTMLPart: `<p>Your StudyBuddy OTP is <strong>${code}</strong>.</p><p>It expires in 5 minutes.</p>`
      }
    ]
  });
}

app.post("/api/send-otp", async (req, res) => {
  try {
    ensureEnv();
    const email = String(req.body.email || "").toLowerCase();
    if (!email || !email.includes("@")) return res.status(400).json({ ok: false, error: "Invalid email" });
    const code = generateOtp();
    otpStore.set(email, { code, expiresAt: Date.now() + OTP_TTL_MS });
    await sendOtpEmail(email, code);
    console.log(`OTP sent to ${email}`);
    res.json({ ok: true });
  } catch (err) {
    const detail = err?.response?.text || err?.message || "Unknown error";
    console.error("OTP send failed:", detail);
    res.status(500).json({ ok: false, error: detail });
  }
});

app.post("/api/verify-otp", (req, res) => {
  const email = String(req.body.email || "").toLowerCase();
  const code = String(req.body.code || "").trim();
  const record = otpStore.get(email);
  if (!record) return res.status(400).json({ ok: false });
  if (Date.now() > record.expiresAt) {
    otpStore.delete(email);
    return res.status(400).json({ ok: false });
  }
  if (record.code !== code) return res.status(400).json({ ok: false });
  otpStore.delete(email);
  res.json({ ok: true, token: crypto.randomUUID() });
});

app.post("/api/study-tool", async (req, res) => {
  try {
    ensureOpenRouter();
    const tool = req.body.tool || "Summary";
    const title = req.body.title || "Study Material";
    const text = (req.body.text || "").slice(0, 12000);
    if (!text) return res.status(400).json({ error: "text required" });

    const system = "You are a study assistant. Produce concise, student-friendly outputs. Use plain text.";
    const user = `Tool: ${tool}\nTitle: ${title}\n\nMaterial:\n${text}\n\nOutput rules:\n- Keep it concise.\n- Use short headings if helpful.\n- No markdown tables.\n- For Flashcards: return Q: / A: pairs.\n- For Mind Map: return an outline with indentation.\n- For Video Slides: return slide titles with 2-4 bullets.`;

    const headers = {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json"
    };
    if (process.env.OPENROUTER_APP_URL) headers["HTTP-Referer"] = process.env.OPENROUTER_APP_URL;
    if (process.env.OPENROUTER_APP_NAME) headers["X-Title"] = process.env.OPENROUTER_APP_NAME;

    const resp = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user }
        ],
        temperature: 0.4,
        max_tokens: 700
      })
    });

    const data = await resp.json();
    if (!resp.ok) {
      const msg = data?.error?.message || data?.message || "OpenRouter error";
      return res.status(500).json({ error: msg });
    }

    const content = (data?.choices?.[0]?.message?.content || "").trim();
    res.json({ content, audio: null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/transcribe", async (req, res) => {
  try {
    ensureOpenAI();
    const audioBase64 = req.body.audioBase64;
    const mimeType = req.body.mimeType || "audio/webm";
    if (!audioBase64) return res.status(400).json({ error: "audio required" });
    const buffer = Buffer.from(audioBase64, "base64");
    const file = await toFile(buffer, "viva.webm", { type: mimeType });
    const result = await openai.audio.transcriptions.create({
      model: "gpt-4o-mini-transcribe",
      file
    });
    res.json({ text: result.text || "" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/health", (req, res) => res.json({ ok: true }));
app.get("/", (req, res) => {
  res.type("text/plain").send("StudyBuddy API running. Open the UI at http://localhost:5173/index.html");
});

app.listen(PORT, () => {
  console.log(`StudyBuddy API running on http://localhost:${PORT}`);
});
