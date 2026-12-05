import { Recipe, HowToStep, RestrictedDiet, DefinedTerm } from "schema-dts";
import {
  LocalizedBanchan,
  getFoodGroupLabel,
  getFoodTypeLabel,
  getVerifiedImageUrl,
  getBanchanMetaDescription,
} from "../banchan-v2";
import { buildCitationSchemas } from "@/lib/references";
import { SITE_URL } from "@/lib/site";
import type { Locale } from "@/types/banchan-v2";

interface RecipeSchemaParams {
  banchan: LocalizedBanchan;
  locale: Locale;
}

export function getRecipeSchema({ banchan, locale }: RecipeSchemaParams): Recipe {
  // 1. Ingredients (strip derived markdown links for clean Schema.org plain text)
  const stripMdLinks = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  const recipeIngredient =
    banchan.ingredients && banchan.ingredients.length > 0
      ? typeof banchan.ingredients[0] === "string"
        ? banchan.ingredients.map((ing) => stripMdLinks(ing))
        : // eslint-disable-next-line @typescript-eslint/no-explicit-any
          banchan.ingredients.map((ing: any) => stripMdLinks(String(ing.name || "")))
      : undefined;
  
  // 2. Nutrition and Diet
  let suitableForDiet: RestrictedDiet[] | undefined = undefined;
  const diets: RestrictedDiet[] = [];
  if (banchan.is_vegetarian) diets.push("VegetarianDiet");
  if (banchan.is_vegan) diets.push("VeganDiet");
  if (banchan.is_gluten_free) diets.push("GlutenFreeDiet");
  if (diets.length > 0) {
    suitableForDiet = diets;
  }

  // 3. Instructions
  let recipeInstructions: (HowToStep & { timeRequired?: string })[] | undefined = undefined;
  
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const aboutRef: DefinedTerm | undefined = undefined;

  if (banchan.instructions && banchan.instructions.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recipeInstructions = banchan.instructions.map((step: any) => {
      const howToStep: HowToStep & { timeRequired?: string } = {
        "@type": "HowToStep",
        text: step.text,
      };
      if (step.name) {
        howToStep.name = step.name;
      }
      if (step.duration) {
        howToStep.timeRequired = step.duration;
      }
      return howToStep;
    });
  }

  const typeLabel = banchan.food_type ? getFoodTypeLabel(banchan.food_type, locale) : "";
  const groupCode = banchan.food_type ? banchan.food_type.substring(0, 1) : "";
  const groupLabel = groupCode ? getFoodGroupLabel(groupCode, locale) : "";
  const isStaple = banchan.course === "staple";
  const categoryLabel =
    isStaple && groupLabel && typeLabel ? `${groupLabel} · ${typeLabel}` : typeLabel;
  const routeSegment = isStaple ? "staple" : "banchan";

  const recipe: Recipe = {
    "@type": "Recipe",
    "@id": `${SITE_URL}/${locale}/${routeSegment}/${banchan.slug}#recipe`,
    name: banchan.name,
    ...(categoryLabel ? { recipeCategory: categoryLabel } : {}),
    recipeCuisine: "Korean",
    ...(recipeIngredient && recipeIngredient.length > 0
      ? { recipeIngredient: recipeIngredient as string[] }
      : {}),
    ...(suitableForDiet ? { suitableForDiet } : {}),
    ...(recipeInstructions ? { recipeInstructions } : {}),
  };

  const verifiedImage = getVerifiedImageUrl(banchan);
  if (verifiedImage) {
    recipe.image = [`${SITE_URL}${verifiedImage}`];
  }
  
  const recipeDesc = getBanchanMetaDescription(banchan);
  if (recipeDesc) {
    recipe.description = recipeDesc;
  }

  if (banchan.keywords && banchan.keywords.length > 0) {
    recipe.keywords = banchan.keywords.join(", ");
  }

  if (banchan.modified_date) {
    recipe.dateModified = banchan.modified_date;
  }

  if (banchan.total_time) recipe.totalTime = banchan.total_time;
  if (banchan.yield_description) recipe.recipeYield = banchan.yield_description;

  if (banchan.refs && banchan.refs.length > 0) {
    const citations = buildCitationSchemas(banchan.refs);
    if (citations.length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (recipe as any).citation = citations;
    }
  }

  return recipe;
}
