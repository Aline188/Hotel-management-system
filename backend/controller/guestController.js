const Guest = require("../models/Guest");

const createGuest = async (req, res) => {
  try {
    const { fullName, phone, email } = req.body;

    if (!fullName || !phone || !email) {
      return res
        .status(400)
        .json({ message: "fullName, phone, and email are required." });
    }

    // Validate phone format
    const phoneRegex = /^(078|079|073|072)\d{7}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({
        message: "Phone must be 10 digits and start with 078, 079, 073, or 072",
      });
    }

    const guest = await Guest.create({ fullName, phone, email });
    return res.status(201).json(guest);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getGuests = async (req, res) => {
  try {
    const guests = await Guest.find().sort({ createdAt: -1 });
    return res.status(200).json(guests);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getGuestById = async (req, res) => {
  try {
    const guest = await Guest.findById(req.params.id);
    if (!guest) {
      return res.status(404).json({ message: "Guest not found." });
    }

    return res.status(200).json(guest);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateGuest = async (req, res) => {
  try {
    const guest = await Guest.findById(req.params.id);

    if (!guest) {
      return res.status(404).json({ message: "Guest not found." });
    }

    if (req.body.fullName) {
      guest.fullName = req.body.fullName;
    }

    if (req.body.phone) {
      guest.phone = req.body.phone;
    }

    if (req.body.email) {
      guest.email = req.body.email;
    }

    await guest.save();

    return res.status(200).json(guest);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const deleteGuest = async (req, res) => {
  try {
    const guest = await Guest.findById(req.params.id);

    if (!guest) {
      return res.status(404).json({ message: "Guest not found." });
    }

    await Guest.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      message: "Guest deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = { createGuest, getGuests, getGuestById, updateGuest, deleteGuest };
