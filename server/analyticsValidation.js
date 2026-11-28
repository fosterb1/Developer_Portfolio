// Pure analytics validation: safe to test without a database or API server.
const allowedDevice = new Set(["mobile", "tablet", "desktop", "unknown"]);
const allowedPath = /^\/$|^\/project\/[0-9]{1,12}$/;
const allowedSource = /^[a-z0-9.-]{1,120}$/i;
const sessionPattern = /^[a-f0-9-]{36}$/;

function validateEvent(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const { sessionId, path, source, device } = body;
  if (typeof sessionId !== "string" || !sessionPattern.test(sessionId)) return null;
  if (typeof path !== "string" || !allowedPath.test(path)) return null;
  if (typeof source !== "string" || !allowedSource.test(source)) return null;
  if (!allowedDevice.has(device)) return null;
  return { sessionId, path, source, device };
}

module.exports = { validateEvent };
