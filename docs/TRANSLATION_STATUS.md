# 다국어 번역 및 검수 현황 (TRANSLATION_STATUS)

본 문서는 K-BanChan 플랫폼 내의 다국어 문자열(`src/messages/*.json`) 및 콘텐츠의 검수 상태를 추적합니다.
기계 번역 또는 비원어민에 의해 1차 번역된 항목을 목록화하고, 원어민 검수자의 리뷰를 거친 후 배포하기 위한 목적입니다.

## 1. 현재 검수 필요 항목 (To-Review)

다음 항목들은 현재 1차 번역만 완료되었으며, 전문 검수자의 리뷰가 필요합니다.
`src/messages/*.json` 파일 내에 `"_reviewed": false` 로 마킹되어 있습니다.

### [우선순위 1] Organization 스키마 Description
- **대상 키:** `schema.organization.description`, `schema.organization.alternateName`
- **대상 언어:** `en`, `ja`, `zh`, `es`, `fr`, `ar`, `ru` (총 7개 언어, `ko` 제외)
- **중요도:** 최상 (구글 SEO Organization 스키마에 노출되며, 검색 결과에 직접적인 영향을 미칩니다.)
- **현재 상태:** 문맥에 맞게 초벌 번역되었으나 기계번역 또는 비원어민 작성본이므로 원어민 감수 필수.

### [우선순위 1] Banchan "Coming Soon" 문구 (ja 한정)
- **대상 키:** `banchan.coming_soon`
- **대상 언어:** `ja` (Tier 1 언어)
- **중요도:** 상 (일본어 사용자가 빈 반찬 페이지 접근 시 노출)
- **현재 상태:** 임시 텍스트 추가됨, 검수 필요.

### [우선순위 2] Banchan "Coming Soon" 문구 (나머지)
- **대상 키:** `banchan.coming_soon`
- **대상 언어:** `en`, `zh`, `es`, `fr`, `ar`, `ru`
- **중요도:** 중
- **현재 상태:** 임시 텍스트 추가됨, 검수 필요.

### [우선순위 2] Banchan "Editor's Pick" 문구 (Tier 2 언어)
- **대상 키:** `banchan.editor_pick`
- **대상 언어:** `en`, `zh`, `es`, `fr`, `ar`, `ru`
- **중요도:** 중
- **현재 상태:** 1차 초벌 번역 추가됨, 검수 필요.

## 2. 향후 번역 작업 및 갱신 절차

새로운 다국어 문자열이나 콘텐츠가 추가될 경우 다음 절차를 따릅니다.

1. **신규 번역 추가:** `src/messages/*.json` 파일에 새로운 키를 추가하고 1차 번역본을 기입합니다.
2. **미검수 마커 추가:** 검수가 필요한 객체 내부에 `"_reviewed": false` 키를 추가합니다.
3. **본 문서 갱신:** 이 문서(`TRANSLATION_STATUS.md`)의 `1. 현재 검수 필요 항목` 섹션에 해당 키와 언어, 중요도를 명시합니다.
4. **검수 요청:** 원어민 또는 전문 번역가에게 검수를 요청합니다.
5. **검수 완료 처리:** 검수가 완료되고 텍스트가 확정되면, JSON 파일에서 `"_reviewed": false` 마커를 삭제(또는 `true`로 변경)하고, 이 문서의 목록에서 해당 항목을 삭제하거나 완료(Done) 처리합니다.
