const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "shhhh";

function isLoggedIn(req, res, next) {
    const token = req.cookies && req.cookies.token;
    if (!token) {
        return res.redirect("/login");
    }

    try {
        const data = jwt.verify(token, JWT_SECRET);
        req.user = data;
        return next();
    } catch (err) {
        res.clearCookie("token");
        return res.redirect("/login");
    }
}

module.exports = { isLoggedIn, JWT_SECRET };
