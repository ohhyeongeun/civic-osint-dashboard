(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CivicOsintEngine = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const REGIONS = ['서울', '대전', '부산', '경기', '인천', '대구', '광주', '기타'];
  const CATEGORIES = ['인프라·교통', '사이버·통신', '재난·안전', '기타'];
  const STATUSES = ['교차 검증 완료', '검증 중'];
  const TABS = ['public', 'submit', 'queue'];

  const INITIAL_ISSUES = [
    {
      id: 'ISS-101',
      title: '대전 유성구 궁동·봉명동 일대 상가 및 신호등 정전',
      region: '대전',
      category: '인프라·교통',
      status: '교차 검증 완료',
      trustScore: 94,
      reportCount: 8,
      updatedAt: '12분 전',
      keywords: ['유성구', '궁동', '봉명동', '정전', '신호등', '전력', '복구'],
      aiSummary: '대전 유성구 궁동 로데오거리 및 봉명동 인근 교차로에서 오후 6시 40분경부터 약 25분간 전력 공급 중단이 다수 제보되었습니다. 한전 긴급 복구반이 현장에 출동했으며 주요 간선도로 신호등은 비상 전력으로 전환 중입니다.',
      reports: [
        { time: '18:45', text: '궁동 대학로 주변 상가 전체가 갑자기 소등되고 사거리 신호등도 꺼졌습니다. 차량 정체가 심합니다.' },
        { time: '18:52', text: '봉명동 우체국 네거리 쪽도 간판 불이 다 나갔어요. 경찰관 수신호 진행 중입니다.' },
        { time: '19:10', text: '일부 블록은 전기가 다시 들어왔는데 골목 가로등은 아직 복구 안 된 상태입니다.' }
      ]
    },
    {
      id: 'ISS-102',
      title: '모바일 청첩장·택배 반송 사칭 스미싱 URL 대량 유포',
      region: '서울',
      category: '사이버·통신',
      status: '교차 검증 완료',
      trustScore: 91,
      reportCount: 14,
      updatedAt: '28분 전',
      keywords: ['스미싱', '택배', '청첩장', '문자', '피싱', '링크', '악성앱'],
      aiSummary: '수도권 이용자를 중심으로 "주소지 불명확으로 택배 반송" 또는 "모바일 청첩장" 문구와 함께 단축 URL 클릭을 유도하는 스미싱 문자가 동시다발적으로 확산 중입니다. 클릭 시 악성 APK 설치를 유도하므로 즉시 삭제가 권고됩니다.',
      reports: [
        { time: '17:20', text: '[국외발신] 배송지 오류로 반송 예정이라는 문자에 이상한 단축 URL이 포함되어 있습니다.' },
        { time: '18:05', text: '지인 이름을 도용한 모바일 청첩장 문자가 여러 명에게 동시에 왔습니다. 링크 클릭 주의하세요.' }
      ]
    },
    {
      id: 'ISS-103',
      title: '서울 지하철 2호선 강남~역삼 구간 신호 장애로 열차 지연',
      region: '서울',
      category: '인프라·교통',
      status: '교차 검증 완료',
      trustScore: 89,
      reportCount: 6,
      updatedAt: '35분 전',
      keywords: ['2호선', '강남', '역삼', '지하철', '지연', '신호', '서행'],
      aiSummary: '퇴근 시간대 서울 지하철 2호선 내선순환 강남역~역삼역 구간에서 궤도 신호 이상이 감지되어 후속 열차가 10~15분가량 서행 운행 중입니다. 승강장 혼잡도가 높아 대체 교통수단 이용이 권장됩니다.',
      reports: [
        { time: '18:30', text: '강남역에서 내선 열차가 10분 넘게 출발하지 못하고 대기 중입니다.' },
        { time: '18:42', text: '역삼역 승강장 진입 열차 간격이 크게 벌어져 출구까지 줄이 길게 섰습니다.' }
      ]
    },
    {
      id: 'ISS-104',
      title: '부산 해운대구 광안대교 진입로 강풍 및 시설물 낙하 주의',
      region: '부산',
      category: '재난·안전',
      status: '교차 검증 완료',
      trustScore: 87,
      reportCount: 5,
      updatedAt: '1시간 전',
      keywords: ['부산', '해운대', '광안대교', '강풍', '낙하물', '통제', '안전'],
      aiSummary: '부산 해안가를 중심으로 순간풍속 18m/s 이상의 강풍이 불면서 광안대교 상판 진입로 인근 공사 가림막 일부가 흔들리고 있습니다. 대형 화물차 감속 및 안전거리 확보가 필요합니다.',
      reports: [
        { time: '18:10', text: '광안대교 해운대 방면 진입로 옆 임시 펜스가 바람에 심하게 기울어져 있습니다.' },
        { time: '18:22', text: '다리 위 횡풍이 매우 강해 차선 유지가 어렵습니다. 감속 안내 전광판 가동 중.' }
      ]
    },
    {
      id: 'ISS-105',
      title: '경기 성남시 분당구 일대 알뜰폰·일부 유선 인터넷 간헐적 끊김',
      region: '경기',
      category: '사이버·통신',
      status: '검증 중',
      trustScore: 68,
      reportCount: 2,
      updatedAt: '1시간 전',
      keywords: ['성남', '분당', '인터넷', '통신', '끊김', '지연', '와이파이'],
      aiSummary: '분당구 서현동·정자동 일대에서 유선 인터넷 패킷 손실 및 모바일 데이터 지연 현상이 2건 제보되었습니다. 추가 제보 수집 및 통신사 공지 여부를 교차 확인 중입니다.',
      reports: [
        { time: '18:00', text: '정자동 오피스텔인데 오후 6시 이후부터 인터넷이 2~3분 간격으로 끊깁니다.' },
        { time: '18:15', text: '서현역 근처 카페에서도 결제 단말기 통신 연결이 지연되고 있습니다.' }
      ]
    },
    {
      id: 'ISS-106',
      title: '인천 남동구 공단 인근 도로 상수도관 누수 및 도로 결빙 우려',
      region: '인천',
      category: '재난·안전',
      status: '검증 중',
      trustScore: 64,
      reportCount: 2,
      updatedAt: '2시간 전',
      keywords: ['인천', '남동구', '상수도', '누수', '도로', '결빙', '침수'],
      aiSummary: '인천 남동구 남동공단 진입 도로 1차로에서 상수도 누수로 추정되는 물고임 현상이 보고되었습니다. 야간 기온 하강에 따른 블랙아이스 발생 가능성이 있어 관할 구청 확인이 진행 중입니다.',
      reports: [
        { time: '17:40', text: '남동공단 사거리 우회전 구간 도로 틈에서 물이 계속 솟아오르고 있습니다.' }
      ]
    }
  ];

  const INITIAL_QUEUE = [
    {
      id: 'RAW-2041',
      title: '유성구 궁동 사거리 아직도 일부 상가 정전 및 신호 복구 지연',
      region: '대전',
      category: '인프라·교통',
      content: '방금 궁동 로데오거리 지나왔는데 편의점 쪽은 불이 들어왔지만 골목 안쪽 건물들은 여전히 정전 상태입니다. 현장 안내 필요하시면 [연락처 비식별화] 으로 연락 주세요.',
      originalHadPii: true,
      piiSummary: ['연락처 1건 마스킹'],
      submittedAt: '3분 전'
    },
    {
      id: 'RAW-2042',
      title: '분당 서현동 아파트 단지 유선 인터넷 접속 불량 지속',
      region: '경기',
      category: '사이버·통신',
      content: '서현동 시범단지 일대 유선 인터넷이 계속 끊겨 재택근무가 어렵습니다. 고객센터 접수 내역 공유 원하시면 [이메일 비식별화] 로 회신 부탁드립니다.',
      originalHadPii: true,
      piiSummary: ['이메일 1건 마스킹'],
      submittedAt: '7분 전'
    },
    {
      id: 'RAW-2043',
      title: '대구 수성구 범어네거리 인근 가로수 강풍 전도 위험',
      region: '대구',
      category: '재난·안전',
      content: '범어네거리 3번 출구 앞 인도 가로수 지지대가 부러져 차도 쪽으로 기울어져 있습니다. 보행자 통행이 위험해 보입니다.',
      originalHadPii: false,
      piiSummary: [],
      submittedAt: '15분 전'
    }
  ];

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const PII_RULES = [
    {
      key: 'rrn',
      name: '주민번호',
      label: '[주민번호 비식별화]',
      priority: 1,
      regex: /(?<!\d)\d{6}[-.\s]?[1-8]\d{6}(?!\d)/g
    },
    {
      key: 'phone',
      name: '연락처',
      label: '[연락처 비식별화]',
      priority: 2,
      regex: /(?<!\d)(?:01[016789]|02|0[3-6][1-5]|050\d|070|080)[-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)/g
    },
    {
      key: 'email',
      name: '이메일',
      label: '[이메일 비식별화]',
      priority: 3,
      regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
    }
  ];

  function maskPII(rawText) {
    if (rawText === null || rawText === undefined || rawText === '') {
      return {
        maskedText: '',
        htmlPreview: '',
        detected: [],
        counts: { rrn: 0, phone: 0, email: 0 }
      };
    }

    const source = String(rawText);
    const candidates = [];

    for (const rule of PII_RULES) {
      rule.regex.lastIndex = 0;
      let match;
      while ((match = rule.regex.exec(source)) !== null) {
        candidates.push({
          start: match.index,
          end: match.index + match[0].length,
          key: rule.key,
          label: rule.label,
          priority: rule.priority
        });
      }
    }

    // Merge overlapping candidates into their union span so that accepting a
    // narrower high-priority match (e.g. an RRN-shaped substring inside an
    // email address) never leaves the remainder of a wider detected match
    // unmasked. The merged span takes the highest-precedence label
    // (RRN > phone > email) and counts every detected match.
    candidates.sort((a, b) => {
      if (a.start !== b.start) return a.start - b.start;
      return b.end - a.end;
    });

    const accepted = [];
    for (const cand of candidates) {
      const last = accepted[accepted.length - 1];
      if (last && cand.start < last.end) {
        last.end = Math.max(last.end, cand.end);
        if (cand.priority < last.priority) {
          last.key = cand.key;
          last.label = cand.label;
          last.priority = cand.priority;
        }
        last.keys.push(cand.key);
      } else {
        accepted.push({ ...cand, keys: [cand.key] });
      }
    }

    const counts = { rrn: 0, phone: 0, email: 0 };
    let maskedText = '';
    let htmlPreview = '';
    let cursor = 0;

    for (const span of accepted) {
      const plainChunk = source.slice(cursor, span.start);
      maskedText += plainChunk + span.label;
      htmlPreview += escapeHtml(plainChunk) + `<span class="pii-tag">${span.label}</span>`;
      for (const key of span.keys) counts[key] += 1;
      cursor = span.end;
    }

    const trailing = source.slice(cursor);
    maskedText += trailing;
    htmlPreview += escapeHtml(trailing);

    const detected = [];
    if (counts.rrn > 0) detected.push(`주민번호 ${counts.rrn}건`);
    if (counts.phone > 0) detected.push(`연락처 ${counts.phone}건`);
    if (counts.email > 0) detected.push(`이메일 ${counts.email}건`);

    return { maskedText, htmlPreview, detected, counts };
  }

  function extractTokens(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^\w가-힣\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 2);
  }

  function computeSimilarity(rawReport, issue) {
    let score = 0;
    const reasons = [];

    if (rawReport.region === issue.region) {
      score += 35;
      reasons.push(`동일 지역(${issue.region})`);
    }

    if (rawReport.category === issue.category) {
      score += 25;
      reasons.push('동일 카테고리');
    }

    const reportText = `${rawReport.title || ''} ${rawReport.content || ''}`.toLowerCase();
    const matchedKeywords = (issue.keywords || []).filter(kw =>
      kw && reportText.includes(String(kw).toLowerCase())
    );

    const issueTokens = extractTokens(issue.title);
    const reportTokens = extractTokens(reportText);
    const overlapTokens = issueTokens.filter(t =>
      reportTokens.some(rt => rt.includes(t) || t.includes(rt))
    );

    const combinedHits = Array.from(new Set([...matchedKeywords, ...overlapTokens]));
    if (combinedHits.length > 0) {
      const kwScore = Math.min(40, combinedHits.length * 14);
      score += kwScore;
      reasons.push(`키워드 일치: ${combinedHits.slice(0, 3).join(', ')}`);
    }

    return {
      issue,
      score: Math.min(99, score),
      reasons
    };
  }

  function getMatchSuggestions(issues, rawReport, limit) {
    const maxItems = typeof limit === 'number' && limit > 0 ? limit : 2;
    return (issues || [])
      .map(issue => computeSimilarity(rawReport, issue))
      .filter(m => m.score >= 35)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxItems);
  }

  function parseNumericSuffix(id, prefix) {
    if (typeof id !== 'string' || !id.startsWith(prefix)) return 0;
    const n = parseInt(id.slice(prefix.length), 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function computeNextSeq(items, prefix, floor) {
    let maxVal = floor - 1;
    for (const item of items || []) {
      const n = parseNumericSuffix(item && item.id, prefix);
      if (n > maxVal) maxVal = n;
    }
    return maxVal + 1;
  }

  function createInitialState() {
    const issues = deepClone(INITIAL_ISSUES);
    const queue = deepClone(INITIAL_QUEUE);
    return {
      activeTab: 'public',
      issues,
      queue,
      filters: {
        search: '',
        region: 'ALL',
        category: 'ALL',
        status: 'ALL'
      },
      nextIssueSeq: computeNextSeq(issues, 'ISS-', 101),
      nextRawSeq: computeNextSeq(queue, 'RAW-', 2041)
    };
  }

  function normalizeState(raw) {
    const fallback = createInitialState();
    if (!raw || typeof raw !== 'object') return fallback;

    const activeTab = TABS.includes(raw.activeTab) ? raw.activeTab : 'public';
    const issues = Array.isArray(raw.issues)
      ? raw.issues
          .filter(i => i && typeof i === 'object' && typeof i.id === 'string' && typeof i.title === 'string')
          .map(i => ({
            id: i.id,
            title: String(i.title),
            region: REGIONS.includes(i.region) ? i.region : '기타',
            category: CATEGORIES.includes(i.category) ? i.category : '기타',
            status: STATUSES.includes(i.status) ? i.status : '검증 중',
            trustScore: Number.isFinite(Number(i.trustScore)) ? Math.max(0, Math.min(100, Number(i.trustScore))) : 60,
            reportCount: Number.isFinite(Number(i.reportCount)) ? Math.max(1, Math.floor(Number(i.reportCount))) : 1,
            updatedAt: typeof i.updatedAt === 'string' ? i.updatedAt : '방금 전',
            keywords: Array.isArray(i.keywords) ? i.keywords.map(String) : [],
            aiSummary: typeof i.aiSummary === 'string' ? i.aiSummary : '',
            reports: Array.isArray(i.reports)
              ? i.reports
                  .filter(r => r && typeof r === 'object')
                  .map(r => ({
                    time: typeof r.time === 'string' ? r.time : '방금 전',
                    text: typeof r.text === 'string' ? r.text : ''
                  }))
              : []
          }))
      : fallback.issues;

    const queue = Array.isArray(raw.queue)
      ? raw.queue
          .filter(q => q && typeof q === 'object' && typeof q.id === 'string' && typeof q.title === 'string')
          .map(q => ({
            id: q.id,
            title: String(q.title),
            region: REGIONS.includes(q.region) ? q.region : '기타',
            category: CATEGORIES.includes(q.category) ? q.category : '기타',
            content: typeof q.content === 'string' ? q.content : '',
            originalHadPii: Boolean(q.originalHadPii),
            piiSummary: Array.isArray(q.piiSummary) ? q.piiSummary.map(String) : [],
            submittedAt: typeof q.submittedAt === 'string' ? q.submittedAt : '방금 전'
          }))
      : fallback.queue;

    const rawFilters = raw.filters && typeof raw.filters === 'object' ? raw.filters : {};
    const filters = {
      search: typeof rawFilters.search === 'string' ? rawFilters.search : '',
      region: rawFilters.region === 'ALL' || REGIONS.includes(rawFilters.region) ? rawFilters.region : 'ALL',
      category: rawFilters.category === 'ALL' || CATEGORIES.includes(rawFilters.category) ? rawFilters.category : 'ALL',
      status: rawFilters.status === 'ALL' || STATUSES.includes(rawFilters.status) ? rawFilters.status : 'ALL'
    };

    const minIssueSeq = computeNextSeq(issues, 'ISS-', 101);
    const minRawSeq = computeNextSeq(queue, 'RAW-', 2041);
    const nextIssueSeq = Number.isInteger(raw.nextIssueSeq) && raw.nextIssueSeq >= minIssueSeq
      ? raw.nextIssueSeq
      : minIssueSeq;
    const nextRawSeq = Number.isInteger(raw.nextRawSeq) && raw.nextRawSeq >= minRawSeq
      ? raw.nextRawSeq
      : minRawSeq;

    return {
      activeTab,
      issues,
      queue,
      filters,
      nextIssueSeq,
      nextRawSeq
    };
  }

  function submitReport(state, payload) {
    const rawTitle = String((payload && payload.title) || '').trim();
    const rawContent = String((payload && payload.content) || '').trim();
    if (!rawTitle || !rawContent) {
      return null;
    }

    const region = REGIONS.includes(payload.region) ? payload.region : '기타';
    const category = CATEGORIES.includes(payload.category) ? payload.category : '기타';

    const titleMask = maskPII(rawTitle);
    const contentMask = maskPII(rawContent);

    const totalCounts = {
      rrn: titleMask.counts.rrn + contentMask.counts.rrn,
      phone: titleMask.counts.phone + contentMask.counts.phone,
      email: titleMask.counts.email + contentMask.counts.email
    };

    const detected = [];
    if (totalCounts.rrn > 0) detected.push(`주민번호 ${totalCounts.rrn}건`);
    if (totalCounts.phone > 0) detected.push(`연락처 ${totalCounts.phone}건`);
    if (totalCounts.email > 0) detected.push(`이메일 ${totalCounts.email}건`);

    const minRawSeq = computeNextSeq(state.queue, 'RAW-', 2041);
    if (!Number.isInteger(state.nextRawSeq) || state.nextRawSeq < minRawSeq) {
      state.nextRawSeq = minRawSeq;
    }
    const id = `RAW-${state.nextRawSeq}`;
    state.nextRawSeq += 1;

    const report = {
      id,
      title: titleMask.maskedText,
      region,
      category,
      content: contentMask.maskedText,
      originalHadPii: detected.length > 0,
      piiSummary: detected.map(d => `${d} 마스킹`),
      submittedAt: '방금 전'
    };

    state.queue.unshift(report);
    return {
      report,
      detected,
      counts: totalCounts,
      titleMask,
      contentMask
    };
  }

  function mergeQueueItem(state, rawId, targetIssueId) {
    const idx = state.queue.findIndex(r => r.id === rawId);
    if (idx === -1) return null;
    const target = state.issues.find(i => i.id === targetIssueId);
    if (!target) return null;

    const raw = state.queue[idx];
    target.reportCount += 1;
    target.updatedAt = '방금 전';
    target.trustScore = Math.min(99, target.trustScore + (target.status === '검증 중' ? 14 : 2));
    if (target.reportCount >= 3) {
      target.status = '교차 검증 완료';
    }

    if (!Array.isArray(target.reports)) target.reports = [];
    target.reports.unshift({
      time: '방금 전',
      text: raw.content
    });

    const mergeNote = target.reportCount >= 3
      ? `[추가 취합] "${raw.title}" 관련 제보가 병합되어 총 ${target.reportCount}건으로 교차 검증되었습니다.`
      : `[추가 취합] "${raw.title}" 관련 추가 제보가 병합되었습니다 (총 ${target.reportCount}건, 검증 진행 중).`;

    target.aiSummary = target.aiSummary ? `${target.aiSummary} ${mergeNote}` : mergeNote;
    state.queue.splice(idx, 1);

    return { issue: target, raw };
  }

  function publishQueueItem(state, rawId) {
    const idx = state.queue.findIndex(r => r.id === rawId);
    if (idx === -1) return null;

    const raw = state.queue[idx];
    const minIssueSeq = computeNextSeq(state.issues, 'ISS-', 101);
    if (!Number.isInteger(state.nextIssueSeq) || state.nextIssueSeq < minIssueSeq) {
      state.nextIssueSeq = minIssueSeq;
    }
    const id = `ISS-${state.nextIssueSeq}`;
    state.nextIssueSeq += 1;

    const snippet = raw.content.length > 85 ? `${raw.content.slice(0, 85)}...` : raw.content;
    const newIssue = {
      id,
      title: raw.title,
      region: raw.region,
      category: raw.category,
      status: '검증 중',
      trustScore: 62,
      reportCount: 1,
      updatedAt: '방금 전',
      keywords: extractTokens(raw.title).slice(0, 5),
      aiSummary: `${raw.region} 지역(${raw.category})에서 신규 접수된 제보입니다. "${snippet}" 추가 교차 제보를 수집하고 있습니다.`,
      reports: [{ time: '방금 전', text: raw.content }]
    };

    state.issues.unshift(newIssue);
    state.queue.splice(idx, 1);

    return { issue: newIssue, raw };
  }

  function rejectQueueItem(state, rawId) {
    const idx = state.queue.findIndex(r => r.id === rawId);
    if (idx === -1) return null;
    const [raw] = state.queue.splice(idx, 1);
    return { raw };
  }

  function filterIssues(issues, filters) {
    const f = filters || {};
    const search = String(f.search || '').trim().toLowerCase();
    const region = f.region || 'ALL';
    const category = f.category || 'ALL';
    const status = f.status || 'ALL';

    return (issues || []).filter(issue => {
      if (region !== 'ALL' && issue.region !== region) return false;
      if (category !== 'ALL' && issue.category !== category) return false;
      if (status !== 'ALL' && issue.status !== status) return false;
      if (search) {
        const hay = `${issue.title} ${issue.aiSummary} ${issue.region} ${issue.category} ${(issue.keywords || []).join(' ')}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });
  }

  function computeRegionStats(issues) {
    const list = Array.isArray(issues) ? issues : [];
    return REGIONS.map(region => {
      const matched = list.filter(i => i.region === region);
      return {
        region,
        issueCount: matched.length,
        reportCount: matched.reduce((sum, i) => sum + (Number(i.reportCount) || 0), 0)
      };
    });
  }

  function computeCategoryStats(issues) {
    const list = Array.isArray(issues) ? issues : [];
    const total = list.length || 1;
    return CATEGORIES.map(category => {
      const count = list.filter(i => i.category === category).length;
      return {
        category,
        count,
        percent: Math.round((count / total) * 100)
      };
    });
  }

  return {
    REGIONS,
    CATEGORIES,
    STATUSES,
    TABS,
    INITIAL_ISSUES,
    INITIAL_QUEUE,
    escapeHtml,
    maskPII,
    extractTokens,
    computeSimilarity,
    getMatchSuggestions,
    createInitialState,
    normalizeState,
    submitReport,
    mergeQueueItem,
    publishQueueItem,
    rejectQueueItem,
    filterIssues,
    computeRegionStats,
    computeCategoryStats
  };
}));
