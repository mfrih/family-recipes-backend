const express = require("express");
const router = express.Router();
const Recipe = require("../models/Recipe.model");
const Family = require("../models/Family.model");
const isAuthenticated = require("../config/isAuthenticated");
const escapeRegExp = require("../utils/escapeRegExp");
const generateRecipe = require("../utils/generateRecipe");

const getUserFamilyIds = async (userId) => {
  const families = await Family.find({ members: userId }).select("_id");
  return families.map((family) => family._id.toString());
};

// ! ALL ROUTES ARE PREFIXED BY /api/recipes //

// * POST add recipe by a user (to 0 --> n families)
router.post("/", isAuthenticated, async (req, res, next) => {
  try {
    const {
      name,
      servings,
      ingredients,
      instructions,
      isSignatureRecipe,
      isSecret,
      familyId = [],
    } = req.body;

    const userId = req.user._id;

    //checks if name, servings, ingredients, instructions are empty
    if (!name || !servings || !ingredients || !instructions) {
      return res.status(400).json({
        message:
          "Name, servings, ingredients and instructions are mandatory fields",
      });
    }

    // a recipe can only be shared with families the user belongs to
    const familyIds = [].concat(familyId);
    const userFamilyIds = await getUserFamilyIds(userId);
    if (!familyIds.every((id) => userFamilyIds.includes(String(id)))) {
      return res.status(403).json({
        message: "You can only share a recipe with your own families",
      });
    }

    // checks if the recipe name already exists within the family's recipes

    const existingRecipe = await Recipe.findOne({
      name: name,
      familyId: { $in: familyIds },
    });
    if (existingRecipe) {
      return res.status(400).json({
        message: "This recipe already exists within your family's recipes",
      });
    }
    // create recipe
    const createdRecipe = await Recipe.create({
      name,
      creatorId: userId,
      servings,
      ingredients,
      instructions,
      isSignatureRecipe,
      isSecret,
      familyId: familyIds,
    });
    return res.status(201).json(createdRecipe);
  } catch (error) {
    next(error);
  }
});

// * GET all recipes I created
router.get("/my-recipes", isAuthenticated, async (req, res, next) => {
  try {
    const allMyRecipes = await Recipe.find({
      creatorId: req.user._id,
    }).populate("creatorId");
    res.status(200).json(allMyRecipes);
  } catch (error) {
    next(error);
  }
});

// * POST generate a recipe idea with AI (nothing is saved)
router.post("/generate", isAuthenticated, async (req, res, next) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res
        .status(503)
        .json({ message: "Recipe generation is not configured" });
    }
    res.status(200).json(await generateRecipe(req.body));
  } catch (error) {
    console.error("Recipe generation failed:", error);
    res.status(502).json({ message: "Mamette couldn't generate a recipe" });
  }
});

// * SEARCH recipes by name or ingredients
router.get("/", isAuthenticated, async (req, res, next) => {
  try {
    const searchRegExp = new RegExp(
      escapeRegExp(String(req.query.searchQuery || "")),
      "i"
    );
    const userId = req.user._id;
    const userFamilyIds = await getUserFamilyIds(userId);
    const recipes = await Recipe.find({
      $and: [
        {
          $or: [
            { name: searchRegExp },
            { ingredients: searchRegExp },
          ],
        },
        { $or: [{ creatorId: userId }, { familyId: { $in: userFamilyIds } }] },
      ],
    }).populate("creatorId familyId");

    res.status(200).json(recipes);
  } catch (error) {
    next(error);
  }
});

//* GET one recipe by its Id
router.get("/:recipeId", isAuthenticated, async (req, res, next) => {
  try {
    const { recipeId } = req.params;
    const userFamilyIds = await getUserFamilyIds(req.user._id);
    const recipe = await Recipe.findOne({
      _id: recipeId,
      $or: [{ creatorId: req.user._id }, { familyId: { $in: userFamilyIds } }],
    }).populate("creatorId");
    if (!recipe) {
      return res.status(404).json({ message: "Couldn't find recipe" });
    }
    res.status(200).json(recipe);
  } catch (error) {
    next(error);
  }
});

// * PUT modify recipe (by its creator)
router.put("/:recipeId", isAuthenticated, async (req, res, next) => {
  try {
    const { recipeId } = req.params;
    const {
      name,
      servings,
      ingredients,
      instructions,
      familyId,
      isSignatureRecipe,
      isSecret,
    } = req.body;

    const currentRecipe = await Recipe.findOne({
      _id: recipeId,
      creatorId: req.user._id,
    });
    if (!currentRecipe) {
      return res.status(404).json({ message: "Couldn't find recipe" });
    }

    // families can be added only if the user belongs to them (those already set can stay)
    if (familyId !== undefined) {
      const allowedIds = [
        ...(await getUserFamilyIds(req.user._id)),
        ...currentRecipe.familyId.map(String),
      ];
      if (![].concat(familyId).every((id) => allowedIds.includes(String(id)))) {
        return res.status(403).json({
          message: "You can only share a recipe with your own families",
        });
      }
    }

    const updatedRecipe = await Recipe.findOneAndUpdate(
      { _id: recipeId, creatorId: req.user._id },
      {
        name,
        servings,
        ingredients,
        instructions,
        familyId,
        isSignatureRecipe,
        isSecret,
      },
      { returnDocument: "after", runValidators: true }
    );
    if (!updatedRecipe) {
      return res.status(400).json({ message: "Invalid request" });
    }
    return res.status(202).json(updatedRecipe);
  } catch (error) {
    next(error);
  }
});

// * DELETE recipe (by its creator)
router.delete("/:recipeId", isAuthenticated, async (req, res, next) => {
  try {
    const { recipeId } = req.params;
    await Recipe.findOneAndDelete({
      _id: recipeId,
      creatorId: req.user._id,
    });
    res.sendStatus(204);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
