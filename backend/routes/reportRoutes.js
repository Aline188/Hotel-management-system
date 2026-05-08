const express = require("express");
const {
  getGuestBill,
  getDailyBookingReport,
} = require("../controller/reportController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/guest-bill/:bookingId", getGuestBill);
router.get("/daily-bookings", getDailyBookingReport);

module.exports = router;
