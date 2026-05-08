const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
name: { type: String, required: true },
date: String,
venue: String,
description: String,

/* LINK USER */
createdBy: {
type: mongoose.Schema.Types.ObjectId,
ref: "User"
}

}, { timestamps: true });

module.exports = mongoose.model("Event", eventSchema);