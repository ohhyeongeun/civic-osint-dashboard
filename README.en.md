[한국어](README.md) | [English](README.en.md) | [简体中文](README.zh.md)

# Civic OSINT Dashboard

A **zero-dependency / offline-resilient static web app** (no external CDN) that automatically de-identifies (PII masking) citizen-reported regional, cyber, and safety issues, cross-verifies them across multiple sources, and visualizes them.

## Key Features

1. **Public Aggregated Dashboard**
   - Filters by region (`서울` Seoul, `대전` Daejeon, `부산` Busan, `경기` Gyeonggi, `인천` Incheon, `대구` Daegu, `광주` Gwangju, `기타` Other) · category (`인프라·교통` Infrastructure/Transport, `사이버·통신` Cyber/Telecom, `재난·안전` Disaster/Safety, `기타` Other) · verification status (`교차 검증 완료` Cross-verification complete, `검증 중` Verifying), plus keyword search
   - Charts of aggregated issues and cumulative report distribution by region, implemented with inline SVG and no external chart library
   - AI cross-analysis summary and a detail modal for de-identified individual reports (`Escape` to close and focus restoration supported)
   - Automatic saving to browser `localStorage`, sample data reset, and **JSON export** of the current dashboard snapshot

2. **Submit Report and Real-Time PII Auto-Masking**
   - Real-time detection and de-identification, in **both the report title and body**, of mobile/landline phone (`050x`, `080`, `070` included, with digit-boundary validation), email address, and resident registration number (Korean nationals/foreigners `[1-8]`) patterns
   - Offset-based tokenization so a user-entered literal `[연락처 비식별화]` ("[contact de-identified]") string is not falsely detected as an actual masking tag (`.pii-tag`)
   - HTML escaping and safe DOM APIs applied to all dynamic output to block stored/DOM XSS

3. **Verification Queue**
   - Computes similarity scores based on region, category, and keywords for received reports and recommends merging into existing issues
   - **Approve and merge into an existing issue** (keeps the "verification in progress" wording below 3 cumulative reports; promotes to cross-verification complete at 3 or more), **publish as a new issue**, and **reject** workflows, with conflict-free monotonically increasing IDs (`ISS-*`, `RAW-*`)

## Directory Structure

```text
.
├── index.html                   # Semantic markup & ARIA-accessible dashboard
├── styles.css                   # Standalone CSS with no external CDN dependency
├── src/
│   ├── engine.js                # UMD/CJS pure business logic (PII masking, similarity, state transitions, filtering)
│   └── app.js                   # UI rendering, SVG charts, local storage, JSON export, accessibility events
├── assets/
│   ├── logo-emblem.png          # Institutional emblem logo
│   └── hero-topo.jpg            # Topographic grid banner background image
├── test.cjs                     # Node.js built-in assert unit/security/structure tests
└── .github/workflows/ci-pages.yml
```

## Local Run and Tests

```bash
# Run unit tests (uses Node.js built-in assert; no separate package installation needed)
node test.cjs
```

As it consists only of static HTML/CSS/JS, you can open `index.html` with a local static server (e.g., `npx serve .` or `python -m http.server`) or deploy it directly to GitHub Pages.

## License

[MIT License](./LICENSE)
