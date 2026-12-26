const app = require("./app");

if (!process.env.TOKEN_SECRET) {
  console.error("TOKEN_SECRET is missing: users can't log in without it");
  process.exit(1);
}

// ℹ️ Sets the PORT for our app to have access to it. If no env has been set, we hard code it to 5005
const PORT = process.env.PORT || 5005;

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
