# K-BanChan 애플리케이션 데이터 구조 마이그레이션 매핑표 (MIGRATION_MAP.md)

이 문서는 기존 `src/data/banchan.json` 구조를 `translations` 중심의 다국어 지원 신규 구조로 전환할 때, 프론트엔드 애플리케이션의 어느 부분이 변경되어야 하는지 정리한 매핑표입니다.
애플리케이션 전환 시 이 문서를 기준으로 작업합니다.

## 구 구조 → 신규 구조 매핑표

| 구 구조 (old) | 신규 구조 (new) | 타입 변화 / 비고 | 영향받는 컴포넌트 |
| :--- | :--- | :--- | :--- |
| `banchan.name_{lang}` | `translations.{lang}.name` | 8개 언어 개별 필드 → `translations` 객체 | `[slug]/page.tsx`, `BanchanCard.tsx`, `BanchanGrid.tsx` |
| `banchan.cooking.method` | `translations.{lang}.instructions` | 문자열 → `BanchanInstructionStep[]` 배열 객체 | `[slug]/page.tsx` |
| `banchan.cooking.tip` | `translations.{lang}.tips` | 문자열 → `string[]` 배열 | `[slug]/page.tsx` |
| `banchan.ingredients.main` | `translations.{lang}.ingredients` | 문자열 → `string[]` 배열 | `[slug]/page.tsx`, `IngredientsClient.tsx`, `BanchanGrid.tsx` (검색) |
| `banchan.ingredients.seasoning`| (통합됨) | `ingredients` 내부로 병합 | `[slug]/page.tsx`, `IngredientsClient.tsx`, `BanchanGrid.tsx` (검색) |
| `banchan.summary` | `translations.{lang}.summary` | 단일 문자열 → 다국어 지원 | `[slug]/page.tsx` |
| `banchan.category_ko` | 카테고리 시스템 변경됨 | `category` 코드 사용 및 별도 매핑 필요 | (다양한 UI 영역) |
| `banchan.u_ksc_code` | `uksc_code` | `_` 제거됨 | `[slug]/page.tsx` (schema.org) |
| `banchan.vegan` | `is_vegan` | 이름 변경됨 (`is_vegetarian` 등 세분화) | `[slug]/page.tsx`, `BanchanCard.tsx` |
| `banchan.vegan_note` | (해당 데이터 삭제됨) | 사용 불가 | `[slug]/page.tsx` |
| `banchan.created_at`<br>`banchan.updated_at` | `published_date`<br>`modified_date` | YYYY-MM-DD 형식 | (UI 하단 노출 등) |

## 필드 삭제 및 변경 사항 추적 목록

- **`banchan.affiliate`**: 전체 삭제됨. 컴포넌트 내 참조 코드가 있을 경우 삭제 조치 필요.
- **`banchan.views_weekly`**: 전체 삭제됨. 컴포넌트 내 주간 조회수 로직(인기순 정렬 등) 대체재 마련 혹은 참조 삭제 필요.
- **`banchan.purchase_guide`**: 전체 삭제됨. 상세 페이지 및 카드 UI에서 제거.
- **`banchan.featured`**: 전체 삭제됨. 신규 `rank` 또는 별도 컬럼으로 Featured 상태 관리 필요 여부 확인 요망.
- **`banchan.rank`**: 현재 타입 스키마에는 `rank` 필드가 선택적으로 정의되어 있으나(`rank?: number`), _meta 시트에 컬럼으로 존재하지 않음. 정렬 로직 점검 필요.
- **`banchan.spicy_level`**: `spicy_level?: number` (0~5) 로 존재. UI의 고추 아이콘 등급 표시 시 활용됨.
- **검색/필터 기능 (`BanchanGrid.tsx` 등)**: 
  - 과거에는 `b.name_ko.includes(query) || b.name_en.includes(query)` 식으로 개별 필드를 조회.
  - 신규 구조에서는 현재 locale에 해당하는 `translations[locale].name`을 조회하도록 변경 필수.
  - `ingredients.main`, `ingredients.seasoning` 조회가 배열인 `translations[locale].ingredients` 내부 순회 검색으로 변경 필수.