const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
  {
    teacherId: { type: Number, required: true, unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, select: false },
    subject: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
  },
  { collection: "teacher", toJSON: { transform(_doc, record) { delete record._id; delete record.__v; delete record.passwordHash; return record; } } }
);

module.exports = mongoose.model("Teacher", teacherSchema);
