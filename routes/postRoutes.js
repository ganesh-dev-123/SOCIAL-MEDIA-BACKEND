const express = require("express");
const router = express.Router();
const Post = require("../models/Post");

// Create Post
router.post("/create", async (req, res) => {
    const post = new Post(req.body);
    await post.save();
    res.send("Post Created");
});

// Get Posts
router.get("/", async (req, res) => {
    const posts = await Post.find().sort({ createdAt: -1 });
    res.json(posts);
});

// Like
router.post("/like/:id", async (req, res) => {
    const post = await Post.findById(req.params.id);
    post.likes.push(req.body.userId);
    await post.save();
    res.send("Liked");
});

// Comment
router.post("/comment/:id", async (req, res) => {
    const post = await Post.findById(req.params.id);

    post.comments.push({
        userId: req.body.userId,
        text: req.body.text
    });

    await post.save();
    res.send("Comment added");
});

module.exports = router;