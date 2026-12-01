/* T29 S9 — Thẩm định CQCM bốn khu ở màn việc bước 19 / 20 MS01 (plan docs/dtms/prototype-T29-dxms-khao-sat-0411-chuan-bi.md v0.5 §3.10 S9;
   YC-DXMS-PROTO §5, §6). Card nằm trong khung my-task-detail (screens.js taskScreen), eForm BM-04 vẫn mở bằng dialog (D-24):
   khu 1 Hồ sơ thẩm định (xem trực tuyến Tờ trình, Checklist, bảng bóc tách, kết quả rà soát tồn kho), khu 2 Lịch sử ý kiến thẩm định theo lần
   (DTMS_CN_0159; CQCM khác chỉ thấy sự kiện và kết luận, không thấy nội dung — BR-DXMS-07-04, P-200), khu 3 Phiếu BM-04 theo mục (OK / Không OK,
   kết luận Đồng ý / Yêu cầu sửa — Q7, P-197), khu 4 là hàng nút của màn việc (Ghi lại = Lưu nháp eForm; Hủy thẩm định chờ DX-09). */
(function () {
  const D = window.D, Flow = window.Flow;
  const { esc, badge, persona, cqcmUnit, pad2, icon } = window.UI;
  const dash = '<span class="dash">-</span>';
  const clamp = (v) => (v ? `<span class="clamp">${esc(v)}</span>` : dash);
  const table = (cols, rows, cell) => `<div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th>${cols.map(([h, w, a]) => `<th class="${a || ''}" style="width:${w}px;min-width:${w}px">${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.length ? rows.map((r, i) => `<tr><td class="ord">${i + 1}</td>${cell(r)}</tr>`).join('') : `<tr><td class="vtable-empty" colspan="${cols.length + 1}"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</td></tr>`}</tbody></table></div>`;
  const TONE = { OK: 'success', 'Không OK': 'error', 'Đủ': 'success', 'Thiếu': 'warning', 'Không có': 'default' };
  const T = { tab: 'tt' };

  /* Màn việc nào có card: bước 19 / 20 của MS01 (không gồm KĐT, hợp đồng, Điều chỉnh MS02). */
  const applies = (tok) => !!tok && !!tok.cqcm && ['19', '20'].includes(String(tok.task)) && !Flow.state.kdt && !Flow.state.parent && !Flow.state.vars.adj;

  /* Phiếu theo mục: bước 19 lấy bản Ghi lại (nháp eForm) nếu có, không thì biến của form; bước 20 lấy phiếu chuyên viên đã lập. */
  function phieu(tok, v) {
    const draft = (Flow.ui.efDraft || {})[tok.id];
    const rows = (draft && draft.bm04Phieu) || v.bm04Phieu || [];
    return { draft: !!draft, rows: rows.map((r) => ({ muc: r.muc, danhGia: r.danhGia || 'OK', nhanXet: r.danhGia === 'OK' ? '' : r.nhanXet || '', huongDan: r.danhGia === 'OK' ? '' : r.huongDan || '' })) };
  }
  const ketLuan = (rows) => (rows.some((r) => r.danhGia !== 'OK') ? 'Yêu cầu sửa' : 'Đồng ý');

  /* Nội dung BM-04 của CQCM `c` ở lần `lan`: bản ghi lúc Xác nhận bước 19 (bm04Hist); tua nhanh không có bản ghi → lần 01 theo ý kiến mẫu,
     lần sau theo phiếu hiện hành (đã tính Tiếp thu / Bảo lưu). */
  function rowsAt(c, lan, nth) {
    const hs = (Flow.ui.bm04Hist || []).filter((x) => x.cqcm === c && x.lan === lan);
    if (hs.length) return (hs[Math.min(nth, hs.length - 1)] || hs[hs.length - 1]).rows;
    const src = lan === 1 ? D.bm04Sections.filter((s) => (D.opinions[c] || {})[s]).map((s) => Object.assign({ sec: s }, D.opinions[c][s])) : window.EVars.h.opinionsOf(c);
    return src.map((o) => ({ muc: o.sec, ok: !!o.ok, text: o.text || '' }));
  }

  /* Khu 2 — sự kiện theo lần thẩm định. Lần tăng khi TTMS Đồng ý danh sách CQCM (bước 17), hệ thống gửi yêu cầu (bước 18, BM-03). Nhãn cũ giữ cho bản chụp hồ sơ đã lưu. */
  function events(tok) {
    const me = tok.cqcm, out = [], seen = {};
    let lan = 0;
    Flow.state.history.forEach((h) => {
      const k = String(h.task);
      if (k === '17' && /^(Đồng ý|Danh sách đúng)/.test(h.action || '')) { lan += 1; out.push({ lan, t: h.t, who: h.who, title: 'TTMS xác nhận danh sách CQCM, hệ thống gửi yêu cầu thẩm định (BM-03)', tone: 'info' }); return; }
      if (!lan) return;
      if ((k === '19' || k === '20') && h.cqcm) {
        const own = h.cqcm === me, key = `${h.cqcm}:${lan}`;
        if (k === '19') {
          const nth = seen[key] = (seen[key] == null ? 0 : seen[key] + 1);
          const rows = rowsAt(h.cqcm, lan, nth), nok = rows.filter((r) => !r.ok);
          out.push({ lan, t: h.t, who: h.who, cqcm: h.cqcm, own, title: 'Chuyên viên hoàn thành phiếu BM-04, trình chỉ huy',
            concl: nok.length ? 'Yêu cầu sửa' : 'Đồng ý', nok: own ? nok : null, n: nok.length });
        } else {
          const ok = /^Đồng ý/.test(h.action || '');
          const rows = rowsAt(h.cqcm, lan, seen[key] || 0), n = rows.filter((r) => !r.ok).length;
          out.push({ lan, t: h.t, who: h.who, cqcm: h.cqcm, own, title: ok ? 'Chỉ huy CQCM đồng ý, trình ký BM-04' : 'Chỉ huy CQCM trả chuyên viên lập lại phiếu',
            concl: ok ? (n ? 'Yêu cầu sửa' : 'Đồng ý') : null, reason: own && !ok ? h.reason : null, n });
        }
        return;
      }
      const ev = { 26: 'Đơn vị đề xuất nhận kết quả BM-04, quyết định tiếp thu / bảo lưu', 28: 'Đơn vị đề xuất gửi giải trình (phụ lục 1 BM-02)', 27: 'Đơn vị đề xuất gửi hồ sơ hoàn chỉnh', 32: 'TTMS tổ chức họp thống nhất ý kiến' }[k];
      if (ev) out.push({ lan, t: h.t, who: h.who, title: ev, tone: 'default' });
    });
    return out;
  }

  const MK = { own: '#ee0033', other: '#5FE495', info: '#3B82F6', default: '#B0B3BA' };
  function timeline(tok) {
    const ev = events(tok), lans = [...new Set(ev.map((e) => e.lan))].sort((a, b) => b - a);
    if (!ev.length) return '<div class="empty-t">Chưa có ý kiến thẩm định.</div>';
    return lans.map((l) => `<div class="td-lan" data-td-lan="${l}"><div class="td-lan-h">Lần ${pad2(l)}${l === lans[0] ? ' ' + badge('Lần hiện tại', 'info') : ''}</div><ul class="vtl">${ev.filter((e) => e.lan === l).map((e) => {
      const mk = e.cqcm ? (e.own ? MK.own : MK.other) : MK[e.tone];
      return `<li data-td-ev="${e.cqcm || ''}"><span class="mk" style="border-color:${mk}"></span><div>
        <div class="top"><span class="ti">${esc(e.title)}${e.cqcm ? ` — <b>${esc(cqcmUnit(e.cqcm))}</b>${e.own ? ' (cơ quan mình)' : ''}` : ''}</span>${e.concl ? badge(e.concl + (e.n ? ` · ${e.n} mục Không OK` : ''), e.concl === 'Đồng ý' ? 'success' : 'error') : ''}</div>
        <div class="cap">${esc(persona(e.who).name)} - ${esc(Flow.dateOf(e.t))}</div>
        ${e.nok && e.nok.length ? `<ul class="plain td-nok">${e.nok.map((r) => `<li><b>${esc(r.muc)}:</b> ${esc(r.text)}</li>`).join('')}</ul>` : ''}
        ${e.reason ? `<div class="cap">Lý do: ${esc(e.reason)}</div>` : ''}
        ${e.cqcm && !e.own ? '<div class="cap">Nội dung phiếu của cơ quan khác không hiển thị (BR-DXMS-07-04).</div>' : ''}</div></li>`;
    }).join('')}</ul></div>`).join('');
  }

  /* Khu 1 — xem trực tuyến hồ sơ đang thẩm định, không tải tệp. */
  function hoSo(v) {
    const h = window.EVars.h, tt = h.tt(), d = window.EVars.doc(tt);
    const tabs = [['tt', `Tờ trình ${tt}`], ['cl', v.clName || h.clName()], ['bt', 'Bảng bóc tách'], ['rs', 'Kết quả rà soát tồn kho']];
    const tab = tabs.some(([k]) => k === T.tab) ? T.tab : 'tt';
    const body = {
      tt: () => (d ? `<div class="pdf-view td-view">${d.html}</div>` : '<div class="empty-t">Chưa có dự thảo tờ trình.</div>'),
      cl: () => table([['Nhóm', 160], ['Tài liệu', 280], ['Số / ký hiệu', 180], ['Yêu cầu', 100, 'c'], ['Tình trạng', 110, 'c']], v.checklist || [],
        (r) => `<td>${clamp(r.nhom)}</td><td>${clamp(r.muc)}</td><td>${clamp(r.so)}</td><td class="c">${esc(r.yeuCau || '')}</td><td class="c">${badge(r.tinhTrang, TONE[r.tinhTrang] || 'default')}</td>`),
      bt: () => `${(v.duToanChon || []).length ? `<div class="cap mb8">Dòng dự toán đề tài / dự án đã bóc tách khi tạo luồng (S8)</div>${table([['Loại chi phí', 180], ['Khoản mục', 260], ['ĐVT', 80], ['Số lượng', 90, 'num'], ['Giá trị dự tính (tỷ)', 130, 'num']], v.duToanChon,
        (r) => `<td>${clamp(r.loai)}</td><td>${clamp(r.khoanMuc)}</td><td>${esc(r.dvt)}</td><td class="num">${esc(r.sl)}</td><td class="num">${esc(r.giaTri)}</td>`)}<div class="cap mb8 mt16">Danh mục hàng hoá đề xuất</div>` : ''}
        ${table([['Hàng hoá', 300], ['ĐVT', 80], ['Nhóm', 90], ['Còn lại sau trừ lùi', 140, 'num'], ['Số lượng đề xuất', 130, 'num']], v.bocTach || [],
          (r) => `<td>${clamp(r.name)}</td><td>${esc(r.uom || '')}</td><td>${esc(r.nhom)}</td><td class="num">${esc(r.remainText)}</td><td class="num">${esc(r.prop)}</td>`)}`,
      rs: () => table([['Hàng hoá', 300], ['Số lượng đề xuất', 130, 'num'], ['Tồn khả dụng', 120, 'num'], ['Lấy từ kho', 110, 'num'], ['Cần mua', 100, 'num']], v.ruaSoatKho || [],
        (r) => `<td>${clamp(r.name)}</td><td class="num">${esc(r.prop)}</td><td class="num">${esc(r.avail)}</td><td class="num">${esc(r.fromStock)}</td><td class="num">${esc(Math.max(0, (Number(r.prop) || 0) - (Number(r.fromStock) || 0)))}</td>`),
    };
    return `<nav class="tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" class="tab ${tab === k ? 'on' : ''}" role="tab" aria-selected="${tab === k}" data-td-tab="${k}">${esc(l)}</button>`).join('')}</nav>
      <div data-td-body="${tab}">${body[tab]()}</div>`;
  }

  /* Khu 3 — phiếu BM-04 theo mục của cơ quan đang xử lý. */
  function phieuCard(tok, v) {
    const p = phieu(tok, v), kl = ketLuan(p.rows), step19 = String(tok.task) === '19';
    const st = step19 ? (p.draft ? badge('Đã ghi lại · Đang thẩm định', 'warning') : badge('Đang thẩm định', 'info')) : badge('Chờ chỉ huy CQCM', 'info');
    return `<div class="vcard-h"><h4>Phiếu nhận xét BM-04 — ${esc(v.cqcmTen || cqcmUnit(tok.cqcm))} · Lần ${esc(v.lan || pad2(1))}</h4><div class="row">${st}<span data-td-kl>${badge('Kết luận: ' + kl, kl === 'Đồng ý' ? 'success' : 'error')}</span></div></div>
      ${table([['Mục BM-01', 180], ['Đánh giá', 110, 'c'], ['Nội dung nhận xét', 260], ['Hướng dẫn sửa', 200]], p.rows,
        (r) => `<td>${esc(r.muc)}</td><td class="c">${badge(r.danhGia, TONE[r.danhGia] || 'default')}</td><td>${clamp(r.nhanXet)}</td><td>${clamp(r.huongDan)}</td>`)}
      <div class="cap mt8">${step19 ? 'Nhập, sửa phiếu bằng nút <b>Ghi lại</b> (lưu tạm, hồ sơ giữ Đang thẩm định) hoặc <b>Hoàn thành phiếu, trình chỉ huy</b>. Kết luận Đồng ý khi mọi mục OK; có mục Không OK thì kết luận Yêu cầu sửa, bắt buộc nhập nội dung.'
        : 'Chỉ huy CQCM xem phiếu chuyên viên đã lập: Đồng ý thì trình ký BM-04 với kết luận trên; Không đồng ý thì trả chuyên viên lập lại.'}</div>`;
  }

  function card(tok) {
    if (appliesK(tok)) return cardK(tok);
    if (!applies(tok)) return '';
    const v = window.EVars.of(tok);
    return `<section class="vcard pad24" data-td-card><h3>Thẩm định của cơ quan chuyên môn</h3>
      <div class="td-zone" data-td-zone="1"><h4>Hồ sơ thẩm định</h4>${hoSo(v)}</div>
      <div class="td-zone" data-td-zone="2"><h4>Lịch sử ý kiến thẩm định</h4>${timeline(tok)}</div>
      <div class="td-zone" data-td-zone="3">${phieuCard(tok, v)}</div></section>`;
  }

  /* Khu 4 — nút Ghi lại (bước 19, chuyên viên CQCM): mở eForm BM-04 chỉ có Hủy / Ghi lại. */
  const ghiLaiBtn = (tok, mine) => (mine && ((applies(tok) && String(tok.task) === '19') || appliesK(tok)) ? `<button type="button" class="vbtn secondary" data-td-save="${esc(tok.id)}">Ghi lại</button>` : '');

  const notes = () => ['Thẩm định bốn khu (T29 S9, YC-DXMS-PROTO §5): Hồ sơ thẩm định xem trực tuyến, Lịch sử ý kiến theo lần, Phiếu BM-04 theo mục, hàng nút. Phiếu vẫn nhập bằng eForm mở dialog (D-24).',
    'Đồng ý / Yêu cầu sửa là <b>kết luận</b> của phiếu BM-04 (mọi mục OK → Đồng ý; có mục Không OK → Yêu cầu sửa), không phải nút chuyển hồ sơ về ĐVĐX: hồ sơ về ĐV sau khi đủ BM-04 ở bước 23–25 theo BPMN (Q7, P-197).',
    'Lịch sử ý kiến: cơ quan mình thấy đủ nội dung các lần; cơ quan khác chỉ thấy sự kiện và kết luận (BR-DXMS-07-04, comment #14). YC-DXMS-PROTO §5 ghi "toàn bộ cây góp ý của các CQCM khác" → P-200.',
    'Nút <b>Hủy thẩm định</b> (YC §6) chưa dựng: BPMN MS01 không có nhánh này, đã đề xuất DX-09 (chờ BA).',
    'Xem trực tuyến tệp .docx cần dịch vụ chuyển PDF — cần dev riêng (như Văn bản đầu ra). Khu 1, 2 là card cấu hình của my-task-detail; khu 3 đọc biến eForm BM-04.'];
  /* ---------- T31 B4 (K5) — KĐT MS13: bước 27 / 29 / 46 / 55 (plan docs/dtms/prototype-T31-kdt-ia-chuan-bi.md §K5; SRS-KDT BR-KDT-08-04…06).
     Bước 27 Thẩm định nội dung hồ sơ và 46 / 55 Thẩm định, hoàn chỉnh hồ sơ của CQCM chủ trì (TTMS) thấy toàn bộ; bước 29 CQCM phối hợp chỉ thấy
     kết quả của cơ quan mình — dòng cơ quan khác chỉ có tên, trạng thái, ngày gửi (BR-KDT-08-06; khác ĐXMS: không hiện kết luận). Kết quả của
     CQCM chủ trì, họp, kết luận Thủ trưởng hiện cho mọi người. Bước 67 (Ban Tập đoàn) không áp; MS14 chưa chạy luồng (D-18) → TODO. */
  const K_TASKS = ['27', '29', '46', '55'];
  const K_DOC = { GOP: 'BM-00', CT: 'BM-01', KDT: 'BM-03' };
  const NEED_FIX = 'Cần sửa đổi, giải trình';
  const appliesK = (tok) => !!tok && !!Flow.state.kdt && !Flow.state.parent && K_TASKS.includes(String(tok.task));
  const unitK = (id) => (id === 'TTMS' ? 'TTMS (CQCM chủ trì)' : cqcmUnit(id));
  const klBadge = (fix) => badge(fix ? NEED_FIX : 'Đạt', fix ? 'error' : 'success');

  /* Kết quả của đơn vị `id` ở lượt `i` (0-based) của vòng `td`: bản ghi lúc Hoàn thành (eForm, kdtTdHist); tua nhanh → ý kiến mẫu D.kdtReview. */
  function resultK(td, i, id, nth) {
    const hs = (Flow.ui.kdtTdHist || []).filter((x) => x.td === td && x.luot === i && x.id === id);
    if (hs.length) return hs[Math.min(nth || 0, hs.length - 1)];
    const r = D.kdtReview(td, i)[id] || {}, fix = D.kdtFix(td, i, id, Flow.ui);
    return { fix, rows: (r.items || []).map((x) => ({ muc: x[0], text: x[1], guide: x[2] || '' })) };
  }

  /* Khu 2 — sự kiện theo vòng (BM-00 / BM-01 / BM-03) và lượt kiểm tra (mỗi lần tới bước 27 mở một lượt, BR-KDT-08-01). */
  function eventsK(tok) {
    const lead = String(tok.task) !== '29', me = tok.cqcm, out = [], luot = {}, seen = {};
    Flow.state.history.forEach((h) => {
      if (!h.who || h.system) return;
      const k = String(h.task), td = h.td || 'GOP';
      if (k === '27') luot[td] = (luot[td] || 0) + 1;
      const n = luot[td];
      if (!n) return;
      const base = { td, i: n - 1, t: h.t, who: h.who };
      if (k === '27' || k === '29') {
        const id = k === '27' ? 'TTMS' : h.cqcm, key = `${td}:${n}:${id}`;
        const nth = seen[key] = (seen[key] == null ? 0 : seen[key] + 1);
        const r = resultK(td, n - 1, id, nth), see = id === 'TTMS' || lead || id === me;
        out.push(Object.assign(base, { id, own: id === me || (lead && id === 'TTMS'), see,
          title: id === 'TTMS' ? 'CQCM chủ trì hoàn thành thẩm định nội dung hồ sơ' : 'Gửi ý kiến thẩm định',
          fix: see ? r.fix : null, rows: see ? r.rows : null }));
        return;
      }
      const t = { 31: /^Bổ sung/.test(h.action || '') ? 'Đơn vị đề xuất bổ sung hồ sơ theo ý kiến' : 'Đơn vị đề xuất giải trình, bảo lưu ý kiến',
        32: `CQCM chủ trì tổ chức họp — ${h.action || ''}`, 34: 'Chuyên quản đơn vị đề xuất xác nhận nội dung điều chỉnh sau họp',
        35: 'Chỉ huy đơn vị đề xuất xác nhận, cho phép cập nhật hồ sơ', 36: 'Đơn vị đề xuất cập nhật hồ sơ, gửi thẩm định lại',
        37: 'CQCM chủ trì báo cáo Thủ trưởng nội dung chưa thống nhất', 38: `Thủ trưởng ${(h.action || '').toLowerCase()}`,
        46: 'CQCM chủ trì hoàn thành thẩm định, hoàn chỉnh hồ sơ chủ trương', 55: 'CQCM chủ trì hoàn thành thẩm định, hoàn chỉnh hồ sơ KĐT' }[k];
      if (t) out.push(Object.assign(base, { title: t, reason: ['32', '38'].includes(k) ? h.reason : null }));
    });
    /* Việc đang mở của lượt hiện tại: bước 27 mở lượt mới (chưa có kết quả); CQCM phối hợp chưa gửi ý kiến — chỉ trạng thái. */
    const td = Flow.state.vars.td || 'GOP', done = luot[td] || 0;
    Flow.state.tokens.filter((t) => String(t.task) === '27' || (String(t.task) === '29' && t.cqcm)).forEach((t) => {
      const id = String(t.task) === '27' ? 'TTMS' : t.cqcm;
      out.push({ td, i: id === 'TTMS' ? done : Math.max(0, done - 1), t: t.since, who: t.who, id, own: id === me || (lead && id === 'TTMS'), see: false, pending: true, title: 'Đang thẩm định' });
    });
    return out;
  }

  function timelineK(tok) {
    const ev = eventsK(tok);
    if (!ev.length) return '<div class="empty-t">Chưa có ý kiến thẩm định.</div>';
    const order = ['GOP', 'CT', 'KDT'], keys = [];
    ev.forEach((e) => { const k = `${e.td}-${e.i + 1}`; if (!keys.includes(k)) keys.push(k); });
    keys.sort((a, b) => { const [ta, la] = a.split('-'), [tb, lb] = b.split('-'); return order.indexOf(tb) - order.indexOf(ta) || lb - la; });
    return keys.map((key, gi) => {
      const [td, l] = key.split('-');
      return `<div class="td-lan" data-td-lan="${key}"><div class="td-lan-h">Vòng ${esc(K_DOC[td])} · Lượt ${pad2(Number(l))}${gi === 0 ? ' ' + badge('Lượt hiện tại', 'info') : ''}</div><ul class="vtl">${ev.filter((e) => `${e.td}-${e.i + 1}` === key).map((e) => {
        const mk = e.id ? (e.own ? MK.own : e.id === 'TTMS' ? MK.info : MK.other) : MK.default;
        const unit = e.id ? ` — <b>${esc(unitK(e.id))}</b>${e.own ? ' (cơ quan mình)' : ''}` : '';
        const st = e.pending ? badge('Đang xử lý', 'warning') : e.fix != null ? klBadge(e.fix) + (e.fix && e.rows ? ` ${badge(`${e.rows.length} ý kiến`, 'default')}` : '') : e.id ? badge('Đã gửi', 'default') : '';
        return `<li data-td-ev="${e.id || ''}"><span class="mk" style="border-color:${mk}"></span><div>
          <div class="top"><span class="ti">${esc(e.title)}${unit}</span><span>${st}</span></div>
          <div class="cap">${esc(persona(e.who).name)} - ${esc(Flow.dateOf(e.t))}</div>
          ${e.rows && e.rows.length ? `<ul class="plain td-nok">${e.rows.map((r) => `<li><b>${esc(r.muc)}:</b> ${esc(r.text)}${r.guide ? ` <span class="cap">— Hướng dẫn: ${esc(r.guide)}</span>` : ''}</li>`).join('')}</ul>` : ''}
          ${e.reason ? `<div class="cap">Nội dung: ${esc(e.reason)}</div>` : ''}
          ${e.id && !e.see && !e.pending ? '<div class="cap">Kết luận, nội dung ý kiến của cơ quan khác không hiển thị (BR-KDT-08-06).</div>' : ''}</div></li>`;
      }).join('')}</ul></div>`;
    }).join('');
  }

  /* Khu 1 — hồ sơ của vòng đang thẩm định, xem trực tuyến. */
  function hoSoK(v) {
    const td = Flow.state.vars.td || 'GOP', code = K_DOC[td], d = window.EVars.doc(code);
    const cls = td === 'GOP' ? [['Checklist 01', v.checklist01], ['Checklist 02', v.checklist02]] : [[td === 'CT' ? 'Checklist 01' : 'Checklist 02', td === 'CT' ? v.checklist01 : v.checklist02]];
    const tabs = [['tt', `${code} ${d ? d.name : ''}`]].concat(td === 'KDT' ? [['pl', 'Phụ lục thuyết minh']] : [], [['cl', cls.map((c) => c[0]).join(', ')], ['hm', 'Bảng hạng mục'], ['rs', 'Kết quả rà soát tồn kho']]);
    const tab = tabs.some(([k]) => k === T.tab) ? T.tab : 'tt';
    const view = (x) => (x ? `<div class="pdf-view td-view">${x.html}</div>` : '<div class="empty-t">Chưa có văn bản.</div>');
    const body = {
      tt: () => view(d),
      pl: () => view(window.EVars.doc('PL-TM')),
      cl: () => cls.map(([n, rows]) => `${cls.length > 1 ? `<div class="cap mb8">${esc(n)}</div>` : ''}${table([['TT', 60], ['Tài liệu', 320], ['Số / ký hiệu', 180], ['Yêu cầu', 100, 'c'], ['Tình trạng', 110, 'c']],
        (rows || []).filter((r) => !r.header), (r) => `<td>${esc(r.tt)}</td><td>${clamp(r.muc)}</td><td>${clamp(r.so)}</td><td class="c">${esc(r.yeuCau || '')}</td><td class="c">${badge(r.tinhTrang, TONE[r.tinhTrang] || 'default')}</td>`)}`).join('<div class="mt16"></div>'),
      hm: () => `${(v.duToanChon || []).length ? `<div class="cap mb8">Dòng dự toán đề tài / dự án đã bóc tách khi tạo KĐT</div>${table([['Loại chi phí', 180], ['Khoản mục', 260], ['ĐVT', 80], ['Số lượng', 90, 'num'], ['Giá trị dự tính (tỷ)', 130, 'num']], v.duToanChon,
        (r) => `<td>${clamp(r.loai)}</td><td>${clamp(r.khoanMuc)}</td><td>${esc(r.dvt)}</td><td class="num">${esc(r.sl)}</td><td class="num">${esc(r.giaTri)}</td>`)}<div class="cap mb8 mt16">Danh mục hạng mục đầu tư</div>` : ''}
        ${table([['Hạng mục', 300], ['Số lượng', 120, 'num'], ['Đơn giá (tỷ)', 110, 'num'], ['Thành tiền (tỷ)', 120, 'num'], ['Loại chi phí', 140]], v.phuLucDanhMuc || [],
          (r) => `<td>${clamp(r.hang)}</td><td class="num">${esc(r.sl)}</td><td class="num">${esc(r.donGia)}</td><td class="num">${esc(r.thanhTien)}</td><td>${clamp(r.loai)}</td>`)}`,
      rs: () => table([['Hàng hoá', 300], ['Số lượng đề xuất', 130, 'num'], ['Tồn khả dụng', 120, 'num'], ['Lấy từ kho', 110, 'num'], ['Cần mua', 100, 'num']], v.ruaSoatKho || [],
        (r) => `<td>${clamp(r.name)}</td><td class="num">${esc(r.prop)}</td><td class="num">${esc(r.avail)}</td><td class="num">${esc(r.fromStock)}</td><td class="num">${esc(Math.max(0, (Number(r.prop) || 0) - (Number(r.fromStock) || 0)))}</td>`),
    };
    return `<nav class="tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" class="tab ${tab === k ? 'on' : ''}" role="tab" aria-selected="${tab === k}" data-td-tab="${k}">${esc(l)}</button>`).join('')}</nav>
      <div data-td-body="${tab}">${body[tab]()}</div>`;
  }

  /* Khu 3 — kết quả của người đang xử lý: 27 theo nội dung thẩm định (Đạt / Không đạt), 29 phiếu nhận xét, 46 / 55 tổng hợp kết quả vòng. */
  function ketQuaK(tok, v) {
    const k = String(tok.task), draft = (Flow.ui.efDraft || {})[tok.id], td = Flow.state.vars.td || 'GOP';
    const st = draft ? badge('Đã ghi lại · Đang thẩm định', 'warning') : badge('Đang thẩm định', 'info');
    const head = (title, kl) => `<div class="vcard-h"><h4>${title}</h4><div class="row">${st}${kl != null ? `<span data-td-kl>${badge('Kết luận: ' + (kl ? NEED_FIX : 'Đạt'), kl ? 'error' : 'success')}</span>` : ''}</div></div>`;
    const lv = `Vòng ${esc(K_DOC[td])} · Lượt ${esc(v.luot || pad2(1))}`;
    if (k === '27') {
      const rows = (draft && draft.thamDinh) || v.thamDinh || [], bad = rows.filter((r) => r.danhGia === 'Không đạt'), cs = Flow.cqcmSel();
      return `${head(`Kết quả thẩm định nội dung — ${esc(unitK('TTMS'))} · ${lv}`, !!bad.length)}
        ${table([['Nội dung thẩm định', 220], ['Đánh giá', 110, 'c'], ['Nội dung nhận xét', 260], ['Hướng dẫn sửa', 200]], rows,
          (r) => `<td>${esc(r.noiDung)}</td><td class="c">${badge(r.danhGia, r.danhGia === 'Đạt' ? 'success' : 'error')}</td><td>${r.danhGia === 'Đạt' ? dash : clamp(r.nhanXet)}</td><td>${r.danhGia === 'Đạt' ? dash : clamp(r.huongDan)}</td>`)}
        <div class="cap mt8">Lấy ý kiến CQCM phối hợp: <b>${cs.length ? `Có — ${esc(cs.map(cqcmUnit).join('; '))}` : 'Không'}</b>. Nhập, sửa kết quả bằng nút <b>Ghi lại</b> (lưu tạm, hồ sơ giữ Đang thẩm định) hoặc <b>Hoàn thành thẩm định</b>. Kết luận do hệ thống tính: Đạt khi mọi nội dung Đạt; có nội dung Không đạt thì Cần sửa đổi, giải trình, bắt buộc nhập nội dung nhận xét.</div>`;
    }
    if (k === '29') {
      const rows = (draft && draft.phieuNhanXet) || v.phieuNhanXet || [], kl = (draft && draft.ketLuanTd) || v.ketLuanTd;
      return `${head(`Phiếu nhận xét ${esc(window.EVars.h.stg().cq)} — ${esc(v.cqcmTen || cqcmUnit(tok.cqcm))} · ${lv}`, kl === NEED_FIX)}
        ${table([['Nội dung thẩm định', 200], ['Nội dung nhận xét', 300], ['Hướng dẫn sửa', 220]], rows,
          (r) => `<td>${esc(r.muc)}</td><td>${clamp(r.nhanXet)}</td><td>${clamp(r.huongDan)}</td>`)}
        <div class="cap mt8">Phiếu riêng của cơ quan mình — cơ quan phối hợp khác không xem được. Nhập, sửa bằng nút <b>Ghi lại</b> hoặc <b>Gửi ý kiến thẩm định</b>; Kết luận Cần sửa đổi, giải trình phải có ít nhất một ý kiến.</div>`;
    }
    /* 46 / 55: mọi lượt của vòng (CQCM chủ trì thấy toàn bộ). */
    const n = Flow.tdRound(), ids = ['TTMS'].concat(Flow.cqcmSel()), rows = [];
    for (let i = 0; i < n; i += 1) ids.forEach((id) => { const r = resultK(td, i, id); rows.push({ luot: pad2(i + 1), id, fix: r.fix, n: r.fix ? r.rows.length : 0 }); });
    const hc = draft ? draft.hoanChinhTd : v.hoanChinhTd;
    return `${head(`Tổng hợp kết quả thẩm định — Vòng ${esc(K_DOC[td])} · ${n} lượt`, false)}
      ${table([['Lượt', 70, 'c'], ['Đơn vị', 260], ['Kết luận', 200, 'c'], ['Số ý kiến cần sửa', 140, 'num']], rows,
        (r) => `<td class="c">${r.luot}</td><td>${esc(unitK(r.id))}</td><td class="c">${klBadge(r.fix)}</td><td class="num">${r.n || dash}</td>`)}
      <div class="cap mt8" data-td-hc>Nội dung hoàn chỉnh hồ sơ sau thẩm định: ${hc ? `<b>${esc(hc)}</b>` : 'chưa nhập'}. Lượt cuối các cơ quan đều Đạt — nội dung đã thống nhất. Nhập bằng nút <b>Ghi lại</b> hoặc <b>${k === '46' ? 'Hoàn thành thẩm định chủ trương' : 'Hoàn thành thẩm định KĐT'}</b>.</div>`;
  }

  function cardK(tok) {
    const v = window.EVars.of(tok);
    return `<section class="vcard pad24" data-td-card="kdt"><h3>Thẩm định của cơ quan chuyên môn</h3>
      <div class="td-zone" data-td-zone="1"><h4>Hồ sơ thẩm định</h4>${hoSoK(v)}</div>
      <div class="td-zone" data-td-zone="2"><h4>Lịch sử ý kiến thẩm định</h4>${timelineK(tok)}</div>
      <div class="td-zone" data-td-zone="3">${ketQuaK(tok, v)}</div></section>`;
  }

  const notesK = () => ['Thẩm định bốn khu cho KĐT (T31 B4, IA-DXMS dòng 19–22 và Luồng thao tác bước 5): áp bước 27, 29, 46, 55 của MS13; bước 67 (Ban chuyên môn Tập đoàn) không áp vì người thẩm định ở Tập đoàn. MS14 chưa chạy luồng trên prototype (D-18) — TODO khi dựng MS14 (bước 20, 23).',
    'Khu 3 giữ chữ SRS-KDT: bước 27 đánh giá <b>Đạt / Không đạt</b> từng nội dung thẩm định, kết luận hệ thống tính (BR-KDT-08-04); bước 29 kết luận Đạt / Cần sửa đổi, giải trình (BR-KDT-08-05). ĐXMS dùng OK / Không OK, Đồng ý / Yêu cầu sửa.',
    'Lịch sử theo vòng (BM-00 / BM-01 / BM-03) và lượt kiểm tra (BR-KDT-08-01). CQCM phối hợp chỉ thấy kết quả của cơ quan mình; dòng cơ quan khác chỉ có tên, trạng thái, ngày gửi, không có kết luận (BR-KDT-08-06 — chặt hơn P-200 của ĐXMS). Kết quả CQCM chủ trì, họp, kết luận Thủ trưởng hiện cho mọi người.',
    'Khu 4: <b>Ghi lại</b> = Lưu nháp eForm (hồ sơ giữ Đang thẩm định); nút chuyển bước giữ nhãn BPMN. <b>Hủy thẩm định</b> không có trong BPMN MS13 / MS14 — DX-09 mở rộng sang KĐT, chưa dựng.',
    'Hành động IA dòng 22 với KĐT: Cập nhật và giải trình = bước 31; Xem nội dung = Chi tiết hồ sơ KĐT; Lưu TTr đã ký = khối ký chung; Tạm dừng = Chỉ đạo dừng (bước 38); Cập nhật người xem chưa dựng (P-189). Xem .docx trực tuyến cần dịch vụ chuyển PDF (dev riêng).'];

  document.addEventListener('click', async (e) => {
    const tb = e.target.closest('[data-td-tab]');
    if (tb) { T.tab = tb.dataset.tdTab; window.App.render(); return; }
    const sv = e.target.closest('[data-td-save]');
    if (sv) {
      const tok = Flow.token(sv.dataset.tdSave);
      if (tok) await window.TaskForms.run(tok, null, { draftOnly: true });
    }
  });

  /* ---------- Tab Thẩm định ở Chi tiết ĐXMS (MS01, MS02 điều chỉnh — cùng số bước 17–23, 27, 35–37) ----------
     Theo: task-create (mode detail) + app-tabs; bảng vht-table nhóm theo lần như p-accordion. Mỗi lần một nhóm: lần thẩm định mở khi TTMS Đồng ý
     danh sách CQCM (17 → 18 gửi BM-03); lần kiểm tra lại mở khi ĐVĐX gửi hồ sơ hoàn chỉnh (27 → 35–36). Mỗi dòng một CQCM: trạng thái xử lý theo
     việc đang mở (19 / 20 / 35 / 36) hoặc bước 22 đã trình ký BM-04; kết luận theo phiếu BM-04 (mọi mục OK → Đồng ý). CQCM không được gửi lại ở lần
     sau vẫn có dòng, giữ kết quả lần gần nhất (người dùng 01/12). Ai thấy gì: TTMS / quản trị thấy hết; CQCM thấy đủ phần của mình, phần CQCM khác chỉ
     trạng thái + kết luận khi đã ký (BR-DXMS-07-04); ĐVĐX thấy kết luận, phiếu, nội dung khi BM-04 đã ký. */
  const ST_TONE = { 'Đang thẩm định': 'info', 'Đang kiểm tra lại': 'info', 'Chờ chỉ huy duyệt': 'warning', 'Chờ xác nhận ký': 'warning', 'Đang trình ký': 'warning',
    'Đã ký': 'success', 'Hoàn thành': 'success', 'Đã hủy': 'default', 'Không gửi lại': 'default' };
  const SIGNED = ['Đã ký', 'Hoàn thành'];
  /* Icon Xem (pi-eye của PrimeIcons trong source), cùng nét với bộ icon 20px của ui.js. */
  const EYE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5"/></svg>';
  const LAN_NAME = { TD: 'Thẩm định hồ sơ', KT: 'Kiểm tra lại hồ sơ hoàn chỉnh' };
  const V = { code: null, cq: null, st: null, closed: null, open: new Set() };
  const is = (h, k) => String(h.task) === k;
  const fmtDays = (n) => (n == null ? null : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 1 }));
  const nlvOf = (ks) => ks.reduce((s, k) => s + ((Flow.def()[k] || {}).nlv || 0), 0);

  function viewer() {
    const pid = Flow.state.persona, p = persona(pid) || {};
    const own = (D.cqcm.find((c) => [c.doer, c.signer].concat(c.doers || []).includes(pid)) || {}).id || null;
    return { all: D.allAccess(pid) || /^R-TTMS/.test(p.urd || ''), own };
  }

  /* Hồ sơ đang chạy luồng: dựng lần từ Lịch sử xử lý + việc đang mở (cùng nguồn card Lịch sử ý kiến thẩm định ở màn việc). */
  function liveLans() {
    const S = Flow.state, lans = [];
    let cur = null, td = 0;
    S.history.forEach((h) => {
      if (is(h, '17') && h.who && /^(Đồng ý|Danh sách đúng)/.test(h.action || '')) { td += 1; lans.push(cur = { kind: 'TD', td, t: h.t, ev: {} }); return; }
      if (is(h, '27') && h.who) { lans.push(cur = { kind: 'KT', t: h.t, ev: {} }); return; }
      if (cur && h.cqcm && ['19', '20', '22', '35', '36'].includes(String(h.task))) (cur.ev[h.cqcm] = cur.ev[h.cqcm] || []).push(h);
    });
    const open = {};
    S.tokens.forEach((t) => { if (t.cqcm && ['19', '20', '35', '36'].includes(String(t.task))) open[t.cqcm] = t; });
    return lans.map((L, i) => {
      const lastLan = i === lans.length - 1, n = i + 1;
      /* Lượt kiểm tra lại có CQCM Chưa đạt: việc của CQCM khác bị hủy (cancelGroup) — vẫn có dòng Đã hủy. */
      const cut = L.kind === 'KT' && Object.values(L.ev).some((es) => es.some((h) => is(h, '35') && /^Chưa đạt/.test(h.action || '')));
      const ids = [...new Set(Object.keys(L.ev).concat(lastLan ? Object.keys(open) : [], cut ? Flow.cqcmSel() : []))];
      const limit = nlvOf(L.kind === 'TD' ? ['19', '20'] : ['35', '36']);
      const rows = D.cqcm.filter((c) => ids.includes(c.id)).map(({ id }) => {
        const es = L.ev[id] || [], tok = lastLan ? open[id] : null, last = (k) => es.filter((h) => is(h, k)).pop();
        const r = { cqcm: id, nok: null, back: es.filter((h) => is(h, '20') && !/^Đồng ý/.test(h.action || '') && h.reason).map((h) => h.reason) };
        let t1 = null;
        if (L.kind === 'TD') {
          const h19 = last('19'), h22 = last('22'), ok20 = es.filter((h) => is(h, '20') && /^Đồng ý/.test(h.action || '')).pop();
          r.who = (h19 && h19.who) || (tok && tok.who) || Flow.cqcmDoer(id);
          if (tok) r.st = is(tok, '19') ? 'Đang thẩm định' : 'Chờ chỉ huy duyệt';
          else if (h22) { r.st = 'Đã ký'; t1 = h22.t; } else if (ok20) { r.st = 'Đang trình ký'; t1 = ok20.t; } else r.st = 'Đã hủy';
          if (h19 && !(tok && is(tok, '19'))) {
            const nok = rowsAt(id, L.td, es.filter((h) => is(h, '19')).length - 1).filter((x) => !x.ok);
            Object.assign(r, { kl: nok.length ? 'Yêu cầu sửa' : 'Đồng ý', nok: nok.map((x) => ({ muc: x.muc, text: x.text })) });
          }
          if (r.st === 'Đã ký') r.file = `BM-04 Phiếu nhận xét thẩm định — ${cqcmUnit(id)} — Lần ${pad2(n)}.pdf`;
        } else {
          const h35 = last('35'), h36 = last('36');
          r.who = (h35 && h35.who) || (tok && tok.who) || Flow.cqcmDoer(id);
          if (tok) { r.st = is(tok, '35') ? 'Đang kiểm tra lại' : 'Chờ xác nhận ký'; if (is(tok, '36')) r.kl = 'Đồng ý'; }
          else if (h36) { Object.assign(r, { st: 'Đã ký', kl: 'Đồng ý', nok: [] }); t1 = h36.t; r.file = `BM-04 và Checklist — ${cqcmUnit(id)} — Lần ${pad2(n)}.pdf`; }
          else if (h35 && /^Chưa đạt/.test(h35.action || '')) { Object.assign(r, { st: 'Hoàn thành', kl: 'Yêu cầu sửa', nok: h35.reason ? [{ muc: 'Nội dung chưa đạt', text: h35.reason }] : [] }); t1 = h35.t; }
          else r.st = 'Đã hủy';
        }
        if (r.st !== 'Đã hủy') {
          r.days = Math.round(((t1 != null ? t1 : S.clock) - L.t) * 10) / 10;
          r.late = r.days > limit;
        }
        r.date = t1 != null && SIGNED.concat('Đang trình ký').includes(r.st) ? Flow.dateOf(t1) : null;
        return r;
      });
      return { n, kind: L.kind, sent: Flow.dateOf(L.t), rows, doc: S.code };
    });
  }

  /* Hồ sơ mẫu không chạy luồng (rule A5): dựng lần theo bước đang chờ của hồ sơ, CQCM theo bộ dữ liệu mẫu của ĐXMS, ý kiến theo D.opinions. */
  const pd = (s) => { const [d, m, y] = String(s || '').split('/').map(Number); return new Date(y || 2026, (m || 1) - 1, d || 1); };
  const fd = (d) => `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  function sampleLans(c) {
    const task = c.st === 'processing' ? Number(c.task) || 0 : c.st === 'done' ? 99 : c.st === 'stopped' ? 30 : 0;
    if (task < 19) return [];
    const ids = ((D.demoCases[c.dxms] || {}).ref || {}).cqcm || ['PC', 'TC', 'CL'];
    const d0 = pd(c.created), span = Math.max(4, (pd(c.updated) - d0) / 864e5), at = (f, plus) => fd(new Date(d0.getTime() + (span * f + (plus || 0)) * 864e5));
    const opin = (id) => Object.entries(D.opinions[id] || {}).filter(([, o]) => !o.ok).map(([muc, o]) => ({ muc, text: o.text }));
    const doer = (id) => (D.cqcm.find((x) => x.id === id) || {}).doer;
    const days = [1.5, 2, 1, 2.5];
    const lan1 = { n: 1, kind: 'TD', sent: at(0.4), doc: c.code, rows: ids.map((id, i) => {
      const nok = opin(id), kl = nok.length ? 'Yêu cầu sửa' : 'Đồng ý';
      const st = task >= 23 || i === 0 ? 'Đã ký' : i === 1 ? (task >= 20 ? 'Chờ chỉ huy duyệt' : 'Đang thẩm định') : task >= 22 ? 'Đang trình ký' : 'Đang thẩm định';
      const done = SIGNED.includes(st) || st === 'Đang trình ký';
      return { cqcm: id, who: doer(id), st, kl: st === 'Đang thẩm định' ? null : kl, nok: st === 'Đang thẩm định' ? null : nok, back: [],
        date: done ? at(0.4, days[i % 4]) : null, days: done ? days[i % 4] : 1, late: done && days[i % 4] > 1.5,
        file: st === 'Đã ký' ? `BM-04 Phiếu nhận xét thẩm định — ${cqcmUnit(id)} — Lần 01.pdf` : null };
    }) };
    if (task < 35 || c.st === 'stopped') return [lan1];
    const lan2 = { n: 2, kind: 'KT', sent: at(0.75), doc: c.code, rows: ids.map((id, i) => {
      const done = task >= 37 || i === 0;
      return { cqcm: id, who: doer(id), st: done ? 'Đã ký' : 'Đang kiểm tra lại', kl: done ? 'Đồng ý' : null, nok: done ? [] : null, back: [],
        date: done ? at(0.75, 0.5 + i * 0.25) : null, days: done ? 0.5 + i * 0.25 : 0.5, late: false,
        file: done ? `BM-04 và Checklist — ${cqcmUnit(id)} — Lần 02.pdf` : null };
    }) };
    return [lan1, lan2];
  }

  /* CQCM không có trong lần sau (chỉ gửi lại cho CQCM khác) vẫn có dòng: giữ kết quả lần gần nhất của CQCM đó. */
  function withCarry(lans) {
    return lans.map((L, i) => {
      const have = L.rows.map((r) => r.cqcm), extra = [];
      for (let j = i - 1; j >= 0; j -= 1) lans[j].rows.forEach((r) => {
        if (have.includes(r.cqcm) || extra.some((x) => x.cqcm === r.cqcm)) return;
        extra.push(Object.assign({}, r.carry ? r : Object.assign({}, r, { carry: lans[j].n }), { st: 'Không gửi lại', days: null, late: false }));
      });
      const rows = L.rows.concat(extra);
      return Object.assign({}, L, { rows: D.cqcm.map((c) => rows.find((r) => r.cqcm === c.id)).filter(Boolean) });
    });
  }

  function lansOf(code) {
    const live = Flow.state.dxms === code && !Flow.state.kdt && !Flow.state.parent && Flow.state.status !== 'new';
    if (live) return withCarry(liveLans());
    const c = window.Screens.allCases().find((x) => x.dxms === code && !x.live);
    return c ? withCarry(sampleLans(c)) : [];
  }

  function rowHtml(r, i, L, v) {
    const full = v.all || v.own === r.cqcm, other = v.own && v.own !== r.cqcm, signed = SIGNED.includes(r.st) || (r.carry && r.file);
    const kl = r.kl && (full || signed) ? badge(r.kl, r.kl === 'Đồng ý' ? 'success' : 'error') : dash;
    /* Người dùng 01/12: cột Tài liệu thẩm định (trước: Phiếu BM-04) đứng sau STT; Xem / Tải là nút icon như cột Thao tác (vbtn icon ghost; Xem = pi-eye của source). */
    const file = r.file && !other ? `<span style="display:inline-flex;gap:4px;align-items:center"><button type="button" class="vbtn icon ghost" aria-label="Xem" title="Xem" data-preview-doc="${esc(`${r.file}|${r.date || ''}|${L.doc}`)}">${EYE}</button><button type="button" class="vbtn icon ghost" aria-label="Tải xuống" title="Tải xuống" data-dl="${esc(r.file)}">${icon('download')}</button></span>` : dash;
    const det = (full || (!other && signed)) && ((r.nok && r.nok.length) || r.back.length);
    const key = `${L.n}:${r.cqcm}`, on = V.open.has(key);
    const tg = det ? `<button type="button" class="vtt-tg" data-tdh-row="${esc(key)}" aria-label="${on ? 'Thu gọn' : 'Xem nội dung'}" aria-expanded="${on}">${on ? '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 12.5 5-5 5 5"/></svg>' : '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 7.5 5 5 5-5"/></svg>'}</button>` : '<span class="vtt-tg ghost"></span>';
    const st = `${badge(r.st, ST_TONE[r.st] || 'default')}${r.carry ? `<div class="cap">Giữ kết quả Lần ${pad2(r.carry)}</div>` : ''}`;
    const tr = `<tr data-tdh-cq="${esc(r.cqcm)}"><td class="ord">${i + 1}</td><td class="c" data-tdh-file style="white-space:nowrap">${file}</td><td><span class="vtt-inl">${tg}<span class="vtt-c">${esc(cqcmUnit(r.cqcm))}</span></span></td>
      <td>${esc((persona(r.who) || {}).name || '')}</td><td class="c">${st}</td><td class="c" data-tdh-kl>${kl}</td><td class="num">${r.date ? esc(r.date) : dash}</td>
      <td class="num ${r.late ? 'due-over' : ''}">${r.days == null ? dash : esc(fmtDays(r.days))}</td></tr>`;
    if (!det || !on) return tr;
    const nok = (r.nok || []).map((x) => `<li><b>${esc(x.muc)}:</b> ${esc(x.text || '')}</li>`).join('');
    return `${tr}<tr class="td-det" data-tdh-det="${esc(key)}"><td colspan="2"></td><td colspan="6">${nok ? `<div class="cap">Nội dung chưa đạt</div><ul class="plain td-nok">${nok}</ul>` : ''}
      ${r.back.map((b) => `<div class="cap mt8">Chỉ huy CQCM trả lại chuyên viên: ${esc(b)}</div>`).join('')}</td></tr>`;
  }

  function tab(code) {
    // Theo: task-management/components/task-create (mode detail) + @khcn-core/ui app-tabs; bảng vht-table, nhóm lần theo p-accordion (vAccordion)
    if (V.code !== code) Object.assign(V, { code, cq: null, st: null, closed: null, open: new Set() });
    const lans = lansOf(code), v = viewer();
    if (!lans.length) return '<section class="vcard pad24"><div class="empty-t">Chưa có lần thẩm định.</div></section>';
    if (!V.closed) V.closed = new Set(lans.slice(0, -1).map((L) => String(L.n)));
    const cqs = [...new Set(lans.flatMap((L) => L.rows.map((r) => r.cqcm)))], sts = [...new Set(lans.flatMap((L) => L.rows.map((r) => r.st)))];
    const filt = `<div class="row" style="gap:12px">
      <div style="width:240px">${window.UI.vSelect({ id: 'tdh-cq', value: V.cq, clear: true, placeholder: 'Tất cả CQCM', options: cqs.map((id) => ({ value: id, label: cqcmUnit(id) })), onChange: (x) => { V.cq = x || null; window.App.render(); } })}</div>
      <div style="width:220px">${window.UI.vSelect({ id: 'tdh-st', value: V.st, clear: true, placeholder: 'Tất cả trạng thái', options: Object.keys(ST_TONE).filter((s) => sts.includes(s)).map((s) => ({ value: s, label: s })), onChange: (x) => { V.st = x || null; window.App.render(); } })}</div></div>`;
    const cols = [['Tài liệu thẩm định', 150, 'c'], ['CQCM', 190], ['Người thẩm định', 160], ['Trạng thái xử lý', 160, 'c'], ['Kết luận', 120, 'c'], ['Ngày thẩm định', 120, 'num'], ['Số ngày xử lý', 110, 'num']];
    const panel = (L, isCur) => {
      const open = !V.closed.has(String(L.n));
      const rows = L.rows.filter((r) => (!V.cq || r.cqcm === V.cq) && (!V.st || r.st === V.st));
      const body = `<div class="vtable-vp"><table class="vtable vtt"><thead><tr><th class="ord">STT</th>${cols.map(([h, w, a]) => `<th class="${a || ''}" style="width:${w}px;min-width:${w}px">${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.length ? rows.map((r, i) => rowHtml(r, i, L, v)).join('') : `<tr><td class="vtable-empty" colspan="${cols.length + 1}"><img src="assets/empty-table.svg" alt="">Không có dữ liệu</td></tr>`}</tbody></table></div>`;
      return `<div class="vacc-p ${open ? 'open' : ''}" data-tdh-panel="${L.n}"><button type="button" class="vacc-h" data-tdh-lan="${L.n}" aria-expanded="${open}">
        <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8"><path d="${open ? 'm5 12.5 5-5 5 5' : 'm5 7.5 5 5 5-5'}"/></svg>
        <span>Lần ${pad2(L.n)} · ${LAN_NAME[L.kind]}</span>${isCur ? badge('Lần hiện tại', 'info') : ''}<span style="margin-left:auto;font-size:14px;font-weight:400;color:#76777A">Gửi yêu cầu: ${esc(L.sent)}</span></button>
        ${open ? `<div class="vacc-b">${body}</div>` : ''}</div>`;
    };
    return `<section class="vcard" data-tdh="${esc(code)}"><div class="vcard-h">${filt}<div class="cap">Bấm tiêu đề lần để thu gọn / mở</div></div>
      <div class="vacc" style="padding:0">${lans.slice().reverse().map((L, i) => panel(L, i === 0)).join('')}</div></section>`;
  }

  const tabNotes = ['<b>Tab Thẩm định (01/12, người dùng chốt):</b> lịch sử thẩm định của ĐXMS theo lần — Lần thẩm định hồ sơ mở khi TTMS Đồng ý danh sách CQCM (bước 17 → 18 gửi BM-03), Lần kiểm tra lại hồ sơ hoàn chỉnh mở khi ĐVĐX gửi hồ sơ hoàn chỉnh (27 → 35–36). Dùng cho cả MS01 và MS02 điều chỉnh (cùng số bước). Lần mới nhất mở sẵn, lần cũ thu gọn; lọc theo CQCM, Trạng thái xử lý.',
    'Mỗi dòng một CQCM. <b>Trạng thái xử lý</b> (tách khỏi Kết luận): Đang thẩm định (19) → Chờ chỉ huy duyệt (20) → Đang trình ký (22 gửi VOffice) → Đã ký; lần kiểm tra lại: Đang kiểm tra lại (35) → Chờ xác nhận ký (36) → Đã ký, Chưa đạt = Hoàn thành + Yêu cầu sửa, CQCM còn lại Đã hủy. <b>Kết luận</b> Đồng ý / Yêu cầu sửa theo phiếu BM-04 (mọi mục OK → Đồng ý). Bấm mũi tên ở cột CQCM xem nội dung chưa đạt và lý do chỉ huy trả lại.',
    'CQCM không được gửi lại ở lần sau vẫn có dòng, trạng thái <b>Không gửi lại</b>, giữ kết luận / ngày / phiếu của lần gần nhất ("Giữ kết quả Lần 01").',
    '<b>Ngày thẩm định</b> = ngày BM-04 trình ký / ký xong. <b>Số ngày xử lý</b> = ngày làm việc từ lúc gửi yêu cầu đến khi BM-04 ký xong (chưa xong: đến hôm nay), 1 chữ số thập phân; quá hạn (vượt tổng thời hạn bước 19 + 20, hoặc 35 + 36 theo cấu hình bước) tô đỏ.',
    '<b>Ai thấy gì:</b> TTMS, quản trị thấy toàn bộ; CQCM thấy đủ phần của mình, dòng CQCM khác chỉ trạng thái và kết luận khi đã ký, không mở phiếu / nội dung (BR-DXMS-07-04); ĐVĐX thấy kết luận, phiếu BM-04, nội dung chưa đạt khi BM-04 đã ký. Thật: API đọc lịch sử task + biến BM-04 theo CQCM, lọc theo vai trò / đơn vị người xem — cần dev riêng (tab ở đối tượng cha, S3, S7).'];

  document.addEventListener('click', (e) => {
    const l = e.target.closest('[data-tdh-lan]');
    if (l) { const k = l.dataset.tdhLan; if (V.closed.has(k)) V.closed.delete(k); else V.closed.add(k); window.App.render(); return; }
    const r = e.target.closest('[data-tdh-row]');
    if (r) { const k = r.dataset.tdhRow; if (V.open.has(k)) V.open.delete(k); else V.open.add(k); window.App.render(); }
  });

  window.ThamDinh = { card, ghiLaiBtn, notes: (tok) => (tok && appliesK(tok) ? notesK() : notes()), applies: (tok) => applies(tok) || appliesK(tok), events, eventsK, ketLuan, tab, tabNotes, lansOf };
})();
