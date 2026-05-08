const Booking = require("../models/Booking");
const Guest = require("../models/Guest");
const Room = require("../models/Room");
const Payment = require("../models/Payment");

const MILLISECONDS_IN_DAY = 1000 * 60 * 60 * 24;

const getNightCount = (checkInDate, checkOutDate) =>
  Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / MILLISECONDS_IN_DAY);

const hasOverlappingBooking = async ({
  roomId,
  checkInDate,
  checkOutDate,
  excludeBookingId,
}) => {
  const query = {
    room: roomId,
    checkInDate: { $lt: checkOutDate },
    checkOutDate: { $gt: checkInDate },
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  return Booking.findOne(query);
};

const syncRoomStatus = async (roomId) => {
  const room = await Room.findById(roomId);
  if (!room) {
    return;
  }

  const now = new Date();
  const bookingsCount = await Booking.countDocuments({
    room: roomId,
    checkInDate: { $lte: now },
    checkOutDate: { $gt: now },
  });
  room.status = bookingsCount > 0 ? "Occupied" : "Available";
  await room.save();
};

const createBooking = async (req, res) => {
  try {
    const { guestId, roomId, checkInDate, checkOutDate } = req.body;

    if (!guestId || !roomId || !checkInDate || !checkOutDate) {
      return res.status(400).json({
        message: "guestId, roomId, checkInDate, and checkOutDate are required.",
      });
    }

    const guest = await Guest.findById(guestId);
    if (!guest) {
      return res.status(404).json({ message: "Guest not found." });
    }

    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ message: "Room not found." });
    }

    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);

    if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
      return res.status(400).json({ message: "Invalid booking dates." });
    }

    if (checkOut <= checkIn) {
      return res
        .status(400)
        .json({ message: "Check-out date must be after check-in date." });
    }

    const overlappingBooking = await hasOverlappingBooking({
      roomId,
      checkInDate: checkIn,
      checkOutDate: checkOut,
    });

    if (overlappingBooking) {
      return res
        .status(409)
        .json({ message: "Room is already booked for the selected period." });
    }

    const numberOfNights = getNightCount(checkIn, checkOut);
    const totalAmount = numberOfNights * room.pricePerNight;

    const booking = await Booking.create({
      guest: guestId,
      room: roomId,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      numberOfNights,
      totalAmount,
    });

    await syncRoomStatus(roomId);

    const populatedBooking = await Booking.findById(booking._id)
      .populate("guest")
      .populate("room");

    return res.status(201).json(populatedBooking);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("guest")
      .populate("room")
      .sort({ createdAt: -1 });

    return res.status(200).json(bookings);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("guest")
      .populate("room");

    if (!booking) {
      return res.status(404).json({ message: "Booking not found." });
    }

    return res.status(200).json(booking);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found." });
    }

    const oldRoomId = booking.room.toString();
    const updatedGuestId = req.body.guestId || booking.guest;
    const updatedRoomId = req.body.roomId || booking.room;

    const guest = await Guest.findById(updatedGuestId);
    if (!guest) {
      return res.status(404).json({ message: "Guest not found." });
    }

    const room = await Room.findById(updatedRoomId);
    if (!room) {
      return res.status(404).json({ message: "Room not found." });
    }

    const checkIn = req.body.checkInDate
      ? new Date(req.body.checkInDate)
      : booking.checkInDate;
    const checkOut = req.body.checkOutDate
      ? new Date(req.body.checkOutDate)
      : booking.checkOutDate;

    if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
      return res.status(400).json({ message: "Invalid booking dates." });
    }

    if (checkOut <= checkIn) {
      return res
        .status(400)
        .json({ message: "Check-out date must be after check-in date." });
    }

    const overlappingBooking = await hasOverlappingBooking({
      roomId: updatedRoomId,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      excludeBookingId: booking._id,
    });

    if (overlappingBooking) {
      return res
        .status(409)
        .json({ message: "Room is already booked for the selected period." });
    }

    booking.guest = updatedGuestId;
    booking.room = updatedRoomId;
    booking.checkInDate = checkIn;
    booking.checkOutDate = checkOut;
    booking.numberOfNights = getNightCount(checkIn, checkOut);
    booking.totalAmount = booking.numberOfNights * room.pricePerNight;

    if (req.body.paymentStatus) {
      booking.paymentStatus = req.body.paymentStatus;
    }

    await booking.save();

    await syncRoomStatus(updatedRoomId);
    if (oldRoomId !== updatedRoomId.toString()) {
      await syncRoomStatus(oldRoomId);
    }

    const updatedBooking = await Booking.findById(booking._id)
      .populate("guest")
      .populate("room");

    return res.status(200).json(updatedBooking);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found." });
    }

    const roomId = booking.room.toString();

    await Payment.deleteMany({ booking: booking._id });
    await Booking.findByIdAndDelete(booking._id);
    await syncRoomStatus(roomId);

    return res.status(200).json({
      message: "Booking and related payments deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createBooking,
  getBookings,
  getBookingById,
  updateBooking,
  deleteBooking,
};
