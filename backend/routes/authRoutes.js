const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const userModel = require("../models/user");
const { JWT_SECRET } = require("../middleware/auth");

const router = express.Router();

function setAuthCookie(res, user) {
    const token = jwt.sign(
        { email: user.email, userid: user._id.toString() },
        JWT_SECRET,
        { expiresIn: "7d" }
    );
    res.cookie("token", token, { httpOnly: true });
}

router.get("/", (req, res) => {
    res.render("index");
});

router.post("/register", async (req, res) => {
    const { email, password, username, name, age } = req.body || {};

    if (!email || !password || !username || !name) {
        return res.status(400).send("All required fields (name, username, email, password) must be provided.");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await userModel.findOne({ email: normalizedEmail });
    if (existingUser) {
        return res.status(409).send("User Already Registered");
    }

    const parsedAge = age !== undefined && age !== "" ? Number(age) : undefined;
    if (parsedAge !== undefined && (Number.isNaN(parsedAge) || parsedAge < 0)) {
        return res.status(400).send("Invalid age value.");
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    await userModel.create({
        username: username.trim(),
        email: normalizedEmail,
        age: parsedAge,
        name: name.trim(),
        password: hash,
    });

    return res.redirect("/login?registered=1");
});

router.get("/login", (req, res) => {
    res.render("login", { registered: req.query.registered === "1" });
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
        return res.status(400).send("Email and password are required.");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await userModel.findOne({ email: normalizedEmail });
    if (!user) {
        return res.status(401).send("User Not Registered");
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        return res.redirect("/login");
    }

    setAuthCookie(res, user);
    return res.redirect("/profile");
});

router.get("/logout", (req, res) => {
    res.clearCookie("token");
    res.redirect("/login");
});

module.exports = router;
