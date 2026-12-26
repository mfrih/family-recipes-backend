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
    // TEMPORARY: to be removed once the old account is found
    require("../utils/listAccounts")().catch((err) =>
      console.error("[accounts] failed", err)
    );
  })
  .catch((err) => {
    console.error("Error connecting to mongo: ", err);
  });
