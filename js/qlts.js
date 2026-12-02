/* Phân hệ Quản lý tài sản (`qlts`) — T102 (02/12/2026), demo 03/12. Phân hệ mới cùng nền CĐS với ĐTMS: khung riêng AppShells.qlts (topbar, sidebar), route #/qlts/….
   Ba nghiệp vụ quản lý công nợ hàng hoá ngoài SAP theo BBLV QLTS 01/12/2026 + Blueprint "Mượn, trả, nợ tài sản" (F01–F04, SCR01–SCR16):
     F01 Mượn trả tài sản (MT-BR01…24), F02 Lấy hàng trước (LT-BR01…20), F03 Nợ hàng theo phiếu NXK (NH-BR01…19), F04 Báo cáo công nợ (RP-BR01…12), quy tắc chung CM-BR01…13.
   Không có luồng duyệt trên hệ thống (trình ký ngoài, tải hồ sơ đã ký tuỳ chọn); trạng thái phiếu tự tính từ số lượng / mốc của dòng hàng.
   Khuôn: danh sách = task-management (Thau.kit.listPage), thêm / sửa = profile-form (trang riêng), chi tiết = task-create mode detail + app-tabs, cập nhật hàng loạt = vht-modal + vht-table.
   Nối ĐTMS (P-QLTS-06): lấy hàng trước chọn ĐXMS / hợp đồng liên quan; nợ hàng nhập kho chọn hợp đồng. Lưu localStorage qlts-proto. */
