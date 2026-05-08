const express = require("express");
const {
  createRoom,
  getRooms,
  getRoomById,
} = require("../controller/roomController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.route("/").post(protect, createRoom).get(protect, getRooms);
router.get("/:id", protect, getRoomById);

module.exports = router;
