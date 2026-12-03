const express = require("express");
const mongoose = require("mongoose");
const userModel = require("../models/user");
const postModel = require("../models/post");
const upload = require("../config/multerconfig");
const { isLoggedIn } = require("../middleware/auth");

const router = express.Router();

/**
 * Loads a post by ID and verifies it exists; returns null if invalid ID or missing.
 */
async function findValidPost(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return null;
    }
    return postModel.findById(id);
}

router.get("/profile", isLoggedIn, async (req, res) => {
    const user = await userModel.findOne({ email: req.user.email }).populate("posts");
    if (!user) {
        res.clearCookie("token");
        return res.redirect("/login");
    }
    user.posts = user.posts.filter(Boolean);
    return res.render("profile", { user });
});

router.post("/post", isLoggedIn, async (req, res) => {
    const content = req.body?.content?.trim();
    if (!content) {
        return res.redirect("/profile");
    }

    const user = await userModel.findById(req.user.userid);
    if (!user) {
        res.clearCookie("token");
        return res.redirect("/login");
    }

    const post = await postModel.create({
        user: user._id,
        content,
    });

    user.posts.push(post._id);
    await user.save();
    return res.redirect("/profile");
});

router.get("/like/:id", isLoggedIn, async (req, res) => {
    const post = await findValidPost(req.params.id);
    if (!post) {
        return res.redirect("/profile");
    }

    const userId = req.user.userid;
    const alreadyLiked = post.likes.some((id) => id.toString() === userId);
    if (alreadyLiked) {
        post.likes = post.likes.filter((id) => id.toString() !== userId);
    } else {
        post.likes.push(userId);
    }

    await post.save();
    return res.redirect("/profile");
});

router.get("/edit/:id", isLoggedIn, async (req, res) => {
    const post = await findValidPost(req.params.id);
    if (!post) {
        return res.redirect("/profile");
    }
    if (post.user.toString() !== req.user.userid) {
        return res.status(403).send("Unauthorized");
    }
    return res.render("edit", { post });
});

router.post("/update/:id", isLoggedIn, async (req, res) => {
    const post = await findValidPost(req.params.id);
    if (!post) {
        return res.redirect("/profile");
    }
    if (post.user.toString() !== req.user.userid) {
        return res.status(403).send("Unauthorized");
    }

    const content = req.body?.content?.trim();
    if (!content) {
        return res.redirect(`/edit/${post._id}`);
    }

    post.content = content;
    await post.save();
    return res.redirect("/profile");
});

router.get("/delete/:id", isLoggedIn, async (req, res) => {
    const post = await findValidPost(req.params.id);
    if (!post) {
        return res.redirect("/profile");
    }
    if (post.user.toString() !== req.user.userid) {
        return res.status(403).send("Unauthorized");
    }

    await postModel.findByIdAndDelete(post._id);
    await userModel.findByIdAndUpdate(req.user.userid, {
        $pull: { posts: post._id },
    });

    return res.redirect("/profile");
});

router.get("/profile/upload", isLoggedIn, (req, res) => {
    res.render("profileupload");
});

router.post("/upload", isLoggedIn, upload.single("image"), async (req, res) => {
    if (!req.file) {
        return res.status(400).send("Please select an image file to upload.");
    }

    const user = await userModel.findById(req.user.userid);
    if (!user) {
        res.clearCookie("token");
        return res.redirect("/login");
    }

    user.profilepic = req.file.filename;
    await user.save();
    return res.redirect("/profile");
});

module.exports = router;
