const mongoose = require("mongoose");

const postSchema = new mongoose.Schema({
    userId: String,
    content: String,
    createdAt: {
        type: Date,
        default: Date.now
    },
    likes: [String],
    comments: [
        {
            userId: String,
            text: String
        }
    ]
});

module.exports = mongoose.model("Post", postSchema);