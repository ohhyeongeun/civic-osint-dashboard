(function () {
  'use strict';

  const Engine = window.CivicOsintEngine;
  if (!Engine) {
    throw new Error('CivicOsintEngine이 로드되지 않았습니다.');
  }

  const STORAGE_KEY = 'civic_osint_dashboard_v2';

  const SAMPLES = {
    daejeon: {
      title: '대전 유성구 봉명동·궁동 일대 신호등 복구 확인 및 일부 골목 정전',
      region: '대전',
      category: '인프라·교통',
      content: '현재 유성구 궁동 로데오거리 메인 도로는 전력이 복구되었으나, 안쪽 빌라촌은 아직 정전입니다. 현장 사진이나 추가 제보가 필요하시면 010-4821-9032 또는 citizen_dj@example.com 으로 연락 주세요.'
    },
    smishing: {
      title: '서울 지역 모바일 청첩장 사칭 스미싱 링크 유포 제보',
      region: '서울',
      category: '사이버·통신',
      content: '오늘 오후 지인 번호(010-9912-3345)를 도용한 모바일 청첩장 스미싱 문자를 수신했습니다. 링크 클릭 시 악성 앱 설치를 유도하니 주의 바랍니다. 제보자 이메일: report.seoul@testmail.kr'
    },
    incheon: {
      title: '인천 송도 국제업무지구 교차로 도로 침하(싱크홀) 의심',
      region: '인천',
      category: '재난·안전',
      content: '송도 센트럴파크 인근 2차로 아스팔트가 약 40cm 정도 내려앉아 차량들이 급차선 변경을 하고 있습니다. 관할청 안전 조치가 시급해 보입니다. 목격자 연락처 032-555-1234.'
    }
  };

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return Engine.createInitialState();
      return Engine.normalizeState(JSON.parse(raw));
    } catch (_) {
      return Engine.createInitialState();
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore quota / private browsing errors
    }
  }

  let state = loadState();
  let lastFocusedBeforeModal = null;

  function getCategoryBadgeClass(cat) {
    if (cat === '재난·안전') return 'badge-safety';
    return '';
  }

  function getCategoryBarClass(cat) {
    switch (cat) {
      case '인프라·교통': return 'cat-fill-infra';
      case '사이버·통신': return 'cat-fill-cyber';
      case '재난·안전': return 'cat-fill-safety';
      default: return 'cat-fill-other';
    }
  }

  function updateNavBadges() {
    const pubBadge = document.getElementById('nav-badge-public');
    const queueBadge = document.getElementById('nav-badge-queue');
    if (pubBadge) pubBadge.textContent = String(state.issues.length);
    if (queueBadge) {
      queueBadge.textContent = String(state.queue.length);
      queueBadge.classList.toggle('is-empty', state.queue.length === 0);
    }
  }

  function renderKPIs() {
    const totalIssues = state.issues.length;
    const verifiedIssues = state.issues.filter(i => i.status === '교차 검증 완료').length;
    const verifiedRate = totalIssues > 0 ? Math.round((verifiedIssues / totalIssues) * 100) : 0;
    const totalReports = state.issues.reduce((sum, i) => sum + i.reportCount, 0);

    document.getElementById('kpi-total-issues').textContent = String(totalIssues);
    document.getElementById('kpi-verified-issues').textContent = String(verifiedIssues);
    document.getElementById('kpi-verified-rate').textContent = `(${verifiedRate}%)`;
    document.getElementById('kpi-total-reports').textContent = String(totalReports);
    document.getElementById('kpi-pending-count').textContent = String(state.queue.length);
  }

  function renderCategoryBreakdown() {
    const stats = Engine.computeCategoryStats(state.issues);
    const container = document.getElementById('category-breakdown');

    container.innerHTML = stats.map(row => `
      <div>
        <div class="cat-row-head">
          <span class="cat-name">${Engine.escapeHtml(row.category)}</span>
          <span class="cat-stat">${row.count}건 (${row.percent}%)</span>
        </div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill ${getCategoryBarClass(row.category)}" style="width: ${row.percent}%"></div>
        </div>
      </div>
    `).join('');
  }

  function renderRegionChart() {
    const container = document.getElementById('region-chart-container');
    if (!container) return;

    const stats = Engine.computeRegionStats(state.issues);
    const maxVal = Math.max(
      4,
      ...stats.map(s => Math.max(s.issueCount, s.reportCount))
    );
    const step = maxVal <= 8 ? 2 : Math.ceil(maxVal / 4);
    const yMax = Math.ceil(maxVal / step) * step;

    const svgW = 640;
    const svgH = 224;
    const padL = 34;
    const padR = 14;
    const padT = 16;
    const padB = 32;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;

    const ticks = [];
    for (let v = 0; v <= yMax; v += step) {
      ticks.push(v);
    }

    const gridLines = ticks.map(v => {
      const y = padT + plotH - (v / yMax) * plotH;
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${svgW - padR}" y2="${y.toFixed(1)}" stroke="#e5e5df" stroke-width="1" />
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#64748b" font-family="ui-monospace, monospace">${v}</text>
      `;
    }).join('');

    const slotW = plotW / stats.length;
    const barW = Math.min(20, Math.floor((slotW - 18) / 2));
    const barGap = 4;

    const bars = stats.map((s, idx) => {
      const cx = padL + slotW * idx + slotW / 2;
      const issueH = (s.issueCount / yMax) * plotH;
      const reportH = (s.reportCount / yMax) * plotH;

      const x1 = cx - barW - barGap / 2;
      const y1 = padT + plotH - issueH;
      const x2 = cx + barGap / 2;
      const y2 = padT + plotH - reportH;

      const safeRegion = Engine.escapeHtml(s.region);

      return `
        <g>
          <rect x="${x1.toFixed(1)}" y="${y1.toFixed(1)}" width="${barW}" height="${Math.max(0, issueH).toFixed(1)}" fill="#1b2a4a" rx="1">
            <title>${safeRegion} · 취합 이슈 ${s.issueCount}건</title>
          </rect>
          ${s.issueCount > 0 ? `<text x="${(x1 + barW / 2).toFixed(1)}" y="${(y1 - 4).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="#1b2a4a" font-family="ui-monospace, monospace">${s.issueCount}</text>` : ''}
          <rect x="${x2.toFixed(1)}" y="${y2.toFixed(1)}" width="${barW}" height="${Math.max(0, reportH).toFixed(1)}" fill="#94a3b8" rx="1">
            <title>${safeRegion} · 누적 제보 ${s.reportCount}건</title>
          </rect>
          ${s.reportCount > 0 ? `<text x="${(x2 + barW / 2).toFixed(1)}" y="${(y2 - 4).toFixed(1)}" text-anchor="middle" font-size="10" fill="#475569" font-family="ui-monospace, monospace">${s.reportCount}</text>` : ''}
          <text x="${cx.toFixed(1)}" y="${svgH - 10}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#334155">${safeRegion}</text>
        </g>
      `;
    }).join('');

    const summaryLabel = stats.map(s => `${s.region} 이슈 ${s.issueCount}건 제보 ${s.reportCount}건`).join(', ');

    container.innerHTML = `
      <svg class="region-chart-svg" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="지역별 취합 이슈 및 누적 제보 분포: ${Engine.escapeHtml(summaryLabel)}">
        ${gridLines}
        <line x1="${padL}" y1="${padT + plotH}" x2="${svgW - padR}" y2="${padT + plotH}" stroke="#cbd5e1" stroke-width="1" />
        ${bars}
      </svg>
    `;
  }

  function renderIssuesGrid() {
    const filtered = Engine.filterIssues(state.issues, state.filters);
    document.getElementById('filtered-count-label').textContent = `총 ${filtered.length}건 표시 중`;
    const grid = document.getElementById('issues-grid');

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <h3>조건에 일치하는 취합 이슈가 없습니다.</h3>
          <p>필터를 초기화하거나 다른 키워드로 검색해 보세요.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map(issue => {
      const isVerified = issue.status === '교차 검증 완료';
      const statusBadge = isVerified
        ? '<span class="badge badge-verified">✓ 교차 검증 완료</span>'
        : '<span class="badge badge-pending">◷ 검증 중</span>';

      return `
        <article class="issue-card">
          <div>
            <div class="card-meta-top">
              <div class="badge-group">
                ${statusBadge}
                <span class="badge badge-mono">${Engine.escapeHtml(issue.region)}</span>
                <span class="badge ${getCategoryBadgeClass(issue.category)}">${Engine.escapeHtml(issue.category)}</span>
              </div>
              <span class="card-time">${Engine.escapeHtml(issue.updatedAt)}</span>
            </div>

            <h3 class="issue-title">${Engine.escapeHtml(issue.title)}</h3>

            <div class="ai-summary-box">
              <div class="ai-summary-label">AI SYNTHESIS · 교차 분석 요약</div>
              <p class="ai-summary-text">${Engine.escapeHtml(issue.aiSummary)}</p>
            </div>
          </div>

          <div class="card-footer">
            <div class="card-metrics">
              <span>제보 <strong>${issue.reportCount}건</strong></span>
              <span class="metric-sep" aria-hidden="true">|</span>
              <span>신뢰도 <strong class="${isVerified ? 'is-verified' : 'is-pending'}">${issue.trustScore}%</strong></span>
            </div>
            <button
              type="button"
              data-issue-id="${Engine.escapeHtml(issue.id)}"
              class="link-btn open-issue-btn"
              aria-label="${Engine.escapeHtml(issue.title)} 상세 내역 보기"
            >
              상세 내역 →
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderQueue() {
    document.getElementById('queue-header-count').textContent = `${state.queue.length}건 대기`;
    const container = document.getElementById('queue-list');

    if (state.queue.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>대기 중인 제보가 모두 처리되었습니다</h3>
          <p>새로운 시민 제보를 업로드하거나 샘플 데이터를 초기화하여 다시 테스트할 수 있습니다.</p>
          <div class="empty-state-actions">
            <button type="button" data-empty-action="submit" class="btn btn-primary">새 제보 업로드</button>
            <button type="button" data-empty-action="reset" class="btn btn-secondary">샘플 데이터 복원</button>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = state.queue.map(item => {
      const suggestions = Engine.getMatchSuggestions(state.issues, item, 2);
      const topMatch = suggestions[0] || null;
      const safeRawId = Engine.escapeHtml(item.id);

      const piiBadge = item.originalHadPii
        ? `<span class="badge badge-pending">PII 마스킹 완료 (${Engine.escapeHtml((item.piiSummary || []).join(', '))})</span>`
        : '<span class="badge">개인정보 미포함</span>';

      const suggestionBox = topMatch
        ? `
          <div class="suggestion-box">
            <div class="suggestion-head">
              <span class="suggestion-score">유사 이슈 매칭 추천 (유사도 ${topMatch.score}%)</span>
              <span class="suggestion-reasons">${Engine.escapeHtml(topMatch.reasons.join(' · '))}</span>
            </div>
            <div class="suggestion-target">
              <span class="badge-mono" style="font-weight: 700;">[${Engine.escapeHtml(topMatch.issue.region)} · ${topMatch.issue.reportCount}건]</span>
              ${Engine.escapeHtml(topMatch.issue.title)}
            </div>
          </div>
        `
        : `
          <div class="suggestion-box is-none">
            유사도가 높은 기존 이슈가 없습니다. <strong>새 이슈로 발행</strong>하거나 아래에서 대상 이슈를 직접 선택해 병합할 수 있습니다.
          </div>
        `;

      const hasIssues = state.issues.length > 0;
      const issueOptions = hasIssues
        ? state.issues.map(iss => {
            const selected = topMatch && topMatch.issue.id === iss.id ? ' selected' : '';
            return `<option value="${Engine.escapeHtml(iss.id)}"${selected}>[${Engine.escapeHtml(iss.region)}] ${Engine.escapeHtml(iss.title)} (${iss.reportCount}건)</option>`;
          }).join('')
        : '<option value="">병합 가능한 기존 이슈 없음</option>';

      const selectId = `merge-select-${safeRawId}`;

      return `
        <article class="queue-card" data-raw-id="${safeRawId}">
          <div class="card-meta-top" style="margin-bottom: 0;">
            <div class="badge-group">
              <span class="badge badge-mono">${safeRawId}</span>
              <span class="badge">${Engine.escapeHtml(item.region)}</span>
              <span class="badge ${getCategoryBadgeClass(item.category)}">${Engine.escapeHtml(item.category)}</span>
              ${piiBadge}
            </div>
            <span class="card-time">접수: ${Engine.escapeHtml(item.submittedAt)}</span>
          </div>

          <div>
            <h3 class="issue-title" style="margin-bottom: 8px;">${Engine.escapeHtml(item.title)}</h3>
            <p class="queue-content-box">${Engine.escapeHtml(item.content)}</p>
          </div>

          ${suggestionBox}

          <div class="queue-action-bar">
            <div class="merge-select-group">
              <label for="${selectId}" class="merge-select-label">병합 대상:</label>
              <select id="${selectId}" class="field-select merge-target-select" aria-label="${safeRawId} 제보 병합 대상 이슈 선택" ${hasIssues ? '' : 'disabled'}>
                ${issueOptions}
              </select>
            </div>

            <div class="queue-btn-group">
              <button type="button" data-action="merge" data-id="${safeRawId}" class="btn btn-primary queue-action-btn" ${hasIssues ? '' : 'disabled'}>
                승인 및 기존 이슈에 병합
              </button>
              <button type="button" data-action="publish" data-id="${safeRawId}" class="btn btn-emerald queue-action-btn">
                새 이슈로 발행
              </button>
              <button type="button" data-action="reject" data-id="${safeRawId}" class="btn btn-danger-outline queue-action-btn">
                반려
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function syncFilterInputs() {
    document.getElementById('filter-search').value = state.filters.search;
    document.getElementById('filter-region').value = state.filters.region;
    document.getElementById('filter-category').value = state.filters.category;
    document.getElementById('filter-status').value = state.filters.status;
  }

  function renderAll() {
    updateNavBadges();
    renderKPIs();
    renderCategoryBreakdown();
    renderRegionChart();
    renderIssuesGrid();
    renderQueue();
    saveState();
  }

  function switchTab(tabName, options) {
    if (!Engine.TABS.includes(tabName)) return;
    state.activeTab = tabName;

    document.querySelectorAll('.tab-panel').forEach(panel => {
      const isActive = panel.id === `tab-${tabName}`;
      panel.classList.toggle('active', isActive);
      panel.hidden = !isActive;
    });

    document.querySelectorAll('.tab-btn').forEach(btn => {
      const isActive = btn.dataset.tab === tabName;
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      btn.setAttribute('tabindex', isActive ? '0' : '-1');
      if (isActive && options && options.focusTab) {
        btn.focus();
      }
    });

    if (tabName === 'public') {
      renderRegionChart();
    }
    saveState();
  }

  function showToast(message, type, actionLabel, onAction) {
    const tone = type || 'success';
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${tone}`;
    toast.setAttribute('role', 'status');

    const textSpan = document.createElement('span');
    textSpan.textContent = String(message);
    toast.appendChild(textSpan);

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action-btn';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        onAction();
        toast.remove();
      });
      toast.appendChild(btn);
    }

    container.appendChild(toast);
    window.setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 4500);
  }

  function openIssueModal(issueId) {
    const issue = state.issues.find(i => i.id === issueId);
    if (!issue) return;

    lastFocusedBeforeModal = document.activeElement;
    const isVerified = issue.status === '교차 검증 완료';

    document.getElementById('modal-badges').innerHTML = `
      <span class="badge ${isVerified ? 'badge-verified' : 'badge-pending'}">${Engine.escapeHtml(issue.status)}</span>
      <span class="badge badge-mono">${Engine.escapeHtml(issue.region)}</span>
      <span class="badge ${getCategoryBadgeClass(issue.category)}">${Engine.escapeHtml(issue.category)}</span>
    `;
    document.getElementById('modal-title').textContent = issue.title;
    document.getElementById('modal-summary').textContent = issue.aiSummary;
    document.getElementById('modal-report-count').textContent = `${issue.reportCount}건`;
    document.getElementById('modal-trust-score').textContent = `${issue.trustScore}%`;
    document.getElementById('modal-updated-at').textContent = issue.updatedAt;

    const listEl = document.getElementById('modal-reports-list');
    listEl.innerHTML = (issue.reports || []).map(r => `
      <div class="modal-report-item">
        <div class="modal-report-time">제보 시각: ${Engine.escapeHtml(r.time)} (비식별 처리됨)</div>
        <p class="modal-report-text">${Engine.escapeHtml(r.text)}</p>
      </div>
    `).join('');

    const modal = document.getElementById('issue-modal');
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.getElementById('modal-close-btn').focus();
  }

  function closeIssueModal() {
    const modal = document.getElementById('issue-modal');
    if (!modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
    }
    lastFocusedBeforeModal = null;
  }

  function handleQueueAction(action, rawId, targetIssueId) {
    if (action === 'merge') {
      const res = Engine.mergeQueueItem(state, rawId, targetIssueId);
      if (!res) return;
      renderAll();
      const shortTitle = res.issue.title.length > 18
        ? `${res.issue.title.slice(0, 18)}...`
        : res.issue.title;
      showToast(`"${shortTitle}" 이슈에 병합 완료!`, 'success', '대시보드 보기', () => switchTab('public'));
    } else if (action === 'publish') {
      const res = Engine.publishQueueItem(state, rawId);
      if (!res) return;
      renderAll();
      showToast(`새 이슈(${res.issue.id})로 공개 대시보드에 발행되었습니다.`, 'success', '대시보드 보기', () => switchTab('public'));
    } else if (action === 'reject') {
      const res = Engine.rejectQueueItem(state, rawId);
      if (!res) return;
      renderAll();
      showToast(`제보(${res.raw.id})가 반려 처리되었습니다.`, 'warning');
    }
  }

  function resetDemo() {
    state = Engine.createInitialState();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (_) {
      // Ignore storage error
    }
    syncFilterInputs();
    switchTab('public');
    renderAll();
    showToast('프로토타입 샘플 데이터가 초기화되었습니다.', 'success');
  }

  function exportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      summary: {
        totalIssues: state.issues.length,
        verifiedIssues: state.issues.filter(i => i.status === '교차 검증 완료').length,
        totalReports: state.issues.reduce((sum, i) => sum + i.reportCount, 0),
        pendingQueue: state.queue.length
      },
      regionStats: Engine.computeRegionStats(state.issues),
      issues: state.issues,
      queue: state.queue
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `civic-osint-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('현재 대시보드 스냅샷을 JSON 파일로 내보냈습니다.', 'success');
  }

  function updatePiiPreview() {
    const titleVal = document.getElementById('input-title').value;
    const contentVal = document.getElementById('input-content').value;
    const previewBox = document.getElementById('pii-preview-box');
    const statusBadge = document.getElementById('pii-status-badge');
    const detectedList = document.getElementById('pii-detected-list');

    if (!titleVal.trim() && !contentVal.trim()) {
      previewBox.textContent = '제보 제목이나 내용을 입력하면 이곳에 비식별화된 텍스트 미리보기가 표시됩니다.';
      statusBadge.textContent = '대기 중';
      statusBadge.className = 'badge badge-mono';
      detectedList.innerHTML = '';
      return;
    }

    const titleMask = Engine.maskPII(titleVal);
    const contentMask = Engine.maskPII(contentVal);

    const totalCounts = {
      rrn: titleMask.counts.rrn + contentMask.counts.rrn,
      phone: titleMask.counts.phone + contentMask.counts.phone,
      email: titleMask.counts.email + contentMask.counts.email
    };

    const detected = [];
    if (totalCounts.rrn > 0) detected.push(`주민번호 ${totalCounts.rrn}건`);
    if (totalCounts.phone > 0) detected.push(`연락처 ${totalCounts.phone}건`);
    if (totalCounts.email > 0) detected.push(`이메일 ${totalCounts.email}건`);

    const parts = [];
    if (titleVal.trim()) {
      parts.push(`
        <div class="pii-preview-section">
          <div class="pii-preview-field-label">TITLE</div>
          <div>${titleMask.htmlPreview}</div>
        </div>
      `);
    }
    if (contentVal.trim()) {
      parts.push(`
        <div class="pii-preview-section">
          <div class="pii-preview-field-label">CONTENT</div>
          <div>${contentMask.htmlPreview}</div>
        </div>
      `);
    }
    previewBox.innerHTML = parts.join('');

    if (detected.length > 0) {
      statusBadge.textContent = `${detected.length}종 탐지 · 마스킹`;
      statusBadge.className = 'badge badge-pending badge-mono';
      detectedList.innerHTML = detected.map(d =>
        `<span class="badge badge-pending">✓ ${Engine.escapeHtml(d)} 비식별화됨</span>`
      ).join('');
    } else {
      statusBadge.textContent = '개인정보 미검출';
      statusBadge.className = 'badge badge-verified badge-mono';
      detectedList.innerHTML = '<span class="badge badge-verified">✓ 안전 (PII 없음)</span>';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
    tabButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
      btn.addEventListener('keydown', e => {
        let nextIdx = null;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabButtons.length - 1;

        if (nextIdx !== null) {
          e.preventDefault();
          switchTab(tabButtons[nextIdx].dataset.tab, { focusTab: true });
        }
      });
    });

    document.getElementById('kpi-queue-card').addEventListener('click', () => switchTab('queue'));
    document.getElementById('btn-go-submit-from-queue').addEventListener('click', () => switchTab('submit'));
    document.getElementById('btn-reset-demo').addEventListener('click', resetDemo);
    document.getElementById('btn-reset-demo-desktop').addEventListener('click', resetDemo);
    document.getElementById('btn-export-json').addEventListener('click', exportJson);
    document.getElementById('btn-export-json-mobile').addEventListener('click', exportJson);

    document.getElementById('filter-search').addEventListener('input', e => {
      state.filters.search = e.target.value;
      renderIssuesGrid();
      saveState();
    });
    document.getElementById('filter-region').addEventListener('change', e => {
      state.filters.region = e.target.value;
      renderIssuesGrid();
      saveState();
    });
    document.getElementById('filter-category').addEventListener('change', e => {
      state.filters.category = e.target.value;
      renderIssuesGrid();
      saveState();
    });
    document.getElementById('filter-status').addEventListener('change', e => {
      state.filters.status = e.target.value;
      renderIssuesGrid();
      saveState();
    });
    document.getElementById('btn-clear-filters').addEventListener('click', () => {
      state.filters = { search: '', region: 'ALL', category: 'ALL', status: 'ALL' };
      syncFilterInputs();
      renderIssuesGrid();
      saveState();
    });

    document.getElementById('issues-grid').addEventListener('click', e => {
      const btn = e.target.closest('.open-issue-btn');
      if (btn) openIssueModal(btn.dataset.issueId);
    });

    document.getElementById('modal-close-btn').addEventListener('click', closeIssueModal);
    document.getElementById('issue-modal').addEventListener('click', e => {
      if (e.target.id === 'issue-modal') closeIssueModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeIssueModal();
    });

    document.getElementById('input-title').addEventListener('input', updatePiiPreview);
    document.getElementById('input-content').addEventListener('input', updatePiiPreview);

    document.querySelectorAll('.sample-fill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = SAMPLES[btn.dataset.sample];
        if (!s) return;
        document.getElementById('input-title').value = s.title;
        document.getElementById('input-region').value = s.region;
        document.getElementById('input-category').value = s.category;
        document.getElementById('input-content').value = s.content;
        updatePiiPreview();
      });
    });

    document.getElementById('report-form').addEventListener('submit', e => {
      e.preventDefault();
      const title = document.getElementById('input-title').value;
      const region = document.getElementById('input-region').value;
      const category = document.getElementById('input-category').value;
      const content = document.getElementById('input-content').value;

      const res = Engine.submitReport(state, { title, region, category, content });
      if (!res) return;

      document.getElementById('report-form').reset();
      updatePiiPreview();
      renderAll();

      showToast(
        res.detected.length > 0
          ? `개인정보(${res.detected.join(', ')}) 마스킹 후 검증 대기열에 등록되었습니다.`
          : '제보가 검증 대기열에 등록되었습니다.',
        'success',
        '대기열로 이동',
        () => switchTab('queue')
      );
    });

    document.getElementById('queue-list').addEventListener('click', e => {
      const emptyBtn = e.target.closest('[data-empty-action]');
      if (emptyBtn) {
        if (emptyBtn.dataset.emptyAction === 'submit') switchTab('submit');
        else if (emptyBtn.dataset.emptyAction === 'reset') resetDemo();
        return;
      }

      const btn = e.target.closest('.queue-action-btn');
      if (!btn || btn.disabled) return;
      const card = btn.closest('[data-raw-id]');
      const select = card ? card.querySelector('.merge-target-select') : null;
      const targetId = select ? select.value : null;
      handleQueueAction(btn.dataset.action, btn.dataset.id, targetId);
    });

    syncFilterInputs();
    switchTab(state.activeTab);
    renderAll();
    updatePiiPreview();
  });
})();
