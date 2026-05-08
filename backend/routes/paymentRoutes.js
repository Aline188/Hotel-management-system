const express = require("express");
const {
  createPayment,
  getPaymentsByBooking,
  updatePayment,
  deletePayment,
} = require("../controller/paymentController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.post("/", createPayment);
router.get("/booking/:bookingId", getPaymentsByBooking);
router.put("/:id", updatePayment);
router.delete("/:id", deletePayment);

module.exports = router;
