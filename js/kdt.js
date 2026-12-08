/* PH09 Khoản đầu tư (plan docs/dtms/prototype-KDT-chuan-bi.md v0.3, B1–B2).
   KĐT là đối tượng cha (D-12, như ĐXMS ↔ Hồ sơ và Nhiệm vụ ↔ Hồ sơ của KHCN): SCR-54 danh sách #/kdt, SCR-55 thêm mới / chỉnh sửa
   #/kdt/create, #/kdt/<mã>/edit (không start quy trình), SCR-56 chi tiết #/kdt/<mã>. Hồ sơ Phê duyệt KĐT tạo ở Chỉnh sửa › Tạo hồ sơ
   (#/kdt/<mã>/tao-ho-so — khuôn SCR-25), Lưu = start instance MS13; nhóm MS13 / MS14 / MS15 do hệ thống xác định sau bước 11 ‖ 12 (D-7).
   SCR-66 #/kdt/<mã>/chuyen-luong: thông báo hồ sơ chuyển luồng MS14 (P-53). Layout theo task-management. */
(function () {
  const D = window.D, Flow = window.Flow;
  const { esc, icon, persona, ty, vSelect, badge, pager, norm, toast } = window.UI;
  const rerender = () => window.App.render();
  const head = (o) => window.Screens.head(o);
  const dash = '<span class="dash">-</span>';
  const clamp = (v) => (v ? `<span class="clamp">${esc(v)}</span>` : dash);
  const iconBtn = (ic, label, attrs) => `<button type="button" class="vbtn icon ghost" aria-label="${label}" ${attrs}>${icon(ic)}</button>`;
  const field = (label, ctl, o) => `<div class="vfield ${o && o.err ? 'invalid' : ''} ${o && o.cls ? o.cls : ''}"><div class="lr"><label>${label}</label>${o && o.req ? '<span class="req" aria-hidden="true">*</span>' : ''}</div>${ctl}${o && o.err ? `<p class="msg" role="alert">${esc(o.err)}</p>` : ''}</div>`;
  const kv = (k, v, cls) => `<div class="${cls || ''}"><div class="k">${k}</div><div class="v clamp">${v || '-'}</div></div>`;
  const table = (cols, rows, cell, empty) => `<div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th>${cols.map(([h, w, a]) => `<th class="${a || ''}" style="width:${w}px;min-width:${w}px">${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.length ? rows.map((r, i) => `<tr><td class="ord">${i + 1}</td>${cell(r)}</tr>`).join('') : `<tr><td class="vtable-empty" colspan="${cols.length + 1}"><img src="assets/empty-table.svg" alt="">${empty || 'Chưa có dữ liệu'}</td></tr>`}</tbody></table></div>`;
  const href = (code) => 'kdt/' + encodeURIComponent(code);

  /* Nhãn danh mục (DMDC SCR-33/34/35); ô chọn chỉ có bản ghi đang hoạt động, trừ giá trị KĐT đang giữ. */
  const CAT = { field: 'linh-vuc', type: 'loai-kdt', nature: 'tinh-chat-tai-san' };
  const catLabel = (k, code) => { const r = window.Catalog.rows(CAT[k]).find((x) => x.code === code); return r ? r.name : code || ''; };
  /* D-45: KĐT xuất phát từ nhiệm vụ / đề tài, dự án của Kế hoạch năm — cùng danh sách D.nhiemVu với ĐXMS (SCR-28). */
  const nvText = (c) => { const n = c && D.nvOf(c); return n ? `${n.code} — ${n.name}` : ''; };
  /* T31 B2 (D-69): nhãn "Đề tài / dự án", mã mở Chi tiết đề tài / dự án (SCR-104), như màn ĐXMS (D-66). */
  const nvLink = (c) => (nvText(c) ? `<a class="link" data-go="${window.DeTai.href(c)}">${esc(nvText(c))}</a>` : null);
  /* T45 (D-104): KĐT có nhiều đề tài / dự án (nvs); bản ghi cũ chỉ có nv. Ô liệt kê: 2 dòng (clamp) + tooltip đầy đủ. */
  const nvsOf = (x) => (x && x.nvs && x.nvs.length ? x.nvs : x && x.nv ? [x.nv] : []);
  const nvsCell = (list) => (list.length ? `<span class="clamp" title="${esc(list.map(nvText).join('\n'))}">${list.map(nvLink).filter(Boolean).join('; ')}</span>` : dash);
  const nvOptions = (kind) => D.nhiemVu.map((n) => ({ value: n.code, label: kind ? `${n.code} — ${n.name} (${n.kind})` : `${n.code} — ${n.name}` }));
  const catOptions = (k, cur) => window.Catalog.rows(CAT[k]).filter((r) => r.active || r.code === cur).map((r) => ({ value: r.code, label: r.name }));
  const UNITS = [...new Set(D.personas.slice(0, 1).map((p) => p.unit).concat(D.kdtList.map((x) => x.unit), D.dxmsList.map((x) => x.unit)))];

  /* ---------- Trạng thái KĐT suy từ hồ sơ (§4.1). Bước → trạng thái theo cụm của BPMN MS13 (§1.2). ---------- */
  const KDT_STAGE = {
    NEW: ['Chưa có hồ sơ', 'default'], LAP: ['Đang lập', 'info'], PL: ['Chờ xác nhận phân loại', 'info'],
    GOP: ['Đang lập hồ sơ gộp', 'info'], TDGOP: ['Đang thẩm định hồ sơ gộp', 'info'],
    CT: ['Đang lập chủ trương', 'info'], TDCT: ['Đang thẩm định chủ trương', 'info'], KYCT: ['Chờ ký chủ trương', 'warning'],
    HS: ['Đang lập hồ sơ KĐT', 'info'], TDKDT: ['Đang thẩm định KĐT', 'info'], KYQD: ['Chờ ký quyết định', 'warning'], KYGOP: ['Chờ ký hồ sơ gộp', 'warning'],
    /* T45 (D-103): hồ sơ CT (phạm vi Chủ trương) đã duyệt, chưa có hồ sơ KĐT đã duyệt. */
    CT_OK: ['Đã phê duyệt chủ trương', 'success'],
    OK: ['Đã phê duyệt', 'success'], MS14: ['Chuyển MS14', 'warning'], STOP: ['Dừng theo chỉ đạo', 'default'],
    TD: ['Đang trình Tập đoàn', 'warning'], TDTD: ['Tập đoàn thẩm định, phê duyệt', 'warning'],
  };
  /* [Review 27/11 #147] Trạng thái hiển thị của KĐT — 8 trạng thái theo giai đoạn hồ sơ (chủ trương → phê duyệt). KDT_STAGE (bước chi tiết) vẫn giữ cho
     báo cáo, đề tài / dự án, Tổng quan. Bản nháp = KĐT Lưu nháp (chưa đủ trường bắt buộc); Chưa khởi tạo = KĐT đã Lưu, chưa có hồ sơ.
     Thật: trường trạng thái của bản ghi KĐT, BE cập nhật khi hồ sơ CT / PD khởi tạo, hoàn thành, dừng (listener kết thúc instance Camunda). */
  const KDT_ST = {
    DRAFT: ['Bản nháp', 'default'], NEW: ['Chưa khởi tạo', 'default'], CT_RUN: ['Đang thực hiện chủ trương', 'info'], CT_OK: ['Hoàn thành chủ trương', 'success'],
    PD_RUN: ['Đang thực hiện phê duyệt', 'info'], PD_OK: ['Hoàn thành phê duyệt', 'success'], CT_STOP: ['Dừng xử lý chủ trương', 'default'], PD_STOP: ['Dừng xử lý phê duyệt', 'default'],
  };
  const pickCase = (cs) => cs.find((c) => c.st === 'processing') || cs.find((c) => c.st === 'moved') || cs.find((c) => c.st === 'done') || cs[0] || null;
  /* Hồ sơ hiệu lực theo loại: đang xử lý → đã chuyển luồng (hồ sơ thay đang chạy) → hoàn thành → bản ghi gần nhất. */
  const caseOfKind = (m, k) => pickCase(m.hs.filter((c) => (c.kind || 'CT') === k && effective(c)));
  /* ---------- T113 (D-174, YC-DC-KDT): Điều chỉnh hồ sơ chủ trương / phê duyệt KĐT ----------
     Hồ sơ điều chỉnh = hồ sơ mới cùng loại, adj = { of: mã hồ sơ gốc, no: lần, reason, diff }, chạy lại quy trình như lập (QT-8.6.5 "Điều chỉnh KĐT").
     Hồ sơ gốc (plan T113 §4.1): Đang được điều chỉnh khi hồ sơ điều chỉnh đã Gửi, đang xử lý; Đã được điều chỉnh khi hồ sơ điều chỉnh Hoàn thành;
     hồ sơ điều chỉnh còn ở bước lập (Bản nháp) không đổi gốc; hồ sơ điều chỉnh Dừng xử lý → gốc về trạng thái cũ (không lưu gì thêm: suy lại từ dữ liệu).
     Thật: profile.adjust_of_id, adjust_no; trạng thái gốc ADJUSTING / ADJUSTED ghi khi hồ sơ điều chỉnh khởi tạo / kết thúc (listener instance Camunda). */
  const adjKids = (c) => Flow.kdtCases().filter((y) => y.adj && y.adj.of === c.code);
  const adjDraft = (c) => !!(c.adj && c.st === 'processing' && caseStKey(c) === 'draft');
  function adjState(c) {
    const ks = adjKids(c);
    if (ks.some((y) => y.st === 'done')) return 'adjusted';
    return ks.some((y) => y.st === 'processing' && !adjDraft(y)) ? 'adjusting' : null;
  }
  /* Hồ sơ còn hiệu lực: chưa bị thay bằng hồ sơ điều chỉnh Hoàn thành, không phải hồ sơ điều chỉnh còn ở bước lập. */
  const effective = (c) => adjState(c) !== 'adjusted' && !adjDraft(c);
  function stOf(x, m) {
    if (x.draft) return 'DRAFT';
    m = m || meta(x);
    const kd = caseOfKind(m, 'KDT'), ct = caseOfKind(m, 'CT');
    /* T113 §4.1 (2): hồ sơ chủ trương điều chỉnh mới hơn hồ sơ phê duyệt hiệu lực (điều chỉnh chủ trương sau phê duyệt) → KĐT theo hồ sơ chủ trương,
       phải Điều chỉnh phê duyệt (căn cứ chủ trương mới) mới về Hoàn thành phê duyệt. */
    if (kd && ctAfterPd(ct, kd)) return ct.st === 'done' ? 'CT_OK' : 'CT_RUN';
    if (kd) return kd.st === 'done' ? 'PD_OK' : kd.st === 'stopped' ? 'PD_STOP' : 'PD_RUN';
    if (!ct) return 'NEW';
    if (ct.st === 'done') return ct.scope === 'CT_KDT' || ct.branch === 'BM00' ? 'PD_OK' : 'CT_OK';
    return ct.st === 'stopped' ? 'CT_STOP' : 'CT_RUN';
  }
  const ctAfterPd = (ct, kd) => !!(ct && kd && ct.adj && ct.st !== 'stopped' && kd.parent !== ct.code);
  const stBadge = (k) => badge(KDT_ST[k][0], KDT_ST[k][1]);
  /* [Review 28/11 huylx4 #203] Sửa KĐT khi Bản nháp / Chưa khởi tạo / Dừng xử lý chủ trương; Xoá khi Bản nháp / Chưa khởi tạo (Bản nháp thêm vào để hoàn thiện / bỏ được bản nháp).
     KĐT khác lập hồ sơ ở nút Tạo hồ sơ của Chi tiết KĐT hoặc Danh sách hồ sơ KĐT. */
  const canEdit = (st) => ['DRAFT', 'NEW', 'CT_STOP'].includes(st);
  const canDel = (st) => ['DRAFT', 'NEW'].includes(st);
  /* [Review 27/11 #142] Trạng thái hồ sơ: Bản nháp (hồ sơ đã tạo bằng Lưu nháp, việc lập hồ sơ chưa Gửi — bước 01/04/05 hoặc 50) / Đang xử lý /
     Hoàn thành / Dừng xử lý. [#177, người dùng 27/11: thống nhất theo hồ sơ ĐXMS] hồ sơ kết thúc do tổng mức vốn không thuộc luồng → Đã chuyển quy trình
     (như luong.js CASE_ST của ĐXMS). */
  const CASE_ST = { draft: ['Bản nháp', 'default'], processing: ['Đang xử lý', 'info'], done: ['Hoàn thành', 'success'], moved: ['Đã chuyển quy trình', 'warning'], stopped: ['Dừng xử lý', 'default'],
    adjusting: ['Đang được điều chỉnh', 'warning'], adjusted: ['Đã được điều chỉnh', 'default'] }; /* T113 §4.1 */
  function caseStKey(c) {
    const a = c.st === 'done' || c.st === 'stopped' ? adjState(c) : null;
    if (a) return a;
    if (c.st === 'done') return 'done';
    if (c.st === 'moved') return 'moved';
    if (c.st !== 'processing') return 'stopped';
    const ks = (c.tasks || [c.task]).map(String), lap = LAP[(c.kind || 'CT') === 'KDT' ? 'KDT' : 'CT'];
    return c.flow !== 'MS14' && ks.length && ks.every((k) => lap.includes(k)) ? 'draft' : 'processing';
  }
  const caseBadge = (c) => badge(...CASE_ST[caseStKey(c)]);
  const GROUP = D.kdtGroups;
  const BRANCH = D.kdtBranches;

  /* Tên bước: MS13 từ BPMN_FLOWS (trang MS13); MS14 từ sơ đồ trang MS14. Hồ sơ chưa xác định nhóm đi phần đầu MS13 (bước 1–12). */
  function stepName(c) {
    if (c.st !== 'processing') return '';
    const ks = c.tasks || [c.task];
    if (c.flow === 'MS14') {
      const g = (window.BPMN_DIAGRAMS || {})['MS14'];
      const n = g && g.nodes.find((x) => x.k === 'task' && String(x.t) === String(c.task));
      return n ? n.name : '';
    }
    const T = window.BPMN_FLOWS.MS13.tasks;
    return ks.map((k) => (T[k] || {}).name).filter(Boolean).join(', ');
  }
  const flowLabel = (c) => (c.flow ? GROUP[c.flow] : 'Chưa xác định nhóm');

  /* T45 (D-103): ct = hồ sơ chủ trương hiệu lực (đang xử lý, nếu không thì đã duyệt); kdt = hồ sơ phê duyệt KĐT (đang xử lý / đã duyệt, nếu không thì bản ghi gần nhất);
     approved = hồ sơ KĐT Hoàn thành hoặc hồ sơ CT gộp (scope CT_KDT) Hoàn thành; main = hồ sơ KĐT còn hiệu lực, không có thì hồ sơ CT. */
  function meta(x) {
    const hs = Flow.kdtCases().filter((c) => c.kdt === x.code).map((c) => Object.assign({ title: x.title }, c));
    const of = (k, st) => hs.find((c) => (c.kind || 'CT') === k && c.st === st && effective(c)) || null;
    const ct = of('CT', 'processing') || of('CT', 'done');
    const kdtOn = of('KDT', 'processing') || of('KDT', 'done');
    const kdt = kdtOn || hs.find((c) => c.kind === 'KDT') || null;
    const done = of('KDT', 'done') || (ct && ct.st === 'done' ? ct : null);
    const approved = !!(of('KDT', 'done') || (ct && ct.st === 'done' && ct.scope === 'CT_KDT'));
    /* T113 §4.2 T4: đang điều chỉnh (hồ sơ phê duyệt điều chỉnh đang xử lý, hoặc chủ trương điều chỉnh sau phê duyệt) → KĐT vẫn là nguồn của KHLCNT đã lập
       (approved giữ nguyên), nhưng chưa làm nguồn KHLCNT mới (adjusting). */
    const adjusting = approved && (!!of('KDT', 'processing') || ctAfterPd(ct, kdtOn));
    const last = kdtOn || ct || hs[0] || null;
    const stage = last ? last.stage : 'NEW';
    return { hs, stage, group: last ? last.flow : null, branch: last ? last.branch : null, value: done && done.total != null ? done.total : x.est, approved, main: last, ct, kdt, adjusting };
  }
  /* Cột Hồ sơ chủ trương / phê duyệt (#123): hồ sơ hiệu lực = đang xử lý → hoàn thành (mã lớn nhất trước); không có → hồ sơ gần nhất (eff = false). */
  function hsOfKind(m, k) {
    const all = m.hs.filter((c) => (c.kind || 'CT') === k).sort((a, b) => b.code.localeCompare(a.code));
    if (!all.length) return null;
    const c = all.find((y) => y.st === 'processing' && effective(y)) || all.find((y) => y.st === 'done' && effective(y));
    return { c: c || all[0], eff: !!c, all };
  }
  const hsText = (h) => (!h ? '' : h.c.code + (h.eff ? '' : ` (${CASE_ST[caseStKey(h.c)][0]})`));
  const rowsAll = () => Flow.kdtAll().map((x) => { const m = meta(x); return Object.assign({}, x, m, { st: stOf(x, m), ctCase: hsOfKind(m, 'CT'), pdCase: hsOfKind(m, 'KDT') }); });

  /* ---------- T31 K1, K2 — trường theo IA-DXMS dòng 10–12, 19–21 (plan prototype-T31-kdt-ia-chuan-bi.md §3; D-67). ----------
     Giả lập dùng chung với ĐXMS (T29): Khối đơn vị P-190, tình trạng từng CQCM P-191, Số / Ngày tờ trình P-192.
     Thật: BE thêm tham số lọc cho API danh sách KĐT / hồ sơ KĐT; tình trạng CQCM suy từ việc Camunda của bước thẩm định 27 / 29 / 46 / 55. */
  const toTime = (s) => { const [d, m, y] = String(s || '').split('/').map(Number); return new Date(y, m - 1, d).getTime(); };
  const dk = (s) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s || '').trim()); return m ? `${m[3]}${m[2].padStart(2, '0')}${m[1].padStart(2, '0')}` : ''; };
  const addDays = (s, k) => { const d = new Date(toTime(s)); d.setDate(d.getDate() + k); return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }); };
  function workDays(a, b) {
    let n = 0;
    for (let d = new Date(toTime(a)); d.getTime() < toTime(b); d.setDate(d.getDate() + 1)) if (d.getDay() % 6) n += 1;
    return n;
  }
  /* Hồ sơ đã gửi thẩm định khi qua bước mở vòng đầu tiên: nhánh gộp ký phiếu yêu cầu thẩm định BM-00 ở bước 24, hai giai đoạn mở vòng chủ trương BM-01 ở bước 45. */
  const sentStep = (c) => (c.branch === 'BM00' ? 24 : 45);
  function sentAt(c) {
    if (!c || c.kind === 'DC') return null;
    const reached = c.st === 'done' || (c.st === 'stopped' && !!c.branch) || (c.st === 'processing' && c.flow === 'MS13' && (c.task || 0) >= sentStep(c));
    if (!reached) return null;
    return addDays(c.created, Math.round(Math.max(4, workDays(c.created, c.updated)) * 0.4));
  }
  const RV_TONE = { 'Chưa xem': 'default', 'Đang xem': 'info', 'Đã đồng ý': 'success', 'Yêu cầu sửa': 'warning' };
  /* Tình trạng của từng CQCM với hồ sơ (GIẢ LẬP P-191): hai CQCM mặc định; hồ sơ đang ở giai đoạn thẩm định thì CQCM thứ hai Đang xem. */
  function reviewOf(c) {
    const sent = sentAt(c);
    if (!sent) return [];
    const open = c.st === 'processing' && /^TD/.test(c.stage || '');
    return ['PC', 'TC'].map((id, i) => {
      const q = D.cqcm.find((x) => x.id === id), at = open && i ? null : addDays(sent, 3 + i * 2);
      const st = open && i ? 'Đang xem' : (Number(c.code.slice(-1)) + i) % 3 === 0 ? 'Yêu cầu sửa' : 'Đã đồng ý';
      return { id, unit: q.unit, who: persona(q.doer).name, st, sent, at };
    });
  }
  /* Số, Ngày tờ trình — cấp khi gửi thẩm định (GIẢ LẬP P-192). Ký hiệu đơn vị = chữ đầu các từ. */
  const unitSign = (u) => (u || '').split(/\s+/).map((w) => w[0]).join('').toUpperCase();
  /* T45: hồ sơ KĐT <mã CT>-2 → số tờ trình 028-2/TTr-… (không cắt 3 ký tự cuối của mã có hậu tố). */
  const ttNo = (code) => { const m = /-\d(\d{3})(-\d)?$/.exec(code) || []; return (m[1] || code.slice(-3)) + (m[2] || ''); };
  const ttOf = (c, unit) => { const at = sentAt(c); return at ? { no: `${ttNo(c.code)}/TTr-${unitSign(unit || c.unit)}`, at } : null; };
  const unitsOf = (block) => UNITS.filter((u) => !block || D.blockOf(u) === block);
  const creatorsOf = (rows) => [...new Set(rows.map((x) => x.creator).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const inDate = (v, from, to) => (!from || (v && dk(v) >= dk(from))) && (!to || (v && dk(v) <= dk(to)));
  const csv = (name, lines) => {
    const q = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + lines.map((r) => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' }));
    a.download = name;
    a.click();
    toast('<b>Thành công</b><br>Xuất file thành công');
  };

  /* ---------- SCR-54 Danh sách KĐT ---------- */
  /* [Review 27/11 #148, #150] bỏ bộ lọc Loại KĐT (danh mục) và Nhóm trạng thái; #149 Nhóm KĐT đổi tên Loại KĐT; #147 Trạng thái theo KDT_ST. */
  const emptyFilter = () => ({ code: '', title: '', nv: null, block: null, unit: null, creator: null, field: null, group: [], stage: [], secret: null, from: '', to: '' });
  const L = { kw: '', adv: false, f: emptyFilter(), d: emptyFilter(), page: 1, size: 10, psOpen: false };
  function filtered() {
    const f = L.f;
    return rowsAll().filter((x) => (!L.adv
      ? !L.kw || norm(x.code + ' ' + x.title).includes(norm(L.kw))
      : (!f.code || norm(x.code).includes(norm(f.code))) && (!f.title || norm(x.title).includes(norm(f.title))) && (!f.nv || nvsOf(x).includes(f.nv)) && (!f.unit || x.unit === f.unit)
        && (!f.field || x.field === f.field) && (!f.group.length || f.group.includes(x.group || 'NONE'))
        && (!f.stage.length || f.stage.includes(x.st))
        && (!f.block || D.blockOf(x.unit) === f.block) && (!f.creator || x.creator === f.creator) && (!f.secret || (f.secret === 'Có') === !!x.secret)
        && inDate(x.created, f.from, f.to)));
  }
  function advPanel() {
    const d = L.d;
    const set = (k) => (v) => { d[k] = v; rerender(); };
    const txt = (k, label, ph) => `<div class="vfield"><div class="lr"><label>${label}</label></div><input class="vctl" data-kf="${k}" maxlength="${ph ? 10 : 255}" ${ph ? `placeholder="${ph}"` : ''} value="${esc(d[k])}"></div>`;
    const sel = (k, label, o) => `<div class="vfield"><div class="lr"><label>${label}</label></div>${vSelect(Object.assign({ id: 'kf-' + k, value: d[k], clear: true, searchable: true, onChange: set(k) }, o))}</div>`;
    return `<form class="adv" data-kdt-adv>
      <div class="grid3">
        ${txt('code', 'Mã KĐT')}${txt('title', 'Tên KĐT')}
        ${sel('nv', 'Đề tài / dự án', { placeholder: 'Chọn đề tài / dự án', options: nvOptions() })}
        ${sel('unit', 'Đơn vị đề xuất', { options: [...new Set(Flow.kdtAll().map((x) => x.unit).filter(Boolean))].map((u) => ({ value: u, label: u })) }) /* [30/11] chỉ đơn vị có trên bảng (trước: cả đơn vị của ĐXMS) */}
        ${sel('creator', 'Người tạo', { placeholder: 'Chọn người tạo', options: creatorsOf(Flow.kdtAll()).map((u) => ({ value: u, label: u })) })}
        ${sel('field', 'Lĩnh vực', { searchable: false, options: catOptions('field') })}
        ${sel('group', 'Mức độ KĐT', { multi: true, searchable: false, options: [{ value: 'NONE', label: 'Chưa xác định' }].concat(Object.entries(GROUP).map(([v, label]) => ({ value: v, label }))) })}
        ${sel('stage', 'Trạng thái', { multi: true, options: Object.entries(KDT_ST).map(([v, s]) => ({ value: v, label: s[0] })) })}
        ${sel('secret', 'Mật', { searchable: false, placeholder: 'Tất cả', options: ['Có', 'Không'].map((p) => ({ value: p, label: p })) })}
        ${window.UI.vDateRange({ label: 'Ngày tạo', from: ['data-kf="from"', d.from], to: ['data-kf="to"', d.to] })}
      </div>
      <div class="acts"><button type="button" class="vbtn secondary" data-kl="reset">Làm mới</button><button type="submit" class="vbtn primary">Tìm kiếm</button></div></form>`;
  }

  function list() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/task-management/task-management.component.html (như SCR-27 Danh sách ĐXMS)
    const rows = filtered();
    const pages = Math.max(1, Math.ceil(rows.length / L.size));
    if (L.page > pages) L.page = pages;
    const from = (L.page - 1) * L.size;
    /* [Review 27/11 #123] cột Hồ sơ chủ trương / Hồ sơ phê duyệt (hồ sơ hiệu lực của từng loại); #124 Người tạo sau Đơn vị đề xuất; #145, #149 Nhóm KĐT → Loại KĐT;
       cột Loại KĐT theo danh mục bỏ (cùng #148 — tên "Loại KĐT" chuyển cho Đơn giản / Thông thường / Phức tạp; GIẢ LẬP Q-KDT-01). */
    const cols = [['Thao tác', 100, 'c'], ['Trạng thái', 220, 'c'], ['Mã KĐT', 150], ['Tên KĐT', 320], ['Đề tài / dự án', 280], ['Đơn vị đề xuất', 200], ['Người tạo', 170],
      ['Hồ sơ chủ trương', 160], ['Hồ sơ phê duyệt', 160], ['Mức độ KĐT', 150], ['Tổng mức vốn (VNĐ)', 190, 'r'], ['Ngày tạo', 130], ['Ngày cập nhật', 140]];
    /* [#123, người dùng 27/11] hồ sơ hiệu lực (đang xử lý / hoàn thành) → mã hồ sơ; chỉ có hồ sơ không hiệu lực (Dừng xử lý, Đã chuyển quy trình) → mã hồ sơ gần nhất
       kèm trạng thái mờ; nhiều hồ sơ cùng loại → di chuột xem đủ danh sách; chưa có hồ sơ → "-". */
    /* [Kho comment 30/11 huylx4 #247, #248] dòng 2 của ô = trạng thái của hồ sơ đang hiện (Bản nháp / Đang xử lý / Hoàn thành / Đã chuyển quy trình / Dừng xử lý) —
       thay "(trạng thái)" chỉ ghi khi hồ sơ không hiệu lực (27/11). */
    const hsCell = (h) => (!h ? dash : `<span title="${esc(h.all.length > 1 ? 'Các hồ sơ: ' + h.all.map((c) => `${c.code} (${CASE_ST[caseStKey(c)][0]})`).join('; ') : '')}"><a class="link" data-go="ho-so-kdt/${encodeURIComponent(h.c.code)}">${esc(h.c.code)}</a>${h.all.length > 1 ? ` <span class="faint">+${h.all.length - 1}</span>` : ''}</span><div class="faint" data-hs-st${h.eff ? '' : ' data-hs-off'}>${esc(CASE_ST[caseStKey(h.c)][0])}</div>`);
    const body = rows.slice(from, from + L.size).map((x, i) => `<tr class="click" data-go="${href(x.code)}" data-code="${esc(x.code)}">
        <td class="ord">${from + i + 1}</td><td class="c"><div class="acts">${canEdit(x.st) ? iconBtn('edit', 'Sửa', `data-go="${href(x.code)}/edit"`) : ''}${canEdit(x.st) && canDel(x.st) ? '<span class="sep"></span>' : ''}${canDel(x.st) ? iconBtn('del', 'Xoá', `data-del-kdt="${esc(x.code)}"`) : ''}</div></td>
        <td class="c">${stBadge(x.st)}</td><td><a class="link" data-go="${href(x.code)}">${esc(x.code)}</a></td><td>${clamp(x.title)}</td><td>${nvsCell(nvsOf(x))}</td><td>${clamp(x.unit)}</td><td>${clamp(x.creator)}</td>
        <td>${hsCell(x.ctCase)}</td><td>${hsCell(x.pdCase)}</td><td>${esc(x.group ? GROUP[x.group] || x.group : 'Chưa xác định') /* [30/11 người dùng: giá trị bảng thống nhất với bộ lọc / Excel] trước: "-" */}</td>
        <td class="r num">${x.value != null ? vnd(x.value) : dash}</td><td class="num">${esc(x.created || '')}</td><td class="num">${esc(x.updated)}</td></tr>`).join('');
    const info = {
      scr: 'SCR-54', name: 'Danh sách khoản đầu tư', uc: 'UC-05-01 · WBS PH09 #172, 173 · UR-COM-01, UR-COM-09 · IA-DXMS dòng 10–12 (plan T31 K1, K2; D-67)',
      notes: [
        '<b>Kho comment 28/11 (huylx4 #189, #203–#205):</b> bỏ cột <b>Ngày gửi thẩm định</b> (cả file Excel) và lọc <b>Khối đơn vị</b>. Thao tác theo trạng thái: <b>Sửa</b> khi Bản nháp · Chưa khởi tạo · Dừng xử lý chủ trương; <b>Xoá</b> khi Bản nháp · Chưa khởi tạo (Bản nháp thêm vào để hoàn thiện / bỏ được bản nháp). KĐT khác lập hồ sơ bằng nút Tạo hồ sơ ở Chi tiết KĐT hoặc Danh sách hồ sơ KĐT. Placeholder giữ quy tắc chung SRS Thiết kế dùng chung (ô chọn "Chọn {tên trường}").',
        '<b>Kho comment 27/11 (huylx4 #123, #124, #147–#150):</b> Trạng thái KĐT gồm 8 giá trị — Bản nháp · Chưa khởi tạo · Đang thực hiện chủ trương · Hoàn thành chủ trương · Đang thực hiện phê duyệt · Hoàn thành phê duyệt · Dừng xử lý chủ trương · Dừng xử lý phê duyệt — suy từ hồ sơ hiệu lực của từng loại (hồ sơ gộp BM00 hoàn thành → Hoàn thành phê duyệt). Thêm cột <b>Hồ sơ chủ trương</b>, <b>Hồ sơ phê duyệt</b>; Người tạo sau Đơn vị đề xuất. Tìm kiếm nâng cao bỏ Loại KĐT (danh mục) và Nhóm trạng thái; Nhóm KĐT đổi tên <b>Loại KĐT</b>.',
        '<b>Người dùng 28/11 (Q-KDT-01, #145, #149, #156):</b> Đơn giản / Thông thường / Phức tạp gọi là <b>Mức độ KĐT</b> (trước là Nhóm KĐT; không dùng "Loại KĐT" vì trùng nghĩa với Loại khoản đầu tư); trường danh mục <b>Loại khoản đầu tư</b> (SCR-34, 5 loại theo QT-8.6.5) <b>giữ</b> ở Thêm mới / Chi tiết KĐT (người dùng 28/11 — dùng cho cấp xử lý BB-1509 §2.5 / UQ-GUQ §1.2.2, CQCM thẩm định, điều kiện gộp, báo cáo); không còn cột / bộ lọc ở danh sách (#148) và không hiện ở hồ sơ (#138). <b>Q-KDT-02 (#123):</b> cột Hồ sơ chủ trương / phê duyệt hiện hồ sơ hiệu lực (đang xử lý → hoàn thành); không có hồ sơ hiệu lực thì hiện hồ sơ gần nhất kèm trạng thái (Dừng xử lý / Đã chuyển quy trình); nhiều hồ sơ cùng loại thì có "+n", di chuột xem đủ; chưa có hồ sơ thì "-".',
        '<b>T56 (review minhnh57 BA 12/11 #28, #29, #35, #38):</b> Nhóm KĐT ghi thẳng <b>Đơn giản</b> (MS13) / <b>Thông thường</b> (MS14) / <b>Phức tạp</b> (MS15), không ghi mã; Nhánh hồ sơ ghi <b>BM00</b> / <b>BM01→BM03</b>. Mã quy trình chỉ còn ở trường Quy trình. Nhóm KĐT do hệ thống xác định ở cổng phân luồng sau bước 12 (D-7) — chưa có thì bảng hiện "-" (Tìm kiếm nâng cao vẫn lọc được "Chưa xác định").',
        '<b>KĐT là đối tượng cha</b> (D-12), như ĐXMS: mỗi KĐT có các hồ sơ — hồ sơ <b>Phê duyệt KĐT</b> (MS13 / MS14 / MS15) và sau này hồ sơ Điều chỉnh KĐT. Bố cục theo task-management (như Danh sách ĐXMS).',
        'Thêm mới chỉ tạo KĐT, <b>không khởi tạo quy trình</b>; không chọn quy trình (D-7). Hồ sơ tạo ở Chỉnh sửa KĐT › Danh sách hồ sơ › Tạo hồ sơ.',
        'Trạng thái KĐT suy từ hồ sơ đang xử lý (hoặc hồ sơ Hoàn thành gần nhất): Đang lập → Chờ xác nhận phân loại → nhánh gộp (Đang lập / thẩm định hồ sơ gộp) hoặc hai giai đoạn (chủ trương → hồ sơ KĐT) → Chờ ký quyết định → Đã phê duyệt; Chuyển MS14; Dừng theo chỉ đạo.',
        '<b>Nhóm KĐT</b> (MS13 / MS14 / MS15) do hệ thống xác định sau khi TTMS xác nhận 04 yếu tố (bước 12) — trước đó hiện "Chưa xác định". Tổng mức vốn = của hồ sơ Hoàn thành gần nhất, chưa có thì là tổng mức vốn dự kiến.',
        'Khác source: thêm <b>Tìm kiếm nâng cao</b> (WBS PH09 #173 "Tìm kiếm và bộ lọc nâng cao"; task-management chỉ có ô tìm kiếm). Cột Thao tác: Sửa; Xoá chỉ khi KĐT chưa có hồ sơ.',
        '<b>T31 — theo IA-DXMS</b> (màn Soạn thảo TTr, dòng 10–12; KĐT "cũng chạy như thế" — GA-KDT-0411; D-67): Tìm kiếm nâng cao thêm Khối đơn vị (Đơn vị đề xuất hiện theo khối), Người tạo, Nhóm trạng thái, Mật, Ngày tạo từ – đến; cột Ngày gửi thẩm định, Người tạo, Ngày tạo; <b>Xuất Excel</b> theo các cột đang hiện, mọi dòng thỏa bộ lọc. IA ghi Khối, Đơn vị "chọn nhiều": giữ chọn một như Danh sách ĐXMS (T29) cho thống nhất.',
        'Ánh xạ IA: "Loại biểu mẫu TTr" → Nhóm KĐT (hệ thống xác định, D-7); 12 Trạng thái TTr → Trạng thái KĐT; "Kinh phí đề xuất" → Tổng mức vốn. Bộ lọc "Chi phí năm" chưa dựng (P-202). Lọc theo người thẩm định ở Danh sách hồ sơ KĐT.',
        '<b>T45</b> (D-103, D-104): KĐT có hai loại hồ sơ — <b>Phê duyệt chủ trương KĐT</b> và <b>Phê duyệt KĐT</b>. Hồ sơ chủ trương (BM-01) duyệt xong → trạng thái <b>Đã phê duyệt chủ trương</b> (nhóm Không trong quá trình thực hiện) tới khi lập hồ sơ KĐT; gộp (BM-00) duyệt → Đã phê duyệt. Cột <b>Đề tài / dự án</b> liệt kê mọi đề tài làm căn cứ (2 dòng, di chuột xem đủ); bộ lọc Đề tài / dự án khớp khi KĐT <b>có chứa</b> đề tài đã chọn.',
      ],
      q: ['P-59', 'P-190', 'P-192', 'P-201', 'P-202'], src: 'task-management/task-management.component · /task-management',
    };
    return `<div class="pg">
      ${head({ title: 'Danh sách khoản đầu tư', info, right: `<button type="button" class="vbtn secondary" data-kl="export">${icon('excel')} Xuất Excel</button><button class="vbtn primary" data-go="kdt/create">${icon('add')} Thêm mới</button>` })}
      <div class="vcard">
        <div class="pg-head"><span></span><div class="r">
          ${L.adv ? '' : `<label class="vsearch" style="width:264px">${icon('search')}<input id="kdt-kw" maxlength="255" placeholder="Tìm kiếm theo mã, tên KĐT" value="${esc(L.kw)}"></label>`}
          <button class="vbtn ${L.adv ? 'active' : 'secondary'}" data-kl="adv">${L.adv ? 'Ẩn tìm kiếm nâng cao' : 'Tìm kiếm nâng cao'}</button></div></div>
        ${L.adv ? advPanel() : ''}
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th>${cols.map(([h, w, a]) => `<th class="${a || ''}" style="width:${w}px;min-width:${w}px">${h}</th>`).join('')}</tr></thead>
          <tbody>${body || `<tr><td class="vtable-empty" colspan="${cols.length + 1}"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</td></tr>`}</tbody></table></div>
        ${pager({ id: 'kdt', total: rows.length, page: L.page, size: L.size, open: L.psOpen })}
      </div></div>`;
  }

  /* Xuất Excel SCR-54: các cột đang hiện (trừ Thao tác), mọi dòng thỏa tìm kiếm / bộ lọc. */
  function exportList() {
    const head = ['STT', 'Trạng thái', 'Mã KĐT', 'Tên KĐT', 'Đề tài / dự án', 'Đơn vị đề xuất', 'Người tạo', 'Hồ sơ chủ trương', 'Hồ sơ phê duyệt', 'Mức độ KĐT', 'Tổng mức vốn (VNĐ)', 'Ngày tạo', 'Ngày cập nhật'];
    csv('danh-sach-khoan-dau-tu.csv', [head].concat(filtered().map((x, i) => [i + 1, KDT_ST[x.st][0], x.code, x.title, nvsOf(x).map(nvText).join('; '), x.unit, x.creator || '',
      hsText(x.ctCase), hsText(x.pdCase), x.group ? GROUP[x.group] : 'Chưa xác định', x.value != null ? vnd(x.value) : '', x.created || '', x.updated || ''])));
  }
  document.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.closest('[data-pager="kdt"]')) {
      const b = t.closest('[data-pg]'), s = t.closest('[data-ps]');
      if (b) L.page = Number(b.dataset.pg);
      else if (s) { L.size = Number(s.dataset.ps); L.page = 1; L.psOpen = false; } else if (t.closest('[data-ps-open]')) L.psOpen = !L.psOpen;
      else return;
      rerender(); return;
    }
    if (L.psOpen) { L.psOpen = false; rerender(); }
    const l = t.closest('[data-kl]');
    if (l) {
      if (l.dataset.kl === 'adv') { L.adv = !L.adv; L.d = JSON.parse(JSON.stringify(L.f)); L.page = 1; }
      if (l.dataset.kl === 'reset') { L.d = emptyFilter(); L.f = emptyFilter(); L.page = 1; }
      if (l.dataset.kl === 'export') { exportList(); return; }
      rerender(); return;
    }
    const del = t.closest('[data-del-kdt]');
    if (!del) return;
    /* Nút nằm trong dòng có data-go: chặn listener mở chi tiết của app.js. */
    e.stopImmediatePropagation();
    const x = Flow.findKdt(del.dataset.delKdt);
    const yes = await window.Catalog.confirm({ sev: 'danger', title: 'Xóa khoản đầu tư', desc: `Bạn có chắc chắn muốn xóa khoản đầu tư ${x.title} - ${x.code} không? Thao tác này không thể hoàn tác.`,
      hl: x.title, cancel: 'Hủy', ok: 'Xóa' });
    if (!yes) return;
    Flow.deleteKdt(x.code);
    toast('<b>Thành công</b><br>Xóa khoản đầu tư thành công');
  });
    document.addEventListener('click', (e) => {
    if (e.target.closest('[data-kc-cadd]') && XF.pick.line) { XF.rseq += 1; XF.cost.push({ id: 'c' + XF.rseq, line: XF.pick.line, qty: '', value: '', pkg: '' }); XF.pick.line = null; rerender(); return; }
    const cd = e.target.closest('[data-kc-cdel]');
    if (cd) { XF.cost = XF.cost.filter((r) => r.id !== cd.dataset.kcCdel); if (XF.err.cost) delete XF.err.cost[cd.dataset.kcCdel]; rerender(); }
  });
  document.addEventListener('submit', (e) => {
    if (e.target.matches('[data-kdt-adv]')) { e.preventDefault(); L.f = JSON.parse(JSON.stringify(L.d)); L.page = 1; rerender(); }
  });
  document.addEventListener('input', (e) => {
    const f = e.target.closest('[data-kf]');
    if (f) L.d[f.dataset.kf] = f.value;
    const x = e.target.closest('[data-kx]');
    if (x) XF.v[x.dataset.kx] = x.value;
    /* Không vẽ lại khi đang gõ: Cấp phê duyệt dự kiến theo Tổng mức vốn dự kiến, tổng bóc tách cập nhật tại chỗ; cảnh báo vượt hiện ở lần vẽ lại sau (như SCR-96). */
    if (e.target.id === 'k-est' && e.target.closest('[data-kdt-form]')) {
      const lv = document.getElementById('k-level');
      if (lv) lv.value = derivedK(XF.v, XF.mode === 'edit' && Flow.findKdt(XF.code) ? meta(Flow.findKdt(XF.code)) : null).level;
    }
    /* Card bóc tách: ghi thẳng vào dòng; cảnh báo vượt vẽ lại khi rời ô (change). */
    const ci = e.target.closest('[data-kc-cqty], [data-kc-cval], [data-kc-cpkg]');
    if (ci) {
      const d = ci.dataset, id = d.kcCqty || d.kcCval || d.kcCpkg, r = XF.cost.find((y) => y.id === id);
      /* Giá trị dự tính nhập VNĐ (Q-KDT-03): giữ chuỗi đang gõ, lưu tỷ đồng. */
      if (r && d.kcCval) { r.vIn = ci.value; r.value = vndToTy(ci.value); } else if (r) r[d.kcCqty ? 'qty' : 'pkg'] = ci.value;
      if (d.kcCval) syncSum();
    }
    if (e.target.id === 'kc-name') { C.name = e.target.value; }
    if (e.target.id === 'kc-est') { C.est = vndToTy(e.target.value); delete C.err.est; syncLuong(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.id !== 'kdt-kw') return;
    L.kw = e.target.value.trim(); L.page = 1; rerender();
    const k = document.getElementById('kdt-kw');
    if (k) { k.focus(); k.setSelectionRange(k.value.length, k.value.length); }
  });

  /* ---------- SCR-55 Thêm mới / Chỉnh sửa KĐT ---------- */
  const XF = { mode: 'create', code: null, v: {}, err: {} };
  const tyIn = (n) => (n == null || n === '' ? '' : String(n).replace('.', ','));
  /* [Review 27/11 #99] Thời gian thực hiện = khoảng ngày (vht-calendar từ – đến, DD/MM/YYYY): Ngày bắt đầu, Ngày kết thúc.
     Bản ghi cũ chỉ có chuỗi period ("01/2027 – 12/2027") → lấy được ngày nào thì điền ngày đó. period = "<bắt đầu> – <kết thúc>" để các màn khác hiện như cũ. */
  const rangeOf = (s) => {
    const d = String(s || '').match(/\d{1,2}\/\d{1,2}\/\d{4}/g);
    if (d && d.length) return { start: d[0], end: d[1] || '' };
    /* "MM/YYYY – MM/YYYY" (bản ghi cũ, gợi ý AI bước 3) → ngày đầu tháng – ngày cuối tháng. */
    const m = String(s || '').match(/\b\d{1,2}\/\d{4}\b/g) || [];
    const f = (t, last) => { const [mm, yy] = t.split('/').map(Number); const day = last ? new Date(yy, mm, 0).getDate() : 1; return `${String(day).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yy}`; };
    return { start: m[0] ? f(m[0]) : '', end: m[1] ? f(m[1], true) : '' };
  };
  const periodOf = (x) => (x && (x.start || x.end) ? { start: x.start || '', end: x.end || '' } : rangeOf(x && x.period));
  const periodText = (v) => [v.start, v.end].filter(Boolean).join(' – ');
  const periodErr = (v) => (v.start && v.end && dk(v.end) < dk(v.start) ? 'Ngày kết thúc phải sau hoặc bằng Ngày bắt đầu.' : null);
  const periodField = (v, err) => window.UI.vDateRange({ label: 'Thời gian thực hiện', from: ['data-kx="start" id="k-start"', v.start], to: ['data-kx="end" id="k-end"', v.end], err });
  function resetForm(mode, code) {
    const x = code && Flow.findKdt(code);
    const u = persona(Flow.state.persona).unit;
    Object.assign(XF, { mode, code: code || null, err: {}, pick: { type: null, line: null }, rseq: 0 });
    XF.v = x ? Object.assign({ tscd: x.tscd || null, title: x.title, nvs: nvsOf(x).slice(), unit: x.unit, field: x.field, type: x.type, nature: x.nature, est: tyIn(x.est), period: x.period || '', secret: x.secret ? 'Có' : 'Không', purpose: x.purpose || '', legal: x.legal || '' }, periodOf(x))
      : { title: '', nvs: [], unit: UNITS.includes(u) ? u : null, field: null, type: null, nature: null, est: '', period: '', start: '', end: '', secret: 'Không', purpose: '', legal: '' };
    XF.cost = ((x && x.cost) || []).map((r) => { XF.rseq += 1; return { id: 'c' + XF.rseq, line: r.line, qty: tyIn(r.qty), value: tyIn(r.value), pkg: r.pkg || '' }; });
  }

  /* ---------- T31 B3 — K4 (IA dòng 13; D-68): bóc tách từ dự toán đề tài / dự án khi tạo KĐT ----------
     Cùng card và luật với Thêm mới luồng mua sắm SCR-96 (T29 B9): Loại chi phí → Khoản mục chi phí (chỉ khoản mục Chi mua sắm còn khả dụng) → + Thêm vào KĐT.
     Khả dụng tính chung ĐXMS + KĐT trên cùng bảng dự toán (DeTai.usesOf, D.duToanStats); KĐT đang sửa không tự trừ phần của chính nó. */
  /* [T72 #82, D-122 Q7] đọc số tỷ đồng / số lượng: dấu chấm hay dấu phẩy gõ một lần đều là dấu thập phân ("0.001" = "0,001");
     có cả hai loại dấu → kiểu Việt Nam (chấm nghìn, phẩy thập phân, "1.234,5"); một loại dấu lặp nhiều lần → phân cách nghìn ("1.000.000").
     Trước: bỏ mọi dấu chấm → "0.001" thành 1 tỷ, báo nhầm Vượt giá trị dự toán. Khuôn FE: ô nhập số (vht-text-input type number) chuẩn hoá khi rời ô. */
  const estNum = (s) => {
    let t = String(s == null ? '' : s).trim().replace(/\s/g, '');
    if (t === '') return null;
    const dots = (t.match(/\./g) || []).length, commas = (t.match(/,/g) || []).length;
    if (dots && commas) t = t.replace(/\./g, '').replace(',', '.');
    else if (dots > 1) t = t.replace(/\./g, '');
    else if (commas > 1) t = t.replace(/,/g, '');
    else t = t.replace(',', '.');
    return /^-?\d*\.?\d+$/.test(t) ? Number(t) : NaN;
  };
  /* Rời ô số → hiện lại theo định dạng Việt Nam để người dùng thấy giá trị hệ thống hiểu ("0.001" → "0,001", "1234,5" → "1.234,5"). */
  const numFmt = (n) => n.toLocaleString('vi-VN', { maximumFractionDigits: 6 });
  const typeName = (t) => (D.costTypes.find(([k]) => k === t) || [t, t])[1];
  /* T45 (D-104): dòng dự toán của mọi đề tài / dự án đã chọn (mã dòng = <mã đề tài>-<số> nên không trùng giữa các đề tài). */
  const allLines = () => (XF.v.nvs || []).flatMap((c) => D.duToanOf(c));
  const costLine = (id) => allLines().find((l) => l.id === id) || null;
  const availOf = (l) => {
    const us = ((window.DeTai.usesOf(l.code)[l.id]) || []).filter((u) => !(u.kdt && u.x.code === XF.code));
    const s = D.duToanStats(l, us);
    return { value: s.remain, qty: l.qty == null ? null : l.qty - s.qty };
  };
  const avTxt = (l) => { const a = availOf(l); return `${a.qty == null ? '' : `${a.qty} ${l.uom || ''} · `}${vndT(a.value)}`; };
  /* [T72b, D-123 — như ĐXMS #83] Hệ thống bóc tách (không AI): chọn Đề tài / dự án → hàng hoá của căn cứ ghép vào khoản mục dự toán Chi mua sắm còn khả dụng
     của các đề tài vừa thêm (cùng luật ghép với Lập ĐXMS: đào tạo / chuyển giao → khoản mục Đào tạo, còn lại → Thiết bị), Giá trị dự tính = Σ SL × đơn giá,
     không vượt Còn lại khả dụng; Số lượng = SL còn được mua. Khoản mục đã có dòng thì giữ. Người dùng sửa / xóa / thêm dòng trên bảng.
     Thật: service task bước 2 (tích hợp dự toán / eBOM / tồn kho) ghi biến quy trình. GIẢ LẬP luật ghép như ĐXMS. */
  function sysBocK(nvs) {
    const lines = (nvs || []).flatMap((c) => D.duToanOf(c)).filter((l) => l.buy && l.status !== 'Hoàn thành' && availOf(l).value > 0);
    /* [#92, 17/11 — phương án B, như Lập ĐXMS sysBoc] điền sẵn theo dự toán, không ghép hàng hoá: mỗi dòng dự toán Chi mua sắm còn khả dụng của
       đề tài vừa thêm thành một dòng — Số lượng = SL còn được mua, Giá trị dự tính = Còn lại khả dụng. Khoản mục đã có dòng thì giữ. */
    lines.forEach((l) => {
      if (XF.cost.some((r) => r.line === l.id)) return;
      const a = availOf(l);
      XF.rseq += 1;
      XF.cost.push({ id: 'c' + XF.rseq, line: l.id, qty: a.qty == null ? '' : String(a.qty), value: tyIn(Math.round(a.value * 1000) / 1000), pkg: '', sys: true });
    });
  }
  /* [Review 27/11 #128, #139] Tổng mức vốn dự kiến = Σ Giá trị dự tính đã bóc tách (tỷ đồng), hệ thống tự tính — không nhập tay; null khi chưa có dòng.
     #126, #140: ô hiện theo VNĐ (giá trị lưu vẫn là tỷ đồng như các màn danh sách, báo cáo). Thật: expression của eForm / tính ở BE khi lưu. */
  const costSum = () => {
    if (!XF.cost.length) return null;
    const s = XF.cost.reduce((a, r) => { const n = estNum(r.value); return a + (n && !Number.isNaN(n) ? n : 0); }, 0);
    return Math.round(s * 1e9) / 1e9; /* chính xác tới đồng (Q-KDT-03) */
  };
  const vnd = (t) => (t == null ? '' : Math.round(t * 1e9).toLocaleString('vi-VN'));
  /* [Q-KDT-03, người dùng 28/11] mọi màn KĐT hiện và nhập tiền theo VNĐ (danh sách, bóc tách, chi tiết, CSV, chuyển luồng); giá trị lưu vẫn là tỷ đồng
     như eForm, văn bản, báo cáo (các nơi này giữ tỷ đồng). Ô nhập VNĐ: dấu chấm / khoảng trắng là phân cách nghìn, dấu phẩy là thập phân ("1.500.000" = 1,5 triệu). */
  const vndNum = (s) => { const t = String(s == null ? '' : s).trim().replace(/[\s.]/g, '').replace(',', '.'); return t === '' ? null : /^-?\d*\.?\d+$/.test(t) ? Number(t) : NaN; };
  const vndT = (t) => (t == null ? null : vnd(t) + ' VNĐ');
  /* Ô nhập VNĐ → chuỗi tỷ đồng (giá trị nội bộ); sai định dạng thì giữ nguyên chuỗi để báo lỗi. */
  const vndToTy = (sv) => { const n = vndNum(sv); return n == null ? '' : Number.isNaN(n) ? sv : (n / 1e9).toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 15 }).replace('.', ','); };
  /* Giá trị dự tính của dòng bóc tách trên ô nhập: chuỗi đang gõ (vIn) hoặc VNĐ của giá trị lưu. */
  const valIn = (r) => { if (r.vIn != null) return r.vIn; const n = estNum(r.value); return n == null || Number.isNaN(n) ? (r.value || '') : vnd(n); };
  const sumHtml = () => `Tổng giá trị dự tính đã bóc tách: <b>${vndT(costSum() || 0)}</b> — hệ thống điền vào Tổng mức vốn dự kiến; tổng mức vốn thực tế chốt sau báo giá (bước 10).`;
  /* Gõ Giá trị dự tính → cập nhật tại chỗ tổng bóc tách, Tổng mức vốn dự kiến (VNĐ) và Cấp phê duyệt dự kiến. */
  function syncSum() {
    const sm = document.querySelector('[data-kc-sum]');
    if (sm) sm.innerHTML = sumHtml();
    const s = costSum();
    ['k-est', 'kc-xest'].forEach((id) => { const el = document.getElementById(id); if (el && s != null) el.value = vnd(s); });
    const lv = document.getElementById('k-level');
    if (lv && s != null) lv.value = derivedK(Object.assign({}, XF.v, { est: tyIn(s) }), XF.mode === 'edit' && Flow.findKdt(XF.code) ? meta(Flow.findKdt(XF.code)) : null).level;
  }
  /* [Review 27/11 #144] Hình thành gói thầu: chọn Hình thành / Không hình thành gói thầu (thay ô tên gói thầu dự kiến; tên gói đặt ở KHLCNT).
     Bản ghi cũ còn ghi tên gói → coi là Hình thành gói thầu. */
  const PKG = ['Hình thành gói thầu', 'Không hình thành gói thầu'];
  const pkgOf = (p) => (!p ? '' : PKG.includes(p) ? p : PKG[0]);
  const pkgSel = (r) => vSelect({ id: 'kc-pkg-' + r.id, value: pkgOf(r.pkg) || null, placeholder: 'Chọn', options: PKG.map((p) => ({ value: p, label: p })), onChange: (v) => { r.pkg = v || ''; rerender(); } });
  /* o (hồ sơ chủ trương, khuôn SCR-96): o.title — tiêu đề card, o.top — ô chọn đầu card, o.msg — lỗi của card;
     o.inherit — [Review 27/11 #131–#136] hồ sơ chủ trương kế thừa bóc tách của KĐT đã khai báo: không Thao tác / hàng chọn chi phí, Số lượng và Giá trị khoá. */
  function costCard(lock, o) {
    const nvs = XF.v.nvs || [], all = allLines(), p = XF.pick, err = XF.err.cost || {};
    const ref = [...new Set(nvs.map((c) => (D.nvOf(c) || {}).loai).filter((k) => k && k !== 'KHCN'))];
    const head = `<div class="vcard-h"><h3>${(o && o.title) || 'Bóc tách hạng mục'}</h3>${ref.length ? `<span class="cap">Dự toán tham khảo — căn cứ của loại ${esc(ref.join(', '))} là tài liệu căn cứ đính kèm</span>` : ''}</div>${(o && o.top) || ''}${o && o.msg ? `<p class="msg lf-err" role="alert">${esc(o.msg)}</p>` : ''}`;
    /* Form đang nhập: mã đề tài là chữ (không mở trang khác làm mất dữ liệu đang nhập). */
    const nvTd = (l) => `<td><span title="${esc(nvText(l.code))}">${l.code ? esc(l.code) : dash}</span></td>`;
    const inh = !!(o && o.inherit);
    if (!nvs.length) return `<section class="vcard" data-kc-cost>${head}<div class="lf-empty">${inh ? 'Chọn Khoản đầu tư đã khai báo — bảng bóc tách lấy theo KĐT.' : 'Chọn Đề tài / dự án để bóc tách chi phí từ dự toán.'}</div></section>`;
    /* [Review 27/11 Nhi #162] bỏ dòng "Tổng giá trị dự tính đã bóc tách" dưới bảng — tổng đã ở ô Tổng mức vốn dự kiến (VNĐ). */
    const foot = '';
    if (lock) {
      return `<section class="vcard" data-kc-cost>${head}${table([['Mã đề tài / dự án', 150], ['Loại chi phí', 200], ['Khoản mục chi phí', 240], ['ĐVT', 80], ['Số lượng đề xuất', 140, 'r'], ['Giá trị dự tính (VNĐ)', 190, 'r'], ['Hình thành gói thầu', 220]], XF.cost, (r) => {
        const l = costLine(r.line) || {};
        return `${nvTd(l)}<td>${clamp(typeName(l.type))}</td><td>${clamp(l.item)}</td><td>${esc(l.uom || '')}</td><td class="r num">${esc(r.qty || '-')}</td><td class="r num">${r.value ? esc(valIn(r)) : '-'}</td><td>${clamp(pkgOf(r.pkg))}</td>`;
      }, 'Chưa bóc tách chi phí từ dự toán')}<div class="cap mt8">KĐT đã có hồ sơ: dòng bóc tách đã chuyển thành hạng mục của hồ sơ ở bước 01, 05 — sửa trong hồ sơ.</div></section>`;
    }
    /* Góp ý 05/11: khoản mục TTMS đặt Hoàn thành không bóc tách thêm (GIẢ LẬP P-203). */
    const lines = all.filter((l) => l.buy && l.status !== 'Hoàn thành' && availOf(l).value > 0);
    const types = [...new Set(lines.map((l) => l.type))];
    const pickUpd = (fn) => (x) => { fn(x); rerender(); };
    /* [T72 #76, D-122 Q8] bảng bóc tách ngay dưới phần đầu card (ô Đề tài / dự án của hồ sơ), hàng chọn Loại chi phí / Khoản mục xuống dưới bảng. */
    const picker = `<div class="grid3 mt8" data-kc-pick>
        ${field('Loại chi phí', vSelect({ id: 'kc-ctype', value: p.type, placeholder: 'Chọn loại chi phí', options: types.map((t) => ({ value: t, label: typeName(t) })),
    onChange: pickUpd((x) => { p.type = x; p.line = null; }) }))}
        ${field('Khoản mục chi phí', vSelect({ id: 'kc-cline', value: p.line, searchable: true, disabled: !p.type, placeholder: p.type ? 'Chọn khoản mục chi phí' : 'Chọn loại chi phí trước',
    options: lines.filter((l) => l.type === p.type).map((l) => ({ value: l.id, label: `${nvs.length > 1 ? l.code + ' · ' : ''}${l.item} — còn ${avTxt(l)}` })), onChange: pickUpd((x) => { p.line = x; }) }))}
        <div class="vfield"><div class="lr"><label>&nbsp;</label></div><div class="row"><button type="button" class="vbtn secondary" data-kc-cadd ${p.line ? '' : 'disabled'}>${icon('add')} Thêm vào KĐT</button></div></div>
      </div>`;
    return `<section class="vcard" data-kc-cost>${head}
      ${table((inh ? [] : [['Thao tác', 80, 'c']]).concat([['Mã đề tài / dự án', 150], ['Nguồn vốn', 170], ['Loại chi phí', 200], ['Khoản mục chi phí', 220], ['ĐVT', 80], ['Còn lại khả dụng', 160, 'r'], ['SL còn được mua', 140, 'r'],
    ['Số lượng đề xuất', 140], ['Giá trị dự tính (VNĐ)', 190], ['Hình thành gói thầu', 220]]), XF.cost, (r) => {
    const l = costLine(r.line) || {}, e = err[r.id] || {}, a = availOf(l), q = estNum(r.qty), n = estNum(r.value);
    /* Vượt phần còn lại: cảnh báo, không chặn khi tạo (BR-KDT-02-04); chặn khi chốt báo giá (P1, BR-KDT-04-11 — T29 B4, K6). Vượt dự toán của dòng: chặn Lưu. */
    /* [T72b, D-123 — như ĐXMS #84] cột SL còn được mua tách khỏi Còn lại khả dụng; vượt: cảnh báo, không chặn. */
    const warn = [q != null && !Number.isNaN(q) && a.qty != null && q > a.qty ? `Vượt số lượng còn được mua (${a.qty}${l.uom ? ' ' + l.uom : ''}).` : '',
      n != null && !Number.isNaN(n) && n > a.value && n <= l.value ? `Vượt giá trị còn lại khả dụng (${vndT(a.value)}).` : ''].filter(Boolean).join(' ');
    const inp = (k, ph, max) => `<div class="vfield ${e[k] ? 'invalid' : ''}"><input class="vctl" data-kc-c${k}="${r.id}" maxlength="${max}" placeholder="${ph}" value="${esc(k === 'val' ? valIn(r) : r[k])}" ${e[k] ? 'aria-invalid="true"' : ''} ${inh ? 'disabled' : ''}>${e[k] ? `<p class="msg" role="alert">${esc(e[k])}</p>` : ''}</div>`;
    return `${inh ? '' : `<td class="c">${iconBtn('del', 'Xóa dòng', `data-kc-cdel="${r.id}"`)}</td>`}${nvTd(l)}<td>${clamp(l.fund)}</td>
        <td>${clamp(typeName(l.type))}</td><td>${clamp(l.item)}${warn ? `<div class="t-err" data-kc-cwarn>${esc(warn)}</div>` : ''}</td><td>${esc(l.uom || '')}</td><td class="r num">${vndT(a.value)}</td><td class="r num" data-kc-cqleft="${r.id}">${a.qty == null ? dash : `${a.qty} ${esc(l.uom || '')}`}</td>
        <td>${inp('qty', 'Nhập số lượng', 10)}</td><td>${inp('val', 'Nhập giá trị (VNĐ)', 19)}</td>
        <td data-kc-cpkg-cell="${r.id}">${pkgSel(r)}</td>`;
  }, inh ? 'KĐT chưa có dòng bóc tách — bổ sung ở Chỉnh sửa KĐT' : 'Chưa bóc tách chi phí — chọn Loại chi phí, Khoản mục chi phí rồi Thêm vào KĐT')}${inh ? '' : picker}${foot}</section>`;
  }
  /* Trường chỉ đọc (IA dòng 13): hệ thống suy, không chọn (D-7). Cấp phê duyệt dự kiến theo phân cấp thẩm quyền (D-33, GIẢ LẬP P-90) với Tổng mức vốn dự kiến; chốt ở bước 13. */
  const LEVEL = { VHT: 'Tổng Giám đốc VHT', TD: 'Tập đoàn' };
  function derivedK(v, m) {
    const e = estNum(v.est), r = e != null && !Number.isNaN(e) ? D.kdtAuthOf({ type: v.type, field: v.field }, e) : null;
    return {
      /* [Review 27/11 #102] hai trường khác nhau: Loại biểu mẫu = nhánh hồ sơ (BM00 gộp / BM01→BM03 hai giai đoạn), Mức độ KĐT (trước: Nhóm KĐT) = Đơn giản / Thông thường / Phức tạp. */
      tpl: m && m.branch ? BRANCH[m.branch] : 'Chưa xác định — hệ thống xác định sau bước 12',
      form: m && m.group ? GROUP[m.group] : 'Chưa xác định — hệ thống xác định sau bước 12',
      level: r ? `Chủ trương: ${LEVEL[r.ct]} · KĐT: ${LEVEL[r.kdt]} — dự kiến, chốt ở bước 13` : 'Theo tổng mức vốn sau báo giá — chốt ở bước 13',
      sign: v.secret === 'Có' ? 'Ký ngoài hệ thống — Ký tay (hồ sơ Mật)' : 'VOffice — đổi được khi trình ký',
    };
  }
  /* SCR-56: bảng chỉ xem các dòng đã bóc tách. */
  function costView(x) {
    return `<section class="vcard" data-kdt-cost><h3>Bóc tách hạng mục</h3>${table([['Mã đề tài / dự án', 150], ['Nguồn vốn', 170], ['Loại chi phí', 200], ['Khoản mục chi phí', 220], ['ĐVT', 80],
      ['Số lượng đề xuất', 130, 'r'], ['Giá trị dự toán (VNĐ)', 180, 'r'], ['Giá trị dự tính (VNĐ)', 180, 'r'], ['Hình thành gói thầu', 200]], x.cost || [], (r) =>
      `<td><a class="link" data-go="${window.DeTai.href(r.code)}">${esc(r.code)}</a></td><td>${clamp(r.fund)}</td><td>${clamp(typeName(r.type))}</td><td>${clamp(r.item)}</td>
        <td>${esc(r.uom || '')}</td><td class="r num">${r.qty == null ? '-' : esc(String(r.qty))}</td><td class="r num">${r.budget != null ? vnd(r.budget) : '-'}</td><td class="r num">${r.value != null ? vnd(r.value) : '-'}</td><td>${clamp(pkgOf(r.pkg))}</td>`, 'Chưa bóc tách chi phí từ dự toán')}</section>`;
  }
  /* [Review 28/11 huylx4 #206, GIẢ LẬP Q-KDT-06] Loại khoản đầu tư tự điền, không sửa, theo Loại dự án / đề tài của các đề tài đầu vào:
     KHCN → Khoa học công nghệ; SXKD → Kinh doanh; Hoạt động TX → Trang bị nội bộ; Dự án đầu tư mua sắm tài sản → Trang bị nội bộ; Dự án đầu tư xây dựng… → Bất động sản.
     [Kho comment 30/11 huylx4 #206, người dùng 30/11 "trong mọi trường hợp"] trường luôn khoá: các đề tài khác loại → lấy theo đề tài đầu tiên ánh xạ được
     (GIẢ LẬP Q-KDT-06); chưa chọn đề tài → trống. Trước 30/11: không suy được thì người lập chọn. Thật: cột ánh xạ Loại dự án → Loại khoản đầu tư ở danh mục SCR-34. */
  function typeOfNvs(nvs) {
    const one = (n) => { if (!n) return null; if (n.loai === 'KHCN') return 'KHCN'; if (n.loai === 'SXKD') return 'SXKD'; if (n.loai === 'Hoạt động TX') return 'TBNB';
      if (n.loai === 'Dự án đầu tư') return /xây dựng/i.test(n.loaiCt || '') ? 'BDS' : /mua sắm tài sản/i.test(n.loaiCt || '') ? 'TBNB' : null; return null; };
    return (nvs || []).map((c) => one(D.nvOf(c))).find(Boolean) || null;
  }
  const notFound = (title) => `<div class="pg">${head({ title, back: 'kdt', lg: true })}<section class="vcard pad24"><div class="empty-t">Không tìm thấy khoản đầu tư.</div></section></div>`;

  /* T45 (D-104): đổi danh sách đề tài / dự án — bỏ đề tài thì bỏ các dòng bóc tách của đề tài đó (KĐT đã có hồ sơ: card chỉ xem, giữ dòng);
     Lĩnh vực mặc định theo đề tài đầu tiên khi còn trống. Lĩnh vực các đề tài khác nhau: không chặn (GIẢ LẬP). */
  function setNvs(list, lock) {
    const v = XF.v, added = list.filter((c) => !(v.nvs || []).includes(c));
    v.nvs = list.slice();
    delete XF.err.nv;
    if (!lock) {
      XF.cost = XF.cost.filter((r) => costLine(r.line));
      sysBocK(added); // [T72b, D-123] đề tài vừa thêm → hệ thống bóc tách
      if (XF.err.cost) Object.keys(XF.err.cost).forEach((id) => { if (!XF.cost.some((r) => r.id === id)) delete XF.err.cost[id]; });
      if (XF.pick.line && !costLine(XF.pick.line)) XF.pick.line = null;
      if (XF.pick.type && !allLines().some((l) => l.type === XF.pick.type)) XF.pick = { type: null, line: null };
    }
    const n = D.nvOf(v.nvs[0]);
    if (n && !v.field && !lock) v.field = n.field;
  }
  function form() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/task-management/components/task-create/task-create.component.html (mode create / edit), như SCR-28
    const edit = XF.mode === 'edit', x = edit && Flow.findKdt(XF.code);
    if (edit && !x) return notFound('Chỉnh sửa khoản đầu tư');
    const v = XF.v, err = XF.err, back = edit ? href(XF.code) : 'kdt';
    const m = edit ? meta(x) : null;
    const lock = edit && m.stage !== 'NEW';
    const upd = (k) => (val) => { v[k] = val; delete err[k]; rerender(); };
    const txt = (k, ph, o) => `<input class="vctl" data-kx="${k}" id="k-${k}" maxlength="${(o && o.max) || 255}" placeholder="${ph}" value="${esc(v[k])}" ${err[k] ? 'aria-invalid="true"' : ''}>`;
    /* [Review 27/11 #128] Tổng mức vốn dự kiến tự tính theo bóc tách (KĐT đã có hồ sơ: giữ giá trị đã lưu). */
    const sum = lock ? null : costSum();
    if (sum != null) v.est = tyIn(sum);
    const dk3 = derivedK(v, m);
    /* [#93, 17/11] như Lập ĐXMS (SCR-96, T29 B12): Đề tài / dự án là trường đầu tiên, đặt đầu card bóc tách — card này trước Thông tin chung KĐT.
       [Review 27/11 #125] bỏ ô Loại (chỉ đọc theo đề tài) — chỉ chọn Đề tài / dự án; ô chọn vẫn ghi Loại trong nhãn. */
    const nvTop = `<div class="grid3">${field('Đề tài / dự án', vSelect({ id: 'k-nv', multi: true, clear: true, value: v.nvs, searchable: true, placeholder: 'Chọn đề tài / dự án', invalid: !!err.nv,
      options: nvOptions(true), onChange: (val) => { setNvs(val || [], lock); rerender(); } }), { req: true, err: err.nv, cls: 'span2' })}</div>`;
    if (!lock) { v.type = typeOfNvs(v.nvs); if (v.type) delete err.type; }
    const cat = (k, label) => field(label, vSelect({ id: 'k-' + k, value: v[k], placeholder: k === 'type' ? 'Hệ thống tự điền theo đề tài / dự án' : 'Chọn ' + label.toLowerCase(), invalid: !!err[k], disabled: lock || k === 'type', options: catOptions(k, v[k]), onChange: upd(k) }), { req: true, err: err[k] });
    const canDraft = !edit || !!x.draft;
    const info = {
      scr: 'SCR-55', name: edit ? 'Chỉnh sửa khoản đầu tư' : 'Thêm mới khoản đầu tư', uc: 'UC-05-01 · WBS PH09 #175 · UR-KDT-01, UR-KDT-02, UR-KDT-11 · IA-DXMS dòng 13 (plan T31 K3, K4; D-68, D-69)',
      notes: [
        '<b>Kho comment 30/11 (huylx4 #206; người dùng 30/11 "trong mọi trường hợp"):</b> <b>Loại khoản đầu tư</b> luôn khoá, hệ thống điền theo căn cứ (Đề tài / dự án) — các đề tài khác loại thì lấy theo đề tài đầu tiên (GIẢ LẬP Q-KDT-06), chưa chọn đề tài thì trống. Không còn trường hợp người lập tự chọn (thay câu "không suy được thì người lập chọn" ở mục 28/11 dưới đây).',
        '<b>Kho comment 28/11 (huylx4 #206, #209):</b> bỏ ô <b>Loại biểu mẫu</b> (nhánh hồ sơ — xem ở hồ sơ / Chi tiết KĐT). <b>Loại khoản đầu tư</b> hệ thống tự điền theo Loại dự án / đề tài của đề tài đầu vào, không sửa — <b>GIẢ LẬP Q-KDT-06</b>: KHCN → Khoa học công nghệ; SXKD → Kinh doanh; Hoạt động TX, Dự án đầu tư mua sắm tài sản → Trang bị nội bộ; Dự án đầu tư xây dựng → Bất động sản. Không suy được (loại khác, các đề tài khác loại, chưa chọn đề tài) thì người lập chọn. Đề tài / dự án không có trường Loại khoản đầu tư nên phải có bảng ánh xạ ở danh mục SCR-34.',
        '<b>Kho comment 27/11 (huylx4 #125–#128, minhnh57 #99, #102):</b> bỏ ô Loại ở đầu card bóc tách và ô Hình thức trình ký (hình thức chọn khi trình ký — khối ký chung D-34); <b>Tổng mức vốn dự kiến</b> hệ thống tự điền = Σ Giá trị dự tính đã bóc tách, hiện theo <b>VNĐ</b> (lưu tỷ đồng như danh sách / báo cáo); <b>Thời gian thực hiện</b> = khoảng ngày Ngày bắt đầu – Ngày kết thúc (vht-calendar); <b>Loại biểu mẫu</b> (BM00 / BM01→BM03) và <b>Mức độ KĐT</b> (Đơn giản / Thông thường / Phức tạp, trước là Nhóm KĐT) tách hai ô chỉ đọc — hệ thống xác định sau bước 12. Hình thành gói thầu chọn Hình thành / Không hình thành gói thầu. Trường danh mục giữ tên đúng QT-8.6.5 <b>Loại khoản đầu tư</b> (người dùng 28/11, #149). Tiền trên mọi màn KĐT theo <b>VNĐ</b> (Q-KDT-03, người dùng 28/11): danh sách, bóc tách (ô Giá trị dự tính nhập VNĐ), chi tiết, CSV; eForm, văn bản, báo cáo giữ tỷ đồng.',
        '<b>Lưu nháp</b> (#147 trạng thái Bản nháp): chỉ cần Tên KĐT, KĐT ở trạng thái Bản nháp, chưa lập được hồ sơ; <b>Lưu</b> kiểm đủ trường bắt buộc → Chưa khởi tạo. Thật: cờ trạng thái của bản ghi KĐT (API lưu nháp / lưu).',
        '<b>Kho comment #93 (17/11):</b> bố cục như Lập ĐXMS (SCR-96) — card <b>Căn cứ và nội dung KĐT — Bóc tách hạng mục</b> đứng đầu, ô <b>Đề tài / dự án</b> (chọn nhiều, D-104) ở đầu card; card Thông tin chung KĐT sau, không còn ô Đề tài / dự án.',
        '<b>Kho comment #92 (17/11 — phương án B, như Lập ĐXMS):</b> chọn Đề tài / dự án thì hệ thống điền sẵn mỗi dòng dự toán Chi mua sắm còn khả dụng của đề tài vừa thêm — Số lượng = SL còn được mua, Giá trị dự tính = Còn lại khả dụng; không ghép hàng hoá của căn cứ (thay luật ghép của T72b dưới đây).',
        '<b>T72b (D-123 — BA: comment AI của ĐXMS áp tương tự KĐT, #83, #84):</b> chọn Đề tài / dự án thì <b>hệ thống bóc tách</b> hàng hoá của căn cứ vào khoản mục dự toán Chi mua sắm còn khả dụng của đề tài vừa thêm và điền bảng (không AI; cùng luật ghép với Lập ĐXMS — GIẢ LẬP); khoản mục đã có dòng thì giữ; Thêm mới hồ sơ chủ trương / phê duyệt KĐT: KĐT chưa có dòng bóc tách thì hệ thống bóc tách sẵn. Cột <b>SL còn được mua</b> tách khỏi Còn lại khả dụng; vượt → cảnh báo, không chặn. Bước YCBG của KĐT dùng chung eForm với ĐXMS nên đã có Mức giá làm cơ sở và ✦ Gợi ý từ AI (#85, #86).',
        '<b>T72 (kho comment #75, #76, #82; D-122 Q7–Q9):</b> card bóc tách đổi tên <b>Bóc tách hạng mục</b> (cả Thêm mới hồ sơ chủ trương / phê duyệt KĐT và tab Thông tin chung của Chi tiết KĐT); bảng ngay đầu card, hàng chọn Loại chi phí / Khoản mục xuống dưới bảng. Ô số (Tổng mức vốn, Số lượng, Giá trị dự tính — tỷ đồng): gõ dấu chấm hay dấu phẩy một lần đều là dấu thập phân ("0.001" = 0,001 tỷ), có cả hai loại dấu thì theo kiểu Việt Nam (1.234,5), rời ô thì hiện lại theo định dạng Việt Nam. Trước đó mọi dấu chấm bị coi là phân cách nghìn nên "0.001" thành 1 tỷ và báo nhầm Vượt giá trị dự toán.',
        'Theo task-create (mode create / edit), như Thêm mới ĐXMS: card <b>Thông tin chung KĐT</b>. Lưu chỉ tạo / cập nhật KĐT, <b>không khởi tạo quy trình</b> (D-12); về Danh sách KĐT. Mã KĐT tự sinh.',
        '<b>Không có trường Quy trình</b> (D-7): Lĩnh vực, Loại KĐT, Tính chất tài sản là 3 trong 04 yếu tố phân luồng (lấy từ Danh mục dùng chung); yếu tố thứ tư là tổng mức vốn thực tế sau báo giá. Hệ thống xác định nhóm MS13 / MS14 / MS15 và nhánh gộp BM-00 sau khi TTMS xác nhận ở bước 12.',
        'Tổng mức vốn dự kiến là giá trị ban đầu; tổng mức vốn hiệu lực lấy từ hồ sơ Hoàn thành gần nhất.',
        '<b>Đề tài / dự án</b> bắt buộc (D-45, team BA 30/10/2026: KĐT xuất phát từ một nhiệm vụ hoặc đề tài, dự án của Kế hoạch năm) — cùng danh mục Đề tài / dự án với ĐXMS (D-66; nhiệm vụ KHCN là Loại KHCN); ô chọn ghi Loại, ô <b>Loại</b> chỉ đọc theo đề tài đã chọn; chọn xong thì Lĩnh vực mặc định theo đề tài (sửa được khi chưa có hồ sơ).',
        '<b>T31 B2</b> (D-69, mở rộng D-66 sang KĐT): nhãn "Nhiệm vụ / Đề tài, dự án" đổi thành "Đề tài / dự án" ở Danh sách KĐT, Thêm mới / Chỉnh sửa, Chi tiết KĐT và Danh sách hồ sơ KĐT; mã đề tài mở Chi tiết đề tài / dự án (SCR-104), ở đó tab ĐXMS / KĐT liên quan liệt kê KĐT này.',
        '<b>T31 B3 — Thông tin đề tài / dự án</b> (IA-DXMS dòng 13, D-68 mở rộng D-60 sang KĐT): cùng card với Thêm mới luồng mua sắm (SCR-96) — Loại chi phí → Khoản mục chi phí → <b>+ Thêm vào KĐT</b>, nhập Số lượng đề xuất, Giá trị dự tính, Hình thành gói thầu. Chỉ khoản mục TTMS đã tích <b>Chi mua sắm</b> và còn khả dụng; <b>khả dụng tính chung ĐXMS + KĐT</b> (dự toán − đã phê duyệt − đang giữ của mọi ĐXMS và KĐT dùng dòng; KĐT đã Lưu là đang giữ kể cả khi chưa có hồ sơ, dừng theo chỉ đạo thì trả lại). Vượt phần còn lại: cảnh báo đỏ, không chặn (BR-KDT-02-04); vượt giá trị dự toán của dòng: chặn Lưu; chặn vượt căn cứ khi chốt báo giá là P1 (BR-KDT-04-11, làm ở T29 B4). Đề tài Loại KHCN: dòng là hạng mục căn cứ, BE ghi bảng giữ chỗ khi Lưu và biến <code>duToanChon</code> cho bước 01, 05 (chỉ xem); loại khác chỉ tham khảo, căn cứ là tệp (D-30). KĐT đã có hồ sơ: card chỉ xem, sửa trong hồ sơ. Đổi Đề tài / dự án thì bỏ các dòng đã chọn. <b>Cần dev riêng</b>: bảng giữ chỗ dùng chung ĐXMS / KĐT (GIẢ LẬP P-193).',
        '<b>Trường chỉ đọc</b> (IA dòng 13, D-7 không chọn quy trình): <b>Loại biểu mẫu</b> = Nhóm KĐT, "Chưa xác định" tới khi TTMS xác nhận 04 yếu tố ở bước 12; <b>Cấp phê duyệt</b> dự kiến theo phân cấp thẩm quyền (D-33, GIẢ LẬP P-90) với Loại KĐT và Tổng mức vốn dự kiến, chốt ở bước 13; <b>Hình thức trình ký</b> theo Mật (Mật → ký ngoài hệ thống, Ký tay; khối ký chung D-34). <b>Nội dung căn cứ pháp lý</b> nhập text; tệp căn cứ chọn ở bước 01 (Văn bản căn cứ đã phê duyệt) và Tài liệu đính kèm. Không có Danh sách người thẩm định dự kiến (D-71 — MS13 có bước chọn CQCM 22 / 41 / 52).',
        '<b>T45 — nhiều đề tài / dự án</b> (D-104): ô Đề tài / dự án <b>chọn nhiều</b> (vht-multi-select); ĐXMS vẫn một đề tài. Card Thông tin đề tài / dự án liệt kê dòng dự toán của <b>mọi đề tài đã chọn</b> (khoản mục ghi mã đề tài khi chọn từ 2 đề tài; bảng có cột Mã đề tài / dự án); mỗi dòng bóc tách lưu mã đề tài của dòng (<code>cost[].nv</code>). Bỏ một đề tài thì bỏ các dòng của đề tài đó. <b>Lĩnh vực</b> giữ một giá trị (mặc định theo đề tài đầu tiên); các đề tài khác lĩnh vực vẫn cho chọn, không chặn (<b>GIẢ LẬP</b> — chờ khách xác nhận luật lĩnh vực của KĐT nhiều đề tài).',
      ].concat(edit ? ['Khi KĐT đã có hồ sơ, 3 yếu tố phân luồng bị khoá (hồ sơ giữ giá trị lúc TTMS xác nhận). Card <b>Danh sách hồ sơ</b> có nút <b>Tạo hồ sơ</b> như source (chỉ ở mode edit).'] : []),
      q: ['P-51', 'P-59', 'P-113', 'P-193', 'P-90'], src: 'task-management/components/task-create · /task-management/' + (edit ? 'edit/:id' : 'create'),
    };
    return `<form class="pg" data-kdt-form>
      ${head({ title: edit ? 'Chỉnh sửa khoản đầu tư' : 'Thêm mới khoản đầu tư', back, lg: true, info, right: `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button>${canDraft ? '<button type="button" class="vbtn secondary" id="k-draft">Lưu nháp</button>' : ''}<button type="submit" class="vbtn primary" id="k-save">Lưu</button>` })}
      ${costCard(lock, { title: 'Căn cứ và nội dung KĐT — Bóc tách hạng mục', top: nvTop })}
      <section class="vcard"><h3>Thông tin chung KĐT</h3>
        <div class="grid3">
          ${field('Mã KĐT', `<input class="vctl" placeholder="Hệ thống tự sinh" value="${esc(XF.code || '')}" disabled>`)}
          ${field('Tên KĐT', txt('title', 'Nhập tên khoản đầu tư', { max: 500 }), { req: true, err: err.title, cls: 'span2' })}
          ${field('Đơn vị đề xuất', vSelect({ id: 'k-unit', value: v.unit, searchable: true, placeholder: 'Chọn đơn vị đề xuất', invalid: !!err.unit, options: UNITS.map((u) => ({ value: u, label: u })), onChange: upd('unit') }), { req: true, err: err.unit })}
          ${cat('field', 'Lĩnh vực')}${cat('type', 'Loại khoản đầu tư') /* [#149, người dùng 28/11] giữ trường (QT-8.6.5, BB-1509 §2.5: cấp xử lý, CQCM, gộp, báo cáo); tên theo QT */}${cat('nature', 'Tính chất tài sản')}
          ${field('Tổng mức vốn dự kiến (VNĐ)', `<input class="vctl r" id="k-est" value="${esc(vnd(estNum(v.est)))}" placeholder="Hệ thống tính theo tổng Giá trị dự tính đã bóc tách" disabled>`)}
          ${periodField(v, err.period)}
          ${field('Mật', vSelect({ id: 'k-sec', value: v.secret, options: ['Không', 'Có'].map((p) => ({ value: p, label: p })), onChange: upd('secret') }))}
          ${field('Người tạo', `<input class="vctl" value="${esc(edit ? x.creator || '' : persona(Flow.state.persona).name)}" disabled>`)}
          ${field('Mức độ KĐT', `<input class="vctl" id="k-form" value="${esc(dk3.form)}" disabled>`)}
          ${field('Cấp phê duyệt', `<input class="vctl" id="k-level" value="${esc(dk3.level)}" disabled>`)}
          ${field('Mục tiêu', `<textarea class="vctl ta" data-kx="purpose" id="k-purpose" maxlength="2000" placeholder="Nhập mục tiêu đầu tư">${esc(v.purpose)}</textarea>`, { cls: 'span3' })}
          ${field('Nội dung căn cứ pháp lý', `<textarea class="vctl ta" data-kx="legal" id="k-legal" maxlength="4000" placeholder="Nhập căn cứ pháp lý (số, ngày, trích yếu văn bản)">${esc(v.legal)}</textarea>`, { cls: 'span3' })}
        </div></section>
      ${edit ? casesCard(x, true) : '' /* [Người dùng 28/11: Tạo mới / Chỉnh sửa đồng nhất] bỏ card Tài liệu đính kèm ở Chỉnh sửa — văn bản của hồ sơ xem ở tab Tài liệu & văn bản của Chi tiết KĐT; Danh sách hồ sơ giữ vì nút Tạo hồ sơ ở đây */}</form>`;
  }

  /* mode 'draft' — Lưu nháp: chỉ bắt Tên KĐT (và lỗi định dạng); KĐT ở trạng thái Bản nháp. Lưu: đủ trường bắt buộc, bỏ cờ nháp. */
  function save(mode) {
    const draft = mode === 'draft';
    ['title', 'start', 'end', 'purpose', 'legal'].forEach((k) => { const el = document.getElementById('k-' + k); if (el) XF.v[k] = el.value; });
    const v = XF.v, err = XF.err = {};
    if (!v.title.trim()) err.title = 'Bạn cần nhập Tên KĐT.';
    if (!draft) {
      if (!v.nvs.length) err.nv = 'Bạn cần chọn Đề tài / dự án.';
      if (!v.unit) err.unit = 'Bạn cần chọn Đơn vị đề xuất.';
      if (!v.field) err.field = 'Bạn cần chọn Lĩnh vực.';
      if (!v.type && v.nvs.length) err.type = 'Không xác định được Loại khoản đầu tư từ Đề tài / dự án đã chọn.'; /* [#206 30/11] trường khoá — không còn "Bạn cần chọn" */
      if (!v.nature) err.nature = 'Bạn cần chọn Tính chất tài sản.';
    }
    const pe = periodErr(v);
    if (pe) err.period = pe;
    const x0 = XF.mode === 'edit' && Flow.findKdt(XF.code), locked = !!x0 && meta(x0).stage !== 'NEW';
    /* [Review 27/11 #128] Tổng mức vốn dự kiến = Σ Giá trị dự tính; chưa có dòng bóc tách thì giữ giá trị cũ của KĐT. */
    const est = locked ? x0.est : costSum() != null ? costSum() : x0 ? x0.est : null;
    const ce = {};
    if (!locked) {
      XF.cost.forEach((r) => {
        const n = estNum(r.value), q = estNum(r.qty), l = costLine(r.line), e = {};
        if (q == null) e.qty = 'Bạn cần nhập Số lượng đề xuất.';
        else if (Number.isNaN(q) || q <= 0) e.qty = 'Số lượng đề xuất không đúng định dạng.';
        if (n == null) e.val = 'Bạn cần nhập Giá trị dự tính.';
        else if (Number.isNaN(n) || n <= 0) e.val = 'Giá trị dự tính không đúng định dạng.';
        else if (l && n > l.value) e.val = `Vượt giá trị dự toán (${vndT(l.value)}).`;
        if (Object.keys(e).length) ce[r.id] = e;
      });
    }
    if (Object.keys(ce).length) err.cost = ce;
    if (Object.keys(err).length) { rerender(); return; }
    const data = { title: v.title.trim(), nvs: v.nvs.slice(), nv: v.nvs[0], unit: v.unit, field: v.field, type: v.type, nature: v.nature, est, start: v.start || '', end: v.end || '', period: periodText(v), secret: v.secret === 'Có', purpose: v.purpose.trim(), legal: v.legal.trim(), draft };
    if (!locked) data.cost = XF.cost.map((r) => Object.assign({}, costLine(r.line), { line: r.line, nv: costLine(r.line).code, qty: estNum(r.qty), value: estNum(r.value), budget: costLine(r.line).value, pkg: pkgOf(r.pkg) }));
    const what = draft ? 'Lưu nháp khoản đầu tư thành công!' : XF.mode === 'edit' ? 'Cập nhật khoản đầu tư thành công!' : 'Thêm mới khoản đầu tư thành công!';
    if (XF.mode === 'edit') Flow.updateKdt(XF.code, data); else Flow.createKdt(data);
    toast(`<b>Thành công</b><br>${what}`);
    location.hash = '#/kdt';
  }
  document.addEventListener('submit', (e) => { if (e.target.matches('[data-kdt-form]')) { e.preventDefault(); save(); } });
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#k-draft') && e.target.closest('[data-kdt-form]')) { e.preventDefault(); save('draft'); } });

  /* Danh sách hồ sơ của KĐT (TASK_PROFILE_COLUMNS + Loại hồ sơ, Nhóm KĐT). Mã hồ sơ mở Chi tiết hồ sơ KĐT (SCR-20, #/ho-so-kdt/<mã>);
     hồ sơ đã chuyển luồng có liên kết "Kết thúc — đã chuyển luồng" mở Thông báo chuyển luồng (SCR-66). */
  const caseLink = (code) => `<a class="link" data-go="ho-so-kdt/${encodeURIComponent(code)}">${esc(code)}</a>`;
  /* T45 (D-103): Loại hồ sơ theo kind — CT Phê duyệt chủ trương KĐT, KDT Phê duyệt KĐT (DC Điều chỉnh KĐT — đợt sau). */
  /* T113: bỏ loại DC "Điều chỉnh KĐT" (đợt sau) — điều chỉnh là hồ sơ cùng loại mang adj; Loại hồ sơ hiện "Điều chỉnh …". */
  const CASE_KIND = { CT: 'Chủ trương KĐT', KDT: 'Phê duyệt KĐT' }; /* [Review 28/11 #222] */
  const ADJ_KIND = { CT: 'Điều chỉnh chủ trương KĐT', KDT: 'Điều chỉnh phê duyệt KĐT' };
  const caseKind = (c) => (c.adj ? ADJ_KIND[c.kind === 'KDT' ? 'KDT' : 'CT'] : CASE_KIND[c.kind || 'CT'] || CASE_KIND.CT);
  function casesCard(x, edit) {
    const hs = meta(x).hs;
    const cols = [['Mã Camunda', 160], ['Mã hồ sơ', 150], ['Loại hồ sơ', 200], ['Hồ sơ chủ trương', 150], ['Mức độ KĐT', 200], ['Nhánh hồ sơ', 220], ['Bước hiện tại', 260], ['Ngày tạo', 130], ['Trạng thái', 169, 'c']];
    return `<section class="vcard" data-kdt-profiles><div class="vcard-h"><h3>Danh sách hồ sơ</h3>${edit ? `<button type="button" class="vbtn red" data-go="${href(x.code)}/tao-ho-so">Tạo hồ sơ</button>` : ''}</div>
      ${table(cols, hs, (c) => `<td class="num">${esc(window.QuyTrinh.camundaKey(c.code))}</td><td>${caseLink(c.code)}</td><td>${esc(caseKind(c))}</td>
        <td>${c.kind === 'KDT' && c.parent ? caseLink(c.parent) : dash}</td><td>${esc(flowLabel(c))}</td><td>${c.branch ? esc(BRANCH[c.branch]) : dash}</td><td>${c.st === 'moved' ? `<a class="link" data-go="${href(x.code)}/chuyen-luong">${esc('Kết thúc — đã chuyển quy trình' + (c.replacedBy ? ' (' + c.replacedBy + ')' : ''))}</a>`
          : clamp(stepName(c) || (c.st === 'done' ? ((c.kind || 'CT') === 'CT' && (c.scope || 'CT') === 'CT' ? 'Kết thúc — đã phê duyệt chủ trương' : 'Kết thúc — đã phê duyệt') : c.st === 'stopped' ? 'Kết thúc theo chỉ đạo' : ''))}</td>
        <td class="num">${esc(c.created)}</td><td class="c">${caseBadge(c)}</td>`)}</section>`;
  }
  /* T113 P4: card ở tab Thông tin chung của Chi tiết hồ sơ KĐT — hồ sơ điều chỉnh: hồ sơ gốc, lần, lý do, Nội dung điều chỉnh (bản lưu khi Gửi);
     hồ sơ đã có điều chỉnh: Lịch sử điều chỉnh (các hồ sơ điều chỉnh của hồ sơ, như Lịch sử phiên bản ĐXMS). */
  function adjCard(code) {
    const c = Flow.kdtCases().find((y) => y.code === code);
    if (!c) return '';
    const kids = adjKids(c).sort((a, b) => a.code.localeCompare(b.code));
    const own = c.adj ? `<section class="vcard pad24 gen" data-kdt-adj-info><h3>Thông tin điều chỉnh</h3><div class="ginfo c3">
      ${kv('Hồ sơ gốc', caseLink(c.adj.of))}${kv('Lần điều chỉnh', esc(c.adj.no))}${kv('Loại hồ sơ', esc(caseKind(c)))}${kv('Lý do điều chỉnh', esc(c.adj.reason), 'span3')}</div>
      ${table([['Nội dung', 240], ['Trước điều chỉnh', 320], ['Sau điều chỉnh', 320]], c.adj.diff || [], ([l, a, b]) => `<td>${esc(l)}</td><td>${clamp(a)}</td><td>${clamp(b)}</td>`, 'Chưa có nội dung thay đổi so với hồ sơ gốc')}</section>` : '';
    const hist = kids.length ? `<section class="vcard" data-kdt-adj-hist><h3>Lịch sử điều chỉnh</h3>
      ${table([['Mã hồ sơ', 160], ['Lần', 70, 'c'], ['Lý do điều chỉnh', 420], ['Ngày tạo', 130], ['Trạng thái', 190, 'c']], kids, (y) => `<td>${caseLink(y.code)}</td><td class="c">${esc(y.adj.no)}</td>
        <td>${clamp(y.adj.reason)}</td><td class="num">${esc(y.created || '')}</td><td class="c">${caseBadge(y)}</td>`)}</section>` : '';
    return own + hist;
  }
  /* ---------- SCR-56 Chi tiết KĐT ---------- */
  function detail(code) {
    // Theo: task-create (mode detail), như SCR-29 Chi tiết ĐXMS
    const x = Flow.findKdt(code);
    if (!x) return notFound('Xem chi tiết khoản đầu tư');
    const m = meta(x);
    const info = {
      scr: 'SCR-56', name: 'Chi tiết khoản đầu tư', uc: 'UC-05-01 · WBS PH09 #174, 180 · IA-DXMS dòng 13 (plan T31 K3, K4; D-68, D-69)',
      notes: [
        '<b>12/11 (người dùng: "giống Đề xuất mua sắm"):</b> thêm tab <b>Tài liệu & văn bản</b> như Chi tiết ĐXMS — Văn bản đầu ra, Danh sách tài liệu (của mọi hồ sơ của KĐT, có cột Hồ sơ, Loại hồ sơ) và khối Trình ký. Card Tài liệu đính kèm, khối Trình ký ở tab Thông tin chung và card Văn bản đầu ra ở tab Kết quả & triển khai chuyển vào tab này.',
        'Theo task-create (mode detail): nút <b>Chỉnh sửa</b> trên hàng tiêu đề; cards Thông tin chung KĐT · <b>Danh sách hồ sơ</b>. Nút Tạo hồ sơ chỉ có ở Chỉnh sửa (như source).',
        '<b>Kho comment 28/11 (huylx4 #207, #208, #210):</b> Thông tin chung bỏ <b>Loại</b> (của đề tài — xem ở Chi tiết đề tài) và <b>Tổng mức vốn hiệu lực</b>; thêm <b>Cấp phê duyệt</b> (chủ trương / KĐT) theo phân cấp thẩm quyền (D-33, GIẢ LẬP P-90) với Loại khoản đầu tư, Lĩnh vực và tổng mức vốn — dự kiến tới bước 13. Nút Chỉnh sửa chỉ khi KĐT sửa được (#203); KĐT khác có nút <b>Tạo hồ sơ</b> ở Danh sách hồ sơ.',
        'Nhóm KĐT và Nhánh hồ sơ lấy từ hồ sơ gần nhất — hệ thống xác định sau bước 12 (D-7). Trạng thái suy từ hồ sơ.',
        'Mã hồ sơ trong Danh sách hồ sơ mở <b>Chi tiết hồ sơ</b> (khuôn profile-detail: Quy trình MS13, Lịch sử, văn bản đầu ra, Xem BPMN MS13 tô bước hiện tại); quay lại về màn này. Hồ sơ đã chuyển luồng: bấm "Kết thúc — đã chuyển luồng" mở Thông báo chuyển luồng.',
        '<b>T31</b> (IA-DXMS dòng 13; D-69, D-68): ô <b>Đề tài / dự án</b> mở Chi tiết đề tài / dự án, kèm Loại của đề tài; card <b>Thông tin đề tài / dự án</b> chỉ xem các dòng dự toán KĐT đã bóc tách (sửa ở Chỉnh sửa khi chưa có hồ sơ); <b>Nội dung căn cứ pháp lý</b> nhập ở Thêm mới / Chỉnh sửa.',
        'KĐT đã phê duyệt (BM-18 hoặc BM-00 đã ký): nút <b>Lập KHLCNT</b> mở Thêm mới KHLCNT chọn sẵn KĐT (T16 B2; thay nút Tạo gói thầu mờ — gói thầu là dòng của KHLCNT). Tài liệu đính kèm gồm văn bản đầu ra của hồ sơ (BM-01, BM-14, BM-18 / BM-00).',
        '<b>T45</b> (D-103, D-104): card Danh sách hồ sơ hiện <b>cả hai hồ sơ</b> của KĐT — cột <b>Loại hồ sơ</b> (Phê duyệt chủ trương KĐT / Phê duyệt KĐT) và <b>Hồ sơ chủ trương</b> (hồ sơ KĐT trỏ tới hồ sơ chủ trương đã chọn). Chủ trương (BM-01) duyệt xong → trạng thái <b>Đã phê duyệt chủ trương</b>; vào Chỉnh sửa › Tạo hồ sơ để lập hồ sơ Phê duyệt KĐT. Ô Đề tài / dự án liệt kê mọi đề tài làm căn cứ.',
      ].concat(window.KdtB2.TAB_INFO),
      q: ['P-59'], src: 'task-management/components/task-create (mode detail) · /task-management/detail/:id',
    };
    return `<div class="pg">
      ${head({ title: 'Xem chi tiết khoản đầu tư', back: 'kdt', lg: true, info, right: `<div class="row">${m.approved && !m.adjusting && !window.Thau.khBy('KDT', x.code).length ? `<button type="button" class="vbtn secondary" data-go="khlcnt/create/KDT/${encodeURIComponent(x.code)}">Lập KHLCNT</button>` : ''}${canEdit(stOf(x, m)) ? `<button type="button" class="vbtn primary" data-go="${href(x.code)}/edit">Chỉnh sửa</button>` : ''}</div>` })}
      ${window.Ycbg.tabs(x.code, `<section class="vcard pad24 gen"><h3>Thông tin chung KĐT</h3><div class="ginfo c3">
        ${kv('Mã KĐT', esc(x.code))}${kv('Tên KĐT', esc(x.title), 'span2')}
        ${kv('Đề tài / dự án', nvsOf(x).map(nvLink).filter(Boolean).join('<br>') || null, 'span3')}
        ${kv('Đơn vị đề xuất', esc(x.unit))}${kv('Người tạo', esc(x.creator))}${kv('Trạng thái', stBadge(stOf(x, m)))}
        ${kv('Lĩnh vực', esc(catLabel('field', x.field)))}${kv('Loại khoản đầu tư', esc(catLabel('type', x.type)))}${kv('Tính chất tài sản', esc(catLabel('nature', x.nature)))}
        ${kv('Mức độ KĐT', m.group ? esc(GROUP[m.group]) : 'Chưa xác định')}${kv('Nhánh hồ sơ', m.branch ? esc(BRANCH[m.branch]) : null)}${kv('Cấp phê duyệt', esc(derivedK({ est: tyIn(m.value), type: x.type, field: x.field }, m).level))}
        ${kv('Tổng mức vốn dự kiến', vndT(x.est))}${kv('Thời gian thực hiện', esc(x.period))}${kv('Mật', x.secret ? 'Có' : 'Không')}
        ${kv('Ngày cập nhật', esc(x.updated))}
        ${kv('Mục tiêu', esc(x.purpose), 'span3')}${x.legal ? kv('Nội dung căn cứ pháp lý', esc(x.legal), 'span3') : ''}</div></section>
      ${costView(x)}${casesCard(x, !canEdit(stOf(x, m)) && !(blockOf(x, 'CT') && blockOf(x, 'KDT')))}${'' /* [12/11 chuyển sang tab Tài liệu & văn bản] docsCard(x), window.TrinhKy.block(x.code) */}`, window.KdtB2.tabOpt)}</div>`;
  }

  /* ---------- Thêm mới hồ sơ KĐT (khuôn SCR-25 / profile-form, ô KĐT khoá như route create/:taskId) ----------
     T45 (D-103): Loại hồ sơ Phê duyệt chủ trương KĐT (kind CT — bước 01) hoặc Phê duyệt KĐT (kind KDT — chọn 1 hồ sơ chủ trương đã duyệt,
     nhập Tổng mức vốn KĐT → luồng tính lại bằng Flow.kdtLuong; lệch luồng chủ trương → thanh vàng, hộp xác nhận + Giải trình; MS15 chặn Lưu). */
  const C = { kdt: null, kind: 'CT', name: '', parent: null, est: '', err: {}, from: null };
  const CASE_RANK = { MS13: 1, MS14: 2, MS15: 3 };
  /* Tên luồng (quy trình) của hồ sơ KĐT — T56 Q7: trường Luồng / Quy trình giữ mã quy trình, Nhóm KĐT thì không. */
  const gname = (g) => D.kdtProcs[g] || GROUP[g] || g;
  const ctTotal = (c, x) => (c && c.total != null ? c.total : x ? x.est : null);
  const ctOf = () => (C.adj ? Flow.kdtCases().find((c) => c.code === C.parent && c.kdt === C.kdt) : Flow.kdtCtChoices(C.kdt).find((c) => c.code === C.parent)) || null;
  /* Lý do không tạo được hồ sơ loại kind cho KĐT, hoặc null (như R1, R2 của ĐXMS). Hồ sơ dừng / đã chuyển luồng không tính. */
  function blockOf(x, kind) {
    const m = meta(x), hs = m.hs;
    /* [Review 27/11 #146] hồ sơ chủ trương chỉ cho KĐT Chưa khởi tạo / Dừng xử lý chủ trương — KĐT Bản nháp phải Lưu đủ trường trước. */
    if (x.draft) return 'Khoản đầu tư đang ở trạng thái Bản nháp — hoàn thiện và Lưu khoản đầu tư trước.';
    if (hs.some((c) => c.st === 'processing')) return 'Khoản đầu tư đang có hồ sơ đang xử lý.';
    /* T113 (D-174): KĐT đã có hồ sơ phê duyệt Hoàn thành (kể cả khi chủ trương vừa điều chỉnh) → dùng Điều chỉnh ở danh sách hồ sơ. */
    if (m.approved || hs.some((c) => c.kind === 'KDT' && c.st === 'done' && effective(c))) return 'Khoản đầu tư đã có hồ sơ được phê duyệt — dùng Điều chỉnh ở danh sách hồ sơ.';
    if (kind === 'CT') return hs.some((c) => (c.kind || 'CT') === 'CT' && c.st === 'done' && effective(c)) ? 'Khoản đầu tư đã có hồ sơ chủ trương được phê duyệt — chọn Loại hồ sơ Phê duyệt KĐT.' : null;
    return Flow.kdtCtChoices(x.code).length ? null : 'Khoản đầu tư chưa có hồ sơ chủ trương được phê duyệt.';
  }
  /* ---------- T113: điều kiện điều chỉnh, kết quả đã thực hiện (plan T113 §4, §4.2) ---------- */
  /* Hồ sơ chủ trương hiệu lực làm căn cứ cho điều chỉnh phê duyệt: chủ trương Hoàn thành, phạm vi Chủ trương, còn hiệu lực. */
  const effCt = (kdt) => Flow.kdtCases().filter((c) => c.kdt === kdt && (c.kind || 'CT') === 'CT' && c.st === 'done' && (c.scope || 'CT') === 'CT' && effective(c))
    .sort((a, b) => b.code.localeCompare(a.code))[0] || null;
  /* Thầu / Hợp đồng hình thành từ KĐT (§4.2 T1–T3): KHLCNT có nguồn là KĐT → gói thầu → hợp đồng. Gói Đã hủy không tính.
     Đã cam kết = giá trị hợp đồng đã ký + giá gói đang lựa chọn nhà thầu (chưa có hợp đồng ký). Đã thực hiện xong = mọi gói đã ký hợp đồng, tổng ≥ Tổng mức vốn được duyệt.
     Thật: API Thầu / Hợp đồng theo nguồn KĐT; lỗi → "Chưa có dữ liệu", không chặn. */
  const HD_OPEN = ['TT', 'KY', 'CD'];
  function thucHien(kdt) {
    const T = window.Thau, H = window.HopDong, x = Flow.findKdt(kdt), rows = [];
    let signed = 0, pending = 0, pk = 0, pkHd = 0;
    if (!T || !x) return { rows, signed, pending, committed: 0, xong: false, none: true };
    T.khBy('KDT', kdt).forEach((k) => {
      rows.push({ type: 'KHLCNT', code: k.code, name: k.title, st: T.khStLabel(k), value: null, go: 'khlcnt/' + encodeURIComponent(k.code) });
      T.pkgsOf(k).forEach((g) => {
        const st = T.pkStLabel(g), h = H ? H.byPkg(g.code) : null;
        rows.push({ type: 'Gói thầu', code: g.code, name: g.name, st, value: g.price, go: 'goi-thau/' + encodeURIComponent(g.code) });
        if (st && st[0] === 'Đã hủy') return;
        pk += 1;
        if (h && !HD_OPEN.includes(h.st)) {
          pkHd += 1; signed += Number(h.value) || 0;
          rows.push({ type: 'Hợp đồng', code: h.no || h.code, name: h.title || h.name, st: H.HD_ST[h.st], value: h.value, go: 'hop-dong/' + encodeURIComponent(h.code) });
        } else pending += Number(g.price) || 0;
      });
    });
    const total = meta(x).value;
    return { rows, signed, pending, committed: signed + pending, xong: pk > 0 && pk === pkHd && total != null && signed >= total, none: !rows.length };
  }
  /* Lý do không điều chỉnh được hồ sơ c, hoặc null (D-174; plan T113 §4 Điều kiện trước). */
  function adjBlock(c) {
    const k = c.kind === 'KDT' ? 'KDT' : 'CT', x = Flow.findKdt(c.kdt);
    if (!x) return 'Không tìm thấy khoản đầu tư của hồ sơ.';
    const st = caseStKey(c), hs = Flow.kdtCases().filter((y) => y.kdt === c.kdt), kids = adjKids(c);
    if (st === 'adjusted') { const by = kids.find((y) => y.st === 'done'); return `Hồ sơ đã được điều chỉnh bởi ${by ? by.code : 'hồ sơ khác'} — chọn hồ sơ mới nhất.`; }
    const run = kids.find((y) => y.st === 'processing');
    if (run) return `Hồ sơ đang có hồ sơ điều chỉnh ${run.code} chưa kết thúc.`;
    if (st !== 'done' && st !== 'stopped') return 'Chỉ điều chỉnh hồ sơ ở trạng thái Hoàn thành hoặc Dừng xử lý.';
    if (k === 'CT') {
      const p = hs.find((y) => y.kind === 'KDT' && effective(y) && y.st === 'processing');
      if (p) return `Khoản đầu tư đang có hồ sơ phê duyệt ${p.code} chưa kết thúc.`;
    } else {
      const p = hs.find((y) => (y.kind || 'CT') === 'CT' && y.st === 'processing');
      if (p) return `Khoản đầu tư đang có hồ sơ chủ trương ${p.code} đang xử lý.`;
      if (!effCt(c.kdt)) return 'Khoản đầu tư chưa có hồ sơ chủ trương Hoàn thành làm căn cứ.';
    }
    if (thucHien(c.kdt).xong) return 'Khoản đầu tư đã thực hiện xong: mọi gói thầu đã ký hợp đồng đủ Tổng mức vốn được duyệt.';
    return null;
  }
  /* Hồ sơ hiện trong ô chọn hồ sơ cần điều chỉnh: hồ sơ của loại, trừ Bản nháp và hồ sơ điều chỉnh còn ở bước lập (mã mới trước). */
  const adjPool = (kind) => Flow.kdtCases().filter((c) => (kind === 'KDT' ? c.kind === 'KDT' : (c.kind || 'CT') === 'CT') && caseStKey(c) !== 'draft' && Flow.findKdt(c.kdt))
    .sort((a, b) => b.code.localeCompare(a.code));
  function resetCase(code, from) {
    const x = code ? Flow.findKdt(code) : null, ch = x ? Flow.kdtCtChoices(code) : [];
    Object.assign(C, { kdt: x ? code : null, name: x ? x.title : '', err: {}, parent: ch[0] ? ch[0].code : null, est: ch[0] ? tyIn(ctTotal(ch[0], x)) : '', from: from || null });
    C.kind = from || (x && blockOf(x, 'CT') && !blockOf(x, 'KDT') ? 'KDT' : 'CT');
    C.edit = null;
    C.adj = null;
    if (x) fillLap(code);
  }
  /* T45 §1.7: Thêm mới từ Danh sách hồ sơ chủ trương KĐT / hồ sơ phê duyệt KĐT (như Hồ sơ ĐXMS › Thêm mới, profile-form mode create):
     Loại hồ sơ cố định theo danh sách, ô Khoản đầu tư chọn được — chỉ KĐT tạo được hồ sơ loại đó. */
  const listHref = (kind) => (kind === 'KDT' ? 'ho-so-pd-kdt' : 'ho-so-ct-kdt');
  const eligible = (kind) => Flow.kdtAll().filter((x) => !blockOf(x, kind));
  function enterFrom(kind) { const e = eligible(kind); resetCase(e[0] ? e[0].code : null, kind); }
  function caseCreateFrom(kind) {
    if (C.from !== kind) enterFrom(kind);
    if (C.kdt) return caseCreate(C.kdt);
    const info = { scr: 'SCR-25', name: 'Thêm mới hồ sơ (khoản đầu tư)', notes: ['Không có khoản đầu tư nào tạo được hồ sơ loại này: hồ sơ chủ trương cần KĐT chưa có hồ sơ chủ trương được duyệt và không có hồ sơ đang xử lý; hồ sơ phê duyệt KĐT cần KĐT đã phê duyệt chủ trương (phạm vi Chủ trương).'], src: 'profile-management/profile-form (mode create)' };
    const back = listHref(kind);
    return `<div class="pg">${head({ title: LAP_TITLE[kind][0], back, info, right: `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button>` })}
      <section class="vcard pad24"><div class="empty-t">Không có khoản đầu tư đủ điều kiện tạo ${esc(CASE_KIND[kind].toLowerCase())}.</div></section></div>`;
  }
  /* Luồng của hồ sơ KĐT theo Tổng mức vốn KĐT đang nhập: to = luồng mới, from = luồng của hồ sơ chủ trương, lech = khác nhau, err = MS15 / sai định dạng. */
  function luongOf(x) {
    const ct = ctOf(), n = estNum(C.est);
    if (!ct) return { ct: null };
    const from = ct.flow || 'MS13';
    if (n == null) return { ct, from, to: null };
    if (Number.isNaN(n) || n <= 0) return { ct, from, to: null, err: 'Tổng mức vốn KĐT không đúng định dạng.' };
    const to = Flow.kdtLuong(x, n);
    return { ct, from, to, n, lech: to !== from, err: to === 'MS15' ? `Tổng mức vốn KĐT thuộc ${gname('MS15')} — chưa lập được hồ sơ KĐT theo luồng này.` : null };
  }
  const lechText = (s) => `Luồng KĐT: <strong>${esc(gname(s.to))}</strong> khác luồng chủ trương: <strong>${esc(gname(s.from))}</strong> (hồ sơ ${esc(s.ct.code)}).`;
  const lechHtml = (s) => (s.to && s.lech ? `<div class="efd-tip warn mb16" data-kc-lech role="status"><span>${lechText(s)}</span></div>` : '');
  /* Gõ Tổng mức vốn KĐT: cập nhật tại chỗ (không vẽ lại) ô Luồng, thanh vàng, lỗi dưới ô, nút Lưu. */
  function syncLuong() {
    const x = Flow.findKdt(C.kdt);
    if (!x) return;
    const s = luongOf(x);
    const lu = document.getElementById('kc-luong');
    if (lu) lu.value = s.to ? gname(s.to) : '';
    const box = document.querySelector('[data-kc-lech-box]');
    if (box) box.innerHTML = lechHtml(s);
    const f = document.getElementById('kc-est'), fld = f && f.closest('.vfield');
    if (fld) {
      const er = s.err || null;
      let msg = fld.querySelector('.msg');
      fld.classList.toggle('invalid', !!er);
      if (er) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
      if (er && !msg) { msg = document.createElement('p'); msg.className = 'msg'; msg.setAttribute('role', 'alert'); fld.appendChild(msg); }
      if (er) msg.textContent = er; else if (msg) msg.remove();
    }
    const sv = document.getElementById('kc-save');
    if (sv) sv.disabled = s.to === 'MS15';
    const dr = document.getElementById('kc-draft');
    if (dr) dr.disabled = s.to === 'MS15';
  }
  function caseCreate(code) { return lapForm(code); }
  /* Hộp xác nhận lệch luồng (vht-modal): Giải trình bắt buộc khi tăng quy mô. Trả về giải trình ('' khi bỏ trống), null khi Hủy. */
  function askLech(s) {
    const up = (CASE_RANK[s.to] || 0) > (CASE_RANK[s.from] || 0);
    return new Promise((resolve) => {
      const m = window.UI.vModal({ title: 'Xác nhận luồng KĐT khác luồng chủ trương', body: `<div class="efd-tip warn mb16"><span>${lechText(s)} ${up ? 'Tổng mức vốn KĐT vượt ngưỡng của luồng chủ trương — cần giải trình.' : 'Hồ sơ KĐT sẽ xử lý theo luồng mới.'}</span></div>
        <div class="vfield" id="kc-rf"><div class="lr"><label>Giải trình</label>${up ? '<span class="req">*</span>' : ''}</div>
          <textarea class="vctl ta" id="kc-reason" rows="4" maxlength="2000" placeholder="Nhập giải trình"></textarea><p class="msg" hidden>Bạn cần nhập Giải trình.</p></div>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" id="kc-lech-ok">Xác nhận</button>' });
      let done = false;
      const end = (v) => { if (!done) { done = true; resolve(v); } };
      const ta = m.el.querySelector('#kc-reason');
      ta.focus();
      m.el.querySelector('#kc-lech-ok').onclick = () => {
        const v = ta.value.trim();
        if (up && !v) { m.el.querySelector('#kc-rf').classList.add('invalid'); m.el.querySelector('#kc-rf .msg').hidden = false; return; }
        m.close(); end(v);
      };
      m.el.addEventListener('click', (e) => { if (e.target.closest('[data-close]') || e.target === m.el) end(null); });
    });
  }
  /* ---------- Thêm mới hồ sơ chủ trương KĐT / hồ sơ phê duyệt KĐT — khuôn Lập đề xuất mua sắm (SCR-96, task-create + profile-form) ----------
     Người dùng 10/11: "phải tương tự phần tạo mới ĐXMS"; chọn KĐT có sẵn (SCR-55 giữ nguyên), màn điền sẵn từ KĐT / hồ sơ chủ trương.
     CT: một màn = bước 1, 4, 5 của MS13 (như DX-11 của MS01). KDT: một màn = bước 50 (lập hồ sơ BM-03; 49 là AI).
     Lưu nháp = tạo hồ sơ (start), việc của màn còn mở, mở lại việc → màn này; Gửi = kiểm tra + hoàn thành các bước của màn, mở việc kế tiếp. */
  const LAP = { CT: ['1', '4', '5'], KDT: ['50'] };
  const SNAP_KEY = { CT: 'lapKdtCt', KDT: 'lapKdtPd' };
  const LAP_TITLE = { CT: ['Thêm mới hồ sơ chủ trương KĐT', 'Lập hồ sơ chủ trương KĐT'], KDT: ['Thêm mới hồ sơ phê duyệt KĐT', 'Lập hồ sơ phê duyệt KĐT'] };
  /* [Review 27/11 #158, #159] card Phụ lục kèm theo Tờ trình bỏ — phụ lục (nếu có) tải ở Danh sách tài liệu như mọi tài liệu khác. */
  /* Mẫu tài liệu của màn (Chọn mẫu tài liệu) — theo danh mục biểu mẫu BM-8.6.5. */
  const TPL = {
    CT: [['BM-01', 'Tờ trình chủ trương KĐT (ký trực tiếp)'], ['CL-01', 'Checklist số 01'], ['BM-06', 'Phiếu trình giải quyết công việc']],
    KDT: [['BM-03', 'Tờ trình thẩm định, phê duyệt KĐT'], ['PL-TM', 'Phụ lục thuyết minh KĐT'], ['CL-02', 'Checklist số 02']],
  };
  /* Nội dung tờ trình BM-03 — cùng trường, nhãn với eForm bước 50 (dtms-ms13-b50-ho-so-kdt). */
  const BM03 = [
    ['1. Mục đích / mục tiêu, sự cần thiết', [['hienTrang', 'Đánh giá hiện trạng'], ['phanTichNhuCau', 'Phân tích nhu cầu'], ['ketLuanCanThiet', 'Kết luận về sự cần thiết']]],
    ['2. Phương án thiết kế công nghệ, giải pháp triển khai', [['quanDiem', 'Quan điểm, định hướng'], ['phuongAnTk', 'Phương án thiết kế'], ['diaDiem', 'Địa điểm đầu tư', 'tf'], ['giaiPhap', 'Giải pháp triển khai'], ['ruiRo', 'Rủi ro']]],
    ['3. Tổng mức vốn, quy mô, hiệu quả', [['phuongPhapTinh', 'Phương pháp tính, cơ sở đơn giá'], ['danhGiaHieuQua', 'Đánh giá hiệu quả']]],
    ['4. Tổ chức thực hiện', [['toChucTh', 'Tổ chức thực hiện'], ['cacMoc', 'Các mốc thời gian chính']]],
  ];
  const BM03_KEYS = BM03.flatMap(([, fs]) => fs.map(([k]) => k));
  const deepC = (o) => JSON.parse(JSON.stringify(o));
  const today = () => Flow.dateOf(Flow.state.clock);
  /* Điền màn từ KĐT đã chọn (đổi KĐT → điền lại toàn bộ). XF là state chung với SCR-55: card bóc tách, chọn đề tài dùng lại nguyên. */
  function fillLap(code) {
    resetForm('edit', code);
    XF.mode = 'case';
    /* [T72b, D-123] KĐT đã có đề tài nhưng chưa bóc tách → hệ thống bóc tách sẵn (KĐT đã có dòng thì giữ). */
    if (!XF.cost.length) sysBocK(XF.v.nvs);
    C.h = { pl: {}, files: [], rows: [], docs: [], seq: 0, t: {}, ai: {}, aiF: {} };
  }
  /* Bản lưu của màn (Lưu nháp / Gửi) — Flow.ui[SNAP_KEY] của hồ sơ. */
  const snapLap = () => deepC({ name: C.name, v: XF.v, cost: XF.cost, rseq: XF.rseq, h: C.h });
  /* Tên việc của màn ở Việc của tôi / Bước hiện tại (như Luong.LAP_NAME của ĐXMS). */
  const LAP_NAME = { CT: 'Lập hồ sơ chủ trương KĐT (bước 01–05)', KDT: 'Lập hồ sơ phê duyệt KĐT (bước 50)' };
  const lapName = (tok) => (isLap(tok) ? LAP_NAME[Flow.state.kdtKind || 'CT'] : null);
  function isLap(tok) {
    const s = Flow.state, k = s.kdtKind || 'CT';
    return !!(tok && s.kdt && s.status === 'running' && LAP[k] && LAP[k].includes(String(tok.task)) && (s.ui || {})[SNAP_KEY[k]] && Flow.tokensFor(s.persona).some((t) => t.id === tok.id));
  }
  function loadLap(tok) {
    const s = Flow.state, k = s.kdtKind || 'CT', sv = s.ui[SNAP_KEY[k]];
    resetCase(s.kdt, null);
    if (s.kdtAdj) C.adj = Object.assign({ kind: k }, deepC(s.kdtAdj)); /* T113: mở lại bản nháp hồ sơ điều chỉnh */
    Object.assign(C, { kind: k, name: sv.name, parent: s.ctParent || null, est: s.est != null ? tyIn(s.est) : '', err: {}, edit: { tok: tok.id, code: s.code } });
    XF.v = deepC(sv.v); XF.cost = deepC(sv.cost); XF.rseq = sv.rseq || XF.cost.length; XF.err = {};
    C.h = Object.assign({ ai: {}, aiF: {} }, deepC(sv.h));
    /* T63 Q4 (D-117): không điền sẵn BM-03 từ eForm bước 50 nữa — gợi ý bước 49 xem ở ✦ Gợi ý từ AI của card Nội dung tờ trình KĐT. */
  }
  function lapScreen(tok) {
    if (!C.edit || C.edit.tok !== tok.id) loadLap(tok);
    return lapForm(C.kdt);
  }
  /* Nhân sự thực hiện — như SCR-96: mỗi dòng một Vai trò thực hiện + một Người thực hiện; người đó nhận mọi việc của vai trò trong MS13 (trừ việc của màn này). */
  const kdtRoles = () => window.Luong.rolesOf('MS13');
  function membersOfRows(kind) {
    const out = {};
    window.Luong.tasksOf('MS13').forEach((t) => {
      const r = C.h.rows.find((x) => x.role === t.role);
      if (r && r.person && !LAP[kind].includes(String(t.key))) out[t.key] = [r.person];
    });
    return out;
  }
  const cardH = (title, right, attrs) => `<section class="vcard" ${attrs || ''}><div class="vcard-h"><h3>${title}</h3>${right ? `<div class="row">${right}</div>` : ''}</div>`;
  function basisCardK() {
    const h = C.h;
    const aiB = C.kind === 'CT' && (XF.v.nvs || []).length ? aiBtnK('legal', !!C.h.aiF.legal || h.files.some((f) => f.ai)) : '';
    return `${cardH('Căn cứ pháp lý', `${aiB}<button type="button" class="vbtn red" data-kcb-up>${icon('upload')} Tải file lên</button><input type="file" id="kc-bfile" multiple hidden>`, 'data-kc-basis')}
      ${table([['Thao tác', 80, 'c'], ['Tên tài liệu', 280], ['Loại căn cứ', 320], ['Ngày tạo', 120]], h.files, (f) => `<td class="c">${iconBtn('del', 'Xóa tài liệu', `data-kcb-del="${f.id}"`)}</td>
        <td><span class="clamp">${esc(f.name)}</span></td><td>${vSelect({ id: 'kc-bt-' + f.id, value: f.type, placeholder: 'Chọn loại căn cứ', options: D.kdtBasisTypes.map((b) => ({ value: b.id, label: b.name })),
          onChange: (val) => { f.type = val; f.ai = false; rerender(); } })}${f.ai ? aiTag : ''}</td><td class="num">${esc(f.at)}</td>`, 'Chưa có tài liệu căn cứ')}
      <div class="lf-legal">${field('Nội dung căn cứ pháp lý' + tagIf('legal'), `<textarea class="vctl ta" data-kx="legal" id="kc-legal" maxlength="4000" placeholder="Nhập căn cứ pháp lý (số, ngày, trích yếu văn bản)">${esc(XF.v.legal || '')}</textarea>`)}</div></section>`;
  }
  function membersCardK() {
    const roles = kdtRoles(), err = C.err.rows || {};
    return `${cardH('Thành phần tham gia', `<button type="button" class="vbtn secondary" data-kcm-add>${icon('add')} Thêm dòng</button>`, 'data-kc-members')}
      ${table([['Thao tác', 80, 'c'], ['Vai trò thực hiện', 340], ['Người thực hiện', 380]], C.h.rows, (r) => {
    const e = err[r.id] || {}, used = C.h.rows.filter((x) => x !== r && x.role).map((x) => x.role);
    return `<td class="c">${iconBtn('del', 'Xóa dòng', `data-kcm-del="${r.id}"`)}</td>
        <td><div class="vfield ${e.role ? 'invalid' : ''}">${vSelect({ id: 'kc-role-' + r.id, value: r.role, searchable: true, placeholder: 'Chọn vai trò thực hiện', invalid: !!e.role,
          options: roles.filter((x) => !used.includes(x.code)).map((x) => ({ value: x.code, label: x.name })), onChange: (k) => { if (r.role !== k) r.person = null; r.role = k; delete err[r.id]; rerender(); } })}
          ${e.role ? `<p class="msg" role="alert">${esc(e.role)}</p>` : ''}</div></td>
        <td><div class="vfield ${e.person ? 'invalid' : ''}">${vSelect({ id: 'kc-m-' + r.id, value: r.person, searchable: true, disabled: !r.role, invalid: !!e.person, placeholder: r.role ? 'Chọn người thực hiện' : 'Chọn vai trò trước',
          options: r.role ? D.usersOfRole(r.role).map((p) => ({ value: p.id, label: `${p.name} — ${p.unit}` })) : [], onChange: (v) => { r.person = v; delete err[r.id]; rerender(); } })}
          ${e.person ? `<p class="msg" role="alert">${esc(e.person)}</p>` : ''}</div></td>`;
  }, 'Chưa chỉ định — việc của mọi vai trò giao theo vai trò như quy trình')}</section>`;
  }
  function docsCardK() {
    return `${cardH('Danh sách tài liệu', `<button type="button" class="vbtn secondary" data-kcd-tpl>${icon('file')} Chọn mẫu tài liệu</button><button type="button" class="vbtn red" data-kcd-up>${icon('upload')} Tải file lên</button><input type="file" id="kc-dfile" multiple hidden>`, 'data-kc-docs')}
      ${table([['Thao tác', 80, 'c'], ['Tên tài liệu', 420], ['Ngày tạo', 150]], C.h.docs, (f) => `<td class="c">${iconBtn('del', 'Xóa tài liệu', `data-kcd-del="${f.id}"`)}</td>
        <td><span class="clamp">${esc(f.name)}</span></td><td class="num">${esc(f.at)}</td>`, 'Chưa có tài liệu')}</section>`;
  }
  /* ---------- T63 (D-117): ✦ Gợi ý từ AI theo khuôn Lập ĐXMS (P-216, BR-LDX-C-04; GIẢ LẬP P-229) ----------
     Hồ sơ chủ trương: Thông tin chung (bước 3, sáu mục — ba mục có ô trên màn, ba mục lưu làm gợi ý cho bước 15) và Căn cứ pháp lý (bước 2).
     Không có AI bóc tách: MS13 bước 5 là bước người làm. Hồ sơ phê duyệt: Nội dung tờ trình KĐT (bước 49, kế thừa BM-01).
     Gợi ý + quyết định (Chấp nhận / Sửa / Bỏ) lưu ở C.h.ai, Gửi ghi vào biến aiGoiY của eForm bước 4 (SRS 25: aiCoBan). */
  const aiTag = window.UI.aiTag;
  const aiBtnK = (sec, again) => `<button type="button" class="vbtn secondary lf-ai-btn" data-kc-ai="${sec}">✦ ${again ? 'Gợi ý lại' : 'Gợi ý từ AI'}</button>`;
  const tagIf = (k) => (C.h && C.h.aiF && C.h.aiF[k] ? ' ' + aiTag : '');
  const sameNvs = (a, b) => (a || []).join('|') === (b || []).join('|');
  function kdtView() {
    const x = Flow.findKdt(C.kdt) || {}, v = XF.v, e = estNum(v.est);
    return { title: C.name || x.title, unit: x.unit, nvs: v.nvs || [], est: C.kind === 'KDT' ? estNum(C.est) : e != null && !Number.isNaN(e) ? e : x.est, period: v.period,
      cost: XF.cost.map((r) => ({ item: (costLine(r.line) || {}).item, value: estNum(r.value) })) };
  }
  function syncLap() {
    const t = document.getElementById('kc-name'), ei = document.getElementById('kc-est');
    if (t) C.name = t.value;
    if (ei && !ei.disabled) C.est = vndToTy(ei.value);
  }
  const pop = (title, body, apply) => window.UI.aiPop(title, body, apply, rerender);
  const strip = () => (C.h.ai && C.h.ai.fetch ? window.UI.aiFetchStrip(C.h.ai.fetch, null) : '');
  /* Thông tin chung — bước 3. ON_SCREEN: mục có ô trên màn (XF.v); mục còn lại chỉ lưu quyết định (dùng ở bước 15). */
  /* [Review 27/11 #139] Tổng mức vốn dự kiến tự tính theo bóc tách → gợi ý AI của mục này chỉ lưu quyết định (bước 15), không điền ô. Thời gian → khoảng ngày (#99). */
  const ON_SCREEN = { purposeText: 'purpose', period: 'period' };
  function popChungK() {
    const kv = kdtView(), old = C.h.ai.chung, stale = !!(old && !sameNvs(old.nvs, kv.nvs));
    const fetch = D.kdtAiFetch(kv, today());
    const rows = D.kdtAiBasic(kv).map((a) => {
      const o = old && old.rows.find((r) => r.key === a.key), sua = o && o.quyetDinh === 'Sửa';
      return { key: a.key, muc: a.label, goiY: a.value, nguon: a.from, code: a.code || null, draft: sua ? o.noiDungSua : a.value, on: !o || o.quyetDinh !== 'Bỏ', stale: sua && stale };
    });
    const cur = (r) => {
      if (r.key === 'value') return XF.cost.length ? `${vndT(costSum())} <span class="faint">— hệ thống tính theo bóc tách</span>` : '<span class="faint">Hệ thống tính theo bóc tách</span>';
      const f = ON_SCREEN[r.key], val = f === 'period' ? periodText(XF.v) : f ? XF.v[f] : null;
      return f ? (val ? esc(val) : '<span class="faint">Chưa nhập</span>') : '<span class="faint">Không có ô trên màn — dùng ở bước 15</span>';
    };
    const body = rows.map((r) => `<tr data-kc-pop-row="${esc(r.key)}"><td class="c">${window.UI.aiCb(`data-kc-pop-on="${esc(r.key)}"`, r.on)}</td><td><b>${esc(r.muc)}</b>${r.stale ? '<div class="t-warn">Bạn đã sửa — đề tài / dự án đổi, xem lại</div>' : ''}</td>
      <td>${cur(r)}</td><td><textarea class="vctl ta" rows="2" maxlength="2000" data-kc-pop-txt="${esc(r.key)}">${esc(r.draft)}</textarea><div class="cap">Nguồn: ${esc(r.nguon)}</div></td></tr>`).join('')
      || '<tr><td colspan="4" class="faint">Chưa có kết quả gợi ý của AI.</td></tr>';
    pop('Thông tin chung', `${window.UI.aiFetchStrip(fetch, null)}<h4 class="lf-pop-h">Bước 3 · Gợi ý thông tin cơ bản KĐT</h4>
      ${window.UI.aiTbl([['Áp dụng', 70, 'c'], ['Mục', 190], ['Hiện tại', 220], ['Gợi ý (sửa được)', 460]], body)}`, (q) => {
      const out = rows.map((r) => {
        const on = q(`[data-kc-pop-on="${r.key}"]`).checked, txt = q(`[data-kc-pop-txt="${r.key}"]`).value.trim();
        const d = !on ? 'Bỏ' : txt !== r.goiY ? 'Sửa' : 'Chấp nhận';
        const f = ON_SCREEN[r.key];
        if (f && on) { if (f === 'period') Object.assign(XF.v, rangeOf(txt)); else XF.v[f] = txt; C.h.aiF[f] = true; delete C.err[f]; }
        return { key: r.key, muc: r.muc, goiY: r.goiY, nguon: r.nguon, code: r.code, quyetDinh: d, noiDungSua: d === 'Sửa' ? txt : '' };
      });
      C.h.ai.chung = { nvs: kv.nvs.slice(), rows: out };
      C.h.ai.fetch = fetch;
      return `Đã áp dụng gợi ý AI vào Thông tin chung: ${out.filter((r) => r.quyetDinh !== 'Bỏ').length} / ${out.length} mục`;
    });
  }
  /* Căn cứ pháp lý — bước 2: loại căn cứ của tệp đã tải (theo tên tệp), Nội dung căn cứ pháp lý (văn bản phê duyệt của đề tài / dự án). */
  const KTYPE_HINT = [[/hop.?dong|h[đd][-_ ]|thoa.?thuan|ttht/i, 'hd'], [/chi.?dao|ket.?luan|giao.?ban|tb[-_ ]/i, 'cd'], [/q[dđ]|quyet.?dinh|ke.?hoach|kh[-_ ]|pakd|de.?tai/i, 'kh']];
  function popLegalK() {
    const kv = kdtView(), tName = (c) => ((D.kdtBasisTypes.find((t) => t.id === c) || {}).name || '-');
    const guess = (name) => (KTYPE_HINT.find(([re]) => re.test(name)) || [null, 'kh'])[1];
    const docs = kv.nvs.map((c) => D.nvOf(c)).filter(Boolean).map((n) => ({ n, d: D.basisDocs.find((y) => y.id === n.basis) })).filter((o) => o.d);
    /* Đề tài / dự án chưa có văn bản phê duyệt trên hệ thống: AI ghi tên, mã đề tài / dự án (văn bản xem ở tệp căn cứ đính kèm). */
    const noDoc = kv.nvs.map((c) => D.nvOf(c)).filter((n) => n && !docs.some((o) => o.n === n));
    const lines = docs.filter(({ d }) => !String(XF.v.legal || '').includes(d.no)).map(({ d }) => `- Quyết định số ${d.no} ngày ${d.date} — ${d.title}.`)
      .concat(noDoc.filter((n) => !String(XF.v.legal || '').includes(n.code)).map((n) => `- ${n.kind} "${n.name}" (${n.code}) — văn bản phê duyệt theo tài liệu căn cứ đính kèm.`));
    const legal = lines.length ? `${XF.v.legal ? `${XF.v.legal}\n` : ''}${lines.join('\n')}` : XF.v.legal || '';
    const files = C.h.files.map((f) => ({ f, c: guess(f.name) }));
    const body = (files.map(({ f, c }) => `<tr data-kc-pop-row="file-${f.id}"><td class="c">${window.UI.aiCb(`data-kc-pop-fon="${f.id}"`, c !== f.type)}</td><td><span class="clamp">${esc(f.name)}</span></td>
      <td>${f.type ? esc(tName(f.type)) : '<span class="faint">Chưa chọn</span>'}</td><td>${esc(tName(c))}<div class="cap">Nguồn: tên tệp</div></td></tr>`).join('')
      || '<tr><td colspan="4" class="faint">Chưa có tài liệu — tải file lên để AI gợi ý loại căn cứ</td></tr>') +
      `<tr data-kc-pop-row="legal"><td class="c">${window.UI.aiCb('data-kc-pop-on="legal"', legal !== (XF.v.legal || ''))}</td><td><b>Nội dung căn cứ pháp lý</b></td>
      <td colspan="2"><textarea class="vctl ta" rows="4" maxlength="4000" data-kc-pop-txt="legal">${esc(legal)}</textarea><div class="cap">Nguồn: ${docs.length ? `văn bản phê duyệt ${esc(docs.map(({ d }) => d.no).join(', '))} của ${esc(docs.map(({ n }) => n.code).join(', '))}` : ''}${docs.length && noDoc.length ? '; ' : ''}${noDoc.length ? `thông tin đề tài / dự án ${esc(noDoc.map((n) => n.code).join(', '))}` : ''}</div></td></tr>`;
    pop('Căn cứ pháp lý', window.UI.aiTbl([['Áp dụng', 70, 'c'], ['Tên tài liệu', 260], ['Loại hiện tại', 260], ['Gợi ý loại căn cứ', 300]], body), (q) => {
      let n = 0;
      files.forEach(({ f, c }) => { if (q(`[data-kc-pop-fon="${f.id}"]`).checked) { f.type = c; f.ai = true; n += 1; } });
      const on = q('[data-kc-pop-on="legal"]').checked;
      if (on) { XF.v.legal = q('[data-kc-pop-txt="legal"]').value; C.h.aiF.legal = true; }
      if (!C.h.ai.fetch) C.h.ai.fetch = D.kdtAiFetch(kv, today());
      return `Đã áp dụng gợi ý AI vào Căn cứ pháp lý: ${n} tài liệu${on ? ', nội dung căn cứ pháp lý' : ''}`;
    });
  }
  /* [Review 27/11 Nhi #157] card Nội dung tờ trình KĐT (BM-03, ✦ Gợi ý từ AI bước 49) bỏ khỏi màn Thêm mới hồ sơ phê duyệt KĐT: nội dung tờ trình
     Gửi hoàn thành bước 50 với các mục để trống → eForm bước 50 lấy mặc định kế thừa BM-01 của chủ trương; thẩm định bước 51 trở đi đọc biến như cũ. */
  /* Số / ngày tờ trình chủ trương đã phê duyệt (văn bản BM-01 của hồ sơ chủ trương). */
  function ctDocText(code, x) {
    const c = code && Flow.kdtCases().find((y) => y.code === code);
    if (!c) return '';
    const d = (c.docs || []).find((r) => r[0] === 'BM-01'), t = ttOf(c, x && x.unit);
    return `${t ? t.no : 'BM-01'} — ngày ${d ? d[1] : c.updated || ''}`;
  }
  function lapInfo(kd, ed) {
    return {
      scr: 'SCR-25', name: kd ? 'Thêm mới hồ sơ phê duyệt KĐT' : 'Thêm mới hồ sơ chủ trương KĐT', uc: 'UC-05-01 · WBS PH09 #175, 176; PH02 #29, 30 · UR-KDT-01, UR-KDT-02, UR-KDT-11',
      bpmn: kd ? 'MS13 task 50 (49 là AI) — một màn' : 'MS13 task 01–05 (02, 03 là AI / tích hợp) — một màn',
      notes: [
        kd ? '<b>Kho comment 30/11 (huylx4 #239, #240; người dùng 30/11):</b> thêm <b>Loại khoản đầu tư</b> và <b>Hình thành tài sản cố định</b> như hồ sơ chủ trương — chỉ xem, kế thừa KĐT / hồ sơ chủ trương (Hình thành TSCĐ đã khai báo ở hồ sơ chủ trương, Ban Tài chính xác nhận ở bước 11). <b>Tổng mức vốn KĐT</b> khoá, lấy theo <b>Tờ trình chủ trương đã phê duyệt</b> (tổng mức vốn của hồ sơ chủ trương đã chọn) — không nhập tay nữa, nên luồng KĐT tính theo đúng giá trị chủ trương; luật lệch luồng / Giải trình (D-103) vẫn giữ trong mã cho trường hợp tổng mức vốn chủ trương rơi vào luồng khác.'
          : '<b>Kho comment 30/11 (huylx4 #237):</b> thêm <b>Loại khoản đầu tư</b> chỉ xem, lấy theo KĐT đã chọn (căn cứ đầu vào — Loại khoản đầu tư của KĐT hệ thống điền theo Đề tài / dự án, Q-KDT-06). Thay mục #138 (27/11: hồ sơ không hiện Loại khoản đầu tư).',
        kd ? '<b>Kho comment 27/11 (Nhi #160–#165):</b> đầu card bóc tách chọn <b>Hồ sơ chủ trương</b> đã phê duyệt (KĐT suy theo hồ sơ chủ trương — bỏ ô Khoản đầu tư); bảng bóc tách kế thừa, không sửa; bỏ ô Loại, ô Luồng (luồng hệ thống vẫn tính theo Tổng mức vốn KĐT, lệch luồng vẫn hiện thanh vàng + Giải trình); <b>Tổng mức vốn KĐT nhập theo VNĐ</b>; bỏ dòng Tổng giá trị dự tính dưới bảng. ' +
          '<b>Kho comment 27/11 (Nhi #157, #158):</b> bỏ card <b>Nội dung tờ trình KĐT</b> và <b>Phụ lục kèm theo Tờ trình</b> — Gửi hoàn thành bước 50 với nội dung để trống, eForm bước 50 lấy mặc định kế thừa BM-01 của chủ trương; phụ lục (nếu có) tải ở Danh sách tài liệu. Bỏ ô Loại ở đầu card bóc tách; Thời gian thực hiện là khoảng ngày; Hình thành gói thầu chọn Hình thành / Không hình thành gói thầu.'
          : '<b>Kho comment 27/11 (huylx4 #129–#140, #144, #146, #159):</b> đầu card bóc tách <b>chọn Khoản đầu tư đã khai báo</b> (thay Đề tài / dự án — đề tài, bảng bóc tách, Lĩnh vực, Tính chất tài sản lấy theo KĐT); danh sách chỉ có KĐT <b>Chưa khởi tạo</b> hoặc <b>Dừng xử lý chủ trương</b>. Bảng bóc tách kế thừa KĐT: bỏ cột Thao tác, hàng chọn Loại chi phí / Khoản mục / Thêm vào KĐT; Số lượng đề xuất, Giá trị dự tính khoá (sửa ở Chỉnh sửa KĐT); <b>Hình thành gói thầu</b> chọn Hình thành / Không hình thành gói thầu. Thông tin chung bỏ Khoản đầu tư (đã chọn ở trên) và Loại KĐT (danh mục — theo KĐT); <b>Tổng mức vốn dự kiến</b> hệ thống tự điền theo tổng Giá trị dự tính, hiện VNĐ. Bỏ card Phụ lục kèm theo Tờ trình (phụ lục tải ở Danh sách tài liệu). Thời gian thực hiện là khoảng ngày (#99).',
        '<b>Kho comment #93 (17/11):</b> card <b>Căn cứ và nội dung KĐT — Bóc tách hạng mục</b> đứng trước card Thông tin chung, như Lập ĐXMS.',
        `<b>Người dùng 10/11</b>: "Màn Thêm mới hồ sơ ${kd ? 'phê duyệt' : 'chủ trương'} KĐT đơn giản quá — phải tương tự phần tạo mới ĐXMS" → màn theo khuôn <b>Lập đề xuất mua sắm (SCR-96)</b>: hàng tiêu đề Huỷ / Lưu nháp / Gửi; card Thông tin chung, Căn cứ và nội dung KĐT, ${kd ? 'Nội dung tờ trình KĐT, ' : ''}Căn cứ pháp lý, Phụ lục kèm theo Tờ trình, Nhân sự thực hiện, Danh sách tài liệu. Trang riêng có route (B6). <b>Người dùng chọn "chọn KĐT có sẵn"</b>: Thêm mới KĐT (SCR-55) giữ nguyên; màn này chọn KĐT rồi điền sẵn từ KĐT${kd ? ' và hồ sơ chủ trương' : ''}, đổi KĐT thì điền lại.`,
        kd ? '<b>Một màn = bước 50</b> "Lập hồ sơ phê duyệt KĐT" (BM-03, Phụ lục thuyết minh) của MS13; bước 49 (AI gợi ý từ chủ trương) chạy khi tạo hồ sơ. Card <b>Nội dung tờ trình KĐT</b> = đúng trường, nhãn của eForm bước 50 (biến <code>hienTrang</code>, <code>phanTichNhuCau</code>, <code>ketLuanCanThiet</code>, <code>quanDiem</code>, <code>phuongAnTk</code>, <code>diaDiem</code>, <code>giaiPhap</code>, <code>ruiRo</code>, <code>phuongPhapTinh</code>, <code>danhGiaHieuQua</code>, <code>toChucTh</code>, <code>cacMoc</code>); để trống thì lấy mặc định kế thừa chủ trương như eForm (điền sẵn khi mở lại). <b>Bước 51</b> (kiểm tra Checklist 02, kết luận) là đầu mối kiểm tra độc lập của đơn vị — không gộp vào màn; Gửi mở việc bước 51. Checklist 02 vì thế không có trên màn (eForm bước 51).'
          : '<b>Một màn = bước 1, 4, 5 của MS13</b> (theo cách DX-11 của MS01 — <b>chờ BA</b>): người làm bước 1 (căn cứ: đề tài / dự án, Căn cứ pháp lý), 4 (thông tin cơ bản: tên, Mật), 5 (bóc tách); bước 2, 3 (AI / tích hợp) máy luồng tự chạy; bước 6 kiểm tra tồn kho chạy sau 5. Gửi ghi đúng biến của eForm các bước: 1 <code>basisType</code> (loại căn cứ của tệp đầu tiên có loại, không có thì mặc định), <code>basisDoc</code>; 4 <code>secret</code>, <code>tenDeXuat</code>; 5 <code>bocTach</code>, <code>bocTachEdit</code> (danh mục mẫu như eForm) — các bước sau (06 / 07 tồn kho, báo giá, kế thừa ở bước 50) chạy như cũ.',
        `<b>Lưu nháp</b> = ${kd ? 'Flow.createKdtCase(kind KDT, parent, est, reason)' : 'Flow.createKdtCase(kind CT)'} (khởi tạo quy trình) + lưu dữ liệu màn vào hồ sơ; việc ${kd ? 'bước 50' : 'bước 01'} còn mở, mở việc từ Việc của tôi vào lại màn này (như ĐXMS). <b>Gửi</b> = kiểm tra (Tên hồ sơ, Khoản đầu tư, ${kd ? 'Hồ sơ chủ trương, Tổng mức vốn KĐT, ' : 'Lĩnh vực, '}≥ 1 đề tài / dự án, ≥ 1 dòng bóc tách, dòng nhân sự đủ) → tạo hồ sơ nếu chưa có → hoàn thành ${kd ? 'bước 50' : 'bước 1 → 4 → 5'} → mở việc kế tiếp (${kd ? '51' : '07 Rà soát tồn kho'}). Vượt dự toán của dòng chặn cả Lưu nháp / Gửi.`,
        kd ? '<b>Giữ nguyên luật hồ sơ KĐT</b> (D-103): chọn 1 Hồ sơ chủ trương hợp lệ; Tổng mức vốn KĐT mặc định theo chủ trương → Luồng tính lại (cùng ngưỡng); lệch luồng → thanh vàng, hộp xác nhận + Giải trình (bắt buộc khi tăng quy mô) lúc Lưu nháp / Gửi, tag trên hồ sơ; MS15 chặn Lưu nháp, Gửi. Luồng MS14 (GIẢ LẬP — chưa chạy được): hồ sơ tĩnh bước 46, mở Chi tiết hồ sơ. Lĩnh vực, Loại KĐT, Tính chất tài sản <b>kế thừa, khoá</b> (đã xác nhận ở bước 12 của hồ sơ chủ trương); Mật chỉ đổi Không → Có.'
          : 'Luật Loại hồ sơ, Khoản đầu tư như trước (blockOf): KĐT chỉ có một hồ sơ đang xử lý; hồ sơ chủ trương khi chưa có chủ trương được duyệt (hồ sơ dừng / đã chuyển luồng không tính). Quy trình không chọn tay (D-7).',
        '<b>Dữ liệu ghi về đâu</b>: như ĐXMS — màn Lập ĐXMS ghi luôn vào bản ghi ĐXMS (đối tượng cha). Ở đây trường KĐT (đề tài / dự án, bóc tách, Lĩnh vực, Loại, Tính chất, Tổng mức vốn dự kiến, Thời gian, Mật, Mục tiêu, Nội dung căn cứ pháp lý) <b>cập nhật vào KĐT</b> khi Lưu nháp / Gửi (bước 01 / 05 đọc <code>duToanChon</code> từ KĐT; 3 yếu tố phân luồng của hồ sơ lấy theo KĐT). Tên hồ sơ, tệp căn cứ, phụ lục, nhân sự, nội dung tờ trình lưu ở hồ sơ.',
        'Mẫu tài liệu (Chọn mẫu tài liệu) theo danh mục biểu mẫu BM-8.6.5. Tệp tải lên vào Danh sách tài liệu của hồ sơ. Nhân sự thực hiện: vai trò = vai trò có bước người dùng trong MS13 (như D-75 của ĐXMS).',
        kd ? '<b>T63 (D-117)</b> — từ 27/11 (#157) không còn card Nội dung tờ trình KĐT nên không còn nút ✦ Gợi ý từ AI bước 49 trên màn này; gợi ý BM-03 kế thừa BM-01 là mặc định của eForm bước 50. GIẢ LẬP P-229.'
          : '<b>T63 (D-117)</b>: nút <b>✦ Gợi ý từ AI</b> như màn Lập ĐXMS (P-216) ở <b>Thông tin chung</b> (bước 3: Mục tiêu, Tổng mức vốn dự kiến, Thời gian điền vào màn; Phạm vi quy mô, Nguồn vốn, Biện pháp kế hoạch không có ô trên màn — lưu quyết định cho bước 15, Gửi ghi biến <code>aiGoiY</code> của eForm bước 4) và <b>Căn cứ pháp lý</b> (bước 2: loại căn cứ theo tên tệp, nội dung căn cứ pháp lý). Không có AI bóc tách: <b>hệ thống</b> tự bóc tách khi chọn đề tài / dự án (T72b, D-123 — như ĐXMS); người dùng sửa / xóa / thêm dòng (MS13 bước 5). Chưa bấm AI vẫn Gửi được. GIẢ LẬP P-229.',
        'D-103 (hai hồ sơ: chủ trương / phê duyệt KĐT), D-104 (KĐT nhiều đề tài / dự án; bóc tách theo dòng dự toán của từng đề tài, cột Mã đề tài / dự án; Lĩnh vực các đề tài khác nhau không chặn — GIẢ LẬP).',
      ].concat(ed ? ['Mở lại từ Việc của tôi (việc ' + (kd ? '50' : '01 / 04 / 05') + ' của hồ sơ tạo từ màn này): Khoản đầu tư, Loại hồ sơ' + (kd ? ', Hồ sơ chủ trương, Tổng mức vốn KĐT' : '') + ' khoá.'] : []),
      q: ['P-59', 'P-193', 'P-229'], src: 'task-management/components/task-create (mode create) + profile-management/profile-form (mode create / create/:taskId) · /khcn-profile-management/create',
    };
  }
  /* ---------- T113: màn Thêm mới điều chỉnh hồ sơ chủ trương / phê duyệt KĐT (#/ho-so-ct-kdt/dieu-chinh, #/ho-so-pd-kdt/dieu-chinh) ----------
     Khuôn: màn Thêm mới hồ sơ (lapForm, profile-form mode create) + card Thông tin điều chỉnh / Nội dung điều chỉnh / Kết quả đã thực hiện như Thêm mới
     điều chỉnh ĐXMS (SRS 13 DTMS_CN_0172). Trường sửa được = trường của Tạo mới (D-174 Q6). Gửi = khởi tạo cùng quy trình (QT-8.6.5), hồ sơ mang adj. */
  const ADJ_TITLE = { CT: 'Thêm mới điều chỉnh hồ sơ chủ trương KĐT', KDT: 'Thêm mới điều chỉnh hồ sơ phê duyệt KĐT' };
  function adjSnap() {
    const v = XF.v, kd = C.kind === 'KDT', sum = costSum();
    return [['Tên hồ sơ', String(C.name || '').trim()],
      [kd ? 'Tổng mức vốn KĐT (VNĐ)' : 'Tổng mức vốn dự kiến (VNĐ)', kd ? vnd(estNum(C.est)) : vnd(sum != null ? sum : estNum(v.est))],
      ['Thời gian thực hiện', periodText(v)], ['Mật', v.secret || 'Không'], ['Hình thành tài sản cố định', v.tscd || ''], ['Mục tiêu', (v.purpose || '').trim()],
      ['Nội dung căn cứ pháp lý', (v.legal || '').trim()], ['Bóc tách hạng mục', `${XF.cost.length} dòng · ${vnd(sum) || '0'} VNĐ`]];
  }
  const adjDiff = () => { const b = (C.adj && C.adj.before) || []; return adjSnap().filter(([, val], i) => b[i] && val !== b[i][1]).map(([l, val]) => [l, (b.find((y) => y[0] === l) || [])[1], val]); };
  const diffTable = (d) => table([['Nội dung', 240], ['Trước điều chỉnh', 320], ['Sau điều chỉnh', 320]], d, ([l, a, b]) => `<td>${esc(l)}</td><td>${clamp(a)}</td><td>${clamp(b)}</td>`, 'Chưa có nội dung thay đổi so với hồ sơ gốc');
  function adjEnter(kind) { Object.assign(C, { kdt: null, kind, from: null, edit: null, err: {}, name: '' }); C.adj = { kind, of: null, reason: '' }; }
  function adjPick(code) {
    const g = Flow.kdtCases().find((c) => c.code === code), kind = C.adj.kind;
    if (!g) return;
    resetCase(g.kdt, null);
    const x = Flow.findKdt(g.kdt), ct = kind === 'KDT' ? effCt(g.kdt) : null;
    Object.assign(C, { kind, from: null, name: g.title || x.title, err: {} });
    if (kind === 'KDT') { C.parent = ct ? ct.code : null; C.est = tyIn(g.total != null ? g.total : ctTotal(ct, x)); }
    C.adj = { kind, of: code, no: (g.adj ? g.adj.no : 0) + 1, reason: '' };
    C.adj.before = adjSnap();
    /* Điều chỉnh phê duyệt: Tổng mức vốn KĐT theo chủ trương hiệu lực (khoá như Tạo mới) — khác hồ sơ gốc khi chủ trương vừa được điều chỉnh. */
    if (kind === 'KDT' && ct) C.est = tyIn(ctTotal(ct, x));
  }
  const adjRec = () => (C.adj && C.adj.of ? { of: C.adj.of, no: C.adj.no, reason: String(C.adj.reason || '').trim(), before: C.adj.before, diff: adjDiff() } : null);
  function adjInfo() {
    const kd = C.adj.kind === 'KDT';
    return {
      scr: kd ? 'SCR-KDT-02' : 'SCR-KDT-01', name: ADJ_TITLE[C.adj.kind], uc: `YC-DC-KDT mục ${kd ? 2 : 1} · WBS PH09 ${kd ? '.031, .032' : '.015, .016'}, .006 · QT-8.6.5 "Điều chỉnh KĐT"`,
      bpmn: kd ? 'MS13 từ bước 49 như Tạo mới (hồ sơ phê duyệt)' : 'MS13 từ bước 1 như Tạo mới (hồ sơ chủ trương)',
      notes: [
        '<b>T113 (D-174, người dùng 08/12):</b> điều chỉnh = <b>hồ sơ mới cùng loại</b> gắn hồ sơ gốc, chạy lại quy trình như lập (QT-8.6.5 "Thẩm quyền, trình tự … như việc lập"); thẩm quyền, luồng tính lại theo giá trị sau điều chỉnh. Không thêm BPMN.',
        kd ? '<b>Điều kiện:</b> hồ sơ phê duyệt là bản mới nhất, Hoàn thành hoặc Dừng xử lý; không có hồ sơ chủ trương đang xử lý; có hồ sơ chủ trương Hoàn thành làm căn cứ (Tổng mức vốn KĐT theo chủ trương đó, khoá như Tạo mới).'
          : '<b>Điều kiện:</b> hồ sơ chủ trương là bản mới nhất, Hoàn thành hoặc Dừng xử lý; hồ sơ phê duyệt KĐT (nếu có) không còn Bản nháp / Đang xử lý — phê duyệt Hoàn thành vẫn điều chỉnh chủ trương được (YC-DC-KDT TH2). Sau khi chủ trương điều chỉnh Hoàn thành, KĐT về Hoàn thành chủ trương và phải Điều chỉnh phê duyệt.',
        '<b>Chung:</b> mỗi hồ sơ một điều chỉnh đang chạy; không giới hạn số lần (Lần = lần của hồ sơ gốc + 1; điều chỉnh bị dừng không tăng lần). Hồ sơ không đủ điều kiện hiện mờ trong ô chọn, kèm lý do.',
        '<b>Trạng thái (plan T113 §4.1):</b> Gửi → hồ sơ gốc <b>Đang được điều chỉnh</b>; Hoàn thành → gốc <b>Đã được điều chỉnh</b>, KĐT theo hồ sơ điều chỉnh; Dừng xử lý → gốc về trạng thái cũ. Lưu nháp không đổi gốc. KĐT không thêm trạng thái.',
        '<b>Thầu / Hợp đồng (plan T113 §4.2):</b> card Kết quả đã thực hiện chỉ xem (T1); KĐT đã thực hiện xong thì không chọn được (T2); Gửi chặn khi Tổng mức vốn sau điều chỉnh nhỏ hơn Giá trị đã cam kết (T3); trong lúc điều chỉnh, Thầu / Hợp đồng đang chạy đi tiếp, KĐT không làm nguồn KHLCNT mới (T4); Hoàn thành → thông báo người phụ trách KHLCNT, TTMS (T5). T2, T3 chưa có căn cứ trong QT-8.6.5 — câu hỏi trong SRS.',
        'Văn bản đầu ra dùng lại mẫu của luồng Tạo mới (D-174 Q7). Card Nội dung điều chỉnh do hệ thống so màn với hồ sơ gốc (WBS so sánh trước / sau), lưu vào hồ sơ khi Gửi; eForm bước đầu, bước thẩm định đọc lại.',
        '<b>GIẢ LẬP P-KDT-01:</b> prototype ghi trường KĐT ngay khi Lưu / Gửi (như Tạo mới); thật: KĐT giữ giá trị hiện hành tới khi hồ sơ điều chỉnh Hoàn thành.',
      ],
      q: ['P-KDT-01'], src: 'profile-management/profile-form (mode create) + task-create (mode create), như Thêm mới điều chỉnh ĐXMS (SCR-25 loại Điều chỉnh)',
    };
  }
  function adjCards(x) {
    const a = C.adj, ed = C.edit, err = C.err, g = a.of ? Flow.kdtCases().find((c) => c.code === a.of) : null;
    const opts = ed ? [{ value: a.of, label: a.of }] : adjPool(a.kind).map((c) => {
      const b = adjBlock(c), k = Flow.findKdt(c.kdt);
      return { value: c.code, label: `${c.code} — ${c.kdt} - ${c.title || (k ? k.title : '')} (${CASE_ST[caseStKey(c)][0]})${b ? ' — ' + b : ''}`, disabled: !!b };
    });
    const sel = vSelect({ id: 'kc-adj-of', value: a.of, searchable: true, placeholder: 'Chọn hồ sơ cần điều chỉnh', disabled: !!ed, invalid: !!err.adjOf, options: opts, onChange: (val) => { adjPick(val); rerender(); } });
    const top = `<section class="vcard" data-kc-adj-card><div class="vcard-h"><h3>Thông tin điều chỉnh</h3></div><div class="grid3">
      ${field('Hồ sơ cần điều chỉnh', sel, { req: true, err: err.adjOf, cls: 'span2' })}${field('Lần điều chỉnh', `<input class="vctl" id="kc-adj-no" value="${esc(a.no || '')}" placeholder="Hệ thống tự tính" disabled>`)}
      ${g ? field('Trạng thái hồ sơ gốc', `<input class="vctl" id="kc-adj-st" value="${esc(CASE_ST[caseStKey(g)][0])}" disabled>`) : ''}
      ${g && a.kind === 'KDT' ? field('Hồ sơ chủ trương căn cứ', `<input class="vctl" id="kc-adj-ct" value="${esc(C.parent || '')}" disabled>`) : ''}
      ${g ? field('Lý do điều chỉnh', `<textarea class="vctl ta" id="kc-adj-reason" data-kc-adj maxlength="2000" placeholder="Nhập lý do điều chỉnh" ${err.adjReason ? 'aria-invalid="true"' : ''}>${esc(a.reason || '')}</textarea>`, { req: true, err: err.adjReason, cls: 'span3' }) : ''}</div></section>`;
    if (!g || !x) return top;
    const th = thucHien(x.code);
    const cols = [['Loại', 110], ['Mã', 170], ['Tên', 320], ['Giá trị (VNĐ)', 190, 'r num'], ['Trạng thái', 170, 'c']];
    return top + `<section class="vcard" data-kc-adj-diff-card><div class="vcard-h"><h3>Nội dung điều chỉnh</h3></div><div data-kc-adj-diff>${diffTable(adjDiff())}</div></section>
      <section class="vcard" data-kc-adj-th><div class="vcard-h"><h3>Kết quả đã thực hiện</h3></div>
        ${err.adjEst ? `<p class="t-err mb16" role="alert" data-kc-adj-est>${esc(err.adjEst)}</p>` : ''}
        <div class="ginfo c3 mb16">${kv('Giá trị hợp đồng đã ký', vndT(th.signed) || '0 VNĐ')}${kv('Giá gói thầu đang lựa chọn nhà thầu', vndT(th.pending) || '0 VNĐ')}${kv('Giá trị đã cam kết', vndT(th.committed) || '0 VNĐ')}</div>
        ${table(cols, th.rows, (r) => `<td>${esc(r.type)}</td><td><a class="link" data-go="${r.go}">${esc(r.code)}</a></td><td>${clamp(r.name)}</td><td class="r num">${r.value != null ? vnd(r.value) : dash}</td><td class="c">${r.st ? badge(r.st[0], r.st[1]) : dash}</td>`,
    'Chưa có kế hoạch lựa chọn nhà thầu, gói thầu, hợp đồng từ khoản đầu tư')}</section>`;
  }
  /* Màn chưa chọn hồ sơ gốc: chỉ card Thông tin điều chỉnh (chọn hồ sơ). */
  function adjScreen(kind) {
    if (!C.adj || C.adj.kind !== kind || adjR !== location.hash) { adjEnter(kind); adjR = location.hash; }
    if (C.adj.of && C.kdt) return lapForm(C.kdt);
    const back = listHref(kind);
    return `<form class="pg" data-kdt-case-form>${head({ title: ADJ_TITLE[kind], back, lg: true, info: adjInfo(),
      right: `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button><button type="button" class="vbtn secondary" disabled>Lưu nháp</button><button type="submit" class="vbtn primary" disabled>Gửi</button>` })}
      ${adjCards(null)}</form>`;
  }
  let adjR = null;
  if (window.addEventListener) window.addEventListener('hashchange', () => { if (!/\/dieu-chinh$/.test(location.hash)) adjR = null; }); /* unit test nạp kdt.js không có window thật */
  /* Gõ Tên hồ sơ / trường của màn → làm mới bảng Nội dung điều chỉnh tại chỗ; Lý do ghi vào C.adj. */
  document.addEventListener('input', (e) => {
    if (!C.adj || !C.adj.of || !e.target.closest || !e.target.closest('[data-kdt-case-form]')) return;
    if (e.target.matches('[data-kc-adj]')) { C.adj.reason = e.target.value; return; }
    if (e.target.id === 'kc-name') C.name = e.target.value;
    setTimeout(() => { const box = document.querySelector('[data-kc-adj-diff]'); if (box && C.adj) box.innerHTML = diffTable(adjDiff()); }, 0);
  });
  function lapForm(code) {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/task-management/components/task-create/task-create.component.html (mode create) + profile-management/profile-form — như SCR-96
    const x = Flow.findKdt(code);
    if (!x) return notFound(LAP_TITLE[C.kind][0]);
    const kd = C.kind === 'KDT', ed = C.edit, v = XF.v, err = C.err;
    const back = ed ? 'viec-cua-toi' : C.adj ? listHref(C.adj.kind) : C.from ? listHref(C.from) : href(code) + (canEdit(stOf(x)) ? '/edit' : '');
    const choices = kd && !ed ? Flow.kdtCtChoices(code) : [];
    const s = kd ? (ed ? { ct: { code: C.parent }, to: Flow.state.vars.group || 'MS13' } : luongOf(x)) : {};
    const estErr = err.est || s.err || null, ms15 = kd && s.to === 'MS15';
    const upd = (k) => (val) => { v[k] = val; delete err[k]; rerender(); };
    const ro = (id, val, ph) => `<input class="vctl" id="${id}" value="${esc(val || '')}" placeholder="${ph || ''}" disabled>`;
    /* [Review 28/11 huylx4 #214, #215] Lĩnh vực, Tính chất tài sản chỉ xem — lấy theo KĐT đã chọn (sửa ở Chỉnh sửa KĐT). */
    const cat = (k, label, req) => field(label, vSelect({ id: 'kc-' + k, value: v[k], placeholder: 'Chọn ' + label.toLowerCase(), invalid: !!err[k], disabled: true, options: catOptions(k, v[k]), onChange: upd(k) }), { req, err: err[k] });
    const kindOpts = C.adj ? [{ value: C.kind, label: ADJ_KIND[C.kind] }] : [{ value: 'CT', label: CASE_KIND.CT }, { value: 'KDT', label: CASE_KIND.KDT }];
    const kdtSel = C.from && !ed ? vSelect({ id: 'kc-kdt', value: code, searchable: true, options: eligible(C.from).map((k) => ({ value: k.code, label: `${k.code} - ${k.title}` })), onChange: (val) => { resetCase(val, C.from); rerender(); } })
      : vSelect({ id: 'kc-kdt', value: code, disabled: true, options: [{ value: code, label: `${x.code} - ${x.title}` }] });
    /* [Review 27/11 Nhi #160, #163] hồ sơ phê duyệt: đầu card chọn <b>Hồ sơ chủ trương</b> đã phê duyệt — KĐT suy theo hồ sơ chủ trương (bỏ ô Khoản đầu tư), bảng bóc tách
       kế thừa, không sửa. Mở từ Danh sách hồ sơ phê duyệt: liệt kê hồ sơ chủ trương của mọi KĐT tạo được hồ sơ phê duyệt; từ Chỉnh sửa KĐT: của KĐT đó. */
    const ctPool = ed || C.adj ? [{ c: { code: C.parent }, k: x }] : C.from ? eligible('KDT').flatMap((k) => Flow.kdtCtChoices(k.code).map((c) => ({ c, k }))) : choices.map((c) => ({ c, k: x }));
    const ctOpts = ctPool.map(({ c, k }) => ({ value: c.code, label: ed ? c.code : `${c.code} — ${k.code} - ${k.title} — ${ctTotal(c, k) != null ? vnd(ctTotal(c, k)) + ' VNĐ' : '-'}` }));
    const ctPick = (val) => {
      const o = ctPool.find((y) => y.c.code === val);
      if (o && o.k.code !== C.kdt) resetCase(o.k.code, C.from);
      C.parent = val; delete err.parent; delete err.est;
      const c = ctOf(), k2 = Flow.findKdt(C.kdt); if (c) C.est = tyIn(ctTotal(c, k2));
      rerender();
    };
    const ctSel = vSelect({ id: 'kc-parent', value: C.parent, searchable: true, placeholder: ctOpts.length ? 'Chọn hồ sơ chủ trương' : 'Chưa có hồ sơ chủ trương được phê duyệt', disabled: !!ed || !!C.adj || !ctOpts.length, invalid: !!err.parent, options: ctOpts, onChange: ctPick });
    /* #164: Tổng mức vốn KĐT nhập theo VNĐ (lưu tỷ đồng); giá trị sai định dạng giữ nguyên để báo lỗi. */
    const estShow = (() => { const n = estNum(C.est); return n == null ? '' : Number.isNaN(n) ? C.est : vnd(n); })();
    /* [Review 27/11 #129, #137] hồ sơ chủ trương: đầu card chọn <b>Khoản đầu tư đã khai báo</b> (thay ô Đề tài / dự án — đề tài, bóc tách lấy theo KĐT); ô Khoản đầu tư
       ở Thông tin chung bỏ. #125, #130: bỏ ô Loại (cả hồ sơ phê duyệt). */
    const nvTop = kd ? `<div class="grid3">${field('Hồ sơ chủ trương', ctSel, { req: true, err: err.parent, cls: 'span2' })}</div>${C.parent ? `<p class="cap mb16" data-kc-inherit>Kế thừa từ hồ sơ chủ trương ${esc(C.parent)}</p>` : ''}`
      : `<div class="grid3">${field('Khoản đầu tư', kdtSel, { req: true, cls: 'span2' })}</div>`;
    const right = `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button><button type="button" class="vbtn secondary" id="kc-draft" ${ms15 ? 'disabled' : ''}>Lưu nháp</button><button type="submit" class="vbtn primary" id="kc-save" ${ms15 ? 'disabled' : ''}>Gửi</button>`;
    const sum = costSum();
    if (!kd && sum != null) v.est = tyIn(sum);
    return `<form class="pg" data-kdt-case-form>
      ${head({ title: C.adj ? ADJ_TITLE[C.kind] : LAP_TITLE[C.kind][ed ? 1 : 0], back, lg: true, info: C.adj ? adjInfo() : lapInfo(kd, ed), right })}
      ${C.adj ? adjCards(x) : ''}${costCard(false, { title: 'Căn cứ và nội dung KĐT — Bóc tách hạng mục', top: nvTop + (kd ? '' : strip()), msg: err.cost0 || err.nv || null, inherit: true })}
      <section class="vcard" data-kc-chung><div class="vcard-h"><h3>Thông tin chung</h3>${!kd && v.nvs.length ? `<div class="row">${aiBtnK('chung', !!C.h.ai.chung)}</div>` : ''}</div>
        ${!kd && C.h.ai.chung && !sameNvs(C.h.ai.chung.nvs, v.nvs) ? `<p class="t-warn" data-kc-ai-old>Đề tài / dự án đã đổi — gợi ý đã áp dụng theo ${esc(C.h.ai.chung.nvs.join(', '))}. Bấm ✦ Gợi ý lại; mục bạn đã sửa được giữ lại để xem lại.</p>` : ''}
        ${kd && !ed ? `<div data-kc-lech-box>${lechHtml(s)}</div>` : ''}
        <div class="grid3">
          ${field('Mã hồ sơ', `<input class="vctl" placeholder="Hệ thống tự sinh" value="${esc(ed ? ed.code : '')}" disabled>`)}
          ${field('Tên hồ sơ', `<input class="vctl" id="kc-name" maxlength="500" placeholder="Nhập tên hồ sơ" value="${esc(C.name)}" ${err.name ? 'aria-invalid="true"' : ''}>`, { req: true, err: err.name, cls: 'span2' })}
          ${field('Loại hồ sơ', vSelect({ id: 'kc-kind', value: C.kind, disabled: !!C.from || !!ed, invalid: !!err.kind, options: kindOpts,
    onChange: (val) => { C.kind = val; C.err = {}; const b = blockOf(x, val); if (b) C.err.kind = b; rerender(); } }), { req: true, err: err.kind })}
          ${kd ? field('Tờ trình chủ trương đã phê duyệt', ro('kc-ctdoc', ctDocText(C.parent, x), 'Theo hồ sơ chủ trương đã chọn'))
      + field('Tổng mức vốn KĐT (VNĐ)', `<input class="vctl" id="kc-est" maxlength="25" placeholder="Nhập tổng mức vốn KĐT" value="${esc(estShow)}" ${estErr ? 'aria-invalid="true"' : ''} disabled>`, { req: true, err: estErr }) /* [#240 30/11] khoá — theo Tờ trình chủ trương đã phê duyệt (ctTotal của hồ sơ chủ trương) */
    : field('Quy trình', ro('kc-proc', 'MS13 · MS14 · MS15 — hệ thống xác định sau bước 12'))}
          ${field('Đơn vị đề xuất', ro('kc-unit', x.unit))}
          ${field('Người tạo', ro('kc-creator', ed ? Flow.state.creator : persona(Flow.state.persona).name))}
          ${field('Ngày tạo', ro('kc-created', today()))}
          ${cat('field', 'Lĩnh vực', !kd) /* [#213] nhãn Lĩnh vực */}${cat('type', 'Loại khoản đầu tư') /* [#237, #239 30/11] chỉ xem, theo KĐT (thay #138 27/11: không hiện) */}${cat('nature', 'Tính chất tài sản')}
          ${field('Hình thành tài sản cố định', vSelect({ id: 'kc-tscd', value: v.tscd || null, placeholder: kd ? 'Theo hồ sơ chủ trương' : 'Chọn Có / Không', searchable: false, disabled: kd, options: ['Có', 'Không'].map((p) => ({ value: p, label: p })), onChange: upd('tscd') })) /* [#216] ĐVĐX khai báo; Ban Tài chính xác nhận ở bước 11. [#239 30/11] hồ sơ phê duyệt: chỉ xem, kế thừa */}
          ${kd ? '' : field('Tổng mức vốn dự kiến (VNĐ)' + tagIf('est'), `<input class="vctl" id="kc-xest" value="${esc(vnd(estNum(v.est)))}" placeholder="Hệ thống tính theo tổng Giá trị dự tính đã bóc tách" ${err.xest ? 'aria-invalid="true"' : ''} disabled>`, { req: true, err: err.xest })}
          ${periodField(v, err.period).replace(/id="k-(start|end)"/g, 'id="kc-$1"')}
          ${field('Mật', vSelect({ id: 'kc-sec', value: v.secret, disabled: kd && v.secret === 'Có', options: ['Không', 'Có'].map((p) => ({ value: p, label: p })), onChange: upd('secret') }))}
          ${field('Mục tiêu' + tagIf('purpose'), `<textarea class="vctl ta" data-kx="purpose" id="kc-purpose" maxlength="2000" placeholder="Nhập mục tiêu đầu tư">${esc(v.purpose)}</textarea>`, { cls: 'span3' })}
        </div></section>
      ${'' /* [Review 27/11 Nhi #157, #158; huylx4 #159] bỏ card Nội dung tờ trình KĐT (hồ sơ phê duyệt) và Phụ lục kèm theo Tờ trình (cả hai loại) */}${basisCardK()}${membersCardK()}${docsCardK()}</form>`;
  }

  /* Hoàn thành các bước của màn theo thứ tự (service task 2, 3, 6 / 49 máy luồng tự chạy), ghi biến như eForm của từng bước. */
  function submitLap(kind) {
    const H = window.EVars, done = [];
    for (let g = 0; g < 6; g++) {
      const t = Flow.state.tokens.find((y) => LAP[kind].includes(String(y.task)));
      if (!t) break;
      const k = String(t.task);
      if (k === '1') {
        const ev = H.of(t), f = C.h.files.find((y) => y.type), bt = f ? f.type : ev.basisType;
        const opt = (ev.basisDocOptions || []).find((o) => o.type === bt);
        Flow.setUiMany({ basisType: bt, basisDoc: bt === ev.basisType ? ev.basisDoc : opt ? opt.value : ev.basisDoc });
      }
      if (k === '4') {
        /* T63: gợi ý + quyết định của popup Thông tin chung → biến aiGoiY của eForm bước 4 (SRS 25: aiCoBan); Nguồn vốn Chấp nhận / Sửa → fund. */
        const ai = C.h.ai && C.h.ai.chung, f = ai && ai.rows.find((r) => r.key === 'fund' && r.quyetDinh !== 'Bỏ' && r.code);
        Flow.setUiMany(Object.assign({ secret: XF.v.secret === 'Có', tenDeXuat: C.name.trim() },
          ai ? { aiGoiY: ai.rows.map((r) => ({ key: r.key, muc: r.muc, goiY: r.goiY, nguon: r.nguon, quyetDinh: r.quyetDinh, noiDungSua: r.noiDungSua })) } : {}, f ? { fund: f.code } : {}));
      }
      if (k === '5') { const ev = H.of(t); Flow.setUiMany(window.EForms.MS13({ task: 5 }, H.h).write({ bocTach: ev.bocTach, hangMucThem: [] })); }
      if (k === '50') {
        const vals = BM03_KEYS.reduce((o, key) => { const val = String(C.h.t[key] || '').trim(); if (val) o[key] = val; return o; }, {});
        Flow.setUiMany(window.EForms.MS13({ task: 50 }, H.h).write(vals));
      }
      Flow.complete(t.id, k === '5' ? Flow.mainChoice(5) : null);
      done.push(k);
    }
    return done;
  }
  const pad2 = (k) => (String(k).length < 2 ? '0' + k : String(k));
  async function saveLap(mode) {
    const send = mode === 'send';
    const t = document.getElementById('kc-name'), ei = document.getElementById('kc-est');
    if (t) C.name = t.value;
    if (ei && !ei.disabled) C.est = vndToTy(ei.value);
    const x = Flow.findKdt(C.kdt), kd = C.kind === 'KDT', ed = C.edit, v = XF.v, h = C.h;
    const err = C.err = {};
    XF.err = {};
    if (!C.name.trim()) err.name = 'Bạn cần nhập Tên hồ sơ.';
    if (!ed && C.adj) { const g = Flow.kdtCases().find((c) => c.code === C.adj.of), b = g ? adjBlock(g) : 'Bạn cần chọn Hồ sơ cần điều chỉnh.'; if (b) err.adjOf = b; }
    else if (!ed) { const b = blockOf(x, C.kind); if (b) err.kind = b; }
    const s = kd && !ed && !err.kind ? luongOf(x) : null;
    if (s) {
      if (!s.ct) err.parent = 'Bạn cần chọn Hồ sơ chủ trương.';
      else if (estNum(C.est) == null) err.est = 'Bạn cần nhập Tổng mức vốn KĐT.';
      else if (s.err) err.est = s.err;
    }
    /* [Review 27/11 #139] Tổng mức vốn dự kiến của hồ sơ chủ trương = Σ Giá trị dự tính của bảng bóc tách (kế thừa KĐT). */
    const xest = costSum() != null ? costSum() : estNum(v.est);
    const pErr = periodErr(v);
    if (pErr) err.period = pErr;
    const ce = {};
    XF.cost.forEach((r) => {
      const n = estNum(r.value), q = estNum(r.qty), l = costLine(r.line), e = {};
      if (q == null) e.qty = 'Bạn cần nhập Số lượng đề xuất.';
      else if (Number.isNaN(q) || q <= 0) e.qty = 'Số lượng đề xuất không đúng định dạng.';
      if (n == null) e.val = 'Bạn cần nhập Giá trị dự tính.';
      else if (Number.isNaN(n) || n <= 0) e.val = 'Giá trị dự tính không đúng định dạng.';
      else if (l && n > l.value) e.val = `Vượt giá trị dự toán (${vndT(l.value)}).`;
      if (Object.keys(e).length) ce[r.id] = e;
    });
    if (Object.keys(ce).length) XF.err.cost = ce;
    if (send) {
      if (!v.nvs.length) err.nv = 'Khoản đầu tư chưa có Đề tài / dự án — bổ sung ở Chỉnh sửa khoản đầu tư.';
      else if (!XF.cost.length) err.cost0 = 'Khoản đầu tư chưa có dòng bóc tách — bổ sung ở Chỉnh sửa khoản đầu tư.';
      if (!kd && !v.field) err.field = 'Bạn cần chọn Lĩnh vực.';
      const re = {};
      h.rows.forEach((r) => { if (!r.role) re[r.id] = { role: 'Bạn cần chọn Vai trò thực hiện.' }; else if (!r.person) re[r.id] = { person: 'Bạn cần chọn Người thực hiện.' }; });
      if (Object.keys(re).length) err.rows = re;
      if (C.adj && !String(C.adj.reason || '').trim()) err.adjReason = 'Bạn cần nhập Lý do điều chỉnh.';
      /* T113 §4.2 T3: Tổng mức vốn sau điều chỉnh không nhỏ hơn Giá trị đã cam kết với Thầu / Hợp đồng. */
      const nt = kd ? estNum(C.est) : xest, th = C.adj ? thucHien(C.kdt) : null;
      if (th && th.committed > 0 && nt != null && !Number.isNaN(nt) && nt < th.committed) err.adjEst = `Tổng mức vốn sau điều chỉnh (${vndT(nt)}) nhỏ hơn Giá trị đã cam kết (${vndT(th.committed)}).`;
    }
    if (Object.keys(err).length || XF.err.cost) {
      rerender();
      const first = document.querySelector('[data-kdt-case-form] .vfield.invalid, [data-kdt-case-form] [aria-invalid="true"], [data-kdt-case-form] .msg, [data-kdt-case-form] .t-err');
      if (first) first.scrollIntoView({ block: 'center' });
      toast(send ? 'Chưa gửi được. Kiểm tra các trường báo lỗi.' : 'Chưa lưu được. Kiểm tra các trường báo lỗi.', 'warn');
      return;
    }
    let reason = '';
    if (s && s.lech) { reason = await askLech(s); if (reason == null) return; }
    /* Trường KĐT trên màn → cập nhật KĐT (như màn Lập ĐXMS ghi vào ĐXMS). */
    const patch = { nvs: v.nvs.slice(), start: v.start || '', end: v.end || '', period: periodText(v), secret: v.secret === 'Có', purpose: (v.purpose || '').trim(), legal: (v.legal || '').trim(),
      cost: XF.cost.map((r) => Object.assign({}, costLine(r.line), { line: r.line, nv: costLine(r.line).code, qty: estNum(r.qty), value: estNum(r.value), budget: costLine(r.line).value, pkg: pkgOf(r.pkg) })) };
    if (!kd) Object.assign(patch, { field: v.field, type: v.type, nature: v.nature, est: xest, tscd: v.tscd || null });
    Flow.updateKdt(C.kdt, patch);
    const name = C.name.trim();
    let code = ed ? ed.code : null;
    if (!ed) {
      if (kd) {
        try { code = Flow.createKdtCase(C.kdt, { kind: 'KDT', parent: s.ct.code, est: s.n, reason, name, adj: adjRec() || undefined }); } catch (er) { toast(`<b>Lỗi</b><br>${esc(er.message)}`, 'warn'); return; }
      } else code = Flow.createKdtCase(C.kdt, { kind: 'CT', name, adj: adjRec() || undefined });
    } else { Flow.state.name = name; if (C.adj && Flow.state.kdtAdj) Flow.state.kdtAdj = adjRec(); }
    const live = Flow.state.code === code;
    if (live) {
      if (!kd) { const k2 = Flow.findKdt(C.kdt); Flow.state.vars.factors = { field: k2.field, type: k2.type, nature: k2.nature, est: k2.est }; }
      Flow.state.members = Object.assign({}, Flow.state.members, membersOfRows(C.kind));
      const at = today(), files = h.docs.map((f) => f.name).concat(h.files.map((f) => f.name));
      const uploads = ((Flow.ui || {}).uploads || []).filter((f) => !f.lap).concat(files.map((n) => ({ name: n, at, lap: true })));
      Flow.setUiMany({ [SNAP_KEY[C.kind]]: snapLap(), uploads });
    }
    /* MS14 (GIẢ LẬP — chưa có luồng chạy được): hồ sơ tĩnh, mở Chi tiết hồ sơ. */
    if (!live) { C.edit = null; toast('Thêm mới thành công'); location.hash = '#/ho-so-kdt/' + encodeURIComponent(code); return; }
    if (!send) {
      const tok = Flow.tokensFor(Flow.state.persona).find((y) => LAP[C.kind].includes(String(y.task)));
      C.edit = tok ? { tok: tok.id, code } : null;
      toast(`<b>Thành công</b><br>${ed ? `Đã lưu nháp ${esc(code)}` : `Đã tạo ${esc(code)} và khởi tạo quy trình — Đã lưu nháp`}; tiếp tục ở việc ${esc(LAP_TITLE[C.kind][1])}.`);
      location.hash = tok ? '#/task/' + tok.id : '#/ho-so-kdt/' + encodeURIComponent(code);
      rerender();
      return;
    }
    submitLap(C.kind);
    C.edit = null;
    C.adj = null;
    const next = Flow.state.tokens.map((y) => `${pad2(y.task)} · ${Flow.taskName(y.task)}`).join('; ');
    toast(`<b>Thành công</b><br>Gửi thành công ${esc(code)}: xong bước ${kd ? '50' : '01–05'}${next ? `, chuyển ${esc(next)}` : ''}.`);
    const tok = Flow.tokensFor(Flow.state.persona)[0] || Flow.state.tokens[0];
    location.hash = tok ? '#/task/' + tok.id : '#/viec-cua-toi';
  }
  document.addEventListener('submit', (e) => { if (e.target.matches('[data-kdt-case-form]')) { e.preventDefault(); saveLap('send'); } });
  document.addEventListener('input', (e) => {
    const k = e.target.closest('[data-kt]');
    if (k && C.h) C.h.t[k.dataset.kt] = k.value;
  });
  const pickFile = (id) => { const f = document.getElementById(id); if (f) { f.value = ''; f.click(); } };
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t.closest || !t.closest('[data-kdt-case-form]') || !C.h) return;
    const h = C.h;
    if (t.closest('#kc-draft')) { e.preventDefault(); saveLap('draft'); return; }
    const ai = t.closest('[data-kc-ai]');
    if (ai) { e.preventDefault(); syncLap(); if (!h.ai) h.ai = {}; if (!h.aiF) h.aiF = {}; ({ chung: popChungK, legal: popLegalK })[ai.dataset.kcAi](); return; }
    if (t.closest('[data-kcm-add]')) { h.seq += 1; h.rows.push({ id: 'm' + h.seq, role: null, person: null }); rerender(); return; }
    const md = t.closest('[data-kcm-del]');
    if (md) { h.rows = h.rows.filter((r) => r.id !== md.dataset.kcmDel); rerender(); return; }
    if (t.closest('[data-kcb-up]')) { pickFile('kc-bfile'); return; }
    const bd = t.closest('[data-kcb-del]');
    if (bd) { h.files = h.files.filter((f) => String(f.id) !== bd.dataset.kcbDel); rerender(); return; }
    if (t.closest('[data-kcd-up]')) { pickFile('kc-dfile'); return; }
    const dd = t.closest('[data-kcd-del]');
    if (dd) { h.docs = h.docs.filter((f) => String(f.id) !== dd.dataset.kcdDel); rerender(); return; }
    if (t.closest('[data-kcd-tpl]')) {
      window.UI.vModal({ title: 'Chọn mẫu tài liệu', body: table([['Thao tác', 80, 'c'], ['Mã mẫu', 100], ['Tên mẫu', 360]], TPL[C.kind], ([c, n]) => `<td class="c">${iconBtn('download', 'Tải xuống', `data-dl="${esc(c)} ${esc(n)}.docx"`)}</td><td>${esc(c)}</td><td>${esc(n)}</td>`),
        actions: '<button type="button" class="vbtn secondary" data-close>Đóng</button>' });
    }
  });
  /* [T72 #82] rời ô số (tổng mức vốn, số lượng, giá trị dự tính) → định dạng lại; phát 'input' để ghi vào dữ liệu form như khi gõ. */
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!el.matches || !el.matches('[data-kc-cqty], [data-kc-cval], #k-est, #kc-est, #kc-xest') || !el.closest('[data-kdt-form], [data-kc-cost], .pg')) return;
    const isV = !el.matches('[data-kc-cqty]'), n = isV ? vndNum(el.value) : estNum(el.value);
    if (n == null || Number.isNaN(n)) return;
    const f = isV ? Math.round(n).toLocaleString('vi-VN') : numFmt(n);
    if (f !== el.value) { el.value = f; el.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  document.addEventListener('change', (e) => {
    const id = e.target.id, h = C.h;
    if (!h || !['kc-bfile', 'kc-dfile'].includes(id)) return;
    const fs = [...(e.target.files || [])];
    if (!fs.length) return;
    fs.forEach((f) => {
      h.seq += 1;
      if (id === 'kc-bfile') h.files.push({ id: h.seq, name: f.name, type: null, at: today() });
      if (id === 'kc-dfile') h.docs.push({ id: h.seq, name: f.name, at: today() });
    });
    rerender();
  });

  /* ---------- SCR-66 Thông báo chuyển luồng (cổng "Tổng mức vốn thực tế thuộc MS13?" = Không, P-53) ----------
     Hồ sơ MS13 kết thúc "Đã chuyển luồng", hồ sơ mới của cùng KĐT theo MS14 (luồng MS14 chưa dựng — bước hiện tại lấy từ sơ đồ MS14). */
  function moved(code) {
    // Theo: profile-management/profile-detail (card Thông tin chung + bảng) — source không có màn tương đương riêng
    const x = Flow.findKdt(code);
    if (!x) return notFound('Thông báo chuyển luồng');
    /* T45: chuyển luồng ở bước 10 – 12 là của hồ sơ chủ trương (kind CT). */
    const hs = meta(x).hs, old = hs.find((c) => c.st === 'moved' && (c.kind || 'CT') === 'CT') || hs.find((c) => c.st === 'moved');
    const info = {
      scr: 'SCR-66', name: 'Thông báo chuyển luồng MS14 / MS15', uc: 'UC-05-01 · WBS PH09 #176; PH02 #30 · UR-KDT-06', bpmn: 'Cổng "Tổng mức vốn thực tế thuộc MS13?" = Không → ô "MS14,15 – Chuyển xử lý" (MS13)',
      notes: [
        'Tổng mức vốn thực tế sau báo giá không thuộc ngưỡng MS13 của lĩnh vực: hồ sơ MS13 kết thúc ở trạng thái <b>Đã chuyển luồng</b>, hệ thống tạo <b>hồ sơ mới của cùng KĐT</b> theo nhóm đúng và liên kết hai hồ sơ (mặc định P-53, như 10b của ĐXMS).',
        'Đích của nhánh trong BPMN là ô chữ "MS14,15 – Chuyển xử lý", không phải sự kiện kết thúc (plan KĐT §1.2a mục 7). Dữ liệu căn cứ, danh mục, báo giá, kết quả xác nhận được sao chép sang hồ sơ mới.',
        'Luồng MS14 chưa dựng trên prototype (đợt 2): hồ sơ mới hiện bước đầu tiên theo sơ đồ MS14. Source không có màn tương đương — bố cục theo profile-detail (card Thông tin chung + bảng).',
      ],
      q: ['P-53'], src: 'profile-management/profile-detail (bố cục) · —',
    };
    const kvs = (k, v, cls) => kv(k, v, cls);
    if (!old) {
      return `<div class="pg">${head({ title: 'Thông báo chuyển luồng', back: href(code), lg: true, info })}
        <section class="vcard pad24"><div class="empty-t">Khoản đầu tư chưa có hồ sơ chuyển luồng.</div></section></div>`;
    }
    const nw = hs.find((c) => c.replaces === old.code) || hs.find((c) => c.code === old.replacedBy) || null;
    const live = old.live && Flow.state.kdt === code;
    const r = live ? Flow.kdtCheck() : null;
    const by = (n) => { const h = live && Flow.lastOf(n); return h ? `OK — ${esc(persona(h.who).name)}, ${Flow.dateOf(h.t)}` : null; };
    const th = r && r.ms13 ? `${catLabel('field', r.ms13.field)}: dưới ${vndT(r.ms13.to)}` : null;
    const to = nw ? nw.flow : 'MS14';
    return `<div class="pg">
      ${head({ title: 'Thông báo chuyển luồng', back: href(code), lg: true, info })}
      <section class="vcard pad24 gen"><h3>Hồ sơ đã chuyển luồng</h3>
        <div class="banner-bad">Tổng mức vốn thực tế ${old.total != null ? vndT(old.total) + ' ' : ''}không thuộc ngưỡng khoản đầu tư đơn giản (MS13). Hồ sơ ${esc(old.code)} đã kết thúc và chuyển xử lý theo ${esc(GROUP[to] || to)}.</div>
        <div class="ginfo c3">
        ${kvs('Mã hồ sơ', esc(old.code))}${kvs('Tên hồ sơ', esc(old.title || x.title), 'span2')}
        ${kvs('Mã KĐT', `<a class="link-red" href="#/${href(code)}">${esc(code)}</a>`)}${kvs('Lĩnh vực', esc(catLabel('field', x.field)))}${kvs('Trạng thái', badge(CASE_ST.moved[0], CASE_ST.moved[1]))}
        ${kvs('Tổng mức vốn thực tế (gồm VAT)', vndT(old.total))}${kvs('Ngưỡng MS13 áp dụng', th ? esc(th) : null)}${kvs('Mức độ KĐT', esc(GROUP[to] || to))}
        ${kvs('Xác nhận hình thành TSCĐ', by(11))}${kvs('Xác nhận 04 yếu tố', by(12))}${kvs('Ngày chuyển luồng', esc(old.updated))}</div></section>
      <section class="vcard"><h3>Hồ sơ mới</h3>
        ${table([['Mã hồ sơ', 150], ['Loại hồ sơ', 150], ['Mức độ KĐT', 220], ['Bước hiện tại', 300], ['Ngày tạo', 130], ['Trạng thái', 150, 'c']], nw ? [nw] : [], (c) => `<td>${caseLink(c.code)}</td><td>${esc(caseKind(c))}</td>
          <td>${esc(flowLabel(c))}</td><td>${clamp(stepName(c))}</td><td class="num">${esc(c.created)}</td><td class="c">${caseBadge(c)}</td>`)}</section></div>`;
  }

  /* Router: #/kdt, #/kdt/create, #/kdt/<mã>, #/kdt/<mã>/edit, #/kdt/<mã>/tao-ho-so, #/kdt/<mã>/chuyen-luong. enter() khi đổi route (form mở trống / nạp bản ghi). */
  function route(parts) {
    const [b, c] = parts;
    if (!b) return list();
    if (b === 'create') return form();
    const code = decodeURIComponent(b);
    if (c === 'edit') { const x = Flow.findKdt(code); return x && !canEdit(stOf(x)) ? detail(code) : form(); }
    if (c === 'tao-ho-so') return caseCreate(code);
    if (c === 'chuyen-luong') return moved(code);
    return detail(code);
  }
  function enter(parts) {
    const [b, c] = parts;
    if (b === 'create') resetForm('create');
    else if (b && c === 'edit') resetForm('edit', decodeURIComponent(b));
    else if (b && c === 'tao-ho-so') resetCase(decodeURIComponent(b));
  }

  /* T113: route màn Thêm mới điều chỉnh (đăng ký mở rộng, ưu tiên trước route danh sách hồ sơ của app.js). */
  (window.AppRoutes = window.AppRoutes || []).push({ id: 'kdt-dieu-chinh', match: (r) => /^ho-so-(ct|pd)-kdt\/dieu-chinh$/.test(r),
    active: (r) => (r.startsWith('ho-so-pd') ? 'ho-so-pd-kdt' : 'ho-so-ct-kdt'), render: (r) => adjScreen(r.startsWith('ho-so-pd') ? 'KDT' : 'CT') });

  window.Kdt = { adjCard, adjBlock, adjState, thucHien, effective, ADJ_KIND, vnd, vndT, KDT_ST, stOf, canEdit, canDel, catText: (k, code) => catLabel(k, code), CASE_ST, caseStKey, caseBadge, lapName, caseCreateFrom, enterFrom, isLap, lapScreen, nvText, nvLink, route, enter, meta, costView, stepName, KDT_STAGE, sentAt, reviewOf, ttOf, RV_TONE, unitsOf, creatorsOf, inDate, csv };
})();
