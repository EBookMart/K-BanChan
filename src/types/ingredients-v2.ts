// 자동 생성 파일. 직접 수정하지 마라.

import type { Locale } from './banchan-v2';

export type IngredientSection = 'main' | 'seasoning' | 'garnish';
export type ObangsaekColor = 'red' | 'green' | 'yellow' | 'white' | 'black';

export interface IngredientTranslation {
  name: string;
  alt_names?: string[];
  description?: string;
  summary?: string;
  prep_method?: string;
  storage_method?: string;
  season?: string;
  keywords?: string[];
}

export interface Ingredient {
  id: string;
  slug: string;
  section: IngredientSection;
  category: string;
  subcategory?: string;
  obangsaek?: ObangsaekColor | '';
  image_file: string;
  image_url: string;
  refs: string[];
  is_published: boolean;
  modified_date: string;
  translations: Record<string, IngredientTranslation>;
  availableLocales: Locale[] | string[];
}
