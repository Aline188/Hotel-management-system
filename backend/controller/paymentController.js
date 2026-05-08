const Payment = require("../models/Payment");
const Booking = require("../models/Booking");

const updateBookingPaymentStatus = async (bookingId) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    return null;
  }

  const result = await Payment.aggregate([
    { $match: { booking: booking._id } },
    { $group: { _id: null, totalPaid: { $sum: "$amountPaid" } } },
  ]);

  const totalPaid = result[0]?.totalPaid || 0;

  if (totalPaid <= 0) {
    booking.paymentStatus = "Pending";
  } else if (totalPaid < booking.totalAmount) {
    booking.paymentStatus = "Partial";
  } else {
    booking.paymentStatus = "Paid";
  }

  await booking.save();
  return booking.paymentStatus;
};

const createPayment = async (req, res) => {
  try {
    const { bookingId, paymentDate, amountPaid, receivedBy } = req.body;

    if (!bookingId || amountPaid === undefined || !receivedBy) {
      return res.status(400).json({
        message: "bookingId, amountPaid, and receivedBy are required.",
      });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found." });
    }

    if (amountPaid <= 0) {
      return res.status(400).json({ message: "amountPaid must be greater than 0." });
    }

    const payment = await Payment.create({
      booking: bookingId,
      paymentDate,
      amountPaid,
      receivedBy,
    });

    const paymentStatus = await updateBookingPaymentStatus(bookingId);

    return res.status(201).json({
      payment,
      bookingPaymentStatus: paymentStatus,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getPaymentsByBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found." });
    }

    const payments = await Payment.find({ booking: booking._id }).sort({
      paymentDate: 1,
    });

    return res.status(200).json(payments);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updatePayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({ message: "Payment not found." });
    }

    if (req.body.paymentDate) {
      payment.paymentDate = req.body.paymentDate;
    }

    if (req.body.amountPaid !== undefined) {
      if (req.body.amountPaid <= 0) {
        return res
          .status(400)
          .json({ message: "amountPaid must be greater than 0." });
      }
      payment.amountPaid = req.body.amountPaid;
    }

    if (req.body.receivedBy) {
      payment.receivedBy = req.body.receivedBy;
    }

    await payment.save();
    const paymentStatus = await updateBookingPaymentStatus(payment.booking);

    return res.status(200).json({
      payment,
      bookingPaymentStatus: paymentStatus,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const deletePayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({ message: "Payment not found." });
    }

    const bookingId = payment.booking;
    await Payment.findByIdAndDelete(payment._id);
    const paymentStatus = await updateBookingPaymentStatus(bookingId);

    return res.status(200).json({
      message: "Payment deleted successfully.",
      bookingPaymentStatus: paymentStatus,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createPayment,
  getPaymentsByBooking,
  updatePayment,
  deletePayment,
};
