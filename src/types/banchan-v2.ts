// 자동 생성 파일. 직접 수정하지 마라.

export type Locale = 'ko' | 'en' | 'ja' | 'zh' | 'es' | 'ar' | 'ru' | 'fr';
export type CourseType = 'banchan' | 'staple' | 'dessert';

export interface SectionInfo {
  id: string;
  translations: Record<string, { name: string; description: string; meta_description?: string; }>;
}

export interface FoodType {
  id: string;
  group_name: string;
  type_name: string;
  name_roman?: string;
  translations: Record<string, { label?: string; criteria: string; examples: string; description?: string; meta_description?: string; }>;
}

export interface FoodGroup {
  id: string;
  group_name: string;
  translations: Record<string, { label?: string; description: string; meta_description?: string; }>;
}

export interface CookingMethod {
  id: string;
  group: string;
  method_name: string;
  translations: Record<string, { description: string; }>;
}

export interface Attribute {
  attribute_id: string;
  allowed_values: string[];
  translations: Record<string, { description: string; }>;
}

export interface BanchanInstructionStep {
  name?: string;
  text: string;
  duration?: string;
}

export interface BanchanTranslation {
  name?: string;
  alt_names?: string[];
  description?: string;
  summary?: string;
  modified_recipe?: string[];
  yield_description?: string;
  ingredients?: string[];
  instructions?: BanchanInstructionStep[];
  tips?: string[];
  keywords?: string[];
}

export interface Banchan {
  id: string;
  course?: CourseType;
  slug: string;
  uksc_code: string;
  food_type: string;
  also_in?: string[];
  main_cooking_method?: string;
  pre_cooking_method?: string;
  meal_function?: string;
  main_ingredient?: string;
  heating_state?: string;
  moisture_state?: string;
  storage_principle?: string;
  serving_style?: string;
  meal_role?: string;
  image_file: string;
  image_url: string;
  has_image?: boolean;
  image_source?: string;
  image_credit?: string;
  image_license?: string;
  image_source_url?: string;
  related_story?: string;
  rank?: number;
  refs?: string[];
  is_published?: boolean;
  published_date?: string;
  modified_date?: string;
  total_time?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  season?: string;
  storage_days?: number;
  spicy_level?: number;
  is_vegetarian?: boolean;
  is_vegan?: boolean;
  is_halal_possible?: boolean;
  is_gluten_free?: boolean;
  translations: Record<string, BanchanTranslation>;
  availableLocales: string[];
}
