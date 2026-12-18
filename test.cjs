'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine = require('./src/engine.js');

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test('escapeHtml neutralizes HTML/XSS special characters', () => {
  const payload = `<img src="x" onerror='alert("xss")'> & <script>evil()</script>`;
  const escaped = engine.escapeHtml(payload);
  assert.equal(
    escaped,
    '&lt;img src=&quot;x&quot; onerror=&#39;alert(&quot;xss&quot;)&#39;&gt; &amp; &lt;script&gt;evil()&lt;/script&gt;'
  );
  assert.equal(engine.escapeHtml(null), '');
  assert.equal(engine.escapeHtml(undefined), '');
});

test('maskPII detects domestic & foreign RRN ([1-8]), phones (incl. 050x/080), and emails with digit boundaries', () => {
  const res1 = engine.maskPII('내국인 900101-1234567, 외국인 950505-5123456, 000101-8123456');
  assert.equal(res1.counts.rrn, 3);
  assert.ok(!res1.maskedText.includes('900101'));
  assert.ok(!res1.maskedText.includes('950505'));
  assert.ok(!res1.maskedText.includes('000101'));
  assert.deepEqual(res1.detected, ['주민번호 3건']);

  const invalidRrn = engine.maskPII('코드 900101-9123456 및 긴숫자 190010112345678');
  assert.equal(invalidRrn.counts.rrn, 0);

  const phones = engine.maskPII('연락처010-4821-9032, 안심번호 0505-123-4567, 0502-1234-5678, 수신자부담 080-123-4567, 지역 032-555-1234');
  assert.equal(phones.counts.phone, 5);
  assert.ok(!phones.maskedText.includes('010-4821-9032'));
  assert.ok(!phones.maskedText.includes('0505-123-4567'));
  assert.ok(!phones.maskedText.includes('080-123-4567'));

  const boundary = engine.maskPII('주문번호 990101234567890 확인 바랍니다');
  assert.equal(boundary.counts.phone, 0);
  assert.equal(boundary.counts.rrn, 0);

  const email = engine.maskPII('회신: citizen_dj@example.com');
  assert.equal(email.counts.email, 1);
  assert.equal(email.maskedText, '회신: [이메일 비식별화]');
});

test('maskPII masks the full email when an RRN-shaped substring overlaps it', () => {
  const rrnLike = '900101' + '-' + '1234567';
  const res = engine.maskPII(`회신: citizen${rrnLike}@example.com 으로 연락 바랍니다`);
  assert.equal(res.counts.rrn, 1);
  assert.equal(res.counts.email, 1);
  assert.equal(res.maskedText, '회신: [주민번호 비식별화] 으로 연락 바랍니다');
  assert.ok(!res.maskedText.includes('citizen'));
  assert.ok(!res.maskedText.includes('example.com'));
  assert.ok(!res.htmlPreview.includes('example.com'));
});

