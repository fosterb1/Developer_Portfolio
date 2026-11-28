// Pure validation for anonymous, coarse-grained analytics fields.
const allowedDevice = new Set(["mobile", "tablet", "desktop", "unknown"]);
const allowedBrowser = new Set(["chrome", "safari", "firefox", "edge", "opera", "other", "unknown"]);
const allowedPath = /^\/$|^\/project\/[0-9]{1,12}$/;
const allowedSource = /^[a-z0-9.-]{1,120}$/i;
const allowedCampaign = /^[a-z0-9_-]{1,40}$/i;
const sessionPattern = /^[a-f0-9-]{36}$/;

function validateEvent(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const { sessionId, path, source, device } = body;
  if (typeof sessionId !== "string" || !sessionPattern.test(sessionId)) return null;
  if (typeof path !== "string" || !allowedPath.test(path)) return null;
  if (typeof source !== "string" || !allowedSource.test(source)) return null;
  if (!allowedDevice.has(device)) return null;
  const browser = body.browser === undefined ? "unknown" : body.browser;
  const campaign = body.campaign === undefined ? "none" : body.campaign;
  if (!allowedBrowser.has(browser)) return null;
  if (typeof campaign !== "string" || !allowedCampaign.test(campaign)) return null;
  return { sessionId, path, source, device, browser, campaign };
}

// Read coarse Vercel-derived routing metadata only. Never persist IPs or
// user-agent strings. An absent header becomes "Unknown".
function extractRegion(headers = {}) {
  const countryValue = headers["x-vercel-ip-country"];
  const regionValue = headers["x-vercel-ip-country-region"];
  const country = typeof countryValue === "string" && /^[A-Z]{2}$/.test(countryValue)
    ? countryValue : "ZZ";
  const region = country !== "ZZ" && typeof regionValue === "string" &&
    /^[A-Za-z0-9-]{1,12}$/.test(regionValue) ? regionValue.toUpperCase() : "Unknown";
  return { country, region };
}

module.exports = { validateEvent, extractRegion };
