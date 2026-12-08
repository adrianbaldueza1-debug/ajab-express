const express = require("express");
const crypto = require("crypto");
const { sign } = require("../middleware/auth");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");

const router = express.Router();
const models = { student: Student, teacher: Teacher };
function escapedEmail(email) {
  const safe = [...email.trim()].map((character) => "\\^$.*+?()[]{}|".includes(character) ? `\\${character}` : character).join("");
  return new RegExp(`^${safe}$`, "i");
}
const same = (left, right) => crypto.timingSafeEqual(
  crypto.createHash("sha256").update(left).digest(),
  crypto.createHash("sha256").update(right).digest()
);

function setLoginCookie(res, payload) {
  const token = sign({ ...payload, exp: Date.now() + 8 * 60 * 60 * 1000 });
  res.cookie("school_records_admin", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 });
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  return new Promise((resolve, reject) => crypto.scrypt(password, salt, 64, (error, key) => {
    if (error) return reject(error);
    resolve(`${salt}:${key.toString("hex")}`);
  }));
}

router.post("/login", async (req, res) => {
  const { role, username, email, password } = req.body || {};
  if (role === "admin") {
    const expectedUser = process.env.ADMIN_USERNAME || "admin";
    const expectedPassword = process.env.ADMIN_PASSWORD || "Admin123!";
    if (typeof username !== "string" || typeof password !== "string" || !same(username, expectedUser) || !same(password, expectedPassword)) {
      return res.status(401).json({ message: "Username or password is incorrect." });
    }
    setLoginCookie(res, { role: "admin", name: "Administrator" });
    return res.json({ message: "Signed in.", user: { role: "admin", name: "Administrator" } });
  }
  if (!models[role] || typeof email !== "string" || typeof password !== "string") return res.status(400).json({ message: "Choose a role and enter your email and password." });
  try {
    const account = await models[role].findOne({ email: escapedEmail(email) }).select("+passwordHash name");
    if (!account?.passwordHash) return res.status(401).json({ message: "Login not found. Create a login for an existing record first." });
    const [salt, savedHash] = account.passwordHash.split(":");
    const attempted = Buffer.from((await hashPassword(password, salt)).split(":")[1], "hex");
    const saved = Buffer.from(savedHash, "hex");
    if (saved.length !== attempted.length || !crypto.timingSafeEqual(saved, attempted)) return res.status(401).json({ message: "Email or password is incorrect." });
    setLoginCookie(res, { role, name: account.name });
    res.json({ message: "Signed in.", user: { role, name: account.name } });
  } catch (error) { console.error("Sign-in failed:", error); res.status(500).json({ message: "Could not sign in." }); }
});

router.post("/setup", async (req, res) => {
  const { role, email, password } = req.body || {};
  if (!models[role] || typeof email !== "string" || typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ message: "Choose Student or Teacher, enter the record email, and use a password with at least 8 characters." });
  }
  try {
    const account = await models[role].findOne({ email: escapedEmail(email) }).select("+passwordHash");
    if (!account) return res.status(404).json({ message: "No matching record. Ask the administrator to add it first." });
    if (account.passwordHash) return res.status(409).json({ message: "This record already has a login. Sign in instead." });
    account.passwordHash = await hashPassword(password);
    await account.save();
    res.status(201).json({ message: "Login created. You can now sign in." });
  } catch (error) { console.error("Account setup failed:", error); res.status(500).json({ message: "Could not create login." }); }
});

router.post("/logout", (req, res) => {
  res.clearCookie("school_records_admin", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  res.json({ message: "Signed out." });
});

module.exports = router;