(function () {
  const D = window.D, Flow = window.Flow, Q = D.QLTS;
  const { esc, icon, badge, toast, vModal, vSelect, vDate } = window.UI;
  const K = () => window.Thau.kit;
  const head = (o) => window.Screens.head(o);
  const rerender = () => window.App.render();
  const pid = () => Flow.state.persona;
  const pName = (id) => { if (id === 'system') return 'Hệ thống'; const p = D.personas.find((x) => x.id === id); return p ? p.name : id || ''; };
  const dmy = (s) => { if (!s) return ''; const [d, t] = String(s).split(' '); const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}${t ? ' ' + t : ''}`; };
  const fromDmy = (s) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s || '').trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };
  const now = () => `${Q.today} ${new Date().toTimeString().slice(0, 5)}`;
  const num = (n) => Number(n || 0).toLocaleString('vi-VN');
  const days = (a, b) => Math.round((Date.parse(b + 'T00:00:00') - Date.parse(a + 'T00:00:00')) / 86400000);
  const sum = (arr, f) => arr.reduce((a, x) => a + (f ? f(x) : x), 0);
  const dash = '<span class="dash">-</span>';
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const ibtn = (ic, label, attrs) => `<button type="button" class="vbtn icon ghost" aria-label="${label}" title="${label}" ${attrs}>${icon(ic)}</button>`;

  /* ---------- Khung phân hệ ---------- */
  window.AppShells = window.AppShells || {};
  window.AppShells.qlts = {
    product: { code: 'QLTS', name: 'Quản lý tài sản' }, head: ['view_flow', 'Quản lý tài sản'], home: 'qlts/muon-tra', title: 'Quản lý tài sản',
    menu: [
      { label: 'Mượn trả tài sản', icon: 'view_list', path: 'qlts/muon-tra' },
      { label: 'Lấy hàng trước', icon: 'menu_square', path: 'qlts/lay-truoc' },
      { label: 'Nợ hàng theo phiếu NXK', icon: 'phan_he_hang_hoa', path: 'qlts/no-hang' },
      { label: 'Báo cáo công nợ', icon: 'tong_quan', open: true, children: [
        { label: 'Công nợ mượn trả', path: 'qlts/bao-cao/muon-tra' },
        { label: 'Công nợ lấy hàng trước', path: 'qlts/bao-cao/lay-truoc' },
        { label: 'Công nợ theo phiếu NXK', path: 'qlts/bao-cao/no-hang' }] },
    ],
  };

  /* ---------- Lưu trữ ---------- */
  const KEY = 'qlts-proto';
  let DB = null;
  function db() {
    if (DB) return DB;
    try { DB = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { DB = null; }
    if (!DB || !Array.isArray(DB.mt) || !Array.isArray(DB.lt) || !Array.isArray(DB.nh)) DB = Q.seed();
    return DB;
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db())); } catch (e) { /* bỏ qua */ } };
  function reset() { DB = null; try { localStorage.removeItem(KEY); } catch (e) { /* bỏ qua */ } }
  /* Khôi phục cùng nút "Khôi phục dữ liệu mẫu" của công cụ demo (app.js #reset-eform) — không sửa app.js. */
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#reset-eform')) reset(); }, true);
  const nextCode = (pre, list) => `${pre}-${String(Math.max(0, ...list.map((x) => Number(x.code.slice(-6)) || 0)) + 1).padStart(6, '0')}`;

  /* ---------- Phân quyền (GIẢ LẬP P-QLTS-01) ---------- */
  const STORE = ['thukho', 'qlts', 'khoch'];
  const isStore = () => D.allAccess(pid()) || STORE.includes(pid());
  const myUnit = () => (D.personas.find((p) => p.id === pid()) || {}).unit || '';
  const canSee = (x) => isStore() || x.creator === pid() || x.unit === myUnit() || x.receiver === pid();
  const canCreate = () => true;
  const projName = (code) => { const n = (D.nhiemVu || []).find((x) => x.code === code); return n ? n.name : ''; };
  const projOpts = () => (D.nhiemVu || []).map((n) => ({ value: n.code, label: `${n.code} — ${n.name}` }));
  const projLink = (code) => (code ? `<a class="link" data-go="de-tai/${encodeURIComponent(code)}" title="${esc(projName(code))}">${esc(code)}</a>` : dash);
  const opt = (o) => Object.entries(o).map(([value, label]) => ({ value, label }));
  const optL = (l) => l.map((x) => ({ value: x, label: x }));

  /* ---------- Nối ĐTMS (P-QLTS-06) ---------- */
  const dxmsAll = () => (Flow.dxmsAll ? Flow.dxmsAll() : D.dxmsList || []);
  const dxmsOf = (code) => (code ? dxmsAll().find((x) => x.code === code) || null : null);
  const hdAll = () => (window.HopDong ? window.HopDong.all().filter((h) => h.kind === 'HD' || !h.kind) : []);
  const hdOf = (code) => (code ? hdAll().find((h) => h.code === code) || null : null);
  const dxLink = (code) => (!code ? dash : dxmsOf(code) ? `<a class="link" data-go="dxms/${encodeURIComponent(code)}">${esc(code)}</a>` : esc(code));
  const hdLink = (code) => (!code ? dash : hdOf(code) ? `<a class="link" data-go="hop-dong/${encodeURIComponent(code)}">${esc(code)}</a>` : esc(code));
  const hdStBadge = (h) => { const S = window.HopDong && window.HopDong.HD_ST; return h && S && S[h.st] ? badge(...S[h.st]) : dash; };

  /* ---------- Tệp / biểu mẫu (GIẢ LẬP P-QLTS-02) ---------- */
  const exportDoc = (name) => toast(`<b>Thành công</b><br>Đã tải tệp ${esc(name)}`);
  function uploadDlg(x, kinds, done) {
    let kind = kinds[0], file = null;
    const selO = () => ({ id: 'qlts-up-kind', value: kind, options: kinds.map((k) => ({ value: k, label: Q.docKinds[k] })), placeholder: 'Chọn loại hồ sơ', onChange: (v) => { kind = v; draw(); } });
    const m = vModal({ title: 'Tải hồ sơ lên', size: 'md', body: '<div data-qlts-up></div>',
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qlts-up-ok disabled>Tải lên</button>' });
    const box = m.el.querySelector('[data-qlts-up]'), ok = m.el.querySelector('[data-qlts-up-ok]');
    function draw() {
      box.innerHTML = `<div class="vfield"><div class="lr"><label>Loại hồ sơ</label><span class="req">*</span></div>${vSelect(selO())}</div>
        <div class="vfield"><div class="lr"><label>Tệp</label><span class="req">*</span></div><button type="button" class="imp-zone" data-qlts-up-pick><span class="imp-glyph">${icon('upload')}</span>
          <span class="imp-hint">${file ? esc(file) : 'Kéo thả file vào đây hoặc bấm để chọn'}</span><span class="imp-sub">${file ? '312 KB' : 'Hỗ trợ .pdf, .docx, .xlsx, ảnh (tối đa 20MB)'}</span></button></div>`;
      box.querySelector('[data-qlts-up-pick]').onclick = () => { file = `${(Q.docKinds[kind] || 'Ho so').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/\s+/g, '-')}-${x.code}-da-ky.pdf`; draw(); };
      ok.disabled = !file;
    }
    draw();
    ok.onclick = () => { (x.files = x.files || []).push({ name: file, kind, by: pid(), at: now() }); save(); m.close(); toast('<b>Thành công</b><br>Tải hồ sơ lên thành công!'); if (done) done(); rerender(); };
  }
  const filesCard = (x, canUp, attr) => K().card('Hồ sơ', `${canUp ? `<div style="display:flex;justify-content:flex-end;margin:-8px 0 12px"><button type="button" class="vbtn secondary" ${attr}>${icon('upload')} Tải hồ sơ lên</button></div>` : ''}
    ${K().table([['Tên tệp', 320], ['Loại hồ sơ', 200], ['Người tải lên', 200], ['Thời gian tải lên', 160], ['Thao tác', 100, 'c']], x.files || [],
    (f) => `<td><a class="link">${esc(f.name)}</a></td><td>${esc(Q.docKinds[f.kind] || '')}</td><td>${esc(pName(f.by))}</td><td class="num">${esc(dmy(f.at))}</td>
      <td class="c">${ibtn('download', 'Tải xuống', `data-qlts-dl="${esc(f.name)}"`)}</td>`)}`);
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-qlts-dl]'); if (b) exportDoc(b.dataset.qltsDl); });

  /* ---------- Menu Thao tác khác ---------- */
  let MORE = null;
  const more = (key, items) => (items.length ? `<div class="more"><button type="button" class="vbtn secondary" data-qlts-more="${key}">Thao tác khác ${icon('chev')}</button>
    ${MORE === key ? `<div class="more-pop">${items.join('')}</div>` : ''}</div>` : '');
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-qlts-more]');
    if (b) { MORE = MORE === b.dataset.qltsMore ? null : b.dataset.qltsMore; rerender(); return; }
    if (MORE && !(e.target.closest && e.target.closest('.more-pop'))) { MORE = null; rerender(); }
  });

  /* ---------- Chọn dòng trên tab Danh mục hàng hoá ---------- */
  const SEL = new Set();
  const selKey = (code, id) => `${code}:${id}`;
  const selOf = (code) => [...SEL].filter((k) => k.startsWith(code + ':')).map((k) => Number(k.split(':')[1]));
  document.addEventListener('change', (e) => {
    const c = e.target.closest && e.target.closest('[data-qlts-sel]');
    if (c) { const k = c.dataset.qltsSel; if (c.checked) SEL.add(k); else SEL.delete(k); rerender(); return; }
    const a = e.target.closest && e.target.closest('[data-qlts-selall]');
    if (a) { const [code, ids] = [a.dataset.qltsSelall, (a.dataset.ids || '').split(',').filter(Boolean)]; ids.forEach((id) => (a.checked ? SEL.add(selKey(code, id)) : SEL.delete(selKey(code, id)))); rerender(); }
  });
  const chkAll = (code, ids) => `<input type="checkbox" data-qlts-selall="${esc(code)}" data-ids="${ids.join(',')}" ${ids.length && ids.every((id) => SEL.has(selKey(code, id))) ? 'checked' : ''} ${ids.length ? '' : 'disabled'} aria-label="Chọn tất cả">`;
  const chk = (code, id, on) => (on ? `<input type="checkbox" data-qlts-sel="${esc(selKey(code, id))}" ${SEL.has(selKey(code, id)) ? 'checked' : ''} aria-label="Chọn dòng ${id}">` : '');
  /* Bảng có cột chọn + STT (khuôn vht-table selectable). */
  const selTable = (code, ids, cols, rows, cell) => `<div class="vtable-vp"><table class="vtable"><thead><tr><th class="c" style="width:48px">${chkAll(code, ids)}</th><th class="ord">STT</th>
    ${cols.map(([h, w, a]) => `<th class="${a || ''}" style="width:${w}px;min-width:${w}px">${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.length ? rows.map((r, i) => `<tr>${cell(r, i)}</tr>`).join('') : `<tr><td class="vtable-empty" colspan="${cols.length + 2}"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</td></tr>`}</tbody></table></div>`;

  /* =====================================================================
     F01 — Mượn trả tài sản
     ===================================================================== */
  const MT_ST = { OPEN: ['Mở', 'default'], GIAO: ['Đang giao', 'info'], DONG: ['Đóng', 'success'] };
  function mtLine(x, l) {
    const t = (type) => sum(x.tx.filter((y) => y.line === l.id && y.type === type), (y) => y.qty);
    const giao = t('GIAO'), tra = t('TRA'), xk = t('XK'), paid = tra + xk, owe = giao - paid, chua = l.qty - giao;
    const manual = !!(x.closed && x.closed.manual);
    const gSt = giao <= 0 ? ['Chưa giao', 'default'] : giao < l.qty ? ['Đã giao một phần', 'warning'] : ['Đã giao đủ', 'success'];
    const full = giao >= l.qty && paid >= giao;
    const tSt = full || manual ? ['Đã trả đủ', 'success'] : paid > 0 ? ['Đã trả một phần', 'warning'] : ['Chưa trả', 'default'];
    return Object.assign({}, l, { giao, tra, xk, paid, owe, chua, gSt, tSt, full, manual: manual && !full });
  }
  const mtLines = (x) => x.lines.map((l) => mtLine(x, l));
  const mtStKey = (x) => (x.closed ? 'DONG' : x.tx.some((y) => y.type === 'GIAO') ? 'GIAO' : 'OPEN');
  const mtOwe = (x) => sum(mtLines(x), (l) => Math.max(0, l.owe));
  const mtOver = (x) => !x.closed && Q.today > x.due && mtOwe(x) > 0;
  const mtAll = () => db().mt.filter(canSee);
  const mtOf = (code) => db().mt.find((x) => x.code === code) || null;
  const mtHref = (x) => 'qlts/muon-tra/' + encodeURIComponent(x.code);
  const mtCanEdit = (x) => !x.closed && !x.tx.length && (isStore() || x.creator === pid());
  /* MT-BR18: tất cả dòng Đã trả đủ → hệ thống tự đóng phiếu. */
  function mtAuto(x) { if (!x.closed && mtLines(x).every((l) => l.full)) { x.closed = { by: 'system', at: now(), reason: '', manual: false }; return true; } return false; }

  function mtList() {
    // Theo: fe/repo-khcn-bpmn-fe task-management (danh sách đối tượng) — khuôn listPage chung (Thau.kit)
    const k = K();
    const info = { scr: 'SCR-QLTS-01', name: 'Danh sách phiếu mượn trả tài sản', uc: 'Blueprint F01 SCR01; BBLV QLTS 01/12/2026 §2.2',
      notes: ['Phiếu đề xuất mượn tài sản <b>đã có sẵn trong kho</b> (MT-BR01). Trạng thái phiếu tự tính: <b>Mở</b> (chưa giao), <b>Đang giao</b> (đã giao ít nhất một dòng), <b>Đóng</b> (mọi dòng trả đủ — tự động, hoặc đóng thủ công).',
        '<b>Quá hạn</b>: ngày hiện tại sau Hạn trả, phiếu chưa đóng và còn số lượng nợ (MT-BR20). Tiến độ giao / trả = số dòng giao đủ / trả đủ trên tổng số dòng.',
        'Phạm vi xem (GIẢ LẬP P-QLTS-01): người lập, cùng đơn vị yêu cầu, Thủ kho và Phòng Quản lý tài sản. Sửa (bút chì) chỉ khi phiếu Mở, chưa giao hàng.'],
      q: ['P-QLTS-01', 'P-QLTS-07', 'P-QLTS-08'], src: 'task-management/task-management.component · /task-management' };
    return k.listPage({
      id: 'qmt', exp: 'Danh sach phieu muon tra tai san', title: 'Danh sách phiếu mượn trả tài sản', ph: 'Tìm kiếm theo mã phiếu, tên hoặc mã hàng hoá', info,
      right: canCreate() ? `<button class="vbtn primary" data-go="qlts/muon-tra/create">${icon('add')} Thêm mới</button>` : '',
      rows: () => mtAll().slice().sort((a, b) => (a.code < b.code ? 1 : -1)),
      kwText: (x) => `${x.code} ${x.lines.map((l) => `${l.mcode} ${l.name}`).join(' ')}`,
      empty: () => ({ unit: null, kho: null, purpose: null, st: [], over: null, from: '', to: '', project: null }),
      match: (x, f) => (!f.unit || x.unit === f.unit) && (!f.kho || x.kho === f.kho) && (!f.purpose || x.purpose === f.purpose) && k.inSet(f.st, mtStKey(x))
        && (!f.over || (f.over === 'Y') === mtOver(x)) && (!fromDmy(f.from) || x.created.slice(0, 10) >= fromDmy(f.from)) && (!fromDmy(f.to) || x.created.slice(0, 10) <= fromDmy(f.to)) && (!f.project || x.project === f.project),
      adv: (txt, sel, range) => `${sel('unit', 'Đơn vị yêu cầu', { options: optL(Q.units) })}${sel('kho', 'Kho', { options: optL(Q.khos) })}${sel('purpose', 'Mục đích mượn', { options: opt(Q.purposes) })}
        ${sel('st', 'Trạng thái phiếu', { multi: true, searchable: false, options: Object.entries(MT_ST).map(([value, [label]]) => ({ value, label })) })}
        ${sel('over', 'Tình trạng quá hạn', { searchable: false, options: [{ value: 'Y', label: 'Quá hạn' }, { value: 'N', label: 'Chưa quá hạn' }] })}
        ${range('from', 'to', 'Ngày tạo')}${sel('project', 'Đề tài / dự án', { options: projOpts() })}`,
      cols: [['Thao tác', 90, 'c'], ['Trạng thái', 120, 'c'], ['Mã phiếu', 120], ['Ngày tạo', 150], ['Đơn vị yêu cầu', 200], ['Mục đích', 240], ['Kho', 220], ['Đề tài / dự án', 150],
        ['Ngày bắt đầu mượn', 140], ['Hạn trả', 120], ['Số dòng hàng hoá', 130, 'r'], ['Tiến độ giao', 110, 'c'], ['Tiến độ trả', 110, 'c'], ['Quá hạn', 110, 'c'], ['Người tạo', 170]],
      href: mtHref,
      cell: (x) => { const ls = mtLines(x), over = mtOver(x); return `<td class="c"><div class="acts">${mtCanEdit(x) ? ibtn('edit', 'Sửa', `data-go="${mtHref(x)}/edit"`) : ''}</div></td>
        <td class="c">${badge(...MT_ST[mtStKey(x)])}</td><td><a class="link" data-go="${mtHref(x)}">${esc(x.code)}</a></td><td class="num">${esc(dmy(x.created))}</td><td>${k.clamp(x.unit)}</td>
        <td>${k.clamp(Q.purposes[x.purpose])}</td><td>${k.clamp(x.kho)}</td><td>${projLink(x.project)}</td><td class="num">${esc(dmy(x.start))}</td><td class="num${over ? ' due-over' : ''}">${esc(dmy(x.due))}</td>
        <td class="r num">${ls.length}</td><td class="c num">${ls.filter((l) => l.giao >= l.qty).length}/${ls.length}</td><td class="c num">${ls.filter((l) => l.full || l.manual).length}/${ls.length}</td>
        <td class="c">${over ? badge('Quá hạn', 'error') : dash}</td><td>${k.clamp(pName(x.creator))}</td>`; },
    });
  }

  /* ---------- Thêm mới / Chỉnh sửa (dùng chung cho 3 nghiệp vụ) ---------- */
  const F = { kind: null, code: null, v: {}, err: {}, lineErr: {} };
  const LINE0 = { mt: () => ({ mcode: '', name: '', uom: '', qty: '', origin: '', note: '' }), lt: () => ({ mcode: '', name: '', uom: '', qty: '', note: '' }), nh: () => ({ mcode: '', name: '', uom: '', req: '', given0: '', note: '' }) };
  function formReset(kind, code) {
    F.kind = kind; F.code = code || null; F.err = {}; F.lineErr = {};
    const x = code ? (kind === 'mt' ? mtOf(code) : kind === 'lt' ? ltOf(code) : nhOf(code)) : null;
    if (x) { F.v = clone(x); F.v.start = dmy(x.start); F.v.due = dmy(x.due); F.v.slipDate = dmy(x.slipDate); return; }
    const unit = Q.units.includes(myUnit()) ? myUnit() : null;
    if (kind === 'mt') F.v = { unit, purpose: null, start: dmy(Q.today), due: '', project: null, kho: null, note: '', files: [], lines: [LINE0.mt()] };
    if (kind === 'lt') F.v = { unit, reason: null, receiver: pid(), order: '', purpose: '', project: null, dxms: null, hd: null, note: '', files: [], lines: [LINE0.lt()] };
    if (kind === 'nh') F.v = { kind: 'XUAT', slip: '', slipDate: dmy(Q.today), party: '', kho: null, project: null, hd: null, note: '', files: [], lines: [LINE0.nh()] };
  }
  function keep() {
    document.querySelectorAll('[data-qf]').forEach((i) => { F.v[i.dataset.qf] = i.value; });
    document.querySelectorAll('[data-ql]').forEach((i) => { const [n, f] = i.dataset.ql.split(':'); if (F.v.lines[n]) F.v.lines[n][f] = i.value; });
  }
  const fInp = (key, ph, o) => `<input class="vctl" data-qf="${key}" maxlength="${(o && o.max) || 255}" placeholder="${esc(ph)}" value="${esc(F.v[key] || '')}" ${F.err[key] ? 'aria-invalid="true"' : ''} ${o && o.list ? `list="${o.list}"` : ''}>`;
  const fArea = (key, ph) => `<textarea class="vctl" data-qf="${key}" rows="2" maxlength="2000" placeholder="${esc(ph)}" ${F.err[key] ? 'aria-invalid="true"' : ''}>${esc(F.v[key] || '')}</textarea>`;
  const fDate = (key) => vDate(`data-qf="${key}"`, F.v[key] || '', { invalid: !!F.err[key] });
  const fSel = (key, options, o) => vSelect(Object.assign({ id: 'qf-' + key, value: F.v[key], options, placeholder: (o && o.ph) || 'Chọn', invalid: !!F.err[key], searchable: options.length > 6, clear: !!(o && o.clear),
    onChange: (v) => { keep(); F.v[key] = v; delete F.err[key]; if (o && o.after) o.after(v); rerender(); } }, (o && o.x) || {}));
  const fld = (label, ctl, key, o) => K().field(label, ctl, Object.assign({ err: F.err[key] }, o || {}));
  const dl = (id, list) => `<datalist id="${id}">${list.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
  /* Bảng dòng hàng nhập tay. cols: [[nhãn, rộng, khoá trường, bắt buộc, kiểu]]; kiểu 'calc' = ô tự tính (fn). */
  function linesCard(title, cols, opts) {
    const v = F.v, le = F.lineErr;
    const inp = (n, c) => { const [, w, f, , typ, fn] = c; if (typ === 'calc') return `<td class="r num">${fn(v.lines[n])}</td>`;
      const bad = le[n] && le[n].includes(f);
      return `<td><input class="vctl${typ === 'num' ? ' num r' : ''}" style="width:${Math.max(70, w - 16)}px" data-ql="${n}:${f}" ${typ === 'num' ? 'inputmode="decimal"' : `maxlength="${f === 'name' ? 500 : 255}"`}
        ${f === 'uom' ? 'list="qlts-uom"' : ''} value="${esc(v.lines[n][f] == null ? '' : v.lines[n][f])}" ${bad ? 'aria-invalid="true"' : ''} placeholder="${typ === 'num' ? '0' : ''}"></td>`; };
    return `<section class="vcard pad24" data-qlts-lines><div class="vcard-h"><h3>${title}</h3><div class="row">
        <button type="button" class="vbtn secondary" data-qlts-tpl>${icon('download')} Tải file mẫu</button><button type="button" class="vbtn secondary" data-qlts-imp>${icon('upload')} Nhập Excel</button>
        <button type="button" class="vbtn secondary" data-qlts-add>${icon('add')} Thêm dòng</button></div></div>
      ${F.err.lines ? `<div class="t-err" style="margin:0 0 8px">${esc(F.err.lines)}</div>` : ''}
      <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th>${cols.map(([h, w, , req]) => `<th style="width:${w}px;min-width:${w}px">${h}${req ? ' <span class="req">*</span>' : ''}</th>`).join('')}<th class="c" style="width:70px">Xoá</th></tr></thead>
      <tbody>${v.lines.map((l, n) => `<tr><td class="ord">${n + 1}</td>${cols.map((c) => inp(n, c)).join('')}<td class="c">${ibtn('del', 'Xoá dòng', `data-qlts-rm="${n}"`)}</td></tr>`).join('')
        || `<tr><td class="vtable-empty" colspan="${cols.length + 2}"><img src="assets/empty-table.svg" alt="">Chưa có dòng hàng hoá</td></tr>`}</tbody></table></div>
      ${opts && opts.foot ? opts.foot : ''}${dl('qlts-uom', Q.uoms)}</section>`;
  }
  function attachCard() {
    const fs = F.v.files || [];
    return `<section class="vcard pad24"><div class="vcard-h"><h3>Hồ sơ đính kèm</h3><button type="button" class="vbtn secondary" data-qlts-fadd>${icon('upload')} Tải file lên</button></div>
      ${K().table([['Tên tệp', 340], ['Người tải lên', 200], ['Thời gian tải lên', 160], ['Thao tác', 90, 'c']], fs,
    (f) => `<td><a class="link">${esc(f.name)}</a></td><td>${esc(pName(f.by))}</td><td class="num">${esc(dmy(f.at))}</td><td class="c">${f.new ? ibtn('del', 'Xoá', `data-qlts-frm="${esc(f.name)}"`) : ''}</td>`)}</section>`;
  }
  const num0 = (s) => { const n = Number(String(s == null ? '' : s).replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
  /* Kiểm dòng hàng: bắt buộc + số > 0 (CM-BR01, CM-BR02); trả về mảng dòng đã chuẩn hoá. */
  function checkLines(cols, extra) {
    const out = [];
    F.lineErr = {};
    F.v.lines.forEach((l, n) => {
      const bad = [];
      cols.forEach(([, , f, req, typ]) => { if (typ === 'calc') return; const v = String(l[f] == null ? '' : l[f]).trim();
        if (req && !v) bad.push(f); else if (typ === 'num' && v && (!(num0(v) >= 0) || (req && num0(v) <= 0 && f !== 'given0'))) bad.push(f); });
      const row = Object.assign({ id: n + 1 }, l);
      cols.forEach(([, , f, , typ]) => { if (typ === 'num') row[f] = num0(l[f]) || 0; else if (typ !== 'calc') row[f] = String(l[f] == null ? '' : l[f]).trim(); });
      if (extra) extra(row, bad);
      if (bad.length) F.lineErr[n] = bad;
      out.push(row);
    });
    if (!F.v.lines.length) F.err.lines = 'Bạn cần nhập ít nhất một dòng hàng hoá.';
    else if (Object.keys(F.lineErr).length) F.err.lines = 'Có dòng hàng hoá thiếu thông tin bắt buộc hoặc số lượng không hợp lệ (ô viền đỏ).';
    return out;
  }
  const MT_COLS = [['Mã hàng hoá', 150, 'mcode'], ['Tên hàng hoá', 300, 'name', true], ['Đơn vị tính', 120, 'uom', true], ['Số lượng yêu cầu', 140, 'qty', true, 'num'], ['Nguồn gốc hàng', 240, 'origin', true], ['Ghi chú', 220, 'note']];
  function mtForm() {
    // Theo: fe/repo-khcn-bpmn-fe task-management/components/task-create (create / edit) + bảng nhập dòng (vht-table có ô nhập)
    const x = F.code ? mtOf(F.code) : null, back = x ? mtHref(x) : 'qlts/muon-tra';
    if (x && !mtCanEdit(x)) return `<div class="pg">${head({ title: 'Chỉnh sửa phiếu đề xuất mượn', back, lg: true })}${K().emptyCard('Thông tin chung', 'Phiếu đã phát sinh giao hàng hoặc đã đóng, không chỉnh sửa được.')}</div>`;
    const info = { scr: 'SCR-QLTS-02', name: x ? 'Chỉnh sửa phiếu đề xuất mượn' : 'Thêm mới phiếu đề xuất mượn', uc: 'Blueprint F01 SCR02; MT-BR02…07',
      notes: ['Phiếu cần đủ thông tin bắt buộc và ít nhất một dòng hàng hoá (MT-BR02); Hạn trả không trước Ngày bắt đầu mượn (MT-BR04); Mục đích chọn một trong ba giá trị khách cung cấp (MT-BR05).',
        'Danh mục hàng hoá nhập tay hoặc <b>Nhập Excel</b> theo file mẫu, lỗi báo theo từng dòng (MT-BR06). Mã hàng hoá không bắt buộc khi chưa tích hợp SAP (P-QLTS-08).',
        'Trình ký thực hiện ngoài hệ thống: xuất biểu mẫu ở màn chi tiết, tải hồ sơ đã ký lên nếu có — không bắt buộc (MT-BR07). Mã phiếu hệ thống tự sinh khi lưu.'],
      q: ['P-QLTS-02', 'P-QLTS-08'], src: 'task-management/components/task-create · /task-management/create' };
    return `<form class="pg" data-qlts-form="mt">
      ${head({ title: x ? 'Chỉnh sửa phiếu đề xuất mượn' : 'Thêm mới phiếu đề xuất mượn', back, lg: true, info,
    right: `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button><button type="submit" class="vbtn primary">Lưu</button>` })}
      <section class="vcard"><h3>Thông tin chung</h3><div class="grid3">
        ${fld('Mã phiếu', `<input class="vctl" value="${x ? esc(x.code) : ''}" placeholder="Hệ thống tự sinh" disabled>`)}
        ${fld('Đơn vị yêu cầu', fSel('unit', optL(Q.units), { ph: 'Chọn đơn vị yêu cầu' }), 'unit', { req: true })}
        ${fld('Mục đích mượn', fSel('purpose', opt(Q.purposes), { ph: 'Chọn mục đích mượn' }), 'purpose', { req: true })}
        ${fld('Ngày bắt đầu mượn', fDate('start'), 'start', { req: true })}${fld('Hạn trả', fDate('due'), 'due', { req: true })}
        ${fld('Kho', fSel('kho', optL(Q.khos), { ph: 'Chọn kho' }), 'kho', { req: true })}
        ${fld('Đề tài / dự án', fSel('project', projOpts(), { ph: 'Chọn đề tài / dự án', clear: true, x: { searchable: true } }), 'project', { cls: 'span2' })}
        ${fld('Người tạo', `<input class="vctl" value="${esc(pName(x ? x.creator : pid()))}" disabled>`)}
        ${fld('Ghi chú', fArea('note', 'Nhập ghi chú'), 'note', { cls: 'span3' })}</div></section>
      ${linesCard('Danh mục hàng hoá đề xuất mượn', MT_COLS)}${attachCard()}</form>`;
  }
  function mtSave() {
    keep();
    const v = F.v, e = F.err = {};
    if (!v.unit) e.unit = 'Bạn cần chọn Đơn vị yêu cầu.';
    if (!v.purpose) e.purpose = 'Bạn cần chọn Mục đích mượn.';
    if (!v.kho) e.kho = 'Bạn cần chọn Kho.';
    const s = fromDmy(v.start), d = fromDmy(v.due);
    if (!s) e.start = String(v.start || '').trim() ? 'Ngày bắt đầu mượn phải đúng định dạng DD/MM/YYYY.' : 'Bạn cần nhập Ngày bắt đầu mượn.';
    if (!d) e.due = String(v.due || '').trim() ? 'Hạn trả phải đúng định dạng DD/MM/YYYY.' : 'Bạn cần nhập Hạn trả.';
    else if (s && d < s) e.due = 'Hạn trả phải lớn hơn hoặc bằng Ngày bắt đầu mượn.';
    const lines = checkLines(MT_COLS);
    if (Object.keys(e).length) { rerender(); return; }
    const data = { unit: v.unit, purpose: v.purpose, start: s, due: d, kho: v.kho, project: v.project || null, note: String(v.note || '').trim(), lines, files: (v.files || []).map((f) => ({ name: f.name, kind: f.kind || 'DX', by: f.by, at: f.at })) };
    let code = F.code;
    if (code) Object.assign(mtOf(code), data);
    else { code = nextCode('MT', db().mt); db().mt.unshift(Object.assign({ code, creator: pid(), created: now(), closed: null, tx: [] }, data)); }
    save();
    toast(`<b>Thành công</b><br>${F.code ? 'Cập nhật thành công!' : 'Thêm mới thành công!'}`);
    location.hash = '#/' + mtHref({ code });
  }

  /* ---------- Chi tiết ---------- */
  function mtDetail(code) {
    // Theo: task-management/components/task-create (mode detail) + app-tabs (@khcn-core/ui); nút hành động bên phải hàng tiêu đề như my-task-detail
    const k = K(), x = mtOf(code);
    if (!x || !canSee(x)) return `<div class="pg">${head({ title: 'Chi tiết phiếu mượn trả tài sản', back: 'qlts/muon-tra', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy phiếu hoặc bạn không có quyền xem.')}</div>`;
    const ls = mtLines(x), st = mtStKey(x), over = mtOver(x), store = isStore();
    const canGiao = store && !x.closed && ls.some((l) => l.chua > 0), canTra = store && !x.closed && ls.some((l) => l.owe > 0);
    const info = { scr: 'SCR-QLTS-03', name: 'Chi tiết phiếu mượn trả tài sản', uc: 'Blueprint F01 SCR03–SCR05; MT-BR08…24; BBLV 01/12 §2.2',
      notes: ['Mỗi dòng theo dõi riêng <b>trạng thái giao</b> (Chưa giao / Đã giao một phần / Đã giao đủ) và <b>trạng thái trả</b> (Chưa trả / Đã trả một phần / Đã trả đủ) — tách hai trường để một dòng vừa giao một phần vừa trả một phần.',
        'Số lượng: chưa giao = yêu cầu − đã giao; đã trả = trả thực + xuất kho; còn nợ = đã giao − đã trả (MT-BR13, MT-BR16). <b>Cập nhật giao / trả hàng</b> cho một, nhiều hoặc toàn bộ dòng (chọn dòng ở bảng, không chọn thì lấy mọi dòng còn hàng) — BBLV yêu cầu cập nhật nhiều / tất cả một lúc.',
        'Mọi dòng Đã trả đủ → hệ thống <b>tự đóng phiếu</b> (MT-BR18). <b>Đóng phiếu</b> thủ công: nhập lý do, mọi dòng thành Đã trả đủ, giữ nguyên lịch sử thực tế, báo cáo tách riêng dòng đóng thủ công (GIẢ LẬP P-QLTS-03). Phiếu đã đóng chỉ xem (MT-BR21).',
        'Export đề xuất mượn / biên bản giao hàng / biên bản nhận hàng theo mẫu khách (chờ mẫu — P-QLTS-02); trình ký ngoài hệ thống, tải bản đã ký lên tab Hồ sơ (không bắt buộc).'],
      q: ['P-QLTS-01', 'P-QLTS-02', 'P-QLTS-03'], src: 'task-create (mode detail) · app-tabs · my-task-detail (nút hành động, Thao tác khác)' };
    const items = [
      mtCanEdit(x) ? `<button type="button" class="vbtn ghost" data-go="${mtHref(x)}/edit">Chỉnh sửa</button>` : '',
      `<button type="button" class="vbtn ghost" data-qlts-exp="De-xuat-muon-${x.code}.docx">Export đề xuất mượn</button>`,
      x.tx.some((y) => y.type === 'GIAO') ? `<button type="button" class="vbtn ghost" data-qlts-exp="Bien-ban-giao-hang-${x.code}.docx">Export biên bản giao hàng</button>` : '',
      x.tx.some((y) => y.type !== 'GIAO') ? `<button type="button" class="vbtn ghost" data-qlts-exp="Bien-ban-nhan-hang-${x.code}.docx">Export biên bản nhận hàng</button>` : '',
      `<button type="button" class="vbtn ghost" data-qlts-up="mt:${esc(x.code)}">Tải hồ sơ lên</button>`].filter(Boolean);
    const right = (canGiao ? `<button type="button" class="vbtn ${canTra ? 'secondary red' : 'primary'}" data-qlts-giao="${esc(x.code)}">Cập nhật giao hàng</button>` : '')
      + (canTra ? `<button type="button" class="vbtn primary" data-qlts-tra="${esc(x.code)}">Cập nhật trả hàng</button>` : '')
      + (store && !x.closed ? `<button type="button" class="vbtn secondary red" data-qlts-close="mt:${esc(x.code)}">Đóng phiếu</button>` : '') + more('mt:' + x.code, items);
    const alert = over ? `<div class="hd-alerts"><div class="hd-alert error">${icon('info')}<span>Phiếu đã quá hạn trả ${days(x.due, Q.today)} ngày (hạn ${esc(dmy(x.due))}), còn ${num(mtOwe(x))} đơn vị hàng chưa trả.</span></div></div>` : '';
    const closedTxt = x.closed ? (x.closed.manual ? `Đóng thủ công bởi ${esc(pName(x.closed.by))} lúc ${esc(dmy(x.closed.at))} — ${esc(x.closed.reason)}` : `Tự động đóng lúc ${esc(dmy(x.closed.at))} (mọi dòng đã trả đủ)`) : null;
    const tInfo = k.card('Thông tin chung', `<div class="ginfo c3">
        ${k.kv('Mã phiếu', esc(x.code))}${k.kv('Trạng thái', badge(...MT_ST[st]) + (over ? ' ' + badge('Quá hạn', 'error') : ''))}${k.kv('Đơn vị yêu cầu', esc(x.unit))}
        ${k.kv('Mục đích mượn', esc(Q.purposes[x.purpose]), 'span2')}${k.kv('Kho', esc(x.kho))}
        ${k.kv('Ngày bắt đầu mượn', esc(dmy(x.start)))}${k.kv('Hạn trả', over ? `<span class="t-err">${esc(dmy(x.due))}</span>` : esc(dmy(x.due)))}${k.kv('Đề tài / dự án', x.project ? `${projLink(x.project)} ${esc(projName(x.project))}` : null)}
        ${k.kv('Tiến độ giao', `${ls.filter((l) => l.giao >= l.qty).length}/${ls.length} dòng giao đủ`)}${k.kv('Tiến độ trả', `${ls.filter((l) => l.full || l.manual).length}/${ls.length} dòng trả đủ`)}${k.kv('Số lượng còn nợ', num(mtOwe(x)))}
        ${k.kv('Người tạo', esc(pName(x.creator)))}${k.kv('Ngày tạo', esc(dmy(x.created)))}${k.kv('Đóng phiếu', closedTxt, '')}
        ${k.kv('Ghi chú', x.note ? esc(x.note) : null, 'span3')}</div>`);
    const ids = ls.filter((l) => (l.chua > 0 || l.owe > 0)).map((l) => l.id);
    const tLines = () => k.card('Danh mục hàng hoá', `${store && !x.closed ? `<p class="cap" style="margin:-8px 0 12px">Chọn dòng để cập nhật giao / trả hàng loạt; không chọn thì cập nhật mọi dòng còn hàng.${selOf(x.code).length ? ` Đang chọn ${selOf(x.code).length} dòng.` : ''}</p>` : ''}
      ${selTable(x.code, store && !x.closed ? ids : [], [['Mã hàng', 120], ['Tên hàng', 260], ['ĐVT', 80], ['Nguồn gốc hàng', 200], ['SL yêu cầu', 100, 'r'], ['SL đã giao', 100, 'r'], ['SL chưa giao', 110, 'r'],
      ['SL trả thực', 100, 'r'], ['SL xuất kho', 100, 'r'], ['Tổng đã trả', 110, 'r'], ['SL còn nợ', 100, 'r'], ['Trạng thái giao', 160, 'c'], ['Trạng thái trả', 170, 'c'], ['Quá hạn', 100, 'c']], ls,
    (l, i) => `<td class="c">${chk(x.code, l.id, store && !x.closed && (l.chua > 0 || l.owe > 0))}</td><td class="ord">${i + 1}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td><td>${esc(l.uom)}</td>
      <td>${k.clamp(l.origin)}</td><td class="r num">${num(l.qty)}</td><td class="r num">${num(l.giao)}</td><td class="r num">${num(l.chua)}</td><td class="r num">${num(l.tra)}</td><td class="r num">${num(l.xk)}</td>
      <td class="r num">${num(l.paid)}</td><td class="r num">${l.owe > 0 && !x.closed ? `<b>${num(l.owe)}</b>` : num(l.closed ? 0 : l.owe)}</td><td class="c">${badge(...l.gSt)}</td>
      <td class="c">${badge(...l.tSt)}${l.manual ? '<div class="cap">Đóng thủ công</div>' : ''}</td><td class="c">${over && l.owe > 0 ? badge('Quá hạn', 'error') : dash}</td>`)}`);
    const TX = { GIAO: 'Giao hàng', TRA: 'Trả thực', XK: 'Xuất kho' };
    const tHist = () => k.card('Lịch sử giao trả', k.table([['Mã giao dịch', 140], ['Loại giao dịch', 130], ['Mã hàng', 120], ['Tên hàng', 260], ['Số lượng', 100, 'r'], ['Ngày thực tế', 120], ['Mã phiếu xuất kho', 150], ['Người cập nhật', 180], ['Thời gian cập nhật', 150], ['Ghi chú', 260]],
      x.tx.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
      (y) => { const l = x.lines.find((z) => z.id === y.line) || {}; return `<td>${esc(`${x.code}-${String(y.id).padStart(2, '0')}`)}</td><td>${badge(TX[y.type], y.type === 'GIAO' ? 'info' : 'success')}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td>
        <td class="r num">${num(y.qty)}</td><td class="num">${esc(dmy(y.date))}</td><td>${y.pxk ? esc(y.pxk) : dash}</td><td>${esc(pName(y.by))}</td><td class="num">${esc(dmy(y.at))}</td><td>${y.note ? k.clamp(y.note) : dash}</td>`; }));
    return `<div class="pg" data-qlts-mt="${esc(x.code)}">
      ${head({ title: 'Chi tiết phiếu mượn trả tài sản', back: 'qlts/muon-tra', lg: true, info, right })}${alert}${tInfo}
      ${k.tabs('qmt:' + x.code, [['lines', 'Danh mục hàng hoá'], ['hist', 'Lịch sử giao trả'], ['docs', 'Hồ sơ']], { lines: tLines, hist: tHist, docs: () => filesCard(x, true, `data-qlts-up="mt:${esc(x.code)}"`) })}</div>`;
  }

  /* ---------- SCR04 / SCR05 / SCR13: cập nhật giao / trả hàng loạt (vht-modal + bảng nhập) ---------- */
  function qtyDlg(o) {
    /* o = { title, rows: [{ id, mcode, name, uom, cols: [số…], max }], colHead: [[nhãn, rộng]], maxLabel, inLabel, dateLabel, kinds?, fillLabel, onOk(date, kind, pxk, note, [{ id, qty }]) } */
    let kind = o.kinds ? o.kinds[0][0] : null;
    const pre = o.pre || [];
    const sel0 = new Set(pre.length ? pre : o.rows.map((r) => r.id));
    const kindSel = () => vSelect({ id: 'qlts-dlg-kind', value: kind, options: o.kinds.map(([value, label]) => ({ value, label })), onChange: (v) => { kind = v; m.el.querySelector('[data-qlts-kind]').innerHTML = kindSel(); m.el.querySelector('[data-qlts-pxk]').hidden = kind !== 'XK'; } });
    const m = vModal({ title: o.title, size: 'xl', body: `<div data-qlts-dlg>
        <div class="grid3">
          <div class="vfield"><div class="lr"><label>${o.dateLabel}</label><span class="req">*</span></div>${vDate('data-qlts-date', dmy(Q.today))}<p class="msg" data-qlts-date-err hidden></p></div>
          ${o.kinds ? `<div class="vfield"><div class="lr"><label>Loại trả hàng</label><span class="req">*</span></div><div data-qlts-kind>${kindSel()}</div></div>
            <div class="vfield" data-qlts-pxk hidden><div class="lr"><label>Mã phiếu xuất kho</label></div><input class="vctl" data-qlts-pxk-v maxlength="50" placeholder="Nhập mã phiếu xuất kho để đối chiếu"></div>` : ''}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:4px 0 8px"><span class="cap">Chỉ hiện dòng còn ${esc(o.maxLabel.toLowerCase())}. Bỏ chọn dòng không cập nhật lần này.</span>
          <button type="button" class="vbtn secondary" data-qlts-fill>${esc(o.fillLabel)}</button></div>
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="c" style="width:48px"><input type="checkbox" data-qlts-dall checked aria-label="Chọn tất cả"></th><th class="ord">STT</th><th style="min-width:110px">Mã hàng</th><th style="min-width:240px">Tên hàng</th><th style="min-width:70px">ĐVT</th>
          ${o.colHead.map(([h, w]) => `<th class="r" style="min-width:${w}px">${h}</th>`).join('')}<th class="r" style="min-width:110px">${esc(o.maxLabel)}</th><th class="r" style="min-width:140px">${esc(o.inLabel)} <span class="req">*</span></th></tr></thead>
          <tbody>${o.rows.map((r, i) => `<tr data-qlts-r="${r.id}"><td class="c"><input type="checkbox" data-qlts-on="${r.id}" ${sel0.has(r.id) ? 'checked' : ''}></td><td class="ord">${i + 1}</td><td>${r.mcode ? esc(r.mcode) : dash}</td><td>${esc(r.name)}</td><td>${esc(r.uom)}</td>
            ${r.cols.map((c) => `<td class="r num">${num(c)}</td>`).join('')}<td class="r num">${num(r.max)}</td>
            <td class="r"><input class="vctl num r" style="width:110px" inputmode="decimal" data-qlts-q="${r.id}" placeholder="0" ${sel0.has(r.id) ? '' : 'disabled'}><div class="t-err" data-qlts-qe="${r.id}" hidden></div></td></tr>`).join('')}</tbody></table></div>
        <div class="vfield" style="margin-top:12px"><div class="lr"><label>Ghi chú</label></div><textarea class="vctl" rows="2" maxlength="1000" data-qlts-note placeholder="Nhập ghi chú"></textarea></div></div>`,
    actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qlts-ok>Xác nhận</button>' });
    const $ = (s) => m.el.querySelector(s), $$ = (s) => [...m.el.querySelectorAll(s)];
    m.el.addEventListener('change', (e) => {
      const on = e.target.closest('[data-qlts-on]');
      if (on) { const q = $(`[data-qlts-q="${on.dataset.qltsOn}"]`); q.disabled = !on.checked; if (!on.checked) q.value = ''; }
      if (e.target.closest('[data-qlts-dall]')) { const c = e.target.checked; $$('[data-qlts-on]').forEach((x) => { x.checked = c; $(`[data-qlts-q="${x.dataset.qltsOn}"]`).disabled = !c; }); }
    });
    $('[data-qlts-fill]').onclick = () => $$('[data-qlts-on]').forEach((x) => { if (x.checked) { const r = o.rows.find((y) => String(y.id) === x.dataset.qltsOn); $(`[data-qlts-q="${r.id}"]`).value = r.max; } });
    $('[data-qlts-ok]').onclick = () => {
      let ok = true;
      const date = fromDmy($('[data-qlts-date]').value), de = $('[data-qlts-date-err]');
      de.hidden = !!date && date <= Q.today; de.textContent = !date ? 'Ngày phải đúng định dạng DD/MM/YYYY.' : 'Ngày thực tế không được sau ngày hiện tại.';
      if (!de.hidden) ok = false;
      const out = [];
      $$('[data-qlts-on]').forEach((x) => {
        if (!x.checked) return;
        const r = o.rows.find((y) => String(y.id) === x.dataset.qltsOn), raw = $(`[data-qlts-q="${r.id}"]`).value.trim(), q = num0(raw), er = $(`[data-qlts-qe="${r.id}"]`);
        const msg = !raw ? 'Nhập số lượng.' : !(q > 0) ? 'Số lượng phải lớn hơn 0.' : q > r.max ? `Không vượt ${num(r.max)}.` : '';
        er.hidden = !msg; er.textContent = msg;
        if (msg) ok = false; else out.push({ id: r.id, qty: q });
      });
      if (ok && !out.length) { toast('Bạn cần chọn ít nhất một dòng hàng hoá để cập nhật.', 'warn'); return; }
      if (!ok) return;
      m.close();
      o.onOk(date, kind, o.kinds ? ($('[data-qlts-pxk-v]') || {}).value || '' : '', $('[data-qlts-note]').value.trim(), out);
    };
  }
  function mtGiao(code) {
    const x = mtOf(code), ls = mtLines(x).filter((l) => l.chua > 0), pre = selOf(code).filter((id) => ls.some((l) => l.id === id));
    qtyDlg({ title: 'Cập nhật giao hàng', dateLabel: 'Ngày giao thực tế', maxLabel: 'SL chưa giao', inLabel: 'SL giao lần này', fillLabel: 'Giao toàn bộ số lượng còn lại', pre,
      colHead: [['SL yêu cầu', 100], ['SL đã giao', 100]], rows: ls.map((l) => ({ id: l.id, mcode: l.mcode, name: l.name, uom: l.uom, cols: [l.qty, l.giao], max: l.chua })),
      onOk: (date, kind, pxk, note, out) => {
        let n = Math.max(0, ...x.tx.map((y) => y.id));
        out.forEach((r) => x.tx.push({ id: ++n, type: 'GIAO', line: r.id, qty: r.qty, date, by: pid(), at: now(), note }));
        save(); SEL.clear();
        toast(`<b>Thành công</b><br>Đã cập nhật giao hàng ${out.length} dòng.`); rerender();
      } });
  }
  function mtTra(code) {
    const x = mtOf(code), ls = mtLines(x).filter((l) => l.owe > 0), pre = selOf(code).filter((id) => ls.some((l) => l.id === id));
    qtyDlg({ title: 'Cập nhật trả hàng', dateLabel: 'Ngày trả thực tế', maxLabel: 'SL còn nợ', inLabel: 'SL trả lần này', fillLabel: 'Trả toàn bộ số lượng còn nợ', pre,
      kinds: [['TRA', 'Trả thực'], ['XK', 'Xuất kho']],
      colHead: [['SL đã giao', 100], ['Tổng đã trả', 100]], rows: ls.map((l) => ({ id: l.id, mcode: l.mcode, name: l.name, uom: l.uom, cols: [l.giao, l.paid], max: l.owe })),
      onOk: (date, kind, pxk, note, out) => {
        let n = Math.max(0, ...x.tx.map((y) => y.id));
        out.forEach((r) => x.tx.push(Object.assign({ id: ++n, type: kind, line: r.id, qty: r.qty, date, by: pid(), at: now(), note }, kind === 'XK' && pxk ? { pxk } : {})));
        const closed = mtAuto(x);
        save(); SEL.clear();
        toast(`<b>Thành công</b><br>Đã cập nhật trả hàng ${out.length} dòng.${closed ? ' Mọi dòng đã trả đủ — phiếu tự động đóng.' : ''}`); rerender();
      } });
  }

  /* ---------- Đóng phiếu thủ công (CM-BR08, CM-BR09) ---------- */
  function closeDlg(kind, code) {
    const x = kind === 'mt' ? mtOf(code) : ltOf(code);
    let reason = null;
    const effect = kind === 'mt' ? 'Mọi dòng hàng hoá sẽ chuyển sang <b>Đã trả đủ</b>' : 'Mọi dòng hàng hoá sẽ chuyển sang <b>Đã xuất kho</b>';
    const selO = () => ({ id: 'qlts-close-r', value: reason, options: optL(Q.closeReasons), placeholder: 'Chọn lý do đóng', onChange: (v) => { reason = v; m.el.querySelector('[data-qlts-cr]').innerHTML = vSelect(selO()); } });
    const m = vModal({ title: 'Đóng phiếu', size: 'md', body: `<div><p>Bạn chắc chắn muốn đóng phiếu <b>${esc(x.code)}</b>? ${effect}; lịch sử giao / trả thực tế được giữ nguyên. Phiếu đã đóng không cập nhật được nữa.</p>
        <div class="vfield"><div class="lr"><label>Lý do đóng</label><span class="req">*</span></div><div data-qlts-cr>${vSelect(selO())}</div><p class="msg" data-qlts-cr-err hidden>Bạn cần chọn Lý do đóng.</p></div>
        <div class="vfield"><div class="lr"><label>Ghi chú</label></div><textarea class="vctl" rows="2" maxlength="1000" data-qlts-cn placeholder="Nhập ghi chú"></textarea></div></div>`,
    actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qlts-cok>Đóng phiếu</button>' });
    m.el.querySelector('[data-qlts-cok]').onclick = () => {
      if (!reason) { m.el.querySelector('[data-qlts-cr-err]').hidden = false; return; }
      const note = m.el.querySelector('[data-qlts-cn]').value.trim();
      x.closed = { by: pid(), at: now(), reason: reason + (note ? ` — ${note}` : ''), manual: true };
      if (kind === 'lt') x.lines.forEach((l) => { if (!l.outAt) { x.log.push({ line: l.id, field: 'Đã xuất kho', from: 'Không', to: 'Có (đóng thủ công)', by: pid(), at: now(), note: reason }); l.outAt = Q.today; l.manualOut = true; } });
      save(); m.close(); SEL.clear();
      toast('<b>Thành công</b><br>Đóng phiếu thành công!'); rerender();
    };
  }

  /* =====================================================================
     F02 — Lấy hàng trước
     ===================================================================== */
  const LT_ST = { OPEN: ['Mở', 'default'], XL: ['Đang xử lý', 'info'], DONG: ['Đóng', 'success'] };
  const ltOf = (code) => db().lt.find((x) => x.code === code) || null;
  const ltAll = () => db().lt.filter(canSee);
  const ltHref = (x) => 'qlts/lay-truoc/' + encodeURIComponent(x.code);
  const ltStKey = (x) => (x.closed ? 'DONG' : x.log.length ? 'XL' : 'OPEN');
  const ltCanEdit = (x) => !x.closed && !x.log.length && (isStore() || x.creator === pid());
  const ltProg = (x) => (x.lines.length ? Math.round((100 * x.lines.filter((l) => l.outAt).length) / x.lines.length) : 0);
  const BUY_V = { CHUA_DX: 'default', DA_DX: 'info', DA_DT: 'info', DA_HD: 'warning', DA_NK: 'success' };
  /* LT-BR15: mọi dòng đã xuất kho → tự đóng. */
  function ltAuto(x) { if (!x.closed && x.lines.length && x.lines.every((l) => l.outAt)) { x.closed = { by: 'system', at: now(), reason: '', manual: false }; return true; } return false; }
  const ltLinkCell = (x) => [x.dxms ? dxLink(x.dxms) : '', x.hd ? hdLink(x.hd) : ''].filter(Boolean).join('<br>') || dash;

  function ltList() {
    // Theo: task-management (danh sách đối tượng) — khuôn listPage chung
    const k = K();
    const info = { scr: 'SCR-QLTS-06', name: 'Danh sách phiếu lấy hàng trước', uc: 'Blueprint F02 SCR06; BBLV QLTS 01/12/2026 §2.3',
      notes: ['Đề xuất lấy hàng để dùng trước khi hàng <b>chưa nhập kho</b> chính thức (LT-BR01). Thủ kho theo dõi tiến độ thủ tục mua, nhập kho, KCS, xuất kho từng dòng.',
        'Trạng thái (GIẢ LẬP — khách chưa quy định): <b>Mở</b> (chưa cập nhật tiến độ), <b>Đang xử lý</b>, <b>Đóng</b> (mọi dòng đã xuất kho — tự động, hoặc đóng thủ công). Tiến độ hoàn tất = số dòng đã xuất kho / tổng số dòng (LT-BR14).',
        '<b>Hồ sơ ĐTMS</b>: ĐXMS / hợp đồng liên quan chọn từ ĐTMS (không bắt buộc) — mở thẳng màn ĐTMS để xem tiến độ mua sắm (P-QLTS-06).'],
      q: ['P-QLTS-01', 'P-QLTS-04', 'P-QLTS-06'], src: 'task-management/task-management.component · /task-management' };
    return k.listPage({
      id: 'qlt', exp: 'Danh sach phieu lay hang truoc', title: 'Danh sách phiếu lấy hàng trước', ph: 'Tìm kiếm theo mã phiếu, tên hàng hoá, đơn hàng', info,
      right: canCreate() ? `<button class="vbtn primary" data-go="qlts/lay-truoc/create">${icon('add')} Thêm mới</button>` : '',
      rows: () => ltAll().slice().sort((a, b) => (a.code < b.code ? 1 : -1)),
      kwText: (x) => `${x.code} ${x.order} ${x.dxms || ''} ${x.hd || ''} ${x.lines.map((l) => `${l.mcode} ${l.name}`).join(' ')}`,
      empty: () => ({ unit: null, reason: null, receiver: null, project: null, st: [], from: '', to: '' }),
      match: (x, f) => (!f.unit || x.unit === f.unit) && (!f.reason || x.reason === f.reason) && (!f.receiver || x.receiver === f.receiver) && (!f.project || x.project === f.project) && k.inSet(f.st, ltStKey(x))
        && (!fromDmy(f.from) || x.created.slice(0, 10) >= fromDmy(f.from)) && (!fromDmy(f.to) || x.created.slice(0, 10) <= fromDmy(f.to)),
      adv: (txt, sel, range) => `${sel('unit', 'Đơn vị yêu cầu', { options: optL(Q.units) })}${sel('reason', 'Lý do lấy hàng trước', { options: opt(Q.reasons) })}
        ${sel('receiver', 'Người nhận hàng', { options: D.personas.filter((p) => !p.sx && !p.all && p.id !== 'td').map((p) => ({ value: p.id, label: `${p.name} — ${p.unit}` })) })}
        ${sel('project', 'Đề tài / dự án', { options: projOpts() })}${sel('st', 'Trạng thái phiếu', { multi: true, searchable: false, options: Object.entries(LT_ST).map(([value, [label]]) => ({ value, label })) })}
        ${range('from', 'to', 'Ngày tạo')}`,
      cols: [['Thao tác', 90, 'c'], ['Trạng thái', 120, 'c'], ['Mã phiếu', 120], ['Ngày tạo', 150], ['Đơn vị yêu cầu', 200], ['Lý do lấy hàng trước', 260], ['Người nhận hàng', 170], ['Đơn hàng', 200],
        ['Hồ sơ ĐTMS', 150], ['Đề tài / dự án', 150], ['Tổng số dòng', 110, 'r'], ['Đã nhập kho', 110, 'r'], ['Đã KCS', 90, 'r'], ['Đã xuất kho', 110, 'r'], ['Tiến độ hoàn tất', 130, 'r']],
      href: ltHref,
      cell: (x) => `<td class="c"><div class="acts">${ltCanEdit(x) ? ibtn('edit', 'Sửa', `data-go="${ltHref(x)}/edit"`) : ''}</div></td><td class="c">${badge(...LT_ST[ltStKey(x)])}</td>
        <td><a class="link" data-go="${ltHref(x)}">${esc(x.code)}</a></td><td class="num">${esc(dmy(x.created))}</td><td>${k.clamp(x.unit)}</td><td>${k.clamp(Q.reasons[x.reason])}</td><td>${k.clamp(pName(x.receiver))}</td>
        <td>${x.order ? k.clamp(x.order) : dash}</td><td>${ltLinkCell(x)}</td><td>${projLink(x.project)}</td><td class="r num">${x.lines.length}</td><td class="r num">${x.lines.filter((l) => l.inAt).length}</td>
        <td class="r num">${x.lines.filter((l) => l.kcs).length}</td><td class="r num">${x.lines.filter((l) => l.outAt).length}</td><td class="r num">${ltProg(x)}%</td>`,
    });
  }
  const LT_COLS = [['Mã hàng hoá', 150, 'mcode'], ['Tên hàng hoá', 320, 'name', true], ['Đơn vị tính', 120, 'uom', true], ['Số lượng', 130, 'qty', true, 'num'], ['Ghi chú', 260, 'note']];
  /* Gợi ý lý do theo hồ sơ ĐTMS đã chọn (P-QLTS-06): có hợp đồng → R04, có ĐXMS → R02. Người dùng vẫn đổi được. */
  const suggestReason = () => (F.v.hd ? 'R04' : F.v.dxms ? 'R02' : null);
  function ltForm() {
    // Theo: task-create (create / edit) + bảng nhập dòng
    const x = F.code ? ltOf(F.code) : null, back = x ? ltHref(x) : 'qlts/lay-truoc';
    if (x && !ltCanEdit(x)) return `<div class="pg">${head({ title: 'Chỉnh sửa phiếu lấy hàng trước', back, lg: true })}${K().emptyCard('Thông tin chung', 'Phiếu đã cập nhật tiến độ hoặc đã đóng, không chỉnh sửa được.')}</div>`;
    const info = { scr: 'SCR-QLTS-07', name: x ? 'Chỉnh sửa phiếu lấy hàng trước' : 'Thêm mới phiếu lấy hàng trước', uc: 'Blueprint F02 SCR07; LT-BR02…07',
      notes: ['Lý do chọn một trong bốn giá trị khách quy định (LT-BR04); tình trạng mua của từng dòng khởi tạo theo lý do (LT-BR05). Cho phép tạo khi chưa có thông tin đơn hàng (LT-BR06).',
        '<b>Hồ sơ ĐTMS liên quan</b> (đề xuất nối ĐTMS — P-QLTS-06): chọn ĐXMS và / hoặc hợp đồng đã có trên ĐTMS; chọn hợp đồng thì gợi ý lý do "Đã ký hợp đồng nhưng chưa nhập kho", chọn ĐXMS thì gợi ý "Đã có đề xuất mua nhưng chưa chọn đối tác". Thật: API đọc danh sách ĐXMS / hợp đồng của ĐTMS theo quyền.',
        'Nhập Excel danh mục hàng hoá là đề xuất bổ sung để đồng nhất với mượn trả.'],
      q: ['P-QLTS-04', 'P-QLTS-06'], src: 'task-management/components/task-create · /task-management/create' };
    const sug = suggestReason();
    const after = () => { const s = suggestReason(); if (s && (!F.v.reason || ['R01', 'R02'].includes(F.v.reason))) F.v.reason = s; };
    return `<form class="pg" data-qlts-form="lt">
      ${head({ title: x ? 'Chỉnh sửa phiếu lấy hàng trước' : 'Thêm mới phiếu lấy hàng trước', back, lg: true, info,
    right: `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button><button type="submit" class="vbtn primary">Lưu</button>` })}
      <section class="vcard"><h3>Thông tin chung</h3><div class="grid3">
        ${fld('Mã phiếu', `<input class="vctl" value="${x ? esc(x.code) : ''}" placeholder="Hệ thống tự sinh" disabled>`)}
        ${fld('Đơn vị yêu cầu', fSel('unit', optL(Q.units), { ph: 'Chọn đơn vị yêu cầu' }), 'unit', { req: true })}
        ${fld('Người nhận hàng', fSel('receiver', D.personas.filter((p) => !p.sx && !p.all && p.id !== 'td').map((p) => ({ value: p.id, label: `${p.name} — ${p.unit}` })), { ph: 'Chọn người nhận hàng', x: { searchable: true } }), 'receiver', { req: true })}
        ${fld('ĐXMS liên quan', fSel('dxms', dxmsAll().map((d) => ({ value: d.code, label: `${d.code} — ${d.title}` })), { ph: 'Chọn ĐXMS trên ĐTMS', clear: true, after, x: { searchable: true } }), 'dxms')}
        ${fld('Hợp đồng liên quan', fSel('hd', hdAll().map((h) => ({ value: h.code, label: `${h.code} — ${h.title}` })), { ph: 'Chọn hợp đồng trên ĐTMS', clear: true, after, x: { searchable: true } }), 'hd')}
        ${fld('Nhận từ đơn hàng nào', fInp('order', 'Nhập mã hoặc thông tin đơn hàng'), 'order')}
        ${fld('Lý do', fSel('reason', opt(Q.reasons), { ph: 'Chọn lý do lấy hàng trước' }) + (sug ? `<p class="cap" style="margin-top:4px">Gợi ý theo hồ sơ ĐTMS: ${esc(Q.reasons[sug])}</p>` : ''), 'reason', { req: true, cls: 'span2' })}
        ${fld('Đề tài / dự án', fSel('project', projOpts(), { ph: 'Chọn đề tài / dự án', clear: true, x: { searchable: true } }), 'project')}
        ${fld('Mục đích', fArea('purpose', 'Nhập mục đích lấy hàng sử dụng trước'), 'purpose', { req: true, cls: 'span3' })}
        ${fld('Ghi chú', fArea('note', 'Nhập ghi chú'), 'note', { cls: 'span3' })}</div></section>
      ${linesCard('Danh mục hàng hoá lấy trước', LT_COLS)}${attachCard()}</form>`;
  }
  function ltSave() {
    keep();
    const v = F.v, e = F.err = {};
    if (!v.unit) e.unit = 'Bạn cần chọn Đơn vị yêu cầu.';
    if (!v.reason) e.reason = 'Bạn cần chọn Lý do.';
    if (!v.receiver) e.receiver = 'Bạn cần chọn Người nhận hàng.';
    if (!String(v.purpose || '').trim()) e.purpose = 'Bạn cần nhập Mục đích.';
    const lines = checkLines(LT_COLS);
    if (Object.keys(e).length) { rerender(); return; }
    const x = F.code ? ltOf(F.code) : null;
    const buy = Q.buyOfReason[v.reason];
    const data = { unit: v.unit, reason: v.reason, receiver: v.receiver, order: String(v.order || '').trim(), purpose: String(v.purpose).trim(), project: v.project || null, dxms: v.dxms || null, hd: v.hd || null,
      note: String(v.note || '').trim(), files: (v.files || []).map((f) => ({ name: f.name, kind: f.kind || 'DX', by: f.by, at: f.at })),
      lines: lines.map((l) => ({ id: l.id, mcode: l.mcode, name: l.name, uom: l.uom, qty: l.qty, note: l.note, buy, inAt: null, kcs: false, outAt: null, upd: null })) };
    let code = F.code;
    if (x) Object.assign(x, data);
    else { code = nextCode('LT', db().lt); db().lt.unshift(Object.assign({ code, creator: pid(), created: now(), closed: null, log: [] }, data)); }
    save();
    toast(`<b>Thành công</b><br>${F.code ? 'Cập nhật thành công!' : 'Thêm mới thành công!'}`);
    location.hash = '#/' + ltHref({ code });
  }
  function ltDetail(code) {
    // Theo: task-create (mode detail) + app-tabs; nút hành động bên phải hàng tiêu đề như my-task-detail
    const k = K(), x = ltOf(code);
    if (!x || !canSee(x)) return `<div class="pg">${head({ title: 'Chi tiết phiếu lấy hàng trước', back: 'qlts/lay-truoc', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy phiếu hoặc bạn không có quyền xem.')}</div>`;
    const store = isStore(), open = store && !x.closed;
    const info = { scr: 'SCR-QLTS-08', name: 'Chi tiết phiếu lấy hàng trước', uc: 'Blueprint F02 SCR08–SCR09; LT-BR08…20; BBLV 01/12 §2.3',
      notes: ['Từng dòng theo dõi <b>tình trạng mua</b> (Chưa có đề xuất mua → Đã có đề xuất mua → Đã chọn đối tác → Đã ký hợp đồng → Đã nhập kho) và các mốc <b>đã nhập kho</b> (kèm ngày), <b>đã KCS</b>, <b>đã xuất kho</b> (kèm ngày). Tình trạng Đã nhập kho ⇔ Đã nhập kho = Có (LT-BR10); ngày xuất kho không trước ngày nhập kho (LT-BR12).',
        '<b>Cập nhật tiến độ</b> cho một hoặc nhiều dòng cùng lúc (LT-BR13); mỗi thay đổi ghi vào Lịch sử cập nhật (LT-BR18). Mọi dòng đã xuất kho → tự đóng phiếu (LT-BR15); đóng thủ công đặt mọi dòng thành Đã xuất kho (LT-BR16, P-QLTS-03).',
        'Card <b>Hồ sơ mua sắm trên ĐTMS</b>: ĐXMS / hợp đồng liên quan và trạng thái hợp đồng đọc từ ĐTMS; bấm mã mở màn ĐTMS (P-QLTS-06). Chỉ theo mốc hoàn thành, chưa theo số lượng nhập / xuất từng phần (P-QLTS-04).'],
      q: ['P-QLTS-01', 'P-QLTS-03', 'P-QLTS-04', 'P-QLTS-06'], src: 'task-create (mode detail) · app-tabs · my-task-detail' };
    const items = [ltCanEdit(x) ? `<button type="button" class="vbtn ghost" data-go="${ltHref(x)}/edit">Chỉnh sửa</button>` : '',
      `<button type="button" class="vbtn ghost" data-qlts-exp="De-xuat-lay-hang-truoc-${x.code}.docx">Export đề xuất lấy hàng trước</button>`,
      `<button type="button" class="vbtn ghost" data-qlts-up="lt:${esc(x.code)}">Tải hồ sơ lên</button>`].filter(Boolean);
    const right = (open ? `<button type="button" class="vbtn primary" data-qlts-prog="${esc(x.code)}">Cập nhật tiến độ</button><button type="button" class="vbtn secondary red" data-qlts-close="lt:${esc(x.code)}">Đóng phiếu</button>` : '') + more('lt:' + x.code, items);
    const closedTxt = x.closed ? (x.closed.manual ? `Đóng thủ công bởi ${esc(pName(x.closed.by))} lúc ${esc(dmy(x.closed.at))} — ${esc(x.closed.reason)}` : `Tự động đóng lúc ${esc(dmy(x.closed.at))} (mọi dòng đã xuất kho)`) : null;
    const tInfo = k.card('Thông tin chung', `<div class="ginfo c3">
        ${k.kv('Mã phiếu', esc(x.code))}${k.kv('Trạng thái', badge(...LT_ST[ltStKey(x)]))}${k.kv('Tiến độ hoàn tất', `${ltProg(x)}% (${x.lines.filter((l) => l.outAt).length}/${x.lines.length} dòng đã xuất kho)`)}
        ${k.kv('Đơn vị yêu cầu', esc(x.unit))}${k.kv('Lý do lấy hàng trước', esc(Q.reasons[x.reason]), 'span2')}
        ${k.kv('Người nhận hàng', esc(pName(x.receiver)))}${k.kv('Nhận từ đơn hàng', x.order ? esc(x.order) : null)}${k.kv('Đề tài / dự án', x.project ? `${projLink(x.project)} ${esc(projName(x.project))}` : null)}
        ${k.kv('Mục đích', esc(x.purpose), 'span3')}
        ${k.kv('Người tạo', esc(pName(x.creator)))}${k.kv('Ngày tạo', esc(dmy(x.created)))}${k.kv('Đóng phiếu', closedTxt)}
        ${k.kv('Ghi chú', x.note ? esc(x.note) : null, 'span3')}</div>`);
    const d = dxmsOf(x.dxms), h = hdOf(x.hd);
    const link = x.dxms || x.hd ? k.card('Hồ sơ mua sắm trên ĐTMS', k.table([['Loại hồ sơ', 140], ['Mã hồ sơ', 160], ['Tên', 420], ['Nhà cung cấp', 260], ['Trạng thái', 170, 'c']],
      [x.dxms ? ['Đề xuất mua sắm', dxLink(x.dxms), d ? d.title : '', '', d ? badge('Đã có trên ĐTMS', 'info') : dash] : null,
        x.hd ? ['Hợp đồng', hdLink(x.hd), h ? h.title : '', h ? k.nccName(h.ncc) : '', hdStBadge(h)] : null].filter(Boolean),
      (r) => `<td>${r[0]}</td><td>${r[1]}</td><td>${r[2] ? k.clamp(r[2]) : dash}</td><td>${r[3] ? k.clamp(r[3]) : dash}</td><td class="c">${r[4]}</td>`), 'Dữ liệu đọc từ ĐTMS') : '';
    const ids = x.closed || !store ? [] : x.lines.filter((l) => !l.outAt).map((l) => l.id);
    const tLines = () => k.card('Danh mục hàng hoá', selTable(x.code, ids, [['Mã hàng', 120], ['Tên hàng', 260], ['ĐVT', 80], ['Số lượng', 100, 'r'], ['Tình trạng', 190, 'c'], ['Đã nhập kho', 110, 'c'], ['Ngày nhập kho', 120],
      ['Đã KCS', 90, 'c'], ['Đã xuất kho', 110, 'c'], ['Ngày xuất kho', 120], ['Ghi chú', 220], ['Cập nhật lần cuối', 150]], x.lines,
    (l, i) => `<td class="c">${chk(x.code, l.id, ids.includes(l.id))}</td><td class="ord">${i + 1}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td><td>${esc(l.uom)}</td><td class="r num">${num(l.qty)}</td>
      <td class="c">${badge(Q.buySt[l.buy], BUY_V[l.buy])}</td><td class="c">${l.inAt ? 'Có' : 'Không'}</td><td class="num">${l.inAt ? esc(dmy(l.inAt)) : dash}</td><td class="c">${l.kcs ? 'Có' : 'Không'}</td>
      <td class="c">${l.outAt ? 'Có' : 'Không'}${l.manualOut ? '<div class="cap">Đóng thủ công</div>' : ''}</td><td class="num">${l.outAt ? esc(dmy(l.outAt)) : dash}</td><td>${l.note ? k.clamp(l.note) : dash}</td><td class="num">${l.upd ? esc(dmy(l.upd)) : dash}</td>`)
      + (open ? `<p class="cap" style="margin-top:8px">Chọn dòng để cập nhật tiến độ hàng loạt; không chọn thì mở hộp thoại với mọi dòng chưa xuất kho.</p>` : ''));
    const tLog = () => k.card('Lịch sử cập nhật', k.table([['Tên hàng', 260], ['Trường thay đổi', 160], ['Giá trị trước', 180], ['Giá trị sau', 180], ['Người cập nhật', 180], ['Thời gian cập nhật', 150], ['Ghi chú', 240]],
      x.log.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
      (g) => { const l = x.lines.find((z) => z.id === g.line) || {}; return `<td>${k.clamp(l.name)}</td><td>${esc(g.field)}</td><td>${g.from ? esc(g.from) : dash}</td><td>${esc(g.to)}</td><td>${esc(pName(g.by))}</td><td class="num">${esc(dmy(g.at))}</td><td>${g.note ? k.clamp(g.note) : dash}</td>`; }));
    return `<div class="pg" data-qlts-lt="${esc(x.code)}">
      ${head({ title: 'Chi tiết phiếu lấy hàng trước', back: 'qlts/lay-truoc', lg: true, info, right })}${tInfo}${link}
      ${k.tabs('qlt:' + x.code, [['lines', 'Danh mục hàng hoá'], ['log', 'Lịch sử cập nhật'], ['docs', 'Hồ sơ']], { lines: tLines, log: tLog, docs: () => filesCard(x, true, `data-qlts-up="lt:${esc(x.code)}"`) })}</div>`;
  }
  /* SCR09 — Cập nhật tiến độ (hàng loạt). Trường để trống = giữ nguyên với dòng chọn nhiều. */
  function ltProgDlg(code) {
    const x = ltOf(code), cand = x.lines.filter((l) => !l.outAt), pre = selOf(code).filter((id) => cand.some((l) => l.id === id));
    const lines = (pre.length ? cand.filter((l) => pre.includes(l.id)) : cand);
    if (!lines.length) { toast('Không còn dòng hàng hoá chưa xuất kho.', 'warn'); return; }
    const one = lines.length === 1 ? lines[0] : null;
    const same = (f) => lines.every((l) => l[f] === lines[0][f]);
    let buy = same('buy') ? lines[0].buy : null;
    const tri = (f) => (lines.every((l) => !!l[f]) ? 'Y' : lines.every((l) => !l[f]) ? 'N' : '');
    const st = { in: tri('inAt'), kcs: tri('kcs'), out: 'N' };
    const yn = (key, label) => `<div class="vfield"><div class="lr"><label>${label}</label></div><div class="vradio" data-qlts-yn="${key}">
        ${[['Y', 'Có'], ['N', 'Không']].concat(one ? [] : [['', 'Giữ nguyên']]).map(([v, l]) => window.UI.vRadio(l, st[key] === v, `data-qlts-ynv="${key}:${v}"`)).join('')}</div></div>`;
    const buySel = () => vSelect({ id: 'qlts-buy', value: buy, options: (one ? [] : [{ value: '', label: 'Giữ nguyên' }]).concat(opt(Q.buySt)), placeholder: 'Giữ nguyên', onChange: (v) => { buy = v || null; if (buy === 'DA_NK') st.in = 'Y'; draw(); } });
    const m = vModal({ title: 'Cập nhật tiến độ xử lý', size: 'lg', body: '<div data-qlts-pg></div>',
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qlts-pg-ok>Xác nhận</button>' });
    const box = m.el.querySelector('[data-qlts-pg]');
    const val = { inAt: one && one.inAt ? dmy(one.inAt) : dmy(Q.today), outAt: dmy(Q.today), note: '' };
    function draw() {
      const g = (s) => box.querySelector(s);
      if (g('[data-qlts-in-d]')) val.inAt = g('[data-qlts-in-d]').value; if (g('[data-qlts-out-d]')) val.outAt = g('[data-qlts-out-d]').value; if (g('[data-qlts-pg-n]')) val.note = g('[data-qlts-pg-n]').value;
      box.innerHTML = `<div class="vfield"><div class="lr"><label>Danh mục hàng hoá</label></div><div class="cap">${lines.map((l) => esc(`${l.name} (${num(l.qty)} ${l.uom})`)).join('; ')}</div></div>
        <div class="grid2">
          <div class="vfield"><div class="lr"><label>Tình trạng</label></div><div data-qlts-buy>${buySel()}</div></div><div></div>
          ${yn('in', 'Đã nhập kho')}${st.in === 'Y' ? `<div class="vfield"><div class="lr"><label>Ngày nhập kho</label><span class="req">*</span></div>${vDate('data-qlts-in-d', val.inAt)}</div>` : '<div></div>'}
          ${yn('kcs', 'Đã KCS')}<div></div>
          ${yn('out', 'Đã xuất kho')}${st.out === 'Y' ? `<div class="vfield"><div class="lr"><label>Ngày xuất kho</label><span class="req">*</span></div>${vDate('data-qlts-out-d', val.outAt)}</div>` : '<div></div>'}</div>
        <div class="vfield"><div class="lr"><label>Ghi chú</label></div><textarea class="vctl" rows="2" maxlength="1000" data-qlts-pg-n placeholder="Nhập ghi chú">${esc(val.note)}</textarea></div>
        <p class="t-err" data-qlts-pg-err hidden></p>`;
    }
    draw();
    box.addEventListener('click', (e) => { const r = e.target.closest('[data-qlts-ynv]'); if (!r) return; const [key, v] = r.dataset.qltsYnv.split(':'); st[key] = v; if (key === 'in' && v === 'Y') buy = 'DA_NK'; if (key === 'in' && v === 'N' && buy === 'DA_NK') buy = 'DA_HD'; draw(); });
    m.el.querySelector('[data-qlts-pg-ok]').onclick = () => {
      draw();
      const err = (t) => { const p = box.querySelector('[data-qlts-pg-err]'); p.hidden = false; p.textContent = t; };
      const inD = st.in === 'Y' ? fromDmy(val.inAt) : null, outD = st.out === 'Y' ? fromDmy(val.outAt) : null;
      if (st.in === 'Y' && !inD) return err('Ngày nhập kho phải đúng định dạng DD/MM/YYYY (LT-BR09).');
      if (st.out === 'Y' && !outD) return err('Ngày xuất kho phải đúng định dạng DD/MM/YYYY (LT-BR11).');
      if ((inD && inD > Q.today) || (outD && outD > Q.today)) return err('Ngày nhập / xuất kho không được sau ngày hiện tại.');
      if (outD && lines.some((l) => (inD || l.inAt) && outD < (inD || l.inAt))) return err('Ngày xuất kho không được trước ngày nhập kho.');
      if (buy && buy !== 'DA_NK' && st.in === 'Y') return err('Tình trạng phải là "Đã nhập kho" khi Đã nhập kho = Có.');
      const at = now(), note = val.note.trim();
      let n = 0;
      lines.forEach((l0) => {
        const l = x.lines.find((z) => z.id === l0.id), log = (field, from, to) => { if (from !== to) { x.log.push({ line: l.id, field, from, to, by: pid(), at, note }); n += 1; } };
        let b = buy || l.buy;
        if (st.in === 'Y') b = 'DA_NK'; else if (st.in === 'N' && b === 'DA_NK') b = 'DA_HD';
        log('Tình trạng', Q.buySt[l.buy], Q.buySt[b]); l.buy = b;
        if (st.in) { const nv = st.in === 'Y' ? inD : null; log('Đã nhập kho', l.inAt ? `Có (${dmy(l.inAt)})` : 'Không', nv ? `Có (${dmy(nv)})` : 'Không'); l.inAt = nv; }
        if (st.kcs) { log('Đã KCS', l.kcs ? 'Có' : 'Không', st.kcs === 'Y' ? 'Có' : 'Không'); l.kcs = st.kcs === 'Y'; }
        if (st.out === 'Y') { log('Đã xuất kho', 'Không', `Có (${dmy(outD)})`); l.outAt = outD; }
        l.upd = at;
      });
      if (!n) return err('Chưa có thay đổi nào để cập nhật.');
      const closed = ltAuto(x);
      save(); m.close(); SEL.clear();
      toast(`<b>Thành công</b><br>Đã cập nhật tiến độ ${lines.length} dòng.${closed ? ' Mọi dòng đã xuất kho — phiếu tự động đóng.' : ''}`); rerender();
      return null;
    };
  }

  /* =====================================================================
     F03 — Nợ hàng theo phiếu NXK
     ===================================================================== */
  const NH_ST = { NEW: ['Chưa xử lý', 'warning'], XL: ['Đang xử lý', 'info'], DONE: ['Đã hoàn tất', 'success'] };
  const nhOf = (code) => db().nh.find((x) => x.code === code) || null;
  const nhAll = () => (isStore() ? db().nh : db().nh.filter((x) => x.party === myUnit() || x.creator === pid()));
  const nhHref = (x) => 'qlts/no-hang/' + encodeURIComponent(x.code);
  function nhLine(x, l) { const extra = sum(x.tx.filter((y) => y.line === l.id), (y) => y.qty), owe0 = l.req - l.given0, owe = owe0 - extra;
    return Object.assign({}, l, { owe0, extra, owe, st: extra <= 0 ? ['Chưa giao bổ sung', 'warning'] : owe > 0 ? ['Đã giao bổ sung một phần', 'info'] : ['Hết nợ', 'success'] }); }
  const nhLines = (x) => x.lines.map((l) => nhLine(x, l));
  const nhStKey = (x) => (nhLines(x).every((l) => l.owe <= 0) ? 'DONE' : x.tx.length ? 'XL' : 'NEW');
  /* Bên nợ / bên được nợ theo loại (GIẢ LẬP P-QLTS-05). */
  const debtor = (x) => (x.kind === 'XUAT' ? x.kho : x.party), creditor = (x) => (x.kind === 'XUAT' ? x.party : x.kho);
  const nhCanEdit = (x) => !x.tx.length && isStore();
  const lastUpd = (x) => (x.tx.length ? x.tx.map((y) => y.at).sort().pop() : x.created);
  function nhList() {
    const k = K();
    const info = { scr: 'SCR-QLTS-10', name: 'Danh sách giao dịch nợ hàng theo phiếu NXK', uc: 'Blueprint F03 SCR10; BBLV QLTS 01/12/2026 §2.4',
      notes: ['Một giao dịch nợ hàng ứng với <b>một mã phiếu nhập / xuất kho</b> — không tạo trùng cho cùng phiếu (NH-BR03). Hai loại: <b>Nợ hàng nhập kho</b> (bên giao nợ kho) và <b>Nợ hàng xuất kho</b> (kho nợ đơn vị nhận) — GIẢ LẬP P-QLTS-05.',
        'Trạng thái tự tính: <b>Chưa xử lý</b> (chưa giao / trả bổ sung), <b>Đang xử lý</b>, <b>Đã hoàn tất</b> (mọi dòng hết nợ — NH-BR14). Số lượng không cộng chéo đơn vị tính; cột hiện số dòng còn nợ (RP-BR10).',
        'Thủ kho, Phòng Quản lý tài sản lập và cập nhật; đơn vị liên quan xem giao dịch của mình (GIẢ LẬP P-QLTS-01).'],
      q: ['P-QLTS-01', 'P-QLTS-05'], src: 'task-management/task-management.component · /task-management' };
    return k.listPage({
      id: 'qnh', exp: 'Danh sach giao dich no hang NXK', title: 'Danh sách giao dịch nợ hàng theo phiếu NXK', ph: 'Tìm kiếm theo mã giao dịch, mã phiếu NXK, tên hàng hoá', info,
      right: isStore() ? `<button class="vbtn primary" data-go="qlts/no-hang/create">${icon('add')} Thêm mới</button>` : '',
      rows: () => nhAll().slice().sort((a, b) => (a.code < b.code ? 1 : -1)),
      kwText: (x) => `${x.code} ${x.slip} ${x.party} ${x.lines.map((l) => `${l.mcode} ${l.name}`).join(' ')}`,
      empty: () => ({ kind: null, slip: '', party: '', kho: null, st: [], from: '', to: '' }),
      match: (x, f) => (!f.kind || x.kind === f.kind) && k.has(f.slip, x.slip) && k.has(f.party, x.party) && (!f.kho || x.kho === f.kho) && k.inSet(f.st, nhStKey(x))
        && (!fromDmy(f.from) || x.slipDate >= fromDmy(f.from)) && (!fromDmy(f.to) || x.slipDate <= fromDmy(f.to)),
      adv: (txt, sel, range) => `${sel('kind', 'Loại nợ hàng', { searchable: false, options: opt(Q.nhKinds) })}${txt('slip', 'Mã phiếu NXK')}${txt('party', 'Đơn vị / đối tác')}
        ${sel('kho', 'Kho', { options: optL(Q.khos) })}${sel('st', 'Trạng thái', { multi: true, searchable: false, options: Object.entries(NH_ST).map(([value, [label]]) => ({ value, label })) })}${range('from', 'to', 'Ngày phiếu NXK')}`,
      cols: [['Thao tác', 90, 'c'], ['Trạng thái', 130, 'c'], ['Mã giao dịch', 130], ['Loại nợ hàng', 160], ['Mã phiếu NXK', 140], ['Ngày phiếu', 120], ['Bên nợ', 240], ['Bên được nợ', 240], ['Số dòng hàng', 110, 'r'], ['Số dòng còn nợ', 130, 'r'], ['Cập nhật gần nhất', 150], ['Người tạo', 170]],
      href: nhHref,
      cell: (x) => { const ls = nhLines(x); return `<td class="c"><div class="acts">${nhCanEdit(x) ? ibtn('edit', 'Sửa', `data-go="${nhHref(x)}/edit"`) : ''}</div></td><td class="c">${badge(...NH_ST[nhStKey(x)])}</td>
        <td><a class="link" data-go="${nhHref(x)}">${esc(x.code)}</a></td><td>${esc(Q.nhKinds[x.kind])}</td><td>${esc(x.slip)}</td><td class="num">${esc(dmy(x.slipDate))}</td><td>${k.clamp(debtor(x))}</td><td>${k.clamp(creditor(x))}</td>
        <td class="r num">${ls.length}</td><td class="r num">${ls.filter((l) => l.owe > 0).length}</td><td class="num">${esc(dmy(lastUpd(x)))}</td><td>${k.clamp(pName(x.creator))}</td>`; },
    });
  }
  const NH_COLS = [['Mã hàng hoá', 140, 'mcode'], ['Tên hàng hoá', 280, 'name', true], ['Đơn vị tính', 110, 'uom', true], ['SL yêu cầu', 120, 'req', true, 'num'], ['SL đã giao ban đầu', 150, 'given0', true, 'num'],
    ['SL nợ ban đầu', 130, 'owe0', false, 'calc', (l) => { const a = num0(l.req), b = num0(l.given0); return Number.isFinite(a) && Number.isFinite(b) && String(l.req).trim() !== '' ? num(Math.max(0, a - b)) : dash; }], ['Ghi chú', 200, 'note']];
  function nhForm() {
    const x = F.code ? nhOf(F.code) : null, back = x ? nhHref(x) : 'qlts/no-hang';
    if (!isStore() || (x && !nhCanEdit(x))) return `<div class="pg">${head({ title: x ? 'Chỉnh sửa giao dịch nợ hàng' : 'Thêm mới giao dịch nợ hàng', back, lg: true })}${K().emptyCard('Thông tin chung', x ? 'Giao dịch đã phát sinh giao / trả bổ sung, không chỉnh sửa được.' : 'Bạn không có quyền lập giao dịch nợ hàng.')}</div>`;
    const info = { scr: 'SCR-QLTS-11', name: x ? 'Chỉnh sửa giao dịch nợ hàng NXK' : 'Thêm mới giao dịch nợ hàng NXK', uc: 'Blueprint F03 SCR11; NH-BR01…09',
      notes: ['Một mã phiếu NXK chỉ có một giao dịch nợ hàng (NH-BR03). Mỗi dòng: số lượng yêu cầu > 0, số lượng đã giao ban đầu từ 0 đến số lượng yêu cầu (NH-BR05, 06); <b>nợ ban đầu = yêu cầu − đã giao ban đầu</b> tự tính (NH-BR07).',
        'Chỉ ghi nhận dòng có nợ ban đầu > 0 — dòng đã giao đủ bị bỏ khi lưu (NH-BR08); giao dịch phải có ít nhất một dòng nợ (NH-BR04).',
        'Nợ hàng nhập kho từ nhà cung cấp có thể chọn <b>hợp đồng</b> trên ĐTMS để đối chiếu (P-QLTS-06). Khi tích hợp SAP, mã phiếu NXK chọn từ chứng từ SAP thay vì nhập tay.'],
      q: ['P-QLTS-05', 'P-QLTS-06', 'P-QLTS-08'], src: 'task-management/components/task-create · /task-management/create' };
    return `<form class="pg" data-qlts-form="nh">
      ${head({ title: x ? 'Chỉnh sửa giao dịch nợ hàng' : 'Thêm mới giao dịch nợ hàng', back, lg: true, info,
    right: `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button><button type="submit" class="vbtn primary">Lưu</button>` })}
      <section class="vcard"><h3>Thông tin chung</h3><div class="grid3">
        ${fld('Mã giao dịch', `<input class="vctl" value="${x ? esc(x.code) : ''}" placeholder="Hệ thống tự sinh" disabled>`)}
        ${fld('Loại nợ hàng', fSel('kind', opt(Q.nhKinds), { ph: 'Chọn loại nợ hàng' }), 'kind', { req: true })}
        ${fld('Kho', fSel('kho', optL(Q.khos), { ph: 'Chọn kho' }), 'kho', { req: true })}
        ${fld('Mã phiếu NXK', fInp('slip', F.v.kind === 'NHAP' ? 'Nhập mã phiếu nhập kho' : 'Nhập mã phiếu xuất kho', { max: 50 }), 'slip', { req: true })}
        ${fld('Ngày phiếu', fDate('slipDate'), 'slipDate', { req: true })}
        ${fld(F.v.kind === 'NHAP' ? 'Bên giao (nhà cung cấp / đơn vị)' : 'Đơn vị nhận hàng', fInp('party', F.v.kind === 'NHAP' ? 'Nhập tên nhà cung cấp hoặc đơn vị giao' : 'Chọn hoặc nhập đơn vị nhận', { list: 'qlts-units' }) + dl('qlts-units', Q.units), 'party', { req: true })}
        ${fld('Hợp đồng liên quan', fSel('hd', hdAll().map((h) => ({ value: h.code, label: `${h.code} — ${h.title}` })), { ph: 'Chọn hợp đồng trên ĐTMS', clear: true, x: { searchable: true } }), 'hd')}
        ${fld('Đề tài / dự án', fSel('project', projOpts(), { ph: 'Chọn đề tài / dự án', clear: true, x: { searchable: true } }), 'project', { cls: 'span2' })}
        ${fld('Ghi chú', fArea('note', 'Nhập ghi chú'), 'note', { cls: 'span3' })}</div>
        <p class="cap" style="margin-top:8px">${F.v.kind === 'NHAP' ? `Bên nợ: bên giao · Bên được nợ: ${esc(F.v.kho || 'kho')}` : `Bên nợ: ${esc(F.v.kho || 'kho')} · Bên được nợ: đơn vị nhận hàng`}</p></section>
      ${linesCard('Danh mục hàng hoá phát sinh nợ', NH_COLS)}${attachCard()}</form>`;
  }
  function nhSave() {
    keep();
    const v = F.v, e = F.err = {};
    if (!v.kind) e.kind = 'Bạn cần chọn Loại nợ hàng.';
    if (!v.kho) e.kho = 'Bạn cần chọn Kho.';
    const slip = String(v.slip || '').trim();
    if (!slip) e.slip = 'Bạn cần nhập Mã phiếu NXK.';
    else if (db().nh.some((y) => y.slip.toLowerCase() === slip.toLowerCase() && y.code !== F.code)) e.slip = `Phiếu ${slip} đã có giao dịch nợ hàng ${db().nh.find((y) => y.slip.toLowerCase() === slip.toLowerCase()).code}.`;
    const sd = fromDmy(v.slipDate);
    if (!sd) e.slipDate = String(v.slipDate || '').trim() ? 'Ngày phiếu phải đúng định dạng DD/MM/YYYY.' : 'Bạn cần nhập Ngày phiếu.';
    if (!String(v.party || '').trim()) e.party = 'Bạn cần nhập thông tin bên giao / đơn vị nhận.';
    const lines = checkLines(NH_COLS, (row, bad) => { if (row.given0 > row.req) bad.push('given0'); });
    const keepL = lines.filter((l) => l.req - l.given0 > 0);
    if (!e.lines && !keepL.length) e.lines = 'Giao dịch phải có ít nhất một dòng hàng còn nợ (số lượng đã giao ban đầu nhỏ hơn số lượng yêu cầu).';
    if (Object.keys(e).length) { rerender(); return; }
    const data = { kind: v.kind, kho: v.kho, slip, slipDate: sd, party: String(v.party).trim(), hd: v.hd || null, project: v.project || null, note: String(v.note || '').trim(),
      files: (v.files || []).map((f) => ({ name: f.name, kind: f.kind || 'BBBG', by: f.by, at: f.at })), lines: keepL.map((l, i) => ({ id: i + 1, mcode: l.mcode, name: l.name, uom: l.uom, req: l.req, given0: l.given0, note: l.note })) };
    let code = F.code;
    if (code) Object.assign(nhOf(code), data);
    else { code = nextCode('NH', db().nh); db().nh.unshift(Object.assign({ code, creator: pid(), created: now(), tx: [] }, data)); }
    save();
    const dropped = lines.length - keepL.length;
    toast(`<b>Thành công</b><br>${F.code ? 'Cập nhật thành công!' : 'Thêm mới thành công!'}${dropped ? ` Bỏ ${dropped} dòng không phát sinh nợ.` : ''}`);
    location.hash = '#/' + nhHref({ code });
  }
  function nhDetail(code) {
    const k = K(), x = nhOf(code);
    if (!x || !nhAll().includes(x)) return `<div class="pg">${head({ title: 'Chi tiết giao dịch nợ hàng', back: 'qlts/no-hang', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy giao dịch hoặc bạn không có quyền xem.')}</div>`;
    const ls = nhLines(x), store = isStore(), owe = ls.some((l) => l.owe > 0);
    const info = { scr: 'SCR-QLTS-12', name: 'Chi tiết giao dịch nợ hàng NXK', uc: 'Blueprint F03 SCR12–SCR13; NH-BR10…19; BBLV 01/12 §2.4',
      notes: ['Một dòng có thể giao / trả bổ sung nhiều lần (NH-BR10); số lượng mỗi lần > 0 và không vượt số còn nợ (NH-BR11); còn nợ tính lại sau mỗi lần (NH-BR12). Số lượng đã giao ban đầu giữ nguyên, không bị ghi đè (NH-BR16).',
        'Mọi dòng hết nợ → giao dịch tự chuyển <b>Đã hoàn tất</b> và khoá cập nhật (NH-BR14, 15). Export biên bản bàn giao theo lịch sử giao / trả (NH-BR17, mẫu chờ khách — P-QLTS-02); trình ký ngoài hệ thống.'],
      q: ['P-QLTS-02', 'P-QLTS-05', 'P-QLTS-06'], src: 'task-create (mode detail) · app-tabs · my-task-detail' };
    const items = [nhCanEdit(x) ? `<button type="button" class="vbtn ghost" data-go="${nhHref(x)}/edit">Chỉnh sửa</button>` : '',
      x.tx.length ? `<button type="button" class="vbtn ghost" data-qlts-exp="Bien-ban-ban-giao-${x.code}.docx">Export biên bản bàn giao</button>` : '',
      `<button type="button" class="vbtn ghost" data-qlts-up="nh:${esc(x.code)}">Tải hồ sơ lên</button>`].filter(Boolean);
    const right = (store && owe ? `<button type="button" class="vbtn primary" data-qlts-nhgt="${esc(x.code)}">Cập nhật giao / trả</button>` : '') + more('nh:' + x.code, items);
    const tInfo = k.card('Thông tin chung', `<div class="ginfo c3">
        ${k.kv('Mã giao dịch', esc(x.code))}${k.kv('Trạng thái', badge(...NH_ST[nhStKey(x)]))}${k.kv('Loại nợ hàng', esc(Q.nhKinds[x.kind]))}
        ${k.kv('Mã phiếu NXK', esc(x.slip))}${k.kv('Ngày phiếu', esc(dmy(x.slipDate)))}${k.kv('Kho', esc(x.kho))}
        ${k.kv('Bên nợ', esc(debtor(x)))}${k.kv('Bên được nợ', esc(creditor(x)))}${k.kv('Hợp đồng liên quan', x.hd ? `${hdLink(x.hd)} ${hdOf(x.hd) ? esc(hdOf(x.hd).title) : ''}` : null)}
        ${k.kv('Đề tài / dự án', x.project ? `${projLink(x.project)} ${esc(projName(x.project))}` : null)}${k.kv('Người tạo', esc(pName(x.creator)))}${k.kv('Ngày tạo', esc(dmy(x.created)))}
        ${k.kv('Ghi chú', x.note ? esc(x.note) : null, 'span3')}</div>`);
    const ids = store ? ls.filter((l) => l.owe > 0).map((l) => l.id) : [];
    const tLines = () => k.card('Danh mục hàng nợ', selTable(x.code, ids, [['Mã hàng', 120], ['Tên hàng', 260], ['ĐVT', 80], ['SL yêu cầu', 110, 'r'], ['SL đã giao ban đầu', 150, 'r'], ['SL nợ ban đầu', 130, 'r'],
      ['SL giao / trả bổ sung', 160, 'r'], ['SL còn nợ', 110, 'r'], ['Trạng thái', 200, 'c'], ['Ghi chú', 200]], ls,
    (l, i) => `<td class="c">${chk(x.code, l.id, ids.includes(l.id))}</td><td class="ord">${i + 1}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td><td>${esc(l.uom)}</td><td class="r num">${num(l.req)}</td>
      <td class="r num">${num(l.given0)}</td><td class="r num">${num(l.owe0)}</td><td class="r num">${num(l.extra)}</td><td class="r num">${l.owe > 0 ? `<b>${num(l.owe)}</b>` : 0}</td><td class="c">${badge(...l.st)}</td><td>${l.note ? k.clamp(l.note) : dash}</td>`));
    const tHist = () => k.card('Lịch sử giao / trả bổ sung', k.table([['Mã lần giao / trả', 150], ['Mã hàng', 120], ['Tên hàng', 260], ['Số lượng', 100, 'r'], ['Ngày thực tế', 120], ['Người cập nhật', 180], ['Thời gian cập nhật', 150], ['Ghi chú', 260]],
      x.tx.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
      (y) => { const l = x.lines.find((z) => z.id === y.line) || {}; return `<td>${esc(`${x.code}-${String(y.id).padStart(2, '0')}`)}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td><td class="r num">${num(y.qty)}</td>
        <td class="num">${esc(dmy(y.date))}</td><td>${esc(pName(y.by))}</td><td class="num">${esc(dmy(y.at))}</td><td>${y.note ? k.clamp(y.note) : dash}</td>`; }));
    return `<div class="pg" data-qlts-nh="${esc(x.code)}">
      ${head({ title: 'Chi tiết giao dịch nợ hàng', back: 'qlts/no-hang', lg: true, info, right })}${tInfo}
      ${k.tabs('qnh:' + x.code, [['lines', 'Danh mục hàng nợ'], ['hist', 'Lịch sử giao / trả'], ['docs', 'Hồ sơ']], { lines: tLines, hist: tHist, docs: () => filesCard(x, store, `data-qlts-up="nh:${esc(x.code)}"`) })}</div>`;
  }
  function nhGt(code) {
    const x = nhOf(code), ls = nhLines(x).filter((l) => l.owe > 0), pre = selOf(code).filter((id) => ls.some((l) => l.id === id));
    qtyDlg({ title: 'Cập nhật giao / trả hàng nợ', dateLabel: 'Ngày giao / trả thực tế', maxLabel: 'SL còn nợ', inLabel: 'SL giao / trả lần này', fillLabel: 'Giao / trả toàn bộ số còn nợ', pre,
      colHead: [['SL nợ ban đầu', 120], ['Đã bổ sung', 110]], rows: ls.map((l) => ({ id: l.id, mcode: l.mcode, name: l.name, uom: l.uom, cols: [l.owe0, l.extra], max: l.owe })),
      onOk: (date, kind, pxk, note, out) => {
        let n = Math.max(0, ...x.tx.map((y) => y.id));
        out.forEach((r) => x.tx.push({ id: ++n, line: r.id, qty: r.qty, date, by: pid(), at: now(), note }));
        save(); SEL.clear();
        toast(`<b>Thành công</b><br>Đã cập nhật giao / trả ${out.length} dòng.${nhStKey(x) === 'DONE' ? ' Mọi dòng hết nợ — giao dịch đã hoàn tất.' : ''}`); rerender();
      } });
  }

  /* =====================================================================
     F04 — Báo cáo công nợ (SCR14–16): theo dòng hàng, drill-down về phiếu, Xuất Excel theo bộ lọc
     ===================================================================== */
  const RPT = { mt: true, lt: true, nh: true }; // RP-BR06: mặc định chỉ dòng còn công nợ
  const onlyBox = (key, label) => `<label class="vcheck" style="display:inline-flex;gap:8px;align-items:center;margin:0 0 12px"><input type="checkbox" data-qlts-only="${key}" ${RPT[key] ? 'checked' : ''}> ${esc(label)}</label>`;
  document.addEventListener('change', (e) => { const c = e.target.closest && e.target.closest('[data-qlts-only]'); if (c) { RPT[c.dataset.qltsOnly] = c.checked; rerender(); } });
  const kpi = (parts) => `<p class="cap" data-qlts-kpi style="margin:-8px 0 12px">${parts.map(([l, v]) => `${esc(l)}: <b>${num(v)}</b>`).join(' · ')}</p>`;
  function rpMt() {
    const k = K();
    const rows = mtAll().flatMap((x) => mtLines(x).filter((l) => l.giao > 0).map((l) => ({ x, l, owe: x.closed ? 0 : l.owe, over: mtOver(x) && l.owe > 0 })));
    const open = rows.filter((r) => r.owe > 0);
    const info = { scr: 'SCR-QLTS-14', name: 'Báo cáo đối chiếu công nợ mượn trả', uc: 'Blueprint F04 SCR14; RP-BR01…12; BBLV 01/12 §2.2 Output',
      notes: ['Công nợ phát sinh khi đã giao hàng và chưa trả hết số đã giao (RP-BR03). Mặc định chỉ hiện dòng còn nợ (RP-BR06); bỏ chọn để tra cả phiếu đã hoàn tất (RP-BR07).',
        'Không cộng số lượng khác đơn vị tính — tổng hợp đếm số phiếu, số dòng (RP-BR10). Cột <b>Kết thúc</b> phân biệt hoàn thành thực tế và đóng thủ công (RP-BR11). Ba báo cáo độc lập, chưa gộp công nợ chung (RP-BR12).',
        'Bấm mã phiếu mở chi tiết (RP-BR09); Xuất Excel theo bộ lọc hiện tại, không giới hạn trang (RP-BR08).'],
      q: ['P-QLTS-03'], src: 'task-management (danh sách chỉ xem) · Xuất Excel listPage' };
    return k.listPage({
      id: 'qrmt', exp: 'Doi chieu cong no muon tra', title: 'Báo cáo đối chiếu công nợ mượn trả', ph: 'Tìm kiếm theo mã phiếu, tên hàng, đơn vị', info,
      top: kpi([['Phiếu còn công nợ', new Set(open.map((r) => r.x.code)).size], ['Dòng hàng còn nợ', open.length], ['Phiếu quá hạn', new Set(rows.filter((r) => r.over).map((r) => r.x.code)).size]]) + onlyBox('mt', 'Chỉ hiện dòng còn công nợ'),
      rows: () => rows.filter((r) => !RPT.mt || r.owe > 0),
      kwText: (r) => `${r.x.code} ${r.l.mcode} ${r.l.name} ${r.x.unit}`,
      empty: () => ({ unit: null, kho: null, st: [], over: null }),
      match: (r, f) => (!f.unit || r.x.unit === f.unit) && (!f.kho || r.x.kho === f.kho) && k.inSet(f.st, mtStKey(r.x)) && (!f.over || (f.over === 'Y') === r.over),
      adv: (txt, sel) => `${sel('unit', 'Đơn vị yêu cầu', { options: optL(Q.units) })}${sel('kho', 'Kho', { options: optL(Q.khos) })}
        ${sel('st', 'Trạng thái phiếu', { multi: true, searchable: false, options: Object.entries(MT_ST).map(([value, [label]]) => ({ value, label })) })}
        ${sel('over', 'Tình trạng quá hạn', { searchable: false, options: [{ value: 'Y', label: 'Quá hạn' }, { value: 'N', label: 'Chưa quá hạn' }] })}`,
      cols: [['Mã phiếu', 120], ['Đơn vị yêu cầu', 200], ['Kho', 210], ['Hạn trả', 110], ['Mã hàng', 120], ['Tên hàng', 240], ['ĐVT', 70], ['SL yêu cầu', 100, 'r'], ['SL đã giao', 100, 'r'],
        ['SL trả thực', 100, 'r'], ['SL xuất kho', 100, 'r'], ['SL còn nợ', 100, 'r'], ['Số ngày quá hạn', 130, 'r'], ['Trạng thái phiếu', 130, 'c'], ['Kết thúc', 140, 'c']],
      href: (r) => mtHref(r.x),
      cell: (r) => `<td><a class="link" data-go="${mtHref(r.x)}">${esc(r.x.code)}</a></td><td>${k.clamp(r.x.unit)}</td><td>${k.clamp(r.x.kho)}</td><td class="num${r.over ? ' due-over' : ''}">${esc(dmy(r.x.due))}</td>
        <td>${r.l.mcode ? esc(r.l.mcode) : dash}</td><td>${k.clamp(r.l.name)}</td><td>${esc(r.l.uom)}</td><td class="r num">${num(r.l.qty)}</td><td class="r num">${num(r.l.giao)}</td><td class="r num">${num(r.l.tra)}</td>
        <td class="r num">${num(r.l.xk)}</td><td class="r num">${r.owe > 0 ? `<b>${num(r.owe)}</b>` : 0}</td><td class="r num">${r.over ? days(r.x.due, Q.today) : dash}</td><td class="c">${badge(...MT_ST[mtStKey(r.x)])}</td>
        <td class="c">${!r.x.closed ? dash : r.l.manual ? badge('Đóng thủ công', 'warning') : badge('Thực tế', 'success')}</td>`,
    });
  }
  function rpLt() {
    const k = K();
    const rows = ltAll().flatMap((x) => x.lines.map((l) => ({ x, l, age: days(x.created.slice(0, 10), l.outAt || Q.today) })));
    const open = rows.filter((r) => !r.l.outAt);
    const info = { scr: 'SCR-QLTS-15', name: 'Báo cáo công nợ lấy hàng trước', uc: 'Blueprint F04 SCR15; RP-BR04; BBLV 01/12 §2.3 Output (danh sách phiếu, danh sách hàng chưa hoàn thủ tục)',
      notes: ['Hàng chưa hoàn thủ tục = dòng chưa xuất kho (RP-BR04). Mặc định chỉ hiện các dòng này; bỏ chọn để xem cả dòng đã xuất kho. Danh sách phiếu yêu cầu ở menu Lấy hàng trước.',
        'Số ngày tồn = từ ngày tạo phiếu tới ngày xuất kho (hoặc hôm nay nếu chưa xuất). Cột Hồ sơ ĐTMS mở ĐXMS / hợp đồng liên quan (P-QLTS-06).'],
      q: ['P-QLTS-04', 'P-QLTS-06'], src: 'task-management (danh sách chỉ xem) · Xuất Excel listPage' };
    return k.listPage({
      id: 'qrlt', exp: 'Cong no lay hang truoc', title: 'Báo cáo công nợ lấy hàng trước', ph: 'Tìm kiếm theo mã phiếu, tên hàng, đơn vị', info,
      top: kpi([['Phiếu chưa hoàn tất', new Set(open.map((r) => r.x.code)).size], ['Dòng hàng chưa xuất kho', open.length], ['Dòng chưa nhập kho', open.filter((r) => !r.l.inAt).length]]) + onlyBox('lt', 'Chỉ hiện hàng hoá chưa hoàn thủ tục (chưa xuất kho)'),
      rows: () => rows.filter((r) => !RPT.lt || !r.l.outAt),
      kwText: (r) => `${r.x.code} ${r.l.mcode} ${r.l.name} ${r.x.unit}`,
      empty: () => ({ unit: null, reason: null, buy: null, st: [] }),
      match: (r, f) => (!f.unit || r.x.unit === f.unit) && (!f.reason || r.x.reason === f.reason) && (!f.buy || r.l.buy === f.buy) && k.inSet(f.st, ltStKey(r.x)),
      adv: (txt, sel) => `${sel('unit', 'Đơn vị yêu cầu', { options: optL(Q.units) })}${sel('reason', 'Lý do lấy hàng trước', { options: opt(Q.reasons) })}${sel('buy', 'Tình trạng mua', { options: opt(Q.buySt) })}
        ${sel('st', 'Trạng thái phiếu', { multi: true, searchable: false, options: Object.entries(LT_ST).map(([value, [label]]) => ({ value, label })) })}`,
      cols: [['Mã phiếu', 120], ['Đơn vị yêu cầu', 200], ['Người nhận hàng', 170], ['Hồ sơ ĐTMS', 150], ['Mã hàng', 120], ['Tên hàng', 240], ['ĐVT', 70], ['Số lượng', 100, 'r'], ['Tình trạng mua', 190, 'c'],
        ['Ngày nhập kho', 120], ['Đã KCS', 90, 'c'], ['Ngày xuất kho', 120], ['Số ngày tồn', 110, 'r'], ['Trạng thái phiếu', 130, 'c']],
      href: (r) => ltHref(r.x),
      cell: (r) => `<td><a class="link" data-go="${ltHref(r.x)}">${esc(r.x.code)}</a></td><td>${k.clamp(r.x.unit)}</td><td>${k.clamp(pName(r.x.receiver))}</td><td>${ltLinkCell(r.x)}</td><td>${r.l.mcode ? esc(r.l.mcode) : dash}</td>
        <td>${k.clamp(r.l.name)}</td><td>${esc(r.l.uom)}</td><td class="r num">${num(r.l.qty)}</td><td class="c">${badge(Q.buySt[r.l.buy], BUY_V[r.l.buy])}</td><td class="num">${r.l.inAt ? esc(dmy(r.l.inAt)) : dash}</td>
        <td class="c">${r.l.kcs ? 'Có' : 'Không'}</td><td class="num">${r.l.outAt ? esc(dmy(r.l.outAt)) : dash}</td><td class="r num">${r.age}</td><td class="c">${badge(...LT_ST[ltStKey(r.x)])}</td>`,
    });
  }
  function rpNh() {
    const k = K();
    const rows = nhAll().flatMap((x) => nhLines(x).map((l) => ({ x, l })));
    const open = rows.filter((r) => r.l.owe > 0);
    const info = { scr: 'SCR-QLTS-16', name: 'Báo cáo đối chiếu công nợ theo phiếu NXK', uc: 'Blueprint F04 SCR16; RP-BR05; NH-BR19; BBLV 01/12 §2.4 Output',
      notes: ['Tổng hợp nợ ban đầu, đã giao / trả bổ sung và còn nợ theo từng dòng (NH-BR19). Hàng còn nợ = số còn nợ > 0 (RP-BR05); mặc định chỉ hiện các dòng này.', 'Bên nợ / bên được nợ theo loại nợ hàng (GIẢ LẬP P-QLTS-05).'],
      q: ['P-QLTS-05'], src: 'task-management (danh sách chỉ xem) · Xuất Excel listPage' };
    return k.listPage({
      id: 'qrnh', exp: 'Doi chieu cong no theo phieu NXK', title: 'Báo cáo đối chiếu công nợ theo phiếu NXK', ph: 'Tìm kiếm theo mã giao dịch, mã phiếu NXK, tên hàng', info,
      top: kpi([['Giao dịch còn nợ', new Set(open.map((r) => r.x.code)).size], ['Dòng hàng còn nợ', open.length], ['Nợ hàng nhập kho', new Set(open.filter((r) => r.x.kind === 'NHAP').map((r) => r.x.code)).size], ['Nợ hàng xuất kho', new Set(open.filter((r) => r.x.kind === 'XUAT').map((r) => r.x.code)).size]]) + onlyBox('nh', 'Chỉ hiện dòng còn nợ'),
      rows: () => rows.filter((r) => !RPT.nh || r.l.owe > 0),
      kwText: (r) => `${r.x.code} ${r.x.slip} ${r.l.mcode} ${r.l.name} ${r.x.party}`,
      empty: () => ({ kind: null, kho: null, party: '', st: [] }),
      match: (r, f) => (!f.kind || r.x.kind === f.kind) && (!f.kho || r.x.kho === f.kho) && k.has(f.party, r.x.party) && k.inSet(f.st, nhStKey(r.x)),
      adv: (txt, sel) => `${sel('kind', 'Loại nợ hàng', { searchable: false, options: opt(Q.nhKinds) })}${sel('kho', 'Kho', { options: optL(Q.khos) })}${txt('party', 'Đơn vị / đối tác')}
        ${sel('st', 'Trạng thái giao dịch', { multi: true, searchable: false, options: Object.entries(NH_ST).map(([value, [label]]) => ({ value, label })) })}`,
      cols: [['Mã giao dịch', 130], ['Loại nợ hàng', 150], ['Mã phiếu NXK', 140], ['Bên nợ', 220], ['Bên được nợ', 220], ['Mã hàng', 120], ['Tên hàng', 240], ['ĐVT', 70], ['SL yêu cầu', 100, 'r'],
        ['SL đã giao ban đầu', 140, 'r'], ['SL nợ ban đầu', 120, 'r'], ['SL bổ sung', 100, 'r'], ['SL còn nợ', 100, 'r'], ['Trạng thái', 140, 'c']],
      href: (r) => nhHref(r.x),
      cell: (r) => `<td><a class="link" data-go="${nhHref(r.x)}">${esc(r.x.code)}</a></td><td>${esc(Q.nhKinds[r.x.kind])}</td><td>${esc(r.x.slip)}</td><td>${k.clamp(debtor(r.x))}</td><td>${k.clamp(creditor(r.x))}</td>
        <td>${r.l.mcode ? esc(r.l.mcode) : dash}</td><td>${k.clamp(r.l.name)}</td><td>${esc(r.l.uom)}</td><td class="r num">${num(r.l.req)}</td><td class="r num">${num(r.l.given0)}</td><td class="r num">${num(r.l.owe0)}</td>
        <td class="r num">${num(r.l.extra)}</td><td class="r num">${r.l.owe > 0 ? `<b>${num(r.l.owe)}</b>` : 0}</td><td class="c">${badge(...NH_ST[nhStKey(r.x)])}</td>`,
    });
  }

  /* ---------- Sự kiện chung ---------- */
  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-qlts-form]');
    if (!f) return;
    e.preventDefault();
    ({ mt: mtSave, lt: ltSave, nh: nhSave })[f.dataset.qltsForm]();
  });
  const IMP = {
    mt: [['TB-DO-0207', 'Máy phân tích phổ Keysight N9020B', 'Bộ', '1', 'Hàng tồn kho dự án NV-KHCN-2024-009'], ['', 'Bộ suy hao RF 10 dB', 'Cái', '4', 'Hàng tồn kho dùng chung'], ['PK-RF-0105', 'Cáp RF SMA-SMA 1 m', 'Sợi', '0', 'Hàng tồn kho dùng chung'], ['', '', 'Cái', '2', '']],
    lt: [['', 'Bộ nguồn DC di động 48 V / 20 A', 'Bộ', '2', ''], ['', 'Ắc quy lithium 48 V 100 Ah', 'Bộ', 'hai', '']],
    nh: [['PK-RF-0105', 'Cáp RF SMA-SMA 1 m', 'Sợi', '20', '15'], ['PK-RF-0012', 'Bộ suy hao RF 30 dB', 'Cái', '6', '8']],
  };
  function importLines() {
    const kind = F.kind, cols = kind === 'mt' ? MT_COLS : kind === 'lt' ? LT_COLS : NH_COLS, keys = cols.filter((c) => c[4] !== 'calc' && c[2] !== 'note').map((c) => c[2]);
    window.SxChung.importDlg({ entity: 'danh mục hàng hoá', tpl: `mau-nhap-danh-muc-hang-hoa-${kind}.xlsx`, file: 'danh-muc-hang-hoa.xlsx', unit: 'dòng hàng hoá',
      cols: cols.filter((c) => keys.includes(c[2])).map(([h, w]) => [h, Math.min(w, 220)]),
      rows: () => IMP[kind].map((vals) => {
        const data = Object.fromEntries(keys.map((k2, i) => [k2, vals[i]])), errs = [];
        cols.forEach(([h, , f, req, typ]) => { if (!keys.includes(f)) return; const v = String(data[f] || '').trim();
          if (req && !v) errs.push(`Thiếu ${h}.`); else if (typ === 'num' && v && (!(num0(v) >= 0) || (f !== 'given0' && num0(v) <= 0))) errs.push(`${h} phải là số lớn hơn 0.`); });
        if (kind === 'nh' && num0(data.given0) > num0(data.req)) errs.push('SL đã giao ban đầu vượt SL yêu cầu.');
        return { errs, data, cells: keys.map((k2) => data[k2]) };
      }),
      commit: (ok) => { keep(); F.v.lines = F.v.lines.filter((l) => Object.values(l).some((v) => String(v || '').trim())).concat(ok.map((r) => Object.assign(LINE0[kind](), r.data))); delete F.err.lines; return ok.length; } });
  }
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t.closest) return;
    if (t.closest('[data-qlts-form]')) {
      if (t.closest('[data-qlts-add]')) { keep(); F.v.lines.push(LINE0[F.kind]()); delete F.err.lines; rerender(); return; }
      const rm = t.closest('[data-qlts-rm]');
      if (rm) { keep(); F.v.lines.splice(Number(rm.dataset.qltsRm), 1); F.lineErr = {}; rerender(); return; }
      if (t.closest('[data-qlts-tpl]')) { toast(`<b>Thành công</b><br>Đã tải file mau-nhap-danh-muc-hang-hoa-${F.kind}.xlsx`); return; }
      if (t.closest('[data-qlts-imp]')) { importLines(); return; }
      if (t.closest('[data-qlts-fadd]')) { keep(); const n = (F.v.files || []).length + 1; (F.v.files = F.v.files || []).push({ name: `${F.kind === 'nh' ? 'Bien-ban-ban-giao' : 'De-xuat'}-da-ky-${n}.pdf`, by: pid(), at: now(), new: true }); rerender(); return; }
      const fr = t.closest('[data-qlts-frm]');
      if (fr) { keep(); F.v.files = F.v.files.filter((f) => f.name !== fr.dataset.qltsFrm); rerender(); return; }
    }
    const ex = t.closest('[data-qlts-exp]'); if (ex) { MORE = null; exportDoc(ex.dataset.qltsExp); rerender(); return; }
    const up = t.closest('[data-qlts-up]');
    if (up) { MORE = null; const [kind, code] = up.dataset.qltsUp.split(':'); const x = kind === 'mt' ? mtOf(code) : kind === 'lt' ? ltOf(code) : nhOf(code);
      uploadDlg(x, kind === 'mt' ? ['DX', 'BBG', 'BBN', 'KHAC'] : kind === 'lt' ? ['DX', 'KHAC'] : ['BBBG', 'KHAC']); return; }
    const g = t.closest('[data-qlts-giao]'); if (g) { mtGiao(g.dataset.qltsGiao); return; }
    const tr = t.closest('[data-qlts-tra]'); if (tr) { mtTra(tr.dataset.qltsTra); return; }
    const cl = t.closest('[data-qlts-close]'); if (cl) { const [kind, code] = cl.dataset.qltsClose.split(':'); closeDlg(kind, code); return; }
    const pg = t.closest('[data-qlts-prog]'); if (pg) { ltProgDlg(pg.dataset.qltsProg); return; }
    const nh = t.closest('[data-qlts-nhgt]'); if (nh) { nhGt(nh.dataset.qltsNhgt); }
  });

  /* ---------- Route ---------- */
  const KIND = { 'muon-tra': 'mt', 'lay-truoc': 'lt', 'no-hang': 'nh' };
  function enter(parts) {
    const [a, b, c] = parts;
    MORE = null;
    if (KIND[a] && b === 'create') formReset(KIND[a], null);
    else if (KIND[a] && b && c === 'edit') formReset(KIND[a], decodeURIComponent(b));
    if (KIND[a] && b && b !== 'create') { SEL.clear(); K().setTab(`q${KIND[a]}:${decodeURIComponent(b)}`, 'lines'); }
  }
  function route(parts) {
    const [a, b, c] = parts;
    if (a === 'bao-cao') return b === 'lay-truoc' ? rpLt() : b === 'no-hang' ? rpNh() : rpMt();
    const kind = KIND[a];
    if (!kind) return mtList();
    if (b === 'create' || c === 'edit') {
      if (F.kind !== kind || (c === 'edit' && F.code !== decodeURIComponent(b)) || (b === 'create' && F.code)) formReset(kind, c === 'edit' ? decodeURIComponent(b) : null);
      return kind === 'mt' ? mtForm() : kind === 'lt' ? ltForm() : nhForm();
    }
    if (b) return kind === 'mt' ? mtDetail(decodeURIComponent(b)) : kind === 'lt' ? ltDetail(decodeURIComponent(b)) : nhDetail(decodeURIComponent(b));
    return kind === 'mt' ? mtList() : kind === 'lt' ? ltList() : nhList();
  }
  const redir = (h) => { setTimeout(() => location.replace(h), 0); return '<div class="pg"></div>'; };
  let lastR = null;
  (window.AppRoutes = window.AppRoutes || []).push({
    id: 'qlts', app: 'qlts', match: (r) => r === 'qlts' || r.startsWith('qlts/'),
    active: (r) => { const p = r.split('/'); return p[1] === 'bao-cao' ? p.slice(0, 3).join('/') : p.slice(0, 2).join('/'); },
    render: (r) => {
      if (r === 'qlts') return redir('#/qlts/muon-tra');
      const parts = r.split('/').slice(1);
      if (r !== lastR) { enter(parts); lastR = r; }
      return route(parts);
    },
  });
  window.addEventListener('hashchange', () => { if (!/^#\/qlts\//.test(location.hash)) lastR = null; });

  window.Qlts = { route, enter, reset, db, mtLines, nhLines, mtStKey, ltStKey, nhStKey };
})();
