const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    studentId: { type: Number, required: true, unique: true, sparse: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    course: { type: String, required: true },
    yearLevel: { type: Number, required: true },
  },
  {
    collection: "student",
    toJSON: {
      transform(_document, record) {
        delete record._id;
        delete record.__v;
        delete record.passwordHash;
        return record;
      },
    },
  }
);

module.exports = mongoose.model("Student", studentSchema);
