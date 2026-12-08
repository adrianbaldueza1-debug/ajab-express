const express = require("express");
const Student = require("../models/Student");
const Counter = require("../models/Counter");

const router = express.Router();

function parseStudentId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

async function nextStudentId() {
  const counter = await Counter.findOneAndUpdate(
    { _id: "studentId" },
    { $inc: { sequence: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return counter.sequence;
}

// READ (all rows):
router.get("/", async (req, res) => {
  try {
    const students = await Student.find();
    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({ message: "Error retrieving students", error: error.message });
  }
});

// READ (specific row):
router.get("/:id", async (req, res) => {
  const studentId = parseStudentId(req.params.id);
  if (studentId === null) {
    return res.status(400).json({ message: "Invalid student ID" });
  }

  try {
    const student = await Student.findOne({ studentId });
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    res.status(200).json(student);
  } catch (error) {
    res.status(500).json({ message: "Error retrieving student", error: error.message });
  }
});

// CREATE:
router.post("/", async (req, res) => {
  try {
    const { name, email, course, yearLevel } = req.body;
    if (
      typeof name !== "string" || !name.trim() ||
      typeof email !== "string" || !email.trim() ||
      typeof course !== "string" || !course.trim() ||
      !Number.isInteger(yearLevel) || yearLevel < 1
    ) {
      return res.status(400).json({
        message: "Name, email, course, and a valid yearLevel are required.",
      });
    }
    const existingEmail = await Student.exists({ email: email.trim() });
    if (existingEmail) {
      return res.status(409).json({ message: "May student na gumagamit na ng email na ito." });
    }
    const studentId = await nextStudentId();
    const student = await Student.create({
      studentId, name: name.trim(), email: email.trim(), course: course.trim(), yearLevel,
    });
    res.status(201).json({ message: "Student added successfully", student });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      return res.status(409).json({ message: "May student na gumagamit na ng email na ito." });
    }
    res.status(400).json({ message: "Error adding student", error: error.message });
  }
});

// UPDATE:
router.put("/:id", async (req, res) => {
  const studentId = parseStudentId(req.params.id);
  if (studentId === null) {
    return res.status(400).json({ message: "Invalid student ID" });
  }

  const { name, email, course, yearLevel } = req.body;
  if (
    typeof name !== "string" || !name.trim() ||
    typeof email !== "string" || !email.trim() ||
    typeof course !== "string" || !course.trim() ||
    !Number.isInteger(yearLevel) || yearLevel < 1
  ) {
    return res.status(400).json({
      message: "Name, email, course, and a valid yearLevel are required.",
    });
  }

  try {
    const existingEmail = await Student.exists({ email: email.trim(), studentId: { $ne: studentId } });
    if (existingEmail) {
      return res.status(409).json({ message: "May ibang student na gumagamit na ng email na ito." });
    }
  } catch (error) {
    return res.status(500).json({ message: "Error checking student email", error: error.message });
  }

  try {
    const student = await Student.findOneAndUpdate(
      { studentId },
      {
        name: name.trim(),
        email: email.trim(),
        course: course.trim(),
        yearLevel,
      },
      { new: true, runValidators: true }
    );
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    res.status(200).json({ message: "Student updated successfully", student });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      return res.status(409).json({ message: "May ibang student na gumagamit na ng email na ito." });
    }
    res.status(400).json({ message: "Error updating student", error: error.message });
  }
});

// DELETE:
router.delete("/:id", async (req, res) => {
  const studentId = parseStudentId(req.params.id);
  if (studentId === null) {
    return res.status(400).json({ message: "Invalid student ID" });
  }

  try {
    const student = await Student.findOneAndDelete({ studentId });
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ message: "Error deleting student", error: error.message });
  }
});

module.exports = router;
