const express = require("express");
const Teacher = require("../models/Teacher");
const Counter = require("../models/Counter");

const router = express.Router();
const parseId = (value) => /^\d+$/.test(value) && Number(value) > 0 && Number.isSafeInteger(Number(value)) ? Number(value) : null;

router.get("/", async (req, res) => {
  try { res.json(await Teacher.find().sort({ teacherId: 1 })); }
  catch (error) { console.error(error); res.status(500).json({ message: "Could not load teachers." }); }
});

router.get("/:id", async (req, res) => {
  const teacherId = parseId(req.params.id);
  if (!teacherId) return res.status(400).json({ message: "Invalid teacher ID." });
  try {
    const teacher = await Teacher.findOne({ teacherId });
    if (!teacher) return res.status(404).json({ message: "Teacher not found." });
    res.json(teacher);
  } catch (error) { console.error(error); res.status(500).json({ message: "Could not load teacher." }); }
});

router.post("/", async (req, res) => {
  const { name, email, subject, department } = req.body || {};
  if (![name, email, subject, department].every((value) => typeof value === "string" && value.trim())) {
    return res.status(400).json({ message: "Name, email, subject, and department are required." });
  }
  try {
    const teacherId = await Counter.findOneAndUpdate({ _id: "teacherId" }, { $inc: { sequence: 1 } }, { new: true, upsert: true }).then((counter) => counter.sequence);
    const teacher = await Teacher.create({ teacherId, name: name.trim(), email: email.trim().toLowerCase(), subject: subject.trim(), department: department.trim() });
    res.status(201).json({ message: "Teacher added successfully.", teacher });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "That teacher email is already in use." });
    console.error(error); res.status(400).json({ message: "Could not add teacher." });
  }
});

router.put("/:id", async (req, res) => {
  const teacherId = parseId(req.params.id);
  const { name, email, subject, department } = req.body || {};
  if (!teacherId) return res.status(400).json({ message: "Invalid teacher ID." });
  if (![name, email, subject, department].every((value) => typeof value === "string" && value.trim())) return res.status(400).json({ message: "Name, email, subject, and department are required." });
  try {
    const teacher = await Teacher.findOneAndUpdate({ teacherId }, { name: name.trim(), email: email.trim().toLowerCase(), subject: subject.trim(), department: department.trim() }, { new: true, runValidators: true });
    if (!teacher) return res.status(404).json({ message: "Teacher not found." });
    res.json({ message: "Teacher updated successfully.", teacher });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "That teacher email is already in use." });
    console.error(error); res.status(400).json({ message: "Could not update teacher." });
  }
});

router.delete("/:id", async (req, res) => {
  const teacherId = parseId(req.params.id);
  if (!teacherId) return res.status(400).json({ message: "Invalid teacher ID." });
  try {
    const teacher = await Teacher.findOneAndDelete({ teacherId });
    if (!teacher) return res.status(404).json({ message: "Teacher not found." });
    res.status(204).end();
  } catch (error) { console.error(error); res.status(500).json({ message: "Could not delete teacher." }); }
});

module.exports = router;
