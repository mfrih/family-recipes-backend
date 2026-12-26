// Lets us search for user input literally, e.g. "crêpes (sucrées)"
module.exports = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
