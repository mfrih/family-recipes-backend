const express = require("express");
const router = express.Router();
const User = require("../models/User.model");
const isAuthenticated = require("../config/isAuthenticated");
const escapeRegExp = require("../utils/escapeRegExp");

// ! ALL ROUTES ARE PREFIXED BY /api/users

// GET all users with a search filter on username and email
router.get("/", isAuthenticated, async (req, res, next) => {
  try {
    const { search } = req.query;
    let filter = {};
    if (search) {
      const searchRegExp = new RegExp(escapeRegExp(String(search)), "i");
      filter = {
        $or: [
          { username: searchRegExp },
          { email: searchRegExp },
        ],
      };
    }
    const allUsers = await User.find(filter);
    res.status(200).json(allUsers);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
