const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const axios = require("axios");

const app = express();
app.use(express.json());
app.use(cors());

// 🔑 API KEYS
const GNEWS_KEY = "a50ce4c9f09cdef07759587997efe9c2";
const NEWSAPI_KEY = "ea2659794d004015b834c7c3f6936500";

// 👉 MongoDB
mongoose.connect("mongodb://127.0.0.1:27017/socialnews")
    .then(() => console.log("MongoDB Connected"))
    .catch(err => console.log(err));

// 👉 Routes
const userRoutes = require("./routes/userRoutes");
const postRoutes = require("./routes/postRoutes");

app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);

// 📰 👉 GET NEWS (WITH FALLBACK)
app.get("/news", async (req, res) => {
    try {
        let news = [];

        try {
            // 👉 Try GNews first
            const gnewsRes = await axios.get(
                `https://gnews.io/api/v4/top-headlines?country=in&apikey=${GNEWS_KEY}`
            );

            news = gnewsRes.data.articles.map(n => ({
                title: n.title,
                description: n.description,
                url: n.url,
                image: n.image,
                publishedAt: n.publishedAt
            }));

            console.log("Using GNews ✅");

        } catch (gErr) {
            console.log("GNews failed ❌, switching to NewsAPI...");

            // 👉 Fallback to NewsAPI
            const newsApiRes = await axios.get(
                `https://newsapi.org/v2/top-headlines?country=us&apiKey=${NEWSAPI_KEY}`
            );

            news = newsApiRes.data.articles.map(n => ({
                title: n.title,
                description: n.description,
                url: n.url,
                image: n.urlToImage,
                publishedAt: n.publishedAt
            }));

            console.log("Using NewsAPI ✅");
        }

        res.json(news);

    } catch (error) {
        console.log("NEWS ERROR:", error.message);
        res.status(500).send("Error fetching news");
    }
});

// 🔍 👉 SEARCH NEWS (WITH FALLBACK)
app.get("/search", async (req, res) => {
    try {
        const query = req.query.q;

        if (!query) {
            return res.status(400).send("Use ?q=keyword");
        }

        let news = [];

        try {
            // 👉 GNews search
            const gnewsRes = await axios.get(
                `https://gnews.io/api/v4/search?q=${query}&country=in&apikey=${GNEWS_KEY}`
            );

            news = gnewsRes.data.articles.map(n => ({
                title: n.title,
                description: n.description,
                url: n.url,
                image: n.image
            }));

        } catch (gErr) {
            console.log("GNews search failed, using NewsAPI...");

            // 👉 NewsAPI search
            const newsApiRes = await axios.get(
                `https://newsapi.org/v2/everything?q=${query}&apiKey=${NEWSAPI_KEY}`
            );

            news = newsApiRes.data.articles.map(n => ({
                title: n.title,
                description: n.description,
                url: n.url,
                image: n.urlToImage
            }));
        }

        res.json(news);

    } catch (error) {
        console.log("SEARCH ERROR:", error.message);
        res.status(500).send("Error searching news");
    }
});

// 🔥 👉 COMBINED FEED (POST + NEWS)
app.get("/api/feed", async (req, res) => {
    try {
        const Post = require("./models/Post");

        const posts = await Post.find().sort({ createdAt: -1 });

        const formattedPosts = posts.map(p => ({
            type: "post",
            content: p.content,
            userId: p.userId,
            likes: p.likes.length,
            comments: p.comments.length,
            createdAt: p.createdAt
        }));

        // 👉 Get news (reuse logic)
        const newsRes = await axios.get(
            `https://gnews.io/api/v4/top-headlines?country=in&apikey=${GNEWS_KEY}`
        );

        const news = newsRes.data.articles.map(n => ({
            type: "news",
            title: n.title,
            description: n.description,
            url: n.url,
            image: n.image,
            createdAt: n.publishedAt
        }));

        const combined = [...formattedPosts, ...news]
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        res.json(combined);

    } catch (error) {
        console.log("FEED ERROR:", error.message);
        res.status(500).send("Error fetching feed");
    }
});
app.listen(5000, () => {
    console.log("Server running on port 5000");
});