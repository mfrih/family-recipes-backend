// ℹ️ package responsible to make the connection with mongodb
// https://www.npmjs.com/package/mongoose
const mongoose = require("mongoose");

// ℹ️ Sets the MongoDB URI for our app to have access to it.
// If no env has been set, we dynamically set it to whatever the folder name was upon the creation of the app

const MONGO_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/family-recipes-backend";

mongoose
  .connect(MONGO_URI)
  .then((x) => {
    const dbName = x.connections[0].name;
    console.log(`Connected to Mongo! Database name: "${dbName}"`);
    // TEMPORARY: to be removed once the transfer is done
    require("../utils/transferAccount")(
      "65cddff78c44483a02137247",
      "6b2f83a409404ef24d0025aa"
    ).catch((err) => console.error("[transfer] failed", err));
  })
  .catch((err) => {
    console.error("Error connecting to mongo: ", err);
  });
