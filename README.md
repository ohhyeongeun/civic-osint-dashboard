[한국어](README.md) | [English](README.en.md) | [简体中文](README.zh.md)

# 민간 정보 취합 대시보드 (Civic OSINT Dashboard)

시민 제보 기반 지역·사이버·안전 이슈를 자동 비식별화(PII Masking)하고 다중 출처 교차 검증을 거쳐 시각화하는 **외부 CDN 무의존(Zero-Dependency / Offline-Resilient) 정적 웹 앱**입니다.

## 주요 기능

1. **공개 취합 대시보드 (Public Aggregated Dashboard)**
   - 지역(`서울`, `대전`, `부산`, `경기`, `인천`, `대구`, `광주`, `기타`) · 카테고리(`인프라·교통`, `사이버·통신`, `재난·안전`, `기타`) · 검증 상태(`교차 검증 완료`, `검증 중`) 필터 및 키워드 검색
   - 외부 차트 라이브러리 없이 인라인 SVG로 구현한 지역별 취합 이슈·누적 제보 분포 차트
   - AI 교차 분석 요약 및 비식별 개별 제보 내역 상세 모달(`Escape` 닫기·포커스 복원 지원)
   - 브라우저 `localStorage` 자동 저장, 샘플 데이터 초기화, 현재 대시보드 스냅샷 **JSON 내보내기**

2. **제보 업로드 및 실시간 PII 자동 마스킹 (Submit Report)**
   - 제보 **제목과 본문 모두**에서 휴대전화·유선전화(`050x`, `080`, `070` 포함, 숫자 경계 검증), 이메일 주소, 주민등록번호(내국인·외국인 `[1-8]`) 패턴을 실시간 탐지·비식별화
   - 사용자가 입력한 리터럴 `[연락처 비식별화]` 문자열은 실제 마스킹 태그(`.pii-tag`)로 오탐지하지 않도록 오프셋 기반 토크나이징 적용
   - 모든 동적 출력에 HTML 이스케이프 및 안전한 DOM API를 적용해 저장형/DOM XSS 차단

3. **검증 대기열 (Verification Queue)**
   - 접수된 제보에 대해 지역·카테고리·키워드 기반 유사도 점수를 산출해 기존 이슈 병합 추천
   - **승인 및 기존 이슈에 병합**(누적 3건 미만 시 검증 진행 중 문구 유지, 3건 이상 시 교차 검증 완료 승격), **새 이슈로 발행**, **반려** 워크플로와 충돌 없는 단조 증가 ID(`ISS-*`, `RAW-*`) 관리

## 디렉터리 구조

```text
.
├── index.html                   # 시맨틱 마크업 & ARIA 접근성 적용 대시보드
├── styles.css                   # 외부 CDN 무의존 독립 CSS
├── src/
│   ├── engine.js                # UMD/CJS 순수 비즈니스 로직 (PII 마스킹, 유사도, 상태 전이, 필터링)
│   └── app.js                   # UI 렌더링, SVG 차트, 로컬 저장, JSON 내보내기, 접근성 이벤트
├── assets/
│   ├── logo-emblem.png          # 기관 엠블럼 로고
│   └── hero-topo.jpg            # 지형 격자 배너 배경 이미지
├── test.cjs                     # Node.js 기본 assert 단위·보안·구조 테스트
└── .github/workflows/ci-pages.yml
```

## 로컬 실행 및 테스트

```bash
# 단위 테스트 실행 (Node.js 내장 assert 사용, 별도 패키지 설치 불필요)
node test.cjs
```

정적 HTML/CSS/JS로만 구성되어 있어 `index.html`을 로컬 정적 서버(예: `npx serve .` 또는 `python -m http.server`)로 열거나 GitHub Pages로 바로 배포할 수 있습니다.

## 라이선스

[MIT License](./LICENSE)
