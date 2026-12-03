const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/studentportal";
const JWT_SECRET = process.env.JWT_SECRET || "student-portal-demo-secret";

const COURSES = [
  { id: "C101", name: "Java Programming", credits: 4 },
  { id: "C102", name: "Web Development", credits: 3 },
  { id: "C103", name: "Database Systems", credits: 4 },
  { id: "C104", name: "Software Testing", credits: 3 }
];

const userSchema = new mongoose.Schema({
  fullName: String,
  email: { type: String, unique: true },
  username: { type: String, unique: true },
  password: String,
  courses: [String]
});
const User = mongoose.model("User", userSchema);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  try {
    req.userId = jwt.verify(token, JWT_SECRET).id;
    next();
  } catch (e) {
    res.status(401).json({ message: "Unauthorized" });
  }
}

app.post("/api/register", async (req, res) => {
  const { fullName, email, username, password } = req.body;
  if (!fullName || !email || !username || !password)
    return res.status(400).json({ message: "All fields are required" });
  if (!/^\S+@\S+\.\S+$/.test(email))
    return res.status(400).json({ message: "Invalid email address" });
  if (password.length < 5)
    return res.status(400).json({ message: "Password must be at least 5 characters" });
  const exists = await User.findOne({ $or: [{ email }, { username }] });
  if (exists) return res.status(409).json({ message: "Username or email already exists" });
  await User.create({ fullName, email, username, password: await bcrypt.hash(password, 8), courses: [] });
  res.status(201).json({ message: "Registration successful" });
});

app.post("/api/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ message: "Please enter username and password" });
  const user = await User.findOne({ $or: [{ username }, { email: username }] });
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ message: "Invalid username or password" });
  const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: "2h" });
  res.json({ message: "Login Successful", token });
});

app.get("/api/me", auth, async (req, res) => {
  const u = await User.findById(req.userId);
  if (!u) return res.status(401).json({ message: "Unauthorized" });
  res.json({ fullName: u.fullName, email: u.email, username: u.username, courses: u.courses });
});

app.get("/api/courses", auth, (req, res) => res.json(COURSES));

app.post("/api/enroll", auth, async (req, res) => {
  const { courseId } = req.body;
  if (!COURSES.find(c => c.id === courseId)) return res.status(400).json({ message: "Invalid course" });
  await User.updateOne({ _id: req.userId }, { $addToSet: { courses: courseId } });
  res.json({ message: "Enrolled successfully" });
});

app.post("/api/drop", auth, async (req, res) => {
  await User.updateOne({ _id: req.userId }, { $pull: { courses: req.body.courseId } });
  res.json({ message: "Course dropped" });
});

mongoose.connect(MONGO_URI).then(async () => {
  if (!(await User.findOne({ username: "student" }))) {
    await User.create({
      fullName: "Demo Student", email: "student@example.com",
      username: "student", password: await bcrypt.hash("12345", 8), courses: []
    });
    console.log("Demo user created: student / 12345");
  }
  app.listen(PORT, () => console.log("Student Portal running at http://localhost:" + PORT));
}).catch(err => {
  console.error("MongoDB connection failed. Is MongoDB running?", err.message);
  process.exit(1);
});
