const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema(
  {
    roomNumber: {
      type: String,
      unique: true,
      trim: true,
    },
    roomType: {
      type: String,
      required: true,
      trim: true,
    },
    pricePerNight: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["Available", "Occupied", "Maintenance"],
      default: "Available",
    },
  },
  {
    timestamps: true,
  }
);

// Counter schema for auto-increment
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 }
});

const Counter = mongoose.model('Counter', counterSchema);

roomSchema.pre("save", async function () {
  if (this.isNew && !this.roomNumber) {
    const counter = await Counter.findByIdAndUpdate(
      { _id: 'roomNumber' },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    this.roomNumber = String(counter.seq).padStart(3, "0");
  }
});

module.exports = mongoose.model("Room", roomSchema);
