// TEMPORARY, one-off: gives the recipes and families of an old account to a new one
// of the same person. Safe to run twice. The old account is kept.
const User = require("../models/User.model");
const Recipe = require("../models/Recipe.model");
const Family = require("../models/Family.model");

const ids = (docs) => docs.map((doc) => doc._id.toString()).join(",") || "none";
const quiet = { timestamps: false };

module.exports = async (from, to) => {
  if ((await User.countDocuments({ _id: { $in: [from, to] } })) !== 2) {
    throw new Error("one of the two accounts doesn't exist");
  }

  // logged first, so that the transfer can be undone
  console.log(
    `[transfer] before: recipes ${ids(await Recipe.find({ creatorId: from }))}` +
      ` | member of ${ids(await Family.find({ members: from }))}` +
      ` | admin of ${ids(await Family.find({ admins: from }))}` +
      ` | creator of ${ids(await Family.find({ creatorId: from }))}`
  );

  await Family.updateMany(
    { members: from },
    { $addToSet: { members: to } },
    quiet
  );
  await Family.updateMany(
    { admins: from },
    { $addToSet: { admins: to } },
    quiet
  );
  await Family.updateMany({ creatorId: from }, { creatorId: to }, quiet);
  await Recipe.updateMany({ creatorId: from }, { creatorId: to }, quiet);

  const families = await Family.find({ members: to });
  console.log(
    `[transfer] after: new account has ` +
      `${await Recipe.countDocuments({ creatorId: to })} recipes, ` +
      `${families.length} families ` +
      `(admin of ${await Family.countDocuments({ admins: to })}, ` +
      `creator of ${await Family.countDocuments({ creatorId: to })}), ` +
      `${await Recipe.countDocuments({ familyId: { $in: families.map((f) => f._id) } })}` +
      ` recipes shared in them; old account has ` +
      `${await Recipe.countDocuments({ creatorId: from })} recipes; ` +
      `total ${await Recipe.countDocuments()} recipes, ${await Family.countDocuments()} families`
  );
};
