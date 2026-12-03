/* Tổng quan + Báo cáo theo Backlog W1_T10 (T16 B3, plan docs/dtms/prototype-W1T10-backlog-chuan-bi.md §2k) — màn tĩnh (D-17).
   Khuôn: repo-khcn-hr-tools-fe features/reporting/report-dashboard (khối lọc trắng, tiêu đề 22px, biểu đồ vẽ bằng phần tử thường như
   monthly-allocation-chart / cpnc-usage-chart, bảng có "Xuất báo cáo") + app-tabs; ô chỉ số theo ô của ecat common-catalog/overview.
   S4: mọi số liệu tính từ cùng dữ liệu nghiệp vụ của prototype (ĐXMS, KĐT, KHLCNT, gói thầu, hợp đồng, Giám sát tiến trình).
   SCR-92 #/tong-quan, SCR-93 #/bao-cao/<nhóm>. */
(function () {
  const D = window.D, Flow = window.Flow, S = window.Screens;
  const { esc, icon, ty, vSelect, badge, toast, pager } = window.UI;
  const rerender = () => window.App.render();
  const head = (o) => S.head(o);
  const K = () => window.Thau.kit;
  const HD = () => window.HopDong;
  const r2 = (n) => Math.round(n * 100) / 100;
  const dk = (s) => { const [d, m, y] = String(s || '').split('/'); return y ? `${y}${m}${d}` : ''; };
  const yearOf = (s) => String(s || '').split('/')[2] || '';
  const KIND = { DXMS: 'ĐXMS', KDT: 'Khoản đầu tư', KHLCNT: 'KHLCNT', GOI: 'Gói thầu', HD: 'Hợp đồng' };
  const GRP = { run: 'Đang xử lý', done: 'Hoàn thành', stop: 'Dừng / huỷ' };
  /* Bảng màu biểu đồ: 4 ô đầu của bảng categorical tham chiếu (skill dataviz, validator PASS; tương phản thấp → luôn in nhãn số). */
  const C = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100'];

  /* ---------- Dữ liệu hợp nhất ---------- */
  /* T48 / T49 (T34, D-85…D-89; SRS 12 V0.4): ĐXMS theo trạng thái dxmsMeta — Đã phê duyệt, Đang điều chỉnh, Đã được điều chỉnh đều là "đã phê duyệt" (nhóm Hoàn thành);
     Chưa khởi tạo (Lưu nháp, chưa Gửi) = draft, không vào chỉ tiêu trừ khi lọc đúng trạng thái đó (applyF).
     Giá trị: mỗi chuỗi điều chỉnh (root) chỉ cộng **bản hiệu lực** — bản đã duyệt còn hiệu lực (OK / DC); chuỗi chưa có bản duyệt thì cộng bản đang chạy (inV).
     Phát sinh điều chỉnh (Q2 T49): theo ĐXMS gốc của chuỗi (chain), số lần = số ĐXMS có adjFrom. */
  const DX_GRP = { NEW: 'run', PD: 'run', OK: 'done', DC: 'done', SUP: 'done', STOP: 'stop' };
  const HS_KDT = { CT: 'Hồ sơ phê duyệt chủ trương KĐT', KDT: 'Hồ sơ phê duyệt KĐT', NONE: 'Chưa có hồ sơ' };
  function facts() {
    const cases = S.allCases(), cat = K().cat;
    const dxr = Flow.dxmsAll().map((x) => ({ x, m: S.dxmsMeta(x, cases), root: x.root || (x.adjFrom ? (Flow.dxmsChain(x.code)[0] || {}).code || x.adjFrom : x.code) }));
    const chainOk = new Set(dxr.filter((o) => o.m.approved).map((o) => o.root));
    const chainAdj = new Set(dxr.filter((o) => o.x.adjFrom && o.m.state !== 'NEW').map((o) => o.root));
    const dx = dxr.map(({ x, m, root }) => {
      const nv = D.nvOf(x.nv) || {}, draft = m.state === 'NEW';
      /* T70 (SRS 31 V0.4): lĩnh vực rỗng = "Lĩnh vực khác" (D-120); nguồn kinh phí = nguồn vốn của ĐXMS, mặc định theo đề tài (BR-BDX-C-05); cột Đề tài / dự án "{mã} — {tên}". */
      return { kind: 'DXMS', code: x.code, title: x.title, href: 'dxms/' + encodeURIComponent(x.code), unit: x.unit, field: nv.field || 'KHAC', fund: x.fund || nv.fund || 'CPTX',
        mission: x.nv ? x.nv + (nv.name ? ' — ' + nv.name : '') : null, adjN: x.adjN || 0,
        st: S.DXMS_STATUS[m.state][0], state: m.state, grp: DX_GRP[m.state], draft, value: m.value, inV: !draft && (!chainOk.has(root) || m.state === 'OK' || m.state === 'DC'),
        date: x.created, adj: !!x.adjFrom, adjFrom: x.adjFrom || null, chain: root, adjChain: chainAdj.has(root), approved: m.approved };
    });
    /* T49 Q3 (D-104): lĩnh vực = trường Lĩnh vực của KĐT; nguồn kinh phí = nguồn của đề tài / dự án (đề tài đầu); các đề tài khác nguồn thì giá trị chia
       theo dòng bóc tách (fundParts, tỷ lệ theo giá trị dòng). Đề tài chưa có nguồn thì suy từ Loại KĐT (như trước). */
    const kd = Flow.kdtAll().map((x) => {
      const m = window.Kdt.meta(x), nvs = (x.nvs && x.nvs.length ? x.nvs : [x.nv]).filter(Boolean);
      const fb = x.type === 'KHCN' ? 'KHCN' : x.type === 'TBNB' ? 'DTPT' : 'SXKD', fOf = (c) => (D.nvOf(c) || {}).fund || fb;
      const pm = new Map(); (x.cost || []).forEach((l) => { const k2 = fOf(l.nv || nvs[0]); pm.set(k2, (pm.get(k2) || 0) + (l.value || 0)); });
      const tot = [...pm.values()].reduce((s, v) => s + v, 0);
      const fundParts = pm.size > 1 && tot ? [...pm.entries()].map(([k2, v]) => ({ fund: k2, share: v / tot })) : null;
      const hsKind = m.main ? (m.main.kind || 'CT') : 'NONE';
      return { kind: 'KDT', code: x.code, title: x.title, href: 'kdt/' + encodeURIComponent(x.code), unit: x.unit, field: x.field, fund: nvs.length ? fOf(nvs[0]) : fb, fundParts, nvs,
        st: window.Kdt.KDT_STAGE[m.stage][0], grp: m.stage === 'OK' ? 'done' : m.stage === 'STOP' ? 'stop' : 'run', value: m.value, date: x.created, type: x.type, nature: x.nature, group: m.group || 'Chưa phân luồng',
        approved: m.approved, stage: m.stage, hsKind, ctOk: !!(m.ct && m.ct.st === 'done') };
    });
    const src = (kind, code) => (kind === 'KDT' ? kd : dx).find((x) => x.code === code) || {};
    const T = window.Thau;
    const kh = T.khAll().map((k) => {
      const s = src(k.src[0], k.src[1]), gs = T.pkgsOf(k);
      return { kind: 'KHLCNT', code: k.code, title: k.title, href: 'khlcnt/' + encodeURIComponent(k.code), unit: s.unit, field: s.field, fund: s.fund, st: T.khStLabel(k)[0],
        grp: k.st === 'OK' ? 'done' : k.st === 'CANCEL' ? 'stop' : 'run', value: r2(gs.reduce((a, g) => a + g.price, 0)), n: gs.length, date: k.created, adj: (k.versions || []).length > 1 || k.st === 'ADJ', srcCode: k.src[1], srcDate: s.date };
    });
    const gt = T.PK.map((g) => {
      const r = T.pkRow(g), k = kh.find((x) => x.code === g.kh) || {}, win = g.winner && (g.bidders || []).find((b) => b[0] === g.winner);
      const kn = (g.events || []).filter((e) => /Kiến nghị/.test(e[0]));
      return { kind: 'GOI', code: g.code, title: g.name, href: 'goi-thau/' + encodeURIComponent(g.code), unit: k.unit, field: k.field, fund: k.fund, st: T.pkStLabel(g)[0], stx: r.stx, lc: r.lc, prog: r.prog,
        grp: r.stx === 'KQ' ? 'done' : r.stx === 'HUY' ? 'stop' : 'run', value: g.price, win: win ? win[1] : null, winner: g.winner || (g.assignee ? null : null), assignee: g.assignee, form: g.form, type: g.type, method: g.method, online: g.online,
        kn: kn.length, knOpen: kn.filter((e) => !/Đã giải quyết/.test(e[3])).length, knEv: kn, adj: k.adj, date: k.date, kq: g.kq, start: g.start, kh: g.kh, srcDate: k.srcDate, bidders: g.bidders || [] };
    });
    const hd = HD().all().map((h) => {
      const g = h.pkg && gt.find((x) => x.code === h.pkg);
      return { kind: 'HD', code: h.code, title: h.title, href: 'hop-dong/' + encodeURIComponent(h.code), unit: h.unit, field: g ? g.field : 'VTCNTT', fund: g ? g.fund : 'DTPT', st: HD().HD_ST[HD().stOf(h)][0], stc: HD().stOf(h),
        grp: h.st === 'DONG' ? 'done' : h.st === 'CD' ? 'stop' : 'run', value: h.value, cap: h.cap, paid: HD().paidSum(h), remain: HD().remain(h), adv: HD().advOf(h), type: h.type, esign: h.esign, signed: !!h.sign,
        prog: HD().prog(h)[0], eff: HD().eff(h)[0], date: h.sign || h.created, ncc: h.ncc, late: HD().lateMs(h), end: h.end, pays: h.pays || [], h };
    });
    return { dx, kd, kh, gt, hd, all: [].concat(dx, kd, kh, gt, hd) };
  }

  /* Hồ sơ quá hạn: Giám sát tiến trình (trạng thái Quá hạn); số ngày quá hạn = ngày làm việc từ hạn bước (ngày nhận + SLA bước) đến ngày dữ liệu.
     T48 L6 / T49 R4: SLA tra theo họ quy trình của hồ sơ (MS01 / MS02 / MS13 / MS14), không gộp MS02 vào MS01. GIẢ LẬP: SLA bước = nlv × 2, ngày dữ liệu cố định HD().TODAY.
     T49 R6: ghi loại hồ sơ (ĐXMS: Phê duyệt / Điều chỉnh; KĐT D-103: chủ trương / KĐT). */
  function wd(a, b) { const p = (s) => { const [d, m, y] = s.split('/').map(Number); return new Date(y, m - 1, d); }; let n = 0; const x = p(a), e = p(b); while (x < e) { x.setDate(x.getDate() + 1); if (x.getDay() % 6) n += 1; } return n; }
  function overdue(fx) {
    const cases = S.allCases().concat(Flow.kdtCases());
    return window.QuyTrinh.monitorRows().filter((r) => r.status === 'Quá hạn').map((r) => {
      const c = cases.find((x) => x.code === r.code) || {};
      const objCode = c.kdt || c.dxms || null;
      const row = fx ? (c.kdt ? fx.kd : fx.dx).find((x) => x.code === objCode) || {} : {};
      const obj = c.kdt ? Flow.findKdt(c.kdt) : c.dxms ? Flow.findDxms(c.dxms) : null;
      const fam = c.kdt ? (c.flow === 'MS14' ? 'MS14' : 'MS13') : D.familyOf(c.flow);
      const F = D.flows[fam] || D.flows[c.kdt ? 'MS13' : 'MS01'] || {};
      const sla = Math.max(1, Math.ceil((F[c.task] || {}).nlv * 2 || 1));
      const since = c.live ? Flow.dateOf(Math.min(...Flow.state.tokens.map((t) => t.since))) : c.updated || r.updated;
      const hs = c.kdt ? HS_KDT[c.kind === 'KDT' ? 'KDT' : 'CT'] : fam === 'MS02' ? 'Hồ sơ điều chỉnh ĐXMS' : 'Hồ sơ phê duyệt ĐXMS';
      /* T59 #52 #53: bước đang quá hạn (số + tên bước) cho khối Top 5 điểm nghẽn — hồ sơ chạy luồng lấy công việc quá hạn đầu tiên. */
      const tk = c.live ? (Flow.state.tokens.find((t) => S.dueOf(t.task, t.since) < Flow.state.clock) || Flow.state.tokens[0] || {}).task : c.task;
      /* T70: hồ sơ mẫu ĐXMS có bước mà định nghĩa luồng không ghi name (vd MS01 bước 10) → lấy tên việc như Flow.taskName, tránh nhãn "Bước 10 — -". */
      const stepName = (tk != null && ((F[tk] || {}).name || (c.live || !c.kdt ? Flow.taskName(tk) : ''))) || String(r.step || '-').replace(/ \(\+\d+\)$/, '');
      return { kind: c.kdt ? 'KDT' : 'DXMS', code: r.code, fam, task: tk != null ? tk : null, stepName, obj: objCode, href: r.href, title: c.title || (obj || {}).title || '', hs, step: r.step || '-', proc: r.proc, unit: (obj || {}).unit || '-',
        field: row.field, fund: row.fund, date: since,
        who: c.live ? [...new Set(Flow.state.tokens.map((t) => window.UI.persona(t.who).name))].join(', ') : c.creator || '-', since, days: Math.max(1, wd(since, HD().TODAY) - sla) };
    });
  }
  /* T49 Q4 (R14): Báo cáo hồ sơ quá hạn gồm cả hợp đồng chậm mốc (khớp ô Tổng quan "Hồ sơ / công việc quá hạn"); số ngày = ngày làm việc từ mốc chậm sớm nhất. */
  function overdueAll(fx) {
    const od = fx.od || overdue(fx);
    return od.concat(fx.hd.filter((h) => h.late.length).map((h) => {
      const first = h.late.map((m) => m[1]).sort((a, b) => dk(a).localeCompare(dk(b)))[0];
      return { kind: 'HD', code: h.code, obj: h.code, href: h.href, title: h.title, hs: 'Hợp đồng (mốc thực hiện)', step: h.late.map((m) => m[0]).join('; '), proc: '-', unit: h.unit,
        field: h.field, fund: h.fund, date: first, who: (h.h && h.h.owner) || '-', since: first, days: Math.max(1, wd(first, HD().TODAY)) };
    }));
  }

  /* ---------- Biểu đồ (phần tử thường, như hr-tools report-dashboard) ---------- */
  const fmtN = (v, money) => (money ? DONG(v) : String(v)); // T70: tiền theo đồng (SRS 30 BR-BCC-C-06)
  /* Cột dọc: lưới đứt nét, nhãn số trên cột (monthly-allocation-chart). items: [{label, value, drill}] */
  function vbars(title, items, o) {
    const max = Math.max(1, ...items.map((x) => x.value));
    return `<section class="bc-card"><h3 class="bc-t">${esc(title)}</h3>
      <div class="bc-v"><div class="bc-grid">${[0, 1, 2, 3, 4].map(() => '<span></span>').join('')}</div>
        <div class="bc-cols" style="grid-template-columns:repeat(${items.length || 1},minmax(0,1fr))">${items.map((x) => `<div class="bc-col">
          <span class="bc-n">${fmtN(x.value, o && o.money)}</span><span class="bc-bar ${x.drill ? 'click' : ''}" style="height:${Math.max(x.value ? 2 : 0, x.value / max * 100)}%;background:${C[0]}" ${x.drill ? `data-drill="${esc(x.drill)}"` : ''} data-tip="${esc(x.label)}: ${fmtN(x.value, o && o.money)}${o && o.unit ? ' ' + o.unit : ''}"></span></div>`).join('')}</div></div>
      <div class="bc-xl" style="grid-template-columns:repeat(${items.length || 1},minmax(0,1fr))">${items.map((x) => `<span title="${esc(x.label)}">${esc(x.label)}</span>`).join('')}</div>
      ${o && o.unit ? `<div class="bc-leg"><span class="sw" style="background:${C[0]}"></span>${esc(o.legend || title)} (${esc(o.unit)})</div>` : ''}</section>`;
  }
  /* Thanh ngang: nhãn trái, thanh, giá trị (cpnc-usage-chart). */
  function hbars(title, items, o) {
    const max = Math.max(1, ...items.map((x) => x.value));
    const body = items.length ? items.map((x) => `<div class="bc-hr ${x.drill ? 'click' : ''}" ${x.drill ? `data-drill="${esc(x.drill)}"` : ''}>
        <span class="bc-hl" title="${esc(x.label)}">${esc(x.label)}</span>
        <span class="bc-ht"><span class="bc-hb" style="width:${x.value / max * 100}%;background:${x.color || C[0]}" data-tip="${esc(x.tip || `${x.label}: ${fmtN(x.value, o && o.money)}${o && o.unit ? ' ' + o.unit : ''}`)}"></span></span>
        <span class="bc-hv num">${fmtN(x.value, o && o.money)}${x.sub ? `<span class="bc-sub">${esc(x.sub)}</span>` : ''}</span></div>`).join('') : '<div class="empty-t">Không có dữ liệu</div>';
    return `<section class="bc-card"><h3 class="bc-t">${esc(title)}</h3><div class="bc-h">${body}</div>${o && o.unit ? `<div class="bc-unit">ĐVT: ${esc(o.unit)}</div>` : ''}</section>`;
  }
  /* Thanh 100% hai phần (tỷ lệ số hoá): khe 2px giữa phần, chú giải + nhãn %. */
  function stack(title, parts) {
    const tot = parts.reduce((a, p) => a + p.value, 0) || 1;
    return `<section class="bc-card"><h3 class="bc-t">${esc(title)}</h3>
      <div class="bc-stack" role="img" aria-label="${esc(parts.map((p) => `${p.label} ${Math.round(p.value / tot * 100)}%`).join(', '))}">${parts.map((p, i) => p.value ? `<span style="flex:${p.value};background:${C[i]}" data-tip="${esc(p.label)}: ${p.value} (${Math.round(p.value / tot * 100)}%)"></span>` : '').join('')}</div>
      <ul class="bc-legend">${parts.map((p, i) => `<li><span class="sw" style="background:${C[i]}"></span>${esc(p.label)}: <b class="num">${p.value}</b> (${Math.round(p.value / tot * 100)}%)</li>`).join('')}</ul></section>`;
  }
  /* Ô chỉ số theo ô của ecat common-catalog/overview. */
  const tile = (label, value, sub, go) => `<${go ? `a class="ov-tile rp-tile" href="#/${go}" data-go="${go}"` : 'div class="ov-tile rp-tile"'}>
      <span class="ov-tx"><span class="t">${esc(label)}</span>${sub ? `<span class="d">${esc(sub)}</span>` : ''}</span><span class="ov-n"><span class="n num">${value}</span></span></${go ? 'a' : 'div'}>`;
  const countBy = (rows, key, labels, order) => {
    const m = new Map((order || []).map((k) => [k, 0]));
    rows.forEach((r) => { const k = typeof key === 'function' ? key(r) : r[key]; m.set(k, (m.get(k) || 0) + 1); });
    const out = [...m.entries()].map(([k, v]) => ({ key: k, label: labels ? labels(k) : k, value: v }));
    /* T70 (SRS 30 BR-BCC-02-03): nhóm cố định giữ thứ tự định nghĩa, hiện cả nhóm 0; chiều theo dữ liệu sắp giảm dần, bằng nhau theo nhãn A–Z. */
    return order ? out : out.sort(byVal);
  };
  const byVal = (a, b) => b.value - a.value || String(a.label).localeCompare(String(b.label), 'vi');
  /* Giá trị cộng vào tổng: ĐXMS không phải bản hiệu lực của chuỗi điều chỉnh (inV = false) không cộng (T48 L1). */
  const vOf = (r) => (r.inV === false ? 0 : r.value || 0);
  const sumV = (a) => r2(a.reduce((s, x) => s + vOf(x), 0));
  /* key = 'fund' và dòng có fundParts (KĐT nhiều đề tài khác nguồn, T49 Q3) → chia giá trị theo tỷ lệ dòng bóc tách. */
  const sumBy = (rows, key, labels) => {
    const m = new Map(), add = (k, v) => m.set(k, r2((m.get(k) || 0) + v));
    rows.forEach((r) => { if (key === 'fund' && r.fundParts) r.fundParts.forEach((p) => add(p.fund, vOf(r) * p.share)); else add(typeof key === 'function' ? key(r) : r[key], vOf(r)); });
    return [...m.entries()].map(([k, v]) => ({ key: k, label: labels ? labels(k) : k, value: v })).sort(byVal);
  };
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);

  /* ---------- Bộ lọc chung (khối lọc trắng của report-dashboard) ---------- */
  const emptyF = () => ({ year: null, q: null, m: null, from: '', to: '', unit: null, field: null, fund: null, kind: [], st: [] });
  /* T70 (SRS 30 V0.4 BR-BCC-01-02): Quý, Tháng thu hẹp Năm theo lịch; chỉ chọn được khi đã chọn Năm, chọn Tháng thì xoá Quý và ngược lại. */
  const QUY = ['I', 'II', 'III', 'IV'];
  const monthOf = (s) => Number(String(s || '').split('/')[1]) || 0;
  const FL = {};
  const fst = (id) => (FL[id] = FL[id] || { f: emptyF(), d: emptyF(), at: '07/10/2026 08:00' });
  /* T70 (SRS 30 BR-BCC-01-03, 02-03): bộ trạng thái của đối tượng theo thứ tự vòng đời — dùng cho ô lọc Trạng thái và thẻ Theo trạng thái (nhóm cố định). */
  function stOrder(kind) {
    const T = window.Thau, v = (m) => Object.values(m).map((x) => x[0]);
    return { DXMS: v(S.DXMS_STATUS), KDT: v(window.Kdt.KDT_STAGE), KHLCNT: v(T.KHL), GOI: v(T.LC), HD: v(HD().HD_ST) }[kind] || null;
  }
  function statusOpts(kinds, fx) {
    if (kinds.length === 1) return [...new Set(stOrder(kinds[0]) || fx.all.filter((x) => x.kind === kinds[0]).map((x) => x.st))].map((s) => ({ value: s, label: s }));
    return Object.entries(GRP).map(([value, label]) => ({ value, label }));
  }
  function applyF(rows, f) {
    return rows.filter((x) => (!f.year || yearOf(x.date) === f.year) && (!f.q || Math.ceil(monthOf(x.date) / 3) === Number(f.q)) && (!f.m || monthOf(x.date) === Number(f.m)) && (!f.from || dk(x.date) >= dk(f.from)) && (!f.to || dk(x.date) <= dk(f.to))
      && (!f.unit || x.unit === f.unit) && (!f.field || x.field === f.field) && (!f.fund || x.fund === f.fund || (x.fundParts || []).some((p) => p.fund === f.fund)) && (!f.kind.length || f.kind.includes(x.kind))
      && (!f.st.length || f.st.includes(x.st) || f.st.includes(x.grp))
      && (!x.draft || f.st.includes(x.st))); // T48 Q2: ĐXMS Chưa khởi tạo chỉ hiện khi lọc đúng trạng thái này
  }
  function filterBar(id, fx, o) {
    const L = fst(id), d = L.d;
    const set = (k) => (v) => { d[k] = v; if (k === 'kind') d.st = []; if (k === 'year' && !v) { d.q = null; d.m = null; } if (k === 'q' && v) d.m = null; if (k === 'm' && v) d.q = null; rerender(); };
    const sel = (k, label, opts, extra) => `<div class="vfield rp-f"><div class="lr"><label>${label}</label></div>${vSelect(Object.assign({ id: `rp-${id}-${k}`, value: d[k], clear: true, searchable: true, placeholder: 'Tất cả', options: opts, onChange: set(k) }, extra))}</div>`;
    const units = [...new Set(fx.all.map((x) => x.unit).filter(Boolean))].sort();
    const kinds = o.kinds || [];
    return `<section class="rp-filter" data-rp="${id}">
      ${sel('year', 'Năm', ['2026', '2025'].map((y) => ({ value: y, label: y })), { searchable: false, placeholder: 'Tất cả các năm' })}
      ${o.qm ? sel('q', 'Quý', QUY.map((r, i) => ({ value: String(i + 1), label: 'Quý ' + r })), { searchable: false, disabled: !d.year }) + sel('m', 'Tháng', Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: 'Tháng ' + (i + 1) })), { searchable: false, disabled: !d.year }) : ''}
      ${window.UI.vDateRange({ split: ['Từ ngày', 'Đến ngày'], cls: 'rp-f', from: [`data-rpf="${id}:from"`, d.from], to: [`data-rpf="${id}:to"`, d.to] })}
      ${sel('unit', 'Đơn vị', units.map((u) => ({ value: u, label: u })))}
      ${sel('field', 'Lĩnh vực', K().catOpts('linh-vuc'), { searchable: false })}
      ${o.fund ? sel('fund', 'Nguồn kinh phí', K().catOpts('nguon-von'), { searchable: false }) : ''}
      ${o.kindSel ? sel('kind', 'Loại nghiệp vụ', Object.entries(KIND).map(([value, label]) => ({ value, label })), { multi: true, searchable: false }) : ''}
      ${o.noStatus ? '' : sel('st', 'Trạng thái', o.stOpts || statusOpts(o.kindSel ? d.kind : kinds, fx), { multi: true, searchable: false })}
      <div class="rp-acts"><button type="button" class="vbtn secondary" data-rpa="${id}:reset">Làm mới</button><button type="button" class="vbtn primary" data-rpa="${id}:go">Tìm kiếm</button></div></section>`;
  }

  /* ---------- SCR-92 Tổng quan — T61 (D-116): 4 tab theo đối tượng, chỉ số core cho điều hành (ý tưởng BA owner phân hệ Tổng quan, 12/11/2026).
     Mỗi tab: Chỉ số điều hành (bấm mở ngăn chi tiết) · Tiến độ nghiệp vụ (4 thẻ nhóm trạng thái) · Hồ sơ cần chú ý (quá hạn / còn dưới 3 ngày đến hạn).
     GIẢ LẬP: ánh xạ 4 nhóm trạng thái (Q3), hạn bước và "sắp đến hạn" (Q4) — ghi ở (i). Bản 7 tab cũ: tongQuanOld (không gọi). ---------- */
  const TQ4 = { tab: 'dxms' };
  const TQD = {};
  /* T69 (SRS 34 L3, BR-TQ-C-01): nhóm Chờ phê duyệt theo **mã bước cấu hình** của tab (`waiting_step`, "quy trình:bước") — không cứng bước 60 trong code.
     Hồ sơ chạy luồng: xét mọi việc đang mở; hồ sơ mẫu: bước đang ở (c.task), không có số bước thì theo tên bước. */
  function dxWaiting(steps) {
    const set = new Set(), on = (fam, k) => steps.includes(`${fam}:${k}`);
    S.allCases().forEach((c) => {
      if (c.st !== 'processing' || !c.dxms) return;
      const fam = D.familyOf(c.flow || (c.live && Flow.state.vars ? Flow.state.vars.process : ''));
      const at = c.live ? (Flow.state.tokens || []).some((t) => on(fam, t.task)) : c.task != null ? on(fam, c.task) : /Xem xét, phê duyệt/.test(c.step || '');
      if (at) set.add(c.dxms);
    });
    return set;
  }
  /* KĐT: stage của Kdt.meta suy từ bước đang mở của hồ sơ hiệu lực — các stage dưới = các bước ký chủ trương / quyết định / hồ sơ gộp, trình và Tập đoàn thẩm định (MS13, MS14). */
  const KDT_WAIT = ['KYCT', 'KYQD', 'KYGOP', 'TD', 'TDTD'];
  /* T69 L1 (SRS 34 BR-TQ-C-04): tiền theo đồng — dữ liệu prototype lưu tỷ đồng, quy ra đồng khi hiện / xuất. */
  const dongN = (v) => Math.round((v || 0) * 1e9);
  const DONG = (v) => ty(dongN(v), 0);
  function addWd(s, n) {
    const [d, m, y] = String(s).split('/').map(Number); const x = new Date(y, m - 1, d); let k = 0;
    while (k < n) { x.setDate(x.getDate() + 1); if (x.getDay() % 6) k += 1; }
    return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`;
  }
  /* Hồ sơ ĐXMS / KĐT còn ≤ 2 ngày làm việc đến hạn bước (chưa quá hạn). Hồ sơ chạy luồng: hạn công việc thật (như Việc của tôi); hồ sơ mẫu: GIẢ LẬP
     số ngày còn lại suy từ mã hồ sơ (0–6), vì hồ sơ mẫu chỉ ghi Quá hạn / không. */
  function nearDue() {
    const cases = S.allCases().concat(Flow.kdtCases()), out = [];
    const hash = (s) => [...String(s)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7);
    window.QuyTrinh.monitorRows().filter((r) => r.status === 'Đang chạy').forEach((r) => {
      const c = cases.find((x) => x.code === r.code);
      if (!c || (c.task == null && !c.live)) return;
      let left, due;
      if (c.live) {
        const ts = (Flow.state.tokens || []).map((t) => ({ t, d: S.dueOf(t.task, t.since) })).sort((a, b) => a.d - b.d)[0];
        if (!ts) return;
        left = ts.d - Flow.state.clock; due = Flow.dateOf(ts.d);
      } else {
        left = hash(c.code) % 7; due = addWd(HD().TODAY, left);
      }
      if (left < 0 || left > 2) return;
      out.push({ kind: c.kdt ? 'KDT' : 'DXMS', obj: c.kdt || c.dxms, hs: c.code, step: r.step || '-', due, left });
    });
    return out;
  }
  const TQ_TABS = {
    dxms: { label: 'Đề xuất mua sắm', kind: 'DXMS', obj: 'ĐXMS', code: 'DXMS', waitSteps: ['MS01:60', 'MS02:60'], near: 3,
      groups: [['run', 'Đang xử lý', '#2a78d6'], ['wait', 'Chờ phê duyệt', '#b25e09'], ['done', 'Đã phê duyệt', '#12805c'], ['late', 'Quá hạn', '#d92d20']] },
    kdt: { label: 'Khoản đầu tư', kind: 'KDT', obj: 'KĐT', code: 'KDT', near: 3,
      groups: [['run', 'Đang lập / thẩm định', '#2a78d6'], ['wait', 'Chờ phê duyệt', '#b25e09'], ['done', 'Đã phê duyệt', '#12805c'], ['late', 'Quá hạn', '#d92d20']] },
    goi: { label: 'Gói thầu', kind: 'GOI', obj: 'gói thầu', code: 'GOI', near: 3,
      groups: [['run', 'Đang LCNT', '#2a78d6'], ['wait', 'Chờ phê duyệt kết quả', '#b25e09'], ['done', 'Đã có kết quả', '#12805c'], ['late', 'Chậm tiến độ', '#d92d20']] },
    hd: { label: 'Hợp đồng', kind: 'HD', obj: 'hợp đồng', code: 'HD', near: 3,
      groups: [['run', 'Đang thực hiện', '#2a78d6'], ['wait', 'Chờ hoàn tất', '#b25e09'], ['done', 'Đã hoàn thành', '#12805c'], ['late', 'Chậm tiến độ', '#d92d20']] },
  };
  /* Q3 GIẢ LẬP: nhóm trạng thái (run / wait / done; null = Dừng, Hủy, Nháp, Chờ phê duyệt KHLCNT — không vào thẻ) và cờ quá hạn / chậm (đếm chéo). */
  function grp4(x, ctx) {
    if (x.kind === 'DXMS') return x.state === 'PD' ? (ctx.wait.has(x.code) ? 'wait' : 'run') : ['OK', 'DC', 'SUP'].includes(x.state) ? 'done' : null;
    if (x.kind === 'KDT') return x.stage === 'STOP' ? null : KDT_WAIT.includes(x.stage) ? 'wait' : ['OK', 'CT_OK'].includes(x.stage) ? 'done' : 'run';
    /* T69 L10: gói thầu theo trạng thái LC-… (THAU-TT-1311 §4.1): LC-01…07 Đang LCNT, LC-08 Chờ phê duyệt kết quả, LC-09…11 Đã có kết quả; CHO-KH, LC-X không vào nhóm. */
    if (x.kind === 'GOI') { const n = /^LC-(\d\d)$/.exec(x.lc || ''); return !n ? null : +n[1] <= 7 ? 'run' : +n[1] === 8 ? 'wait' : 'done'; }
    return ['TT', 'KY', 'TH', 'NT'].includes(x.stc) ? 'run' : x.stc === 'TL' ? 'wait' : x.stc === 'DONG' ? 'done' : null;
  }
  /* T69 L5 (SRS 34 BR-TQ-C-07): gói LC-01…08 chậm khi (a) kỳ bắt đầu LCNT trong KHLCNT ("Quý III/2026", "Tháng 11/2026") đã kết thúc trước ngày hiện tại,
     hoặc (b) việc đang mở của tiến trình LCNT quá hạn (Thau.pkRow prog.late). */
  const ROMAN = { I: 1, II: 2, III: 3, IV: 4 };
  function periodEnd(s) {
    const q = /Quý\s+(I{1,3}|IV)\/(\d{4})/.exec(s || ''), m = /Tháng\s+(\d{1,2})\/(\d{4})/.exec(s || '');
    const end = q ? new Date(+q[2], ROMAN[q[1]] * 3, 0) : m ? new Date(+m[2], +m[1], 0) : null;
    return end ? `${String(end.getDate()).padStart(2, '0')}/${String(end.getMonth() + 1).padStart(2, '0')}/${end.getFullYear()}` : null;
  }
  const gtLatePlan = (g) => { const e = periodEnd(g.start); return !!e && dk(e) < dk(HD().TODAY); };
  const gtOpen = (g) => /^LC-0[1-8]$/.test(g.lc || '');
  const gtIsLate = (g) => gtOpen(g) && (gtLatePlan(g) || !!(g.prog && g.prog.late));
  function isLate(x, ctx) {
    if (x.kind === 'DXMS' || x.kind === 'KDT') return ctx.odObj.has(x.code);
    if (x.kind === 'GOI') return gtIsLate(x);
    return x.late.length > 0;
  }
  /* T69 L8 (SRS 34 thành phần 15): ĐXMS không phải bản tính vào tổng hiện Giá trị ĐXMS kèm "*" (không còn 0,00); tiền theo đồng (L1). */
  const NOT_IN = 'Không cộng vào tổng: không phải bản hiệu lực của chuỗi điều chỉnh';
  const valCell = (r) => (r.kind === 'DXMS' && r.inV === false ? `<span data-tip="${NOT_IN}">${DONG(r.value)}*</span>` : DONG(r.value));
  /* T69 L4 (SRS 34 BR-TQ-C-05): số ngày còn lại tới một ngày hạn — âm là quá hạn; việc quy trình đếm ngày làm việc. */
  const leftWd = (due) => (dk(due) < dk(HD().TODAY) ? -wd(due, HD().TODAY) : wd(HD().TODAY, due));
  function tongQuan() {
    // Theo: fe/repo-khcn-hr-tools-fe/src/app/features/reporting/report-dashboard (khối lọc) + app-tabs; ô chỉ số theo ecat common-catalog/overview; ngăn chi tiết = vht-modal dạng drawer
    const fx = facts(), L = fst('tq'), f = L.f, T = TQ_TABS[TQ4.tab], cat = K().cat;
    const od = overdue(fx), near = nearDue();
    const ctx = { wait: dxWaiting(TQ_TABS.dxms.waitSteps), odObj: new Set(od.map((o) => o.obj)) };
    /* Q2: lọc chung Năm, Từ – Đến, Đơn vị, Lĩnh vực; Trạng thái = 4 nhóm của tab. */
    const base = applyF(fx.all, Object.assign({}, f, { st: [], kind: [T.kind], fund: null }));
    base.forEach((x) => { x.g4 = grp4(x, ctx); x.late4 = isLate(x, ctx); });
    const rows = f.st.length ? base.filter((x) => f.st.some((s) => (s === 'late' ? x.late4 : x.g4 === s))) : base;
    const G = (k) => (k === 'late' ? rows.filter((x) => x.late4) : rows.filter((x) => x.g4 === k));
    /* T69 L2: mô tả ô theo SRS 34 bảng chỉ số §3.1.2; [tên, mô tả, hồ sơ cấu thành, loại số, màu, mã chỉ số (tên tệp xuất)]. */
    const M = {
      dxms: [['Tổng số ĐXMS', 'Số ĐXMS thuộc phạm vi lọc', rows, 'count', '', 'tong_so'], ['Tổng giá trị ĐXMS', 'Đồng · giá trị bản tính vào tổng', rows.filter((x) => x.inV !== false), 'value', '', 'gia_tri'],
        ['ĐXMS chờ phê duyệt', 'Hồ sơ đang ở bước phê duyệt cuối', G('wait'), 'count', 'warn', 'cho_phe_duyet'], ['ĐXMS quá hạn xử lý', 'Chưa hoàn tất, vượt hạn xử lý', G('late'), 'count', 'bad', 'qua_han']],
      kdt: [['Tổng số khoản đầu tư', 'Số KĐT thuộc phạm vi lọc', rows, 'count', '', 'tong_so'], ['Tổng mức vốn KĐT', 'Đồng · tổng mức vốn hiển thị', rows, 'value', '', 'tong_muc_von'],
        ['KĐT chờ phê duyệt', 'Chờ ký chủ trương / quyết định, đang trình Tập đoàn', G('wait'), 'count', 'warn', 'cho_phe_duyet'], ['KĐT quá hạn xử lý', 'Chưa hoàn tất, vượt hạn xử lý', G('late'), 'count', 'bad', 'qua_han']],
      goi: [['Tổng số gói thầu', 'Số gói thầu thuộc phạm vi lọc', rows, 'count', '', 'tong_so'], ['Tổng giá gói thầu đã duyệt', 'Đồng · gói thuộc KHLCNT đã hoàn thành', rows.filter((g) => g.lc !== 'CHO-KH'), 'value', '', 'gia_da_duyet'],
        ['Gói thầu đang LCNT', 'Đang chuẩn bị, phát hành, nhận, đánh giá hồ sơ, thương thảo', G('run'), 'count', '', 'dang_lcnt'], ['Gói thầu chậm tiến độ', 'Chưa có KQLCNT, quá kỳ kế hoạch hoặc quá hạn bước', G('late'), 'count', 'bad', 'cham']],
      hd: [['Tổng số hợp đồng', 'Số hợp đồng thuộc phạm vi lọc', rows, 'count', '', 'tong_so'], ['Tổng giá trị hợp đồng', 'Đồng · giá trị hợp đồng', rows, 'value', '', 'gia_tri'],
        ['Hợp đồng đang thực hiện', 'Đang thương thảo, trình ký, thực hiện', G('run'), 'count', '', 'dang_thuc_hien'], ['Hợp đồng chậm tiến độ', 'Có mốc thực hiện quá hạn', G('late'), 'count', 'bad', 'cham'],
        ['Giá trị đã thanh toán', 'Đồng · tổng các đợt đã thanh toán', rows.filter((h) => h.paid > 0), 'paid', '', 'da_thanh_toan'], ['Giá trị còn phải thanh toán', 'Đồng · giá trị hợp đồng trừ đã thanh toán', rows.filter((h) => h.remain > 0), 'remain', '', 'con_phai_tt']],
    }[TQ4.tab];
    const valOf = (m) => (m[3] === 'value' ? DONG(sumV(m[2])) : m[3] === 'paid' ? DONG(m[2].reduce((s, h) => s + h.paid, 0)) : m[3] === 'remain' ? DONG(m[2].reduce((s, h) => s + h.remain, 0)) : String(m[2].length));
    M.forEach((m, i) => { TQD['m' + i] = { title: m[0], desc: m[1], rows: m[2], code: m[5], tab: T }; });
    T.groups.forEach(([k, l]) => { TQD['g' + k] = { title: `${T.label} — ${l}`, desc: k === 'late' ? 'Đếm chéo: hồ sơ quá hạn / chậm vẫn thuộc nhóm trạng thái của nó.' : '', rows: G(k), code: 'nhom_' + k, tab: T }; });
    const metric = (m, i) => `<button type="button" class="ov-tile rp-tile tq-m ${m[3] !== 'count' ? 'money' : ''}" data-tqd="m${i}"><span class="ov-tx"><span class="t">${esc(m[0])}</span><span class="d">${esc(m[1])}</span></span>
      <span class="ov-n"><span class="n num ${m[4] || ''}">${valOf(m)}${m[3] !== 'count' ? ' <small>đồng</small>' : ''}</span></span></button>`;
    const card4 = ([k, l, c]) => `<button type="button" class="tq-st" data-tqd="g${k}" aria-label="${esc(l)}: ${G(k).length} hồ sơ"><span class="tq-st-l">${esc(l)}</span><span class="tq-st-n num" style="color:${c}">${G(k).length}</span></button>`;
    /* Hồ sơ cần chú ý (SRS 34 BR-TQ-02-04, 02-05): quá hạn / chậm + còn dưới ngưỡng ngày (T.near) đến hạn; gấp nhất lên đầu. */
    const byCode = new Map(rows.map((x) => [x.code, x]));
    let att = [];
    if (T.kind === 'DXMS' || T.kind === 'KDT') {
      od.filter((o) => o.kind === T.kind && byCode.has(o.obj)).forEach((o) => att.push({ x: byCode.get(o.obj), step: o.stepName || o.step, due: addWd(o.since, Math.max(0, wd(o.since, HD().TODAY) - o.days)), left: -o.days }));
      near.filter((n) => n.kind === T.kind && byCode.has(n.obj) && !ctx.odObj.has(n.obj) && n.left < T.near).forEach((n) => att.push({ x: byCode.get(n.obj), step: n.step, due: n.due, left: n.left }));
    } else if (T.kind === 'GOI') {
      /* T69 L6: gói LC-01…08 — chậm theo kỳ kế hoạch (không số ngày), hoặc việc đang mở của tiến trình LCNT quá hạn / còn dưới ngưỡng; cột Bước hiện tại = bước của việc đang mở. */
      rows.filter(gtOpen).forEach((g) => {
        const p = g.prog || {}, left = p.due ? leftWd(p.due) : null;
        if (gtLatePlan(g)) att.push({ x: g, step: p.step || '-', due: g.start, left: null });
        else if (left != null && left < T.near) att.push({ x: g, step: p.step || '-', due: p.due, left });
      });
    } else {
      rows.filter((h) => h.g4 && h.g4 !== 'done').forEach((h) => {
        const ms = (h.h.ms || []).filter((m) => !m[2]).map((m) => ({ m, left: -HD().days(m[1], HD().TODAY) })).filter((v) => v.left < T.near).sort((a, b) => a.left - b.left)[0];
        if (ms) att.push({ x: h, step: ms.m[0], due: ms.m[1], left: ms.left });
      });
    }
    const seen = new Set();
    /* T69 L7: cùng số ngày → Mã tăng dần. */
    att = att.filter((a) => !seen.has(a.x.code) && seen.add(a.x.code)).sort((a, b) => ((a.left == null ? -1e9 : a.left) - (b.left == null ? -1e9 : b.left)) || a.x.code.localeCompare(b.x.code));
    const tag = (a) => (a.left == null ? badge('Chậm tiến độ', 'error') : a.left < 0 ? badge(`Quá hạn ${-a.left} ngày`, 'error') : a.left === 0 ? badge('Đến hạn hôm nay', 'warning') : badge(`Còn ${a.left} ngày`, 'warning'));
    const isHd = T.kind === 'HD';
    const attCols = [[`Mã ${T.obj}`, 160], ['Tên', 280], ['Đơn vị', 180], ['Lĩnh vực', 140], ['Trạng thái', 170], [T.kind === 'GOI' ? 'Bước hiện tại' : isHd ? 'Mốc thực hiện' : 'Bước đang xử lý', 240],
      [T.kind === 'GOI' ? 'Bắt đầu LCNT (kế hoạch)' : 'Hạn xử lý', 150], ['Giá trị (đồng)', 170, 'r'], ['Thời hạn', 150, 'c']].concat(isHd ? [['Đã thanh toán (đồng)', 170, 'r']] : []);
    const attTbl = att.length ? K().table(attCols, att, (a) => `<td><a class="link" data-go="${a.x.href}">${esc(a.x.code)}</a></td><td>${K().clamp(a.x.title)}</td><td>${K().clamp(a.x.unit)}</td>
        <td>${esc(cat('linh-vuc', a.x.field) || '')}</td><td>${esc(a.x.st)}</td><td>${K().clamp(a.step)}</td><td>${esc(a.due || '-')}</td><td class="r num">${valCell(a.x)}</td><td class="c">${tag(a)}</td>${isHd ? `<td class="r num">${DONG(a.x.paid)}</td>` : ''}`)
      : `<div class="empty-t">Không có hồ sơ quá hạn hoặc còn dưới ${T.near} ngày đến hạn theo bộ lọc</div>`;
    const info = {
      scr: 'SCR-92', name: 'Tổng quan', uc: 'WBS-0211 › Tổng quan · T61 (D-116) ý tưởng BA owner phân hệ Tổng quan 12/11/2026 · SRS 34 Tổng quan V0.1 (T68, D-119), prototype theo SRS ở T69',
      notes: [
        '<b>T61 (D-116)</b>: làm gọn — chỉ hiện chỉ số core ảnh hưởng quyết định điều hành. 4 tab theo đối tượng (ĐXMS, Khoản đầu tư, Gói thầu, Hợp đồng), mỗi tab 3 khối: Chỉ số điều hành, Tiến độ nghiệp vụ, Hồ sơ cần chú ý. Biểu đồ phân tích, Top 5 điểm nghẽn xem ở các màn Báo cáo.',
        '<b>Cấu hình (SRS 34 mục 4.2)</b>: mỗi tab là một dòng định nghĩa báo cáo loại Tổng quan trên bộ máy Báo cáo — chỉ số, 4 nhóm trạng thái, cột, ngưỡng sắp đến hạn (3 ngày). Nhóm <b>Chờ phê duyệt</b> của ĐXMS theo danh sách mã bước cấu hình (mặc định MS01, MS02 bước 60); KĐT theo các bước ký chủ trương / quyết định / hồ sơ gộp, trình và Tập đoàn thẩm định.',
        'Bộ lọc chung: Năm, Từ ngày, Đến ngày, Đơn vị, Lĩnh vực (danh mục thật); <b>Trạng thái</b> = 4 nhóm của tab đang xem. Đổi tab thì bỏ lọc Trạng thái. Tiền hiện theo đồng.',
        'Bấm ô chỉ số hoặc thẻ trạng thái → ngăn chi tiết bên phải: danh sách hồ sơ cấu thành con số (Mã giảm dần), mã mở màn chi tiết, Xuất excel. ĐXMS không phải bản tính vào tổng hiện giá trị kèm "*".',
        '<b>Nhóm trạng thái</b> (SRS 34 mục 2.3, câu hỏi khách 1): ĐXMS Đang xử lý / Chờ phê duyệt (bước cấu hình) / Đã phê duyệt (gồm Đang điều chỉnh, Đã được điều chỉnh). KĐT Đang lập / thẩm định (gồm Mới tạo) / Chờ phê duyệt / Đã phê duyệt (gồm chủ trương). <b>Gói thầu theo trạng thái LC</b> (THAU-TT-1311 §4.1): LC-01…07 Đang LCNT, LC-08 Chờ phê duyệt kết quả, LC-09…11 Đã có kết quả; Chờ hoàn thành KHLCNT, LC-X không vào thẻ. Hợp đồng Chờ hoàn tất = Đang thanh lý.',
        '<b>Quá hạn / Chậm tiến độ là thẻ đếm chéo</b> — hồ sơ quá hạn vẫn nằm trong nhóm trạng thái của nó.',
        '<b>Hồ sơ cần chú ý</b>: quá hạn hoặc còn dưới 3 ngày đến hạn, gấp nhất lên đầu, cùng số ngày theo Mã. ĐXMS / KĐT: Hạn xử lý của việc đang mở (việc có hạn sớm nhất), ngày làm việc. Gói thầu LC-01…08: chậm khi kỳ bắt đầu LCNT trong KHLCNT đã kết thúc hoặc việc LCNT quá hạn; thêm gói có việc LCNT còn dưới 3 ngày; cột Bước hiện tại. Hợp đồng: mốc thực hiện quá hạn hoặc còn dưới 3 ngày (ngày lịch).',
        'GIẢ LẬP: hạn việc của hồ sơ mẫu ĐXMS / KĐT = số ngày làm việc chuẩn × 2 (quá hạn) hoặc suy từ mã hồ sơ (sắp đến hạn); hạn việc LCNT của gói mẫu suy từ mã gói (như cột Hạn ở danh sách gói thầu); ngày dữ liệu cố định ' + HD().TODAY + '. Xuất excel tải .csv (BE xuất .xlsx). Thật: API tổng hợp của BE trên dữ liệu nghiệp vụ và việc đang mở; "Làm mới dữ liệu" gọi lại API.',
      ],
      src: 'hr-tools reporting/report-dashboard · /reporting',
    };
    return `<div class="pg">${head({ title: 'Tổng quan', info, right: `<span class="rp-at">Cập nhật lúc ${esc(L.at)}</span><button type="button" class="vbtn secondary" data-rp-refresh="tq">${icon('reload')} Làm mới dữ liệu</button>` })}
      ${filterBar('tq', fx, { stOpts: T.groups.map(([value, label]) => ({ value, label })) })}
      <nav class="tabs dx-tabs" role="tablist">${Object.entries(TQ_TABS).map(([k, t]) => `<button type="button" class="tab ${TQ4.tab === k ? 'on' : ''}" role="tab" aria-selected="${TQ4.tab === k}" data-tq4="${k}">${t.label}</button>`).join('')}</nav>
      <section class="tq-blk"><h2 class="rp-h2">Chỉ số điều hành</h2><p class="cap">Bấm vào chỉ số để xem danh sách liên quan</p>
      <div class="rp-tiles tq-metrics">${M.map(metric).join('')}</div></section>
      <section class="tq-blk"><h2 class="rp-h2">Tiến độ nghiệp vụ</h2><p class="cap">Số lượng ${esc(T.obj)} theo nhóm trạng thái · Quá hạn / Chậm tiến độ đếm chéo</p>
      <div class="tq-sts">${T.groups.map(card4).join('')}</div></section>
      ${K().card('Hồ sơ cần chú ý', attTbl, `${att.length} hồ sơ quá hạn hoặc còn dưới ${T.near} ngày đến hạn`)}</div>`;
  }
  /* T69 L9 (SRS 34 BR-TQ-03-02, 03-03): ngăn chi tiết sắp Mã giảm dần; tiền theo đồng; tệp xuất có dòng tiêu đề, bộ lọc, người xuất; tên Tong_quan_{tab}_{chỉ số}_{thời điểm}. */
  function tqDrawer(key) {
    const x = TQD[key]; if (!x) return;
    const isHd = TQ4.tab === 'hd', rows = x.rows.slice().sort((a, b) => b.code.localeCompare(a.code));
    const cols = [['Mã', 160], ['Tên', 260], ['Đơn vị', 170], ['Trạng thái', 160], ['Giá trị (đồng)', 160, 'r']].concat(isHd ? [['Đã thanh toán (đồng)', 160, 'r']] : []);
    const tbl = rows.length ? K().table(cols, rows, (r) => `<td><a class="link" data-go="${r.href}" data-close>${esc(r.code)}</a></td><td>${K().clamp(r.title)}</td><td>${K().clamp(r.unit)}</td><td>${esc(r.st)}</td><td class="r num">${valCell(r)}</td>${isHd ? `<td class="r num">${DONG(r.paid)}</td>` : ''}`)
      : '<div class="empty-t">Không có dữ liệu phù hợp</div>';
    const m = window.UI.vModal({ title: x.title, size: 'drawer', body: `<div class="stack">${x.desc ? `<p class="cap">${esc(x.desc)}</p>` : ''}<div class="tq-dr-n"><b>${rows.length}</b> hồ sơ</div>${tbl}</div>`,
      actions: `<button type="button" class="vbtn secondary" data-close>Đóng</button><button type="button" class="vbtn primary" data-tq-export="${key}">${icon('download')} Xuất excel</button>` });
    m.el.dataset.tqDrawer = key;
    m.el.querySelector('[data-tq-export]').onclick = () => {
      const f = fst('tq').f, now = new Date(), p2 = (n) => String(n).padStart(2, '0');
      const stamp = `${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}${p2(now.getHours())}${p2(now.getMinutes())}${p2(now.getSeconds())}`;
      const stL = x.tab.groups.filter((g) => f.st.includes(g[0])).map((g) => g[1]).join(', ') || 'Tất cả';
      const filt = `Năm: ${f.year || 'Tất cả'}; Từ ngày: ${f.from || 'Tất cả'}; Đến ngày: ${f.to || 'Tất cả'}; Đơn vị: ${f.unit || 'Tất cả'}; Lĩnh vực: ${(f.field && K().cat('linh-vuc', f.field)) || 'Tất cả'}; Trạng thái: ${stL}`;
      const who = window.UI.persona(Flow.state.persona).name;
      const lines = [[`Tổng quan — ${x.tab.label} — ${x.title}`], [filt], [`Người xuất: ${who}; thời điểm xuất: ${p2(now.getDate())}/${p2(now.getMonth() + 1)}/${now.getFullYear()} ${p2(now.getHours())}:${p2(now.getMinutes())}`], [],
        ['STT', 'Mã', 'Tên', 'Đơn vị', 'Trạng thái', 'Giá trị (đồng)'].concat(isHd ? ['Đã thanh toán (đồng)'] : [])]
        .concat(rows.map((r, i) => [i + 1, r.code, r.title, r.unit, r.st, dongN(r.value)].concat(isHd ? [dongN(r.paid)] : [])));
      download(x.title, lines, `Tong_quan_${x.tab.code}_${x.code}_${stamp}.csv`);
      toast(`<b>Thành công</b><br>Xuất excel thành công (${rows.length} dòng)`);
    };
  }

  /* ---------- SCR-92 Tổng quan 7 tab — [T61] bản cũ, không còn gọi (bật lại: đổi tongQuanOld thành tongQuan) ---------- */
  const TQ = { tab: 'kpi' };
  function tongQuanOld() {
    // Theo: fe/repo-khcn-hr-tools-fe/src/app/features/reporting/report-dashboard/report-dashboard.component.html (khối lọc + biểu đồ) + app-tabs; ô chỉ số theo ecat common-catalog/overview
    const fx = facts(), L = fst('tq'), f = L.f;
    const A = applyF(fx.all, f);
    const of = (k) => A.filter((x) => x.kind === k);
    const dx = of('DXMS'), kd = of('KDT'), kh = of('KHLCNT'), gt = of('GOI'), hd = of('HD');
    const od = overdue(fx).filter((o) => (!f.unit || o.unit === f.unit) && (!f.kind.length || f.kind.includes(o.kind)));
    const lateHd = hd.filter((h) => h.late.length);
    const gtLate = gt.filter((g) => g.grp === 'run' && g.stx !== 'KH' && /Quý III\/2026|Quý II\/2026/.test(g.start));
    const kn = gt.filter((g) => g.knOpen);
    const info = {
      scr: 'SCR-92', name: 'Tổng quan', uc: 'WBS-0211 › Tổng quan (STT 1–45)',
      notes: [
        'Khuôn report-dashboard của repo-khcn-hr-tools-fe: khối lọc (Làm mới / Tìm kiếm), tiêu đề khối 22px, biểu đồ vẽ bằng phần tử thường (cột dọc lưới đứt nét, thanh ngang có nhãn số) + app-tabs cho 7 nhóm chỉ số. Ô chỉ số theo ô của Tổng quan Danh mục dùng chung (ecat overview), bấm mở danh sách / báo cáo tương ứng.',
        'Số liệu do API tổng hợp của BE tính trên dữ liệu nghiệp vụ (ĐXMS, KĐT, KHLCNT, gói thầu, hợp đồng) và trạng thái điều phối Camunda (quá hạn); "Làm mới dữ liệu" gọi lại API, "Cập nhật lúc" là thời điểm tổng hợp gần nhất. Lọc đơn vị theo phạm vi quyền người dùng.',
        'Lĩnh vực, nguồn kinh phí của ĐXMS lấy theo Nhiệm vụ / Đề tài, dự án làm căn cứ; KHLCNT / gói thầu kế thừa từ đối tượng nguồn. Giá trị thanh toán phụ thuộc MS24 / SAP.',
        'Lọc Trạng thái: chọn đúng một loại nghiệp vụ thì lọc theo trạng thái của loại đó; nhiều loại thì theo nhóm Đang xử lý / Hoàn thành / Dừng, huỷ.',
        '<b>ĐXMS</b> (T34): ĐXMS Đã phê duyệt / Đang điều chỉnh / Đã được điều chỉnh thuộc nhóm Hoàn thành và đều được đếm; <b>giá trị</b> mỗi chuỗi điều chỉnh chỉ cộng bản còn hiệu lực (bản đã duyệt mới nhất; chưa có thì bản đang chạy). ĐXMS Chưa khởi tạo (Lưu nháp, chưa Gửi) không vào ô chỉ số / biểu đồ, chỉ hiện khi lọc Trạng thái = Chưa khởi tạo.',
        '<b>Khoản đầu tư</b> (D-103): ô Tổng số tách số KĐT đã duyệt chủ trương và đã duyệt KĐT; phễu vòng đời có bậc KĐT – chủ trương và KĐT – phê duyệt. KĐT nhiều đề tài (D-104): lĩnh vực theo KĐT, nguồn kinh phí theo đề tài, khác nguồn thì chia giá trị theo dòng bóc tách.',
        '<b>GIẢ LẬP</b>: hạn xử lý bước = số ngày làm việc chuẩn × 2 theo quy trình của hồ sơ (MS01 / MS02 / MS13 / MS14); ngày dữ liệu cố định ' + HD().TODAY + '; gói thầu chậm tiến độ = chưa có KQLCNT mà thời gian bắt đầu LCNT (kế hoạch) là Quý II–III/2026.',
      ],
      src: 'hr-tools reporting/report-dashboard · /reporting',
    };
    const tabsL = [['kpi', 'Chỉ số tổng quan'], ['td', 'Tiến độ nghiệp vụ'], ['gt', 'Phân tích giá trị'], ['dt', 'Phân tích đấu thầu'], ['hd', 'Phân tích hợp đồng'], ['tt', 'Thanh toán'], ['cb', 'Cảnh báo']];
    const paid = r2(hd.reduce((s, h) => s + h.paid, 0)), remain = r2(hd.reduce((s, h) => s + h.remain, 0));
    const body = {
      kpi: () => `<div class="rp-tiles">
          ${tile('Tổng số ĐXMS', dx.length, 'Trong phạm vi lọc', 'dxms')}${tile('Giá trị ĐXMS', ty(sumV(dx), 2), 'tỷ đồng', 'bao-cao/dxms')}
          ${tile('Tổng số khoản đầu tư', kd.length, `${kd.filter((x) => x.ctOk).length} đã duyệt chủ trương, ${kd.filter((x) => x.approved).length} đã duyệt KĐT`, 'kdt')}${tile('Tổng mức vốn khoản đầu tư', ty(sumV(kd), 2), 'tỷ đồng', 'bao-cao/kdt')}
          ${tile('Tổng số KHLCNT', kh.length, 'Kế hoạch lựa chọn nhà thầu', 'khlcnt')}${tile('Tổng số gói thầu', gt.length, 'Thuộc các KHLCNT', 'goi-thau')}
          ${tile('Tổng giá gói thầu đã duyệt', ty(sumV(gt.filter((g) => g.stx !== 'KH')), 2), 'tỷ đồng — KHLCNT đã phê duyệt', 'bao-cao/lcnt')}${tile('Tổng số hợp đồng', hd.length, 'Hình thành từ KQLCNT và dữ liệu cũ', 'hop-dong')}
          ${tile('Tổng giá trị hợp đồng', ty(sumV(hd), 2), 'tỷ đồng', 'bao-cao/hop-dong')}${tile('Giá trị đã thanh toán', ty(paid, 2), 'tỷ đồng — theo MS24 / SAP', 'bao-cao/hop-dong')}
          ${tile('Giá trị còn phải thanh toán', ty(remain, 2), 'tỷ đồng', 'bao-cao/hop-dong')}${tile('Hồ sơ / công việc quá hạn', od.length + lateHd.length, `${od.length} hồ sơ quy trình, ${lateHd.length} hợp đồng`, 'bao-cao/tien-do')}</div>`,
      td: () => {
        const by = (rows) => countBy(rows, 'st').map((x) => ({ label: x.label, value: x.value }));
        /* T48 L4, L5: phễu theo tập đã lọc; thêm bậc KĐT theo D-103. */
        const fun = [['ĐXMS', dx.length], ['ĐXMS đã phê duyệt', dx.filter((x) => x.approved).length], ['Khoản đầu tư', kd.length], ['KĐT đã duyệt chủ trương', kd.filter((x) => x.ctOk).length],
          ['KĐT đã duyệt', kd.filter((x) => x.approved).length], ['KHLCNT', kh.length], ['Gói thầu', gt.length], ['Gói thầu có KQLCNT', gt.filter((g) => g.stx === 'KQ').length], ['Hợp đồng', hd.length], ['Hợp đồng đã ký', hd.filter((h) => h.signed).length]]
          .map(([label, value]) => ({ label, value }));
        return `<h2 class="rp-h2">Theo dõi xuyên suốt vòng đời</h2>${hbars('Từ nhu cầu đến hợp đồng (số lượng)', fun)}
          <h2 class="rp-h2">Số lượng theo trạng thái</h2><div class="rp-g2">${hbars('ĐXMS theo trạng thái', by(dx))}${hbars('Khoản đầu tư theo trạng thái', by(kd))}${hbars('KHLCNT theo trạng thái', by(kh))}${hbars('Gói thầu theo trạng thái', by(gt))}${hbars('Hợp đồng theo trạng thái', by(hd))}</div>`;
      },
      gt: () => {
        const cat = K().cat, inv = dx.concat(kd);
        return `<div class="rp-g2">${hbars('Giá trị đầu tư / mua sắm theo đơn vị', sumBy(inv, 'unit'), { money: true, unit: 'tỷ đồng' })}
          ${hbars('Giá trị theo lĩnh vực', sumBy(inv, 'field', (k) => cat('linh-vuc', k)).map((x) => Object.assign(x, { sub: `${inv.filter((i) => i.field === x.key).length} đối tượng` })), { money: true, unit: 'tỷ đồng' })}
          ${hbars('Giá trị theo nguồn kinh phí', sumBy(inv, 'fund', (k) => cat('nguon-von', k)), { money: true, unit: 'tỷ đồng' })}
          ${hbars('Giá trị theo loại khoản đầu tư', sumBy(kd, 'type', (k) => cat('loai-kdt', k)), { money: true, unit: 'tỷ đồng' })}</div>`;
      },
      dt: () => {
        const cat = K().cat, withKq = gt.filter((g) => g.kq && g.srcDate);
        const avg = withKq.length ? Math.round(withKq.reduce((s, g) => s + Math.abs(HD().days(g.srcDate, g.kq[1])), 0) / withKq.length) : 0;
        return `<div class="rp-tiles">${tile('Tỷ lệ gói thầu phát sinh kiến nghị', pct(gt.filter((g) => g.kn).length, gt.length) + '%', `${gt.filter((g) => g.kn).length}/${gt.length} gói`)}
            ${tile('Tỷ lệ gói thầu điều chỉnh KHLCNT', pct(gt.filter((g) => g.adj).length, gt.length) + '%', `${gt.filter((g) => g.adj).length}/${gt.length} gói — so với KHLCNT ban đầu`)}
            ${tile('Thời gian trung bình xử lý mua sắm', avg + ' ngày', `Từ lập đối tượng nguồn đến KQLCNT · ${withKq.length} gói`)}</div>
          <div class="rp-g2">${hbars('Gói thầu theo hình thức lựa chọn nhà thầu', countBy(gt, 'form', (k) => cat('hinh-thuc-lcnt', k)).sort((a, b) => b.value - a.value))}
          ${hbars('Gói thầu theo loại gói thầu', countBy(gt, 'type', (k) => cat('loai-goi-thau', k)).sort((a, b) => b.value - a.value))}
          ${stack('Gói thầu qua mạng / không qua mạng', [{ label: 'Qua mạng', value: gt.filter((g) => g.online).length }, { label: 'Không qua mạng', value: gt.filter((g) => !g.online).length }])}</div>`;
      },
      hd: () => {
        const cat = K().cat, sg = hd.filter((h) => h.signed);
        return `<div class="rp-g2">${hbars('Hợp đồng theo loại hợp đồng', countBy(hd, 'type', (k) => cat('loai-hop-dong', k)))}
          ${hbars('Hợp đồng theo trạng thái thực hiện', countBy(hd, 'st'))}
          ${stack('Tỷ lệ hợp đồng ký điện tử (hợp đồng đã ký)', [{ label: 'Ký điện tử (VContract)', value: sg.filter((h) => h.esign).length }, { label: 'Ký giấy', value: sg.filter((h) => !h.esign).length }])}
          ${hbars('Tiến độ thực hiện hợp đồng', countBy(hd.filter((h) => h.prog !== 'Chưa thực hiện'), 'prog', null, ['Đúng tiến độ', 'Chậm tiến độ', 'Hoàn thành']))}</div>`;
      },
      tt: () => {
        const rows = hd.filter((h) => h.signed);
        const cap = r2(rows.reduce((s, h) => s + h.cap, 0)), pd = r2(rows.reduce((s, h) => s + h.paid, 0));
        return `<div class="rp-tiles">${tile('Tỷ lệ thanh toán thực tế / giá gói thầu', pct(pd, cap) + '%', `${ty(pd, 2)} / ${ty(cap, 2)} tỷ đồng · KPI quy chế LCNT`)}</div>
          ${K().card('Thanh toán theo hợp đồng', K().table([['Mã hợp đồng', 150], ['Tên hợp đồng', 320], ['Giá gói thầu (tỷ đồng)', 160, 'r'], ['Giá trị hợp đồng', 150, 'r'], ['Đã thanh toán', 150, 'r'], ['Tỷ lệ / giá gói', 130, 'r']], rows,
            (h) => `<td><a class="link" data-go="${h.href}">${esc(h.code)}</a></td><td>${K().clamp(h.title)}</td><td class="r num">${ty(h.cap, 2)}</td><td class="r num">${ty(h.value, 2)}</td><td class="r num">${ty(h.paid, 2)}</td><td class="r num">${pct(h.paid, h.cap)}%</td>`), 'Phụ thuộc dữ liệu MS24 / SAP')}`;
      },
      cb: () => `${K().card('Danh sách hồ sơ quá hạn', K().table([['Mã hồ sơ', 150], ['Loại', 120], ['Tên', 300], ['Bước đang xử lý', 280], ['Đơn vị', 200], ['Số ngày quá hạn', 140, 'r']], od,
          (o) => `<td><a class="link" data-go="${o.href}">${esc(o.code)}</a></td><td>${esc(KIND[o.kind])}</td><td>${K().clamp(o.title)}</td><td>${K().clamp(o.step)}</td><td>${K().clamp(o.unit)}</td><td class="r num">${o.days}</td>`), 'ĐXMS / KĐT theo Giám sát tiến trình')}
        ${K().card('Gói thầu chậm tiến độ', K().table([['Mã gói thầu', 150], ['Tên gói thầu', 320], ['Thời gian bắt đầu LCNT (kế hoạch)', 220], ['Trạng thái', 200, 'c']], gtLate,
          (g) => `<td><a class="link" data-go="${g.href}">${esc(g.code)}</a></td><td>${K().clamp(g.title)}</td><td>${esc(g.start)}</td><td class="c">${badge(g.st, 'warning')}</td>`), 'So với kế hoạch LCNT')}
        ${K().card('Hợp đồng chậm tiến độ', K().table([['Mã hợp đồng', 150], ['Tên hợp đồng', 320], ['Mốc chậm', 320], ['Số ngày chậm', 130, 'r']], lateHd,
          (h) => `<td><a class="link" data-go="${h.href}">${esc(h.code)}</a></td><td>${K().clamp(h.title)}</td><td>${K().clamp(h.late.map((m) => m[0]).join('; '))}</td><td class="r num">${Math.max(...h.late.map((m) => HD().days(m[1], HD().TODAY)))}</td>`), 'So kế hoạch và thực tế')}
        ${K().card('Hồ sơ có kiến nghị / khiếu nại đang xử lý', K().table([['Gói thầu', 150], ['Tên gói thầu', 300], ['Nội dung', 420], ['Trạng thái', 200]], kn,
          (g) => `<td><a class="link" data-go="${g.href}">${esc(g.code)}</a></td><td>${K().clamp(g.title)}</td><td>${K().clamp(g.knEv.filter((e) => !/Đã giải quyết/.test(e[3])).map((e) => e[2]).join(' '))}</td><td>${K().clamp(g.knEv.filter((e) => !/Đã giải quyết/.test(e[3])).map((e) => e[3]).join('; '))}</td>`), 'Ưu tiên hiển thị cho chuyên quản / lãnh đạo')}`,
    };
    return `<div class="pg">${head({ title: 'Tổng quan', info, right: `<span class="rp-at">Cập nhật lúc ${esc(L.at)}</span><button type="button" class="vbtn secondary" data-rp-refresh="tq">${icon('reload')} Làm mới dữ liệu</button>` })}
      ${filterBar('tq', fx, { kindSel: true })}
      <nav class="tabs dx-tabs" role="tablist">${tabsL.map(([k, l]) => `<button type="button" class="tab ${TQ.tab === k ? 'on' : ''}" role="tab" aria-selected="${TQ.tab === k}" data-tqtab="${k}">${l}</button>`).join('')}</nav>
      ${body[TQ.tab]()}</div>`;
  }

  /* ---------- SCR-93 Báo cáo — khuôn chung theo cấu hình ---------- */
  const lk = (r) => `<a class="link" data-go="${r.href}">${esc(r.code)}</a>`;
  const cl = (v) => K().clamp(v);
  const money = (v) => (v == null ? K().dash : DONG(v)); // T70 (SRS 30 BR-BCC-C-06): tiền theo đồng
  /* Cột chi tiết: [tiêu đề, rộng, căn, html(r), khoá sắp xếp(r), giá trị xuất(r)] */
  const COL = {
    code: ['Mã', 160, '', lk, (r) => r.code, (r) => r.code], kind: ['Loại nghiệp vụ', 140, '', (r) => esc(KIND[r.kind]), (r) => KIND[r.kind], (r) => KIND[r.kind]],
    title: ['Tên', 320, '', (r) => cl(r.title), (r) => r.title, (r) => r.title], unit: ['Đơn vị', 200, '', (r) => cl(r.unit), (r) => r.unit, (r) => r.unit],
    field: ['Lĩnh vực', 160, '', (r) => esc(K().cat('linh-vuc', r.field)), (r) => r.field, (r) => K().cat('linh-vuc', r.field)],
    fund: ['Nguồn kinh phí', 180, '', (r) => esc(fundTxt(r)), (r) => r.fund, (r) => fundTxt(r)],
    st: ['Trạng thái', 200, 'c', (r) => badge(r.st, r.grp === 'done' ? 'success' : r.grp === 'stop' ? 'default' : 'info'), (r) => r.st, (r) => r.st],
    value: ['Giá trị (đồng)', 150, 'r', (r) => (r.inV === false ? `<span class="num muted" title="Không cộng vào tổng: ${r.draft ? 'ĐXMS chưa gửi' : 'không phải bản hiệu lực của chuỗi điều chỉnh'}">${money(r.value)}*</span>` : `<span class="num">${money(r.value)}</span>`), (r) => r.value || 0, (r) => (r.value == null ? '' : dongN(r.value))],
    date: ['Ngày', 120, '', (r) => `<span class="num">${esc(r.date)}</span>`, (r) => dk(r.date), (r) => r.date],
  };
  const col = (h, w, a, html, key, out) => [h, w, a, html, key, out || key];
  /* T70: cột tiền — tiêu đề "(đồng)", ô theo đồng, tệp xuất là số đồng (SRS 30 BR-BCC-C-06, 03-03). */
  const mcol = (h, w, get) => col(h + ' (đồng)', w, 'r', (r) => `<span class="num">${money(get(r))}</span>`, (r) => get(r) || 0, (r) => (get(r) == null ? '' : dongN(get(r))));
  const fundTxt = (r) => (r.fundParts ? r.fundParts.map((p) => `${K().cat('nguon-von', p.fund)} ${Math.round(p.share * 100)}%`).join('; ') : K().cat('nguon-von', r.fund));
  /* T49 R5: giai đoạn nghiệp vụ toàn chuỗi — KĐT tách theo loại hồ sơ đang chạy (D-103). */
  const STAGE = { DXMS: 'ĐXMS', KDT1: 'KĐT – chủ trương', KDT2: 'KĐT – phê duyệt KĐT', KHLCNT: 'KHLCNT', GOI: 'Gói thầu', HD: 'Hợp đồng' };
  const stageOf = (r) => (r.kind === 'KDT' ? (r.hsKind === 'KDT' ? 'KDT2' : 'KDT1') : r.kind);
  /* T49 R13: khoảng thời gian xử lý kiến nghị. */
  const KN_BIN = ['≤ 7 ngày', '8 – 15 ngày', '16 – 30 ngày', '> 30 ngày'];
  /* T70 (SRS 31 V0.4): khoảng giá trị ĐXMS (BR-BDX-01-05, ngưỡng là cấu hình, giá trị rỗng tính 0); tag trạng thái theo mục 2.3, ĐXMS điều chỉnh kèm lần. */
  const DX_BIN = ['Dưới 20 tỷ đồng', 'Từ 20 đến dưới 100 tỷ đồng', 'Từ 100 tỷ đồng'];
  const DX_TAG = { NEW: 'default', PD: 'info', OK: 'success', DC: 'success', SUP: 'success', STOP: 'default' };
  const dxStL = (r) => r.st + (r.adjN ? ` (điều chỉnh lần ${r.adjN})` : '');
  const knBin = (d) => KN_BIN[d <= 7 ? 0 : d <= 15 ? 1 : d <= 30 ? 2 : 3];
  const REPORTS = {
    'tong-hop': { title: 'Báo cáo tổng hợp', bl: 'Báo cáo tổng hợp (STT 512–527)', list: [
      { key: 'dtms', title: 'Báo cáo tổng hợp đầu tư mua sắm', fund: true, kindSel: true, rows: (fx) => fx.all,
        metrics: (rs) => Object.entries(KIND).map(([k, l]) => { const a = rs.filter((x) => x.kind === k); return [l, a.length, DONG(sumV(a)) + ' đồng', (r) => r.kind === k]; }),
        groups: [['Tổng hợp theo đơn vị', 'unit'], ['Tổng hợp theo lĩnh vực', 'field', (k) => K().cat('linh-vuc', k)], ['Tổng hợp theo nguồn kinh phí', 'fund', (k) => K().cat('nguon-von', k)]], money: true,
        cols: ['code', 'kind', 'title', 'unit', 'field', 'fund', 'st', 'value', 'date'] },
      { key: 'chuoi', title: 'Báo cáo tiến độ toàn chuỗi ĐTMS', kindSel: true, rows: (fx) => fx.all,
        metrics: (rs, fx) => [['Đang xử lý (tồn đọng)', rs.filter((x) => x.grp === 'run').length, 'hồ sơ chưa hoàn tất', (r) => r.grp === 'run'], ['Hoàn thành', rs.filter((x) => x.grp === 'done').length, '', (r) => r.grp === 'done'],
          ['Dừng / huỷ', rs.filter((x) => x.grp === 'stop').length, '', (r) => r.grp === 'stop'], ['Quá hạn', rs.filter((x) => x.overdue).length, 'theo SLA / mốc', (r) => r.overdue]],
        groups: [['Số lượng theo giai đoạn nghiệp vụ', stageOf, (k) => STAGE[k], Object.keys(STAGE)], ['Số lượng theo trạng thái xử lý', 'grp', (k) => GRP[k], Object.keys(GRP)]], count: true,
        cols: ['code', 'kind', 'title', 'unit', 'st', col('Quá hạn', 110, 'c', (r) => (r.overdue ? badge('Quá hạn', 'error') : K().dash), (r) => (r.overdue ? 1 : 0), (r) => (r.overdue ? 'Quá hạn' : '')), 'date'] },
    ] },
    dxms: { title: 'Báo cáo ĐXMS', bl: 'Báo cáo ĐXMS (STT 528–536)', list: [
      { key: 'dxms', title: 'Báo cáo tình hình ĐXMS', kinds: ['DXMS'], fund: true, rows: (fx) => fx.dx,
        /* T70 (SRS 31 V0.4): BR-BDX-01-01 "{tổng} đồng — bản tính vào tổng"; 01-03 Đang xử lý = Đang phê duyệt; 01-04 số lần điều chỉnh không tính ĐXMS điều chỉnh Chưa khởi tạo. */
        metrics: (rs) => [['Tổng số ĐXMS', rs.length, DONG(sumV(rs)) + ' đồng — bản tính vào tổng', () => true], ['Đã phê duyệt', rs.filter((x) => x.approved).length, 'gồm đang / đã được điều chỉnh', (r) => r.approved],
          ['Đang xử lý', rs.filter((x) => x.state === 'PD').length, '', (r) => r.state === 'PD'],
          ['Phát sinh điều chỉnh', new Set(rs.filter((x) => x.adjChain).map((x) => x.chain)).size, `ĐXMS gốc — ${rs.filter((x) => x.adj && !x.draft).length} lần điều chỉnh`, (r) => r.adjChain]],
        /* T56 (review ChauNNM1 12/11 #34): bỏ khối Theo trạng thái — [T56 bỏ] ['Theo trạng thái', 'st'], */
        /* T59 #52: Top 5 điểm nghẽn quy trình ĐXMS (MS01 / MS02) đặt đầu tiên. */
        groups: [['Top 5 điểm nghẽn quy trình ĐXMS', null, null, null, 'neck', { fams: ['MS01', 'MS02'], top: 5 }], ['Theo đơn vị đề xuất', 'unit'], ['Theo lĩnh vực', 'field', (k) => K().cat('linh-vuc', k)], ['Theo khoảng giá trị', (r) => DX_BIN[(r.value || 0) < 20 ? 0 : (r.value || 0) < 100 ? 1 : 2], null, DX_BIN]], count: true,
        /* T70 (SRS 31 V0.4 BR-BDX-01-06): Bảng chi tiết 11 cột; sắp xếp theo thứ tự mặc định Ngày tạo giảm dần, cùng ngày Mã ĐXMS giảm dần; tệp xuất thêm cột Tính vào tổng (01-07). */
        cols: [col('Mã ĐXMS', 160, '', lk, (r) => r.code), col('Tên đề xuất mua sắm', 320, '', (r) => cl(r.title), (r) => r.title), col('Đề tài / dự án', 280, '', (r) => (r.mission ? cl(r.mission) : K().dash), (r) => r.mission || ''),
          col('Đơn vị đề xuất', 200, '', (r) => cl(r.unit), (r) => r.unit), 'field', 'fund', col('Trạng thái', 240, 'c', (r) => badge(dxStL(r), DX_TAG[r.state]), (r) => dxStL(r)), 'value',
          col('Điều chỉnh từ', 160, '', (r) => (r.adjFrom ? `<a class="link" data-go="dxms/${encodeURIComponent(r.adjFrom)}">${esc(r.adjFrom)}</a>` : K().dash), (r) => r.adjFrom || '', (r) => r.adjFrom || ''),
          col('Ngày tạo', 120, '', (r) => `<span class="num">${esc(r.date)}</span>`, (r) => dk(r.date), (r) => r.date)],
        sort: (a, b) => dk(b.date).localeCompare(dk(a.date)) || b.code.localeCompare(a.code),
        xcols: [col('Tính vào tổng', 120, 'c', (r) => (r.inV === false ? 'Không' : 'Có'), (r) => (r.inV === false ? 0 : 1), (r) => (r.inV === false ? 'Không' : 'Có'))] },
    ] },
    kdt: { title: 'Báo cáo khoản đầu tư', bl: 'Báo cáo Khoản đầu tư (STT 537–545)', list: [
      { key: 'kdt', title: 'Báo cáo tình hình khoản đầu tư', kinds: ['KDT'], fund: true, rows: (fx) => fx.kd,
        metrics: (rs) => [['Tổng số khoản đầu tư', rs.length, '', () => true], ['Tổng mức vốn', DONG(sumV(rs)), 'đồng', () => true], ['Đã phê duyệt chủ trương', rs.filter((x) => x.stage === 'CT_OK').length, 'chờ hồ sơ phê duyệt KĐT', (r) => r.stage === 'CT_OK'],
          ['Đã phê duyệt', rs.filter((x) => x.approved).length, '', (r) => r.approved]],
        /* T59 #53: bỏ khối Theo trạng thái — [T59 #53] ['Theo trạng thái', 'st'], — thay bằng Top 5 điểm nghẽn quy trình KĐT (MS13 / MS14) đặt đầu tiên. */
        groups: [['Top 5 điểm nghẽn quy trình KĐT', null, null, null, 'neck', { fams: ['MS13', 'MS14'], top: 5 }], ['Theo loại hồ sơ đang chạy', 'hsKind', (k) => HS_KDT[k], Object.keys(HS_KDT)], ['Theo đơn vị', 'unit'], ['Theo lĩnh vực', 'field', (k) => K().cat('linh-vuc', k)], ['Theo loại khoản đầu tư', 'type', (k) => K().cat('loai-kdt', k)],
          ['Theo tính chất khoản đầu tư', 'nature', (k) => K().cat('tinh-chat-tai-san', k)], ['Theo nhóm phân loại', 'group']], count: true,
        cols: ['code', 'title', 'unit', 'field', col('Loại khoản đầu tư', 180, '', (r) => esc(K().cat('loai-kdt', r.type)), (r) => r.type, (r) => K().cat('loai-kdt', r.type)), col('Mức độ KĐT', 130, '', (r) => esc(r.group), (r) => r.group), col('Loại hồ sơ đang chạy', 220, '', (r) => esc(HS_KDT[r.hsKind]), (r) => r.hsKind, (r) => HS_KDT[r.hsKind]), 'fund', 'st', 'value', 'date'] },
    ] },
    lcnt: { title: 'Báo cáo lựa chọn nhà thầu', bl: 'Báo cáo lựa chọn nhà thầu (STT 546–585)', list: [
      { key: 'khlcnt', title: 'Báo cáo KHLCNT', kinds: ['KHLCNT'], rows: (fx) => fx.kh,
        metrics: (rs) => [['Tổng số KHLCNT', rs.length, '', () => true], ['Tổng số gói thầu', rs.reduce((s, x) => s + x.n, 0), '', () => true], ['Tổng giá trị KHLCNT', DONG(r2(rs.reduce((s, x) => s + x.value, 0))), 'đồng', () => true], ['Phát sinh điều chỉnh', rs.filter((x) => x.adj).length, 'so với KHLCNT ban đầu', (r) => r.adj]],
        groups: [['Theo trạng thái', 'st'], ['Theo đơn vị', 'unit']], count: true,
        cols: ['code', 'title', 'unit', col('Số gói thầu', 110, 'r', (r) => r.n, (r) => r.n), 'st', 'value', col('Điều chỉnh', 110, 'c', (r) => (r.adj ? 'Có' : 'Không'), (r) => (r.adj ? 1 : 0), (r) => (r.adj ? 'Có' : 'Không')), 'date'] },
      { key: 'to-chuc', title: 'Báo cáo tình hình tổ chức LCNT', kinds: ['GOI'], rows: (fx) => fx.gt,
        metrics: (rs) => [['Tổng số gói thầu', rs.length, DONG(r2(rs.reduce((s, x) => s + x.value, 0))) + ' đồng', () => true], ['Qua mạng', rs.filter((x) => x.online).length, '', (r) => r.online], ['Không qua mạng', rs.filter((x) => !x.online).length, '', (r) => !r.online],
          ['Chậm tiến độ', rs.filter((x) => x.late).length, 'so với KHLCNT', (r) => r.late]],
        groups: [['Theo trạng thái', 'st'], ['Theo loại gói thầu', 'type', (k) => K().cat('loai-goi-thau', k)], ['Theo hình thức LCNT', 'form', (k) => K().cat('hinh-thuc-lcnt', k)], ['Theo phương thức LCNT', 'method', (k) => K().cat('phuong-thuc-lcnt', k)]], count: true,
        cols: ['code', 'title', col('Hình thức LCNT', 190, '', (r) => esc(K().cat('hinh-thuc-lcnt', r.form)), (r) => r.form, (r) => K().cat('hinh-thuc-lcnt', r.form)), col('Qua mạng', 100, 'c', (r) => (r.online ? 'Có' : 'Không'), (r) => (r.online ? 1 : 0), (r) => (r.online ? 'Có' : 'Không')), 'st', 'value'] },
      { key: 'kq', title: 'Báo cáo kết quả LCNT', kinds: ['GOI'], rows: (fx) => fx.gt.filter((g) => g.stx === 'KQ' || g.stx === 'HUY'),
        metrics: (rs) => { const k = rs.filter((x) => x.stx === 'KQ'); return [['Gói đã có KQLCNT', k.length, '', (r) => r.stx === 'KQ'], ['Tổng giá gói thầu', DONG(r2(k.reduce((s, x) => s + x.value, 0))), 'đồng', (r) => r.stx === 'KQ'],
          ['Tổng giá trúng thầu', DONG(r2(k.reduce((s, x) => s + (x.win || x.value), 0))), 'đồng', (r) => r.stx === 'KQ'], ['Gói thầu bị huỷ', rs.filter((x) => x.stx === 'HUY').length, '', (r) => r.stx === 'HUY']]; },
        groups: [['Theo nhà thầu trúng thầu', (r) => (r.winner ? K().nccName(r.winner) : r.assignee || 'Huỷ thầu')]], count: true,
        cols: ['code', 'title', 'st', 'value', mcol('Giá trúng thầu', 170, (r) => r.win), col('Nhà thầu / đơn vị thực hiện', 260, '', (r) => cl(r.winner ? K().nccName(r.winner) : r.assignee), (r) => r.winner || '', (r) => (r.winner ? K().nccName(r.winner) : r.assignee))] },
      { key: 'hieu-qua', title: 'Báo cáo hiệu quả LCNT', kinds: ['GOI'], noStatus: true, rows: (fx) => fx.gt.filter((g) => g.kq && g.srcDate).map((g) => Object.assign({}, g, { dur: Math.abs(HD().days(g.srcDate, g.kq[1])) })),
        metrics: (rs) => [['Thời gian trung bình tổ chức LCNT', (rs.length ? Math.round(rs.reduce((s, x) => s + x.dur, 0) / rs.length) : 0) + ' ngày', 'từ lập đối tượng nguồn đến KQLCNT', () => true], ['Số gói cấu thành chỉ tiêu', rs.length, '', () => true]],
        groups: [['Thời gian theo hình thức LCNT (ngày, trung bình)', 'form', (k) => K().cat('hinh-thuc-lcnt', k), null, 'dur']],
        cols: ['code', 'title', col('Hình thức LCNT', 190, '', (r) => esc(K().cat('hinh-thuc-lcnt', r.form)), (r) => r.form, (r) => K().cat('hinh-thuc-lcnt', r.form)), col('Ngày lập nguồn', 130, '', (r) => esc(r.srcDate), (r) => dk(r.srcDate), (r) => r.srcDate), col('Ngày KQLCNT', 130, '', (r) => esc(r.kq[1]), (r) => dk(r.kq[1]), (r) => r.kq[1]), col('Số ngày', 100, 'r', (r) => r.dur, (r) => r.dur)] },
      /* T49 R11: thêm biểu đồ số gói tham gia / trúng, số hợp đồng; mã nhà thầu mở hộp thoại lịch sử tham gia / trúng thầu và hợp đồng (STT 575, 576). */
      { key: 'nha-thau', title: 'Báo cáo nhà thầu', noStatus: true, rows: (fx) => {
          const m = new Map();
          const get = (code, o) => { if (!m.has(code)) m.set(code, { kind: 'NCC', code, title: K().nccName(code), href: null, join: 0, won: 0, wonV: 0, hd: 0, hist: [], hds: [], date: o.date, unit: o.unit, field: o.field }); return m.get(code); };
          fx.gt.forEach((g) => (g.bidders || []).forEach((b) => { const x = get(b[0], g), won = g.winner === b[0] && g.stx === 'KQ'; x.join += 1; if (won) { x.won += 1; x.wonV = r2(x.wonV + b[1]); }
            x.hist.push({ code: g.code, href: g.href, title: g.title, bid: b[1], won, st: g.st, date: g.date }); }));
          fx.hd.forEach((h) => { const x = get(h.ncc, h); x.hd += 1; x.hds.push({ code: h.code, href: h.href, title: h.title, value: h.value, st: h.st }); });
          const out = [...m.values()].map((x) => Object.assign(x, { value: x.wonV }));
          out.forEach((x) => { NCC[x.code] = x; });
          return out; },
        metrics: (rs) => [['Số nhà thầu', rs.length, '', () => true], ['Lượt tham gia', rs.reduce((s, x) => s + x.join, 0), '', (r) => r.join], ['Lượt trúng thầu', rs.reduce((s, x) => s + x.won, 0), '', (r) => r.won],
          ['Số hợp đồng', rs.reduce((s, x) => s + x.hd, 0), '', (r) => r.hd]],
        groups: [['Giá trị trúng thầu theo nhà thầu', 'title', null, null, 'value', { money: true, unit: 'đồng' }], ['Số gói tham gia theo nhà thầu', 'title', null, null, 'join', { unit: 'gói' }],
          ['Số gói trúng theo nhà thầu', 'title', null, null, 'won', { unit: 'gói' }], ['Số hợp đồng theo nhà thầu', 'title', null, null, 'hd', { unit: 'hợp đồng' }]], money: true,
        cols: [col('Mã nhà thầu', 140, '', (r) => `<a class="link" data-rp-ncc="${esc(r.code)}">${esc(r.code)}</a>`, (r) => r.code), 'title', col('Số gói tham gia', 130, 'r', (r) => r.join, (r) => r.join), col('Số gói trúng', 120, 'r', (r) => r.won, (r) => r.won),
          mcol('Giá trị trúng thầu', 180, (r) => r.wonV), col('Số hợp đồng', 110, 'r', (r) => r.hd, (r) => r.hd),
          col('Lịch sử tham gia', 300, '', (r) => cl(r.hist.map((h) => h.code + (h.won ? ' (trúng)' : '')).join(', ')), (r) => r.hist.length, (r) => r.hist.map((h) => h.code + (h.won ? ' (trúng)' : '')).join(', '))] },
      /* T49 R9: KPI 1 tính đến ngày ký hợp đồng của gói (đã ký), chưa ký thì đến KQLCNT. R10 (STT 584): mỗi KPI có danh sách đối tượng cấu thành (nút Xem). */
      { key: 'kpi', title: 'Báo cáo KPI hoạt động LCNT', noStatus: true, rows: (fx) => {
          const g = fx.gt, h = fx.hd, sg = h.filter((x) => x.signed), kq = g.filter((x) => x.kq && x.srcDate);
          const cap = r2(sg.reduce((s, x) => s + x.cap, 0)), pd = r2(sg.reduce((s, x) => s + x.paid, 0));
          const dur = kq.map((x) => { const c = sg.find((y) => y.h && y.h.pkg === x.code), end = c ? c.h.sign : x.kq[1]; return { x, c, end, d: Math.abs(HD().days(x.srcDate, end)) }; });
          const it = (x, v) => ({ code: x.code, href: x.href, title: x.title, v });
          return [['Thời gian TB từ đề xuất đến ký HĐ / hoàn tất mua sắm', (dur.length ? Math.round(dur.reduce((s, o) => s + o.d, 0) / dur.length) : 0) + ' ngày',
              `${dur.length} gói: ${dur.filter((o) => o.c).length} tính đến ký HĐ, ${dur.filter((o) => !o.c).length} đến KQLCNT (chưa ký HĐ)`, dur.map((o) => it(o.x, `${o.d} ngày (${o.x.srcDate} → ${o.end}, ${o.c ? 'ký ' + o.c.code : 'KQLCNT'})`))],
            ['Tỷ lệ gói thầu thực hiện qua mạng', pct(g.filter((x) => x.online).length, g.length) + '%', `${g.filter((x) => x.online).length}/${g.length} gói`, g.map((x) => it(x, x.online ? 'Qua mạng' : 'Không qua mạng'))],
            ['Tỷ lệ hợp đồng ký điện tử', pct(sg.filter((x) => x.esign).length, sg.length) + '%', `${sg.filter((x) => x.esign).length}/${sg.length} hợp đồng đã ký`, sg.map((x) => it(x, x.esign ? 'Ký điện tử (VContract)' : 'Ký giấy'))],
            ['Tỷ lệ gói thầu phát sinh kiến nghị / khiếu nại', pct(g.filter((x) => x.kn).length, g.length) + '%', `${g.filter((x) => x.kn).length}/${g.length} gói`, g.map((x) => it(x, x.kn ? `${x.kn} kiến nghị / khiếu nại` : 'Không'))],
            ['Tỷ lệ thanh toán thực tế / giá gói thầu', pct(pd, cap) + '%', `${DONG(pd)} / ${DONG(cap)} đồng — phụ thuộc MS24 / SAP`, sg.map((x) => it(x, `${DONG(x.paid)} / ${DONG(x.cap)} đồng (${pct(x.paid, x.cap)}%)`))],
            ['Tỷ lệ gói thầu điều chỉnh so với KHLCNT ban đầu', pct(g.filter((x) => x.adj).length, g.length) + '%', `${g.filter((x) => x.adj).length}/${g.length} gói`, g.map((x) => it(x, x.adj ? 'Có điều chỉnh' : 'Không'))]]
            .map(([title, v, sub, items], i) => ({ kind: 'KPI', code: 'KPI-0' + (i + 1), title, v, sub, items, href: 'bao-cao/lcnt', date: '01/01/2026' })); },
        metrics: null, groups: [],
        cols: [col('Mã chỉ tiêu', 120, '', (r) => esc(r.code), (r) => r.code), 'title', col('Giá trị', 120, 'r', (r) => `<b class="num">${esc(r.v)}</b>`, (r) => parseFloat(r.v), (r) => r.v), col('Dữ liệu cấu thành', 360, '', (r) => cl(r.sub), (r) => r.sub),
          col('Đối tượng cấu thành', 170, 'c', (r) => `<button type="button" class="vbtn secondary sm" data-rp-kpi="${esc(r.code)}">Xem (${r.items.length})</button>`, (r) => r.items.length, (r) => r.items.map((x) => x.code).join(', '))] },
    ] },
    'hop-dong': { title: 'Báo cáo hợp đồng', bl: 'Báo cáo hợp đồng (STT 586–603)', list: [
      { key: 'tinh-hinh', title: 'Báo cáo tình hình hợp đồng', kinds: ['HD'], rows: (fx) => fx.hd,
        metrics: (rs) => [['Tổng số hợp đồng', rs.length, DONG(r2(rs.reduce((s, x) => s + x.value, 0))) + ' đồng', () => true], ['Đúng tiến độ', rs.filter((x) => x.prog === 'Đúng tiến độ').length, '', (r) => r.prog === 'Đúng tiến độ'],
          ['Chậm tiến độ', rs.filter((x) => x.prog === 'Chậm tiến độ').length, '', (r) => r.prog === 'Chậm tiến độ'], [`Sắp hết hạn (≤ ${HD().warnDays('hd')} ngày)`, rs.filter((x) => x.soon).length, 'ngưỡng theo Trigger thông báo', (r) => r.soon]],
        groups: [['Theo trạng thái', 'st'], ['Theo loại hợp đồng', 'type', (k) => K().cat('loai-hop-dong', k)], ['Theo nhà thầu', (r) => K().nccName(r.ncc)], ['Theo đơn vị', 'unit']], count: true,
        cols: ['code', 'title', col('Nhà thầu', 240, '', (r) => cl(K().nccName(r.ncc)), (r) => r.ncc, (r) => K().nccName(r.ncc)), 'unit', 'st', col('Tiến độ', 140, 'c', (r) => esc(r.prog), (r) => r.prog), 'value', col('Ngày hết hạn', 120, '', (r) => esc(r.end || '-'), (r) => dk(r.end), (r) => r.end)] },
      /* T49 R12 (STT 602): bảng chi tiết có 2 chế độ — Theo hợp đồng / Theo đợt thanh toán (một dòng / đợt). */
      { key: 'thanh-toan', title: 'Báo cáo thanh toán hợp đồng', kinds: ['HD'], noStatus: true, views: true, rows: (fx) => fx.hd,
        metrics: (rs) => { const v = r2(rs.reduce((s, x) => s + x.value, 0)), pd = r2(rs.reduce((s, x) => s + x.paid, 0)); return [['Tổng giá trị hợp đồng', DONG(v), 'đồng', () => true], ['Đã tạm ứng', DONG(r2(rs.reduce((s, x) => s + x.adv, 0))), 'đồng', (r) => r.adv > 0],
          ['Đã thanh toán', DONG(pd), 'đồng', (r) => r.paid > 0], ['Còn phải thanh toán', DONG(r2(rs.reduce((s, x) => s + x.remain, 0))), 'đồng', (r) => r.remain > 0], ['Tỷ lệ thanh toán', pct(pd, v) + '%', '', () => true]]; },
        groups: [['Thanh toán theo thời gian (tháng)', null, null, null, 'pays'], ['Đã thanh toán theo đơn vị', 'unit', null, null, 'paid']], money: true,
        cols: ['code', 'title', 'unit', 'value', mcol('Đã tạm ứng', 160, (r) => r.adv), mcol('Đã thanh toán', 170, (r) => r.paid), mcol('Còn phải thanh toán', 190, (r) => r.remain),
          col('Tỷ lệ', 90, 'r', (r) => pct(r.paid, r.value) + '%', (r) => pct(r.paid, r.value)), col('Số đợt thanh toán', 130, 'r', (r) => r.pays.length, (r) => r.pays.length)] },
    ] },
    'tien-do': { title: 'Báo cáo tiến độ & tồn đọng', bl: 'Báo cáo tiến độ & tồn đọng (STT 604–616) + KPI xử lý theo bước (ngoài WBS-0211, comment Figma #11, #16, #20)', list: [
      { key: 'qua-han', title: 'Báo cáo hồ sơ quá hạn', noStatus: true, rows: (fx) => overdueAll(fx),
        metrics: (rs) => [['Hồ sơ quá hạn', rs.length, '', () => true], ['Số ngày quá hạn lớn nhất', rs.length ? Math.max(...rs.map((x) => x.days)) : 0, 'ngày làm việc', () => true], ['Hợp đồng chậm mốc', rs.filter((x) => x.kind === 'HD').length, 'mốc thực hiện quá hạn', (r) => r.kind === 'HD']],
        /* T56 (review ChauNNM1 12/11 #21): thêm Theo người xử lý — ai đang có hồ sơ quá hạn (nguồn: người được giao task Camunda đang quá hạn; mốc hợp đồng: người phụ trách). */
        groups: [['Theo nghiệp vụ', 'kind', (k) => KIND[k]], ['Theo đơn vị', 'unit'], ['Theo người xử lý', (r) => (r.who && r.who !== '-' ? r.who : 'Chưa giao')], ['Theo bước xử lý', 'step']], count: true,
        cols: ['code', 'kind', col('Loại hồ sơ', 220, '', (r) => esc(r.hs), (r) => r.hs), 'title', col('Bước / mốc đang chậm', 280, '', (r) => cl(r.step), (r) => r.step), col('Người / đơn vị đang xử lý', 240, '', (r) => cl(r.who), (r) => r.who), 'unit', col('Ngày nhận', 120, '', (r) => esc(r.since), (r) => dk(r.since), (r) => r.since), col('Số ngày quá hạn', 130, 'r', (r) => r.days, (r) => r.days)] },
      /* T49 R13: thời gian xử lý = ngày nhận → ngày giải quyết (sự kiện ghi ngày giải quyết ở phần tử thứ 5); đang giải quyết thì → ngày dữ liệu. Thêm chiều khoảng thời gian (STT 614). */
      { key: 'kien-nghi', title: 'Báo cáo kiến nghị / khiếu nại', noStatus: true, rows: (fx) => fx.gt.flatMap((g) => g.knEv.map((e, i) => {
          const open = !/Đã giải quyết/.test(e[3]), done = open ? null : e[4] || null;
          return { kind: 'GOI', code: g.code, href: g.href, title: g.title, unit: g.unit, field: g.field, date: e[1], content: e[2], stt: e[3], open, done, days: Math.max(0, HD().days(e[1], done || HD().TODAY)), i }; })),
        metrics: (rs) => [['Tổng số kiến nghị / khiếu nại', rs.length, '', () => true], ['Đang giải quyết', rs.filter((x) => x.open).length, '', (r) => r.open], ['Đã giải quyết', rs.filter((x) => !x.open).length, '', (r) => !r.open],
          ['Thời gian xử lý trung bình', (rs.length ? Math.round(rs.reduce((s, x) => s + x.days, 0) / rs.length) : 0) + ' ngày', 'đã giải quyết: đến ngày giải quyết', () => true]],
        groups: [['Theo trạng thái xử lý', (r) => (r.open ? 'Đang giải quyết' : 'Đã giải quyết')], ['Theo gói thầu', 'code'], ['Theo thời gian xử lý', (r) => knBin(r.days), null, KN_BIN]], count: true,
        cols: [col('Gói thầu', 150, '', lk, (r) => r.code, (r) => r.code), 'title', col('Ngày nhận', 120, '', (r) => esc(r.date), (r) => dk(r.date), (r) => r.date), col('Nội dung', 380, '', (r) => cl(r.content), (r) => r.content),
          col('Trạng thái xử lý', 220, '', (r) => cl(r.stt), (r) => r.stt), col('Ngày giải quyết', 130, '', (r) => esc(r.done || '-'), (r) => dk(r.done), (r) => r.done || ''), col('Thời gian xử lý (ngày)', 160, 'r', (r) => r.days, (r) => r.days)] },
      { key: 'kpi-buoc', title: 'Báo cáo KPI xử lý theo bước', noStatus: true, rows: () => kpiSteps(),
        metrics: (rs) => [['Số bước theo dõi', rs.length, 'quy trình MS01', () => true], ['Bước vượt KPI', rs.filter((x) => x.avg > x.kpi).length, '', (r) => r.avg > r.kpi], ['Số lần ký ngoài hệ thống', rs.reduce((s, x) => s + x.hard, 0), 'có lý do bắt buộc', (r) => r.hard > 0]],
        groups: [['Thời gian xử lý trung bình theo bước (ngày làm việc)', 'title', null, null, 'avg']],
        cols: [col('Bước', 80, 'c', (r) => esc(r.code), (r) => Number(r.code)), 'title', col('Số hồ sơ', 100, 'r', (r) => r.n, (r) => r.n), col('Thời gian TB (ngày LV)', 170, 'r', (r) => ty(r.avg, 1), (r) => r.avg),
          col('KPI (ngày LV)', 130, 'r', (r) => r.kpi, (r) => r.kpi), col('Đạt KPI', 110, 'c', (r) => (r.avg <= r.kpi ? badge('Đạt', 'success') : badge('Vượt', 'error')), (r) => (r.avg <= r.kpi ? 1 : 0), (r) => (r.avg <= r.kpi ? 'Đạt' : 'Vượt')),
          col('Số vòng trả lại', 130, 'r', (r) => r.rounds, (r) => r.rounds), col('Số ý kiến', 100, 'r', (r) => r.cmt, (r) => r.cmt), col('Số lần ký ngoài hệ thống', 130, 'r', (r) => r.hard, (r) => r.hard)] },
    ] },
  };
  /* KPI theo bước: thống kê lịch sử task Camunda của hồ sơ MS01.01 (thời gian, số vòng trả lại, số ý kiến) + số lần ký cứng ghi ở bước trình ký (vars.hardSigns). */
  function kpiSteps() {
    const F = D.flows.MS01, hard = (Flow.state.vars && Flow.state.vars.hardSigns) || [];
    return [[1, 6, 0.9, 0, 2], [5, 6, 1.6, 0, 1], [8, 5, 1.2, 1, 3], [10, 5, 2.4, 1, 4], [13, 4, 1.1, 2, 9], [19, 4, 3.6, 0, 8], [26, 4, 1.4, 1, 5], [36, 3, 1.0, 0, 2], [46, 3, 2.7, 1, 4], [60, 2, 1.8, 0, 3]]
      .map(([t, n, avg, rounds, cmt]) => ({ kind: 'KPI', code: String(t).padStart(2, '0'), title: Flow.taskName ? (F[t] || {}).name || Flow.taskName(t) : '', href: 'quy-trinh', n, avg, rounds, cmt,
        kpi: Math.max(1, Math.ceil(((F[t] || {}).nlv || 0.5) * 2)), hard: (t === 46 ? 2 : t === 60 ? 1 : 0) + hard.filter((x) => x.task === t).length, date: '01/10/2026' }));
  }

  const RP = {};
  const rst = (id) => (RP[id] = RP[id] || { tab: null, drill: null, sort: null, dir: 1 });
  function report(group) {
    // Theo: fe/repo-khcn-hr-tools-fe/src/app/features/reporting/report-dashboard (khối lọc, biểu đồ, bảng + Xuất báo cáo) + app-tabs cho các báo cáo trong nhóm
    const G = REPORTS[group];
    if (!G) return S.viecCuaToi();
    const R = rst(group);
    if (!G.list.some((x) => x.key === R.tab)) R.tab = G.list[0].key;
    const cfg = G.list.find((x) => x.key === R.tab), id = group + ':' + cfg.key;
    const fx = facts();
    fx.od = overdue(fx);
    fx.all.forEach((x) => { x.overdue = !!((x.kind === 'HD' && x.late.length) || ((x.kind === 'DXMS' || x.kind === 'KDT') && fx.od.some((o) => o.obj === x.code))); });
    fx.hd.forEach((h) => { h.soon = h.end && h.grp === 'run' && HD().dk(h.end) >= HD().dk(HD().TODAY) && HD().days(HD().TODAY, h.end) <= HD().warnDays('hd'); });
    /* GIẢ LẬP (R15): gói chậm tiến độ = chưa có KQLCNT mà thời gian bắt đầu LCNT (kế hoạch) là Quý II–III/2026; BE so ngày kế hoạch với ngày thực tế. */
    fx.gt.forEach((g) => { g.late = g.grp === 'run' && g.stx !== 'KH' && /Quý III\/2026|Quý II\/2026/.test(g.start); });
    const L = fst(id), f = L.f;
    const rows = applyF(cfg.rows(fx), Object.assign({}, f, cfg.noStatus ? { st: [] } : {}, cfg.key === 'kpi' || cfg.key === 'kpi-buoc' ? { year: null, from: '', to: '' } : {}));
    const ms = cfg.metrics ? cfg.metrics(rows, fx) : null;
    const drill = R.drill && R.drill.id === id ? R.drill : null;
    let det = drill ? rows.filter(drill.fn) : rows.slice();
    /* T49 R12: chế độ Theo đợt thanh toán — trải các đợt của hợp đồng đã lọc thành dòng. */
    const byDot = cfg.views && R.view === 'dot';
    if (byDot) det = det.flatMap((h) => h.pays.map((p) => ({ kind: 'TT', code: p[0], hd: h.code, href: h.href, title: p[1], unit: h.unit, gross: p[3], ded: r2(p[4] + p[5] + p[6]), value: r2(p[3] - p[4] - p[5] - p[6]), pst: p[7], date: p[8] })));
    const cols = (byDot ? PAY_COLS() : cfg.cols).map(colOf);
    /* T70 (SRS 30 BR-BCC-02-05): chưa bấm tiêu đề cột thì dòng sắp xếp theo thứ tự mặc định của định nghĩa báo cáo (`default_sort`). */
    if (R.sort == null && cfg.sort && !byDot) det.sort(cfg.sort);
    if (R.sort != null && cols[R.sort]) { const c = cols[R.sort]; det.sort((a, b) => { const x = c[4](a), y = c[4](b); return (x > y ? 1 : x < y ? -1 : 0) * R.dir; }); }
    const lst = K().LST[id] = K().LST[id] || { page: 1, size: 10, psOpen: false };
    const pages = Math.max(1, Math.ceil(det.length / lst.size)); if (lst.page > pages) lst.page = pages;
    const from = (lst.page - 1) * lst.size;
    /* Mỗi chiều nhóm: items dùng chung cho biểu đồ, drill-down và Xuất báo cáo theo bộ lọc (GI). */
    const GI = [];
    const charts = (cfg.groups || []).map((gr, gi) => {
      const [title, key, lab, order, val, opt] = gr;
      let items;
      if (val === 'pays') {
        const m = new Map();
        rows.forEach((h) => h.pays.filter((p) => p[7] === 'PAID').forEach((p) => { const k2 = p[8].slice(3); m.set(k2, r2((m.get(k2) || 0) + r2(p[3] - p[4] - p[5] - p[6]))); }));
        items = [...m.entries()].sort((a, b) => dk('01/' + a[0]).localeCompare(dk('01/' + b[0]))).map(([k2, v]) => ({ label: k2, value: v }));
        GI.push({ title, items, fn: null, unit: 'đồng', money: true });
        return vbars(title, items, { money: true, unit: 'đồng', legend: 'Đã thanh toán' });
      }
      /* T59 #52 #53 (D-114 Q6) — GIẢ LẬP: điểm nghẽn = bước của quy trình có nhiều hồ sơ đang quá hạn nhất (cùng nguồn Báo cáo hồ sơ quá hạn),
         bằng nhau thì theo tổng số ngày quá hạn; lấy opt.top bước đầu. Bấm thanh lọc bảng chi tiết theo đối tượng có hồ sơ quá hạn tại bước. */
      if (val === 'neck') {
        const codes = new Set(rows.map((r) => r.code)), m = new Map();
        (fx.od || []).filter((x) => opt.fams.includes(x.fam) && codes.has(x.obj)).forEach((x) => {
          const k2 = x.task != null ? String(x.task) : x.stepName;
          const g2 = m.get(k2) || { key: k2, label: x.task != null ? `Bước ${x.task} — ${x.stepName}` : x.stepName, n: 0, days: 0, objs: new Set() };
          g2.n += 1; g2.days += x.days; g2.objs.add(x.obj); m.set(k2, g2);
        });
        items = [...m.values()].sort((a, b) => b.n - a.n || b.days - a.days).slice(0, opt.top || 5)
          .map((g2) => ({ key: g2.key, label: g2.label, value: g2.n, objs: g2.objs, tip: `${g2.label}: ${g2.n} hồ sơ quá hạn — trung bình ${ty(r2(g2.days / g2.n), 1)} ngày quá hạn` }));
        GI.push({ title, items, fn: (x) => (r) => x.objs.has(r.code), unit: 'hồ sơ quá hạn' });
        return hbars(title, items.map((x, xi) => Object.assign(x, { drill: `${id}|${gi}|${xi}` })), { unit: 'hồ sơ quá hạn' });
      }
      const kf = typeof key === 'function' ? key : (r) => r[key];
      if (val) {
        const m = new Map(), n = new Map();
        rows.forEach((r) => { const k2 = kf(r); m.set(k2, (m.get(k2) || 0) + (r[val] || 0)); n.set(k2, (n.get(k2) || 0) + 1); });
        items = [...m.entries()].map(([k2, v]) => ({ key: k2, label: lab ? lab(k2) : k2, value: r2(val === 'dur' || val === 'avg' ? v / n.get(k2) : v) })).sort(byVal);
      } else {
        /* T70: thẻ Theo trạng thái là nhóm cố định theo vòng đời của đối tượng (SRS 30 BR-BCC-02-03). */
        const ord = order || (key === 'st' && cfg.kinds && cfg.kinds.length === 1 ? stOrder(cfg.kinds[0]) : null);
        items = cfg.count ? countBy(rows, kf, lab, ord) : sumBy(rows, typeof key === 'string' ? key : kf, lab);
      }
      const isMoney = !cfg.count && !(val === 'dur' || val === 'avg');
      const o = opt || (isMoney ? { money: true, unit: 'đồng' } : val ? { unit: 'ngày' } : null);
      const fn = key === 'fund' ? (x) => (r) => r.fund === x.key || (r.fundParts || []).some((q) => q.fund === x.key) : (x) => (r) => kf(r) === x.key;
      GI.push({ title, items, fn, unit: o && o.unit, money: !!(o && o.money) });
      return hbars(title, items.map((x, xi) => Object.assign(x, { drill: `${id}|${gi}|${xi}` })), o);
    });
    /* Ghi lại bộ lọc drill-down để bấm thanh / ô chỉ tiêu lọc bảng chi tiết. */
    DR[id] = { groups: GI.map((g) => (g.fn ? g.items.map((x) => ({ label: `${g.title}: ${x.label}`, fn: g.fn(x) })) : [])), metrics: (ms || []).map((m) => ({ label: m[0], fn: m[3] })) };
    const info = {
      scr: 'SCR-93', name: G.title + ' · ' + cfg.title, uc: 'WBS-0211 › Báo cáo › ' + G.bl + '; Tính năng dùng chung báo cáo (STT 500–511)',
      notes: [
        'Khuôn chung cho mọi báo cáo (report-dashboard của repo-khcn-hr-tools-fe): khối lọc (thời gian năm / khoảng ngày, đơn vị theo phạm vi quyền, lĩnh vực, nguồn kinh phí khi báo cáo hỗ trợ, trạng thái tuỳ báo cáo; Làm mới / Tìm kiếm) → chỉ tiêu tổng hợp → biểu đồ theo chiều nhóm → bảng chi tiết có sắp xếp, phân trang.',
        '<b>Xuất báo cáo</b> (STT 510): tệp Excel theo bộ lọc đang áp — sheet Bộ lọc, Chỉ tiêu, mỗi chiều nhóm một sheet, sheet Chi tiết. <b>Xuất bảng chi tiết</b> (STT 511 "Xuất dữ liệu chi tiết"; T65 #70 đổi nhãn + tooltip cho rõ): chỉ các dòng của bảng chi tiết đang xem (kể cả drill-down). GIẢ LẬP: prototype tải .csv, BE xuất .xlsx.',
        '<b>T65 (kho comment #69–#74, phuctd7 12/11)</b>: khuôn chung cho mọi báo cáo — Từ ngày, Đến ngày là hai trường riêng có nhãn (#74); ô ngày mở popover chọn ngày theo design system cmm-datepicker (#72, #73 — áp chung cho mọi ô ngày của prototype); drill-down: icon ← ở tiêu đề "Chi tiết — …" quay lại danh sách đầy đủ, thay nút "Bỏ lọc chi tiết" (#69, #71), kèm câu hướng dẫn dưới tiêu đề.',
        '<b>T70 (SRS 30 / 31 V0.4)</b>: khuôn chung — ô Quý, Tháng (chọn được khi đã chọn Năm; chọn Tháng xoá Quý và ngược lại); mọi số tiền hiện / xuất theo đồng; thẻ theo dữ liệu sắp giảm dần (bằng nhau theo tên), thẻ Theo trạng thái theo vòng đời và hiện cả trạng thái 0; ô lọc Trạng thái theo vòng đời; Lĩnh vực: bản ghi không có lĩnh vực tính vào "Lĩnh vực khác" (D-120).',
        group === 'dxms' ? '<b>Báo cáo tình hình ĐXMS (SRS 31 V0.4)</b>: phụ đề Tổng số "… đồng — bản tính vào tổng"; Đang xử lý = Đang phê duyệt; khoảng giá trị Dưới 20 / Từ 20 đến dưới 100 / Từ 100 tỷ đồng; Bảng chi tiết 11 cột (thêm Đề tài / dự án, Nguồn kinh phí), sắp xếp mặc định Ngày tạo giảm dần, cùng ngày Mã giảm dần; tệp xuất thêm cột Tính vào tổng. Nguồn kinh phí = nguồn vốn của ĐXMS, mặc định theo đề tài.' : '',
        '<b>Drill-down</b>: bấm ô chỉ tiêu hoặc thanh biểu đồ để lọc bảng chi tiết; bấm mã để mở đối tượng nghiệp vụ (ĐXMS / KĐT / KHLCNT / gói thầu / hợp đồng).',
        'Mỗi báo cáo = một cấu hình (chỉ tiêu, chiều nhóm, cột chi tiết) trên cùng khuôn; BE cung cấp API báo cáo theo bộ lọc. Số liệu tính từ cùng dữ liệu với các danh sách và màn Tổng quan.',
        group === 'dxms' || cfg.key === 'dtms' ? '<b>ĐXMS</b> (T34): Đã phê duyệt gồm ĐXMS Đang điều chỉnh / Đã được điều chỉnh; giá trị mỗi chuỗi điều chỉnh chỉ cộng bản còn hiệu lực (giá trị không cộng có dấu *). Phát sinh điều chỉnh = số ĐXMS gốc có ĐXMS điều chỉnh; drill hiện cả chuỗi. ĐXMS Chưa khởi tạo chỉ hiện khi lọc Trạng thái = Chưa khởi tạo.' : '',
        group === 'dxms' || group === 'kdt' ? `<b>T59 (D-114)</b> — Top 5 điểm nghẽn quy trình ${group === 'dxms' ? 'ĐXMS (MS01 / MS02)' : 'KĐT (MS13 / MS14)'}: GIẢ LẬP — điểm nghẽn = bước (công việc người dùng) của quy trình; xếp theo số hồ sơ đang quá hạn tại bước, bằng nhau thì theo tổng số ngày quá hạn; lấy 5 bước đầu. Nhãn "Bước {số} — {tên bước}"; tooltip: số hồ sơ quá hạn, số ngày quá hạn trung bình. Nguồn = công việc Camunda đang mở quá hạn (cùng nguồn Báo cáo hồ sơ quá hạn), theo bộ lọc đang áp. Bấm thanh lọc bảng chi tiết.${group === 'kdt' ? ' Bỏ khối Theo trạng thái (review #53).' : ''} <b>Câu hỏi BA:</b> có tính cả bước đang chờ nhưng chưa quá hạn / thời gian xử lý trung bình của bước không?` : '',
        group === 'kdt' || cfg.key === 'dtms' || cfg.key === 'chuoi' ? '<b>Khoản đầu tư</b> (D-103, D-104): tách theo loại hồ sơ đang chạy (chủ trương / KĐT); lĩnh vực theo KĐT; nguồn kinh phí theo đề tài / dự án — các đề tài khác nguồn thì giá trị chia theo dòng bóc tách.' : '',
        cfg.key === 'kpi-buoc' ? 'KPI xử lý theo bước — <b>ngoài WBS-0211</b> (comment Figma #11, #16, #20): thời gian xử lý, số vòng trả lại, số ý kiến lấy từ lịch sử task Camunda; KPI = SLA bước; số lần ký cứng lấy từ kết quả trình ký. GIẢ LẬP: số liệu 10 bước là mẫu cố định.' : '',
        cfg.key === 'qua-han' || cfg.key === 'chuoi' ? 'Quá hạn: hồ sơ quy trình lấy trạng thái điều phối từ Camunda (Giám sát tiến trình), hạn bước theo quy trình của hồ sơ (MS01 / MS02 / MS13 / MS14); hợp đồng theo mốc thực hiện quá hạn. Số ngày quá hạn = ngày làm việc. GIẢ LẬP: hạn bước = số ngày làm việc chuẩn × 2; ngày dữ liệu ' + HD().TODAY + '.' : '',
        cfg.key === 'to-chuc' ? 'GIẢ LẬP: gói chậm tiến độ = chưa có KQLCNT mà thời gian bắt đầu LCNT (kế hoạch) là Quý II–III/2026; BE so ngày kế hoạch của KHLCNT với ngày thực tế.' : '',
        cfg.key === 'kpi' ? 'Bấm <b>Xem</b> ở cột Đối tượng cấu thành để xem danh sách gói thầu / hợp đồng tạo nên chỉ tiêu (STT 584). Thời gian TB tính đến ngày ký hợp đồng; gói chưa ký hợp đồng tính đến KQLCNT.' : '',
        cfg.views ? 'Bảng chi tiết có 2 chế độ: <b>Theo hợp đồng</b> và <b>Theo đợt thanh toán</b> (STT 602).' : '',
      ].filter(Boolean),
      q: cfg.key === 'tinh-hinh' ? ['P-80'] : [], src: 'hr-tools reporting/report-dashboard · /reporting',
    };
    const out = det;
    EX[id] = { title: cfg.title, cols: cols.concat(byDot ? [] : (cfg.xcols || []).map(colOf)), rows: out, ms, groups: GI, filter: filterTxt(f, cfg) };
    const kpiSel = cfg.key === 'kpi' && R.kpi ? rows.find((r) => r.code === R.kpi) : null;
    return `<div class="pg">${head({ title: G.title, info })}
      ${G.list.length > 1 ? `<nav class="tabs dx-tabs" role="tablist">${G.list.map((x) => `<button type="button" class="tab ${R.tab === x.key ? 'on' : ''}" role="tab" aria-selected="${R.tab === x.key}" data-rptab="${group}:${x.key}">${esc(x.title)}</button>`).join('')}</nav>` : ''}
      ${filterBar(id, fx, { qm: true, kinds: cfg.kinds || [], kindSel: cfg.kindSel, fund: cfg.fund, noStatus: cfg.noStatus || !cfg.kinds && !cfg.kindSel })}
      ${ms ? `<h2 class="rp-h2">${esc(cfg.title)}</h2><div class="rp-tiles">${ms.map((m, i) => `<button type="button" class="ov-tile rp-tile ${drill && drill.label === m[0] ? 'on' : ''}" data-drill="${id}|m|${i}"><span class="ov-tx"><span class="t">${esc(m[0])}</span>${m[2] ? `<span class="d">${esc(m[2])}</span>` : ''}</span><span class="ov-n"><span class="n num">${m[1]}</span></span></button>`).join('')}</div>` : `<h2 class="rp-h2">${esc(cfg.title)}</h2>`}
      ${charts.length ? `<div class="rp-g2">${charts.join('')}</div>` : ''}
      <section class="flex vcard rp-det"><div class="vcard-h"><h3 class="${drill ? 'rp-back-h' : ''}">${drill ? `<button type="button" class="rp-back" data-drill-clear="${id}" title="Quay lại danh sách chi tiết đầy đủ" aria-label="Quay lại danh sách chi tiết đầy đủ">${icon('back')}</button>Chi tiết — ${esc(drill.label)}` : byDot ? 'Danh sách đợt thanh toán' : 'Danh sách chi tiết'}</h3>
          <div class="r">${cfg.views ? `<span class="rp-view"><button type="button" class="vbtn ${byDot ? 'secondary' : 'primary'}" data-rp-view="${group}:hd">Theo hợp đồng</button><button type="button" class="vbtn ${byDot ? 'primary' : 'secondary'}" data-rp-view="${group}:dot">Theo đợt thanh toán</button></span>` : ''}
            <button type="button" class="vbtn secondary" data-rp-export="${id}" title="Tải Excel các dòng đang hiện ở bảng bên dưới (theo bộ lọc${drill ? ' và mục đang chọn' : ''})">${icon('excel')} Xuất bảng chi tiết</button><button type="button" class="vbtn primary" data-rp-export-all="${id}" title="Tải Excel toàn bộ báo cáo: bộ lọc, chỉ tiêu, các biểu đồ và bảng chi tiết">${icon('excel')} Xuất báo cáo</button></div></div>
        ${drill ? `<p class="cap rp-drill-cap" data-drill-cap>Bảng đang lọc theo mục bạn đã bấm ở ô chỉ tiêu / biểu đồ. Bấm ← để quay lại danh sách chi tiết đầy đủ.</p>` : ''}
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th>${cols.map((c, i) => `<th class="${c[2] || ''} sortable" style="width:${c[1]}px;min-width:${c[1]}px" data-rpsort="${group}:${i}">${esc(c[0])}<span class="sort">${R.sort === i ? (R.dir > 0 ? '▲' : '▼') : '↕'}</span></th>`).join('')}</tr></thead>
          <tbody>${out.slice(from, from + lst.size).map((r, i) => `<tr><td class="ord">${from + i + 1}</td>${cols.map((c) => `<td class="${c[2] || ''}">${c[3](r)}</td>`).join('')}</tr>`).join('') || `<tr><td class="vtable-empty" colspan="${cols.length + 1}"><img src="assets/empty-table.svg" alt="">Không có dữ liệu</td></tr>`}</tbody></table></div>
        ${pager({ id, total: out.length, page: lst.page, size: lst.size, open: lst.psOpen })}</section>
      ${kpiSel ? `<section class="vcard rp-kpi-det"><div class="vcard-h"><h3>Đối tượng cấu thành — ${esc(kpiSel.title)}</h3><div class="r"><button type="button" class="vbtn secondary" data-rp-kpi="">${icon('x')} Đóng</button></div></div>
        ${K().table([['Mã', 160], ['Tên', 380], ['Giá trị dùng để tính', 380]], kpiSel.items, (x) => `<td><a class="link" data-go="${x.href}">${esc(x.code)}</a></td><td>${cl(x.title)}</td><td>${esc(x.v)}</td>`)}</section>` : ''}</div>`;
  }
  /* T49 R12: cột chế độ Theo đợt thanh toán. */
  const PAY_COLS = () => [col('Mã đợt', 140, '', (r) => esc(r.code), (r) => r.code), col('Hợp đồng', 150, '', (r) => `<a class="link" data-go="${r.href}">${esc(r.hd)}</a>`, (r) => r.hd),
    col('Nội dung đợt', 260, '', (r) => cl(r.title), (r) => r.title), 'unit', mcol('Giá trị đề nghị', 170, (r) => r.gross), mcol('Thu hồi / khấu trừ', 180, (r) => r.ded),
    mcol('Thực thanh toán', 170, (r) => r.value), col('Trạng thái', 170, 'c', (r) => badge(...HD().PAY_ST[r.pst]), (r) => r.pst, (r) => HD().PAY_ST[r.pst][0]),
    col('Ngày thanh toán', 130, '', (r) => esc(r.date || '-'), (r) => dk(r.date), (r) => r.date || '')];
  /* Mô tả bộ lọc đang áp cho sheet Bộ lọc khi Xuất báo cáo (STT 510). */
  function filterTxt(f, cfg) {
    const c = K().cat, a = [];
    a.push(['Năm', f.year || 'Tất cả']); a.push(['Quý', f.q ? 'Quý ' + QUY[f.q - 1] : 'Tất cả']); a.push(['Tháng', f.m ? 'Tháng ' + f.m : 'Tất cả']); a.push(['Từ ngày', f.from || '-']); a.push(['Đến ngày', f.to || '-']); a.push(['Đơn vị', f.unit || 'Tất cả']);
    a.push(['Lĩnh vực', f.field ? c('linh-vuc', f.field) : 'Tất cả']);
    if (cfg.fund) a.push(['Nguồn kinh phí', f.fund ? c('nguon-von', f.fund) : 'Tất cả']);
    if (cfg.kindSel) a.push(['Loại nghiệp vụ', f.kind.length ? f.kind.map((k) => KIND[k]).join('; ') : 'Tất cả']);
    if (!(cfg.noStatus || (!cfg.kinds && !cfg.kindSel))) a.push(['Trạng thái', f.st.length ? f.st.map((k) => GRP[k] || k).join('; ') : 'Tất cả']);
    return a;
  }
  const NCC = {};
  const colOf = (c) => (typeof c === 'string' ? COL[c] : c);
  const DR = {}, EX = {};

  /* ---------- Sự kiện ---------- */
  function applyFilter(id) { const L = fst(id); L.f = JSON.parse(JSON.stringify(L.d)); Object.keys(RP).forEach((g) => { if (RP[g].drill && RP[g].drill.id === id) RP[g].drill = null; }); if (K().LST[id]) K().LST[id].page = 1; rerender(); }
  document.addEventListener('input', (e) => {
    const f = e.target.closest && e.target.closest('[data-rpf]');
    if (f) { const [g, key, k2] = f.dataset.rpf.split(':'); const id = k2 ? g + ':' + key : g; fst(id).d[k2 || key] = f.value; }
  });
  document.addEventListener('click', (e) => {
    const t = e.target;
    const tq = t.closest('[data-tqtab]');
    if (tq) { TQ.tab = tq.dataset.tqtab; rerender(); return; }
    /* T61: đổi tab bỏ lọc Trạng thái (4 nhóm khác nhau theo tab); ô chỉ số / thẻ trạng thái mở ngăn chi tiết. */
    const t4 = t.closest('[data-tq4]');
    if (t4) { TQ4.tab = t4.dataset.tq4; const L = fst('tq'); L.d.st = []; L.f.st = []; rerender(); return; }
    const qd = t.closest('[data-tqd]');
    if (qd) { tqDrawer(qd.dataset.tqd); return; }
    const rt = t.closest('[data-rptab]');
    if (rt) { const [g, k2] = rt.dataset.rptab.split(':'); rst(g).tab = k2; rst(g).drill = null; rst(g).sort = null; rerender(); return; }
    const a = t.closest('[data-rpa]');
    if (a) { const parts = a.dataset.rpa.split(':'), act = parts.pop(), id = parts.join(':'); if (act === 'reset') { fst(id).d = emptyF(); fst(id).f = emptyF(); } applyFilter(id); return; }
    const rf = t.closest('[data-rp-refresh]');
    if (rf) { const d = new Date(); fst(rf.dataset.rpRefresh).at = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}`; toast('<b>Thành công</b><br>Đã cập nhật số liệu Dashboard'); rerender(); return; }
    const dr = t.closest('[data-drill]');
    if (dr && dr.dataset.drill.includes('|')) {
      const [id, gi, xi] = dr.dataset.drill.split('|'), g = id.split(':')[0], src = DR[id];
      if (!src) return;
      const it = gi === 'm' ? src.metrics[Number(xi)] : (src.groups[Number(gi)] || [])[Number(xi)];
      if (!it) return;
      rst(g).drill = { id, label: it.label, fn: it.fn };
      if (K().LST[id]) K().LST[id].page = 1;
      rerender();
      const det = document.querySelector('.rp-det'); if (det) det.scrollIntoView({ block: 'start' });
      return;
    }
    const dc = t.closest('[data-drill-clear]');
    if (dc) { rst(dc.dataset.drillClear.split(':')[0]).drill = null; rerender(); return; }
    const so = t.closest('[data-rpsort]');
    if (so) { const [g, i] = so.dataset.rpsort.split(':'), R = rst(g); if (R.sort === Number(i)) R.dir = -R.dir; else { R.sort = Number(i); R.dir = 1; } rerender(); return; }
    /* T49 R12: đổi chế độ bảng thanh toán. */
    const vw = t.closest('[data-rp-view]');
    if (vw) { const [g, v] = vw.dataset.rpView.split(':'), R = rst(g); R.view = v; R.sort = null; R.drill = null; rerender(); return; }
    /* T49 R10: đối tượng cấu thành KPI. */
    const kp = t.closest('[data-rp-kpi]');
    if (kp) { rst('lcnt').kpi = kp.dataset.rpKpi || null; rerender(); const c = document.querySelector('.rp-kpi-det'); if (c) c.scrollIntoView({ block: 'start' }); return; }
    /* T49 R11: hộp thoại nhà thầu — lịch sử tham gia / trúng thầu, hợp đồng (STT 575, 576). */
    const nc = t.closest('[data-rp-ncc]');
    if (nc) {
      const x = NCC[nc.dataset.rpNcc]; if (!x) return;
      const T2 = (h, rows, fn) => K().table(h, rows, fn);
      const m = window.UI.vModal({ title: `Nhà thầu ${x.code} — ${x.title}`, size: 'lg', body: `
        <div class="rp-tiles">${tile('Số gói tham gia', x.join)}${tile('Số gói trúng', x.won)}${tile('Giá trị trúng thầu', DONG(x.wonV), 'đồng')}${tile('Số hợp đồng', x.hd)}</div>
        ${K().card('Lịch sử tham gia / trúng thầu', T2([['Gói thầu', 150], ['Tên gói thầu', 300], ['Giá dự thầu (đồng)', 160, 'r'], ['Kết quả', 120, 'c'], ['Trạng thái gói', 180]], x.hist,
          (h) => `<td><a class="link" data-go="${h.href}" data-close>${esc(h.code)}</a></td><td>${cl(h.title)}</td><td class="r num">${money(h.bid)}</td><td class="c">${h.won ? badge('Trúng thầu', 'success') : badge('Tham gia', 'default')}</td><td>${esc(h.st)}</td>`))}
        ${K().card('Hợp đồng', T2([['Mã hợp đồng', 150], ['Tên hợp đồng', 300], ['Giá trị (đồng)', 150, 'r'], ['Trạng thái', 180]], x.hds,
          (h) => `<td><a class="link" data-go="${h.href}" data-close>${esc(h.code)}</a></td><td>${cl(h.title)}</td><td class="r num">${money(h.value)}</td><td>${esc(h.st)}</td>`))}`,
        actions: '<button type="button" class="vbtn secondary" data-close>Đóng</button>' });
      m.el.dataset.rpNccDlg = x.code;
      return;
    }
    const ex = t.closest('[data-rp-export]');
    if (ex) {
      const x = EX[ex.dataset.rpExport];
      const lines = [['STT'].concat(x.cols.map((c) => c[0]))].concat(x.rows.map((r, i) => [i + 1].concat(x.cols.map((c) => (c[5] || c[4])(r)))));
      const name = download(x.title + ' - chi tiet', lines);
      toast(`<b>Thành công</b><br>Xuất báo cáo thành công (${x.rows.length} dòng) — ${esc(name)}`);
      return;
    }
    /* T49 R8 (STT 510): Xuất báo cáo theo bộ lọc — Bộ lọc, Chỉ tiêu, từng chiều nhóm, Chi tiết (BE: mỗi phần một sheet .xlsx; prototype: một .csv chia phần). */
    const ea = t.closest('[data-rp-export-all]');
    if (ea) {
      const x = EX[ea.dataset.rpExportAll];
      const plain = (v) => String(v == null ? '' : v).replace(/<[^>]+>/g, '');
      const lines = [['[Bộ lọc]']].concat(x.filter, [[]]);
      if (x.ms) lines.push(['[Chỉ tiêu]'], ['Chỉ tiêu', 'Giá trị', 'Ghi chú'], ...x.ms.map((m) => [m[0], plain(m[1]), m[2]]), []);
      x.groups.forEach((g) => lines.push([`[${g.title}]`], ['Nhóm', 'Giá trị' + (g.unit ? ` (${g.unit})` : '')], ...g.items.map((it) => [it.label, g.money ? dongN(it.value) : it.value]), []));
      lines.push(['[Chi tiết]'], ['STT'].concat(x.cols.map((c) => c[0])), ...x.rows.map((r, i) => [i + 1].concat(x.cols.map((c) => (c[5] || c[4])(r)))));
      const name = download(x.title, lines);
      toast(`<b>Thành công</b><br>Xuất báo cáo theo bộ lọc thành công (${x.ms ? x.ms.length + ' chỉ tiêu, ' : ''}${x.groups.length} chiều nhóm, ${x.rows.length} dòng chi tiết) — ${esc(name)}`);
    }
  });
  function download(title, lines, fname) {
    const strip = (v) => String(v == null ? '' : v).replace(/"/g, '""');
    const csv = '﻿' + lines.map((l) => l.map((v) => `"${strip(v)}"`).join(',')).join('\n');
    const name = fname || title.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '-') + '.csv';
    try { const u = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); } catch (err) { /* bỏ qua */ }
    return name;
  }
  /* Ô Từ ngày / Đến ngày dùng khoá "<id>:<trường>" — id báo cáo có dạng "nhóm:báo cáo". */
  window.BaoCao = { tongQuan, report, REPORTS, facts, overdue, overdueAll };
})();
