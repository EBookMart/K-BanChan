# K-BanChan 프로젝트 상태 및 인계서 (Project Status)

## 1. 프로젝트 개요
- **K-BanChan**: 8개국어 한식 문화 플랫폼 (Next.js)
- **운영**: 한결미디어
- **현재 목표**: SEO/GEO 전면 개편 + 콘텐츠 입력 파이프라인 구축
- **중요**: 콘텐츠는 아직 대부분 비어 있고 구조를 만드는 단계입니다.

## 2. 참조 문서 목록
프로젝트 구조와 정책을 파악하기 위해 아래 문서를 참조하십시오.
- `docs/SEO_GEO_MASTER_PLAN.md`: 전반적인 SEO/GEO 최적화 마스터 플랜
- `docs/UKSC_CLASSIFICATION.md`: U-KSC 10개 조리법 분류 코드 체계
- `docs/CONTENT_WORKFLOW.md`: 데이터 갱신 및 무결성 검증, 띄어쓰기(하이픈) 규칙 등 작업 프로세스 가이드
- `docs/IMAGE_GUIDE.md`: 이미지 처리(WebP, 1200px) 가이드
- `docs/TRANSLATION_STATUS.md`: 다국어 번역 현황 및 정책
- `AGENTS.md`: K-BanChan 프로젝트에 임하는 AI 에이전트들의 필수 준수 규칙
- `docs/PROJECT_STATUS.md`: (본 문서) 프로젝트의 현재 상태 및 인계 가이드
- `docs/MIGRATION_MAP.md`: 애플리케이션 데이터 구조 전환 시 매핑표

## 3. 최근 완료 (이번 세션)
- [Phase 3] 타입 통일 및 V2 마이그레이션 (`LocalizedBanchan` 도입)
- [x] 5-1. LocalizedBanchan + Recipe 통합 매핑
- [x] 5-2. Recipe 스키마 검증 (필드, 계층)
- [x] 5-3. CollectionPage + ItemList 구현 (Type/Group)
- [x] 5-4. 데이터 정합성 검증 (코드-이름 분리, 원문 일치)
- [x] 5-5. Article + 철학 DefinedTerm 구현 (정의/본문 분리 아키텍처)

### Phase 6: 콘텐츠 및 컴포넌트 고도화 (예정)
- [Phase 3] 모든 컴포넌트(`page.tsx`, `articles/[slug]/page.tsx`, `banchan/[slug]/page.tsx`, `IngredientsClient.tsx`, `/hot` 등)의 `as any` 캐스팅 100% 제거 완료
- [Phase 3] `/hot` 큐레이션을 `banchanSlugs` 기반의 "에디터 큐레이션"으로 전환 및 정책 반영 (2개 미만 번역 시 미노출)
- `tsc --noEmit` 무결성 검증 및 `npm run build` 오류 없는 상태 확보
- V1 데이터 파일의 잔재(`views_weekly`, `purchase_guide` 등)는 V2 코드베이스에 전혀 참조되지 않음을 최종 확인

