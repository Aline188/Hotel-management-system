const Booking = require("../models/Booking");
const Payment = require("../models/Payment");

const getGuestBill = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findById(bookingId)
      .populate("guest")
      .populate("room");

    if (!booking) {
      return res.status(404).json({ message: "Booking not found." });
    }

    const payments = await Payment.find({ booking: booking._id }).sort({
      paymentDate: 1,
    });

    const totalPaid = payments.reduce((sum, payment) => sum + payment.amountPaid, 0);
    const balance = booking.totalAmount - totalPaid;

    return res.status(200).json({
      bookingId: booking._id,
      guest: {
        fullName: booking.guest.fullName,
        phone: booking.guest.phone,
        email: booking.guest.email,
      },
      room: {
        roomNumber: booking.room.roomNumber,
        roomType: booking.room.roomType,
        pricePerNight: booking.room.pricePerNight,
      },
      stay: {
        checkInDate: booking.checkInDate,
        checkOutDate: booking.checkOutDate,
        numberOfNights: booking.numberOfNights,
      },
      billing: {
        totalAmount: booking.totalAmount,
        totalPaid,
        balance,
        paymentStatus: booking.paymentStatus,
      },
      payments,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getDailyBookingReport = async (req, res) => {
  try {
    const dateParam = req.query.date;
    const baseDate = dateParam ? new Date(`${dateParam}T00:00:00`) : new Date();

    if (Number.isNaN(baseDate.getTime())) {
      return res
        .status(400)
        .json({ message: "Invalid date format. Use YYYY-MM-DD." });
    }

    const startOfDay = new Date(baseDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const bookings = await Booking.find({
      checkInDate: { $lt: endOfDay },
      checkOutDate: { $gt: startOfDay },
    })
      .populate("guest", "fullName phone email")
      .populate("room", "roomNumber roomType pricePerNight status")
      .sort({ checkInDate: 1 });

    const expectedIncome = bookings.reduce((sum, booking) => sum + booking.totalAmount, 0);
    const uniqueRooms = [...new Set(bookings.map((booking) => booking.room._id.toString()))];

    const paymentAggregate = await Payment.aggregate([
      {
        $match: {
          paymentDate: { $gte: startOfDay, $lt: endOfDay },
        },
      },
      {
        $group: {
          _id: null,
          totalReceived: { $sum: "$amountPaid" },
        },
      },
    ]);

    const receivedIncome = paymentAggregate[0]?.totalReceived || 0;

    return res.status(200).json({
      reportDate: startOfDay.toISOString().split("T")[0],
      totalBookings: bookings.length,
      roomsOccupied: uniqueRooms.length,
      expectedIncome,
      receivedIncome,
      bookings: bookings.map((booking) => ({
        bookingId: booking._id,
        guestName: booking.guest.fullName,
        roomNumber: booking.room.roomNumber,
        roomType: booking.room.roomType,
        checkInDate: booking.checkInDate,
        checkOutDate: booking.checkOutDate,
        totalAmount: booking.totalAmount,
        paymentStatus: booking.paymentStatus,
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = { getGuestBill, getDailyBookingReport };