test('inactive tab panels stay hidden despite stack utility styles', () => {
  const css = fs.readFileSync(path.join(__dirname, 'styles.css'), 'utf8');
  assert.match(css, /\.tab-panel:not\(\.active\)[^{]*\{[^}]*display:\s*none/);
  assert.match(css, /\.tab-panel\[hidden\][^{]*\{[^}]*display:\s*none/);
});

test('maskPII prevents literal mask tokens from triggering pii-tag and escapes XSS payloads', () => {
  const literal = engine.maskPII('사용자가 직접 입력한 [연락처 비식별화] 및 [이메일 비식별화]');
  assert.deepEqual(literal.detected, []);
  assert.equal(literal.htmlPreview.includes('pii-tag'), false);

  const mixed = engine.maskPII('<script>alert(1)</script> [연락처 비식별화] 실제 010-1111-2222');
  assert.equal(mixed.counts.phone, 1);
  assert.equal(mixed.htmlPreview.includes('<script>'), false);
  assert.ok(mixed.htmlPreview.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  const tagMatches = mixed.htmlPreview.match(/class="pii-tag"/g) || [];
  assert.equal(tagMatches.length, 1);
});

test('submitReport masks BOTH title and content and allocates monotonic collision-free IDs', () => {
  const state = engine.createInitialState();
  const r1 = engine.submitReport(state, {
    title: '긴급 제보 010-1234-5678 <img src=x onerror=alert(1)>',
    region: '기타',
    category: '기타',
    content: '연락 이메일 tester@example.org 로 주세요.'
  });
  assert.ok(r1);
  assert.equal(r1.report.id, 'RAW-2044');
  assert.equal(r1.report.title.includes('010-1234-5678'), false);
  assert.ok(r1.report.title.includes('[연락처 비식별화]'));
  assert.ok(r1.report.content.includes('[이메일 비식별화]'));
  assert.equal(r1.report.originalHadPii, true);
  assert.deepEqual(r1.detected, ['연락처 1건', '이메일 1건']);

  engine.rejectQueueItem(state, 'RAW-2044');
  const r2 = engine.submitReport(state, {
    title: '두 번째 제보',
    region: '기타',
    category: '재난·안전',
    content: '강원 지역 도로 파손'
  });
  assert.equal(r2.report.id, 'RAW-2045');
});

test('extractTokens and computeSimilarity rank matching regional/category issues higher', () => {
  const state = engine.createInitialState();
  const tokens = engine.extractTokens('대전 유성구 궁동 정전! a b');
  assert.deepEqual(tokens, ['대전', '유성구', '궁동', '정전']);

  const top = engine.getMatchSuggestions(state.issues, state.queue[0], 2);
  assert.ok(top.length >= 1);
  assert.equal(top[0].issue.id, 'ISS-101');
  assert.ok(top[0].score >= 80);
});

test('publishQueueItem, mergeQueueItem (<3 vs >=3 wording), rejectQueueItem, and monotonic ISS IDs', () => {
  const state = engine.createInitialState();

  const sub1 = engine.submitReport(state, {
    title: '강원 춘천 도로 포트홀 제보 1',
    region: '기타',
    category: '인프라·교통',
    content: '춘천 시내 도로 포트홀이 깊습니다.'
  });
  const pub1 = engine.publishQueueItem(state, sub1.report.id);
  assert.equal(pub1.issue.id, 'ISS-107');
  assert.equal(pub1.issue.status, '검증 중');
  assert.equal(pub1.issue.reportCount, 1);

  // Merge #2 -> total 2 (<3), must NOT say 교차 검증되었습니다
  const sub2 = engine.submitReport(state, {
    title: '강원 춘천 도로 포트홀 제보 2',
    region: '기타',
    category: '인프라·교통',
    content: '같은 구간 차량 타이어 파손 위험.'
  });
  const merge2 = engine.mergeQueueItem(state, sub2.report.id, pub1.issue.id);
  assert.equal(merge2.issue.reportCount, 2);
  assert.equal(merge2.issue.status, '검증 중');
  assert.ok(merge2.issue.aiSummary.includes('추가 제보가 병합되었습니다 (총 2건, 검증 진행 중)'));
  assert.equal(merge2.issue.aiSummary.includes('교차 검증되었습니다'), false);

  // Merge #3 -> total 3 (>=3), transitions to 교차 검증 완료
  const sub3 = engine.submitReport(state, {
    title: '강원 춘천 도로 포트홀 제보 3',
    region: '기타',
    category: '인프라·교통',
    content: '세 번째 목격 제보입니다.'
  });
  const merge3 = engine.mergeQueueItem(state, sub3.report.id, pub1.issue.id);
  assert.equal(merge3.issue.reportCount, 3);
  assert.equal(merge3.issue.status, '교차 검증 완료');
  assert.ok(merge3.issue.aiSummary.includes('총 3건으로 교차 검증되었습니다'));

  // Remove published issue and publish another -> ID must still advance monotonically to ISS-108
  state.issues = state.issues.filter(i => i.id !== 'ISS-107');
  const sub4 = engine.submitReport(state, {
    title: '신규 제보 4',
    region: '서울',
    category: '기타',
    content: '테스트 본문'
  });
  const pub2 = engine.publishQueueItem(state, sub4.report.id);
  assert.equal(pub2.issue.id, 'ISS-108');
});

test('filterIssues and computeRegionStats support 기타 region and search filters', () => {
  const state = engine.createInitialState();
  const sub = engine.submitReport(state, {
    title: '제주 지역 해상 강풍 특보 제보',
    region: '기타',
    category: '재난·안전',
    content: '제주항 인근 파도가 높습니다.'
  });
  engine.publishQueueItem(state, sub.report.id);

  const otherOnly = engine.filterIssues(state.issues, { region: '기타' });
  assert.equal(otherOnly.length, 1);
  assert.equal(otherOnly[0].region, '기타');

  const stats = engine.computeRegionStats(state.issues);
  const otherStat = stats.find(s => s.region === '기타');
  assert.ok(otherStat);
  assert.equal(otherStat.issueCount, 1);
  assert.equal(otherStat.reportCount, 1);

  const byKeyword = engine.filterIssues(state.issues, { search: '스미싱', status: '교차 검증 완료' });
  assert.equal(byKeyword.length, 1);
  assert.equal(byKeyword[0].id, 'ISS-102');
});

test('normalizeState sanitizes invalid values and preserves collision-free sequence counters', () => {
  const normalized = engine.normalizeState({
    activeTab: 'evil',
    issues: [{ id: 'ISS-250', title: '테스트', region: '없는지역', category: '없는카테고리', status: 'bad', reportCount: 0, trustScore: 999 }],
    queue: [{ id: 'RAW-3000', title: '대기', region: '서울', category: '기타', content: '본문' }],
    filters: { region: 'INVALID', category: 'ALL', status: 'INVALID', search: 'hi' },
    nextIssueSeq: 10,
    nextRawSeq: 5
  });

  assert.equal(normalized.activeTab, 'public');
  assert.equal(normalized.issues[0].region, '기타');
  assert.equal(normalized.issues[0].category, '기타');
  assert.equal(normalized.issues[0].status, '검증 중');
  assert.equal(normalized.issues[0].reportCount, 1);
  assert.equal(normalized.issues[0].trustScore, 100);
  assert.equal(normalized.filters.region, 'ALL');
  assert.equal(normalized.filters.status, 'ALL');
  assert.equal(normalized.nextIssueSeq, 251);
  assert.equal(normalized.nextRawSeq, 3001);
});

test('Static HTML, assets, offline resilience, and accessibility checks', () => {
  const root = __dirname;
  assert.ok(fs.existsSync(path.join(root, 'assets', 'logo-emblem.png')));
  assert.ok(fs.existsSync(path.join(root, 'assets', 'hero-topo.jpg')));
  assert.equal(fs.existsSync(path.join(root, 'civic-osint-dashboard.zip')), false);

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('src="assets/logo-emblem.png"'));
  assert.ok(html.includes('src="assets/hero-topo.jpg"'));
  assert.equal(html.includes('data:image/'), false);
  assert.equal(html.includes('cdn.tailwindcss.com'), false);
  assert.equal(html.includes('chart.js'), false);
  assert.equal(html.includes('fonts.googleapis.com'), false);
  assert.equal(/\son[a-z]+\s*=/i.test(html), false);

  assert.ok(html.includes('role="tablist"'));
  assert.ok(html.includes('role="tab"'));
  assert.ok(html.includes('role="tabpanel"'));
  assert.ok(html.includes('role="dialog"'));
  assert.ok(html.includes('aria-modal="true"'));
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('alt=""'));
  assert.ok(html.includes('<option value="기타">기타</option>'));
  assert.ok(html.includes('모바일 청첩장 스미싱 제보'));

  const appJs = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
  assert.equal(/onclick\s*=/i.test(appJs), false);
});

let passed = 0;
for (const t of tests) {
  t.fn();
  passed += 1;
  console.log(`PASS: ${t.name}`);
}
console.log(`\nAll ${passed} tests passed.`);
