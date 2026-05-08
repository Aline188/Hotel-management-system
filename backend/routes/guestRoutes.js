const express = require("express");
const {
  createGuest,
  getGuests,
  getGuestById,
  updateGuest,
  deleteGuest,
} = require("../controller/guestController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.route("/").post(protect, createGuest).get(protect, getGuests);
router
  .route("/:id")
  .get(protect, getGuestById)
  .put(protect, updateGuest)
  .delete(protect, deleteGuest);

module.exports = router;
