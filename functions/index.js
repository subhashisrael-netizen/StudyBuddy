const functions = require("firebase-functions");
const admin = require("firebase-admin");
const OpenAI = require("openai");
const { toFile } = require("openai/uploads");

admin.initializeApp();

function getClient() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new functions.https.HttpsError(
      "failed-precondition",
      "OpenAI API key not configured. Set OPENAI_API_KEY in Firebase Functions."
    );
  }
  return new OpenAI({ apiKey: key });
}

exports.generateStudyTool = functions.region("us-central1").https.onCall(async (data) => {
  const tool = data.tool || "Summary";
  const title = data.title || "Study Material";
  const text = (data.text || "").slice(0, 12000);
  if (!text) throw new functions.https.HttpsError("invalid-argument", "text required");

  const client = getClient();
  const system = "You are a study assistant. Produce concise, student-friendly outputs. Use plain text.";
  const user = `Tool: ${tool}\nTitle: ${title}\n\nMaterial:\n${text}\n\nOutput format rules:\n- Keep it concise and clear.\n- Use short headings if helpful.\n- No markdown tables.\n- For Flashcards: return Q: / A: pairs.\n- For Mind Map: return an outline with indentation.\n- For Video Slides: return slide titles with 2-4 bullets.`;

  const resp = await client.responses.create({
    model: "gpt-4o-mini",
    input: [
      { role: "system", content: system },
      { role: "user", content: user }
    ]
  });

  const content = (resp.output_text || "").trim();
  let audio = null;

  if (tool === "Audio Notes" && content) {
    const tts = await client.audio.speech.create({
      model: "gpt-4o-mini-tts",
      voice: "alloy",
      input: content.slice(0, 3800)
    });
    const buf = Buffer.from(await tts.arrayBuffer());
    audio = `data:audio/mpeg;base64,${buf.toString("base64")}`;
  }

  return { content, audio };
});

exports.transcribeViva = functions.region("us-central1").https.onCall(async (data) => {
  const audio = data.audio;
  const mimeType = data.mimeType || "audio/webm";
  if (!audio) throw new functions.https.HttpsError("invalid-argument", "audio required");

  const client = getClient();
  const buffer = Buffer.from(audio, "base64");
  const file = await toFile(buffer, "viva.webm", { type: mimeType });

  const result = await client.audio.transcriptions.create({
    model: "gpt-4o-mini-transcribe",
    file
  });

  return { text: result.text || "" };
});
