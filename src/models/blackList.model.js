const mongoose = require("mongoose")


const tokenBlacklistSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [true, "token is required"],
        unique: [true, "token must be unique"]
    },
    
}, {
    timestamps: true
})

tokenBlacklistSchema.index({ createdAt: 1 }), {
    expireAfterSeconds: 60 * 60 * 24 // 1 day
}

const tokenBlackListModel = mongoose.model("TokenBlacklist", tokenBlacklistSchema);

module.exports = tokenBlackListModel;
   