const express = require("express");
const {
  createBooking,
  getBookings,
  getBookingById,
  updateBooking,
  deleteBooking,
} = require("../controller/bookingController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.route("/").post(createBooking).get(getBookings);
router.route("/:id").get(getBookingById).put(updateBooking).delete(deleteBooking);

module.exports = router;
