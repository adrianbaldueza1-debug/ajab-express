const crypto = require("crypto");

function getSecret() {
  return process.env.AUTH_SECRET || "local-only-change-this-secret";
}

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verify(token) {
  if (typeof token !== "string") return false;
  const [body, signature] = token.split(".");
  if (!body || !signature) return false;
  const expected = crypto.createHmac("sha256", getSecret()).update(body).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return false;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    return payload.exp > Date.now() ? payload : null;
  }
  catch { return false; }
}

function requireAdmin(req, res, next) {
  const token = req.headers.cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith("school_records_admin="))?.slice("school_records_admin=".length);
  const user = verify(token);
  if (!user) return res.status(401).json({ message: "Please sign in to continue." });
  req.user = user;
  next();
}

module.exports = { sign, requireAdmin };
