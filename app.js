// const express = require("express");

// const app = express();

// app.use(express.json());

// let students = [
//     {
//         id: 1,
//         name: "Adrian Baldueza",
//         course: "BSIT"
//     },
//     {
//         id: 2,
//         name: "Jessa Delos Santos",
//         course: "BSCS"
//     }
// ];

// let nextId = 3;

// app.get("/api/students", (req, res) => {
//     res.status(200).json(students)
// });

// app.get("/api/students/:id", (req, res) => {
//     const id = Number(req.params.id);

//     if(!Number.isInteger(id) || id<=0) {
//         return res.status(400).json({
//             message: "Invalid Student ID"
//         });
//     }

//     const student = students.find(s=>s.id===id);
//     if(!student) {
//         return res.status(404).json({
//             message: "Student Not Found!"
//         });
//     }
//     res.status(200).json(student);

    
// });

// app.get("/home", (req, res) => {
//     res.send("Welcome to my Page!");
// });

// app.post("/api/students", (req, res) => {
//     const {name, course} = req.body;

//     if(
//         typeof name !== "string" ||
//         !name.trim() ||
//         typeof course !== "string" ||
//         !course.trim()
//     ){
//         return res.status(400).json({
//             message: "Name and course are required!"
//         });
//     }

//     const newStudent = {
//         id: nextId++,
//         name: name.trim(),
//         course: course.trim()
//     };

//     students.push(newStudent);

//     res.status(201).json({
//         message: "Student created successfully!",
//         student: newStudent
//     });
// });

// app.put("/api/students/:id", (req, res) => {
//     const id = Number(req.params.id);

//     if(!Number.isInteger(id) || id<=0){
//         return res.status(400).json({
//             message: "Invalid Student ID"
//         });
//     }

//     const {name, course} = req.body;

//     if(
//         typeof name !== "string" ||
//         !name.trim() ||
//         typeof course !== "string" ||
//         !course.trim()
//     ){
//         return res.status(400).json({
//             message: "Name and course are required!"
//         });
//     }

//     const index = students.findIndex(s => s.id === id);

//     if(index === -1){
//         return res.status(404).json({
//             message: "Student Not Found!"
//         });
//     }

//     students[index] = {
//         id,
//         name: name.trim(),
//         course: course.trim()
//     };

//     res.status(200).json({
//         message: "Student updated successfully!",
//         student: students[index]
//     })
// });

// app.delete("/api/students/:id", (req, res) => {
//     const id = Number(req.params.id);

//     if(!Number.isInteger(id) || id<=0){
//         return res.status(400).json({
//             message: "Invalid Student ID"
//         });
//     }

//     const index = students.findIndex(s => s.id === id);

//     if(index === -1){
//         return res.status(404).json({
//             message: "Student Not Found!"
//         });
//     }

//     students.splice(index,1);
//     res.status(204).end();
// });

// app.use((req, res) => {
//     res.status(404).json({
//         message: "Endpoint Not Found!"
//     });
// });

// app.listen(3000, () => {
//     console.log("Student API is running on http://localhost:3000");
// });







const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const studentRoutes = require("./routes/StudentRoutes");
const teacherRoutes = require("./routes/TeacherRoutes");
const authRoutes = require("./routes/AuthRoutes");
const Student = require("./models/Student");
const Teacher = require("./models/Teacher");
const Counter = require("./models/Counter");
const { requireAdmin } = require("./middleware/auth");

try {
  process.loadEnvFile();
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;

if (process.env.NODE_ENV === "production" && (!process.env.AUTH_SECRET || !process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD)) {
  throw new Error("Set AUTH_SECRET, ADMIN_USERNAME, and ADMIN_PASSWORD in production.");
}

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/api/auth", authRoutes);

app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});

app.get("/home", (req, res) => {
  res.send("Welcome");
});

app.get("/health", (req, res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ status: mongoose.connection.readyState === 1 ? "ok" : "database unavailable" }));
app.use("/api/students", requireAdmin, studentRoutes);
app.use("/api/teachers", requireAdmin, teacherRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Unknown endpoint" });
});

async function startServer() {
  try {
    const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/StudentDb";
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB");
    await Teacher.init();

    const studentsWithoutNumericId = await Student.find({ studentId: { $exists: false } }).sort({ _id: 1 });
    const highestStudent = await Student.findOne({ studentId: { $exists: true } }).sort({ studentId: -1 });
    let nextId = highestStudent?.studentId || 0;
    for (const student of studentsWithoutNumericId) {
      student.studentId = ++nextId;
      await student.save();
    }
    await Counter.updateOne(
      { _id: "studentId" },
      { $max: { sequence: nextId } },
      { upsert: true }
    );

    const highestTeacher = await Teacher.findOne({ teacherId: { $exists: true } }).sort({ teacherId: -1 }).select({ teacherId: 1 }).lean();
    await Counter.updateOne({ _id: "teacherId" }, { $max: { sequence: highestTeacher?.teacherId || 0 } }, { upsert: true });

    app.listen(PORT, () => {
      console.log(`Server is listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exitCode = 1;
  }
}

startServer();