## 4. 확정 결정사항 추가
- 영양 정보 미수록 (향후 식약처 등 공신력 출처 확보 시 재검토)
- 8번째 언어: 프랑스어(fr) 확정
- summary=본문, modified_recipe=응용조리법, description=155자 소개
- 발행 조건: publish-rules.ts가 단일 기준
- **U-KSC 코드 체계**: `UKSC-XX-NNN`, 조리법은 10개 (MU 무침, NA 나물 등)
- **MU/NA 판정 순서도**: 식물성 → 가공식품 → 가열 순으로 일관성 유지.
- **연번 규칙**: 초기 50개는 가나다순, 51번째 이후는 등록순. 기존 번호 변경 불가.
- **미번역 언어 처리**: A안 채택 (미번역 시 해당 언어 UI에서 반찬 노출 제외. 영어 폴백 안 함).
- **큐레이션 노출 기준**: 번역된 반찬이 2개 미만이면 큐레이션 자체를 노출하지 않음.
- **is_published 기본값**: `FALSE`
- **이미지 파일명**: ID 기반 (예: `banchan-01.webp`).
- **slug 규칙**: 기존 부여된 `slug`는 검색엔진 인덱싱 보존을 위해 절대로 변경 금지. 하이픈 규칙은 4자 이상 형태소 분리.
- **수익화 요소(광고 등)**: 전면 제거. (초기 트래픽 확보에 집중, 추후 재도입)
- **DeepL 문서 번역 API(파일- 현재 단계: Phase 7 (완료)
- 마지막 완료 작업: 6단계 지식/역참조 아키텍처 개편 및 7단계 구 데이터 파일 정리 완료
- 100% v2.0 단일 파이프라인 정립 (구조 작업 완료)
- 남은 주요 트랙: 콘텐츠 트랙 (이미지, 번역, 전문가 자문, 500개 확장)링크 삽입.
- **author 필드**: 비워둠. (실명 공개 및 저자 풀 확보 전까지 Schema에서 누락 처리)
- **aggregateRating (별점)**: 사용 금지. (실제 데이터가 모이기 전 허위 표시 방지)

## 5. 진행 중 / 미연결
- philosophy_index.json 생성되나 프론트엔드 미연결
- banchan-01.webp는 임시 이미지 (placeholder)

## 6. 다음 작업 (우선순위: Phase 4 3계층 네비게이션)
1. 신규 라우팅 설계: `/[locale]/banchan/group/[groupCode]`, `/[locale]/banchan/type/[typeCode]`
2. `group`, `type` slug 충돌 방지 및 `generateStaticParams` 분리
3. 찬품군/세부유형 페이지 레이블 표시 및 반찬 목록 렌더링
4. U-KSC v2.0 분류 체계를 통한 독립적 SEO 인덱싱 환경 구축
3. Recipe 스키마 파일럿 (banchan-01)
4. 8번째 언어(fr) 라우팅 반영
5. (이후) Word 문서 파이프라인, 번역 시스템

## 7. 미해결 과제
- 50개 반찬 조리법 단계 분할 작업 시 M코드 재검토 요망 (특히 김치류 등 원문에 발효 공정 기록이 부실하여 현재 M코드에 누락됨)
- Word 문서 마크다운 변환 시(mammoth) 표 내부 텍스트 누락 이슈 (파이프라인 보완 또는 별도 추출 필요). 냉면 문서 변환 결과 표 누락 없는지 재확인 요망.
- 이미지 59개 미확보
- 다국어 번역 (ko만 존재)
- 저자 실명 미확정 (author 필드 비어 있음)
- 애플리케이션 코드 전환 미완료

## 8. 구축된 명령어
- **`npm run data:build`**: `banchan.xlsx`를 JSON으로 빌드
- **`npm run data:validate`**: 데이터 무결성 검증
- **`npm run data:check`**: 빌드 및 검증(validate) 연속 실행
- **`npm run data:report`**: 반찬 번역 현황 및 발행 현황 통합 통계 확인
- **`npm run data:format`**: 반찬 엑셀 파일 유효성 검사 서식(틀 고정, 열 너비 등) 적용
- **`npm run content:build`**: `content.xlsx`에 등록된 Word(.docx) 문서를 마크다운으로 변환
- **`npm run content:translate`**: 엑셀 메타데이터(제목, 요약 등)를 DeepL API로 자동 번역
- **`npm run content:link`**: 마크다운 본문에 용어집(`glossary.xlsx`) 기반 고유명사 자동 링크 주입

## 9. 작업 원칙 (반드시 지킬 것)
- **검증 실패 시 우회 금지**: 더미 파일 생성이나 조건 완화로 에러를 피하지 마십시오.
- **빈 값이 잘못된 값보다 낫다**: 모르는 정보는 차라리 비워 두십시오.
- **정직한 보고**: 실행하지 않은 검증을 마쳤다고 거짓 보고하지 마십시오.
- **의사결정 준수**: 사업적 판단(신규 툴 도입, 정책 변경 등)은 임의로 결정하지 말고 사용자에게 반드시 질의하십시오.
- **8개 언어 전부 반영**: 일부만 처리하고 완료로 간주하면 안 됩니다.
- **기계번역 신뢰 주의**: 확신 없는 언어나 고유명사를 기계번역으로 채우고 검수 없이 배포하지 마십시오.

---

## 다음 세션 시작 시 사용할 프롬프트

```markdown
이전 세션에서 K-BanChan 프로젝트의 검증 로직 통합 및 애플리케이션 마이그레이션 준비를 완료했습니다. 
작업을 이어가기 위해 먼저 `docs/PROJECT_STATUS.md`를 읽어 프로젝트 현황과 최우선 다음 작업을 숙지해 주세요.

우선적으로 해야 할 일은 다음과 같습니다:
1. 편집자가 `banchan.xlsx`를 수정하여 `banchan-01`을 직접 완성했습니다. `npm run data:check` 및 `npm run data:report`를 실행하여 파이프라인이 정상적으로 검증하는지 확인하세요.
2. 검증이 통과하면 `docs/MIGRATION_MAP.md`를 기준으로 애플리케이션(프론트엔드) 코드를 신규 데이터 구조(`generated/banchan.json`)로 전환하는 작업을 시작하세요.
```
