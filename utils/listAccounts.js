// TEMPORARY, read-only: helps the owner find an old account in the server logs
const User = require("../models/User.model");
const Recipe = require("../models/Recipe.model");
const Family = require("../models/Family.model");

const maskEmail = (email = "") => email.replace(/^([^@]{0,2})[^@]*/, "$1***");

module.exports = async () => {
  const users = await User.find().sort("createdAt");
  console.log(`[accounts] ${users.length} accounts`);
  for (const user of users) {
    const recipes = await Recipe.countDocuments({ creatorId: user._id });
    const families = await Family.countDocuments({ members: user._id });
    console.log(
      `[accounts] ${user._id} | ${user.username} | ${maskEmail(user.email)} | ` +
        `created ${user.createdAt?.toISOString().slice(0, 10)} | ` +
        `${recipes} recipes | ${families} families`
    );
  }
  console.log(
    `[accounts] total: ${await Recipe.countDocuments()} recipes, ` +
      `${await Family.countDocuments()} families`
  );
};
