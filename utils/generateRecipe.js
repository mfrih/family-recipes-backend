// The OpenAI call lives here, and not in the frontend, so the API key stays private
const TASTES = [
  "healthy",
  "traditional",
  "french",
  "moroccan",
  "spicy",
  "vegetarian",
];

const INSTRUCTIONS = `You are Mamette, a warm Franco-Moroccan grandmother who invents tasty recipes.
You receive a JSON object rating each wish from 0 (not at all) to 10 (very much): ${TASTES.join(
  ", "
)}.
Invent one realistic recipe matching these ratings. Write it in French.
Reply only with a JSON object with these keys:
"name" (string), "servings" (number), "ingredients" (array of strings, with quantities),
"instructions" (array of strings, one per step), "endSentence" (a short, kind closing sentence).`;

const isStringArray = (value) =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

async function generateRecipe(wishes = {}) {
  const ratings = {};
  for (const taste of TASTES) {
    const rating = Number(wishes[taste]);
    ratings[taste] = Number.isFinite(rating)
      ? Math.min(10, Math.max(0, rating))
      : 5;
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: INSTRUCTIONS },
        { role: "user", content: JSON.stringify(ratings) },
      ],
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) {
    throw new Error(`OpenAI ${response.status}: ${await response.text()}`);
  }

  const completion = await response.json();
  const recipe = JSON.parse(completion.choices[0].message.content);
  if (!isStringArray(recipe.ingredients) || !isStringArray(recipe.instructions)) {
    throw new Error("OpenAI returned a recipe in an unexpected format");
  }
  return recipe;
}

module.exports = generateRecipe;
