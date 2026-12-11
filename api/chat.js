const { handle } = require("../lib/chat");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    return res.status(200).json({ status: "ok", service: "sql-chatbot-u3" });
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = req.body || {};
    const result = handle({ message: body.message, reset: body.reset === true });
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ error: error.message || "No se pudo procesar la consulta" });
  }
};
