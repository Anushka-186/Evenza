const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const http = require("http");
const { Server } = require("socket.io");

const User = require("./models/user");
const Event = require("./models/event");

const app = express();

/*  CREATE SERVER FOR SOCKET.IO */
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*"
  }
});

/*EJS  */
app.set("view engine", "ejs");
app.set("views", __dirname + "/views");

/*  MIDDLEWARE 3rd */
app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use(morgan("dev"));

/* GLOBAL MIDDLEWARE */
app.use((req, res, next) => {
  console.log("📌 Global Middleware Running");
  console.log("URL:", req.url);
  console.log("Method:", req.method);
  next();
});

/*  SOCKET CONNECTION  */
io.on("connection", (socket) => {
  console.log("⚡ User connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.id);
  });
});

/*  DATABASE  */
mongoose.connect("mongodb://127.0.0.1:27017/evenza")
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log("MongoDB Error:", err));

/*  HOME (EJS)  */
app.get("/", (req, res) => {
  res.render("index", {
    message: "Welcome to Evenza "
  });
});

/*  REGISTER */
app.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "User already exists"
      });
    }

    const newUser = new User({ name, email, password, role });
    await newUser.save();

    console.log("User Registered:", email);

    res.json({
      message: "Registration successful"
    });

  } catch (error) {
    next(error);
  }
});

/*  LOGIN  */
app.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password required"
      });
    }

    const user = await User.findOne({ email, password });

    if (user) {
      console.log("Login Success:", email);

      res.cookie("user", email, { httpOnly: true });

      return res.json({
        success: true,
        message: "Login successful"
      });
    }

    res.status(401).json({
      success: false,
      message: "Invalid credentials"
    });

  } catch (error) {
    next(error);
  }
});

/*  ROUTER MIDDLEWARE  */
function eventMiddleware(req, res, next) {
  console.log("🎯 Event Middleware Triggered");
  next();
}

/*  CREATE EVENT  */
app.post("/events", eventMiddleware, async (req, res, next) => {
  try {
    const { name, date, venue, description, createdBy } = req.body;

    if (!name || !date || !venue) {
      return res.status(400).json({
        message: "All required fields must be filled"
      });
    }

    if (!createdBy) {
      return res.status(400).json({
        message: "User not logged in"
      });
    }

    const user = await User.findOne({ email: createdBy });

    if (!user) {
      return res.status(400).json({
        message: "User not found"
      });
    }

    const newEvent = new Event({
      name,
      date,
      venue,
      description,
      createdBy: user._id
    });

    await newEvent.save();

    console.log("Event Created by:", user.email);

    /*  REAL-TIME EMIT */
    io.emit("newEvent", newEvent);

    res.json({
      message: "Event created successfully"
    });

  } catch (error) {
    next(error);
  }
});

/*  GET USERS  */
app.get("/users", async (req, res, next) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (error) {
    next(error);
  }
});

/*  GET EVENTS */
app.get("/my-events", eventMiddleware, async (req, res, next) => {
  try {
    const events = await Event.find()
      .populate("createdBy", "name email");

    res.json(events);

  } catch (error) {
    next(error);
  }
});

/*  BLOCKING */
app.get("/blocking", (req, res) => {
  for (let i = 0; i < 1e9; i++) {}
  res.send("Blocking Task Finished");
});

/*  NON-BLOCKING*/
app.get("/nonblocking", (req, res) => {
  setTimeout(() => {
    res.send("Non Blocking Task Finished");
  }, 3000);
});

/* ERROR HANDLER */
app.use((err, req, res, next) => {
  console.log("❌ Error Middleware Activated");
  console.error(err.stack);

  res.status(500).json({
    message: "Something went wrong!"
  });
});

/*  SERVER  */
server.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});