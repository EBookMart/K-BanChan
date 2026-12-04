// 자동 생성 파일. 직접 수정하지 마라.

import type { Locale } from './banchan-v2';

export type BasicCookingSectionId =
  | 'measuring'
  | 'tools'
  | 'cutting'
  | 'stocks'
  | 'sauces'
  | 'garnish-prep';

export type BasicCookingSectionOrHub = 'hub' | BasicCookingSectionId;

export type BasicCookingGroup =
  | ''
  | 'basic'
  | 'decorative'
  | 'marinade'
  | 'braising'
  | 'seasoning'
  | 'kimchi'
  | 'dipping';

export interface WebReference {
  title: string;
  url: string;
}

export interface ReferenceEntry {
  id: string;
  type: string;
  title: string;
  author: string;
  publisher: string;
  year: string;
  pages: string;
  isbn: string;
  issn: string;
  verified_status: string;
  note: string;
  is_set: boolean;
  citation: string;
}

export interface BasicCookingTranslation {
  name: string;
  aka: string[];
  description: string;
  method: string[];
  ingredients_amount: string[];
  spec: string;
  target: string;
  uses: string;
  tips: string[];
  body: string;
}

export interface BasicCookingSection {
  section_id: BasicCookingSectionOrHub;
  slug: string;
  order: number;
  refs: string[];
  web_refs: WebReference[];
  is_published: boolean;
  modified_date: string;
  translations: Record<string, BasicCookingTranslation>;
  availableBodyLocales: Locale[] | string[];
}

export interface BasicCookingItem {
  id: string;
  slug: string;
  section: BasicCookingSectionId;
  group: BasicCookingGroup;
  order: number;
  related_ingredients: string[];
  related_methods: string[];
  image_file: string;
  image_url: string;
  refs: string[];
  refs_inherited: boolean;
  web_refs: WebReference[];
  is_published: boolean;
  modified_date: string;
  translations: Record<string, BasicCookingTranslation>;
  availableBodyLocales: Locale[] | string[];
}

export interface BasicCookingTable {
  table_id: string;
  section: BasicCookingSectionOrHub;
  locale: Locale | string;
  placement: 'top' | 'bottom';
  order: number;
  title: string;
  markdown: string;
}

export interface BasicCookingDataset {
  sections: BasicCookingSection[];
  items: BasicCookingItem[];
  tables: BasicCookingTable[];
}
