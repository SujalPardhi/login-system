const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");
const multer = require("multer");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const postRoutes = require("./routes/postRoutes");

const app = express();
const PORT = process.env.PORT || 8000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(cookieParser());

app.use("/", authRoutes);
app.use("/", postRoutes);

app.use((req, res) => {
    res.status(404).send("Page Not Found");
});

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).send(`Upload error: ${err.message}`);
    }
    if (err.message === "Only image files are allowed") {
        return res.status(400).send(err.message);
    }
    console.error(err);
    return res.status(500).send("Internal Server Error");
});

async function startServer() {
    try {
        await connectDB();
    } catch (err) {
        console.error("Failed to connect to MongoDB. Server not started.");
        process.exit(1);
    }

    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

if (require.main === module) {
    startServer();
}

module.exports = app;
