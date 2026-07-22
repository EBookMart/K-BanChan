import { Recipe } from "schema-dts";

export function getRecipeSchema(): Recipe {
  return {
    "@type": "Recipe",
    name: ""
  };
}
