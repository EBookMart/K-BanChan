// 자동 생성 파일. 직접 수정하지 마라.

export interface BanchanCategory {
  code: string;
  romanization: string;
  sort_order: number;
  labels: Record<string, string>;
  descriptions: Record<string, string>;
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
  yield_description?: string;
  ingredients?: string[];
  instructions?: BanchanInstructionStep[];
  tips?: string[];
  keywords?: string[];
}

export interface Banchan {
  id: string;
  slug: string;
  uksc_code: string;
  category: string;
  image_file: string;
  image_url: string;
  image_source?: string;
  image_credit?: string;
  image_license?: string;
  rank?: number;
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
  related_philosophy?: string[];
  calories?: number;
  protein_g?: number;
  carbohydrate_g?: number;
  fat_g?: number;
  sodium_mg?: number;
  translations: Record<string, BanchanTranslation>;
  availableLocales: string[];
}
