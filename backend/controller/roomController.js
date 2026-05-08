const Room = require("../models/Room");

const createRoom = async (req, res) => {
  try {
    const { roomType, pricePerNight, status } = req.body;

    if (!roomType || pricePerNight === undefined) {
      return res.status(400).json({
        message: "roomType and pricePerNight are required.",
      });
    }

    const room = await Room.create({
      roomType,
      pricePerNight,
      status,
    });

    return res.status(201).json(room);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getRooms = async (req, res) => {
  try {
    const rooms = await Room.find().sort({ roomNumber: 1 });
    return res.status(200).json(rooms);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getRoomById = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ message: "Room not found." });
    }

    return res.status(200).json(room);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);

    if (!room) {
      return res.status(404).json({ message: "Room not found." });
    }

    if (req.body.roomType) {
      room.roomType = req.body.roomType;
    }

    if (req.body.pricePerNight !== undefined) {
      room.pricePerNight = req.body.pricePerNight;
    }

    if (req.body.status) {
      room.status = req.body.status;
    }

    await room.save();

    return res.status(200).json(room);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const deleteRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);

    if (!room) {
      return res.status(404).json({ message: "Room not found." });
    }

    await Room.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      message: "Room deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = { createRoom, getRooms, getRoomById, updateRoom, deleteRoom };
