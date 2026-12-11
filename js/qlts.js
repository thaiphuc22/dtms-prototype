/* Phân hệ Quản lý tài sản (`qlts`) — T102 (02/12/2026), demo 03/12. Phân hệ mới cùng nền CĐS với ĐTMS: khung riêng AppShells.qlts (topbar, sidebar), route #/qlts/….
   Ba nghiệp vụ quản lý công nợ hàng hoá ngoài SAP theo BBLV QLTS 01/12/2026 + Blueprint "Mượn, trả, nợ tài sản" (F01–F04, SCR01–SCR16):
     F01 Mượn trả tài sản (MT-BR01…24), F02 Lấy hàng trước (LT-BR01…20), F03 Nợ hàng theo phiếu NXK (giao dịch nợ hàng gắn một phiếu nhập / xuất kho — NH-BR01…19), F04 Báo cáo công nợ (RP-BR01…12), quy tắc chung CM-BR01…13.
   Review 02/12: thêm Việc của tôi, Quản lý kho (danh mục kho), Quản lý tồn kho (tồn theo kho × mã hàng, thẻ kho).
   Review 07/12: phiếu mượn, lấy hàng trước, ký gửi gửi TTMS duyệt trên hệ thống (một bước, P-QLTS-16); F03 làm lại theo Blueprint (giao dịch nợ hàng NXK), bỏ màn PO;
   thêm Theo dõi hàng ký gửi kho; bỏ menu Quản lý hàng hóa, Quản lý đơn vị tính. Trạng thái phiếu tự tính từ duyệt + số lượng / mốc của dòng hàng.
   Khuôn: danh sách = task-management (Thau.kit.listPage), thêm / sửa = profile-form (trang riêng), chi tiết = task-create mode detail + app-tabs, cập nhật hàng loạt = vht-modal + vht-table.
   Nối ĐTMS (P-QLTS-06): lấy hàng trước chọn ĐXMS / hợp đồng liên quan. Lưu localStorage qlts-proto. */
(function () {
  const D = window.D, Flow = window.Flow, Q = D.QLTS;
  const { esc, icon, badge, toast, vModal, vSelect, vDate } = window.UI;
  const K = () => window.Thau.kit;
  const head = (o) => window.Screens.head(o);
  const rerender = () => window.App.render();
  const pid = () => Flow.state.persona;
  const pName = (id) => { if (id === 'system') return 'Hệ thống'; const p = D.personas.find((x) => x.id === id); return p ? p.name : id || ''; };
  const dmy = (s) => { if (!s) return ''; const [d, t] = String(s).split(' '); const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}${t ? ' ' + t : ''}`; };
  /* DD/MM/YYYY → YYYY-MM-DD; ngày không có thật (35/12, 31/02) trả null. */
  const fromDmy = (s) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s || '').trim()); if (!m) return null;
    const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])); return d.getUTCDate() === +m[1] && d.getUTCMonth() === +m[2] - 1 ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };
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
    /* Review 02/12 (Phong BA #356, #342): Quản lý kho, Quản lý tồn kho. Review 07/12: Nợ hàng theo phiếu NXK theo Blueprint (#549), thêm Theo dõi hàng ký gửi kho (#553),
       bỏ Quản lý đơn vị tính (#547) — Quản lý hàng hóa giữ lại theo người dùng 08/12 (#546 không làm), nhóm Báo cáo công nợ đổi tên Công nợ (#523). */
    menu: [
      { label: 'Mượn trả tài sản', icon: 'view_list', path: 'qlts/muon-tra' },
      { label: 'Lấy hàng trước', icon: 'menu_square', path: 'qlts/lay-truoc' },
      { label: 'Nợ hàng theo phiếu NXK', icon: 'phan_he_mua_sam', path: 'qlts/no-hang' },
      { label: 'Theo dõi hàng ký gửi kho', icon: 'view_grid', path: 'qlts/ky-gui' },
      /* Review 04/12 #495: Quản lý kho, Quản lý tồn kho trong nhóm Danh mục dùng chung (nhóm menu ngay trong phân hệ — D-172). */
      { label: 'Danh mục dùng chung', icon: 'phan_he_hang_hoa', open: true, children: [
        { label: 'Quản lý hàng hóa', path: 'qlts/hang-hoa' },
        { label: 'Quản lý kho', path: 'qlts/kho' },
        { label: 'Quản lý tồn kho', path: 'qlts/ton-kho' }] },
      { label: 'Công nợ', icon: 'tong_quan', open: true, children: [
        { label: 'Công nợ mượn trả', path: 'qlts/bao-cao/muon-tra' },
        { label: 'Công nợ lấy hàng trước', path: 'qlts/bao-cao/lay-truoc' },
        { label: 'Công nợ theo phiếu NXK', path: 'qlts/bao-cao/no-hang' }] },
    ],
  };

  /* ---------- Lưu trữ ---------- */
  const KEY = 'qlts-proto-v10'; // v10 (11/12): T127 (D-194) thêm trường theo Tool Rà soát tồn kho — mã hàng (Mã hệ thống cũ, Loại hạch toán, Mã tương đương), kho (Plant), dòng hàng (Batch, WBS, Số hợp đồng, Vị trí cụ thể, Trạng thái hàng hóa); // v9 (10/12): mã hàng có Part number / Hãng sản xuất và xuất xứ / Số serial (#633), biên bản theo lần giao / trả (#637, #644) — bỏ dữ liệu cũ lưu trên máy người xem; // v8 (09/12): đóng phiếu mượn thủ công phải xử lý phần còn nợ — Lập phiếu xuất / Hỏng, mất (D-179, T115 phương án B); // v7 (09/12): phiếu mượn có lại đóng thủ công (D-178, T115) — dữ liệu mẫu đổi; // v6 (09/12): lấy hàng trước nhập / xuất kho theo số lượng từng lần (P-QLTS-18), dự thảo — bỏ dữ liệu cũ lưu trên máy người xem
  let DB = null;
  function db() {
    if (DB) return DB;
    try { DB = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { DB = null; }
    if (!DB || !['mt', 'lt', 'nh', 'kg', 'po', 'kho', 'ton0', 'hang', 'dvt'].every((k) => Array.isArray(DB[k]))) DB = Q.seed();
    return DB;
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db())); } catch (e) { /* bỏ qua */ } };
  function reset() { DB = null; try { localStorage.removeItem(KEY); } catch (e) { /* bỏ qua */ } }
  /* Khôi phục cùng nút "Khôi phục dữ liệu mẫu" của công cụ demo (app.js #reset-eform) — không sửa app.js. */
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#reset-eform')) reset(); }, true);
  const nextCode = (pre, list) => `${pre}-${String(Math.max(0, ...list.map((x) => Number(x.code.slice(-6)) || 0)) + 1).padStart(6, '0')}`;

  /* ---------- Phân quyền (GIẢ LẬP P-QLTS-01) — review 07/12: phạm vi dữ liệu hai cấp: TTMS / Phòng Quản lý tài sản (toàn bộ) và đơn vị ---------- */
  const STORE = ['thukho', 'qlts', 'khoch'];
  const isStore = () => D.allAccess(pid()) || STORE.includes(pid());
  const isTtms = () => D.allAccess(pid()) || (D.personas.find((p) => p.id === pid()) || {}).urd === 'R-TTMS';
  const myUnit = () => (D.personas.find((p) => p.id === pid()) || {}).unit || '';
  const canSee = (x) => isStore() || isTtms() || x.creator === pid() || x.unit === myUnit() || x.receiver === pid();
  const canCreate = () => true;
  const projName = (code) => { const n = (D.nhiemVu || []).find((x) => x.code === code); return n ? n.name : ''; };
  const projOpts = () => (D.nhiemVu || []).map((n) => ({ value: n.code, label: `${n.code} — ${n.name}` }));
  const projLink = (code) => (code ? `<a class="link" data-go="de-tai/${encodeURIComponent(code)}" title="${esc(projName(code))}">${esc(code)}</a>` : dash);
  const opt = (o) => Object.entries(o).map(([value, label]) => ({ value, label }));
  const optL = (l) => l.map((x) => ({ value: x, label: x }));
  /* Danh mục kho (menu Quản lý kho, P-QLTS-12): ô chọn kho của phiếu chỉ lấy kho đang hoạt động; bộ lọc lấy mọi kho. */
  const khoNames = (all) => db().kho.filter((k) => all || k.active).map((k) => k.name);
  /* Review 03/12: kho (Mã Sloc), đề tài dự án, đơn giá nằm ở từng dòng hàng của phiếu mượn (#404, #406, #410, #411, #399). */
  const money = (n) => num(Math.round(Number(n) || 0));
  const lineKho = (x, l) => l.kho || x.kho || '';
  const slocOf = (name) => { const k = db().kho.find((y) => y.name === name); return k ? k.sap || k.code : ''; };
  const khoOpts = () => db().kho.filter((k) => k.active).map((k) => ({ value: k.name, label: `${k.sap || k.code} — ${k.name}` }));
  const khoBySloc = (s) => { const k = db().kho.find((y) => y.sap === s || y.code === s || y.name === s); return k ? k.name : ''; };
  const mtKhos = (x) => [...new Set(x.lines.map((l) => lineKho(x, l)).filter(Boolean))];
  const mtProjects = (x) => [...new Set(x.lines.flatMap((l) => l.projects || []).concat(x.project ? [x.project] : []))];
  /* Review 10/12 #638: phụ lục bổ sung số lượng (x.annex) dùng chung cho phiếu mượn và lấy hàng trước — SL được giao của dòng = SL yêu cầu + tổng phụ lục. */
  const annexQty = (x, l) => sum((x.annex || []).flatMap((a) => a.lines).filter((y) => y.line === l.id), (y) => y.qty);
  const mtCap = (x, l) => (Number(l.qty) || 0) + annexQty(x, l);
  const mtQty = (x) => sum(x.lines, (l) => mtCap(x, l));
  const mtMoney = (x) => sum(x.lines, (l) => mtCap(x, l) * (Number(l.price) || 0));
  /* Review 10/12 #637, #644: lần giao / lần trả = các dòng ghi cùng một lần Xác nhận (y.lan; dữ liệu cũ không có lan thì gom theo ngày + thời điểm cập nhật).
     Mỗi lần một mã (…-G01 giao, …-T01 trả) và một biên bản bàn giao. */
  const lanKey = (y) => (y.lan != null ? 'L' + y.lan : `${y.date}|${y.at}`);
  function lansOf(tx, pred) {
    const M = new Map();
    tx.filter(pred).slice().sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id - b.id)).forEach((y) => { const k = lanKey(y); if (!M.has(k)) M.set(k, []); M.get(k).push(y); });
    return [...M.entries()].map(([key, rows], i) => ({ key, no: i + 1, rows, date: rows[0].date }));
  }
  const lanNext = (tx) => Math.max(0, ...tx.map((y) => Number(y.lan) || 0)) + 1;
  const lanCode = (x, giao, no) => `${x.code}-${giao ? 'G' : 'T'}${String(no).padStart(2, '0')}`;
  const unitOfP = (id) => (D.personas.find((p) => p.id === id) || {}).unit || '';
  const unitsOf = (list) => [...new Set(list.map((x) => x.unit).filter(Boolean))].sort();
  /* Danh mục mã hàng cho ô Mã hàng hoá (tìm / lọc theo mã, tên — #412): menu Danh mục dùng chung › Quản lý hàng hóa, chỉ mã đang hoạt động (#495).
     Thật: danh mục vật tư SAP khi tích hợp (P-QLTS-08, P-QLTS-15). */
  const items = () => db().hang.filter((h) => h.active).map((h) => ({ mcode: h.code, name: h.name, uom: h.uom, price: h.price || 0, mfr: h.pn || '', maker: h.maker || '' }));
  const hangOf = (code) => db().hang.find((h) => h.code === code) || null;
  const priceOf = (mcode) => { const h = hangOf(mcode); return h ? h.price || 0 : (Q.prices || {})[mcode] || 0; };
  /* Ô Đơn vị tính của các phiếu gợi ý theo menu Quản lý đơn vị tính (đang hoạt động). */
  const uomNames = (all) => db().dvt.filter((u) => all || u.active).map((u) => u.name);
  /* Đơn vị giao / nhận của nợ hàng NXK (Blueprint SCR11 "Dropdown/Text"): đơn vị, kho, Phòng Quản lý tài sản; gõ tay được tên đối tác. */
  const unitNames = () => [...new Set(['Phòng Quản lý tài sản'].concat(Q.units, khoNames()))];
  const xlsBtn = (name) => `<button type="button" class="vbtn secondary" data-qlts-exp="${esc(name)}">${icon('excel')} Xuất Excel</button>`;
  const cardX = (title, right, body) => `<section class="vcard pad24"><div class="vcard-h"><h3>${title}</h3><div class="row">${right}</div></div>${body}</section>`;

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
     Duyệt trên hệ thống (review 07/12 #538, #551–#553) — phiếu mượn, lấy hàng trước, ký gửi: lưu là gửi TTMS duyệt; TTMS Duyệt / Từ chối (bắt buộc lý do).
     D-183 (10/12): QLTS không chạy quy trình BPMN — Duyệt / Từ chối là thao tác trạng thái của ứng dụng (không eForm, không luật nút); x.appr / x.apLog là cột trạng thái duyệt của phiếu + bảng lịch sử phê duyệt.
     ===================================================================== */
  /* Review 08/12 #563–#565, #575: lấy hàng trước, ký gửi có <b>Lưu nháp</b> (Dự thảo) → xuất biên bản / tờ trình → <b>Gửi duyệt</b>. Phiếu mượn giữ Lưu và gửi duyệt. */
  const AP_ST = { NHAP: ['Dự thảo', 'default'], CHO: ['Chờ duyệt', 'warning'], OK: ['Đã duyệt', 'success'], TC: ['Từ chối', 'error'] };
  const AP_ACT = { GUI: 'Gửi duyệt', GUI_LAI: 'Sửa và gửi duyệt lại', DUYET: 'Duyệt', TC: 'Từ chối' };
  const apSt = (x) => (x.appr ? x.appr.st : 'OK');
  const approved = (x) => apSt(x) === 'OK';
  const apDraft = (x) => apSt(x) === 'NHAP';
  /* Gửi được khi phiếu đang Dự thảo hoặc bị Từ chối. */
  const apCanSend = (x) => ['NHAP', 'TC'].includes(apSt(x));
  /* Lưu phiếu. mode 'draft' = Lưu nháp (phiếu mới → Dự thảo, phiếu Dự thảo / Từ chối giữ nguyên); mode 'send' (mặc định) = gửi duyệt:
     mới / Dự thảo → Chờ duyệt, Từ chối → gửi duyệt lại; sửa phiếu đang Chờ duyệt → giữ Chờ duyệt. Trả về true khi vừa gửi duyệt. */
  function apSubmit(x, isNew, mode) {
    if (mode === 'draft') { if (isNew) { x.appr = { st: 'NHAP', by: null, at: null, note: '' }; x.apLog = []; } return false; }
    const again = !isNew && apSt(x) === 'TC', send = isNew || again || apDraft(x);
    if (send) { x.appr = { st: 'CHO', by: null, at: null, note: '' }; (x.apLog = x.apLog || []).push({ act: again ? 'GUI_LAI' : 'GUI', by: pid(), at: now(), note: '' }); }
    return send;
  }
  const apBtns = (kind, x) => (isTtms() && apSt(x) === 'CHO' && !x.closed ? `<button type="button" class="vbtn secondary red" data-qlts-ap="TC:${kind}:${esc(x.code)}">Từ chối</button><button type="button" class="vbtn primary" data-qlts-ap="DUYET:${kind}:${esc(x.code)}">Duyệt</button>` : '');
  /* Thông báo đầu màn chi tiết theo trạng thái duyệt. */
  function apAlert(x, what) {
    const a = x.appr || {};
    if (x.closed) return x.closed.cancel ? `<div class="hd-alerts"><div class="hd-alert info">${icon('info')}<span>Phiếu ${cancelTxt(x)}.</span></div></div>` : ''; // T125 K3: phiếu đã hủy không còn việc duyệt
    if (a.st === 'NHAP') return `<div class="hd-alerts"><div class="hd-alert info">${icon('info')}<span>${esc(what)} đang ở trạng thái Dự thảo: xuất ${({ 'Phiếu lấy hàng trước': 'biên bản đề xuất', 'Phiếu mượn': 'biên bản mượn' })[what] || 'tờ trình'}, trình ký ngoài hệ thống, tải bản đã ký lên tab Hồ sơ rồi bấm <b>Gửi duyệt</b> để Trung tâm Mua sắm duyệt.</span></div></div>`;
    if (a.st === 'CHO') return `<div class="hd-alerts"><div class="hd-alert info">${icon('info')}<span>${esc(what)} đang chờ Trung tâm Mua sắm duyệt${isTtms() ? '. Kiểm tra nội dung rồi bấm Duyệt hoặc Từ chối.' : '; chưa cập nhật giao hàng / tiến độ được cho tới khi được duyệt.'}</span></div></div>`;
    if (a.st === 'TC') return `<div class="hd-alerts"><div class="hd-alert error">${icon('info')}<span>${esc(what)} bị từ chối bởi ${esc(pName(a.by))} lúc ${esc(dmy(a.at))}: ${esc(a.note)}. Người lập sửa phiếu rồi gửi duyệt lại.</span></div></div>`;
    return '';
  }
  const apKv = (k, x) => k.kv('Trạng thái duyệt', badge(...AP_ST[apSt(x)]) + (x.appr && x.appr.by ? ` <span class="cap">${esc(pName(x.appr.by))} · ${esc(dmy(x.appr.at))}</span>` : ''));
  const apTab = (k, x) => k.card('Lịch sử phê duyệt', k.table([['Thao tác', 200], ['Người thực hiện', 200], ['Thời gian', 160], ['Ý kiến', 420]], (x.apLog || []).slice().reverse(),
    (g) => `<td>${badge(AP_ACT[g.act], g.act === 'DUYET' ? 'success' : g.act === 'TC' ? 'error' : 'info')}</td><td>${esc(pName(g.by))}</td><td class="num">${esc(dmy(g.at))}</td><td>${g.note ? k.clamp(g.note) : dash}</td>`));
  function apDlg(act, kind, code) {
    const x = ({ mt: mtOf, lt: ltOf, kg: kgOf })[kind](code), ok = act === 'DUYET';
    const m = vModal({ title: ok ? 'Duyệt phiếu' : 'Từ chối phiếu', size: 'md', body: `<div><p>${ok ? 'Duyệt' : 'Từ chối'} phiếu <b>${esc(x.code)}</b>?${ok ? ' Sau khi duyệt, Thủ kho cập nhật được giao hàng / tiến độ.' : ' Người lập nhận lại phiếu để sửa và gửi duyệt lại.'}</p>
        <div class="vfield"><div class="lr"><label>${ok ? 'Ý kiến' : 'Lý do từ chối'}</label>${ok ? '' : '<span class="req">*</span>'}</div><textarea class="vctl" rows="3" maxlength="1000" data-qlts-apn placeholder="${ok ? 'Nhập ý kiến' : 'Nhập lý do từ chối'}"></textarea>
        <p class="msg" data-qlts-ape hidden>Bạn cần nhập Lý do từ chối.</p></div></div>`,
    actions: `<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qlts-apok>${ok ? 'Duyệt' : 'Từ chối'}</button>` });
    m.el.querySelector('[data-qlts-apok]').onclick = () => {
      const note = m.el.querySelector('[data-qlts-apn]').value.trim();
      if (!ok && !note) { m.el.querySelector('[data-qlts-ape]').hidden = false; return; }
      x.appr = { st: ok ? 'OK' : 'TC', by: pid(), at: now(), note };
      (x.apLog = x.apLog || []).push({ act, by: pid(), at: now(), note });
      save(); m.close();
      toast(`<b>Thành công</b><br>${ok ? 'Đã duyệt' : 'Đã từ chối'} phiếu ${esc(x.code)}.`); rerender();
    };
  }
  /* Review 08/12 #575 + T125 K2 (khách 10/12 QLTS_Q_0001, 0010, 0038): mượn trả, lấy hàng trước, ký gửi — xuất tờ trình / biên bản, trình ký ngoài hệ thống,
     tải bản đã ký lên rồi mới gửi duyệt. Bản xuất (chưa ký) mang loại TT, không tính. Trả về thông báo lỗi hoặc ''. */
  const SIGNED = { mt: 'biên bản mượn đã ký', lt: 'biên bản đề xuất lấy hàng trước đã ký', kg: 'tờ trình ký gửi đã ký' };
  const sendBlock = (kind, files) => (SIGNED[kind] && !(files || []).some((f) => (f.kind || 'DX') === 'DX') ? `Bạn cần tải lên ${SIGNED[kind]} trước khi gửi duyệt.` : '');
  /* Nút Gửi duyệt ở màn chi tiết phiếu Dự thảo (người lập hoặc kho). */
  const apSendBtn = (kind, x) => (apDraft(x) && !x.closed && (isStore() || x.creator === pid()) ? `<button type="button" class="vbtn primary" data-qlts-send="${kind}:${esc(x.code)}">Gửi duyệt</button>` : '');
  /* T125 K3 (khách 10/12 QLTS_Q_0005, 0019, 0045): Hủy phiếu khi phiếu còn ở tab Mở (Dự thảo, Chờ duyệt, Đã duyệt chưa giao / chưa cập nhật, Từ chối) —
     người lập hoặc Thủ kho, bắt buộc lý do. Phiếu Đã hủy nằm ở tab Đóng, chỉ xem, không mở lại. Thật: API hủy kiểm lại điều kiện ở server. */
  const cancelOk = (kind, x) => !x.closed && (isStore() || x.creator === pid()) && (kind === 'mt' ? !x.tx.length : kind === 'lt' ? !x.log.length && !(x.gx || []).length && !(x.mv || []).length : !x.tx.length);
  const cancelBtn = (kind, x) => (cancelOk(kind, x) ? `<button type="button" class="vbtn ghost" data-qlts-cancel="${kind}:${esc(x.code)}">Hủy phiếu</button>` : '');
  const isCancel = (x) => !!(x.closed && x.closed.cancel);
  const cancelTxt = (x) => `Đã hủy bởi ${esc(pName(x.closed.by))} lúc ${esc(dmy(x.closed.at))} — ${esc(x.closed.reason)}`;
  function cancelDlg(kind, code) {
    const x = ({ mt: mtOf, lt: ltOf, kg: kgOf })[kind](code); if (!x || !cancelOk(kind, x)) return;
    const m = vModal({ title: 'Hủy phiếu', size: 'md', body: `<div><p>Bạn chắc chắn muốn hủy phiếu <b>${esc(x.code)}</b>? Phiếu đã hủy chuyển sang tab Đóng, không sửa, không gửi duyệt, không cập nhật giao hàng được nữa.</p>
        <div class="vfield"><div class="lr"><label>Lý do hủy</label><span class="req">*</span></div><textarea class="vctl" rows="3" maxlength="1000" data-qlts-cxn placeholder="Nhập lý do hủy"></textarea>
        <p class="msg" data-qlts-cxe hidden>Bạn cần nhập Lý do hủy.</p></div></div>`,
    actions: '<button type="button" class="vbtn secondary" data-close>Đóng</button><button type="button" class="vbtn primary red" data-qlts-cxok>Hủy phiếu</button>' });
    m.el.querySelector('[data-qlts-cxok]').onclick = () => {
      const note = m.el.querySelector('[data-qlts-cxn]').value.trim();
      if (!note) { m.el.querySelector('[data-qlts-cxe]').hidden = false; return; }
      x.closed = { by: pid(), at: now(), reason: note, cancel: true };
      save(); m.close(); toast(`<b>Thành công</b><br>Đã hủy phiếu ${esc(x.code)}.`);
      /* Đơn vị không xem phiếu Đóng / Đã hủy (mượn trả #566) → về danh sách thay vì màn không có quyền. */
      if (kind === 'mt' && !mtSeeClosed()) location.hash = '#/qlts/muon-tra'; else rerender();
    };
  }
  document.addEventListener('click', (e) => {
    const c = e.target.closest && e.target.closest('[data-qlts-cancel]');
    if (c) { MORE = null; const [kind, code] = c.dataset.qltsCancel.split(':'); rerender(); cancelDlg(kind, code); }
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-qlts-send]');
    if (!b) return;
    const [kind, code] = b.dataset.qltsSend.split(':'), x = ({ mt: mtOf, lt: ltOf, kg: kgOf })[kind](code), err = sendBlock(kind, x.files);
    if (err) { toast(err, 'warn'); return; }
    apSubmit(x, false, 'send'); save();
    toast(`<b>Thành công</b><br>Phiếu ${esc(x.code)} đã gửi Trung tâm Mua sắm duyệt.`); rerender();
  });

  /* =====================================================================
     F01 — Mượn trả tài sản
     ===================================================================== */
  /* Review 07/12 #552: thêm Chờ duyệt / Từ chối; Mở đổi thành Đã duyệt (chưa giao). Thứ tự tab theo vòng đời phiếu. */
  /* T125 K2: thêm Dự thảo (lưu nháp → xuất tờ trình → trình ký → tải bản ký → gửi duyệt). */
  const MT_ST = { NHAP: ['Dự thảo', 'default'], CHO: ['Chờ duyệt', 'warning'], OPEN: ['Đã duyệt', 'default'], GIAO: ['Đang giao', 'info'], DONG: ['Đóng', 'success'], TC: ['Từ chối', 'error'] };
  const mtBadge = (x) => (isCancel(x) ? badge('Đã hủy', 'default') : badge(...MT_ST[mtStKey(x)]));
  /* Review 03/12 #425: loại trả "Trả hàng vật lý" (hàng về kho) / "Lập phiếu xuất" (đơn vị giữ lại, kho lập phiếu xuất) — mã giao dịch giữ TRA / XK. */
  const MT_TX = { GIAO: 'Giao hàng', TRA: 'Trả hàng vật lý', XK: 'Lập phiếu xuất' }; // T125 K1: bỏ Hỏng / mất (chỉ có ở đóng thủ công D-179, khách bỏ đóng thủ công)
  function mtLine(x, l) {
    const t = (type) => sum(x.tx.filter((y) => y.line === l.id && y.type === type), (y) => y.qty);
    const add = annexQty(x, l), cap = l.qty + add; // #638: SL được giao = yêu cầu + phụ lục
    const giao = t('GIAO'), tra = t('TRA'), xk = t('XK'), paid = tra + xk, owe = giao - paid, chua = cap - giao;
    const gSt = giao <= 0 ? ['Chưa giao', 'default'] : giao < cap ? ['Đã giao một phần', 'warning'] : ['Đã giao đủ', 'success'];
    const full = giao >= cap && paid >= giao;
    const tSt = full ? ['Đã trả đủ', 'success'] : paid > 0 ? ['Đã trả một phần', 'warning'] : ['Chưa trả', 'default'];
    return Object.assign({}, l, { add, cap, giao, tra, xk, paid, owe, chua, gSt, tSt, full });
  }
  const mtLines = (x) => x.lines.map((l) => mtLine(x, l));
  const mtStKey = (x) => (x.closed ? 'DONG' : apSt(x) !== 'OK' ? apSt(x) : x.tx.some((y) => y.type === 'GIAO') ? 'GIAO' : 'OPEN');
  const mtOwe = (x) => sum(mtLines(x), (l) => Math.max(0, l.owe));
  const mtOver = (x) => !x.closed && Q.today > x.due && mtOwe(x) > 0;
  /* Review 08/12 #566: phiếu mượn đã Đóng chỉ TTMS, Thủ kho, Phòng Quản lý tài sản xem; đơn vị / người lập không thấy (ẩn tab Đóng). */
  const mtSeeClosed = () => isStore() || isTtms();
  const mtCanSee = (x) => canSee(x) && (!x.closed || mtSeeClosed());
  const mtAll = () => db().mt.filter(mtCanSee);
  const mtOf = (code) => db().mt.find((x) => x.code === code) || null;
  const mtHref = (x) => 'qlts/muon-tra/' + encodeURIComponent(x.code);
  /* Review 07/12: sửa khi chưa duyệt (Chờ duyệt / Từ chối) — phiếu đã duyệt giữ nguyên nội dung TTMS đã duyệt. */
  const mtCanEdit = (x) => !x.closed && !x.tx.length && !approved(x) && (isStore() || x.creator === pid());
  /* T125 K1 (khách 10/12 QLTS_Q_0003): không đóng thủ công — phiếu chỉ đóng tự động khi mọi dòng đã giao và trả đủ (thay D-178, D-179); hoặc Hủy phiếu khi còn ở tab Mở (K3). */
  const MT_CLOSE = (x) => (x.closed ? (x.closed.cancel ? ['Hủy phiếu', 'default'] : ['Tự động', 'success']) : null);
  /* MT-BR18: tất cả dòng Đã trả đủ → hệ thống tự đóng phiếu. */
  function mtAuto(x) { if (!x.closed && mtLines(x).every((l) => l.full)) { x.closed = { by: 'system', at: now(), reason: '', manual: false }; return true; } return false; }

  function mtList() {
    // Theo: fe/repo-khcn-bpmn-fe task-management (danh sách đối tượng) — khuôn listPage chung (Thau.kit)
    const k = K();
    const info = { scr: 'SCR-QLTS-01', name: 'Danh sách phiếu mượn trả tài sản', uc: 'Blueprint F01 SCR01; BBLV QLTS 01/12/2026 §2.2; review 03/12 #393, #399–#403; trả lời khách 10/12 (T125)',
      notes: ['Phiếu đề xuất mượn tài sản <b>đã có sẵn trong kho</b> (MT-BR01). Trạng thái phiếu: <b>Dự thảo</b>, <b>Chờ duyệt</b> (đã gửi, chờ TTMS), <b>Đã duyệt</b> (chưa giao), <b>Đang giao</b> (đã giao ít nhất một dòng), <b>Đóng</b> (mọi dòng giao đủ và trả đủ / lập phiếu xuất — <b>hệ thống tự đóng</b>; khách 10/12 không cho đóng thủ công — T125 K1), <b>Từ chối</b>. Phiếu <b>Đã hủy</b> nằm ở tab Đóng (cột Hình thức đóng Tự động / Hủy phiếu).',
        'Khách 10/12 (T125 K2): tạo phiếu → xuất biên bản mượn (#635) → trình ký ngoài hệ thống → <b>tải bản đã ký lên</b> → <b>Gửi duyệt</b> → TTMS duyệt trên hệ thống; chỉ phiếu Đã duyệt mới cập nhật giao hàng. Tab theo vòng đời Dự thảo → Chờ duyệt → Đã duyệt → Đang giao → Đóng → Từ chối (review 03/12 #393); TTMS mặc định mở tab Chờ duyệt, người khác mở tab Đã duyệt.',
        '<b>Quá hạn</b>: ngày hiện tại sau Hạn trả, phiếu chưa đóng và còn số lượng nợ (MT-BR20) — tô đỏ cả dòng (#403). Bỏ cột Tiến độ giao, Tiến độ trả (#400, #401); <b>Tổng số lượng</b> cộng số lượng yêu cầu mọi dòng, <b>Tổng tiền</b> = Σ số lượng × đơn giá (#399, đơn giá GIẢ LẬP P-QLTS-13).',
        'Kho và Đề tài dự án quản lý theo từng dòng hàng của phiếu (mỗi dòng một Mã Sloc, chọn được nhiều đề tài) nên danh sách không còn cột Kho, Đề tài dự án (review 04/12 #487, #488); Tìm kiếm nâng cao vẫn lọc được theo kho, đề tài của các dòng.',
        'Phạm vi dữ liệu hai cấp (review 07/12, GIẢ LẬP P-QLTS-01): TTMS, Thủ kho, Phòng Quản lý tài sản xem toàn bộ; đơn vị xem phiếu của đơn vị mình. Sửa (bút chì) khi phiếu Dự thảo, Chờ duyệt hoặc Từ chối. Review 08/12 #566: phiếu <b>Đóng</b> chỉ TTMS, Thủ kho, Phòng Quản lý tài sản xem — đơn vị không thấy tab Đóng.'],
      q: ['P-QLTS-01', 'P-QLTS-07', 'P-QLTS-08', 'P-QLTS-13', 'P-QLTS-16'], src: 'task-management/task-management.component · /task-management (tab trạng thái như app-tabs)' };
    const all = mtAll(), cnt = (s) => all.filter((x) => mtStKey(x) === s).length;
    const tab = MTTAB && (MTTAB !== 'DONG' || mtSeeClosed()) ? MTTAB : isTtms() ? 'CHO' : 'OPEN';
    const tabs = `<nav class="tabs dx-tabs" role="tablist" data-qlts-mttabs>${Object.entries(MT_ST).filter(([s]) => s !== 'DONG' || mtSeeClosed()).map(([s, [label]]) => `<button type="button" class="tab ${tab === s ? 'on' : ''}" role="tab" aria-selected="${tab === s}" data-qlts-mttab="${s}">${label} (${cnt(s)})</button>`).join('')}</nav>`;
    return k.listPage({
      id: 'qmt', exp: 'Danh sach phieu muon tra tai san', title: 'Danh sách phiếu mượn trả tài sản', ph: 'Tìm kiếm theo mã phiếu, người nhận, tên hoặc mã hàng hoá', info, top: tabs,
      right: canCreate() ? `<button class="vbtn primary" data-go="qlts/muon-tra/create">${icon('add')} Thêm mới</button>` : '',
      rows: () => all.filter((x) => mtStKey(x) === tab).sort((a, b) => (a.code < b.code ? 1 : -1)),
      kwText: (x) => `${x.code} ${pName(x.receiver)} ${x.lines.map((l) => `${l.mcode} ${l.name}`).join(' ')}`,
      empty: () => ({ receiver: null, unit: null, kho: null, purpose: null, over: null, from: '', to: '', project: null }),
      match: (x, f) => (!f.receiver || x.receiver === f.receiver) && (!f.unit || x.unit === f.unit) && (!f.kho || mtKhos(x).includes(f.kho)) && (!f.purpose || x.purpose === f.purpose)
        && (!f.over || (f.over === 'Y') === mtOver(x)) && (!fromDmy(f.from) || x.created.slice(0, 10) >= fromDmy(f.from)) && (!fromDmy(f.to) || x.created.slice(0, 10) <= fromDmy(f.to)) && (!f.project || mtProjects(x).includes(f.project)),
      adv: (txt, sel, range) => `${sel('receiver', 'Người nhận quản lý tài sản', { options: people() })}${sel('unit', 'Đơn vị', { options: optL(unitsOf(db().mt)) })}${sel('purpose', 'Loại mượn', { options: opt(Q.purposes) })}
        ${sel('kho', 'Kho', { options: optL(khoNames(true)) })}${sel('project', 'Đề tài dự án', { options: projOpts() })}
        ${sel('over', 'Tình trạng quá hạn', { searchable: false, options: [{ value: 'Y', label: 'Quá hạn' }, { value: 'N', label: 'Chưa quá hạn' }] })}${range('from', 'to', 'Ngày tạo')}`,
      cols: [['Thao tác', 90, 'c'], ['Trạng thái', 120, 'c'], ['Mã phiếu', 120], ['Ngày tạo', 150], ['Người nhận quản lý tài sản', 200], ['Đơn vị', 190], ['Loại mượn', 240],
        ['Ngày bắt đầu mượn', 140], ['Hạn trả', 120], ['Tổng số lượng', 120, 'r'], ['Tổng tiền (VNĐ)', 160, 'r'], ['Quá hạn', 110, 'c'], ['Người tạo', 170]].concat(tab === 'DONG' ? [['Hình thức đóng', 130, 'c']] : []),
      href: mtHref,
      cell: (x) => { const over = mtOver(x); return `<td class="c"><div class="acts">${over ? '<span class="qlts-over-row" hidden></span>' : ''}${mtCanEdit(x) ? ibtn('edit', 'Sửa', `data-go="${mtHref(x)}/edit"`) : ''}</div></td>
        <td class="c">${mtBadge(x)}</td><td><a class="link" data-go="${mtHref(x)}">${esc(x.code)}</a></td><td class="num">${esc(dmy(x.created))}</td><td>${k.clamp(pName(x.receiver))}</td><td>${k.clamp(x.unit)}</td>
        <td>${k.clamp(Q.purposes[x.purpose])}</td><td class="num">${esc(dmy(x.start))}</td><td class="num${over ? ' due-over' : ''}">${esc(dmy(x.due))}</td>
        <td class="r num">${num(mtQty(x))}</td><td class="r num">${money(mtMoney(x))}</td><td class="c">${over ? badge('Quá hạn', 'error') : dash}</td><td>${k.clamp(pName(x.creator))}</td>${tab === 'DONG' ? `<td class="c">${x.closed ? badge(...MT_CLOSE(x)) : dash}</td>` : ''}`; },
    });
  }
  /* #393: tab trạng thái của danh sách phiếu mượn; đổi tab về trang 1. #403: dòng quá hạn tô nền đỏ nhạt (đánh dấu bằng span ẩn trong ô đầu). */
  let MTTAB = null; // null = theo vai: TTMS mở Chờ duyệt, người khác mở Đã duyệt
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-qlts-mttab]');
    if (!b) return;
    MTTAB = b.dataset.qltsMttab; const L = K().LST.qmt; if (L) L.page = 1; rerender();
  });
  /* Review 08/12 #554, #556, #557: danh sách lấy hàng trước, ký gửi, nợ hàng NXK chia 3 tab Mở / Đang giao / Đóng, mở sẵn tab Mở (ưu tiên Mở, Đang giao).
     Mở = chưa giao (Dự thảo, Chờ duyệt, Đã duyệt, Từ chối); Đang giao = đã phát sinh giao / tiến độ; Đóng = đã xong. Badge trạng thái chi tiết vẫn ở cột Trạng thái. */
  const GTAB = { MO: 'Mở', GIAO: 'Đang giao', DONG: 'Đóng' };
  const GT = {};
  const gTabs = (id, all, grp) => { const on = GT[id] || 'MO';
    return `<nav class="tabs dx-tabs" role="tablist" data-qlts-gtabs="${id}">${Object.entries(GTAB).map(([g, label]) => `<button type="button" class="tab ${on === g ? 'on' : ''}" role="tab" aria-selected="${on === g}" data-qlts-gtab="${id}:${g}">${label} (${all.filter((x) => grp(x) === g).length})</button>`).join('')}</nav>`; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-qlts-gtab]');
    if (!b) return;
    const [id, g] = b.dataset.qltsGtab.split(':'); GT[id] = g; const L = K().LST[id]; if (L) L.page = 1; rerender();
  });
  /* Review 10/12 #640, #642: danh sách lấy hàng trước, ký gửi chia tab theo từng trạng thái giống Mượn trả tài sản (thay 3 tab Mở / Đang giao / Đóng của #554, #557).
     TTMS mở sẵn tab Chờ duyệt, người khác mở tab Đã duyệt; đổi tab về trang 1. */
  const STT = {};
  const stTab = (id, ST, def) => (STT[id] && ST[STT[id]] ? STT[id] : isTtms() ? 'CHO' : def);
  const stTabs = (id, ST, all, keyFn, def) => { const on = stTab(id, ST, def);
    return `<nav class="tabs dx-tabs" role="tablist" data-qlts-sttabs="${id}">${Object.entries(ST).map(([s, [label]]) => `<button type="button" class="tab ${on === s ? 'on' : ''}" role="tab" aria-selected="${on === s}" data-qlts-sttab="${id}:${s}">${label} (${all.filter((x) => keyFn(x) === s).length})</button>`).join('')}</nav>`; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-qlts-sttab]');
    if (!b) return;
    const [id, s] = b.dataset.qltsSttab.split(':'); STT[id] = s; const L = K().LST[id]; if (L) L.page = 1; rerender();
  });
  /* #554: Xuất danh sách hàng hóa (Excel) — mọi dòng hàng của các phiếu trong tab / bộ lọc hiện tại. */
  const goodsBtn = (name) => `<button type="button" class="vbtn secondary" data-qlts-exp="${esc(name)}">${icon('excel')} Xuất danh sách hàng hóa</button>`;
  if (!document.getElementById('qlts-style')) {
    const s = document.createElement('style'); s.id = 'qlts-style';
    s.textContent = '.vtable tr:has(.qlts-over-row) > td { background: #FEF3F2; } .vtable tr:has(.qlts-over-row):hover > td { background: #FEE4E2; }';
    document.head.appendChild(s);
  }

  /* ---------- Thêm mới / Chỉnh sửa (dùng chung cho 3 nghiệp vụ) ---------- */
  const F = { kind: null, code: null, v: {}, err: {}, lineErr: {} };
  /* T127 (D-194): trường dòng hàng thêm theo Tool Rà soát tồn kho — đều tùy chọn, nhập tay (Trạng thái hàng hóa chọn từ tham số); chỉ ghi nhận, không đổi cách tính tồn (P-QLTS-22).
     Phiếu mượn: Batch, WBS, Vị trí cụ thể, Trạng thái hàng hóa; lấy hàng trước: Batch, WBS (Đề tài, Hợp đồng đã ở đầu phiếu); ký gửi: Batch, WBS, Số hợp đồng, Vị trí cụ thể, Trạng thái hàng hóa. */
  const XL = { batch: ['Batch (số lô)', 150], wbs: ['Mã WBS', 170], hd: ['Số hợp đồng', 190], loc: ['Vị trí cụ thể', 210], ast: ['Trạng thái hàng hóa', 190] };
  const MT_X = ['batch', 'wbs', 'loc', 'ast'], LT_X = ['batch', 'wbs'], KG_X = ['batch', 'wbs', 'hd', 'loc', 'ast'];
  const xCols = (ks) => ks.map((f) => [XL[f][0], XL[f][1], f, false, f === 'ast' ? 'ast' : undefined]);
  const xHead = (ks) => ks.map((f) => [XL[f][0], XL[f][1] - 20]);
  const xCells = (l, ks) => ks.map((f) => `<td>${l[f] ? K().clamp(l[f]) : dash}</td>`).join('');
  const xVals = (l, ks) => Object.fromEntries(ks.map((f) => [f, l[f] || '']));
  const X0 = (ks) => Object.fromEntries(ks.map((f) => [f, '']));
  const LINE0 = { mt: () => Object.assign({ mcode: '', name: '', mfr: '', maker: '', serial: '', uom: '', kho: '', qty: '', price: '', projects: [], note: '' }, X0(MT_X)), lt: () => Object.assign({ mcode: '', name: '', mfr: '', maker: '', serial: '', uom: '', qty: '', kho: '', partner: '', eta: '', note: '' }, X0(LT_X)),
    nh: () => ({ mcode: '', name: '', uom: '', req: '', given0: '', from: '', to: '', note: '' }), kg: () => Object.assign({ mcode: '', name: '', mfr: '', maker: '', serial: '', uom: '', qty: '', note: '' }, X0(KG_X)) };
  function formReset(kind, code) {
    F.kind = kind; F.code = code || null; F.err = {}; F.lineErr = {};
    const x = code ? ({ mt: mtOf, lt: ltOf, nh: nhOf, kg: kgOf, kho: khoOf })[kind](code) : null;
    if (x) {
      F.v = clone(x);
      if (kind === 'kho') { F.v.active = x.active ? 'Y' : 'N'; return; }
      ['start', 'due', 'slipDate', 'from', 'to'].forEach((f) => { if (x[f]) F.v[f] = dmy(x[f]); });
      F.v.lines = F.v.lines.map((l) => Object.assign({}, l, { qty: String(l.qty) }, kind === 'mt' ? { price: l.price ? String(l.price) : '', kho: lineKho(x, l), projects: (l.projects || []).slice() } : {},
        kind === 'lt' ? { eta: dmy(l.eta) } : {}, kind === 'nh' ? { req: String(l.req), given0: String(l.given0) } : {}));
      return;
    }
    const unit = Q.units.includes(myUnit()) ? myUnit() : null;
    if (kind === 'mt') F.v = { receiver: pid(), purpose: null, start: dmy(Q.today), due: '', note: '', files: [], lines: [LINE0.mt()] };
    if (kind === 'lt') F.v = { unit, receiver: pid(), purpose: '', project: '', dxms: '', hd: '', partner: '', note: '', files: [], lines: [LINE0.lt()] };
    if (kind === 'nh') F.v = { slip: '', kind: null, slipDate: '', content: '', note: '', files: [], lines: [LINE0.nh()] };
    if (kind === 'kg') F.v = { unit, kho: null, from: dmy(Q.today), to: '', project: null, content: '', note: '', files: [], lines: [LINE0.kg()] };
    if (kind === 'kho') F.v = { code: '', name: '', type: null, unit: 'Phòng Quản lý tài sản', keeper: pid(), plant: '', sap: '', addr: '', active: 'Y', note: '', lines: [] };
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
  /* Bảng dòng hàng nhập tay. cols: [[nhãn, rộng, khoá trường, bắt buộc, kiểu, fn]]; kiểu 'calc' = ô tự tính (fn), 'item' = mã hàng có gợi ý danh mục,
     'kho' = chọn Mã Sloc từ danh mục kho, 'proj' = chọn nhiều đề tài dự án (review 03/12 #410–#412). */
  let CUR_COLS = [];
  /* Vẽ lại form nhưng giữ vị trí cuộn ngang của bảng dòng hàng (bảng rộng, ô Mã Sloc / Đề tài nằm bên phải). */
  const rerenderLines = () => { const vp = () => document.querySelector('[data-qlts-lines] .vtable-vp'), x = vp() ? vp().scrollLeft : 0; rerender(); if (vp()) vp().scrollLeft = x; };
  function linesCard(title, cols, opts) {
    const v = F.v, le = F.lineErr;
    CUR_COLS = cols;
    const inp = (n, c) => { const [, w, f, , typ, fn] = c; if (typ === 'calc') return `<td class="r num" data-qlc="${n}:${f}">${fn(v.lines[n])}</td>`;
      const bad = le[n] && le[n].includes(f);
      if (typ === 'kho') return `<td><div style="width:${w - 16}px">${vSelect({ id: f === 'kho' ? `ql-${n}-kho` : `ql-${n}-${f}`, value: v.lines[n][f] || null, options: khoOpts(), placeholder: 'Chọn kho (Mã Sloc)', invalid: !!bad, searchable: true,
        onChange: (val) => { keep(); F.v.lines[n][f] = val; if (F.lineErr[n]) F.lineErr[n] = F.lineErr[n].filter((x) => x !== f); rerenderLines(); } })}</div></td>`;
      if (typ === 'ast') return `<td><div style="width:${w - 16}px">${vSelect({ id: `ql-${n}-ast`, value: v.lines[n].ast || null, options: optL(Q.assetStatuses), placeholder: 'Chọn trạng thái', searchable: false, clear: true,
        onChange: (val) => { keep(); F.v.lines[n].ast = val || ''; rerenderLines(); } })}</div></td>`;
      if (typ === 'date') return `<td><div style="width:${w - 16}px">${vDate(`data-ql="${n}:${f}"`, v.lines[n][f] || '', { invalid: !!bad })}</div></td>`;
      if (typ === 'proj') return `<td><div style="width:${w - 16}px">${vSelect({ id: `ql-${n}-proj`, multi: true, value: v.lines[n].projects || [], options: projOpts(), placeholder: 'Chọn đề tài dự án', searchable: true, clear: true,
        onChange: (val) => { F.v.lines[n].projects = Array.isArray(val) ? val : val ? [val] : []; } })}</div></td>`; // vSelect chọn nhiều tự cập nhật ô, giữ danh sách mở
      const lm = F.lineMsg && F.lineMsg[n] && F.lineMsg[n][f] ? `<div class="t-err" data-qlts-lm="${n}:${f}" style="white-space:normal;width:${Math.max(70, w - 16)}px">${esc(F.lineMsg[n][f])}</div>` : '';
      return `<td><input class="vctl${typ === 'num' ? ' num r' : ''}" style="width:${Math.max(70, w - 16)}px" data-ql="${n}:${f}" ${typ === 'num' ? 'inputmode="decimal"' : `maxlength="${f === 'name' ? 500 : 255}"`}
        ${f === 'uom' ? 'list="qlts-uom"' : ''} ${typ === 'unit' ? 'list="qlts-units" placeholder="Chọn hoặc nhập đơn vị"' : ''} ${typ === 'item' ? 'list="qlts-items" placeholder="Tìm mã, tên hàng"' : ''} ${typ === 'partner' ? 'list="qlts-partner" placeholder="Chọn hoặc nhập đối tác"' : ''} value="${esc(v.lines[n][f] == null ? '' : v.lines[n][f])}" ${bad ? 'aria-invalid="true"' : ''} ${typ === 'item' || typ === 'unit' || typ === 'partner' ? '' : `placeholder="${typ === 'num' ? '0' : ''}"`}>${lm}</td>`; };
    return `<section class="vcard pad24" data-qlts-lines><div class="vcard-h"><h3>${title}</h3><div class="row">
        <button type="button" class="vbtn secondary" data-qlts-tpl>${icon('download')} Tải file mẫu</button><button type="button" class="vbtn secondary" data-qlts-imp>${icon('upload')} Nhập Excel</button>
        <button type="button" class="vbtn secondary" data-qlts-add>${icon('add')} Thêm dòng</button></div></div>
      ${F.err.lines ? `<div class="t-err" style="margin:0 0 8px">${esc(F.err.lines)}</div>` : ''}
      <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th>${cols.map(([h, w, , req]) => `<th style="width:${w}px;min-width:${w}px">${h}${req ? ' <span class="req">*</span>' : ''}</th>`).join('')}<th class="c" style="width:70px">Xoá</th></tr></thead>
      <tbody>${v.lines.map((l, n) => `<tr><td class="ord">${n + 1}</td>${cols.map((c) => inp(n, c)).join('')}<td class="c">${ibtn('del', 'Xoá dòng', `data-qlts-rm="${n}"`)}</td></tr>`).join('')
        || `<tr><td class="vtable-empty" colspan="${cols.length + 2}"><img src="assets/empty-table.svg" alt="">Chưa có dòng hàng hoá</td></tr>`}</tbody></table></div>
      ${opts && opts.foot ? opts.foot : ''}${dl('qlts-uom', uomNames())}${cols.some((c) => c[4] === 'unit') ? dl('qlts-units', unitNames()) : ''}${cols.some((c) => c[4] === 'partner') ? dl('qlts-partner', partnerNames()) : ''}${cols.some((c) => c[4] === 'item') ? `<datalist id="qlts-items">${items().map((i) => `<option value="${esc(i.mcode)}" label="${esc(i.name)}">${esc(i.name)}</option>`).join('')}</datalist>` : ''}</section>`;
  }
  /* Ô tự tính (thành tiền, tồn tại kho) cập nhật ngay khi gõ, không vẽ lại cả trang (giữ con trỏ). */
  document.addEventListener('input', (e) => {
    const i = e.target.closest && e.target.closest('[data-ql]');
    if (!i || !F.v.lines) return;
    const [n, f] = i.dataset.ql.split(':');
    if (F.v.lines[n]) F.v.lines[n][f] = i.value;
    CUR_COLS.filter((c) => c[4] === 'calc').forEach(([, , cf, , , fn]) => { const td = document.querySelector(`[data-qlc="${n}:${cf}"]`); if (td) td.innerHTML = fn(F.v.lines[n]); });
  });
  /* #412: chọn mã hàng từ danh mục → điền tên, đơn vị tính (mọi loại phiếu); phiếu mượn điền thêm đơn giá, mã hàng chỉ ở một kho thì điền luôn Mã Sloc. */
  document.addEventListener('change', (e) => {
    const i = e.target.closest && e.target.closest('[data-ql$=":mcode"]');
    if (!i || !F.v || !F.v.lines) return;
    const n = Number(i.dataset.ql.split(':')[0]), it = items().find((x) => x.mcode === i.value.trim());
    if (!it) return;
    keep();
    const l = F.v.lines[n];
    Object.assign(l, { mcode: it.mcode, name: it.name, uom: it.uom });
    if (it.mfr) l.mfr = it.mfr; if (it.maker) l.maker = it.maker; // #636, #639, #643: điền sẵn theo danh mục hàng hóa, sửa được
    if (F.kind !== 'mt') { if (F.lineErr[n]) F.lineErr[n] = F.lineErr[n].filter((x) => !['name', 'uom'].includes(x) || !l[x]); rerenderLines(); return; }
    l.price = it.price ? String(it.price) : l.price;
    const ks = stockRows().filter((r) => r.mcode === it.mcode && r.atKho > 0 && khoOpts().some((o) => o.value === r.kho));
    if (!l.kho && ks.length === 1) l.kho = ks[0].kho;
    if (F.lineErr[n]) F.lineErr[n] = F.lineErr[n].filter((x) => !['name', 'uom', 'kho'].includes(x) || !l[x]);
    rerenderLines();
  });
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
    F.lineErr = {}; F.lineMsg = {};
    F.v.lines.forEach((l, n) => {
      const bad = [];
      cols.forEach(([, , f, req, typ]) => { if (typ === 'calc' || typ === 'proj') return; const v = String(l[f] == null ? '' : l[f]).trim();
        if (req && !v) bad.push(f); else if (typ === 'date' && v && !fromDmy(v)) bad.push(f); else if (typ === 'num' && v && (!(num0(v) >= 0) || (req && num0(v) <= 0 && f !== 'given0'))) bad.push(f); });
      const row = Object.assign({ id: n + 1 }, l);
      cols.forEach(([, , f, , typ]) => { if (typ === 'num') row[f] = num0(l[f]) || 0; else if (typ === 'proj') row[f] = (l[f] || []).slice(); else if (typ === 'date') row[f] = fromDmy(l[f]) || ''; else if (typ !== 'calc') row[f] = String(l[f] == null ? '' : l[f]).trim(); });
      if (extra) extra(row, bad);
      if (bad.length) F.lineErr[n] = bad;
      out.push(row);
    });
    if (!F.v.lines.length) F.err.lines = 'Bạn cần nhập ít nhất một dòng hàng hoá.';
    else if (Object.keys(F.lineErr).length) F.err.lines = 'Có dòng hàng hoá thiếu thông tin bắt buộc, số lượng hoặc ngày không hợp lệ (ô viền đỏ).';
    return out;
  }
  /* Review 03/12: #410 Mã Sloc theo dòng, #414 tồn tại kho, #399 đơn giá / thành tiền, #411 "Nguồn gốc hàng" → Đề tài dự án (chọn nhiều), #412 tìm mã hàng. */
  const atKhoOf = (kho, mcode) => { const r = stockRows().find((z) => z.kho === kho && z.mcode === String(mcode || '').trim()); return r ? Math.max(0, r.atKho) : 0; };
  const stockAt = (l) => (!String(l.mcode || '').trim() || !l.kho ? dash : num(atKhoOf(l.kho, l.mcode)));
  /* Review 04/12 #485 (Q4 D-172): Số lượng yêu cầu ≤ tồn tại kho của mã hàng tại Mã Sloc; nhiều dòng cùng mã hàng + Sloc thì so tổng. Dòng không có mã hàng không kiểm.
     Trả về { chỉ số dòng: thông báo }. */
  function stockMsgs(lines) {
    const key = (l) => `${l.kho}|${String(l.mcode).trim()}`, need = {}, res = {};
    const ok = (l) => String(l.mcode || '').trim() && l.kho && Number(l.qty) > 0;
    lines.forEach((l) => { if (ok(l)) need[key(l)] = (need[key(l)] || 0) + Number(l.qty); });
    lines.forEach((l, n) => { if (!ok(l)) return; const st = atKhoOf(l.kho, l.mcode), t = need[key(l)];
      if (t > st) res[n] = t === Number(l.qty) ? `Vượt tồn tại kho (còn ${num(st)}).` : `Tổng yêu cầu của mã hàng tại Sloc này ${num(t)} vượt tồn tại kho (còn ${num(st)}).`; });
    return res;
  }
  const amount = (l) => { const q = num0(l.qty), p = num0(l.price); return q > 0 && p > 0 ? money(q * p) : dash; };
  /* Review 10/12 #636, #639, #643: dòng hàng thêm Part number / Ký mã hiệu NSX, Hãng sản xuất và xuất xứ, Số serial (nhập tay; chọn mã hàng thì điền sẵn 2 ô đầu theo danh mục). */
  const MT_COLS = [['Mã hàng hoá', 170, 'mcode', false, 'item'], ['Tên hàng hoá', 260, 'name', true], ['Part number / Ký mã hiệu NSX', 200, 'mfr'], ['Hãng sản xuất và xuất xứ', 220, 'maker'], ['Số serial', 200, 'serial'], ...xCols(MT_X), ['Đơn vị tính', 110, 'uom', true], ['Kho (Mã Sloc)', 250, 'kho', true, 'kho'],
    ['Tồn tại kho', 110, 'stock', false, 'calc', stockAt], ['Số lượng yêu cầu', 130, 'qty', true, 'num'], ['Đơn giá (VNĐ)', 150, 'price', false, 'calc', (l) => (num0(l.price) > 0 ? money(num0(l.price)) : dash)], ['Thành tiền (VNĐ)', 160, 'amt', false, 'calc', amount],
    ['Đề tài dự án', 280, 'projects', false, 'proj'], ['Ghi chú', 200, 'note']];
  function mtForm() {
    // Theo: fe/repo-khcn-bpmn-fe task-management/components/task-create (create / edit) + bảng nhập dòng (vht-table có ô nhập)
    const x = F.code ? mtOf(F.code) : null, back = x ? mtHref(x) : 'qlts/muon-tra';
    if (x && !mtCanEdit(x)) return `<div class="pg">${head({ title: 'Chỉnh sửa phiếu đề xuất mượn', back, lg: true })}${K().emptyCard('Thông tin chung', 'Phiếu đã được duyệt, đã phát sinh giao hàng hoặc đã đóng, không chỉnh sửa được.')}</div>`;
    const info = { scr: 'SCR-QLTS-02', name: x ? 'Chỉnh sửa phiếu đề xuất mượn' : 'Thêm mới phiếu đề xuất mượn', uc: 'Blueprint F01 SCR02; MT-BR02…07; review 03/12 #394, #395, #404–#414; review 10/12 #634–#636',
      notes: ['Phiếu cần đủ thông tin bắt buộc và ít nhất một dòng hàng hoá (MT-BR02); Hạn trả không trước Ngày bắt đầu mượn (MT-BR04); <b>Loại mượn</b> chọn một trong ba giá trị khách cung cấp (MT-BR05, đổi tên từ Mục đích mượn — #394).',
        '<b>Người nhận quản lý tài sản</b> thay Đơn vị yêu cầu (#409): đơn vị của phiếu tự lấy theo người nhận (GIẢ LẬP P-QLTS-14). Ghi chú đổi thành <b>Trích yếu nội dung mượn</b> (#395).',
        'Bỏ Kho và Đề tài / dự án ở đầu phiếu (#404, #406): mỗi dòng hàng chọn <b>Mã Sloc</b> (kho theo danh mục Quản lý kho, #410) và <b>Đề tài dự án</b> (chọn nhiều, không bắt buộc — hàng dùng chung để trống, #411).',
        '<b>Mã hàng hoá</b> gõ để tìm / lọc theo mã, tên trong menu Danh mục dùng chung › Quản lý hàng hóa (#412, #495); chọn mã thì điền tên, đơn vị tính, đơn giá, và Mã Sloc nếu mã hàng chỉ còn ở một kho. Cột <b>Tồn tại kho</b> = tồn thực tế tại kho của mã hàng ở Sloc đã chọn (#414).',
        'Review 04/12 #485: <b>Số lượng yêu cầu không được vượt Tồn tại kho</b> — Lưu bị chặn, ô số lượng viền đỏ kèm số còn tồn; nhiều dòng cùng mã hàng + Sloc thì so tổng. Thủ kho giao hàng cũng bị chặn theo cùng luật (tồn có thể đổi sau khi lập phiếu). Dòng không có mã hàng (hàng ngoài danh mục) không kiểm.',
        'Danh mục hàng hoá nhập tay hoặc <b>Nhập Excel</b> theo file mẫu (cột Mã Sloc ghi mã kho SAP), lỗi báo theo từng dòng (MT-BR06).',
        'Khách 10/12 (T125 K2, QLTS_Q_0001) + review 10/12 #634, #635: form chỉ có <b>Lưu nháp</b> và <b>Gửi duyệt</b> (hai nút riêng). Lưu nháp (Dự thảo) → màn chi tiết có nút <b>Xuất biên bản mượn</b> → trình ký ngoài hệ thống → <b>tải biên bản mượn đã ký</b> lên → <b>Gửi duyệt</b> (Chờ duyệt, TTMS duyệt một cấp trên hệ thống). Chưa có biên bản mượn đã ký thì không gửi duyệt được (tải sẵn bản ký ở Hồ sơ đính kèm thì Gửi duyệt ngay từ form). Sửa được khi Dự thảo / Chờ duyệt / Từ chối.',
        'Review 10/12 #636: dòng hàng thêm <b>Part number / Ký mã hiệu NSX</b>, <b>Hãng sản xuất và xuất xứ</b>, <b>Số serial</b> — nhập tay, không bắt buộc; chọn mã hàng thì điền sẵn Part number, Hãng sản xuất và xuất xứ theo danh mục hàng hóa (sửa được). Nhập Excel cùng cột.',
        'Khách 10/12 (T125 K8, QLTS_Q_0008): <b>Đơn giá</b> lấy theo danh mục hàng hóa khi chọn mã hàng, không sửa trên phiếu; hàng ngoài danh mục không có đơn giá.',
        'T127 (D-194, theo Tool Rà soát tồn kho): dòng hàng thêm <b>Batch (số lô), Mã WBS, Vị trí cụ thể (nơi lấy hàng trong kho), Trạng thái hàng hóa</b> — tùy chọn, nhập tay (Trạng thái hàng hóa chọn từ danh mục); chỉ ghi nhận, hiện ở chi tiết phiếu và file mẫu Nhập Excel, không đổi cách tính tồn. GIẢ LẬP P-QLTS-22.'],
      q: ['P-QLTS-02', 'P-QLTS-08', 'P-QLTS-12', 'P-QLTS-13', 'P-QLTS-14', 'P-QLTS-16', 'P-QLTS-22'], src: 'task-management/components/task-create · /task-management/create' };
    const unitTxt = x && x.receiver === F.v.receiver ? x.unit : unitOfP(F.v.receiver);
    return `<form class="pg" data-qlts-form="mt">
      ${head({ title: x ? 'Chỉnh sửa phiếu đề xuất mượn' : 'Thêm mới phiếu đề xuất mượn', back, lg: true, info,
    right: formBtns(x, back, null) })}
      <section class="vcard"><h3>Thông tin chung</h3><div class="grid3">
        ${fld('Mã phiếu', `<input class="vctl" value="${x ? esc(x.code) : ''}" placeholder="Hệ thống tự sinh" disabled>`)}
        ${fld('Người nhận quản lý tài sản', fSel('receiver', people(), { ph: 'Chọn người nhận quản lý tài sản', x: { searchable: true } }), 'receiver', { req: true })}
        ${fld('Đơn vị', `<input class="vctl" value="${esc(unitTxt)}" placeholder="Theo người nhận" disabled>`)}
        ${fld('Loại mượn', fSel('purpose', opt(Q.purposes), { ph: 'Chọn loại mượn' }), 'purpose', { req: true })}
        ${fld('Ngày bắt đầu mượn', fDate('start'), 'start', { req: true })}${fld('Hạn trả', fDate('due'), 'due', { req: true })}
        ${fld('Người tạo', `<input class="vctl" value="${esc(pName(x ? x.creator : pid()))}" disabled>`)}<div></div><div></div>
        ${fld('Trích yếu nội dung mượn', fArea('note', 'Nhập trích yếu nội dung mượn'), 'note', { cls: 'span3' })}</div></section>
      ${linesCard('Danh mục hàng hoá đề xuất mượn', MT_COLS)}${attachCard()}</form>`;
  }
  /* Review 10/12 #635: tài liệu trình ký của phiếu mượn gọi là Biên bản mượn (trước 10/12: tờ trình đề xuất mượn). */
  const mtTtName = (code) => `Bien-ban-muon-${code}.docx`;
  /* mode: draft = Lưu nháp, exp = lưu (nháp nếu phiếu mới) rồi xuất tờ trình, send = gửi duyệt (cần tờ trình đã ký — T125 K2) / Lưu khi đang Chờ duyệt. */
  function mtSave(mode) {
    keep();
    const v = F.v, e = F.err = {}, x0 = F.code ? mtOf(F.code) : null;
    if (!v.receiver) e.receiver = 'Bạn cần chọn Người nhận quản lý tài sản.';
    if (!v.purpose) e.purpose = 'Bạn cần chọn Loại mượn.';
    const s = fromDmy(v.start), d = fromDmy(v.due);
    if (!s) e.start = String(v.start || '').trim() ? 'Ngày bắt đầu mượn phải đúng định dạng DD/MM/YYYY.' : 'Bạn cần nhập Ngày bắt đầu mượn.';
    if (!d) e.due = String(v.due || '').trim() ? 'Hạn trả phải đúng định dạng DD/MM/YYYY.' : 'Bạn cần nhập Hạn trả.';
    else if (s && d < s) e.due = 'Hạn trả phải lớn hơn hoặc bằng Ngày bắt đầu mượn.';
    const lines = checkLines(MT_COLS).map((l) => { delete l.stock; delete l.amt; return l; });
    const sm = stockMsgs(lines);
    Object.entries(sm).forEach(([n, msg]) => { (F.lineErr[n] = F.lineErr[n] || []).push('qty'); F.lineMsg[n] = { qty: msg }; });
    if (Object.keys(sm).length && !F.err.lines) F.err.lines = 'Số lượng yêu cầu không được vượt tồn tại kho của mã hàng tại Mã Sloc đã chọn (ô viền đỏ).';
    if (Object.keys(e).length || Object.keys(F.lineErr).length || !lines.length) { rerender(); return; }
    if (mode === 'send' && (!x0 || apCanSend(x0)) && sendBlock('mt', v.files)) { toast(sendBlock('mt', v.files), 'warn'); return; }
    const unit = x0 && x0.receiver === v.receiver ? x0.unit : unitOfP(v.receiver);
    /* T125 K8: đơn giá theo danh mục hàng hóa, không nhập tay. */
    lines.forEach((l) => { l.price = priceOf(l.mcode) || 0; });
    const data = { receiver: v.receiver, unit, purpose: v.purpose, start: s, due: d, note: String(v.note || '').trim(), lines, files: (v.files || []).map((f) => ({ name: f.name, kind: f.kind || 'DX', by: f.by, at: f.at })) };
    let code = F.code, x = code ? mtOf(code) : null;
    if (x) Object.assign(x, data);
    else { code = nextCode('MT', db().mt); x = Object.assign({ code, creator: pid(), created: now(), closed: null, tx: [] }, data); db().mt.unshift(x); }
    const sent = apSubmit(x, !F.code, mode === 'send' ? 'send' : 'draft');
    if (mode === 'exp' && !(x.files || []).some((f) => f.name === mtTtName(code))) (x.files = x.files || []).push({ name: mtTtName(code), kind: 'TT', by: pid(), at: now() });
    save();
    toast(mode === 'exp' ? `<b>Thành công</b><br>Đã lưu phiếu và tải tệp ${esc(mtTtName(code))}. Trình ký rồi tải bản đã ký lên để gửi duyệt.`
      : `<b>Thành công</b><br>${mode === 'draft' ? 'Lưu nháp thành công! Bấm Xuất biên bản mượn để trình ký.' : F.code ? 'Cập nhật thành công!' : 'Thêm mới thành công!'}${sent ? ' Phiếu đã gửi Trung tâm Mua sắm duyệt.' : ''}`);
    location.hash = '#/' + mtHref({ code });
  }

  /* ---------- Chi tiết ---------- */
  function mtDetail(code) {
    // Theo: task-management/components/task-create (mode detail) + app-tabs (@khcn-core/ui); nút hành động bên phải hàng tiêu đề như my-task-detail
    const k = K(), x = mtOf(code);
    if (!x || !mtCanSee(x)) return `<div class="pg">${head({ title: 'Chi tiết phiếu mượn trả tài sản', back: 'qlts/muon-tra', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy phiếu hoặc bạn không có quyền xem.')}</div>`;
    const ls = mtLines(x), st = mtStKey(x), over = mtOver(x), store = isStore();
    const ok = approved(x), canGiao = ok && store && !x.closed && ls.some((l) => l.chua > 0), canTra = ok && store && !x.closed && ls.some((l) => l.owe > 0);
    const canAnnex = ok && !x.closed && (store || x.creator === pid());
    const info = { scr: 'SCR-QLTS-03', name: 'Chi tiết phiếu mượn trả tài sản', uc: 'Blueprint F01 SCR03–SCR05; MT-BR08…24; BBLV 01/12 §2.2; review 10/12 #635–#638',
      notes: ['Mỗi dòng theo dõi riêng <b>trạng thái giao</b> (Chưa giao / Đã giao một phần / Đã giao đủ) và <b>trạng thái trả</b> (Chưa trả / Đã trả một phần / Đã trả đủ) — tách hai trường để một dòng vừa giao một phần vừa trả một phần.',
        'Số lượng: chưa giao = yêu cầu + phụ lục − đã giao; đã trả = trả hàng vật lý + lập phiếu xuất; còn nợ = đã giao − đã trả (MT-BR13, MT-BR16). <b>Cập nhật giao / trả hàng</b> cho một, nhiều hoặc toàn bộ dòng (chọn dòng ở bảng, không chọn thì lấy mọi dòng còn hàng) — BBLV yêu cầu cập nhật nhiều / tất cả một lúc.',
        'Mọi dòng giao đủ và trả đủ → hệ thống <b>tự đóng phiếu</b> (MT-BR18). Khách 10/12 (T125 K1, QLTS_Q_0003): <b>không có đóng thủ công</b> (bỏ D-178, D-179 — bỏ cả Hỏng / mất). Phiếu còn ở tab Mở (Dự thảo, Chờ duyệt, Đã duyệt chưa giao, Từ chối) thì người lập / Thủ kho <b>Hủy phiếu</b> ở Thao tác khác, bắt buộc lý do (T125 K3, QLTS_Q_0005). Phiếu đã đóng / đã hủy chỉ xem, không mở lại (MT-BR21).',
        'Kho (Mã Sloc) và Đề tài dự án theo từng dòng ở tab Danh mục hàng hoá; Thông tin chung không còn ô Kho (#489).',
        '<b>Xuất biên bản mượn</b> ở hàng nút chính (review 02/12 #333; 10/12 #635 đổi tên từ Xuất tờ trình, có ngay khi phiếu vừa Lưu nháp); trình ký ngoài hệ thống, tải bản đã ký lên tab Hồ sơ — <b>bắt buộc trước khi Gửi duyệt</b> (T125 K2). Lần giao / trả đính kèm được tệp (#357); tab Danh mục hàng hoá có Xuất Excel (#332).',
        'Khách 10/12 (T125 K4, QLTS_Q_0004): ghi <b>Số serial</b> từng dòng ở mỗi lần giao và lần trả (nhiều số cách nhau dấu phẩy, không bắt buộc); hiện ở Lịch sử giao trả và biên bản.',
        'Review 03/12: Cập nhật giao hàng ghi <b>Người giao</b>, <b>Vị trí giao</b> và <b>Chất lượng tài sản</b> từng dòng (#420); Cập nhật trả hàng ghi <b>Người trả</b>, <b>Tình trạng lúc trả</b> và <b>Loại trả</b> từng dòng — Trả hàng vật lý / Lập phiếu xuất (kèm Mã phiếu xuất) (#423, #425).',
        '<b>Biên bản bàn giao</b> / <b>biên bản trả hàng</b> theo <b>từng lần giao / trả</b> (#422, #426; review 10/12 #637 — trước là theo ngày): mỗi lần Xác nhận là một lần, mã …-G01 (giao) / …-T01 (trả). Tick ở hộp thoại cập nhật → bấm <b>Xác nhận</b> → hệ thống lưu lần giao / trả rồi mở ngay biên bản của lần đó (#491, #492); hoặc bấm nút ở lần đó trong tab Lịch sử giao trả; người dùng <b>sửa nội dung</b> (số, ngày, địa điểm, đại diện hai bên, chất lượng / tình trạng, ghi chú từng dòng, ý kiến) rồi <b>Xuất biên bản</b> (#493, #494). Tệp lưu ở tab Hồ sơ; xuất lại mở nội dung đã sửa lần trước. Một biên bản gồm mọi dòng của lần giao / trả đó.',
        'Review 10/12 #638: <b>Bổ sung phụ lục</b> giống lấy hàng trước — người lập / Thủ kho tăng số lượng được giao của dòng (số, ngày, lý do, tệp phụ lục đã ký), phiếu Đã duyệt chưa đóng; không duyệt lại (GIẢ LẬP P-QLTS-04). Giao phần bổ sung vẫn chặn theo tồn tại kho. Tab <b>Phụ lục</b>; cột SL phụ lục ở Danh mục hàng hoá; Tổng số lượng / tiền gồm phụ lục.',
        'GIẢ LẬP P-QLTS-02: bố cục biên bản giao nhận thông thường vì khách chưa gửi mẫu. Thật: engine văn bản đầu ra sinh từ mẫu Word (biến trộn từ phiếu và lần giao / trả), cho sửa trước khi xuất như văn bản đầu ra ĐTMS.',
        'Review 07/12 #552: phiếu <b>Chờ duyệt</b> hiện nút <b>Duyệt</b> / <b>Từ chối</b> cho TTMS (từ chối bắt buộc lý do); Cập nhật giao / trả hàng chỉ có khi phiếu Đã duyệt. Tab <b>Lịch sử phê duyệt</b> ghi gửi duyệt, duyệt, từ chối, gửi lại (GIẢ LẬP P-QLTS-16).'],
      q: ['P-QLTS-01', 'P-QLTS-02', 'P-QLTS-14', 'P-QLTS-16'], src: 'task-create (mode detail) · app-tabs · my-task-detail (nút hành động, Thao tác khác)' };
    const items = [
      mtCanEdit(x) ? `<button type="button" class="vbtn ghost" data-go="${mtHref(x)}/edit">Chỉnh sửa</button>` : '',
      /* #637: biên bản bàn giao / trả hàng theo từng lần — nút ở từng lần trong tab Lịch sử giao trả (bỏ xuất theo ngày ở Thao tác khác). */
      `<button type="button" class="vbtn ghost" data-qlts-up="mt:${esc(x.code)}">Tải hồ sơ lên</button>`, cancelBtn('mt', x)].filter(Boolean);
    /* Review 02/12 #333: nút xuất tài liệu trình ký ở hàng nút chính thay vì Thao tác khác; 10/12 #635: đổi tên Xuất biên bản mượn, có ngay sau khi Lưu nháp (form Thêm mới không còn nút xuất). */
    const right = `<button type="button" class="vbtn secondary" data-qlts-exp="${esc(mtTtName(x.code))}">${icon('download')} Xuất biên bản mượn</button>` + apBtns('mt', x) + apSendBtn('mt', x)
      + (canAnnex ? `<button type="button" class="vbtn secondary" data-qlts-annex="mt:${esc(x.code)}">Bổ sung phụ lục</button>` : '') // #638
      + (canGiao ? `<button type="button" class="vbtn ${canTra ? 'secondary red' : 'primary'}" data-qlts-giao="${esc(x.code)}">Cập nhật giao hàng</button>` : '')
      + (canTra ? `<button type="button" class="vbtn primary" data-qlts-tra="${esc(x.code)}">Cập nhật trả hàng</button>` : '')
      + more('mt:' + x.code, items); // T125 K3: Hủy phiếu nằm trong Thao tác khác
    const alert = apAlert(x, 'Phiếu mượn') || (over ? `<div class="hd-alerts"><div class="hd-alert error">${icon('info')}<span>Phiếu đã quá hạn trả ${days(x.due, Q.today)} ngày (hạn ${esc(dmy(x.due))}), còn ${num(mtOwe(x))} đơn vị hàng chưa trả.</span></div></div>` : '');
    const closedTxt = x.closed ? (x.closed.cancel ? cancelTxt(x) : `Tự động đóng lúc ${esc(dmy(x.closed.at))} (mọi dòng đã trả đủ)`) : null;
    const tInfo = k.card('Thông tin chung', `<div class="ginfo c3">
        ${k.kv('Mã phiếu', esc(x.code))}${k.kv('Trạng thái', mtBadge(x) + (over ? ' ' + badge('Quá hạn', 'error') : ''))}${k.kv('Người nhận quản lý tài sản', esc(pName(x.receiver || x.creator)))}
        ${k.kv('Loại mượn', esc(Q.purposes[x.purpose]), 'span2')}${k.kv('Đơn vị', esc(x.unit))}
        ${k.kv('Ngày bắt đầu mượn', esc(dmy(x.start)))}${k.kv('Hạn trả', over ? `<span class="t-err">${esc(dmy(x.due))}</span>` : esc(dmy(x.due)))}${k.kv('Số lượng còn nợ', num(mtOwe(x)))}
        ${k.kv('Tổng số lượng', num(mtQty(x)))}${k.kv('Tổng tiền (VNĐ)', money(mtMoney(x)))}${k.kv('Ngày tạo', esc(dmy(x.created)))}
        ${k.kv('Tiến độ giao', `${ls.filter((l) => l.giao >= l.cap).length}/${ls.length} dòng giao đủ`)}${k.kv('Tiến độ trả', `${ls.filter((l) => l.full).length}/${ls.length} dòng trả đủ`)}${k.kv('Người tạo', esc(pName(x.creator)))}
        ${apKv(k, x)}${k.kv('Hình thức đóng', x.closed ? badge(...MT_CLOSE(x)) : null)}${k.kv('Đóng phiếu', closedTxt)}
        ${k.kv('Trích yếu nội dung mượn', x.note ? esc(x.note) : null, 'span3')}</div>`);
    const ids = ok ? ls.filter((l) => (l.chua > 0 || l.owe > 0)).map((l) => l.id) : [];
    /* Review 02/12 #332: Xuất Excel danh mục hàng hoá của phiếu. */
    const tLines = () => cardX('Danh mục hàng hoá', xlsBtn(`Danh-muc-hang-hoa-${x.code}.xlsx`), `${store && ok && !x.closed ? `<p class="cap" style="margin:-8px 0 12px">Chọn dòng để cập nhật giao / trả hàng loạt; không chọn thì cập nhật mọi dòng còn hàng.${selOf(x.code).length ? ` Đang chọn ${selOf(x.code).length} dòng.` : ''}</p>` : ''}
      ${selTable(x.code, store && ok && !x.closed ? ids : [], [['Mã hàng', 120], ['Tên hàng', 260], ['Part number / Ký mã hiệu NSX', 190], ['Hãng sản xuất và xuất xứ', 210], ['Số serial', 190], ...xHead(MT_X), ['ĐVT', 80], ['Mã Sloc', 120], ['Kho', 220], ['Đề tài dự án', 160], ['SL yêu cầu', 100, 'r'], ['SL phụ lục', 100, 'r'], ['Đơn giá (VNĐ)', 140, 'r'], ['Thành tiền (VNĐ)', 150, 'r'],
      ['SL đã giao', 100, 'r'], ['SL chưa giao', 110, 'r'], ['SL trả vật lý', 110, 'r'], ['SL lập phiếu xuất', 140, 'r'], ['Tổng đã trả', 110, 'r'], ['SL còn nợ', 100, 'r'], ['Trạng thái giao', 160, 'c'], ['Trạng thái trả', 170, 'c'], ['Quá hạn', 100, 'c']], ls,
    (l, i) => `<td class="c">${chk(x.code, l.id, ids.includes(l.id) && store && !x.closed)}</td><td class="ord">${i + 1}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td><td>${l.mfr ? k.clamp(l.mfr) : dash}</td><td>${l.maker ? k.clamp(l.maker) : dash}</td><td>${l.serial ? k.clamp(l.serial) : dash}</td>${xCells(l, MT_X)}<td>${esc(l.uom)}</td>
      <td>${esc(slocOf(lineKho(x, l))) || dash}</td><td>${k.clamp(lineKho(x, l))}</td><td>${(l.projects || []).length ? l.projects.map(projLink).join('<br>') : dash}</td><td class="r num">${num(l.qty)}</td>
      <td class="r num">${l.add ? `+${num(l.add)}` : 0}</td><td class="r num">${l.price ? money(l.price) : dash}</td><td class="r num">${l.price ? money(l.price * l.cap) : dash}</td><td class="r num">${num(l.giao)}</td><td class="r num">${num(l.chua)}</td><td class="r num">${num(l.tra)}</td><td class="r num">${num(l.xk)}</td>
      <td class="r num">${num(l.paid)}</td><td class="r num">${l.owe > 0 ? `<b>${num(l.owe)}</b>` : num(l.owe)}</td><td class="c">${badge(...l.gSt)}</td>
      <td class="c">${badge(...l.tSt)}</td><td class="c">${over && l.owe > 0 ? badge('Quá hạn', 'error') : dash}</td>`)}`);
    const lanNo = {}; [true, false].forEach((g) => lansOf(x.tx, (y) => (y.type === 'GIAO') === g).forEach((L) => { lanNo[(g ? 'G' : 'T') + L.key] = L.no; }));
    const lanOf = (y) => { const g = y.type === 'GIAO'; return { g, key: lanKey(y), code: lanCode(x, g, lanNo[(g ? 'G' : 'T') + lanKey(y)]) }; };
    const tHist = () => k.card('Lịch sử giao trả', k.table([['Thao tác', 80, 'c'], ['Lần giao / trả', 150], ['Mã giao dịch', 140], ['Loại giao dịch', 150], ['Mã hàng', 120], ['Tên hàng', 260], ['Số lượng', 100, 'r'], ['Ngày thực tế', 120], ['Người giao / người trả', 180], ['Vị trí giao', 200],
      ['Chất lượng / tình trạng', 220], ['Số serial', 200], ['Mã phiếu xuất', 160], ['Tệp đính kèm', 240], ['Người cập nhật', 180], ['Thời gian cập nhật', 150], ['Ghi chú', 260]],
      x.tx.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
      (y) => { const l = x.lines.find((z) => z.id === y.line) || {}, L = lanOf(y);
        return `<td class="c"><div class="acts">${ibtn('download', L.g ? 'Xuất biên bản bàn giao của lần giao này' : 'Xuất biên bản trả hàng của lần trả này', `data-qlts-bb="${L.g ? 'GIAO' : 'TRA'}:${esc(x.code)}:${esc(L.key)}"`)}</div></td><td>${esc(L.code)}</td>
        <td>${esc(`${x.code}-${String(y.id).padStart(2, '0')}`)}</td><td>${badge(MT_TX[y.type] || y.type, y.type === 'GIAO' ? 'info' : 'success')}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td>
        <td class="r num">${num(y.qty)}</td><td class="num">${esc(dmy(y.date))}</td><td>${y.person ? k.clamp(pName(y.person)) : dash}</td><td>${y.place ? k.clamp(y.place) : dash}</td><td>${y.cond ? k.clamp(y.cond) : dash}</td><td>${y.serial ? k.clamp(y.serial) : dash}</td>
        <td>${y.pxk ? esc(y.pxk) : dash}</td><td>${(y.files || []).length ? y.files.map((f) => `<a class="link" data-qlts-dl="${esc(f)}">${esc(f)}</a>`).join('<br>') : dash}</td>
        <td>${esc(pName(y.by))}</td><td class="num">${esc(dmy(y.at))}</td><td>${y.note ? k.clamp(y.note) : dash}</td>`; }));
    return `<div class="pg" data-qlts-mt="${esc(x.code)}">
      ${head({ title: 'Chi tiết phiếu mượn trả tài sản', back: 'qlts/muon-tra', lg: true, info, right })}${alert}${tInfo}
      ${k.tabs('qmt:' + x.code, [['lines', 'Danh mục hàng hoá'], ['hist', 'Lịch sử giao trả'], ['annex', 'Phụ lục'], ['ap', 'Lịch sử phê duyệt'], ['docs', 'Hồ sơ']], { lines: tLines, hist: tHist, annex: () => annexTab(k, x), ap: () => apTab(k, x), docs: () => filesCard(x, true, `data-qlts-up="mt:${esc(x.code)}"`) })}</div>`;
  }

  /* ---------- SCR04 / SCR05 / SCR13: cập nhật giao / trả hàng loạt (vht-modal + bảng nhập) ---------- */
  function qtyDlg(o) {
    /* o = { title, rows: [{ id, mcode, name, uom, cols: [số…], max }], colHead: [[nhãn, rộng]], maxLabel, inLabel, dateLabel, fillLabel, pre, attach,
         fields?: [[khoá, nhãn, gợi ý, bắt buộc (mặc định có)]], people?: [[khoá, nhãn, options?, bắt buộc (mặc định có)]] (ô chọn — mặc định danh sách người), pv?: { khoá: giá trị đầu },
         overMsg?(row) (thông báo khi vượt max), rowText?: [nhãn, gợi ý] (ô chữ theo từng dòng),
         rowKinds?: [[mã, nhãn]] (loại theo từng dòng; mã XK có ô Mã phiếu xuất bắt buộc), bb?: nhãn ô tick xuất biên bản,
         serial?: có ô Số serial theo từng dòng (T125 K4), free?: [khoá người cho gõ tay tên ngoài hệ thống] (T125 K6 — ô gợi ý người dùng, gõ tên khác vẫn lưu),
         onOk(date, kind, pxk, note, [{ id, qty, kind, pxk, text }], files, xf, ex) } — ex = { people: { khoá: id }, bb: có tick xuất biên bản } */
    const pre = o.pre || [];
    const sel0 = new Set(pre.length ? pre : o.rows.map((r) => r.id));
    const ppl = Object.assign({}, o.pv), rk = {}, pOpts = {};
    (o.people || []).forEach(([key, , opts]) => { pOpts[key] = opts || people(); });
    o.rows.forEach((r) => { rk[r.id] = o.rowKinds ? o.rowKinds[0][0] : null; });
    /* T125 K6: ô người cho phép gõ tay — gợi ý theo danh sách người dùng; trùng tên người dùng thì lưu mã người dùng, không trùng thì lưu tên gõ tay. */
    const free = new Set(o.free || []);
    const pFree = (key, label) => `<input class="vctl" data-qlts-pf="${key}" list="qlts-dlg-pl-${key}" maxlength="255" placeholder="Chọn người dùng hoặc nhập tên" value="${esc(ppl[key] ? pName(ppl[key]) : '')}">
      <datalist id="qlts-dlg-pl-${key}">${pOpts[key].map((x) => `<option value="${esc(pName(x.value))}">${esc(x.label)}</option>`).join('')}</datalist>`;
    const pSel = (key, label) => free.has(key) ? pFree(key, label) : vSelect({ id: `qlts-dlg-${key}`, value: ppl[key] || null, options: pOpts[key], placeholder: `Chọn ${label.toLowerCase()}`, searchable: true,
      onChange: (v) => { ppl[key] = v; m.el.querySelector(`[data-qlts-pp="${key}"]`).innerHTML = pSel(key, label); m.el.querySelector(`[data-qlts-ppe="${key}"]`).hidden = !!v; } });
    const kSel = (id) => vSelect({ id: `qlts-rk-${id}`, value: rk[id], options: o.rowKinds.map(([value, label]) => ({ value, label })), searchable: false,
      onChange: (v) => { rk[id] = v; m.el.querySelector(`[data-qlts-rk="${id}"]`).innerHTML = kSel(id); syncRow(id); } });
    const th = (h, w, a) => `<th class="${a || ''}" style="min-width:${w}px">${h}</th>`;
    const m = vModal({ title: o.title, size: 'xl', body: `<div data-qlts-dlg>
        <div class="grid3">
          <div class="vfield"><div class="lr"><label>${o.dateLabel}</label><span class="req">*</span></div>${vDate('data-qlts-date', dmy(Q.today))}<p class="msg" data-qlts-date-err hidden></p></div>
          ${(o.people || []).map(([key, label, , req]) => `<div class="vfield"><div class="lr"><label>${label}</label>${req === false ? '' : '<span class="req">*</span>'}</div><div data-qlts-pp="${key}">${pSel(key, label)}</div><p class="msg" data-qlts-ppe="${key}" hidden>Bạn cần chọn ${esc(label)}.</p></div>`).join('')}
          ${(o.fields || []).map(([key, label, ph, req]) => `<div class="vfield"><div class="lr"><label>${label}</label>${req === false ? '' : '<span class="req">*</span>'}</div><input class="vctl" data-qlts-xf="${key}" maxlength="255" placeholder="${esc(ph)}"><p class="msg" data-qlts-xfe="${key}" hidden>Bạn cần nhập ${esc(label)}.</p></div>`).join('')}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:4px 0 8px"><span class="cap">Chỉ hiện dòng còn ${esc(o.maxLabel.toLowerCase())}. Bỏ chọn dòng không cập nhật lần này.</span>
          <button type="button" class="vbtn secondary" data-qlts-fill>${esc(o.fillLabel)}</button></div>
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="c" style="width:48px"><input type="checkbox" data-qlts-dall checked aria-label="Chọn tất cả"></th><th class="ord">STT</th>${th('Mã hàng', 110)}${th('Tên hàng', 240)}${th('ĐVT', 70)}
          ${o.colHead.map(([h, w]) => th(h, w, 'r')).join('')}${th(esc(o.maxLabel), 110, 'r')}${th(`${esc(o.inLabel)} <span class="req">*</span>`, 140, 'r')}
          ${o.rowKinds ? th('Loại trả <span class="req">*</span>', 200) + th('Mã phiếu xuất', 170) : ''}${o.rowText ? th(esc(o.rowText[0]), 240) : ''}${o.serial ? th('Số serial', 240) : ''}</tr></thead>
          <tbody>${o.rows.map((r, i) => `<tr data-qlts-r="${r.id}"><td class="c"><input type="checkbox" data-qlts-on="${r.id}" ${sel0.has(r.id) ? 'checked' : ''}></td><td class="ord">${i + 1}</td><td>${r.mcode ? esc(r.mcode) : dash}</td><td>${esc(r.name)}</td><td>${esc(r.uom)}</td>
            ${r.cols.map((c) => `<td class="r num">${c == null ? dash : num(c)}</td>`).join('')}<td class="r num">${num(r.max)}</td>
            <td class="r"><input class="vctl num r" style="width:110px" inputmode="decimal" data-qlts-q="${r.id}" placeholder="0" ${sel0.has(r.id) ? '' : 'disabled'}><div class="t-err" data-qlts-qe="${r.id}" hidden></div></td>
            ${o.rowKinds ? `<td><div data-qlts-rk="${r.id}" style="width:184px">${kSel(r.id)}</div></td><td><input class="vctl" style="width:150px" data-qlts-rpxk="${r.id}" maxlength="50" placeholder="Nhập mã phiếu xuất" disabled><div class="t-err" data-qlts-rpe="${r.id}" hidden>Nhập mã phiếu xuất.</div></td>` : ''}
            ${o.rowText ? `<td><input class="vctl" style="width:224px" data-qlts-rt="${r.id}" maxlength="500" placeholder="${esc(o.rowText[1])}" ${sel0.has(r.id) ? '' : 'disabled'}></td>` : ''}
            ${o.serial ? `<td><input class="vctl" style="width:224px" data-qlts-sn="${r.id}" maxlength="1000" placeholder="Nhập số serial, cách nhau dấu phẩy" ${sel0.has(r.id) ? '' : 'disabled'}></td>` : ''}</tr>`).join('')}</tbody></table></div>
        <div class="vfield" style="margin-top:12px"><div class="lr"><label>Ghi chú</label></div><textarea class="vctl" rows="2" maxlength="1000" data-qlts-note placeholder="Nhập ghi chú"></textarea></div>
        ${o.attach ? `<div class="vfield"><div class="lr"><label>Tệp đính kèm</label></div><div data-qlts-att></div></div>` : ''}
        ${o.bb ? `<label class="vcheck" style="display:inline-flex;gap:8px;align-items:center;margin-top:4px"><input type="checkbox" data-qlts-bbx checked> ${esc(o.bb)}</label>` : ''}</div>`,
    actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qlts-ok>Xác nhận</button>' });
    const $ = (s) => m.el.querySelector(s), $$ = (s) => [...m.el.querySelectorAll(s)];
    /* Ô của một dòng theo trạng thái chọn: số lượng, ô chữ; Mã phiếu xuất chỉ mở khi dòng chọn và Loại trả = Lập phiếu xuất. */
    function syncRow(id) {
      const on = $(`[data-qlts-on="${id}"]`).checked, q = $(`[data-qlts-q="${id}"]`), t = $(`[data-qlts-rt="${id}"]`), p = $(`[data-qlts-rpxk="${id}"]`), sn = $(`[data-qlts-sn="${id}"]`);
      q.disabled = !on; if (!on) q.value = '';
      if (t) { t.disabled = !on; if (!on) t.value = ''; }
      if (sn) { sn.disabled = !on; if (!on) sn.value = ''; }
      if (p) { p.disabled = !on || rk[id] !== 'XK'; if (p.disabled) { p.value = ''; $(`[data-qlts-rpe="${id}"]`).hidden = true; } }
    }
    /* Review 02/12 #357: cả lần giao (mượn) và lần trả đều đính kèm được biên bản / ảnh chụp; tệp lưu vào tab Hồ sơ và gắn với dòng lịch sử. */
    const files = [];
    const drawAtt = () => { const box = $('[data-qlts-att]'); if (!box) return;
      box.innerHTML = `<button type="button" class="imp-zone" data-qlts-att-pick><span class="imp-glyph">${icon('upload')}</span><span class="imp-hint">Kéo thả file vào đây hoặc bấm để chọn</span>
        <span class="imp-sub">Hỗ trợ .pdf, .docx, .xlsx, ảnh (tối đa 20MB), chọn được nhiều tệp</span></button>
        ${files.map((f, i) => `<div class="row" style="justify-content:space-between;margin-top:6px"><a class="link">${esc(f)}</a>${ibtn('del', 'Xoá tệp', `data-qlts-att-rm="${i}"`)}</div>`).join('')}`; };
    drawAtt();
    m.el.addEventListener('click', (e) => {
      if (e.target.closest('[data-qlts-att-pick]')) { files.push(`${o.attach}-${files.length + 1}.pdf`); drawAtt(); return; }
      const rm = e.target.closest('[data-qlts-att-rm]'); if (rm) { files.splice(Number(rm.dataset.qltsAttRm), 1); drawAtt(); }
    });
    m.el.addEventListener('change', (e) => {
      const on = e.target.closest('[data-qlts-on]');
      if (on) syncRow(on.dataset.qltsOn);
      if (e.target.closest('[data-qlts-dall]')) { const c = e.target.checked; $$('[data-qlts-on]').forEach((x) => { x.checked = c; syncRow(x.dataset.qltsOn); }); }
    });
    $('[data-qlts-fill]').onclick = () => $$('[data-qlts-on]').forEach((x) => { if (x.checked) { const r = o.rows.find((y) => String(y.id) === x.dataset.qltsOn); $(`[data-qlts-q="${r.id}"]`).value = r.stock == null ? r.max : Math.min(r.max, r.stock); } });
    $('[data-qlts-ok]').onclick = () => {
      let ok = true;
      const date = fromDmy($('[data-qlts-date]').value), de = $('[data-qlts-date-err]');
      de.hidden = !!date && date <= Q.today; de.textContent = !date ? 'Ngày phải đúng định dạng DD/MM/YYYY.' : 'Ngày thực tế không được sau ngày hiện tại.';
      if (!de.hidden) ok = false;
      (o.people || []).forEach(([key, , , req]) => {
        if (free.has(key)) { const t = $(`[data-qlts-pf="${key}"]`).value.trim(), hit = pOpts[key].find((x) => pName(x.value) === t); ppl[key] = hit ? hit.value : t; }
        const bad = req !== false && !ppl[key]; $(`[data-qlts-ppe="${key}"]`).hidden = !bad; if (bad) ok = false; });
      const xf = {};
      (o.fields || []).forEach(([key, , , req]) => { xf[key] = $(`[data-qlts-xf="${key}"]`).value.trim(); const bad = req !== false && !xf[key]; $(`[data-qlts-xfe="${key}"]`).hidden = !bad; if (bad) ok = false; });
      const out = [];
      $$('[data-qlts-on]').forEach((x) => {
        if (!x.checked) return;
        const r = o.rows.find((y) => String(y.id) === x.dataset.qltsOn), raw = $(`[data-qlts-q="${r.id}"]`).value.trim(), q = num0(raw), er = $(`[data-qlts-qe="${r.id}"]`);
        const msg = !raw ? 'Nhập số lượng.' : !(q > 0) ? 'Số lượng phải lớn hơn 0.' : q > r.max ? (o.overMsg ? o.overMsg(r) : `Không vượt ${num(r.max)}.`) : r.stock != null && q > r.stock ? `Vượt tồn tại kho (còn ${num(r.stock)}).` : '';
        er.hidden = !msg; er.textContent = msg;
        const p = $(`[data-qlts-rpxk="${r.id}"]`), pxk = p ? p.value.trim() : '', pBad = !!o.rowKinds && rk[r.id] === 'XK' && !pxk;
        if (p) $(`[data-qlts-rpe="${r.id}"]`).hidden = !pBad;
        const t = $(`[data-qlts-rt="${r.id}"]`), sn = $(`[data-qlts-sn="${r.id}"]`);
        if (msg || pBad) ok = false; else out.push({ id: r.id, qty: q, kind: rk[r.id], pxk, text: t ? t.value.trim() : '', serial: sn ? sn.value.trim() : '' });
      });
      if (ok && !out.length) { toast('Bạn cần chọn ít nhất một dòng hàng hoá để cập nhật.', 'warn'); return; }
      if (!ok) return;
      const bb = !!($('[data-qlts-bbx]') || {}).checked;
      m.close();
      o.onOk(date, null, '', $('[data-qlts-note]').value.trim(), out, files.slice(), xf, { people: Object.assign({}, ppl), bb });
    };
  }
  /* #422, #426: biên bản bàn giao / trả hàng theo ngày — gồm mọi dòng giao (hoặc trả) của phiếu trong ngày đó. Mẫu chờ khách (P-QLTS-02). */
  const bbName = (kind, code) => `${kind === 'GIAO' ? 'Bien-ban-ban-giao' : 'Bien-ban-tra-hang'}-${code}.docx`; // code = mã lần (#637)
  /* Review 04/12 #491–#494: biên bản theo ngày — sửa nội dung trước khi xuất. Mở sau Xác nhận của hộp thoại giao / trả (có tick) hoặc từ Thao tác khác (chọn ngày).
     Nội dung đã sửa lưu theo phiếu + loại + ngày (x.bbs) để lần xuất sau mở lại; tệp xuất ghi vào tab Hồ sơ. Bố cục GIẢ LẬP P-QLTS-02 (chưa có mẫu khách). */
  const pInfo = (id) => { const p = D.personas.find((y) => y.id === id) || {}; return { name: p.name || pName(id), role: p.role || '', unit: p.unit || '' }; };
  /* #637: biên bản theo lần giao / trả (lan = khoá lần của lansOf). */
  function bbDraft(kind, x, lan) {
    const giao0 = kind === 'GIAO', L = lansOf(x.tx, (y) => (y.type === 'GIAO') === giao0).find((z) => z.key === lan) || { no: 1, rows: [], date: Q.today };
    const key = `${kind}|${lan}`, rows = L.rows, date = L.date, code = lanCode(x, giao0, L.no);
    const old = (x.bbs || {})[key];
    const f = rows[0] || {}, giao = kind === 'GIAO';
    const A = pInfo(giao ? f.person || f.by : f.person || x.receiver), B = pInfo(giao ? x.receiver : f.by);
    const k0 = db().kho.find((y) => y.name === lineKho(x, x.lines.find((l) => l.id === f.line) || {}));
    const base = { no: `${giao ? 'BBBG' : 'BBTH'}-${code}`, date: dmy(date), place: (giao && f.place) || (k0 ? k0.addr : ''),
      aName: A.name, aRole: A.role, aUnit: A.unit, bName: B.name, bRole: B.role, bUnit: B.unit, copies: '2',
      concl: giao ? `Bên giao đã bàn giao đủ số lượng, chủng loại hàng hoá nêu trên cho bên nhận. Bên nhận có trách nhiệm quản lý, sử dụng đúng mục đích và hoàn trả trước ngày ${dmy(x.due)}.`
        : 'Bên nhận đã nhận lại hàng hoá trả hàng vật lý nêu trên; các dòng lập phiếu xuất đơn vị giữ lại, kho làm thủ tục xuất kho theo mã phiếu xuất.',
      rows: {} };
    rows.forEach((y) => { base.rows[y.id] = { cond: y.cond || '', note: y.note || '' }; });
    if (old) { Object.assign(base, old, { rows: Object.assign(base.rows, old.rows) }); }
    return { key, rows, code, date, d: base };
  }
  function bbEdit(kind, code, lan) {
    const x = mtOf(code), giao = kind === 'GIAO', cur = bbDraft(kind, x, lan);
    const title = giao ? 'Biên bản bàn giao tài sản' : 'Biên bản trả hàng';
    const m = vModal({ title, size: 'xl', body: '<div data-qlts-bbbox></div>',
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qlts-bb-ok>Xuất biên bản</button>' });
    const box = m.el.querySelector('[data-qlts-bbbox]'), $ = (s) => box.querySelector(s);
    const inp = (key, label, o) => `<div class="vfield${o && o.cls ? ' ' + o.cls : ''}"><div class="lr"><label>${label}</label>${o && o.req ? '<span class="req">*</span>' : ''}</div>
      <input class="vctl" data-qbb="${key}" maxlength="${(o && o.max) || 255}" value="${esc(cur.d[key] || '')}"><p class="msg" data-qbbe="${key}" hidden></p></div>`;
    /* Đọc lại các ô vào bản nháp (gọi trước khi đổi ngày hoặc xuất). */
    const read = () => { box.querySelectorAll('[data-qbb]').forEach((i) => { cur.d[i.dataset.qbb] = i.value; });
      box.querySelectorAll('[data-qbbr]').forEach((i) => { const [id, f] = i.dataset.qbbr.split(':'); (cur.d.rows[id] = cur.d.rows[id] || {})[f] = i.value; }); };
    function draw() {
      const k = K();
      box.innerHTML = `<p class="cap" style="margin:0 0 12px">Phiếu <b>${esc(x.code)}</b> — ${esc(pName(x.receiver))}, ${esc(x.unit)}. ${giao ? 'Lần giao' : 'Lần trả'} <b>${esc(cur.code)}</b> ngày ${esc(dmy(cur.date))}. Sửa nội dung nếu cần rồi bấm <b>Xuất biên bản</b>; nội dung đã sửa được lưu cho lần xuất sau.</p>
        <div class="grid3">
          ${inp('no', 'Số biên bản', { req: true, max: 50 })}
          <div class="vfield"><div class="lr"><label>Ngày lập</label><span class="req">*</span></div>${vDate('data-qbb="date"', cur.d.date)}<p class="msg" data-qbbe="date" hidden></p></div>
          ${inp('place', 'Địa điểm', { max: 500 })}</div>
        <h4 style="margin:12px 0 8px">Bên giao</h4><div class="grid3">${inp('aName', 'Họ và tên', { req: true })}${inp('aRole', 'Chức vụ')}${inp('aUnit', 'Đơn vị')}</div>
        <h4 style="margin:12px 0 8px">Bên nhận</h4><div class="grid3">${inp('bName', 'Họ và tên', { req: true })}${inp('bRole', 'Chức vụ')}${inp('bUnit', 'Đơn vị')}</div>
        <h4 style="margin:12px 0 8px">Danh mục hàng hoá ${giao ? 'bàn giao' : 'trả'}</h4>
        ${k.table([['Mã hàng', 120], ['Tên hàng', 240], ['ĐVT', 70], ['Số lượng', 90, 'r'], ['Số serial', 180]].concat(giao ? [] : [['Loại trả', 150], ['Mã phiếu xuất', 140]], [[giao ? 'Chất lượng tài sản' : 'Tình trạng lúc trả', 220], ['Ghi chú', 220]]), cur.rows,
    (y) => { const l = x.lines.find((z) => z.id === y.line) || {}, r = cur.d.rows[y.id] || {};
      return `<td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td><td>${esc(l.uom || '')}</td><td class="r num">${num(y.qty)}</td><td>${y.serial ? esc(y.serial) : dash}</td>${giao ? '' : `<td>${esc(MT_TX[y.type])}</td><td>${y.pxk ? esc(y.pxk) : dash}</td>`}
        <td><input class="vctl" style="width:204px" maxlength="500" data-qbbr="${y.id}:cond" value="${esc(r.cond || '')}"></td><td><input class="vctl" style="width:204px" maxlength="500" data-qbbr="${y.id}:note" value="${esc(r.note || '')}"></td>`; })}
        <div class="grid3" style="margin-top:12px"><div class="vfield span2"><div class="lr"><label>Ý kiến / kết luận</label></div><textarea class="vctl" rows="3" maxlength="2000" data-qbb="concl">${esc(cur.d.concl || '')}</textarea></div>
          ${inp('copies', 'Số bản', { max: 2 })}</div>`;
    }
    draw();
    m.el.querySelector('[data-qlts-bb-ok]').onclick = () => {
      read();
      const bad = {}, d = cur.d;
      if (!String(d.no || '').trim()) bad.no = 'Bạn cần nhập Số biên bản.';
      if (!fromDmy(d.date)) bad.date = 'Ngày lập phải đúng định dạng DD/MM/YYYY.';
      if (!String(d.aName || '').trim()) bad.aName = 'Bạn cần nhập họ tên bên giao.';
      if (!String(d.bName || '').trim()) bad.bName = 'Bạn cần nhập họ tên bên nhận.';
      box.querySelectorAll('[data-qbbe]').forEach((p) => { const e = bad[p.dataset.qbbe]; p.hidden = !e; p.textContent = e || ''; });
      box.querySelectorAll('[data-qbb]').forEach((i) => { if (bad[i.dataset.qbb]) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); });
      if (Object.keys(bad).length) return;
      (x.bbs = x.bbs || {})[cur.key] = JSON.parse(JSON.stringify(d));
      const name = bbName(kind, cur.code);
      if (!(x.files || []).some((f) => f.name === name)) (x.files = x.files || []).push({ name, kind: giao ? 'BBG' : 'BBN', by: pid(), at: now() });
      save(); m.close();
      toast(`<b>Thành công</b><br>Đã xuất ${giao ? 'biên bản bàn giao' : 'biên bản trả hàng'} ${esc(name)}. Tệp lưu ở tab Hồ sơ.`); rerender();
    };
  }
  function mtGiao(code) {
    const x = mtOf(code), ls = mtLines(x).filter((l) => l.chua > 0), pre = selOf(code).filter((id) => ls.some((l) => l.id === id));
    /* Review 03/12 #420: Người giao (chọn), Vị trí giao (gõ chữ), Chất lượng tài sản theo từng dòng; #422 xuất biên bản bàn giao của ngày giao. */
    qtyDlg({ title: 'Cập nhật giao hàng', dateLabel: 'Ngày giao thực tế', maxLabel: 'SL chưa giao', inLabel: 'SL giao lần này', fillLabel: 'Giao toàn bộ số lượng còn lại', pre,
      attach: `Bien-ban-giao-hang-${x.code}`, people: [['giver', 'Người giao']], fields: [['place', 'Vị trí giao', 'Nhập vị trí giao hàng', false]],
      rowText: ['Chất lượng tài sản', 'Nhập chất lượng tài sản khi giao'], serial: true, bb: 'Xuất biên bản bàn giao của ngày giao này',
      /* #485 / Q4 (D-172): số giao lần này không vượt tồn tại kho của mã hàng tại Sloc của dòng. */
      colHead: [['SL yêu cầu + phụ lục', 150], ['SL đã giao', 100], ['Tồn tại kho', 100]],
      rows: ls.map((l) => { const st = l.mcode ? atKhoOf(lineKho(x, l), l.mcode) : null; return { id: l.id, mcode: l.mcode, name: l.name, uom: l.uom, cols: [l.cap, l.giao, st], max: l.chua, stock: st }; }),
      onOk: (date, kind, pxk, note, out, files, xf, ex) => {
        let n = Math.max(0, ...x.tx.map((y) => y.id));
        const lan = lanNext(x.tx); // #637: một lần Xác nhận = một lần giao
        out.forEach((r) => x.tx.push({ id: ++n, lan, type: 'GIAO', line: r.id, qty: r.qty, date, person: ex.people.giver, place: xf.place || '', cond: r.text, serial: r.serial, by: pid(), at: now(), note, files }));
        files.forEach((f) => (x.files = x.files || []).push({ name: f, kind: 'BBG', by: pid(), at: now() }));
        save(); SEL.clear();
        toast(`<b>Thành công</b><br>Đã cập nhật giao hàng ${out.length} dòng.`); rerender();
        if (ex.bb) bbEdit('GIAO', x.code, 'L' + lan); // #492: tick → Xác nhận → mở biên bản để sửa rồi xuất (#493)
      } });
  }
  function mtTra(code) {
    const x = mtOf(code), ls = mtLines(x).filter((l) => l.owe > 0), pre = selOf(code).filter((id) => ls.some((l) => l.id === id));
    /* Review 03/12 #423: Người trả, Tình trạng lúc trả theo từng dòng; #425 Loại trả theo từng dòng (Trả hàng vật lý / Lập phiếu xuất + Mã phiếu); #426 xuất biên bản trả hàng. */
    qtyDlg({ title: 'Cập nhật trả hàng', dateLabel: 'Ngày trả thực tế', maxLabel: 'SL còn nợ', inLabel: 'SL trả lần này', fillLabel: 'Trả toàn bộ số lượng còn nợ', pre,
      rowKinds: [['TRA', MT_TX.TRA], ['XK', MT_TX.XK]], attach: `Bien-ban-nhan-hang-${x.code}`, people: [['returner', 'Người trả']],
      rowText: ['Tình trạng lúc trả', 'Nhập tình trạng tài sản lúc trả'], serial: true, bb: 'Xuất biên bản trả hàng của ngày trả này',
      colHead: [['SL đã giao', 100], ['Tổng đã trả', 100]], rows: ls.map((l) => ({ id: l.id, mcode: l.mcode, name: l.name, uom: l.uom, cols: [l.giao, l.paid], max: l.owe })),
      onOk: (date, kind, pxk, note, out, files, xf, ex) => {
        let n = Math.max(0, ...x.tx.map((y) => y.id));
        const lan = lanNext(x.tx); // #637
        out.forEach((r) => x.tx.push(Object.assign({ id: ++n, lan, type: r.kind, line: r.id, qty: r.qty, date, person: ex.people.returner, cond: r.text, serial: r.serial, by: pid(), at: now(), note, files }, r.kind === 'XK' ? { pxk: r.pxk } : {})));
        files.forEach((f) => (x.files = x.files || []).push({ name: f, kind: 'BBN', by: pid(), at: now() }));
        const closed = mtAuto(x);
        save(); SEL.clear();
        toast(`<b>Thành công</b><br>Đã cập nhật trả hàng ${out.length} dòng.${closed ? ' Mọi dòng đã trả đủ — phiếu tự động đóng.' : ''}`); rerender();
        if (ex.bb) bbEdit('TRA', x.code, 'L' + lan); // #491: tick → Xác nhận → mở biên bản để sửa rồi xuất (#494)
      } });
  }

  /* =====================================================================
     F02 — Lấy hàng trước
     ===================================================================== */
  /* Review 07/12 #551: thêm Chờ duyệt / Từ chối; Mở đổi thành Đã duyệt (chưa cập nhật tiến độ / giao hàng). */
  const LT_ST = { NHAP: ['Dự thảo', 'default'], CHO: ['Chờ duyệt', 'warning'], OPEN: ['Đã duyệt', 'default'], XL: ['Đang xử lý', 'info'], DONG: ['Đóng', 'success'], TC: ['Từ chối', 'error'] };
  const ltOf = (code) => db().lt.find((x) => x.code === code) || null;
  const ltAll = () => db().lt.filter(canSee);
  const ltHref = (x) => 'qlts/lay-truoc/' + encodeURIComponent(x.code);
  const ltStKey = (x) => (x.closed ? 'DONG' : apSt(x) !== 'OK' ? apSt(x) : x.log.length || (x.gx || []).length || (x.mv || []).length ? 'XL' : 'OPEN');
  const ltBadge = (x) => (isCancel(x) ? badge('Đã hủy', 'default') : badge(...LT_ST[ltStKey(x)]));
  const ltCanEdit = (x) => !x.closed && !x.log.length && !(x.gx || []).length && !approved(x) && (isStore() || x.creator === pid());
  const ltProg = (x) => (x.lines.length ? Math.round((100 * x.lines.filter((l) => l.outAt).length) / x.lines.length) : 0);
  const BUY_V = { CHUA_DX: 'default', DA_DX: 'info', DA_DT: 'info', DA_HD: 'warning', DA_NK: 'success' };
  /* Review 07/12 #542: Tình trạng mua không chọn tay — suy ra từ ngày nhập kho, hợp đồng, Mã ĐXMS của dòng (l.buy chỉ còn giữ mốc "Đã chọn đối tác" của dữ liệu cũ). */
  const ltBuy = (x, l) => (l.inAt ? 'DA_NK' : x.hd ? 'DA_HD' : l.buy === 'DA_DT' ? 'DA_DT' : l.dxms || x.dxms ? 'DA_DX' : 'CHUA_DX');
  const buyBadge = (x, l) => { const b = ltBuy(x, l); return badge(Q.buySt[b], BUY_V[b]); };
  /* #544, #545: SL được giao = SL yêu cầu + tổng phụ lục bổ sung; giao hàng cho đơn vị ghi theo từng lần (x.gx).
     Review 08/12 #570 + P-QLTS-18: nhập kho / xuất kho ghi theo số lượng từng lần (x.mv: NK / XK, kho của lần nhập); xuất không vượt số đã nhập → tồn không âm. */
  const ltAnnex = annexQty;
  const ltGiao = (x, l) => sum((x.gx || []).filter((y) => y.line === l.id), (y) => y.qty);
  const ltMv = (x, l, type) => sum((x.mv || []).filter((y) => y.line === l.id && y.type === type), (y) => y.qty);
  const ltLine = (x, l) => { const add = ltAnnex(x, l), cap = l.qty + add, giao = ltGiao(x, l), nk = ltMv(x, l, 'NK'), xk = ltMv(x, l, 'XK');
    return Object.assign({}, l, { add, cap, giao, left: Math.max(0, cap - giao), nk, xk, nkLeft: Math.max(0, cap - nk), xkLeft: Math.max(0, nk - xk) }); };
  const ltLines = (x) => x.lines.map((l) => ltLine(x, l));
  /* Kho (Mã Sloc) của lần nhập gần nhất, không có thì kho dự kiến của dòng. */
  const ltKho = (x, l) => { const m = (x.mv || []).filter((y) => y.line === l.id && y.type === 'NK').pop(); return m ? m.kho : l.kho || ''; };
  /* LT-BR15: mọi dòng đã xuất kho → tự đóng. */
  function ltAuto(x) { if (!x.closed && x.lines.length && x.lines.every((l) => l.outAt)) { x.closed = { by: 'system', at: now(), reason: '', manual: false }; return true; } return false; }
  const ltLinkCell = (x) => [x.dxms ? dxLink(x.dxms) : '', x.hd ? hdLink(x.hd) : ''].filter(Boolean).join('<br>') || dash;
  /* Review 08/12 #561: Đề tài / dự án chọn trong danh sách hoặc nhập tay (thay giá trị Khác + Mã đề tài của #533). Mã không có trong danh mục hiện chữ thường. */
  const ltProjCell = (x) => (!x.project ? dash : projName(x.project) ? projLink(x.project) : esc(x.project));
  const ltProjTxt = (x) => (x.project ? `${x.project} ${projName(x.project)}`.trim() : '');
  /* #559: Đối tác chọn từ danh mục Nhà cung cấp (Danh mục dùng chung) hoặc nhập tay. */
  const partnerNames = () => [...new Set(((window.Catalog && window.Catalog.rows('nha-cung-cap')) || []).map((r) => r.name || r.short)
    .concat(db().lt.flatMap((x) => [x.partner].concat(x.lines.map((l) => l.partner)))).filter(Boolean))].sort();
  const ltRecvOpts = () => D.personas.filter((p) => !p.sx && !p.all && p.id !== 'td').map((p) => ({ value: p.id, label: `${p.name} — ${p.unit}` }));
  const nDone = (x, f) => x.lines.filter((l) => l[f]).length;

  function ltList() {
    // Theo: task-management (danh sách đối tượng) — khuôn listPage chung
    const k = K();
    const info = { scr: 'SCR-QLTS-06', name: 'Danh sách phiếu lấy hàng trước', uc: 'Blueprint F02 SCR06; BBLV QLTS 01/12/2026 §2.3; review 07/12 #534, #551; review 10/12 #640',
      notes: ['Đề xuất lấy hàng để dùng trước khi hàng <b>chưa nhập kho</b> chính thức (LT-BR01). Thủ kho theo dõi tiến độ mua, ngày nhập kho, KCS, xuất kho và giao hàng cho đơn vị từng dòng.',
        'Trạng thái: <b>Chờ duyệt</b> (vừa lập, chờ TTMS — review 07/12 #551), <b>Đã duyệt</b> (chưa cập nhật), <b>Đang xử lý</b>, <b>Đóng</b> (mọi dòng đã xuất kho — hệ thống tự đóng; khách 10/12 không cho đóng thủ công — T125 K1), <b>Từ chối</b>; phiếu <b>Đã hủy</b> (T125 K3) ở tab Đóng. Tiến độ hoàn tất = số dòng đã xuất kho / tổng số dòng (LT-BR14).',
        'Review 07/12 #534: bỏ trường Lý do lấy hàng trước (cột, bộ lọc). <b>Hồ sơ ĐTMS</b>: ĐXMS / hợp đồng liên quan chọn từ ĐTMS hoặc nhập tay (không bắt buộc) — mã có trên ĐTMS mở thẳng màn ĐTMS (P-QLTS-06).',
        'Review 10/12 #640: tab theo từng trạng thái giống Mượn trả tài sản — Dự thảo / Chờ duyệt / Đã duyệt / Đang xử lý / Đóng (gồm phiếu Đã hủy, cột Hình thức đóng) / Từ chối; TTMS mở sẵn tab Chờ duyệt, người khác tab Đã duyệt (thay 3 tab Mở / Đang giao / Đóng của #554). Nút <b>Xuất danh sách hàng hóa</b> xuất mọi dòng hàng của các phiếu trong tab và bộ lọc hiện tại. #562: bỏ cột Đơn hàng (bỏ trường Nhận từ đơn hàng nào).'],
      q: ['P-QLTS-01', 'P-QLTS-04', 'P-QLTS-06', 'P-QLTS-16'], src: 'task-management/task-management.component · /task-management (tab trạng thái như app-tabs)' };
    const all = ltAll(), tab = stTab('qlt', LT_ST, 'OPEN');
    return k.listPage({
      id: 'qlt', exp: 'Danh sach phieu lay hang truoc', title: 'Danh sách phiếu lấy hàng trước', ph: 'Tìm kiếm theo mã phiếu, tên hàng hoá, đối tác', info, top: stTabs('qlt', LT_ST, all, ltStKey, 'OPEN'),
      right: goodsBtn('Danh-sach-hang-hoa-lay-hang-truoc.xlsx') + (canCreate() ? `<button class="vbtn primary" data-go="qlts/lay-truoc/create">${icon('add')} Thêm mới</button>` : ''),
      rows: () => all.filter((x) => ltStKey(x) === tab).sort((a, b) => (a.code < b.code ? 1 : -1)),
      kwText: (x) => `${x.code} ${x.dxms || ''} ${x.hd || ''} ${x.project || ''} ${x.partner || ''} ${x.lines.map((l) => `${l.mcode} ${l.name} ${l.mfr || ''} ${l.maker || ''} ${l.serial || ''} ${l.partner || ''}`).join(' ')}`,
      empty: () => ({ unit: null, receiver: null, project: null, from: '', to: '' }),
      match: (x, f) => (!f.unit || x.unit === f.unit) && (!f.receiver || x.receiver === f.receiver) && (!f.project || x.project === f.project)
        && (!fromDmy(f.from) || x.created.slice(0, 10) >= fromDmy(f.from)) && (!fromDmy(f.to) || x.created.slice(0, 10) <= fromDmy(f.to)),
      adv: (txt, sel, range) => `${sel('unit', 'Đơn vị yêu cầu', { options: optL(Q.units) })}${sel('receiver', 'Người nhận hàng', { options: ltRecvOpts() })}
        ${sel('project', 'Đề tài / dự án', { options: projOpts() })}
        ${range('from', 'to', 'Ngày tạo')}`,
      cols: [['Thao tác', 90, 'c'], ['Trạng thái', 120, 'c'], ['Mã phiếu', 120], ['Ngày tạo', 150], ['Đơn vị yêu cầu', 200], ['Người nhận hàng', 170], ['Đối tác', 220],
        ['Hồ sơ ĐTMS', 150], ['Đề tài / dự án', 170], ['Tổng số dòng', 110, 'r'], ['Dòng giao đủ', 110, 'r'], ['Đã nhập kho', 110, 'r'], ['Đã KCS', 90, 'r'], ['Đã xuất kho', 110, 'r'], ['Tiến độ hoàn tất', 130, 'r']].concat(tab === 'DONG' ? [['Hình thức đóng', 130, 'c']] : []),
      href: ltHref,
      cell: (x) => `<td class="c"><div class="acts">${ltCanEdit(x) ? ibtn('edit', 'Sửa', `data-go="${ltHref(x)}/edit"`) : ''}</div></td><td class="c">${ltBadge(x)}</td>
        <td><a class="link" data-go="${ltHref(x)}">${esc(x.code)}</a></td><td class="num">${esc(dmy(x.created))}</td><td>${k.clamp(x.unit)}</td><td>${k.clamp(pName(x.receiver))}</td>
        <td>${x.partner ? k.clamp(x.partner) : dash}</td><td>${ltLinkCell(x)}</td><td>${ltProjCell(x)}</td><td class="r num">${x.lines.length}</td><td class="r num">${ltLines(x).filter((l) => l.giao >= l.cap).length}</td>
        <td class="r num">${nDone(x, 'inAt')}</td><td class="r num">${nDone(x, 'kcsAt')}</td><td class="r num">${nDone(x, 'outAt')}</td><td class="r num">${ltProg(x)}%</td>${tab === 'DONG' ? `<td class="c">${x.closed ? badge(...MT_CLOSE(x)) : dash}</td>` : ''}`,
    });
  }
  /* Review 07/12 #535–#537: thêm Ký mã hiệu nhà sản xuất (10/12 #639: đổi nhãn Part number / Ký mã hiệu NSX, thêm Hãng sản xuất và xuất xứ, Số serial), Đối tác giao, Ngày giao hàng dự kiến. */
  /* Review 08/12 P-QLTS-18: thêm Mã Sloc (kho dự kiến nhập) của dòng — để ghi nhập / xuất kho hàng lấy trước vào thẻ kho đúng kho. */
  const LT_COLS = [['Mã hàng hoá', 150, 'mcode', false, 'item'], ['Tên hàng hoá', 280, 'name', true], ['Part number / Ký mã hiệu NSX', 200, 'mfr'], ['Hãng sản xuất và xuất xứ', 220, 'maker'], ['Số serial', 200, 'serial'], ...xCols(LT_X), ['Đơn vị tính', 110, 'uom', true], ['Số lượng', 120, 'qty', true, 'num'],
    ['Kho nhập (Mã Sloc)', 250, 'kho', false, 'kho'], ['Đối tác giao', 240, 'partner', false, 'partner'], ['Ngày giao hàng dự kiến', 180, 'eta', false, 'date'], ['Ghi chú', 220, 'note']];
  /* Ô chọn hoặc nhập tay (input + datalist, #558, #560, #561): giá trị gõ tay được giữ nguyên; danh sách gợi ý theo mã. */
  const dlL = (id, list) => `<datalist id="${id}">${list.map(([v, l]) => `<option value="${esc(v)}"${l ? ` label="${esc(l)}"` : ''}>${l ? esc(l) : ''}</option>`).join('')}</datalist>`;
  /* Nút đầu form phiếu lấy hàng trước / ký gửi (#563–#565, #575): Lưu nháp → Xuất biên bản / tờ trình → Gửi duyệt. Phiếu đang Chờ duyệt chỉ Lưu. */
  /* Review 10/12 #634, #635: phiếu mượn chỉ Lưu nháp / Gửi duyệt (exp = null) — xuất biên bản mượn ở màn chi tiết sau khi lưu. */
  const formBtns = (x, back, exp) => { const xb = exp ? `<button type="submit" class="vbtn secondary" data-qlts-mode="exp">${icon('download')} ${exp}</button>` : '';
    return `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button>`
    + (!x || apCanSend(x) ? `<button type="submit" class="vbtn secondary" data-qlts-mode="draft">Lưu nháp</button>${xb}<button type="submit" class="vbtn primary" data-qlts-mode="send">Gửi duyệt</button>`
      : `${xb}<button type="submit" class="vbtn primary" data-qlts-mode="send">Lưu</button>`); };
  const ltBbName = (code) => `Bien-ban-de-xuat-lay-hang-truoc-${code}.docx`;
  function ltForm() {
    // Theo: task-create (create / edit) + bảng nhập dòng
    const x = F.code ? ltOf(F.code) : null, back = x ? ltHref(x) : 'qlts/lay-truoc';
    if (x && !ltCanEdit(x)) return `<div class="pg">${head({ title: 'Chỉnh sửa phiếu lấy hàng trước', back, lg: true })}${K().emptyCard('Thông tin chung', 'Phiếu đã được duyệt, đã cập nhật tiến độ hoặc đã đóng, không chỉnh sửa được.')}</div>`;
    const info = { scr: 'SCR-QLTS-07', name: x ? 'Chỉnh sửa phiếu lấy hàng trước' : 'Thêm mới phiếu lấy hàng trước', uc: 'Blueprint F02 SCR07; LT-BR02…07; review 07/12 #533–#538; review 08/12 #558–#565; review 10/12 #639',
      notes: ['Cho phép tạo khi chưa có thông tin đơn hàng (LT-BR06). Review 07/12 #534: <b>bỏ trường Lý do</b> — tình trạng mua của từng dòng tự suy theo hồ sơ ĐTMS đã chọn (có hợp đồng → Đã ký hợp đồng, có ĐXMS → Đã có đề xuất mua) và theo tiến độ thủ kho cập nhật.',
        'Review 08/12 #558, #560, #561: <b>Đề tài / dự án</b>, <b>ĐXMS liên quan</b>, <b>Hợp đồng liên quan</b> chọn trong danh sách gợi ý hoặc <b>nhập tay</b> (mã chưa có trên ĐTMS vẫn lưu, hiện dạng chữ). Bỏ giá trị Khác + Mã đề tài của #533. Thứ tự Đề tài / dự án → ĐXMS → Hợp đồng (#360, P-QLTS-06).',
        '#559: thêm <b>Đối tác</b> — chọn từ danh mục Nhà cung cấp hoặc nhập tay; dòng hàng để trống Đối tác giao thì lấy theo Đối tác của phiếu. #562: bỏ trường <b>Nhận từ đơn hàng nào</b> (thông tin đơn hàng theo Hợp đồng liên quan).',
        'Dòng hàng: <b>Part number / Ký mã hiệu NSX</b>, <b>Hãng sản xuất và xuất xứ</b>, <b>Số serial</b> (review 10/12 #639 — nhập tay; chọn mã hàng thì điền sẵn theo danh mục hàng hóa), <b>Đối tác giao</b>, <b>Ngày giao hàng dự kiến</b> (#535–#537), <b>Mã Sloc (kho nhập)</b> — kho dự kiến nhập hàng, không bắt buộc lúc lập; thủ kho chọn lại khi cập nhật nhập kho (P-QLTS-18). Nhập Excel theo file mẫu cùng cột.',
        'Review 08/12 #563–#565 + khách 10/12 (T125 K2, QLTS_Q_0010): <b>Lưu nháp</b> (Dự thảo) → <b>Xuất biên bản</b> đề xuất lấy hàng trước → trình ký ngoài hệ thống → <b>tải biên bản đã ký</b> lên Hồ sơ đính kèm → <b>Gửi duyệt</b> (Chờ duyệt, TTMS duyệt một cấp). Chưa có biên bản đã ký thì không gửi duyệt được. Phiếu đang Chờ duyệt / Từ chối vẫn sửa được.',
        'T127 (D-194, theo Tool Rà soát tồn kho): dòng hàng thêm <b>Batch (số lô), Mã WBS (Đề tài dự án, Hợp đồng đã chọn ở đầu phiếu)</b> — tùy chọn, nhập tay (Trạng thái hàng hóa chọn từ danh mục); chỉ ghi nhận, hiện ở chi tiết phiếu và file mẫu Nhập Excel, không đổi cách tính tồn. GIẢ LẬP P-QLTS-22.'],
      q: ['P-QLTS-02', 'P-QLTS-04', 'P-QLTS-06', 'P-QLTS-16', 'P-QLTS-18', 'P-QLTS-22'], src: 'task-management/components/task-create · /task-management/create' };
    return `<form class="pg" data-qlts-form="lt">
      ${head({ title: x ? 'Chỉnh sửa phiếu lấy hàng trước' : 'Thêm mới phiếu lấy hàng trước', back, lg: true, info, right: formBtns(x, back, 'Xuất biên bản') })}
      <section class="vcard"><h3>Thông tin chung</h3><div class="grid3">
        ${fld('Mã phiếu', `<input class="vctl" value="${x ? esc(x.code) : ''}" placeholder="Hệ thống tự sinh" disabled>`)}
        ${fld('Đơn vị yêu cầu', fSel('unit', optL(Q.units), { ph: 'Chọn đơn vị yêu cầu' }), 'unit', { req: true })}
        ${fld('Người nhận hàng', fSel('receiver', ltRecvOpts(), { ph: 'Chọn người nhận hàng', x: { searchable: true } }), 'receiver', { req: true })}
        ${fld('Đề tài / dự án', fInp('project', 'Chọn hoặc nhập mã đề tài / dự án', { max: 100, list: 'qlts-proj' }), 'project')}
        ${fld('ĐXMS liên quan', fInp('dxms', 'Chọn hoặc nhập mã ĐXMS', { max: 50, list: 'qlts-dxms' }), 'dxms')}
        ${fld('Hợp đồng liên quan', fInp('hd', 'Chọn hoặc nhập số hợp đồng', { max: 100, list: 'qlts-hd' }), 'hd')}
        ${fld('Đối tác', fInp('partner', 'Chọn hoặc nhập đối tác', { max: 255, list: 'qlts-partner' }), 'partner', { cls: 'span3' })}
        ${fld('Mục đích', fArea('purpose', 'Nhập mục đích lấy hàng sử dụng trước'), 'purpose', { req: true, cls: 'span3' })}
        ${fld('Ghi chú', fArea('note', 'Nhập ghi chú'), 'note', { cls: 'span3' })}</div>
        ${dlL('qlts-proj', (D.nhiemVu || []).map((n) => [n.code, n.name]))}${dlL('qlts-dxms', dxmsAll().map((d) => [d.code, d.title]))}${dlL('qlts-hd', hdAll().map((h) => [h.code, h.title]))}</section>
      ${linesCard('Danh mục hàng hoá lấy trước', LT_COLS)}${attachCard()}</form>`;
  }
  /* Lưu phiếu lấy hàng trước. mode: draft = Lưu nháp, exp = lưu (nháp nếu phiếu mới) rồi xuất biên bản, send = gửi duyệt / Lưu khi đang Chờ duyệt. */
  function ltSave(mode) {
    keep();
    const v = F.v, e = F.err = {};
    if (!v.unit) e.unit = 'Bạn cần chọn Đơn vị yêu cầu.';
    if (!v.receiver) e.receiver = 'Bạn cần chọn Người nhận hàng.';
    if (!String(v.purpose || '').trim()) e.purpose = 'Bạn cần nhập Mục đích.';
    const lines = checkLines(LT_COLS);
    if (Object.keys(e).length || Object.keys(F.lineErr).length || !lines.length) { rerender(); return; }
    let x = F.code ? ltOf(F.code) : null, code = F.code;
    if (mode === 'send' && (!x || apCanSend(x)) && sendBlock('lt', v.files)) { toast(sendBlock('lt', v.files), 'warn'); return; }
    const old = (id) => (x ? x.lines.find((l) => l.id === id) || {} : {}), tx = (s) => String(s || '').trim();
    const partner = tx(v.partner);
    const data = { unit: v.unit, receiver: v.receiver, purpose: tx(v.purpose), project: tx(v.project) || null, dxms: tx(v.dxms) || null, hd: tx(v.hd) || null, partner,
      note: tx(v.note), files: (v.files || []).map((f) => ({ name: f.name, kind: f.kind || 'DX', by: f.by, at: f.at })),
      lines: lines.map((l) => ({ id: l.id, mcode: l.mcode, name: l.name, mfr: l.mfr, maker: l.maker, serial: l.serial, ...xVals(l, LT_X), uom: l.uom, qty: l.qty, kho: l.kho || '', partner: l.partner || partner, eta: l.eta, note: l.note,
        buy: old(l.id).buy || null, dxms: old(l.id).dxms || null, inAt: null, kcsAt: null, outAt: null, upd: null })) };
    if (x) Object.assign(x, data);
    else { code = nextCode('LT', db().lt); x = Object.assign({ code, creator: pid(), created: now(), closed: null, log: [], gx: [], mv: [], annex: [] }, data); db().lt.unshift(x); }
    const sent = apSubmit(x, !F.code, mode === 'send' ? 'send' : 'draft');
    if (mode === 'exp') { const name = ltBbName(code); if (!(x.files || []).some((f) => f.name === name)) (x.files = x.files || []).push({ name, kind: 'TT', by: pid(), at: now() }); }
    save();
    toast(mode === 'exp' ? `<b>Thành công</b><br>Đã lưu phiếu và tải tệp ${esc(ltBbName(code))}. Trình ký rồi tải bản đã ký lên để gửi duyệt.`
      : `<b>Thành công</b><br>${mode === 'draft' ? 'Lưu nháp thành công!' : F.code ? 'Cập nhật thành công!' : 'Thêm mới thành công!'}${sent ? ' Phiếu đã gửi Trung tâm Mua sắm duyệt.' : ''}`);
    location.hash = '#/' + ltHref({ code });
  }
  function ltDetail(code) {
    // Theo: task-create (mode detail) + app-tabs; nút hành động bên phải hàng tiêu đề như my-task-detail
    const k = K(), x = ltOf(code);
    if (!x || !canSee(x)) return `<div class="pg">${head({ title: 'Chi tiết phiếu lấy hàng trước', back: 'qlts/lay-truoc', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy phiếu hoặc bạn không có quyền xem.')}</div>`;
    const store = isStore(), ok = approved(x), open = store && ok && !x.closed, ls = ltLines(x);
    const canGx = open && ls.some((l) => l.left > 0), canAnnex = ok && !x.closed && (store || x.creator === pid());
    const info = { scr: 'SCR-QLTS-08', name: 'Chi tiết phiếu lấy hàng trước', uc: 'Blueprint F02 SCR08–SCR09; LT-BR08…20; BBLV 01/12 §2.3; review 07/12 #539–#545, #551; review 08/12 #568–#571',
      notes: ['Review 08/12 #569: <b>Cập nhật tiến độ</b> nhập tuần tự 4 mục — <b>Mã ĐXMS</b> → <b>nhập kho</b> → <b>KCS</b> → <b>xuất kho</b>; mục sau chỉ nhập được khi mục trước đã có; phiếu có <b>Hợp đồng liên quan</b> coi như đã có mục 1 (T117, hợp đồng luôn đi sau ĐXMS). Mọi dòng xuất kho đủ số lượng (yêu cầu + phụ lục) → hệ thống <b>tự đóng phiếu</b> (LT-BR15). Khách 10/12 (T125 K1, QLTS_Q_0015): <b>không có đóng thủ công</b>; phiếu chưa cập nhật tiến độ / giao hàng thì <b>Hủy phiếu</b> (T125 K3).',
        'Review 08/12 #570 + P-QLTS-18 (người dùng 09/12): nhập kho, xuất kho ghi <b>số lượng từng lần</b> (sửa được số lượng mỗi lần, mặc định số còn lại), kèm Mã Sloc của kho nhập. Thẻ kho ghi Nhập kho / Xuất kho hàng lấy trước theo từng lần; <b>số xuất kho không vượt số đã nhập kho</b> nên tồn không âm. Giao hàng cho đơn vị trước khi nhập kho <b>không trừ tồn</b> — màn tồn kho theo dõi ở cột Giao trước chờ nhập kho / chờ xuất kho.',
        'Review 07/12 #544, #545: <b>Cập nhật giao hàng</b> — ngày giao, đơn vị nhận, số lượng giao từng dòng; tổng giao không vượt <b>SL yêu cầu + phụ lục</b>, vượt thì lập <b>Bổ sung phụ lục</b>. Review 08/12 #571: thêm <b>Người nhận cuối</b> từng dòng, sửa được ở tab Lịch sử giao hàng. #568: <b>Xuất biên bản giao hàng theo từng lần giao</b> (tick ở hộp thoại hoặc nút ở từng lần giao — mẫu chờ khách P-QLTS-02).',
        'Review 08/12 #563–#565: phiếu <b>Dự thảo</b> có nút Xuất biên bản, Gửi duyệt; phiếu <b>Chờ duyệt</b> hiện Duyệt / Từ chối cho TTMS; Cập nhật tiến độ, giao hàng, phụ lục chỉ khi phiếu Đã duyệt (GIẢ LẬP P-QLTS-16).',
        'Card <b>Hồ sơ mua sắm trên ĐTMS</b>: ĐXMS / hợp đồng liên quan đọc từ ĐTMS; mã nhập tay không có trên ĐTMS hiện dạng chữ (P-QLTS-06).'],
      q: ['P-QLTS-01', 'P-QLTS-02', 'P-QLTS-03', 'P-QLTS-04', 'P-QLTS-06', 'P-QLTS-16', 'P-QLTS-18'], src: 'task-create (mode detail) · app-tabs · my-task-detail' };
    const items = [ltCanEdit(x) ? `<button type="button" class="vbtn ghost" data-go="${ltHref(x)}/edit">Chỉnh sửa</button>` : '',
      `<button type="button" class="vbtn ghost" data-qlts-up="lt:${esc(x.code)}">Tải hồ sơ lên</button>`, cancelBtn('lt', x)].filter(Boolean);
    const right = `<button type="button" class="vbtn secondary" data-qlts-exp="${esc(ltBbName(x.code))}">${icon('download')} Xuất biên bản</button>` + apBtns('lt', x) + apSendBtn('lt', x)
      + (canAnnex ? `<button type="button" class="vbtn secondary" data-qlts-annex="lt:${esc(x.code)}">Bổ sung phụ lục</button>` : '')
      + (canGx ? `<button type="button" class="vbtn secondary" data-qlts-ltgx="${esc(x.code)}">Cập nhật giao hàng</button>` : '')
      + (open ? `<button type="button" class="vbtn primary" data-qlts-prog="${esc(x.code)}">Cập nhật tiến độ</button>` : '') + more('lt:' + x.code, items);
    const closedTxt = x.closed ? (x.closed.cancel ? cancelTxt(x) : `Tự động đóng lúc ${esc(dmy(x.closed.at))} (mọi dòng đã xuất kho)`) : null;
    const tInfo = k.card('Thông tin chung', `<div class="ginfo c3">
        ${k.kv('Mã phiếu', esc(x.code))}${k.kv('Trạng thái', ltBadge(x))}${k.kv('Tiến độ hoàn tất', `${ltProg(x)}% (${nDone(x, 'outAt')}/${x.lines.length} dòng đã xuất kho)`)}
        ${k.kv('Đơn vị yêu cầu', esc(x.unit))}${k.kv('Người nhận hàng', esc(pName(x.receiver)))}${k.kv('Đối tác', x.partner ? esc(x.partner) : null)}
        ${k.kv('Đề tài / dự án', x.project ? `${ltProjCell(x)} ${esc(projName(x.project))}` : null, 'span2')}${apKv(k, x)}
        ${k.kv('Mục đích', esc(x.purpose), 'span3')}
        ${k.kv('Người tạo', esc(pName(x.creator)))}${k.kv('Ngày tạo', esc(dmy(x.created)))}${k.kv('Đóng phiếu', closedTxt)}
        ${k.kv('Ghi chú', x.note ? esc(x.note) : null, 'span3')}</div>`);
    const d = dxmsOf(x.dxms), h = hdOf(x.hd);
    const link = x.dxms || x.hd ? k.card('Hồ sơ mua sắm trên ĐTMS', k.table([['Loại hồ sơ', 140], ['Mã hồ sơ', 160], ['Tên', 420], ['Nhà cung cấp', 260], ['Trạng thái', 170, 'c']],
      [x.dxms ? ['Đề xuất mua sắm', dxLink(x.dxms), d ? d.title : '', '', d ? badge('Đã có trên ĐTMS', 'info') : dash] : null,
        x.hd ? ['Hợp đồng', hdLink(x.hd), h ? h.title : '', h ? k.nccName(h.ncc) : '', hdStBadge(h)] : null].filter(Boolean),
      (r) => `<td>${r[0]}</td><td>${r[1]}</td><td>${r[2] ? k.clamp(r[2]) : dash}</td><td>${r[3] ? k.clamp(r[3]) : dash}</td><td class="c">${r[4]}</td>`), 'Dữ liệu đọc từ ĐTMS') : '';
    const ids = open ? ls.filter((l) => !l.outAt || l.left > 0).map((l) => l.id) : [];
    const late = (l) => l.eta && !l.inAt && l.eta < Q.today;
    const tLines = () => cardX('Danh mục hàng hoá', xlsBtn(`Danh-muc-hang-hoa-${x.code}.xlsx`), selTable(x.code, ids, [['Mã hàng', 120], ['Tên hàng', 260], ['Part number / Ký mã hiệu NSX', 190], ['Hãng sản xuất và xuất xứ', 210], ['Số serial', 190], ...xHead(LT_X), ['ĐVT', 80], ['SL yêu cầu', 100, 'r'],
      ['SL phụ lục', 100, 'r'], ['SL đã giao', 100, 'r'], ['SL chưa giao', 110, 'r'], ['Đối tác giao', 220], ['Ngày giao dự kiến', 150], ['Mã ĐXMS', 150], ['Tình trạng', 190, 'c'], ['Mã Sloc', 120],
      ['SL đã nhập kho', 130, 'r'], ['Ngày nhập kho', 120], ['Ngày KCS', 110], ['SL đã xuất kho', 130, 'r'], ['Ngày xuất kho', 120], ['Ghi chú', 220], ['Cập nhật lần cuối', 150]], ls,
    (l, i) => `<td class="c">${chk(x.code, l.id, ids.includes(l.id))}</td><td class="ord">${i + 1}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td><td>${l.mfr ? k.clamp(l.mfr) : dash}</td><td>${l.maker ? k.clamp(l.maker) : dash}</td><td>${l.serial ? k.clamp(l.serial) : dash}</td>${xCells(l, LT_X)}<td>${esc(l.uom)}</td>
      <td class="r num">${num(l.qty)}</td><td class="r num">${l.add ? `+${num(l.add)}` : 0}</td><td class="r num">${num(l.giao)}</td><td class="r num">${l.left > 0 ? `<b>${num(l.left)}</b>` : 0}</td><td>${l.partner ? k.clamp(l.partner) : dash}</td>
      <td class="num${late(l) ? ' due-over' : ''}">${l.eta ? esc(dmy(l.eta)) : dash}</td><td>${l.dxms || x.dxms ? dxLink(l.dxms || x.dxms) : dash}</td><td class="c">${buyBadge(x, l)}</td><td>${ltKho(x, l) ? esc(slocOf(ltKho(x, l))) : dash}</td>
      <td class="r num">${num(l.nk)}</td><td class="num">${l.inAt ? esc(dmy(l.inAt)) : dash}</td><td class="num">${l.kcsAt ? esc(dmy(l.kcsAt)) : dash}</td><td class="r num">${num(l.xk)}</td>
      <td class="num">${l.outAt ? esc(dmy(l.outAt)) : dash}</td>
      <td>${l.note ? k.clamp(l.note) : dash}</td><td class="num">${l.upd ? esc(dmy(l.upd)) : dash}</td>`)
      + (open ? `<p class="cap" style="margin-top:8px">Chọn dòng để cập nhật tiến độ / giao hàng hàng loạt; không chọn thì mở hộp thoại với mọi dòng còn xử lý.</p>` : ''));
    const lineOf = (id) => x.lines.find((z) => z.id === id) || {};
    /* #568: mỗi lần giao (nhiều dòng cùng một lần cập nhật) một mã lần giao, xuất biên bản giao hàng của lần đó. #571: Người nhận cuối sửa được. */
    const tGx = () => k.card('Lịch sử giao hàng', k.table([['Thao tác', 100, 'c'], ['Mã lần giao', 140], ['Ngày giao', 110], ['Đơn vị nhận', 220], ['Mã hàng', 120], ['Tên hàng', 260], ['Số lượng giao', 120, 'r'], ['Người nhận cuối', 200],
      ['Tệp đính kèm', 220], ['Người cập nhật', 180], ['Thời gian cập nhật', 150], ['Ghi chú', 240]],
      (x.gx || []).slice().sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : b.id - a.id)),
      (y) => { const l = lineOf(y.line); return `<td class="c"><div class="acts">${ibtn('download', 'Xuất biên bản giao hàng của lần giao này', `data-qlts-gxbb="${esc(x.code)}:${gxLan(y)}"`)}${store ? ibtn('edit', 'Sửa người nhận cuối', `data-qlts-gxrecv="${esc(x.code)}:${y.id}"`) : ''}</div></td>
        <td>${esc(gxCode(x, y))}</td><td class="num">${esc(dmy(y.date))}</td><td>${k.clamp(y.unit)}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td>
        <td class="r num">${num(y.qty)}</td><td>${y.final ? k.clamp(y.final) : dash}</td><td>${(y.files || []).length ? y.files.map((f) => `<a class="link" data-qlts-dl="${esc(f)}">${esc(f)}</a>`).join('<br>') : dash}</td><td>${esc(pName(y.by))}</td><td class="num">${esc(dmy(y.at))}</td><td>${y.note ? k.clamp(y.note) : dash}</td>`; }));
    const tAnnex = () => annexTab(k, x);
    const tLog = () => k.card('Lịch sử cập nhật', k.table([['Tên hàng', 260], ['Trường thay đổi', 160], ['Giá trị trước', 180], ['Giá trị sau', 220], ['Người cập nhật', 180], ['Thời gian cập nhật', 150], ['Ghi chú', 240]],
      x.log.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
      (g) => `<td>${k.clamp(lineOf(g.line).name)}</td><td>${esc(g.field)}</td><td>${g.from ? esc(g.from) : dash}</td><td>${g.to ? esc(g.to) : dash}</td><td>${esc(pName(g.by))}</td><td class="num">${esc(dmy(g.at))}</td><td>${g.note ? k.clamp(g.note) : dash}</td>`));
    return `<div class="pg" data-qlts-lt="${esc(x.code)}">
      ${head({ title: 'Chi tiết phiếu lấy hàng trước', back: 'qlts/lay-truoc', lg: true, info, right })}${apAlert(x, 'Phiếu lấy hàng trước')}${tInfo}${link}
      ${k.tabs('qlt:' + x.code, [['lines', 'Danh mục hàng hoá'], ['gx', 'Lịch sử giao hàng'], ['annex', 'Phụ lục'], ['log', 'Lịch sử cập nhật'], ['ap', 'Lịch sử phê duyệt'], ['docs', 'Hồ sơ']],
    { lines: tLines, gx: tGx, annex: tAnnex, log: tLog, ap: () => apTab(k, x), docs: () => filesCard(x, true, `data-qlts-up="lt:${esc(x.code)}"`) })}</div>`;
  }
  /* Lần giao: các dòng ghi cùng một lần Xác nhận có chung y.lan (dữ liệu cũ: mỗi dòng một lần). */
  const gxLan = (y) => y.lan || y.id;
  const gxCode = (x, y) => `${x.code}-G${String(gxLan(y)).padStart(2, '0')}`;
  /* #568: biên bản giao hàng theo từng lần giao (mẫu chờ khách — P-QLTS-02); tệp lưu tab Hồ sơ. */
  function ltGxBb(code, lan) {
    const x = ltOf(code), y = (x.gx || []).find((z) => gxLan(z) === Number(lan));
    const name = `Bien-ban-giao-hang-${gxCode(x, y)}.docx`;
    if (!(x.files || []).some((f) => f.name === name)) (x.files = x.files || []).push({ name, kind: 'BBG', by: pid(), at: now() });
    save(); exportDoc(name); rerender();
  }
  /* #571: sửa Người nhận cuối của một dòng giao. */
  function gxRecvDlg(code, id) {
    const x = ltOf(code), y = (x.gx || []).find((z) => z.id === Number(id)), l = x.lines.find((z) => z.id === y.line) || {};
    const m = vModal({ title: 'Cập nhật người nhận cuối', size: 'md', body: `<div><p>Lần giao <b>${esc(gxCode(x, y))}</b> — ${esc(l.name || '')}, số lượng ${num(y.qty)}.</p>
        <div class="vfield"><div class="lr"><label>Người nhận cuối</label><span class="req">*</span></div><input class="vctl" data-qlts-fin maxlength="255" placeholder="Nhập người nhận cuối" value="${esc(y.final || '')}">
        <p class="msg" data-qlts-fine hidden>Bạn cần nhập Người nhận cuối.</p></div></div>`,
    actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qlts-finok>Lưu</button>' });
    m.el.querySelector('[data-qlts-finok]').onclick = () => {
      const v = m.el.querySelector('[data-qlts-fin]').value.trim();
      if (!v) { m.el.querySelector('[data-qlts-fine]').hidden = false; return; }
      x.log.push({ line: y.line, field: 'Người nhận cuối', from: y.final || '', to: v, by: pid(), at: now(), note: gxCode(x, y) });
      y.final = v; save(); m.close();
      toast('<b>Thành công</b><br>Cập nhật thành công!'); rerender();
    };
  }
  /* SCR09 — Cập nhật tiến độ. Review 08/12 #569: 4 mục nhập tuần tự Mã ĐXMS → nhập kho → KCS → xuất kho; #570 + P-QLTS-18: số lượng nhập / xuất kho từng lần
     (sửa được, mặc định số còn lại), nhập kho kèm Mã Sloc; xuất không vượt số đã nhập. Dòng xuất đủ (yêu cầu + phụ lục) → Đã xuất kho; mọi dòng xong → tự đóng phiếu. */
  function ltProgDlg(code) {
    const x = ltOf(code), cand = ltLines(x).filter((l) => !l.outAt);
    if (!cand.length) { toast('Không còn dòng hàng hoá chưa xuất kho.', 'warn'); return; }
    const pre = selOf(code).filter((id) => cand.some((l) => l.id === id));
    const on = new Set(pre.length ? pre : cand.map((l) => l.id));
    const val = { dxms: '', inAt: '', kho: null, kcsAt: '', outAt: '', note: '', nk: {}, xk: {} };
    const sel = () => cand.filter((l) => on.has(l.id));
    const m = vModal({ title: 'Cập nhật tiến độ xử lý', size: 'xl', body: '<div data-qlts-pg></div>',
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qlts-pg-ok>Xác nhận</button>' });
    const box = m.el.querySelector('[data-qlts-pg]');
    const khoSel = () => vSelect({ id: 'qlts-pg-kho', value: val.kho, options: khoOpts(), placeholder: 'Chọn kho (Mã Sloc)', searchable: true, clear: true, onChange: (v) => { keepV(); val.kho = v || null; draw(); } });
    const th = (h, w, a) => `<th class="${a || ''}" style="min-width:${w}px">${h}</th>`;
    const table = () => `<div class="vtable-vp"><table class="vtable"><thead><tr><th class="c" style="width:48px"><input type="checkbox" data-qlts-pall ${cand.every((l) => on.has(l.id)) ? 'checked' : ''} aria-label="Chọn tất cả"></th>
        <th class="ord">STT</th>${th('Mã hàng', 110)}${th('Tên hàng', 220)}${th('ĐVT', 70)}${th('SL yêu cầu + phụ lục', 150, 'r')}${th('Tình trạng hiện tại', 170, 'c')}${th('Mã ĐXMS', 140)}${th('Mã Sloc', 110)}
        ${th('SL đã nhập kho', 120, 'r')}${th('SL nhập kho lần này', 150, 'r')}${th('Ngày KCS', 110)}${th('SL đã xuất kho', 120, 'r')}${th('SL xuất kho lần này', 150, 'r')}</tr></thead>
      <tbody>${cand.map((l, i) => `<tr><td class="c"><input type="checkbox" data-qlts-pon="${l.id}" ${on.has(l.id) ? 'checked' : ''} aria-label="Chọn dòng ${i + 1}"></td><td class="ord">${i + 1}</td>
        <td>${l.mcode ? esc(l.mcode) : dash}</td><td>${esc(l.name)}</td><td>${esc(l.uom)}</td><td class="r num">${num(l.cap)}</td><td class="c">${buyBadge(x, l)}</td><td>${l.dxms || x.dxms ? esc(l.dxms || x.dxms) : dash}</td>
        <td>${ltKho(x, l) ? esc(slocOf(ltKho(x, l))) : dash}</td><td class="r num">${num(l.nk)}</td>
        <td class="r"><input class="vctl num r" style="width:120px" inputmode="decimal" data-qlts-pnk="${l.id}" placeholder="0" value="${esc(val.nk[l.id] || '')}" ${on.has(l.id) && l.nkLeft > 0 ? '' : 'disabled'}></td>
        <td class="num">${l.kcsAt ? esc(dmy(l.kcsAt)) : dash}</td><td class="r num">${num(l.xk)}</td>
        <td class="r"><input class="vctl num r" style="width:120px" inputmode="decimal" data-qlts-pxk="${l.id}" placeholder="0" value="${esc(val.xk[l.id] || '')}" ${on.has(l.id) ? '' : 'disabled'}></td></tr>`).join('')}</tbody></table></div>`;
    function keepV() {
      const g = (s) => box.querySelector(s);
      ['inAt', 'kcsAt', 'outAt'].forEach((f) => { if (g(`[data-qlts-pgd="${f}"]`)) val[f] = g(`[data-qlts-pgd="${f}"]`).value; });
      if (g('[data-qlts-pg-dx]')) val.dxms = g('[data-qlts-pg-dx]').value;
      if (g('[data-qlts-pg-n]')) val.note = g('[data-qlts-pg-n]').value;
      box.querySelectorAll('[data-qlts-pnk]').forEach((i) => { val.nk[i.dataset.qltsPnk] = i.value; });
      box.querySelectorAll('[data-qlts-pxk]').forEach((i) => { val.xk[i.dataset.qltsPxk] = i.value; });
    }
    const dateF = (f, label, n) => `<div class="vfield"><div class="lr"><label>${n}. ${label}</label></div>${vDate(`data-qlts-pgd="${f}"`, val[f])}</div>`;
    function draw() {
      box.innerHTML = `<p class="cap" style="margin:0 0 8px">Nhập theo thứ tự: <b>1. Mã ĐXMS → 2. Nhập kho → 3. KCS → 4. Xuất kho</b>; mục sau chỉ nhập được khi dòng đã có mục trước (phiếu có Hợp đồng liên quan coi như đã có mục 1). Ô để trống giữ nguyên. Xuất kho đủ số lượng mọi dòng thì phiếu tự đóng.</p>
        <div class="grid3"><div class="vfield"><div class="lr"><label>1. Mã ĐXMS</label></div><input class="vctl" data-qlts-pg-dx list="qlts-pg-dxl" maxlength="50" placeholder="Chọn hoặc nhập mã ĐXMS" value="${esc(val.dxms)}">${dlL('qlts-pg-dxl', dxmsAll().map((d) => [d.code, d.title]))}</div>
          ${dateF('inAt', 'Ngày nhập kho', 2)}<div class="vfield"><div class="lr"><label>Kho nhập (Mã Sloc)</label></div><div data-qlts-pg-kho>${khoSel()}</div><p class="cap" style="margin:4px 0 0">Áp cho dòng chưa có Mã Sloc hoặc muốn đổi kho nhập.</p></div>
          ${dateF('kcsAt', 'Ngày KCS', 3)}${dateF('outAt', 'Ngày xuất kho', 4)}<div></div></div>
        <div class="vfield" style="margin-top:12px"><div class="lr"><label>Danh mục hàng hoá</label><span class="cap" style="margin-left:8px">Đang chọn ${sel().length}/${cand.length} dòng chưa xuất kho</span></div>
          <div style="display:flex;justify-content:flex-end;margin:0 0 8px"><button type="button" class="vbtn secondary" data-qlts-pg-fill>Điền số lượng còn lại</button></div>${table()}</div>
        <div class="vfield"><div class="lr"><label>Ghi chú</label></div><textarea class="vctl" rows="2" maxlength="1000" data-qlts-pg-n placeholder="Nhập ghi chú">${esc(val.note)}</textarea></div>
        <p class="t-err" data-qlts-pg-err hidden></p>`;
    }
    draw();
    box.addEventListener('change', (e) => {
      const c = e.target.closest('[data-qlts-pon]'), a = e.target.closest('[data-qlts-pall]');
      if (!c && !a) return;
      keepV();
      if (c) { const id = Number(c.dataset.qltsPon); if (c.checked) on.add(id); else on.delete(id); }
      if (a) cand.forEach((l) => (a.checked ? on.add(l.id) : on.delete(l.id)));
      draw();
    });
    /* Điền số còn lại cho mục đã có ngày: nhập kho = SL yêu cầu + phụ lục − đã nhập; xuất kho = đã nhập (kể cả lần này) − đã xuất. */
    box.addEventListener('click', (e) => {
      if (!e.target.closest('[data-qlts-pg-fill]')) return;
      keepV();
      sel().forEach((l) => { if (String(val.inAt).trim() && l.nkLeft > 0) val.nk[l.id] = String(l.nkLeft);
        if (String(val.outAt).trim()) { const can = l.nk + (num0(val.nk[l.id] || '0') || 0) - l.xk; if (can > 0) val.xk[l.id] = String(can); } });
      draw();
    });
    m.el.querySelector('[data-qlts-pg-ok]').onclick = () => {
      keepV();
      const err = (t) => { const p = box.querySelector('[data-qlts-pg-err]'); p.hidden = false; p.textContent = t; return null; };
      const lines = sel();
      if (!lines.length) return err('Bạn cần chọn ít nhất một dòng hàng hoá để cập nhật.');
      const D0 = {};
      for (const [f, label] of [['inAt', 'Ngày nhập kho'], ['kcsAt', 'Ngày KCS'], ['outAt', 'Ngày xuất kho']]) {
        const raw = String(val[f] || '').trim();
        D0[f] = raw ? fromDmy(raw) : null;
        if (raw && !D0[f]) return err(`${label} phải đúng định dạng DD/MM/YYYY.`);
        if (D0[f] && D0[f] > Q.today) return err(`${label} không được sau ngày hiện tại.`);
      }
      const dx = String(val.dxms || '').trim(), Qn = {};
      for (const l of lines) {
        const rn = String(val.nk[l.id] || '').trim(), rx = String(val.xk[l.id] || '').trim(), qn = rn ? num0(rn) : 0, qx = rx ? num0(rx) : 0, nm = `Dòng "${l.name}"`;
        if (rn && !(qn > 0)) return err(`${nm}: SL nhập kho lần này phải lớn hơn 0.`);
        if (rx && !(qx > 0)) return err(`${nm}: SL xuất kho lần này phải lớn hơn 0.`);
        if (qn && !D0.inAt) return err(`${nm}: nhập Ngày nhập kho cho số lượng nhập kho lần này.`);
        if (qx && !D0.outAt) return err(`${nm}: nhập Ngày xuất kho cho số lượng xuất kho lần này.`);
        if (D0.inAt && !qn && l.nkLeft > 0) return err(`${nm}: nhập SL nhập kho lần này (còn ${num(l.nkLeft)} chưa nhập kho).`);
        if (D0.outAt && !qx) return err(`${nm}: nhập SL xuất kho lần này.`);
        /* #569 tuần tự: nhập kho cần Mã ĐXMS hoặc Hợp đồng liên quan (T117 Q3 — hợp đồng luôn đi sau ĐXMS); KCS cần đã nhập kho; xuất kho cần đã KCS. */
        if (qn && !(l.dxms || x.dxms || dx || x.hd)) return err(`${nm} chưa có Mã ĐXMS hoặc Hợp đồng liên quan — nhập Mã ĐXMS (mục 1) trước khi nhập kho.`);
        if (qn && !(val.kho || ltKho(x, l))) return err(`${nm} chưa có Mã Sloc — chọn Mã Sloc nhập kho.`);
        if (qn > l.nkLeft) return err(`${nm}: SL nhập kho lần này vượt số còn được nhập (${num(l.nkLeft)}).`);
        const nkAll = l.nk + qn, inEff = D0.inAt || l.inAt, kcsEff = D0.kcsAt || l.kcsAt;
        if (D0.kcsAt && !nkAll) return err(`${nm} chưa nhập kho — nhập kho (mục 2) trước khi ghi Ngày KCS.`);
        if (qx && !kcsEff) return err(`${nm} chưa KCS — ghi Ngày KCS (mục 3) trước khi xuất kho.`);
        if (qx > nkAll - l.xk) return err(`${nm}: SL xuất kho lần này vượt số đã nhập kho chưa xuất (${num(Math.max(0, nkAll - l.xk))}) — không xuất quá số đã nhập để tồn kho không âm.`);
        if (D0.kcsAt && inEff && D0.kcsAt < inEff) return err(`Ngày KCS của ${nm.toLowerCase()} không được trước ngày nhập kho (${dmy(inEff)}).`);
        if (D0.outAt && kcsEff && D0.outAt < kcsEff) return err(`Ngày xuất kho của ${nm.toLowerCase()} không được trước ngày KCS (${dmy(kcsEff)}).`);
        Qn[l.id] = { qn, qx };
      }
      if (!dx && !D0.kcsAt && !lines.some((l) => Qn[l.id].qn || Qn[l.id].qx) && !val.kho) return err('Bạn cần nhập ít nhất một thông tin (Mã ĐXMS, nhập kho, KCS hoặc xuất kho) để cập nhật.');
      const at = now(), note = val.note.trim();
      let n = 0;
      x.mv = x.mv || [];
      let mid = Math.max(0, ...x.mv.map((y) => y.id)), lan = Math.max(0, ...x.mv.map((y) => y.lan || 0)) + 1;
      lines.forEach((l0) => {
        const l = x.lines.find((z) => z.id === l0.id), { qn, qx } = Qn[l.id], log = (field, from, to) => { if ((from || '') !== (to || '')) { x.log.push({ line: l.id, field, from: from || '', to: to || '', by: pid(), at, note }); n += 1; } };
        const b0 = Q.buySt[ltBuy(x, l)];
        if (dx) { log('Mã ĐXMS', l.dxms || x.dxms || '', dx); l.dxms = dx; }
        if (val.kho && !qn && val.kho !== (l.kho || '')) { log('Mã Sloc', slocOf(l.kho || ''), slocOf(val.kho)); l.kho = val.kho; }
        if (qn) { const kho = val.kho || ltKho(x, l); l.kho = l.kho || kho; x.mv.push({ id: ++mid, lan, line: l.id, type: 'NK', qty: qn, date: D0.inAt, kho, by: pid(), at, note });
          log('Nhập kho', `${num(l0.nk)} đã nhập`, `+${num(qn)} ngày ${dmy(D0.inAt)} · ${slocOf(kho)}`); l.inAt = l.inAt || D0.inAt; /* Ngày nhập kho của dòng = lần nhập đầu; từng lần ở thẻ kho, lịch sử */ }
        if (D0.kcsAt) { log('Ngày KCS', l.kcsAt ? dmy(l.kcsAt) : '', dmy(D0.kcsAt)); l.kcsAt = D0.kcsAt; }
        if (qx) { const kho = ltKho(x, l); x.mv.push({ id: ++mid, lan, line: l.id, type: 'XK', qty: qx, date: D0.outAt, kho, by: pid(), at, note });
          log('Xuất kho', `${num(l0.xk)} đã xuất`, `+${num(qx)} ngày ${dmy(D0.outAt)}`);
          if (l0.xk + qx >= l0.cap) l.outAt = D0.outAt; }
        log('Tình trạng', b0, Q.buySt[ltBuy(x, l)]);
        l.upd = at;
      });
      if (!n) return err('Chưa có thay đổi nào để cập nhật.');
      const closed = ltAuto(x);
      save(); m.close(); SEL.clear();
      toast(`<b>Thành công</b><br>Đã cập nhật tiến độ ${lines.length} dòng.${closed ? ' Mọi dòng đã xuất kho đủ — phiếu tự động đóng.' : ''}`); rerender();
      return null;
    };
  }
  /* Review 07/12 #544: Cập nhật giao hàng — ngày giao, đơn vị nhận, số lượng giao từng dòng; tổng giao ≤ SL yêu cầu + phụ lục (vượt thì lập Bổ sung phụ lục, #545).
     Review 08/12 #571: Người nhận cuối từng dòng; #568: tick xuất biên bản giao hàng của lần giao này. Giao trước khi nhập kho không trừ tồn (P-QLTS-18). */
  function ltGxDlg(code) {
    const x = ltOf(code), ls = ltLines(x).filter((l) => l.left > 0), pre = selOf(code).filter((id) => ls.some((l) => l.id === id));
    if (!ls.length) { toast('Mọi dòng đã giao đủ số lượng (kể cả phụ lục). Muốn giao thêm thì lập Bổ sung phụ lục trước.', 'warn'); return; }
    qtyDlg({ title: 'Cập nhật giao hàng', dateLabel: 'Ngày giao', maxLabel: 'SL còn được giao', inLabel: 'SL giao lần này', fillLabel: 'Giao toàn bộ số còn lại', pre,
      people: [['unit', 'Đơn vị nhận', optL(Q.units)]], pv: { unit: Q.units.includes(x.unit) ? x.unit : null }, attach: `Bien-ban-giao-hang-${x.code}`,
      rowText: ['Người nhận cuối', 'Nhập người nhận cuối'], bb: 'Xuất biên bản giao hàng của lần giao này',
      overMsg: (r) => `Vượt số lượng yêu cầu (còn ${num(r.max)}) — lập Bổ sung phụ lục trước.`,
      colHead: [['SL yêu cầu', 100], ['SL phụ lục', 100], ['SL đã giao', 100]],
      rows: ls.map((l) => ({ id: l.id, mcode: l.mcode, name: l.name, uom: l.uom, cols: [l.qty, l.add, l.giao], max: l.left })),
      onOk: (date, kind, pxk, note, out, files, xf, ex) => {
        x.gx = x.gx || [];
        let n = Math.max(0, ...x.gx.map((y) => y.id));
        const lan = Math.max(0, ...x.gx.map(gxLan)) + 1;
        out.forEach((r) => x.gx.push({ id: ++n, lan, line: r.id, qty: r.qty, date, unit: ex.people.unit, final: r.text, by: pid(), at: now(), note, files }));
        files.forEach((f) => (x.files = x.files || []).push({ name: f, kind: 'BBG', by: pid(), at: now() }));
        save(); SEL.clear(); K().setTab('qlt:' + x.code, 'gx');
        toast(`<b>Thành công</b><br>Đã cập nhật giao hàng ${out.length} dòng cho ${esc(ex.people.unit)}.`); rerender();
        if (ex.bb) ltGxBb(x.code, lan);
      } });
  }
  /* Tab Phụ lục (lấy hàng trước #545, phiếu mượn #638). */
  function annexTab(k, x) {
    const lineOf = (id) => x.lines.find((z) => z.id === id) || {};
    const anRows = (x.annex || []).flatMap((a) => a.lines.filter((y) => y.qty > 0).map((y) => ({ a, y, l: lineOf(y.line) })));
    return k.card('Phụ lục bổ sung', k.table([['Số phụ lục', 120], ['Ngày phụ lục', 120], ['Mã hàng', 120], ['Tên hàng', 260], ['SL bổ sung', 110, 'r'], ['Lý do bổ sung', 300], ['Tệp phụ lục', 220], ['Người lập', 180], ['Thời gian lập', 150]],
      anRows.slice().reverse(),
      (r) => `<td>${esc(r.a.no)}</td><td class="num">${esc(dmy(r.a.date))}</td><td>${r.l.mcode ? esc(r.l.mcode) : dash}</td><td>${k.clamp(r.l.name)}</td><td class="r num">+${num(r.y.qty)}</td><td>${k.clamp(r.a.reason)}</td>
        <td>${(r.a.files || []).length ? r.a.files.map((f) => `<a class="link" data-qlts-dl="${esc(f)}">${esc(f)}</a>`).join('<br>') : dash}</td><td>${esc(pName(r.a.by))}</td><td class="num">${esc(dmy(r.a.at))}</td>`));
  }
  /* Review 07/12 #545: Bổ sung phụ lục — tăng số lượng được giao của dòng khi phát sinh giao nhiều hơn yêu cầu. Không duyệt lại (GIẢ LẬP P-QLTS-04).
     Review 10/12 #638: phiếu mượn cũng có Bổ sung phụ lục (giống lấy hàng trước) — tăng SL được giao của dòng mượn; giao vẫn chặn theo tồn tại kho. */
  function annexDlg(kind, code) {
    const mt = kind === 'mt', x = mt ? mtOf(code) : ltOf(code), ls = mt ? mtLines(x) : ltLines(x), files = [];
    const val = { no: `PL-${String((x.annex || []).length + 1).padStart(2, '0')}`, date: dmy(Q.today), reason: '', q: {} };
    const m = vModal({ title: 'Bổ sung phụ lục', size: 'xl', body: '<div data-qlts-an></div>',
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qlts-an-ok>Lưu phụ lục</button>' });
    const box = m.el.querySelector('[data-qlts-an]'), $ = (s) => box.querySelector(s);
    const keepV = () => { if (!$('[data-qlts-an-no]')) return; val.no = $('[data-qlts-an-no]').value; val.date = $('[data-qlts-an-date]').value; val.reason = $('[data-qlts-an-r]').value;
      box.querySelectorAll('[data-qlts-an-q]').forEach((i) => { val.q[i.dataset.qltsAnQ] = i.value; }); };
    function draw() {
      box.innerHTML = `<div class="grid3">
          <div class="vfield"><div class="lr"><label>Số phụ lục</label><span class="req">*</span></div><input class="vctl" data-qlts-an-no maxlength="30" value="${esc(val.no)}"><p class="msg" data-qlts-an-noe hidden></p></div>
          <div class="vfield"><div class="lr"><label>Ngày phụ lục</label><span class="req">*</span></div>${vDate('data-qlts-an-date', val.date)}<p class="msg" data-qlts-an-de hidden></p></div><div></div>
          <div class="vfield span3"><div class="lr"><label>Lý do bổ sung</label><span class="req">*</span></div><textarea class="vctl" rows="2" maxlength="1000" data-qlts-an-r placeholder="Nhập lý do bổ sung số lượng">${esc(val.reason)}</textarea><p class="msg" data-qlts-an-re hidden>Bạn cần nhập Lý do bổ sung.</p></div></div>
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th style="min-width:110px">Mã hàng</th><th style="min-width:240px">Tên hàng</th><th style="min-width:70px">ĐVT</th>
          <th class="r" style="min-width:100px">SL yêu cầu</th><th class="r" style="min-width:110px">Phụ lục trước</th><th class="r" style="min-width:100px">SL đã giao</th><th class="r" style="min-width:140px">SL bổ sung lần này</th></tr></thead>
          <tbody>${ls.map((l, i) => `<tr><td class="ord">${i + 1}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${esc(l.name)}</td><td>${esc(l.uom)}</td><td class="r num">${num(l.qty)}</td><td class="r num">${num(l.add)}</td><td class="r num">${num(l.giao)}</td>
            <td class="r"><input class="vctl num r" style="width:110px" inputmode="decimal" data-qlts-an-q="${l.id}" placeholder="0" value="${esc(val.q[l.id] || '')}"></td></tr>`).join('')}</tbody></table></div>
        <div class="vfield" style="margin-top:12px"><div class="lr"><label>Tệp phụ lục</label></div><button type="button" class="imp-zone" data-qlts-an-pick><span class="imp-glyph">${icon('upload')}</span>
          <span class="imp-hint">Kéo thả file vào đây hoặc bấm để chọn</span><span class="imp-sub">Phụ lục đã ký (.pdf, .docx — tối đa 20MB)</span></button>
          ${files.map((f) => `<div style="margin-top:6px"><a class="link">${esc(f)}</a></div>`).join('')}</div>
        <p class="t-err" data-qlts-an-err hidden></p>`;
    }
    draw();
    box.addEventListener('click', (e) => { if (e.target.closest('[data-qlts-an-pick]')) { keepV(); files.push(`Phu-luc-${val.no.trim() || 'PL'}-${x.code}.pdf`); draw(); } });
    m.el.querySelector('[data-qlts-an-ok]').onclick = () => {
      keepV();
      const no = val.no.trim(), date = fromDmy(val.date), reason = val.reason.trim();
      const show = (s, t) => { const p = $(s); p.hidden = !t; p.textContent = t || ''; return !!t; };
      let bad = show('[data-qlts-an-noe]', !no ? 'Bạn cần nhập Số phụ lục.' : (x.annex || []).some((a) => a.no.toLowerCase() === no.toLowerCase()) ? `Số phụ lục ${no} đã có ở phiếu này.` : '');
      bad = show('[data-qlts-an-de]', !date ? 'Ngày phụ lục phải đúng định dạng DD/MM/YYYY.' : date > Q.today ? 'Ngày phụ lục không được sau ngày hiện tại.' : '') || bad;
      $('[data-qlts-an-re]').hidden = !!reason; if (!reason) bad = true;
      const lines = ls.map((l) => ({ line: l.id, qty: num0(String(val.q[l.id] || '').trim() || '0') }));
      if (lines.some((y) => !(y.qty >= 0))) bad = show('[data-qlts-an-err]', 'Số lượng bổ sung phải là số không âm.') || bad;
      else if (!lines.some((y) => y.qty > 0)) bad = show('[data-qlts-an-err]', 'Bạn cần nhập số lượng bổ sung cho ít nhất một dòng hàng hoá.') || bad;
      else show('[data-qlts-an-err]', '');
      if (bad) return;
      /* Dòng đã xuất kho đủ số cũ mà được bổ sung thêm → mở lại (chưa xuất đủ số mới). */
      if (!mt) lines.forEach((y) => { const l = x.lines.find((z) => z.id === y.line); if (y.qty > 0 && l.outAt) { x.log.push({ line: l.id, field: 'Ngày xuất kho', from: dmy(l.outAt), to: '', by: pid(), at: now(), note: 'Bổ sung phụ lục ' + no }); l.outAt = null; } });
      (x.annex = x.annex || []).push({ no, date, reason, by: pid(), at: now(), files: files.slice(), lines: lines.filter((y) => y.qty > 0) });
      files.forEach((f) => (x.files = x.files || []).push({ name: f, kind: 'PL', by: pid(), at: now() }));
      save(); m.close(); K().setTab((mt ? 'qmt:' : 'qlt:') + x.code, 'annex');
      toast(`<b>Thành công</b><br>Đã lưu phụ lục ${esc(no)}. Số lượng được giao của các dòng đã tăng theo phụ lục.`); rerender();
    };
  }

  /* =====================================================================
     F03 — Nợ hàng theo phiếu NXK (Blueprint F03 SCR10–SCR13, NH-BR01…19) — review 07/12 #549, #550: sửa lại giống Blueprint, bỏ chuỗi PO → ASN → nhập kho (P-QLTS-05, P-QLTS-09).
     Phiếu PO mẫu (db().po) không còn màn hình, chỉ còn là phát sinh nhập của tồn kho.
     ===================================================================== */
  const poNo = (x) => x.sap || x.code;
  const nccOf = (x) => (x.ncc ? K().nccName(x.ncc) : '');
  /* Review 08/12 #556, #557: trạng thái theo 3 tab Mở (chưa giao bổ sung) / Đang giao / Đóng (mọi dòng hết nợ). */
  const NH_ST = { MO: ['Mở', 'warning'], GIAO: ['Đang giao', 'info'], DONG: ['Đóng', 'success'] };
  /* NH-BR13 / SCR12; review 08/12 #574, #581–#586: nợ hàng chỉ có giao (không trả) — Chưa giao / Đã giao một phần / Đã giao đủ. */
  const NHL_ST = { NEW: ['Chưa giao', 'warning'], PART: ['Đã giao một phần', 'info'], FULL: ['Đã giao đủ', 'success'] };
  const nhOf = (code) => db().nh.find((x) => x.code === code) || null;
  const nhHref = (x) => 'qlts/no-hang/' + encodeURIComponent(x.code);
  function nhLine(x, l) {
    const extra = sum(x.tx.filter((y) => y.line === l.id), (y) => y.qty), owe0 = l.req - l.given0, left = Math.max(0, owe0 - extra);
    /* T125 K1 (khách 10/12 QLTS_Q_0029): không đóng thủ công — giao dịch chỉ đóng khi mọi dòng giao đủ (thay D-185). */
    const owe = left;
    return Object.assign({}, l, { owe0, extra, owe, total: l.given0 + extra, stK: owe <= 0 ? 'FULL' : extra > 0 ? 'PART' : 'NEW' });
  }
  const nhLines = (x) => x.lines.map((l) => nhLine(x, l));
  const nhStKey = (x) => (nhLines(x).every((l) => l.owe <= 0) ? 'DONG' : x.tx.length ? 'GIAO' : 'MO');
  /* Lần giao: các dòng ghi cùng một lần Xác nhận có chung y.lan (dữ liệu cũ: mỗi dòng một lần). */
  const nhLan = (y) => y.lan || y.id;
  const nhTxCode = (x, y) => `${x.code}-G${String(nhLan(y)).padStart(2, '0')}`;
  const isKhoName = (name) => db().kho.some((k) => k.name === name);
  /* Phạm vi hai cấp (P-QLTS-01): kho / TTMS xem toàn bộ; đơn vị xem giao dịch có dòng mình là bên giao hoặc bên nhận. */
  const nhAll = () => (isStore() || isTtms() ? db().nh : db().nh.filter((x) => x.creator === pid() || x.lines.some((l) => l.from === myUnit() || l.to === myUnit())));
  const nhCanEdit = (x) => !x.tx.length && isStore();
  const nhUpd = (x) => [x.upd || x.created].concat(x.tx.map((y) => y.at)).sort().pop();
  /* Blueprint SCR10: nhiều Đơn vị giao / nhận khác nhau thì danh sách hiện "n đơn vị". */
  const nhParty = (x, f) => { const u = [...new Set(x.lines.map((l) => l[f]).filter(Boolean))]; return u.length > 1 ? `${u.length} đơn vị` : u[0] || ''; };
  function nhList() {
    // Theo: fe/repo-khcn-bpmn-fe task-management (danh sách đối tượng) — khuôn listPage chung (Thau.kit)
    const k = K();
    const info = { scr: 'SCR-QLTS-10', name: 'Danh sách giao dịch nợ hàng theo phiếu NXK', uc: 'Blueprint F03 SCR10; NH-BR01…03; BBLV QLTS 01/12/2026 §2.4; review 07/12 #549',
      notes: ['Review 07/12 #549: làm lại theo Blueprint — một <b>giao dịch nợ hàng</b> ứng với <b>một mã phiếu nhập / xuất kho</b>, không tạo trùng cho cùng phiếu (NH-BR03). Hai loại: Nợ hàng nhập kho, Nợ hàng xuất kho (NH-BR01). Bỏ màn đơn hàng PO / ASN / phiếu nhập kho của bản 02/12 (P-QLTS-09).',
        'Đơn vị giao (bên nợ) và Đơn vị nhận (bên được nợ) khai báo theo <b>từng dòng hàng</b> (NH-BR09); giao dịch nhiều đơn vị thì cột hiện "n đơn vị".',
        'Review 08/12 #556, #557: 3 tab <b>Mở</b> (chưa giao bổ sung) / <b>Đang giao</b> (đã giao một phần) / <b>Đóng</b> (mọi dòng giao đủ — NH-BR14), mở sẵn tab Mở; nút <b>Xuất danh sách hàng hóa</b> xuất mọi dòng hàng của các giao dịch trong tab và bộ lọc hiện tại.',
        'Thủ kho, Phòng Quản lý tài sản lập và cập nhật; đơn vị xem giao dịch có dòng của mình (GIẢ LẬP P-QLTS-01). Thật: chọn phiếu NXK từ SAP MM (P-QLTS-05).'],
      q: ['P-QLTS-01', 'P-QLTS-05', 'P-QLTS-09'], src: 'task-management/task-management.component · /task-management' };
    return k.listPage({
      id: 'qnh', exp: 'Danh sach giao dich no hang NXK', title: 'Danh sách giao dịch nợ hàng theo phiếu NXK', ph: 'Tìm kiếm theo mã giao dịch, mã phiếu NXK, nội dung, tên hàng', info, top: gTabs('qnh', nhAll(), nhStKey),
      right: goodsBtn('Danh-sach-hang-hoa-no-hang.xlsx') + (isStore() ? `<button class="vbtn primary" data-go="qlts/no-hang/create">${icon('add')} Thêm mới</button>` : ''),
      rows: () => nhAll().filter((x) => nhStKey(x) === (GT.qnh || 'MO')).sort((a, b) => (a.code < b.code ? 1 : -1)),
      kwText: (x) => `${x.code} ${x.slip} ${x.content} ${x.lines.map((l) => `${l.mcode} ${l.name}`).join(' ')}`,
      empty: () => ({ kind: null, from: null, to: null, d1: '', d2: '' }),
      match: (x, f) => (!f.kind || x.kind === f.kind) && (!f.from || x.lines.some((l) => l.from === f.from)) && (!f.to || x.lines.some((l) => l.to === f.to))
        && (!fromDmy(f.d1) || x.created.slice(0, 10) >= fromDmy(f.d1)) && (!fromDmy(f.d2) || x.created.slice(0, 10) <= fromDmy(f.d2)),
      adv: (txt, sel, range) => { const all = [...new Set(db().nh.flatMap((x) => x.lines.flatMap((l) => [l.from, l.to])))].filter(Boolean).sort();
        return `${sel('kind', 'Loại nợ', { searchable: false, options: opt(Q.nhKinds) })}${sel('from', 'Đơn vị giao', { options: optL(all) })}${sel('to', 'Đơn vị nhận', { options: optL(all) })}
        ${range('d1', 'd2', 'Ngày tạo')}`; },
      cols: [['Thao tác', 90, 'c'], ['Trạng thái', 130, 'c'], ['Mã giao dịch', 130], ['Mã phiếu NXK', 140], ['Loại nợ', 160], ['Nội dung phiếu', 300], ['Ngày phiếu NXK', 130], ['Đơn vị giao', 230], ['Đơn vị nhận', 230],
        ['Tổng số dòng hàng', 140, 'r'], ['Số dòng còn nợ', 130, 'r'], ['Ngày tạo', 150], ['Ngày cập nhật', 150], ['Người tạo', 170]],
      href: nhHref,
      cell: (x) => { const ls = nhLines(x); return `<td class="c"><div class="acts">${nhCanEdit(x) ? ibtn('edit', 'Sửa', `data-go="${nhHref(x)}/edit"`) : ''}</div></td><td class="c">${badge(...NH_ST[nhStKey(x)])}</td>
        <td><a class="link" data-go="${nhHref(x)}">${esc(x.code)}</a></td><td>${esc(x.slip)}</td><td>${esc(Q.nhKinds[x.kind])}</td><td>${x.content ? k.clamp(x.content) : dash}</td><td class="num">${x.slipDate ? esc(dmy(x.slipDate)) : dash}</td>
        <td>${k.clamp(nhParty(x, 'from'))}</td><td>${k.clamp(nhParty(x, 'to'))}</td><td class="r num">${ls.length}</td><td class="r num">${ls.filter((l) => l.owe > 0).length}</td>
        <td class="num">${esc(dmy(x.created))}</td><td class="num">${esc(dmy(nhUpd(x)))}</td><td>${k.clamp(pName(x.creator))}</td>`; },
    });
  }
  /* T125 K7 (khách 10/12 QLTS_Q_0032): bên giao / nhận theo loại nợ — nợ nhập kho: Đơn vị nhận là kho (chọn kho), Đơn vị giao là đơn vị / đối tác;
     nợ xuất kho: Đơn vị giao là kho, Đơn vị nhận là đơn vị / đối tác. Chưa chọn Loại nợ thì hai cột là ô chọn / gõ đơn vị. */
  const nhCols = (kind) => NH_COLS.map((c) => (kind === 'NHAP' && c[2] === 'to') || (kind === 'XUAT' && c[2] === 'from') ? [c[0] + ' (kho)', 260, c[2], true, 'kho'] : c);
  const NH_COLS = [['Mã hàng hoá', 150, 'mcode', false, 'item'], ['Tên hàng hoá', 260, 'name', true], ['Đơn vị tính', 110, 'uom', true], ['Số lượng theo phiếu', 160, 'req', true, 'num'], ['SL đã giao ban đầu', 150, 'given0', true, 'num'],
    ['SL nợ ban đầu', 130, 'owe0', false, 'calc', (l) => { const a = num0(l.req), b = num0(l.given0); return Number.isFinite(a) && Number.isFinite(b) && String(l.req).trim() !== '' ? num(Math.max(0, a - b)) : dash; }],
    ['Đơn vị giao', 240, 'from', true, 'unit'], ['Đơn vị nhận', 240, 'to', true, 'unit'], ['Ghi chú', 200, 'note']];
  function nhForm() {
    // Theo: task-management/components/task-create (create / edit) + bảng nhập dòng (vht-table có ô nhập)
    const x = F.code ? nhOf(F.code) : null, back = x ? nhHref(x) : 'qlts/no-hang';
    if (!isStore() || (x && !nhCanEdit(x))) return `<div class="pg">${head({ title: x ? 'Chỉnh sửa giao dịch nợ hàng' : 'Thêm mới giao dịch nợ hàng', back, lg: true })}${K().emptyCard('Thông tin chung', x ? 'Giao dịch đã phát sinh giao bổ sung, không chỉnh sửa được.' : 'Bạn không có quyền lập giao dịch nợ hàng.')}</div>`;
    const info = { scr: 'SCR-QLTS-11', name: x ? 'Chỉnh sửa giao dịch nợ hàng NXK' : 'Thêm mới giao dịch nợ hàng NXK', uc: 'Blueprint F03 SCR11; NH-BR02…09; review 07/12 #529, #549',
      notes: ['Một mã phiếu NXK chỉ có một giao dịch (NH-BR03). <b>Ngày phiếu NXK</b> không bắt buộc (Blueprint SCR11). Review 07/12 #529: thêm <b>Nội dung phiếu</b> (gõ tay); Ngày tạo, Ngày cập nhật do hệ thống ghi.',
        'Mỗi dòng: <b>Số lượng theo phiếu</b> (review 08/12 #572, trước là SL yêu cầu) > 0; số lượng đã giao ban đầu từ 0 đến số lượng theo phiếu (NH-BR05, 06); <b>nợ ban đầu = số lượng theo phiếu − đã giao ban đầu</b> tự tính (NH-BR07). Chỉ ghi nhận dòng có nợ ban đầu > 0 (NH-BR08).',
        '<b>Đơn vị giao</b> (bên có nghĩa vụ giao bù) và <b>Đơn vị nhận</b> (bên được nhận) theo từng dòng (NH-BR09). Khách 10/12 (T125 K7, QLTS_Q_0032): xác định theo <b>Loại nợ</b> — nợ hàng nhập kho thì Đơn vị nhận là <b>kho</b> (chọn kho), nợ hàng xuất kho thì Đơn vị giao là <b>kho</b>; bên còn lại chọn đơn vị hoặc gõ tên đối tác (GIẢ LẬP P-QLTS-05).'],
      q: ['P-QLTS-05', 'P-QLTS-08'], src: 'task-management/components/task-create · /task-management/create' };
    return `<form class="pg" data-qlts-form="nh">
      ${head({ title: x ? 'Chỉnh sửa giao dịch nợ hàng' : 'Thêm mới giao dịch nợ hàng', back, lg: true, info,
    right: `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button><button type="submit" class="vbtn primary">Lưu</button>` })}
      <section class="vcard"><h3>Thông tin chung</h3><div class="grid3">
        ${fld('Mã giao dịch', `<input class="vctl" value="${x ? esc(x.code) : ''}" placeholder="Hệ thống tự sinh" disabled>`)}
        ${fld('Mã phiếu NXK', fInp('slip', 'Nhập mã phiếu nhập / xuất kho', { max: 50 }), 'slip', { req: true })}
        ${fld('Loại nợ', fSel('kind', opt(Q.nhKinds), { ph: 'Chọn loại nợ', after: (k2) => { const f = k2 === 'NHAP' ? 'to' : 'from'; F.v.lines.forEach((l) => { if (l[f] && !isKhoName(l[f])) l[f] = ''; }); F.lineErr = {}; } }), 'kind', { req: true })}
        ${fld('Ngày phiếu NXK', fDate('slipDate'), 'slipDate')}
        ${fld('Người tạo', `<input class="vctl" value="${esc(pName(x ? x.creator : pid()))}" disabled>`)}
        ${fld('Ngày tạo', `<input class="vctl" value="${x ? esc(dmy(x.created)) : ''}" placeholder="Hệ thống tự ghi" disabled>`)}
        ${fld('Nội dung phiếu', fArea('content', 'Nhập nội dung phiếu'), 'content', { req: true, cls: 'span3' })}
        ${fld('Ghi chú', fArea('note', 'Nhập ghi chú'), 'note', { cls: 'span3' })}</div></section>
      ${linesCard('Danh mục hàng hoá phát sinh nợ', nhCols(F.v.kind))}${attachCard()}</form>`;
  }
  function nhSave() {
    keep();
    const v = F.v, e = F.err = {};
    if (!v.kind) e.kind = 'Bạn cần chọn Loại nợ.';
    const slip = String(v.slip || '').trim(), dup = slip && db().nh.find((y) => y.slip.toLowerCase() === slip.toLowerCase() && y.code !== F.code);
    if (!slip) e.slip = 'Bạn cần nhập Mã phiếu NXK.';
    else if (dup) e.slip = `Phiếu ${slip} đã có giao dịch nợ hàng ${dup.code}.`;
    const sd = String(v.slipDate || '').trim() ? fromDmy(v.slipDate) : '';
    if (sd === null) e.slipDate = 'Ngày phiếu NXK phải đúng định dạng DD/MM/YYYY.';
    if (!String(v.content || '').trim()) e.content = 'Bạn cần nhập Nội dung phiếu.';
    const side = v.kind === 'NHAP' ? 'to' : v.kind === 'XUAT' ? 'from' : null;
    const lines = checkLines(nhCols(v.kind), (row, bad) => { if (row.given0 > row.req) bad.push('given0'); if (side && row[side] && !isKhoName(row[side])) bad.push(side); });
    const keepL = lines.filter((l) => l.req - l.given0 > 0);
    lines.forEach((l, n) => { if (l.given0 > l.req) (F.lineMsg[n] = F.lineMsg[n] || {}).given0 = 'Không vượt số lượng theo phiếu.'; });
    if (!Object.keys(F.lineErr).length && lines.length && !keepL.length) F.err.lines = 'Giao dịch phải có ít nhất một dòng hàng còn nợ (số lượng đã giao ban đầu nhỏ hơn số lượng theo phiếu).';
    if (Object.keys(e).length || Object.keys(F.lineErr).length || !keepL.length) { rerender(); return; }
    const data = { kind: v.kind, slip, slipDate: sd || '', content: String(v.content).trim(), note: String(v.note || '').trim(), upd: now(),
      files: (v.files || []).map((f) => ({ name: f.name, kind: f.kind || 'NXK', by: f.by, at: f.at })),
      lines: keepL.map((l, i) => ({ id: i + 1, mcode: l.mcode, name: l.name, uom: l.uom, req: l.req, given0: l.given0, from: l.from, to: l.to, note: l.note })) };
    let code = F.code;
    if (code) Object.assign(nhOf(code), data);
    else { code = nextCode('NH', db().nh); db().nh.unshift(Object.assign({ code, creator: pid(), created: now(), tx: [] }, data)); }
    save();
    const dropped = lines.length - keepL.length;
    toast(`<b>Thành công</b><br>${F.code ? 'Cập nhật thành công!' : 'Thêm mới thành công!'}${dropped ? ` Bỏ ${dropped} dòng không phát sinh nợ.` : ''}`);
    location.hash = '#/' + nhHref({ code });
  }
  function nhDetail(code) {
    // Theo: task-create (mode detail) + app-tabs; nút hành động bên phải hàng tiêu đề như my-task-detail
    const k = K(), x = nhOf(code);
    if (!x || !nhAll().includes(x)) return `<div class="pg">${head({ title: 'Chi tiết giao dịch nợ hàng', back: 'qlts/no-hang', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy giao dịch hoặc bạn không có quyền xem.')}</div>`;
    const ls = nhLines(x), store = isStore(), owe = ls.some((l) => l.owe > 0);
    const info = { scr: 'SCR-QLTS-12', name: 'Chi tiết giao dịch nợ hàng NXK', uc: 'Blueprint F03 SCR12–SCR13; NH-BR10…19',
      notes: ['Khách 10/12 (T125 K6, QLTS_Q_0031): <b>Người giao</b> chọn người dùng hoặc gõ tay tên người ngoài hệ thống (nhân viên nhà cung cấp).',
        'Review 08/12 #574, #581–#586: nợ hàng <b>chỉ có giao</b> (bên nợ giao bù phần còn thiếu), không có trả — đổi nhãn Giao / trả thành <b>Giao</b>. Một dòng giao bổ sung nhiều lần (NH-BR10); số lượng mỗi lần > 0 và không vượt số còn nợ (NH-BR11); còn nợ tính lại sau mỗi lần (NH-BR12). Trạng thái dòng: Chưa giao / Đã giao một phần / Đã giao đủ (NH-BR13).',
        '<b>Cập nhật giao hàng</b> (SCR13): ngày giao, <b>Người giao</b> (bắt buộc), <b>Người nhận</b> (không bắt buộc), số lượng từng dòng. Mọi dòng hết nợ → <b>Đóng</b>, khoá cập nhật (NH-BR14, 15).',
        'P-QLTS-18: <b>Nợ hàng nhập kho</b> — lần giao bổ sung vào kho (Đơn vị nhận là kho) cộng tồn kho đó (thẻ kho: Nhập kho hàng nợ). <b>Nợ hàng xuất kho</b> — lần giao từ kho (Đơn vị giao là kho) trừ tồn kho đó, không giao vượt tồn tại kho. SL đã giao ban đầu đã nằm trong phiếu NXK trên SAP, không ghi lại thẻ kho.',
        'Khách 10/12 (T125 K1, QLTS_Q_0029): <b>không có đóng thủ công</b> (bỏ D-185) — giao dịch tự đóng khi mọi dòng đã giao đủ.',
        'Review 08/12 #573: <b>Xuất biên bản giao hàng theo từng lần giao</b> (tick ở hộp thoại hoặc nút ở từng lần giao — NH-BR17, mẫu chờ khách P-QLTS-02); trình ký ngoài hệ thống, tải hồ sơ đã ký không bắt buộc (NH-BR18).'],
      q: ['P-QLTS-02', 'P-QLTS-05', 'P-QLTS-18', 'P-QLTS-19'], src: 'task-create (mode detail) · app-tabs · my-task-detail' };
    const items = [nhCanEdit(x) ? `<button type="button" class="vbtn ghost" data-go="${nhHref(x)}/edit">Chỉnh sửa</button>` : '',
      `<button type="button" class="vbtn ghost" data-qlts-up="nh:${esc(x.code)}">Tải hồ sơ lên</button>`].filter(Boolean);
    const right = (store && owe ? `<button type="button" class="vbtn primary" data-qlts-nhgt="${esc(x.code)}">Cập nhật giao hàng</button>` : '') + more('nh:' + x.code, items);
    const tInfo = k.card('Thông tin chung', `<div class="ginfo c3">
        ${k.kv('Mã giao dịch', esc(x.code))}${k.kv('Trạng thái', badge(...NH_ST[nhStKey(x)]))}${k.kv('Loại nợ', esc(Q.nhKinds[x.kind]))}
        ${k.kv('Mã phiếu NXK', esc(x.slip))}${k.kv('Ngày phiếu NXK', x.slipDate ? esc(dmy(x.slipDate)) : null)}${k.kv('Số dòng còn nợ', `${ls.filter((l) => l.owe > 0).length}/${ls.length}`)}
        ${k.kv('Nội dung phiếu', esc(x.content || ''), 'span3')}
        ${k.kv('Người tạo', esc(pName(x.creator)))}${k.kv('Ngày tạo', esc(dmy(x.created)))}${k.kv('Ngày cập nhật', esc(dmy(nhUpd(x))))}
        ${k.kv('Ghi chú', x.note ? esc(x.note) : null, 'span3')}</div>`);
    const alert = '';
    const ids = store ? ls.filter((l) => l.owe > 0).map((l) => l.id) : [];
    const tLines = () => cardX('Danh mục hàng nợ', xlsBtn(`Danh-muc-hang-no-${x.code}.xlsx`), selTable(x.code, ids, [['Mã hàng', 120], ['Tên hàng', 240], ['ĐVT', 80], ['Số lượng theo phiếu', 150, 'r'], ['SL đã giao ban đầu', 150, 'r'], ['SL nợ ban đầu', 130, 'r'],
      ['SL giao bổ sung', 140, 'r'], ['Tổng SL đã giao', 130, 'r'], ['SL còn nợ', 110, 'r']].concat([['Đơn vị giao', 220], ['Đơn vị nhận', 220], ['Trạng thái dòng', 160, 'c'], ['Ghi chú', 200]]), ls,
    (l, i) => `<td class="c">${chk(x.code, l.id, ids.includes(l.id))}</td><td class="ord">${i + 1}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td><td>${esc(l.uom)}</td><td class="r num">${num(l.req)}</td>
      <td class="r num">${num(l.given0)}</td><td class="r num">${num(l.owe0)}</td><td class="r num">${num(l.extra)}</td><td class="r num">${num(l.total)}</td><td class="r num">${l.owe > 0 ? `<b>${num(l.owe)}</b>` : 0}</td>
      <td>${k.clamp(l.from)}</td><td>${k.clamp(l.to)}</td><td class="c">${badge(...NHL_ST[l.stK])}</td><td>${l.note ? k.clamp(l.note) : dash}</td>`));
    const tHist = () => k.card('Lịch sử giao hàng', k.table([['Thao tác', 80, 'c'], ['Mã lần giao', 150], ['Mã hàng', 120], ['Tên hàng', 240], ['Số lượng giao', 130, 'r'], ['Ngày giao', 120], ['Người giao', 190], ['Người nhận', 190],
      ['Người cập nhật', 180], ['Thời gian cập nhật', 150], ['Ghi chú', 240]],
      x.tx.slice().sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : b.id - a.id)),
      (y) => { const l = x.lines.find((z) => z.id === y.line) || {}; return `<td class="c"><div class="acts">${ibtn('download', 'Xuất biên bản giao hàng của lần giao này', `data-qlts-nhbb="${esc(x.code)}:${nhLan(y)}"`)}</div></td><td>${esc(nhTxCode(x, y))}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td><td class="r num">${num(y.qty)}</td>
        <td class="num">${esc(dmy(y.date))}</td><td>${y.giver ? k.clamp(pName(y.giver)) : dash}</td><td>${y.recv ? k.clamp(pName(y.recv)) : dash}</td><td>${esc(pName(y.by))}</td><td class="num">${esc(dmy(y.at))}</td><td>${y.note ? k.clamp(y.note) : dash}</td>`; }));
    return `<div class="pg" data-qlts-nh="${esc(x.code)}">
      ${head({ title: 'Chi tiết giao dịch nợ hàng', back: 'qlts/no-hang', lg: true, info, right })}${alert}${tInfo}
      ${k.tabs('qnh:' + x.code, [['lines', 'Danh mục hàng nợ'], ['hist', 'Lịch sử giao hàng'], ['docs', 'Hồ sơ']], { lines: tLines, hist: tHist, docs: () => filesCard(x, store, `data-qlts-up="nh:${esc(x.code)}"`) })}</div>`;
  }
  /* SCR13 — Cập nhật giao hàng nợ (review 08/12 #574, #581–#586: chỉ giao). P-QLTS-18: nợ hàng xuất kho giao từ kho thì không vượt tồn tại kho (tồn không âm). */
  function nhGt(code) {
    const x = nhOf(code), ls = nhLines(x).filter((l) => l.owe > 0), pre = selOf(code).filter((id) => ls.some((l) => l.id === id));
    const stk = (l) => (x.kind === 'XUAT' && l.mcode && isKhoName(l.from) ? atKhoOf(l.from, l.mcode) : null);
    qtyDlg({ title: 'Cập nhật giao hàng', dateLabel: 'Ngày giao', maxLabel: 'SL còn nợ', inLabel: 'SL giao lần này', fillLabel: 'Giao toàn bộ số còn nợ', pre,
      people: [['giver', 'Người giao'], ['recv', 'Người nhận', null, false]], free: ['giver'], attach: `Bien-ban-giao-hang-${x.code}`, bb: 'Xuất biên bản giao hàng của lần giao này',
      colHead: [['SL nợ ban đầu', 120], ['Đã giao bổ sung', 140]].concat(x.kind === 'XUAT' ? [['Tồn tại kho giao', 140]] : []),
      rows: ls.map((l) => ({ id: l.id, mcode: l.mcode, name: l.name, uom: l.uom, cols: [l.owe0, l.extra].concat(x.kind === 'XUAT' ? [stk(l)] : []), max: l.owe, stock: stk(l) })),
      onOk: (date, kind, pxk, note, out, files, xf, ex) => {
        let n = Math.max(0, ...x.tx.map((y) => y.id));
        const lan = Math.max(0, ...x.tx.map(nhLan)) + 1;
        out.forEach((r) => x.tx.push({ id: ++n, lan, line: r.id, qty: r.qty, date, giver: ex.people.giver, recv: ex.people.recv || '', by: pid(), at: now(), note, files }));
        files.forEach((f) => (x.files = x.files || []).push({ name: f, kind: 'BBG', by: pid(), at: now() }));
        save(); SEL.clear(); K().setTab('qnh:' + x.code, 'hist');
        toast(`<b>Thành công</b><br>Đã cập nhật giao hàng ${out.length} dòng.${nhStKey(x) === 'DONG' ? ' Mọi dòng hết nợ — giao dịch đã đóng.' : ''}`); rerender();
        if (ex.bb) nhBb(x.code, lan);
      } });
  }
  /* NH-BR17, review 08/12 #573: xuất biên bản giao hàng theo từng lần giao (mẫu chờ khách — P-QLTS-02); tệp ghi vào tab Hồ sơ. */
  function nhBb(code, lan) {
    const x = nhOf(code), y = x.tx.find((z) => nhLan(z) === Number(lan)), name = `Bien-ban-giao-hang-${nhTxCode(x, y)}.docx`;
    if (!(x.files || []).some((f) => f.name === name)) (x.files = x.files || []).push({ name, kind: 'BBG', by: pid(), at: now() });
    save(); exportDoc(name); rerender();
  }

  /* =====================================================================
     Theo dõi hàng ký gửi kho (review 07/12 #553) — hàng mang vào kho gửi, không nhập kho; TTMS duyệt; thủ kho ghi gửi / trả theo đợt; xuất tờ trình, biên bản bàn giao.
     Không cộng tồn kho, không vào báo cáo công nợ (GIẢ LẬP P-QLTS-17).
     ===================================================================== */
  /* Review 08/12 #576: "gửi hàng" đổi thành "giao hàng" (đơn vị giao hàng cho kho giữ). #575: thêm Dự thảo. */
  const KG_ST = { NHAP: ['Dự thảo', 'default'], CHO: ['Chờ duyệt', 'warning'], OK: ['Đã duyệt', 'default'], GUI: ['Đã giao hàng', 'info'], TRA1: ['Trả một phần', 'warning'], TRA: ['Trả hết', 'success'], HUY: ['Đã hủy', 'default'], TC: ['Từ chối', 'error'] };
  const KG_TX = { GUI: 'Giao hàng', TRA: 'Trả hàng' };
  const kgTtName = (code) => `To-trinh-ky-gui-kho-${code}.docx`;
  const kgOf = (code) => db().kg.find((x) => x.code === code) || null;
  const kgHref = (x) => 'qlts/ky-gui/' + encodeURIComponent(x.code);
  const kgAll = () => db().kg.filter(canSee);
  function kgLine(x, l) {
    const t = (type) => sum(x.tx.filter((y) => y.line === l.id && y.type === type), (y) => y.qty), sent = t('GUI'), back = t('TRA');
    /* T125 K1 (khách 10/12 QLTS_Q_0041): không đóng thủ công (bỏ D-186). */
    const left = Math.max(0, l.qty - sent);
    return Object.assign({}, l, { sent, back, left, hold: sent - back,
      st: sent <= 0 ? ['Chưa giao', 'default'] : back >= sent && sent >= l.qty ? ['Đã trả hết', 'success'] : back > 0 ? ['Trả một phần', 'warning'] : ['Đang ký gửi', 'info'] });
  }
  const kgLines = (x) => x.lines.map((l) => kgLine(x, l));
  /* Luồng trạng thái theo #553, #575: Dự thảo → Chờ duyệt → Đã duyệt → Đã giao hàng → Trả một phần → Trả hết; Từ chối. */
  function kgStKey(x) {
    if (isCancel(x)) return 'HUY';
    if (!approved(x)) return apSt(x);
    const ls = kgLines(x);
    if (!x.tx.length) return 'OK';
    if (ls.every((l) => l.left <= 0 && l.hold <= 0)) return 'TRA';
    return ls.some((l) => l.back > 0) ? 'TRA1' : 'GUI';
  }
  const kgHold = (x) => kgLines(x).filter((l) => l.hold > 0).length;
  const kgOver = (x) => approved(x) && !['TRA', 'HUY'].includes(kgStKey(x)) && x.to && Q.today > x.to && (kgHold(x) > 0 || !x.tx.length);
  const kgCanEdit = (x) => !x.closed && !x.tx.length && !approved(x) && (isStore() || x.creator === pid());
  function kgList() {
    // Theo: task-management (danh sách đối tượng) — khuôn listPage chung (Thau.kit)
    const k = K();
    const info = { scr: 'SCR-QLTS-25', name: 'Danh sách phiếu ký gửi kho', uc: 'Review 07/12 #553 (thêm menu Theo dõi hàng ký gửi kho); review 10/12 #642',
      notes: ['Hàng của đơn vị / đối tác <b>mang vào kho gửi nhưng không nhập kho</b>. Đơn vị lập phiếu ký gửi (thời gian ký gửi, danh mục hàng gõ tay hoặc Nhập Excel) → <b>Dự thảo</b> → xuất tờ trình, trình ký, tải bản đã ký → <b>Chờ duyệt</b> → TTMS duyệt trên hệ thống → <b>Đã duyệt</b> → thủ kho ghi giao hàng → <b>Đã giao hàng</b> → trả theo đợt → <b>Trả một phần</b> / <b>Trả hết</b>; từ chối → <b>Từ chối</b> (review 08/12 #575, #576).',
        'Review 10/12 #642: tab theo từng trạng thái giống Mượn trả tài sản — Dự thảo / Chờ duyệt / Đã duyệt / Đã giao hàng / Trả một phần / Trả hết / Đã hủy / Từ chối; TTMS mở sẵn tab Chờ duyệt, người khác tab Đã duyệt (thay 3 tab Mở / Đang giao / Đóng của #557). Nút <b>Xuất danh sách hàng hóa</b> xuất mọi dòng hàng của các phiếu trong tab và bộ lọc hiện tại.',
        'Quá hạn: qua Đến ngày mà hàng chưa trả hết. Phạm vi dữ liệu hai cấp: TTMS, kho xem toàn bộ; đơn vị xem phiếu của đơn vị mình (P-QLTS-01).',
        'GIẢ LẬP P-QLTS-17: không cộng tồn kho, không vào báo cáo công nợ. Duyệt / Từ chối là thao tác trạng thái của ứng dụng, không chạy quy trình (D-183); TTMS tìm phiếu ở tab Chờ duyệt (#642).'],
      q: ['P-QLTS-01', 'P-QLTS-16', 'P-QLTS-17'], src: 'task-management/task-management.component · /task-management' };
    return k.listPage({
      id: 'qkg', exp: 'Danh sach phieu ky gui kho', title: 'Danh sách phiếu ký gửi kho', ph: 'Tìm kiếm theo mã phiếu, nội dung, tên hàng hoá', info, top: stTabs('qkg', KG_ST, kgAll(), kgStKey, 'OK'),
      right: goodsBtn('Danh-sach-hang-hoa-ky-gui.xlsx') + (canCreate() ? `<button class="vbtn primary" data-go="qlts/ky-gui/create">${icon('add')} Thêm mới</button>` : ''),
      rows: () => kgAll().filter((x) => kgStKey(x) === stTab('qkg', KG_ST, 'OK')).sort((a, b) => (a.code < b.code ? 1 : -1)),
      kwText: (x) => `${x.code} ${x.content} ${x.unit} ${x.lines.map((l) => `${l.mcode} ${l.name}`).join(' ')}`,
      empty: () => ({ unit: null, kho: null, over: null, d1: '', d2: '' }),
      match: (x, f) => (!f.unit || x.unit === f.unit) && (!f.kho || x.kho === f.kho) && (!f.over || (f.over === 'Y') === kgOver(x))
        && (!fromDmy(f.d1) || x.created.slice(0, 10) >= fromDmy(f.d1)) && (!fromDmy(f.d2) || x.created.slice(0, 10) <= fromDmy(f.d2)),
      adv: (txt, sel, range) => `${sel('unit', 'Đơn vị ký gửi', { options: optL(Q.units) })}${sel('kho', 'Kho ký gửi', { options: optL(khoNames(true)) })}
        ${sel('over', 'Tình trạng quá hạn', { searchable: false, options: [{ value: 'Y', label: 'Quá hạn' }, { value: 'N', label: 'Chưa quá hạn' }] })}${range('d1', 'd2', 'Ngày tạo')}`,
      cols: [['Thao tác', 90, 'c'], ['Trạng thái', 130, 'c'], ['Mã phiếu', 120], ['Ngày tạo', 150], ['Đơn vị ký gửi', 200], ['Kho ký gửi', 230], ['Thời gian ký gửi', 210], ['Nội dung ký gửi', 300],
        ['Số dòng hàng', 110, 'r'], ['Dòng đang ký gửi', 140, 'r'], ['Quá hạn', 100, 'c'], ['Người tạo', 170]],
      href: kgHref,
      cell: (x) => { const over = kgOver(x); return `<td class="c"><div class="acts">${over ? '<span class="qlts-over-row" hidden></span>' : ''}${kgCanEdit(x) ? ibtn('edit', 'Sửa', `data-go="${kgHref(x)}/edit"`) : ''}</div></td><td class="c">${badge(...KG_ST[kgStKey(x)])}</td>
        <td><a class="link" data-go="${kgHref(x)}">${esc(x.code)}</a></td><td class="num">${esc(dmy(x.created))}</td><td>${k.clamp(x.unit)}</td><td>${k.clamp(x.kho)}</td>
        <td class="num${over ? ' due-over' : ''}">${esc(dmy(x.from))} – ${esc(dmy(x.to))}</td><td>${k.clamp(x.content)}</td><td class="r num">${x.lines.length}</td><td class="r num">${kgHold(x)}</td>
        <td class="c">${over ? badge('Quá hạn', 'error') : dash}</td><td>${k.clamp(pName(x.creator))}</td>`; },
    });
  }
  const KG_COLS = [['Mã hàng hoá', 150, 'mcode', false, 'item'], ['Tên hàng hoá', 320, 'name', true], ['Part number / Ký mã hiệu NSX', 200, 'mfr'], ['Hãng sản xuất và xuất xứ', 220, 'maker'], ['Số serial', 200, 'serial'], ...xCols(KG_X), ['Đơn vị tính', 120, 'uom', true], ['Số lượng ký gửi', 140, 'qty', true, 'num'], ['Ghi chú', 260, 'note']];
  function kgForm() {
    // Theo: task-create (create / edit) + bảng nhập dòng
    const x = F.code ? kgOf(F.code) : null, back = x ? kgHref(x) : 'qlts/ky-gui';
    if (x && !kgCanEdit(x)) return `<div class="pg">${head({ title: 'Chỉnh sửa phiếu ký gửi kho', back, lg: true })}${K().emptyCard('Thông tin chung', 'Phiếu đã được duyệt hoặc đã giao hàng, không chỉnh sửa được.')}</div>`;
    const info = { scr: 'SCR-QLTS-26', name: x ? 'Chỉnh sửa phiếu ký gửi kho' : 'Thêm mới phiếu ký gửi kho', uc: 'Review 07/12 #553; review 10/12 #643',
      notes: ['Tạo giao dịch ký gửi: <b>thời gian ký gửi</b> (từ ngày – đến ngày, đến ngày không trước từ ngày), kho ký gửi, nội dung, <b>danh mục hàng ký gửi</b> gõ tay hoặc Nhập Excel theo file mẫu. Review 10/12 #643: dòng hàng thêm <b>Part number / Ký mã hiệu NSX</b>, <b>Hãng sản xuất và xuất xứ</b>, <b>Số serial</b> (nhập tay, không bắt buộc; chọn mã hàng thì điền sẵn theo danh mục hàng hóa).',
        'Review 08/12 #575: <b>Lưu nháp</b> (Dự thảo) → <b>Xuất tờ trình</b> (lưu nháp rồi tải tờ trình) → trình ký ngoài hệ thống → <b>tải tờ trình đã ký</b> lên Hồ sơ đính kèm → <b>Gửi duyệt</b> (Chờ duyệt, TTMS duyệt — GIẢ LẬP P-QLTS-16). Chưa có tệp tải lên thì không gửi duyệt được. Sửa được khi Dự thảo / Chờ duyệt / Từ chối.',
        'T127 (D-194, theo Tool Rà soát tồn kho): dòng hàng thêm <b>Batch (số lô), Mã WBS, Số hợp đồng, Vị trí cụ thể (nơi cất hàng), Trạng thái hàng hóa</b> — tùy chọn, nhập tay (Trạng thái hàng hóa chọn từ danh mục); chỉ ghi nhận, hiện ở chi tiết phiếu và file mẫu Nhập Excel, không đổi cách tính tồn. GIẢ LẬP P-QLTS-22.'],
      q: ['P-QLTS-16', 'P-QLTS-17', 'P-QLTS-22'], src: 'task-management/components/task-create · /task-management/create' };
    return `<form class="pg" data-qlts-form="kg">
      ${head({ title: x ? 'Chỉnh sửa phiếu ký gửi kho' : 'Thêm mới phiếu ký gửi kho', back, lg: true, info,
    right: formBtns(x, back, 'Xuất tờ trình') })}
      <section class="vcard"><h3>Thông tin chung</h3><div class="grid3">
        ${fld('Mã phiếu', `<input class="vctl" value="${x ? esc(x.code) : ''}" placeholder="Hệ thống tự sinh" disabled>`)}
        ${fld('Đơn vị ký gửi', fSel('unit', optL(Q.units), { ph: 'Chọn đơn vị ký gửi' }), 'unit', { req: true })}
        ${fld('Kho ký gửi', fSel('kho', khoOpts(), { ph: 'Chọn kho ký gửi', x: { searchable: true } }), 'kho', { req: true })}
        ${fld('Ký gửi từ ngày', fDate('from'), 'from', { req: true })}${fld('Ký gửi đến ngày', fDate('to'), 'to', { req: true })}
        ${fld('Đề tài / dự án', fSel('project', projOpts(), { ph: 'Chọn đề tài / dự án', clear: true, x: { searchable: true } }), 'project')}
        ${fld('Nội dung ký gửi', fArea('content', 'Nhập nội dung ký gửi'), 'content', { req: true, cls: 'span3' })}
        ${fld('Ghi chú', fArea('note', 'Nhập ghi chú'), 'note', { cls: 'span3' })}</div></section>
      ${linesCard('Danh mục hàng hoá ký gửi', KG_COLS)}${attachCard()}</form>`;
  }
  /* mode: draft = Lưu nháp, exp = lưu (nháp nếu phiếu mới) rồi xuất tờ trình, send = gửi duyệt (cần tờ trình đã ký — #575) / Lưu khi đang Chờ duyệt. */
  function kgSave(mode) {
    keep();
    const v = F.v, e = F.err = {};
    if (!v.unit) e.unit = 'Bạn cần chọn Đơn vị ký gửi.';
    if (!v.kho) e.kho = 'Bạn cần chọn Kho ký gửi.';
    if (!String(v.content || '').trim()) e.content = 'Bạn cần nhập Nội dung ký gửi.';
    const a = fromDmy(v.from), b = fromDmy(v.to);
    if (!a) e.from = String(v.from || '').trim() ? 'Từ ngày phải đúng định dạng DD/MM/YYYY.' : 'Bạn cần nhập Ký gửi từ ngày.';
    if (!b) e.to = String(v.to || '').trim() ? 'Đến ngày phải đúng định dạng DD/MM/YYYY.' : 'Bạn cần nhập Ký gửi đến ngày.';
    else if (a && b < a) e.to = 'Ký gửi đến ngày phải lớn hơn hoặc bằng Ký gửi từ ngày.';
    const lines = checkLines(KG_COLS);
    if (Object.keys(e).length || Object.keys(F.lineErr).length || !lines.length) { rerender(); return; }
    const x0 = F.code ? kgOf(F.code) : null;
    if (mode === 'send' && (!x0 || apCanSend(x0)) && sendBlock('kg', v.files)) { toast(sendBlock('kg', v.files), 'warn'); return; }
    const data = { unit: v.unit, kho: v.kho, from: a, to: b, project: v.project || null, content: String(v.content).trim(), note: String(v.note || '').trim(),
      files: (v.files || []).map((f) => ({ name: f.name, kind: f.kind || 'DX', by: f.by, at: f.at })), lines: lines.map((l) => ({ id: l.id, mcode: l.mcode, name: l.name, mfr: l.mfr, maker: l.maker, serial: l.serial, ...xVals(l, KG_X), uom: l.uom, qty: l.qty, note: l.note })) };
    let code = F.code, x = x0;
    if (x) Object.assign(x, data);
    else { code = nextCode('KG', db().kg); x = Object.assign({ code, creator: pid(), created: now(), tx: [] }, data); db().kg.unshift(x); }
    const sent = apSubmit(x, !F.code, mode === 'send' ? 'send' : 'draft');
    if (mode === 'exp' && !(x.files || []).some((f) => f.name === kgTtName(code))) (x.files = x.files || []).push({ name: kgTtName(code), kind: 'TT', by: pid(), at: now() });
    save();
    toast(mode === 'exp' ? `<b>Thành công</b><br>Đã lưu phiếu và tải tệp ${esc(kgTtName(code))}. Trình ký rồi tải bản đã ký lên để gửi duyệt.`
      : `<b>Thành công</b><br>${mode === 'draft' ? 'Lưu nháp thành công!' : F.code ? 'Cập nhật thành công!' : 'Thêm mới thành công!'}${sent ? ' Phiếu đã gửi Trung tâm Mua sắm duyệt.' : ''}`);
    location.hash = '#/' + kgHref({ code });
  }
  function kgDetail(code) {
    // Theo: task-create (mode detail) + app-tabs; nút hành động bên phải hàng tiêu đề như my-task-detail
    const k = K(), x = kgOf(code);
    if (!x || !canSee(x)) return `<div class="pg">${head({ title: 'Chi tiết phiếu ký gửi kho', back: 'qlts/ky-gui', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy phiếu hoặc bạn không có quyền xem.')}</div>`;
    const ls = kgLines(x), store = isStore(), ok = approved(x), over = kgOver(x);
    const open = ok && store && !x.closed, canGui = open && ls.some((l) => l.left > 0), canTra = open && ls.some((l) => l.hold > 0);
    const info = { scr: 'SCR-QLTS-27', name: 'Chi tiết phiếu ký gửi kho', uc: 'Review 07/12 #553; review 10/12 #644',
      notes: ['Review 08/12 #575: phiếu <b>Dự thảo</b> — Xuất tờ trình, trình ký, tải bản đã ký (Thao tác khác → Tải hồ sơ lên) rồi <b>Gửi duyệt</b>. TTMS <b>Duyệt</b> / <b>Từ chối</b> phiếu Chờ duyệt (từ chối bắt buộc lý do). Phiếu Đã duyệt: thủ kho <b>Cập nhật giao hàng</b> (#576, trước là gửi hàng) — ngày giao, người giao, người nhận (thủ kho), số lượng theo danh mục của tờ trình; <b>Cập nhật trả hàng</b> theo từng đợt — ngày trả, người nhận, số lượng.',
        'Số lượng giao không vượt số lượng ký gửi; trả không vượt số đang ký gửi. Review 10/12 #644: <b>biên bản bàn giao theo từng lần giao / trả</b> — tick ở hộp thoại hoặc bấm nút ở lần đó trong tab Lịch sử giao / trả (mã lần …-G01 giao, …-T01 trả); biểu mẫu chờ khách (P-QLTS-02); tệp lưu ở tab Hồ sơ.',
        'Review 10/12 #643: dòng hàng thêm <b>Part number / Ký mã hiệu NSX</b>, <b>Hãng sản xuất và xuất xứ</b>, <b>Số serial</b> (nhập tay; chọn mã hàng thì điền sẵn theo danh mục hàng hóa).',
        'Không cộng tồn kho, không vào báo cáo công nợ (GIẢ LẬP P-QLTS-17). Khách 10/12 (T125 K4, K6 — QLTS_Q_0044, 0040): ghi <b>Số serial</b> từng dòng ở lần giao / trả; <b>Người giao</b> (đơn vị / đối tác) và người nhận lại hàng chọn người dùng hoặc gõ tay tên người ngoài hệ thống.',
        'Khách 10/12 (T125 K1, QLTS_Q_0041): <b>không có đóng thủ công</b> (bỏ D-186) — phiếu kết thúc khi trả hết. Phiếu chưa giao hàng (tab Mở) thì <b>Hủy phiếu</b> ở Thao tác khác, bắt buộc lý do (T125 K3, QLTS_Q_0045); phiếu Đã hủy không giữ kho.'],
      q: ['P-QLTS-02', 'P-QLTS-16', 'P-QLTS-17'], src: 'task-create (mode detail) · app-tabs · my-task-detail' };
    const items = [kgCanEdit(x) ? `<button type="button" class="vbtn ghost" data-go="${kgHref(x)}/edit">Chỉnh sửa</button>` : '',
      `<button type="button" class="vbtn ghost" data-qlts-up="kg:${esc(x.code)}">Tải hồ sơ lên</button>`, cancelBtn('kg', x)].filter(Boolean);
    const right = `<button type="button" class="vbtn secondary" data-qlts-exp="${esc(kgTtName(x.code))}">${icon('download')} Xuất tờ trình</button>` + apBtns('kg', x) + apSendBtn('kg', x)
      + (canGui ? `<button type="button" class="vbtn ${canTra ? 'secondary' : 'primary'}" data-qlts-kggui="${esc(x.code)}">Cập nhật giao hàng</button>` : '')
      + (canTra ? `<button type="button" class="vbtn primary" data-qlts-kgtra="${esc(x.code)}">Cập nhật trả hàng</button>` : '') + more('kg:' + x.code, items);
    const cl = isCancel(x) ? x.closed : null;
    const alert = (cl ? `<div class="hd-alerts"><div class="hd-alert info">${icon('info')}<span>Phiếu ${cancelTxt(x)}.</span></div></div>` : '') || apAlert(x, 'Phiếu ký gửi') || (over ? `<div class="hd-alerts"><div class="hd-alert error">${icon('info')}<span>Đã quá thời gian ký gửi ${days(x.to, Q.today)} ngày (đến ${esc(dmy(x.to))}), còn ${kgHold(x)} dòng hàng đang ký gửi tại kho.</span></div></div>` : '');
    const tInfo = k.card('Thông tin chung', `<div class="ginfo c3">
        ${k.kv('Mã phiếu', esc(x.code))}${k.kv('Trạng thái', badge(...KG_ST[kgStKey(x)]) + (over ? ' ' + badge('Quá hạn', 'error') : ''))}${apKv(k, x)}
        ${k.kv('Đơn vị ký gửi', esc(x.unit))}${k.kv('Kho ký gửi', esc(x.kho))}${k.kv('Thời gian ký gửi', `${esc(dmy(x.from))} – ${over ? `<span class="t-err">${esc(dmy(x.to))}</span>` : esc(dmy(x.to))}`)}
        ${k.kv('Đề tài / dự án', x.project ? `${projLink(x.project)} ${esc(projName(x.project))}` : null, 'span2')}${k.kv('Dòng đang ký gửi', `${kgHold(x)}/${ls.length}`)}
        ${k.kv('Nội dung ký gửi', esc(x.content), 'span3')}
        ${k.kv('Người tạo', esc(pName(x.creator)))}${k.kv('Ngày tạo', esc(dmy(x.created)))}${k.kv('Ghi chú', x.note ? esc(x.note) : null)}
        ${cl ? k.kv('Hủy phiếu', cancelTxt(x), 'span3') : ''}</div>`);
    const ids = canGui || canTra ? ls.filter((l) => l.left > 0 || l.hold > 0).map((l) => l.id) : [];
    const tLines = () => cardX('Danh mục hàng hoá ký gửi', xlsBtn(`Danh-muc-hang-ky-gui-${x.code}.xlsx`), selTable(x.code, ids, [['Mã hàng', 120], ['Tên hàng', 280], ['Part number / Ký mã hiệu NSX', 190], ['Hãng sản xuất và xuất xứ', 210], ['Số serial', 190], ...xHead(KG_X), ['ĐVT', 80], ['SL ký gửi', 110, 'r'], ['SL đã giao', 110, 'r'],
      ['SL chưa giao', 110, 'r'], ['SL đã trả', 110, 'r'], ['SL đang ký gửi', 130, 'r'], ['Trạng thái', 150, 'c'], ['Ghi chú', 220]], ls,
    (l, i) => `<td class="c">${chk(x.code, l.id, ids.includes(l.id))}</td><td class="ord">${i + 1}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td><td>${l.mfr ? k.clamp(l.mfr) : dash}</td><td>${l.maker ? k.clamp(l.maker) : dash}</td><td>${l.serial ? k.clamp(l.serial) : dash}</td>${xCells(l, KG_X)}<td>${esc(l.uom)}</td><td class="r num">${num(l.qty)}</td>
      <td class="r num">${num(l.sent)}</td><td class="r num">${num(l.left)}</td><td class="r num">${num(l.back)}</td><td class="r num">${l.hold > 0 ? `<b>${num(l.hold)}</b>` : 0}</td><td class="c">${badge(...l.st)}</td><td>${l.note ? k.clamp(l.note) : dash}</td>`));
    /* #644: biên bản bàn giao theo từng lần giao / trả — nút ở từng lần (bỏ xuất ở Thao tác khác). */
    const lanNo = {}; ['GUI', 'TRA'].forEach((ty) => lansOf(x.tx, (y) => y.type === ty).forEach((L) => { lanNo[ty + L.key] = L.no; }));
    const lanOf = (y) => ({ key: lanKey(y), code: lanCode(x, y.type === 'GUI', lanNo[y.type + lanKey(y)]) });
    const tHist = () => k.card('Lịch sử giao / trả', k.table([['Thao tác', 80, 'c'], ['Lần giao / trả', 150], ['Mã giao dịch', 140], ['Loại', 120], ['Mã hàng', 120], ['Tên hàng', 260], ['Số lượng', 100, 'r'], ['Số serial', 200], ['Ngày', 110], ['Người giao / trả', 190], ['Người nhận', 190], ['Người cập nhật', 180], ['Thời gian cập nhật', 150], ['Ghi chú', 240]],
      x.tx.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
      (y) => { const l = x.lines.find((z) => z.id === y.line) || {}, L = lanOf(y);
        return `<td class="c"><div class="acts">${ibtn('download', y.type === 'GUI' ? 'Xuất biên bản bàn giao của lần giao này' : 'Xuất biên bản bàn giao của lần trả này', `data-qlts-kgbb="${esc(x.code)}:${y.type}:${esc(L.key)}"`)}</div></td><td>${esc(L.code)}</td>
        <td>${esc(`${x.code}-${String(y.id).padStart(2, '0')}`)}</td><td>${badge(KG_TX[y.type], y.type === 'GUI' ? 'info' : 'success')}</td><td>${l.mcode ? esc(l.mcode) : dash}</td><td>${k.clamp(l.name)}</td>
        <td class="r num">${num(y.qty)}</td><td>${y.serial ? k.clamp(y.serial) : dash}</td><td class="num">${esc(dmy(y.date))}</td><td>${y.giver ? k.clamp(pName(y.giver)) : dash}</td><td>${y.recv ? k.clamp(pName(y.recv)) : dash}</td><td>${esc(pName(y.by))}</td><td class="num">${esc(dmy(y.at))}</td><td>${y.note ? k.clamp(y.note) : dash}</td>`; }));
    return `<div class="pg" data-qlts-kg="${esc(x.code)}">
      ${head({ title: 'Chi tiết phiếu ký gửi kho', back: 'qlts/ky-gui', lg: true, info, right })}${alert}${tInfo}
      ${k.tabs('qkg:' + x.code, [['lines', 'Danh mục hàng hoá'], ['hist', 'Lịch sử giao / trả'], ['ap', 'Lịch sử phê duyệt'], ['docs', 'Hồ sơ']], { lines: tLines, hist: tHist, ap: () => apTab(k, x), docs: () => filesCard(x, true, `data-qlts-up="kg:${esc(x.code)}"`) })}</div>`;
  }
  /* Biên bản bàn giao ký gửi theo từng lần giao / trả (#644; mẫu chờ khách — P-QLTS-02); tệp lưu tab Hồ sơ. lan = khoá lần của lansOf. */
  function kgBb(code, type, lan) {
    const x = kgOf(code), L = lansOf(x.tx, (y) => y.type === type).find((z) => z.key === lan);
    if (!L) return;
    const name = `Bien-ban-ban-giao-${type === 'TRA' ? 'tra-ky-gui' : 'nhan-ky-gui'}-${lanCode(x, type === 'GUI', L.no)}.docx`;
    if (!(x.files || []).some((f) => f.name === name)) (x.files = x.files || []).push({ name, kind: 'BBG', by: pid(), at: now() });
    save(); exportDoc(name); rerender();
  }
  function kgGui(code) {
    const x = kgOf(code), ls = kgLines(x).filter((l) => l.left > 0), pre = selOf(code).filter((id) => ls.some((l) => l.id === id));
    qtyDlg({ title: 'Cập nhật giao hàng', dateLabel: 'Ngày giao', maxLabel: 'SL chưa giao', inLabel: 'SL giao lần này', fillLabel: 'Giao toàn bộ số còn lại', pre,
      people: [['giver', 'Người giao'], ['recv', 'Người nhận (thủ kho)']], free: ['giver'], serial: true, pv: { giver: x.creator, recv: isStore() && !D.allAccess(pid()) ? pid() : null },
      bb: 'Xuất biên bản bàn giao của lần giao này', colHead: [['SL ký gửi', 100], ['SL đã giao', 100]],
      rows: ls.map((l) => ({ id: l.id, mcode: l.mcode, name: l.name, uom: l.uom, cols: [l.qty, l.sent], max: l.left })),
      onOk: (date, kind, pxk, note, out, files, xf, ex) => {
        let n = Math.max(0, ...x.tx.map((y) => y.id));
        const lan = lanNext(x.tx); // #644
        out.forEach((r) => x.tx.push({ id: ++n, lan, type: 'GUI', line: r.id, qty: r.qty, date, giver: ex.people.giver, recv: ex.people.recv, serial: r.serial, by: pid(), at: now(), note }));
        save(); SEL.clear(); K().setTab('qkg:' + x.code, 'hist');
        toast(`<b>Thành công</b><br>Đã cập nhật giao hàng ${out.length} dòng.`); rerender();
        if (ex.bb) kgBb(x.code, 'GUI', 'L' + lan);
      } });
  }
  function kgTra(code) {
    const x = kgOf(code), ls = kgLines(x).filter((l) => l.hold > 0), pre = selOf(code).filter((id) => ls.some((l) => l.id === id));
    qtyDlg({ title: 'Cập nhật trả hàng', dateLabel: 'Ngày trả', maxLabel: 'SL đang ký gửi', inLabel: 'SL trả lần này', fillLabel: 'Trả toàn bộ số đang ký gửi', pre,
      people: [['recv', 'Người nhận'], ['giver', 'Người trả (thủ kho)', null, false]], free: ['recv'], serial: true, pv: { recv: x.creator, giver: isStore() && !D.allAccess(pid()) ? pid() : null },
      bb: 'Xuất biên bản bàn giao của lần trả này', colHead: [['SL đã giao', 100], ['SL đã trả', 100]],
      rows: ls.map((l) => ({ id: l.id, mcode: l.mcode, name: l.name, uom: l.uom, cols: [l.sent, l.back], max: l.hold })),
      onOk: (date, kind, pxk, note, out, files, xf, ex) => {
        let n = Math.max(0, ...x.tx.map((y) => y.id));
        const lan = lanNext(x.tx); // #644
        out.forEach((r) => x.tx.push({ id: ++n, lan, type: 'TRA', line: r.id, qty: r.qty, date, giver: ex.people.giver || '', recv: ex.people.recv, serial: r.serial, by: pid(), at: now(), note }));
        save(); SEL.clear(); K().setTab('qkg:' + x.code, 'hist');
        toast(`<b>Thành công</b><br>Đã cập nhật trả hàng ${out.length} dòng.${kgStKey(x) === 'TRA' ? ' Đã trả hết hàng ký gửi.' : ''}`); rerender();
        if (ex.bb) kgBb(x.code, 'TRA', 'L' + lan);
      } });
  }

  /* =====================================================================
     Quản lý kho (review 02/12 Phong BA #342) — danh mục kho: thêm, sửa, ngừng hoạt động, xoá (GIẢ LẬP P-QLTS-12)
     ===================================================================== */
  const KHO_ST = { Y: ['Đang hoạt động', 'success'], N: ['Ngừng hoạt động', 'default'] };
  const khoOf = (code) => db().kho.find((x) => x.code === code) || null;
  const khoHref = (x) => 'qlts/kho/' + encodeURIComponent(x.code);
  /* T119 Q6 (D-182): kho đã dùng / còn phiếu chưa đóng xét đủ 4 loại phiếu — mượn trả, lấy hàng trước (kho dự kiến + kho các lần nhập / xuất), nợ hàng NXK (kho giao / nhận), ký gửi. */
  const ltHasKho = (y, name) => y.lines.some((l) => l.kho === name || ltKho(y, l) === name) || (y.mv || []).some((m) => m.kho === name);
  const nhHasKho = (y, name) => y.lines.some((l) => l.from === name || l.to === name);
  const khoOpen = (name) => db().mt.some((y) => mtKhos(y).includes(name) && !y.closed) || db().kg.some((y) => y.kho === name && !['TRA', 'HUY'].includes(kgStKey(y)) && apSt(y) !== 'TC')
    || db().lt.some((y) => ltHasKho(y, name) && !y.closed && apSt(y) !== 'TC') || db().nh.some((y) => nhHasKho(y, name) && nhStKey(y) !== 'DONG');
  const khoUsed = (name) => db().mt.some((y) => mtKhos(y).includes(name)) || db().kg.some((y) => y.kho === name) || db().lt.some((y) => ltHasKho(y, name))
    || db().nh.some((y) => nhHasKho(y, name)) || db().ton0.some((t) => t.kho === name) || stockRows().some((r) => r.kho === name && (r.book || r.lent || r.mv.length));
  const people = () => D.personas.filter((p) => !p.sx && !p.all && p.id !== 'td').map((p) => ({ value: p.id, label: `${p.name} — ${p.role}` }));
  const khoUnits = () => ['Phòng Quản lý tài sản'].concat(Q.units);
  function khoList() {
    const k = K();
    const info = { scr: 'SCR-QLTS-17', name: 'Danh sách kho', uc: 'Review 02/12 Phong BA #342 (thêm Quản lý kho); danh mục dùng chung cho phiếu mượn, PO, tồn kho',
      notes: ['Danh mục kho dùng cho ô Kho của phiếu mượn, kho ký gửi và tồn kho. Kho <b>Ngừng hoạt động</b> không chọn được ở phiếu mới, phiếu cũ giữ nguyên.',
        'Xoá chỉ khi kho chưa có tồn, chưa có phát sinh và chưa có phiếu nào (mượn trả, lấy hàng trước, nợ hàng NXK, ký gửi — T119 Q6); ngược lại chuyển Ngừng hoạt động. Không ngừng được kho còn phiếu chưa đóng của bốn loại này.',
        'Menu nằm trong nhóm <b>Danh mục dùng chung</b> của phân hệ (cùng Quản lý hàng hóa, Quản lý tồn kho). Review 07/12 #547: bỏ menu Đơn vị tính (P-QLTS-15).',
        'GIẢ LẬP P-QLTS-12: Chỉ huy Kho, Thủ kho quản lý danh mục; mã kho SAP nhập tay để đối chiếu. Thật: đồng bộ plant / storage location SAP (P-QLTS-15).'],
      q: ['P-QLTS-12', 'P-QLTS-15'], src: 'danh mục dùng chung (catalog) · task-management' };
    return k.listPage({
      id: 'qkho', exp: 'Danh sach kho', title: 'Danh sách kho', ph: 'Tìm kiếm theo mã, tên kho, địa chỉ, Plant, Sloc', info,
      right: isStore() ? `<button class="vbtn primary" data-go="qlts/kho/create">${icon('add')} Thêm mới</button>` : '',
      rows: () => db().kho.slice().sort((a, b) => (a.code < b.code ? -1 : 1)),
      kwText: (x) => `${x.code} ${x.name} ${x.addr} ${x.sap} ${x.plant || ''}`,
      empty: () => ({ type: null, unit: null, st: [] }),
      match: (x, f) => (!f.type || x.type === f.type) && (!f.unit || x.unit === f.unit) && k.inSet(f.st, x.active ? 'Y' : 'N'),
      adv: (txt, sel) => `${sel('type', 'Loại kho', { options: optL(Q.khoTypes) })}${sel('unit', 'Đơn vị quản lý', { options: optL(khoUnits()) })}
        ${sel('st', 'Trạng thái', { multi: true, searchable: false, options: Object.entries(KHO_ST).map(([value, [label]]) => ({ value, label })) })}`,
      cols: [['Thao tác', 100, 'c'], ['Trạng thái', 150, 'c'], ['Mã kho', 120], ['Tên kho', 260], ['Loại kho', 170], ['Đơn vị quản lý', 200], ['Thủ kho', 170], ['Plant', 100], ['Mã kho SAP (Sloc)', 140], ['Địa chỉ', 300], ['Số mã hàng tồn', 130, 'r']],
      href: khoHref,
      cell: (x) => `<td class="c"><div class="acts">${isStore() ? ibtn('edit', 'Sửa', `data-go="${khoHref(x)}/edit"`) + ibtn('del', 'Xoá', `data-qlts-khodel="${esc(x.code)}"`) : ''}</div></td>
        <td class="c">${badge(...KHO_ST[x.active ? 'Y' : 'N'])}</td><td><a class="link" data-go="${khoHref(x)}">${esc(x.code)}</a></td><td>${k.clamp(x.name)}</td><td>${esc(x.type)}</td><td>${k.clamp(x.unit)}</td>
        <td>${k.clamp(pName(x.keeper))}</td><td>${x.plant ? esc(x.plant) : dash}</td><td>${x.sap ? esc(x.sap) : dash}</td><td>${k.clamp(x.addr)}</td><td class="r num">${stockRows().filter((r) => r.kho === x.name && r.book > 0).length}</td>`,
    });
  }
  function khoForm() {
    // Theo: danh mục dùng chung (catalog) — thêm / sửa trang riêng như profile-form
    const x = F.code ? khoOf(F.code) : null, back = x ? khoHref(x) : 'qlts/kho';
    if (!isStore()) return `<div class="pg">${head({ title: x ? 'Chỉnh sửa kho' : 'Thêm mới kho', back, lg: true })}${K().emptyCard('Thông tin chung', 'Bạn không có quyền quản lý danh mục kho.')}</div>`;
    const info = { scr: 'SCR-QLTS-18', name: x ? 'Chỉnh sửa kho' : 'Thêm mới kho', uc: 'Review 02/12 Phong BA #342',
      notes: ['Mã kho, tên kho không trùng. Mã kho không sửa sau khi tạo; đổi tên kho thì phiếu, tồn kho hiện theo tên mới.', 'Không ngừng hoạt động được kho còn phiếu mượn trả, lấy hàng trước, nợ hàng NXK hoặc ký gửi chưa đóng (T119 Q6).',
        '<b>Mã kho SAP (Sloc)</b>: mã storage location trên SAP; ô Kho (Mã Sloc) ở dòng hàng của phiếu hiện "Mã kho SAP — Tên kho", kho chưa có mã SAP thì hiện Mã kho (T119 Q4).',
        'T127 (D-194, theo Tool Rà soát tồn kho): thêm <b>Plant</b> — mã nhà máy SAP mà Sloc thuộc về, nhập tay, không bắt buộc (chưa có danh mục Plant).'],
      q: ['P-QLTS-12'], src: 'catalog (thêm / sửa danh mục)' };
    return `<form class="pg" data-qlts-form="kho">
      ${head({ title: x ? 'Chỉnh sửa kho' : 'Thêm mới kho', back, lg: true, info,
    right: `<button type="button" class="vbtn secondary grey" data-go="${back}">Huỷ</button><button type="submit" class="vbtn primary">Lưu</button>` })}
      <section class="vcard"><h3>Thông tin chung</h3><div class="grid3">
        ${fld('Mã kho', x ? `<input class="vctl" value="${esc(x.code)}" disabled>` : fInp('code', 'Nhập mã kho', { max: 20 }), 'code', { req: true })}
        ${fld('Tên kho', fInp('name', 'Nhập tên kho'), 'name', { req: true, cls: 'span2' })}
        ${fld('Loại kho', fSel('type', optL(Q.khoTypes), { ph: 'Chọn loại kho' }), 'type', { req: true })}
        ${fld('Đơn vị quản lý', fSel('unit', optL(khoUnits()), { ph: 'Chọn đơn vị quản lý' }), 'unit', { req: true })}
        ${fld('Thủ kho', fSel('keeper', people(), { ph: 'Chọn thủ kho', x: { searchable: true } }), 'keeper', { req: true })}
        ${fld('Plant', fInp('plant', 'Nhập mã nhà máy (plant) trên SAP', { max: 10 }), 'plant')}
        ${fld('Mã kho SAP (Sloc)', fInp('sap', 'Nhập mã storage location trên SAP', { max: 20 }), 'sap')}
        ${fld('Trạng thái', fSel('active', Object.entries(KHO_ST).map(([value, [label]]) => ({ value, label })), { ph: 'Chọn trạng thái' }), 'active', { req: true })}
        ${fld('Địa chỉ', fInp('addr', 'Nhập địa chỉ kho', { max: 500 }), 'addr', { req: true, cls: 'span3' })}
        ${fld('Ghi chú', fArea('note', 'Nhập ghi chú'), 'note', { cls: 'span3' })}</div></section></form>`;
  }
  function khoSave() {
    keep();
    const v = F.v, e = F.err = {}, x = F.code ? khoOf(F.code) : null;
    const code = x ? x.code : String(v.code || '').trim().toUpperCase(), name = String(v.name || '').trim();
    if (!code) e.code = 'Bạn cần nhập Mã kho.'; else if (!x && db().kho.some((y) => y.code === code)) e.code = `Mã kho ${code} đã tồn tại.`;
    if (!name) e.name = 'Bạn cần nhập Tên kho.'; else if (db().kho.some((y) => y.name.toLowerCase() === name.toLowerCase() && y !== x)) e.name = 'Tên kho đã tồn tại.';
    if (!v.type) e.type = 'Bạn cần chọn Loại kho.';
    if (!v.unit) e.unit = 'Bạn cần chọn Đơn vị quản lý.';
    if (!v.keeper) e.keeper = 'Bạn cần chọn Thủ kho.';
    if (!String(v.addr || '').trim()) e.addr = 'Bạn cần nhập Địa chỉ.';
    if (x && x.active && v.active === 'N' && khoOpen(x.name)) e.active = 'Kho còn phiếu mượn trả, lấy hàng trước, nợ hàng NXK hoặc ký gửi chưa đóng, chưa ngừng hoạt động được.';
    if (Object.keys(e).length) { rerender(); return; }
    const data = { name, type: v.type, unit: v.unit, keeper: v.keeper, plant: String(v.plant || '').trim(), sap: String(v.sap || '').trim(), addr: String(v.addr).trim(), active: v.active !== 'N', note: String(v.note || '').trim() };
    if (x) {
      if (x.name !== name) { const old = x.name; db().mt.flatMap((y) => y.lines).concat(db().lt.flatMap((y) => y.lines.concat(y.mv || [])), db().po, db().kg, db().ton0).forEach((y) => { if (y.kho === old) y.kho = name; });
        db().nh.flatMap((y) => y.lines).forEach((l) => { if (l.from === old) l.from = name; if (l.to === old) l.to = name; }); }
      Object.assign(x, data);
    } else db().kho.push(Object.assign({ code, created: now() }, data));
    save();
    toast(`<b>Thành công</b><br>${x ? 'Cập nhật thành công!' : 'Thêm mới thành công!'}`);
    location.hash = '#/' + khoHref({ code });
  }
  function khoDetail(code) {
    const k = K(), x = khoOf(code);
    if (!x) return `<div class="pg">${head({ title: 'Chi tiết kho', back: 'qlts/kho', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy kho.')}</div>`;
    const info = { scr: 'SCR-QLTS-19', name: 'Chi tiết kho', uc: 'Review 02/12 Phong BA #342', notes: ['Tab Tồn kho: mã hàng của kho (mở thẻ kho); tab Phiếu liên quan: phiếu mượn trả, lấy hàng trước, nợ hàng NXK, ký gửi dùng kho này (T119 Q6).'], q: ['P-QLTS-10', 'P-QLTS-12'], src: 'task-create (mode detail) · app-tabs' };
    const right = isStore() ? `<button type="button" class="vbtn secondary" data-go="${khoHref(x)}/edit">Chỉnh sửa</button><button type="button" class="vbtn secondary red" data-qlts-khodel="${esc(x.code)}">Xoá</button>` : '';
    const rows = stockRows().filter((r) => r.kho === x.name);
    const tInfo = k.card('Thông tin chung', `<div class="ginfo c3">${k.kv('Mã kho', esc(x.code))}${k.kv('Tên kho', esc(x.name))}${k.kv('Trạng thái', badge(...KHO_ST[x.active ? 'Y' : 'N']))}
      ${k.kv('Loại kho', esc(x.type))}${k.kv('Đơn vị quản lý', esc(x.unit))}${k.kv('Thủ kho', esc(pName(x.keeper)))}${k.kv('Plant', x.plant ? esc(x.plant) : null)}${k.kv('Mã kho SAP (Sloc)', x.sap ? esc(x.sap) : null)}${k.kv('Địa chỉ', esc(x.addr))}
      ${k.kv('Số mã hàng còn tồn', String(rows.filter((r) => r.book > 0).length))}${k.kv('Ngày tạo', esc(dmy(x.created)))}${k.kv('Ghi chú', x.note ? esc(x.note) : null)}</div>`);
    const docs = db().mt.filter((y) => mtKhos(y).includes(x.name)).map((y) => ['Phiếu mượn trả', y.code, mtHref(y), y.unit, badge(...MT_ST[mtStKey(y)]), y.created])
      .concat(db().lt.filter((y) => ltHasKho(y, x.name)).map((y) => ['Phiếu lấy hàng trước', y.code, ltHref(y), y.unit, badge(...LT_ST[ltStKey(y)]), y.created]))
      .concat(db().nh.filter((y) => nhHasKho(y, x.name)).map((y) => ['Nợ hàng theo phiếu NXK', y.code, nhHref(y), nhParty(y, y.kind === 'NHAP' ? 'from' : 'to'), badge(...NH_ST[nhStKey(y)]), y.created || '']))
      .concat(db().kg.filter((y) => y.kho === x.name).map((y) => ['Phiếu ký gửi', y.code, kgHref(y), y.unit, badge(...KG_ST[kgStKey(y)]), y.created]));
    return `<div class="pg">${head({ title: 'Chi tiết kho', back: 'qlts/kho', lg: true, info, right })}${tInfo}
      ${k.tabs('qkho:' + x.code, [['lines', 'Tồn kho'], ['docs', 'Phiếu liên quan']], {
    lines: () => k.card('Tồn kho', stockTable(rows, false)),
    docs: () => k.card('Phiếu liên quan', k.table([['Loại phiếu', 150], ['Mã phiếu', 130], ['Đơn vị', 280], ['Trạng thái', 160, 'c'], ['Ngày tạo', 150]], docs,
      (r) => `<td>${r[0]}</td><td><a class="link" data-go="${r[2]}">${esc(r[1])}</a></td><td>${k.clamp(r[3])}</td><td class="c">${r[4]}</td><td class="num">${esc(dmy(r[5]))}</td>`)) })}</div>`;
  }
  /* Xoá kho — nút nằm trong dòng có data-go: chặn mở chi tiết (pha capture). */
  document.addEventListener('click', async (e) => {
    const del = e.target.closest && e.target.closest('[data-qlts-khodel]');
    if (!del) return;
    e.stopImmediatePropagation(); e.stopPropagation();
    const x = khoOf(del.dataset.qltsKhodel);
    if (khoUsed(x.name)) { toast(`Kho ${esc(x.name)} đã có tồn hoặc phiếu, không xoá được. Chuyển trạng thái Ngừng hoạt động nếu không dùng nữa.`, 'warn'); return; }
    const yes = await window.Catalog.confirm({ sev: 'danger', title: 'Xóa kho', desc: `Bạn có chắc chắn muốn xóa kho ${x.name} - ${x.code} không? Thao tác này không thể hoàn tác.`, hl: x.name, cancel: 'Hủy', ok: 'Xóa' });
    if (!yes) return;
    db().kho = db().kho.filter((y) => y !== x); save();
    toast('<b>Thành công</b><br>Xóa kho thành công');
    if (/^#\/qlts\/kho\/./.test(location.hash)) location.hash = '#/qlts/kho'; else rerender();
  }, true);

  /* =====================================================================
     Danh mục dùng chung: Quản lý hàng hóa (thêm / sửa bằng hộp thoại, xoá khi chưa dùng), số dư tồn kho. Review 07/12 #547 bỏ menu Quản lý đơn vị tính — danh mục ĐVT cố định (GIẢ LẬP P-QLTS-15);
     #546 (bỏ Quản lý hàng hóa) không làm theo người dùng 08/12.
     ===================================================================== */
  const ST_OPTS = Object.entries(KHO_ST).map(([value, [label]]) => ({ value, label }));
  /* Hộp thoại thêm / sửa danh mục (khuôn catalog: vht-modal + lưới 2 cột). fields: [khoá, nhãn, kiểu text|num|area|sel|lock, bắt buộc, { options, max, ph, span }]. */
  function catDlg(o) {
    const v = Object.assign({}, o.v), err = {};
    const m = vModal({ title: o.title, size: 'lg', body: '<div data-qcat></div>',
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qcat-ok>Lưu</button>' });
    const box = m.el.querySelector('[data-qcat]');
    const read = () => box.querySelectorAll('[data-qc]').forEach((i) => { v[i.dataset.qc] = i.value; });
    function draw() {
      box.innerHTML = `<div class="grid2">${o.fields.map(([key, label, typ, req, x]) => { x = x || {};
        const ctl = typ === 'sel' ? `<div data-qcs="${key}">${vSelect({ id: `qcat-${key}`, value: v[key] || null, options: x.options, placeholder: `Chọn ${label.toLowerCase()}`, searchable: x.options.length > 6, invalid: !!err[key],
          onChange: (val) => { read(); v[key] = val; delete err[key]; draw(); } })}</div>`
          : typ === 'area' ? `<textarea class="vctl" rows="3" data-qc="${key}" maxlength="${x.max || 500}" placeholder="Nhập ${label.toLowerCase()}">${esc(v[key] || '')}</textarea>`
            : `<input class="vctl${typ === 'num' ? ' num' : ''}" data-qc="${key}" maxlength="${x.max || 255}" ${typ === 'num' ? 'inputmode="decimal"' : ''} placeholder="${esc(x.ph || `Nhập ${label.toLowerCase()}`)}" value="${esc(v[key] == null ? '' : v[key])}" ${typ === 'lock' ? 'disabled' : ''} ${err[key] ? 'aria-invalid="true"' : ''}>`;
        return `<div class="vfield${x.span ? ' span2' : ''}"><div class="lr"><label>${label}</label>${req ? '<span class="req">*</span>' : ''}</div>${ctl}${err[key] ? `<p class="msg">${esc(err[key])}</p>` : ''}</div>`; }).join('')}</div>`;
    }
    draw();
    m.el.querySelector('[data-qcat-ok]').onclick = () => {
      read();
      Object.keys(err).forEach((k2) => delete err[k2]);
      o.fields.forEach(([key, label, typ, req]) => { const s = String(v[key] == null ? '' : v[key]).trim();
        if (req && !s) err[key] = `Bạn cần ${typ === 'sel' ? 'chọn' : 'nhập'} ${label}.`; else if (typ === 'num' && s && !(num0(s) >= 0)) err[key] = `${label} phải là số không âm.`; });
      Object.assign(err, o.check(v) || {});
      if (Object.keys(err).length) { draw(); return; }
      m.close(); o.onSave(v);
    };
  }
  const delCat = async (title, what, hl, done) => {
    if (!(await window.Catalog.confirm({ sev: 'danger', title, desc: `Bạn có chắc chắn muốn xóa ${what} không? Thao tác này không thể hoàn tác.`, hl, cancel: 'Hủy', ok: 'Xóa' }))) return;
    done(); save(); toast(`<b>Thành công</b><br>${title} thành công`); rerender();
  };
  /* ---------- Quản lý hàng hóa (SCR-QLTS-23) ---------- */
  const hangUsed = (code) => ['mt', 'lt', 'nh', 'kg', 'po'].some((k2) => db()[k2].some((x) => x.lines.some((l) => l.mcode === code))) || db().ton0.some((t) => t.mcode === code);
  const bookOf = (code) => sum(stockRows().filter((r) => r.mcode === code), (r) => r.book);
  function hangList() {
    const k = K(), store = isStore();
    const info = { scr: 'SCR-QLTS-23', name: 'Quản lý hàng hóa', uc: 'Review 04/12 #495 (Danh mục dùng chung); D-172; người dùng 08/12 giữ lại menu sau review 07/12 #546; review 10/12 #633',
      notes: ['Danh mục mã hàng dùng cho ô <b>Mã hàng hoá</b> của phiếu mượn, nợ hàng NXK, ký gửi (tìm theo mã, tên; tự điền tên, đơn vị tính, đơn giá) và số dư tồn kho. Chỉ mã <b>Đang hoạt động</b> chọn được ở phiếu mới.',
        'Mã hàng không trùng, không sửa sau khi tạo; đơn vị tính chọn từ danh mục đơn vị tính (không còn menu riêng — review 07/12 #547). Sửa tên / đơn giá không đổi dòng hàng của phiếu đã lập (phiếu giữ giá trị lúc lập).',
        'Xoá chỉ khi mã hàng chưa có ở phiếu hay số dư tồn; đã dùng thì chuyển Ngừng hoạt động.',
        'Review 10/12 #633: thêm <b>Part number / Ký mã hiệu NSX</b>, <b>Hãng sản xuất và xuất xứ</b>, <b>Số serial</b> — cả 3 nhập tay, không bắt buộc (nhiều số serial cách nhau dấu phẩy). Chọn mã hàng ở phiếu mượn, lấy hàng trước, ký gửi thì điền sẵn Part number, Hãng sản xuất và xuất xứ (sửa được trên phiếu); Số serial ghi theo từng phiếu vì mỗi lần mượn / ký gửi là chiếc cụ thể.',
        'Khách 10/12 (T125 K5, QLTS_Q_0024): <b>Nhập Excel</b> danh mục hàng hóa theo file mẫu (Mã hàng, Tên, Part number, Hãng sản xuất và xuất xứ, Số serial, Đơn vị tính, Nhóm hàng, Đơn giá, Mã vật tư SAP, Mô tả) — kiểm lỗi từng dòng (trùng mã, thiếu trường, đơn vị tính / nhóm hàng không có trong danh mục), chỉ ghi dòng hợp lệ khi Xác nhận nhập.',
        'GIẢ LẬP P-QLTS-15: chưa tích hợp SAP nên Chỉ huy Kho, Thủ kho, chuyên viên Phòng Quản lý tài sản thêm / sửa / xoá được. Thật: đồng bộ danh mục vật tư SAP MM (P-QLTS-08), khi đó khoá thêm / xoá.',
        'T127 (D-194, theo trường Tool Rà soát tồn kho đang có): thêm <b>Loại hạch toán</b> (chọn từ danh mục, lọc được), <b>Mã hệ thống cũ</b> (mã hàng trên Tool), <b>Mã tương đương</b> (nhiều mã cách nhau dấu phẩy, không trùng mã hàng) — đều không bắt buộc, tìm kiếm được, có trong file mẫu Nhập Excel. GIẢ LẬP P-QLTS-21: bộ giá trị Loại hạch toán mẫu.'],
      q: ['P-QLTS-08', 'P-QLTS-13', 'P-QLTS-15', 'P-QLTS-21'], src: 'ecat common-catalog (danh sách + hộp thoại Thêm mới / Chỉnh sửa)' };
    return k.listPage({
      id: 'qhang', exp: 'Danh muc hang hoa', title: 'Quản lý hàng hóa', ph: 'Tìm kiếm theo mã, tên hàng hoá, part number, hãng sản xuất, mã vật tư SAP, mã hệ thống cũ, mã tương đương', info,
      right: store ? `<button type="button" class="vbtn secondary" data-qlts-himp>${icon('upload')} Nhập Excel</button><button type="button" class="vbtn primary" data-qlts-hadd>${icon('add')} Thêm mới</button>` : '',
      rows: () => db().hang.slice().sort((a, b) => (a.code < b.code ? -1 : 1)),
      kwText: (x) => `${x.code} ${x.name} ${x.sap} ${x.pn || ''} ${x.maker || ''} ${x.serial || ''} ${x.legacy || ''} ${x.eq || ''}`,
      empty: () => ({ group: null, acct: null, uom: null, st: [] }),
      match: (x, f) => (!f.group || x.group === f.group) && (!f.acct || x.acct === f.acct) && (!f.uom || x.uom === f.uom) && k.inSet(f.st, x.active ? 'Y' : 'N'),
      adv: (txt, sel) => `${sel('group', 'Nhóm hàng', { options: optL(Q.itemGroups) })}${sel('acct', 'Loại hạch toán', { options: optL(Q.acctTypes) })}${sel('uom', 'Đơn vị tính', { options: optL(uomNames(true)) })}
        ${sel('st', 'Trạng thái', { multi: true, searchable: false, options: ST_OPTS })}`,
      cols: [['Thao tác', 100, 'c'], ['Trạng thái', 150, 'c'], ['Mã hàng', 140], ['Tên hàng', 300], ['Part number / Ký mã hiệu NSX', 200], ['Hãng sản xuất và xuất xứ', 220], ['Số serial', 180], ['Đơn vị tính', 110], ['Nhóm hàng', 160], ['Loại hạch toán', 220], ['Đơn giá (VNĐ)', 150, 'r'], ['Mã vật tư SAP', 140], ['Mã hệ thống cũ', 150], ['Mã tương đương', 200], ['Tồn sổ sách', 110, 'r'], ['Mô tả', 240]],
      href: () => 'qlts/hang-hoa',
      cell: (x) => `<td class="c"><div class="acts">${store ? ibtn('edit', 'Sửa', `data-qlts-hedit="${esc(x.code)}"`) + ibtn('del', 'Xoá', `data-qlts-hdel="${esc(x.code)}"`) : ''}</div></td>
        <td class="c">${badge(...KHO_ST[x.active ? 'Y' : 'N'])}</td><td>${esc(x.code)}</td><td>${k.clamp(x.name)}</td><td>${x.pn ? k.clamp(x.pn) : dash}</td><td>${x.maker ? k.clamp(x.maker) : dash}</td><td>${x.serial ? k.clamp(x.serial) : dash}</td><td>${esc(x.uom)}</td><td>${esc(x.group)}</td><td>${x.acct ? k.clamp(x.acct) : dash}</td>
        <td class="r num">${x.price ? money(x.price) : dash}</td><td>${x.sap ? esc(x.sap) : dash}</td><td>${x.legacy ? esc(x.legacy) : dash}</td><td>${x.eq ? k.clamp(x.eq) : dash}</td><td class="r num">${num(bookOf(x.code))}</td><td>${x.desc ? k.clamp(x.desc) : dash}</td>`,
    });
  }
  /* T127 F3: Mã tương đương — tách theo dấu phẩy, viết hoa, bỏ trùng. */
  const eqList = (s) => [...new Set(String(s || '').split(',').map((z) => z.trim().toUpperCase()).filter(Boolean))];
  function hangDlg(code) {
    const x = code ? hangOf(code) : null;
    const v = x ? Object.assign({}, x, { price: x.price ? String(x.price) : '', active: x.active ? 'Y' : 'N' }) : { code: '', name: '', pn: '', maker: '', serial: '', uom: null, group: null, acct: null, price: '', sap: '', legacy: '', eq: '', desc: '', active: 'Y' };
    catDlg({ title: x ? 'Chỉnh sửa hàng hóa' : 'Thêm mới hàng hóa', v,
      fields: [['code', 'Mã hàng', x ? 'lock' : 'text', true, { max: 40 }], ['name', 'Tên hàng', 'text', true, { max: 500 }], ['pn', 'Part number / Ký mã hiệu NSX', 'text', false, { max: 100 }], ['maker', 'Hãng sản xuất và xuất xứ', 'text', false, { max: 255 }],
        ['serial', 'Số serial', 'text', false, { max: 500, ph: 'Nhiều số cách nhau dấu phẩy' }], ['uom', 'Đơn vị tính', 'sel', true, { options: optL(uomNames(!!x).concat(x && !uomNames(true).includes(x.uom) ? [x.uom] : [])) }],
        ['group', 'Nhóm hàng', 'sel', true, { options: optL(Q.itemGroups) }], ['acct', 'Loại hạch toán', 'sel', false, { options: optL(Q.acctTypes) }], ['price', 'Đơn giá (VNĐ)', 'num', false, { max: 18, ph: 'Nhập đơn giá' }], ['sap', 'Mã vật tư SAP', 'text', false, { max: 40 }],
        ['legacy', 'Mã hệ thống cũ', 'text', false, { max: 40, ph: 'Mã hàng trên Tool Rà soát tồn kho' }], ['eq', 'Mã tương đương', 'text', false, { max: 500, ph: 'Nhiều mã cách nhau dấu phẩy' }],
        ['active', 'Trạng thái', 'sel', true, { options: ST_OPTS }], ['desc', 'Mô tả', 'area', false, { span: true }]],
      check: (val) => { const c = String(val.code || '').trim().toUpperCase(), e = {};
        if (!x && c && db().hang.some((h) => h.code === c)) e.code = `Mã hàng ${c} đã tồn tại.`;
        if (eqList(val.eq).includes(x ? x.code : c)) e.eq = 'Mã tương đương không được trùng mã hàng.';
        return e; },
      onSave: (val) => {
        const tx = (f) => String(val[f] || '').trim();
        const data = { name: val.name.trim(), pn: tx('pn'), maker: tx('maker'), serial: tx('serial'), uom: val.uom, group: val.group, acct: val.acct || '', legacy: tx('legacy'), eq: eqList(val.eq).join(', '), price: num0(val.price) || 0, sap: String(val.sap || '').trim(), desc: String(val.desc || '').trim(), active: val.active !== 'N' };
        if (x) Object.assign(x, data); else db().hang.push(Object.assign({ code: String(val.code).trim().toUpperCase(), created: now() }, data));
        save(); toast(`<b>Thành công</b><br>${x ? 'Cập nhật thành công!' : 'Thêm mới thành công!'}`); rerender();
      } });
  }
  /* ---------- Số dư tồn kho (SCR-QLTS-20, Q3 D-172): thêm / sửa / xoá số dư kho × mã hàng; phát sinh vẫn tự tính ---------- */
  const tonOf = (kho, mcode) => db().ton0.find((t) => t.kho === kho && t.mcode === mcode) || null;
  /* T119 Q5 (D-182), P-QLTS-18: số dư không được làm tồn âm. Mô phỏng lại tồn sổ sách theo ngày với số dư mới (phát sinh nhập / xuất của kho × mã hàng),
     và tồn thực tế tại kho hiện tại = sổ sách − đang cho mượn − giao trước chờ xuất kho. Ngày chốt ≤ hôm nay và ≤ ngày phát sinh sớm nhất. */
  const tonMoves = (kho, mcode) => { const r = stockRows().find((z) => z.kho === kho && z.mcode === mcode); return { r, mv: r ? r.mv.filter((m) => m.kind !== 'Số dư đầu kỳ') : [] }; };
  function tonDateErr(kho, mcode, d) {
    if (d > Q.today) return 'Ngày chốt số dư không được sau ngày hiện tại.';
    const first = tonMoves(kho, mcode).mv.map((m) => m.date).sort()[0];
    return first && d > first.slice(0, 10) ? `Ngày chốt số dư phải trước hoặc bằng ngày phát sinh đầu tiên (${dmy(first)}).` : '';
  }
  function tonNegErr(kho, mcode, qty) {
    const { r, mv } = tonMoves(kho, mcode);
    if (!r) return '';
    let bal = qty;
    for (const m of mv.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))) { bal += m.inQ - m.outQ; if (bal < 0) return `Số dư ${num(qty)} làm tồn sổ sách âm ngày ${dmy(m.date)} (${m.kind}${m.doc ? ' ' + m.doc : ''}).`; }
    const at = bal - r.lent - r.ltOut;
    return at < 0 ? `Số dư ${num(qty)} làm tồn thực tế tại kho âm (${num(at)}) do đang cho mượn ${num(r.lent)}, giao trước chờ xuất kho ${num(r.ltOut)}.` : '';
  }
  function tonDlg(key) {
    const [kho0, mcode0] = key ? key.split('|') : [], x = key ? tonOf(kho0, mcode0) : null, fixed = !!key;
    const v = { kho: kho0 || null, mcode: mcode0 || null, qty: x ? String(x.qty) : '', date: dmy(x ? x.date || '2026-09-01' : (kho0 && tonMoves(kho0, mcode0).mv.map((m) => m.date).sort()[0] || Q.today).slice(0, 10)), note: x ? x.note || '' : '', reason: '' };
    catDlg({ title: x ? 'Chỉnh sửa số dư tồn kho' : 'Thêm mới số dư tồn kho', v,
      fields: [['kho', 'Kho', fixed ? 'lock' : 'sel', true, { options: optL(khoNames()) }], ['mcode', 'Mã hàng', fixed ? 'lock' : 'sel', true, { options: items().map((i) => ({ value: i.mcode, label: `${i.mcode} — ${i.name}` })) }],
        ['qty', 'Số dư tồn sổ sách', 'num', true, { max: 15, ph: 'Nhập số lượng' }], ['date', 'Ngày chốt số dư', 'text', true, { max: 10, ph: 'DD/MM/YYYY' }],
        ...(x ? [['reason', 'Lý do điều chỉnh', 'area', true, { span: true, max: 500 }]] : []), ['note', 'Ghi chú', 'area', false, { span: true }]],
      check: (val) => { const e = {};
        if (!fixed && val.kho && val.mcode && tonOf(val.kho, val.mcode)) e.mcode = 'Mã hàng đã có số dư ở kho này — dùng Sửa số dư.';
        const d = val.date ? fromDmy(val.date) : '';
        if (val.date && !d) e.date = 'Ngày chốt số dư phải đúng định dạng DD/MM/YYYY.';
        else if (d) e.date = tonDateErr(val.kho, val.mcode, d);
        if (!e.date) delete e.date;
        const qty = num0(val.qty);
        if (!e.qty && qty >= 0 && val.kho && val.mcode) { const m = tonNegErr(val.kho, val.mcode, qty); if (m) e.qty = m; }
        return e; },
      onSave: (val) => {
        const h = hangOf(val.mcode) || {}, data = { qty: num0(val.qty) || 0, date: fromDmy(val.date), note: String(val.note || '').trim() };
        /* T119 Q5 (D-182): lưu lịch sử điều chỉnh số dư (người, lúc, giá trị cũ / mới, lý do). */
        const hist = { at: now(), by: pid(), oldQty: x ? x.qty : null, newQty: data.qty, oldDate: x ? x.date || '2026-09-01' : null, newDate: data.date, reason: x ? String(val.reason || '').trim() : 'Khai báo số dư' };
        if (x) { Object.assign(x, data); x.hist = (x.hist || []).concat(hist); }
        else { const r = stockRows().find((z) => z.kho === val.kho && z.mcode === val.mcode) || {}; db().ton0.push(Object.assign({ kho: val.kho, mcode: val.mcode, name: h.name || r.name || '', uom: h.uom || r.uom || '', hist: [hist] }, data)); }
        save(); toast(`<b>Thành công</b><br>${x ? 'Cập nhật số dư thành công!' : 'Thêm mới số dư thành công!'}`); rerender();
      } });
  }
  /* T125 K5 (khách 10/12 QLTS_Q_0024): Nhập Excel danh mục hàng hóa và số dư tồn kho đầu kỳ — khuôn Nhập dữ liệu dùng chung (file mẫu, kiểm lỗi từng dòng, Xác nhận nhập). */
  /* #633: thêm cột Part number / Ký mã hiệu NSX, Hãng sản xuất và xuất xứ, Số serial (sau Tên hàng). */
  const IMP_HANG = [['PK-ANT-0150', 'Anten panel 4G 2x2 MIMO', 'ODV-065R15E-G', 'CommScope — Trung Quốc', '', 'Cái', 'Phụ kiện', '3400000', '30001520', 'Anten panel thử nghiệm'],
    ['TB-DO-0207', 'Máy phân tích phổ Keysight N9020B', 'N9020B-526', 'Keysight Technologies — Malaysia', 'MY59441207', 'Bộ', 'Thiết bị', '', '', ''],
    ['PK-CAP-0090', 'Cáp quang single mode 2 lõi', '', '', '', 'Mét', 'Phụ kiện', 'abc', '', ''], ['VT-LK-5001', '', '', '', '', 'Thùng', 'Vật tư', '', '', '']];
  /* T127 (D-194): chèn Loại hạch toán sau Nhóm hàng; Mã hệ thống cũ, Mã tương đương sau Mã vật tư SAP. */
  const IMP_HANG_X = [['ZRD1 — Tài sản cố định', 'RSTK-000150', 'PK-ANT-0151'], ['ZRD1 — Tài sản cố định', 'RSTK-000207', ''], ['ZRD9', '', ''], ['', '', '']];
  IMP_HANG.forEach((r, i) => { const [a, l, q] = IMP_HANG_X[i]; r.splice(9, 0, l, q); r.splice(7, 0, a); });
  const IMP_TON = [['1100-LHL1', 'PK-RF-0107', '120', '01/12/2026', 'Số dư kiểm kê 30/11'], ['1100-HL01', 'PK-RF-0107', '5', '01/12/2026', ''], ['9999-XX', 'PK-RF-0105', '10', '01/12/2026', ''], ['1100-LHL1', 'PK-RF-0105', '-3', '1/13/2026', '']];
  function hangImport() {
    const cols = [['Mã hàng', 140], ['Tên hàng', 260], ['Part number / Ký mã hiệu NSX', 200], ['Hãng sản xuất và xuất xứ', 220], ['Số serial', 160], ['Đơn vị tính', 110], ['Nhóm hàng', 160], ['Loại hạch toán', 200], ['Đơn giá (VNĐ)', 140], ['Mã vật tư SAP', 140], ['Mã hệ thống cũ', 140], ['Mã tương đương', 180], ['Mô tả', 220]];
    window.SxChung.importDlg({ entity: 'danh mục hàng hóa', tpl: 'mau-nhap-danh-muc-hang-hoa.xlsx', file: 'danh-muc-hang-hoa.xlsx', unit: 'mã hàng', cols,
      rows: () => { const seen = new Set(); return IMP_HANG.map((c) => { const [code, name, , , , uom, group, acct, price, , , eq] = c, errs = [], cd = String(code).trim().toUpperCase();
        if (!cd) errs.push('Thiếu Mã hàng.'); else if (hangOf(cd) || seen.has(cd)) errs.push('Mã hàng đã có trong danh mục.');
        if (!String(name).trim()) errs.push('Thiếu Tên hàng.');
        if (!uomNames().includes(uom)) errs.push('Đơn vị tính không có trong danh mục.');
        if (!Q.itemGroups.includes(group)) errs.push('Nhóm hàng không có trong danh mục.');
        if (String(acct).trim() && !Q.acctTypes.includes(String(acct).trim())) errs.push('Loại hạch toán không có trong danh mục.');
        if (eqList(eq).includes(cd)) errs.push('Mã tương đương không được trùng mã hàng.');
        if (String(price).trim() && !/^\d+$/.test(String(price).trim())) errs.push('Đơn giá phải là số không âm.');
        seen.add(cd); return { errs, cells: c, data: c }; }); },
      commit: (ok) => { ok.forEach(({ data: [code, name, pn, maker, serial, uom, group, acct, price, sap, legacy, eq, desc] }) => db().hang.push({ code: String(code).trim().toUpperCase(), name: String(name).trim(), pn, maker, serial, uom, group, acct: String(acct).trim(), price: num0(price) || 0, sap, legacy, eq: eqList(eq).join(', '), desc, active: true, created: now() })); save(); return ok.length; } });
  }
  function tonImport() {
    const cols = [['Mã Sloc', 120], ['Mã hàng', 140], ['Số dư tồn sổ sách', 140], ['Ngày chốt số dư', 130], ['Ghi chú', 220]];
    window.SxChung.importDlg({ entity: 'số dư tồn kho', tpl: 'mau-nhap-so-du-ton-kho.xlsx', file: 'so-du-ton-kho.xlsx', unit: 'số dư', cols,
      rows: () => { const seen = new Set(); return IMP_TON.map((c) => { const [sloc, mcode, qty, date] = c, errs = [], kho = khoBySloc(String(sloc).trim()), h = hangOf(String(mcode).trim()), d = fromDmy(date);
        if (!kho) errs.push('Mã Sloc không có trong danh mục kho.');
        if (!h || !h.active) errs.push('Mã hàng không có trong danh mục hàng hóa (đang hoạt động).');
        if (!/^\d+$/.test(String(qty).trim())) errs.push('Số dư phải là số không âm.');
        if (!d) errs.push('Ngày chốt số dư phải đúng định dạng DD/MM/YYYY.');
        if (kho && h && (tonOf(kho, h.code) || seen.has(kho + h.code))) errs.push('Mã hàng đã có số dư ở kho này — dùng Sửa số dư.');
        else if (!errs.length && d && tonDateErr(kho, h.code, d)) errs.push(tonDateErr(kho, h.code, d));
        if (kho && h) seen.add(kho + h.code);
        return { errs, cells: c, data: { kho, h, qty: num0(qty), date: d, note: String(c[4] || '').trim() } }; }); },
      commit: (ok) => { ok.forEach(({ data: z }) => db().ton0.push({ kho: z.kho, mcode: z.h.code, name: z.h.name, uom: z.h.uom, qty: z.qty, date: z.date, note: z.note,
        hist: [{ at: now(), by: pid(), oldQty: null, newQty: z.qty, oldDate: null, newDate: z.date, reason: 'Nhập Excel số dư' }] })); save(); return ok.length; } });
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-qlts-himp]')) hangImport();
    else if (e.target.closest('[data-qlts-timp]')) tonImport();
  });
  /* Nút sửa / xoá nằm trong dòng có data-go: chặn mở chi tiết (pha capture). */
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-qlts-hadd],[data-qlts-hedit],[data-qlts-hdel],[data-qlts-tadd],[data-qlts-tadd2],[data-qlts-tedit],[data-qlts-tdel]');
    if (!t) return;
    e.stopImmediatePropagation(); e.stopPropagation();
    const d = t.dataset;
    if ('qltsHadd' in d) return hangDlg(null);
    if (d.qltsHedit) return hangDlg(d.qltsHedit);
    if (d.qltsHdel) { const x = hangOf(d.qltsHdel);
      if (hangUsed(x.code)) { toast(`Mã hàng ${esc(x.code)} đã có ở phiếu hoặc số dư tồn, không xoá được. Chuyển trạng thái Ngừng hoạt động nếu không dùng nữa.`, 'warn'); return; }
      return delCat('Xóa hàng hóa', `hàng hóa ${x.name} - ${x.code}`, x.name, () => { db().hang = db().hang.filter((y) => y !== x); }); }
    if ('qltsTadd' in d) return tonDlg(null);
    if (d.qltsTedit) return tonDlg(d.qltsTedit);
    if (d.qltsTadd2) return tonDlg(d.qltsTadd2); // dòng tồn chỉ có phát sinh (chưa có số dư): tạo số dư cho đúng kho × mã hàng
    if (d.qltsTdel) { const [kho, mcode] = d.qltsTdel.split('|'), x = tonOf(kho, mcode), r = stockRows().find((z) => z.kho === kho && z.mcode === mcode);
      if (r && (r.mv.length > 1 || r.lent)) { toast('Mã hàng đã có phát sinh nhập, xuất hoặc cho mượn ở kho này, không xoá được số dư. Dùng Sửa số dư để điều chỉnh.', 'warn'); return; }
      return delCat('Xóa số dư tồn kho', `số dư ${mcode} tại ${kho}`, mcode, () => { db().ton0 = db().ton0.filter((y) => y !== x); if (/^#\/qlts\/ton-kho\/./.test(location.hash)) location.hash = '#/qlts/ton-kho'; }); }
  }, true);

  /* =====================================================================
     Quản lý tồn kho (review 02/12 Phong BA #342) — tồn theo kho × mã hàng, thẻ kho (GIẢ LẬP P-QLTS-10)
     ===================================================================== */
  function stockRows() {
    const M = new Map();
    const get = (kho, mcode, name, uom) => { const key = `${kho}|${mcode}`; if (!M.has(key)) M.set(key, { code: mcode, kho, mcode, name, uom, open: 0, inQ: 0, outQ: 0, lent: 0, ltIn: 0, ltOut: 0, noIn: 0, noOut: 0, mv: [] }); return M.get(key); };
    db().ton0.forEach((t) => { const r = get(t.kho, t.mcode, t.name, t.uom); r.open += t.qty; r.has0 = true; r.mv.push({ date: t.date || '2026-09-01', kind: 'Số dư đầu kỳ', doc: '', href: '', note: t.note || 'Số dư đầu kỳ', inQ: t.qty, outQ: 0, lend: 0 }); });
    db().po.forEach((x) => {
      x.gr.forEach((g) => g.lines.forEach((y) => { const l = x.lines.find((z) => z.id === y.line); if (!l || !l.mcode || !y.qty) return;
        const r = get(x.kho, l.mcode, l.name, l.uom); r.inQ += y.qty; r.mv.push({ date: g.date, kind: 'Nhập kho', doc: g.code, href: '', note: `Đơn hàng ${poNo(x)} · ${nccOf(x)}`, inQ: y.qty, outQ: 0, lend: 0 }); }));
    });
    db().mt.forEach((x) => {
      x.tx.forEach((y) => { const l = x.lines.find((z) => z.id === y.line); if (!l || !l.mcode) return; const r = get(lineKho(x, l), l.mcode, l.name, l.uom);
        if (y.type === 'GIAO') r.mv.push({ date: y.date, kind: 'Giao hàng cho mượn', doc: x.code, href: mtHref(x), note: x.unit, inQ: 0, outQ: 0, lend: y.qty });
        if (y.type === 'TRA') r.mv.push({ date: y.date, kind: 'Nhận trả hàng mượn', doc: x.code, href: mtHref(x), note: x.unit, inQ: 0, outQ: 0, lend: -y.qty });
        if (y.type === 'XK') { r.outQ += y.qty; r.mv.push({ date: y.date, kind: 'Xuất kho hàng mượn', doc: y.pxk || x.code, href: mtHref(x), note: `${x.code} · ${x.unit}`, inQ: 0, outQ: y.qty, lend: -y.qty }); }
        if (y.type === 'HM') { r.outQ += y.qty; r.mv.push({ date: y.date, kind: 'Ghi giảm hàng mượn hỏng / mất', doc: y.bbno || x.code, href: mtHref(x), note: `${x.code} · ${x.unit}`, inQ: 0, outQ: y.qty, lend: -y.qty }); } });
      if (!x.closed) mtLines(x).forEach((l) => { if (l.mcode && l.owe > 0) get(lineKho(x, l), l.mcode, l.name, l.uom).lent += l.owe; });
    });
    /* P-QLTS-18 (người dùng 09/12): không cho tồn âm. Lấy hàng trước — giao cho đơn vị không đổi tồn; nhập kho / xuất kho ghi thẻ kho theo số lượng từng lần (x.mv),
       xuất không vượt số đã nhập. Cột theo dõi riêng: Giao trước chờ nhập kho = đã giao − đã nhập kho (ngoài sổ); Giao trước chờ xuất kho = đã nhập, đã giao nhưng chưa xuất kho
       (trong sổ nhưng hàng không còn ở kho → trừ Tồn thực tế tại kho). Dòng không có mã hàng không tính tồn. */
    db().lt.forEach((x) => {
      (x.mv || []).forEach((y) => { const l = x.lines.find((z) => z.id === y.line); if (!l || !l.mcode || !y.kho || !y.qty) return; const r = get(y.kho, l.mcode, l.name, l.uom);
        if (y.type === 'NK') { r.inQ += y.qty; r.mv.push({ date: y.date, kind: 'Nhập kho hàng lấy trước', doc: x.code, href: ltHref(x), note: `${x.unit}${y.note ? ' · ' + y.note : ''}`, inQ: y.qty, outQ: 0, lend: 0 }); }
        if (y.type === 'XK') { r.outQ += y.qty; r.mv.push({ date: y.date, kind: 'Xuất kho hàng lấy trước', doc: x.code, href: ltHref(x), note: `${x.unit}${y.note ? ' · ' + y.note : ''}`, inQ: 0, outQ: y.qty, lend: 0 }); } });
      if (!x.closed && approved(x)) ltLines(x).forEach((l) => { const kho = ltKho(x, l); if (!l.mcode || !kho) return;
        const cn = Math.max(0, l.giao - l.nk), cx = Math.max(0, Math.min(l.giao, l.nk) - l.xk);
        if (cn || cx) { const r = get(kho, l.mcode, l.name, l.uom); r.ltIn += cn; r.ltOut += cx; } });
    });
    /* Nợ hàng NXK: lần giao bổ sung vào kho (Đơn vị nhận là kho) cộng tồn — Nhập kho hàng nợ; lần giao từ kho (Đơn vị giao là kho) trừ tồn — Xuất kho hàng nợ (chặn vượt tồn ở hộp thoại).
       SL đã giao ban đầu đã nằm trong phiếu NXK trên SAP, không ghi lại. Số còn nợ theo dõi ở cột Nợ chờ nhập / Nợ chờ xuất. */
    db().nh.forEach((x) => {
      const inK = x.kind === 'NHAP', side = (l) => (inK ? l.to : l.from);
      x.tx.forEach((y) => { const l = x.lines.find((z) => z.id === y.line); if (!l || !l.mcode || !isKhoName(side(l))) return; const r = get(side(l), l.mcode, l.name, l.uom);
        if (inK) { r.inQ += y.qty; r.mv.push({ date: y.date, kind: 'Nhập kho hàng nợ', doc: x.slip, href: nhHref(x), note: `${x.code} · ${l.from}`, inQ: y.qty, outQ: 0, lend: 0 }); }
        else { r.outQ += y.qty; r.mv.push({ date: y.date, kind: 'Xuất kho hàng nợ', doc: x.slip, href: nhHref(x), note: `${x.code} · ${l.to}`, inQ: 0, outQ: y.qty, lend: 0 }); } });
      nhLines(x).forEach((l) => { if (l.owe > 0 && l.mcode && isKhoName(side(l))) get(side(l), l.mcode, l.name, l.uom)[inK ? 'noIn' : 'noOut'] += l.owe; });
    });
    return [...M.values()].map((r) => Object.assign(r, { book: r.open + r.inQ - r.outQ, atKho: r.open + r.inQ - r.outQ - r.lent - r.ltOut, last: r.mv.map((m) => m.date).sort().pop() || '', price: priceOf(r.mcode) }));
  }
  const tonHref = (r) => 'qlts/ton-kho/' + encodeURIComponent(`${r.kho}|${r.mcode}`);
  const STOCK_COLS = [['Thao tác', 100, 'c'], ['Kho', 230], ['Mã hàng', 130], ['Tên hàng', 260], ['ĐVT', 80], ['Tồn sổ sách', 110, 'r'], ['Đang cho mượn', 120, 'r'], ['Giao trước chờ xuất kho', 170, 'r'], ['Tồn thực tế tại kho', 150, 'r'],
    ['Giao trước chờ nhập kho', 170, 'r'], ['Nợ chờ nhập', 120, 'r'], ['Nợ chờ xuất', 120, 'r'], ['Đơn giá (VNĐ)', 150, 'r'], ['Giá trị tồn (VNĐ)', 170, 'r'], ['Phát sinh gần nhất', 140]];
  /* #495 / Q3: sửa số dư (chưa có số dư thì tạo), xoá số dư khi chưa phát sinh. */
  const tonActs = (r) => (isStore() ? ibtn('edit', 'Sửa số dư', `data-qlts-${r.has0 ? 'tedit' : 'tadd2'}="${esc(r.kho + '|' + r.mcode)}"`) + (r.has0 ? ibtn('del', 'Xoá số dư', `data-qlts-tdel="${esc(r.kho + '|' + r.mcode)}"`) : '') : '');
  const stockCells = (r) => `<td class="c"><div class="acts">${tonActs(r)}</div></td><td>${K().clamp(r.kho)}</td><td><a class="link" data-go="${tonHref(r)}">${esc(r.mcode)}</a></td><td>${K().clamp(r.name)}</td><td>${esc(r.uom)}</td><td class="r num">${num(r.book)}</td>
    <td class="r num">${r.lent ? `<b>${num(r.lent)}</b>` : 0}</td><td class="r num">${num(r.ltOut)}</td><td class="r num">${num(r.atKho)}</td>
    <td class="r num">${num(r.ltIn)}</td><td class="r num">${num(r.noIn)}</td><td class="r num">${num(r.noOut)}</td>
    <td class="r num">${r.price ? money(r.price) : dash}</td><td class="r num">${r.price ? money(r.price * r.book) : dash}</td><td class="num">${r.last ? esc(dmy(r.last)) : dash}</td>`;
  const stockTable = (rows, withKho) => K().table(withKho ? STOCK_COLS : STOCK_COLS.slice(2), rows, (r) => (withKho ? stockCells(r) : stockCells(r).replace(/^<td class="c">.*?<\/td><td>.*?<\/td>/, '')));
  function tonList() {
    const k = K(), all = stockRows();
    const info = { scr: 'SCR-QLTS-20', name: 'Quản lý tồn kho', uc: 'Review 02/12 Phong BA #342 (thêm Module Quản lý tồn kho); BBLV 01/12 mục 3 (tool rà soát tồn kho của VHT)',
      notes: ['Tồn theo từng <b>kho × mã hàng</b>: <b>Tồn sổ sách</b> = số dư đầu kỳ + nhập kho − xuất kho; <b>Đang cho mượn</b> = số đã giao theo phiếu mượn chưa trả; <b>Tồn thực tế tại kho</b> = sổ sách − đang cho mượn − giao trước chờ xuất kho.',
        'P-QLTS-18 (review 08/12 #577, #578): <b>không cho tồn âm</b>, giữ truy vết và khớp SAP. Hàng lấy trước, hàng nợ theo dõi ở <b>cột riêng</b>: <b>Giao trước chờ nhập kho</b> (đã giao cho đơn vị, chưa nhập kho — chưa vào sổ), <b>Giao trước chờ xuất kho</b> (đã nhập kho nhưng hàng đã giao đơn vị, chờ xuất kho), <b>Nợ chờ nhập</b> / <b>Nợ chờ xuất</b> (số còn nợ của giao dịch nợ hàng NXK tại kho). Tồn chỉ tăng khi nhập kho, giảm khi xuất kho theo số lượng từng lần; mượn trả và nợ hàng xuất kho chặn vượt tồn. Review 07/12: bỏ cột Đang về theo PO (bỏ chuỗi PO, P-QLTS-09); hàng ký gửi không tính vào tồn (P-QLTS-17).',
        'Bấm mã hàng mở <b>thẻ kho</b> (từng phát sinh nhập, xuất, cho mượn, nhận trả). Dòng hàng không có mã hàng hoá không tính vào tồn.',
        'Review 04/12 #495 (Q3 D-172): <b>Thêm mới / Sửa / Xoá số dư</b> — một số dư = kho × mã hàng (tồn sổ sách đầu kỳ nhập tay, ngày chốt, ghi chú). Nhập kho, giao / trả / xuất kho vẫn tự tính trên số dư; Đang cho mượn, Tồn thực tế tại kho không sửa tay. Xoá số dư chỉ khi mã hàng chưa có phát sinh ở kho đó.',
        'T119 Q5 (D-182): sửa số dư bắt buộc <b>Lý do điều chỉnh</b>, lưu lịch sử (xem ở Thẻ kho); bị chặn khi số dư mới làm tồn sổ sách âm ở bất kỳ ngày nào hoặc làm tồn thực tế tại kho âm. Ngày chốt không sau hôm nay và không sau ngày phát sinh đầu tiên.',
        'GIẢ LẬP P-QLTS-10: chưa tích hợp SAP nên số dư nhập tay; thật: đồng bộ tồn SAP MM (khoá sửa tay), phân hệ chỉ cộng phần cho mượn, lấy hàng trước. Đối chiếu tool rà soát tồn kho VHT gửi (BBLV 01/12 mục 3).'],
      q: ['P-QLTS-10', 'P-QLTS-15', 'P-QLTS-18'], src: 'task-management + ecat common-catalog (hộp thoại Thêm mới / Chỉnh sửa) · Xuất Excel listPage' };
    return k.listPage({
      id: 'qton', exp: 'Ton kho', title: 'Quản lý tồn kho', ph: 'Tìm kiếm theo mã, tên hàng hoá', info,
      right: isStore() ? `<button type="button" class="vbtn secondary" data-qlts-timp>${icon('upload')} Nhập Excel</button><button type="button" class="vbtn primary" data-qlts-tadd>${icon('add')} Thêm mới</button>` : '',
      top: kpi([['Mã hàng còn tồn', all.filter((r) => r.book > 0).length], ['Mã hàng đang cho mượn', all.filter((r) => r.lent > 0).length], ['Mã hàng giao trước chờ nhập / xuất kho', all.filter((r) => r.ltIn > 0 || r.ltOut > 0).length],
        ['Tổng giá trị tồn (VNĐ)', sum(all, (r) => Math.max(0, r.book) * r.price)]]),
      rows: () => all.slice().sort((a, b) => (a.kho + a.mcode < b.kho + b.mcode ? -1 : 1)),
      kwText: (r) => `${r.mcode} ${r.name}`,
      empty: () => ({ kho: null, lent: null, zero: null }),
      match: (r, f) => (!f.kho || r.kho === f.kho) && (!f.lent || (f.lent === 'Y') === r.lent > 0) && (!f.zero || (f.zero === 'Y') === (r.book <= 0)),
      adv: (txt, sel) => `${sel('kho', 'Kho', { options: optL(khoNames(true)) })}${sel('lent', 'Đang cho mượn', { searchable: false, options: [{ value: 'Y', label: 'Có' }, { value: 'N', label: 'Không' }] })}${sel('zero', 'Hết tồn', { searchable: false, options: [{ value: 'Y', label: 'Hết tồn' }, { value: 'N', label: 'Còn tồn' }] })}`,
      cols: STOCK_COLS, href: tonHref, cell: stockCells,
    });
  }
  function tonDetail(key) {
    const k = K(), [kho, mcode] = key.split('|'), r = stockRows().find((z) => z.kho === kho && z.mcode === mcode);
    if (!r) return `<div class="pg">${head({ title: 'Thẻ kho', back: 'qlts/ton-kho', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy mã hàng trong kho.')}</div>`;
    const info = { scr: 'SCR-QLTS-21', name: 'Thẻ kho', uc: 'Review 02/12 Phong BA #342', notes: ['Phát sinh theo ngày: số dư đầu kỳ, nhập kho, giao cho mượn / nhận trả (không đổi tồn sổ sách), xuất kho. Tồn sổ sách cộng dồn sau từng phát sinh.', 'P-QLTS-18: nhập / xuất kho hàng lấy trước và hàng nợ ghi theo <b>số lượng từng lần</b> (chứng từ = mã phiếu lấy hàng trước / mã phiếu NXK). Giao hàng lấy trước cho đơn vị không phải phát sinh thẻ kho — theo dõi ở Giao trước chờ nhập / xuất kho.'], q: ['P-QLTS-10', 'P-QLTS-18'], src: 'task-create (mode detail)' };
    let bal = 0;
    const mv = r.mv.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).map((m) => { bal += m.inQ - m.outQ; return Object.assign({ bal }, m); }).reverse();
    const right = isStore() ? `<button type="button" class="vbtn secondary" data-qlts-${r.has0 ? 'tedit' : 'tadd2'}="${esc(key)}">Sửa số dư</button>${r.has0 ? `<button type="button" class="vbtn secondary red" data-qlts-tdel="${esc(key)}">Xoá số dư</button>` : ''}` : '';
    return `<div class="pg">${head({ title: 'Thẻ kho', back: 'qlts/ton-kho', lg: true, info, right })}
      ${k.card('Thông tin chung', `<div class="ginfo c3">${k.kv('Kho', esc(r.kho))}${k.kv('Mã hàng', esc(r.mcode))}${k.kv('Tên hàng', esc(r.name))}${k.kv('Đơn vị tính', esc(r.uom))}${k.kv('Tồn sổ sách', num(r.book))}
        ${k.kv('Đang cho mượn', num(r.lent))}${k.kv('Giao trước chờ xuất kho', num(r.ltOut))}${k.kv('Tồn thực tế tại kho', num(r.atKho))}
        ${k.kv('Giao trước chờ nhập kho', num(r.ltIn))}${k.kv('Nợ chờ nhập', num(r.noIn))}${k.kv('Nợ chờ xuất', num(r.noOut))}${k.kv('Phát sinh gần nhất', r.last ? esc(dmy(r.last)) : null)}
        ${k.kv('Đơn giá (VNĐ)', r.price ? money(r.price) : null)}${k.kv('Giá trị tồn (VNĐ)', r.price ? money(r.price * r.book) : null)}</div>`)}
      ${cardX('Phát sinh', xlsBtn(`The-kho-${r.mcode}.xlsx`), k.table([['Ngày', 110], ['Loại phát sinh', 180], ['Chứng từ', 150], ['Diễn giải', 300], ['Nhập', 90, 'r'], ['Xuất', 90, 'r'], ['Cho mượn / nhận trả', 160, 'r'], ['Tồn sổ sách', 120, 'r']], mv,
    (m) => `<td class="num">${esc(dmy(m.date))}</td><td>${esc(m.kind)}</td><td>${m.doc ? (m.href ? `<a class="link" data-go="${m.href}">${esc(m.doc)}</a>` : esc(m.doc)) : dash}</td><td>${k.clamp(m.note)}</td>
      <td class="r num">${m.inQ ? num(m.inQ) : dash}</td><td class="r num">${m.outQ ? num(m.outQ) : dash}</td><td class="r num">${m.lend ? (m.lend > 0 ? '+' : '−') + num(Math.abs(m.lend)) : dash}</td><td class="r num">${num(m.bal)}</td>`))}
      ${r.has0 ? k.card('Lịch sử điều chỉnh số dư', k.table([['Thời điểm', 150], ['Người thực hiện', 200], ['Số dư cũ', 110, 'r'], ['Số dư mới', 110, 'r'], ['Ngày chốt cũ', 120], ['Ngày chốt mới', 120], ['Lý do', 300]],
    ((tonOf(kho, mcode) || {}).hist || []).slice().reverse(),
    (h) => `<td class="num">${esc(dmy(h.at))}</td><td>${esc(pName(h.by))}</td><td class="r num">${h.oldQty == null ? dash : num(h.oldQty)}</td><td class="r num">${num(h.newQty)}</td>
      <td class="num">${h.oldDate ? esc(dmy(h.oldDate)) : dash}</td><td class="num">${esc(dmy(h.newDate))}</td><td>${k.clamp(h.reason)}</td>`)) : ''}</div>`;
  }

  /* =====================================================================
     F04 — Báo cáo công nợ (SCR14–16): theo dòng hàng, drill-down về phiếu, Xuất Excel theo bộ lọc
     ===================================================================== */
  const RPT = { mt: true, mtu: true, lt: true, nh: true }; // RP-BR06: mặc định chỉ dòng còn công nợ
  const onlyBox = (key, label) => `<label class="vcheck" style="display:inline-flex;gap:8px;align-items:center;margin:0 0 12px"><input type="checkbox" data-qlts-only="${key}" ${RPT[key] ? 'checked' : ''}> ${esc(label)}</label>`;
  document.addEventListener('change', (e) => { const c = e.target.closest && e.target.closest('[data-qlts-only]'); if (c) { RPT[c.dataset.qltsOnly] = c.checked; rerender(); } });
  const kpi = (parts) => `<p class="cap" data-qlts-kpi style="margin:-8px 0 12px">${parts.map(([l, v]) => `${esc(l)}: <b>${num(v)}</b>`).join(' · ')}</p>`;
  /* Review 07/12 #530–532: hai tab — Tổng hợp theo đơn vị (mặc định) và Chi tiết theo hàng hóa (Trạng thái phiếu cột đầu, bỏ Kho). Bấm đơn vị → tab chi tiết lọc theo đơn vị. */
  const RMT_ALL = 'tat-ca';
  function rmtRows() {
    return mtAll().flatMap((x) => mtLines(x).filter((l) => l.giao > 0).map((l) => {
      const tx = x.tx.filter((y) => y.line === l.id), g1 = tx.filter((y) => y.type === 'GIAO').map((y) => y.date).sort()[0] || '',
        back = tx.filter((y) => y.type !== 'GIAO').map((y) => y.date).sort().pop() || '', owe = x.closed ? 0 : l.owe;
      return { x, l, owe, g1, back, age: g1 ? days(g1, owe > 0 ? Q.today : back || Q.today) : 0, over: mtOver(x) && l.owe > 0, val: owe * (num0(l.price) || priceOf(l.mcode) || 0) };
    }));
  }
  const rmtTabs = (on) => `<nav class="tabs dx-tabs" role="tablist" data-qlts-rmttabs>${[['unit', 'Tổng hợp theo đơn vị', 'qlts/bao-cao/muon-tra'], ['item', 'Chi tiết theo hàng hóa', 'qlts/bao-cao/muon-tra/' + RMT_ALL]]
    .map(([k2, label, go]) => `<button type="button" class="tab ${on === k2 ? 'on' : ''}" role="tab" aria-selected="${on === k2}" data-go="${go}">${label}</button>`).join('')}</nav>`;
  const rmtInfo = { scr: 'SCR-QLTS-14', name: 'Công nợ mượn trả', uc: 'Blueprint F04 SCR14; RP-BR01…12; BBLV 01/12 §2.2 Output; review 07/12 #530–532',
    notes: ['Review 07/12: hai tab — <b>Tổng hợp theo đơn vị</b> (mặc định: số phiếu, số dòng, giá trị còn nợ, lần trả gần nhất, nợ lâu nhất, phiếu quá hạn — bấm đơn vị xem chi tiết của đơn vị) và <b>Chi tiết theo hàng hóa</b> (Trạng thái phiếu là cột đầu, bỏ cột / bộ lọc Kho).',
      'Công nợ phát sinh khi đã giao hàng và chưa trả hết số đã giao (RP-BR03). Mặc định chỉ hiện dòng còn nợ (RP-BR06); bỏ chọn để tra cả phiếu đã hoàn tất (RP-BR07). Không cộng số lượng khác đơn vị tính (RP-BR10) — tổng hợp đếm phiếu, dòng và quy giá trị theo đơn giá.',
      'Số ngày nợ = từ lần giao đầu tiên tới hôm nay (dòng còn nợ) hoặc tới ngày trả cuối. Bấm mã phiếu mở chi tiết (RP-BR09); Xuất Excel theo bộ lọc hiện tại (RP-BR08).',
      'Khách 10/12 (T125 K1): không có đóng thủ công nên bỏ cột SL hỏng / mất, Hình thức đóng (RP-BR11 của T124) — SL đã giao = SL trả vật lý + SL lập phiếu xuất + SL còn nợ.'],
    q: ['P-QLTS-01'], src: 'task-management (danh sách chỉ xem) + app-tabs · Xuất Excel listPage' };
  function rpMt(unit) {
    const k = K(), rows = rmtRows(), open = rows.filter((r) => r.owe > 0);
    if (!unit) {
      const U = new Map();
      rows.forEach((r) => { const u = r.x.unit; if (!U.has(u)) U.set(u, { code: u, unit: u, docs: new Set(), lines: 0, val: 0, back: '', age: 0, over: new Set() }); const g = U.get(u);
        if (r.back > g.back) g.back = r.back;
        if (r.owe > 0) { g.docs.add(r.x.code); g.lines++; g.val += r.val; g.age = Math.max(g.age, r.age); }
        if (r.over) g.over.add(r.x.code); });
      const units = [...U.values()];
      return k.listPage({
        id: 'qrmtu', exp: 'Cong no muon tra theo don vi', title: 'Công nợ mượn trả', ph: 'Tìm kiếm theo đơn vị', info: rmtInfo,
        top: rmtTabs('unit') + kpi([['Đơn vị còn nợ', units.filter((g) => g.lines > 0).length], ['Phiếu còn công nợ', new Set(open.map((r) => r.x.code)).size], ['Phiếu quá hạn', new Set(rows.filter((r) => r.over).map((r) => r.x.code)).size]]) + onlyBox('mtu', 'Chỉ hiện đơn vị còn công nợ'),
        rows: () => units.filter((g) => !RPT.mtu || g.lines > 0).sort((a, b) => b.val - a.val || (a.unit < b.unit ? -1 : 1)),
        kwText: (g) => g.unit, empty: () => ({ over: null }),
        match: (g, f) => !f.over || (f.over === 'Y') === g.over.size > 0,
        adv: (txt, sel) => sel('over', 'Tình trạng quá hạn', { searchable: false, options: [{ value: 'Y', label: 'Có phiếu quá hạn' }, { value: 'N', label: 'Không có phiếu quá hạn' }] }),
        cols: [['Đơn vị', 300], ['Phiếu còn nợ', 120, 'r'], ['Dòng hàng còn nợ', 140, 'r'], ['Giá trị còn nợ (VNĐ)', 180, 'r'], ['Lần trả gần nhất', 140], ['Nợ lâu nhất (ngày)', 150, 'r'], ['Phiếu quá hạn', 120, 'r']],
        href: (g) => 'qlts/bao-cao/muon-tra/' + encodeURIComponent(g.unit),
        cell: (g) => `<td><a class="link" data-go="qlts/bao-cao/muon-tra/${encodeURIComponent(g.unit)}">${esc(g.unit)}</a></td><td class="r num">${g.docs.size}</td><td class="r num">${g.lines}</td>
          <td class="r num">${g.val ? money(g.val) : 0}</td><td class="num">${g.back ? esc(dmy(g.back)) : dash}</td><td class="r num">${g.lines ? g.age : dash}</td><td class="r num">${g.over.size ? `<span class="t-err">${g.over.size}</span>` : 0}</td>`,
      });
    }
    const one = unit !== RMT_ALL ? unit : '';
    const chip = one ? `<p class="cap" data-qlts-rmtunit style="margin:0 0 12px">Đơn vị: <b>${esc(one)}</b> · <a class="link" data-go="qlts/bao-cao/muon-tra/${RMT_ALL}">Xem tất cả đơn vị</a></p>` : '';
    const mine = rows.filter((r) => !one || r.x.unit === one), mineOpen = mine.filter((r) => r.owe > 0);
    return k.listPage({
      id: 'qrmt', exp: 'Doi chieu cong no muon tra', title: 'Công nợ mượn trả', ph: 'Tìm kiếm theo mã phiếu, tên hàng, đơn vị', info: rmtInfo,
      top: rmtTabs('item') + chip + kpi([['Phiếu còn công nợ', new Set(mineOpen.map((r) => r.x.code)).size], ['Dòng hàng còn nợ', mineOpen.length], ['Phiếu quá hạn', new Set(mine.filter((r) => r.over).map((r) => r.x.code)).size]]) + onlyBox('mt', 'Chỉ hiện dòng còn công nợ'),
      rows: () => mine.filter((r) => !RPT.mt || r.owe > 0),
      kwText: (r) => `${r.x.code} ${r.l.mcode} ${r.l.name} ${r.x.unit} ${pName(r.x.receiver)}`,
      empty: () => ({ unit: null, st: [], over: null }),
      match: (r, f) => (!f.unit || r.x.unit === f.unit) && k.inSet(f.st, mtStKey(r.x)) && (!f.over || (f.over === 'Y') === r.over),
      adv: (txt, sel) => `${sel('unit', 'Đơn vị', { options: optL(unitsOf(db().mt)) })}
        ${sel('st', 'Trạng thái phiếu', { multi: true, searchable: false, options: Object.entries(MT_ST).map(([value, [label]]) => ({ value, label })) })}
        ${sel('over', 'Tình trạng quá hạn', { searchable: false, options: [{ value: 'Y', label: 'Quá hạn' }, { value: 'N', label: 'Chưa quá hạn' }] })}`,
      cols: [['Trạng thái phiếu', 130, 'c'], ['Mã phiếu', 120], ['Người nhận quản lý tài sản', 200], ['Đơn vị', 200], ['Ngày giao', 110], ['Hạn trả', 110], ['Mã hàng', 120], ['Tên hàng', 240], ['ĐVT', 70], ['SL yêu cầu', 100, 'r'], ['SL đã giao', 100, 'r'],
        ['SL trả vật lý', 110, 'r'], ['SL lập phiếu xuất', 140, 'r'], ['SL còn nợ', 100, 'r'], ['Ngày trả gần nhất', 140], ['Số ngày nợ', 110, 'r'], ['Số ngày quá hạn', 130, 'r']],
      href: (r) => mtHref(r.x),
      cell: (r) => `<td class="c">${mtBadge(r.x)}</td><td><a class="link" data-go="${mtHref(r.x)}">${esc(r.x.code)}</a></td><td>${k.clamp(pName(r.x.receiver))}</td><td>${k.clamp(r.x.unit)}</td>
        <td class="num">${r.g1 ? esc(dmy(r.g1)) : dash}</td><td class="num${r.over ? ' due-over' : ''}">${esc(dmy(r.x.due))}</td>
        <td>${r.l.mcode ? esc(r.l.mcode) : dash}</td><td>${k.clamp(r.l.name)}</td><td>${esc(r.l.uom)}</td><td class="r num">${num(r.l.cap)}</td><td class="r num">${num(r.l.giao)}</td><td class="r num">${num(r.l.tra)}</td>
        <td class="r num">${num(r.l.xk)}</td><td class="r num">${r.owe > 0 ? `<b>${num(r.owe)}</b>` : 0}</td><td class="num">${r.back ? esc(dmy(r.back)) : dash}</td><td class="r num">${r.age}</td><td class="r num">${r.over ? days(r.x.due, Q.today) : dash}</td>`,
    });
  }
  function rpLt() {
    const k = K();
    /* SRS 58 (T124 B0): chỉ phiếu đã duyệt — phiếu Dự thảo / Chờ duyệt / Từ chối chưa lấy hàng nên chưa phát sinh công nợ. */
    const rows = ltAll().filter((x) => approved(x) && !isCancel(x)).flatMap((x) => ltLines(x).map((l) => ({ x, l, age: days(x.created.slice(0, 10), l.outAt || Q.today) })));
    const open = rows.filter((r) => !r.l.outAt);
    const info = { scr: 'SCR-QLTS-15', name: 'Công nợ lấy hàng trước', uc: 'Blueprint F04 SCR15; RP-BR04; BBLV 01/12 §2.3 Output (danh sách phiếu, danh sách hàng chưa hoàn thủ tục)',
      notes: ['Hàng chưa hoàn thủ tục = dòng chưa xuất kho (RP-BR04). Mặc định chỉ hiện các dòng này; bỏ chọn để xem cả dòng đã xuất kho. Danh sách phiếu yêu cầu ở menu Lấy hàng trước.',
        'Số ngày tồn = từ ngày tạo phiếu tới ngày xuất kho (hoặc hôm nay nếu chưa xuất). Cột Hồ sơ ĐTMS mở ĐXMS / hợp đồng liên quan (P-QLTS-06).',
        'Review 07/12: bỏ bộ lọc Lý do (#534); Tình trạng mua tự suy từ ngày nhập kho, hợp đồng, ĐXMS (P-QLTS-04); cột KCS thành Ngày KCS (#540). Review 08/12 #570 (P-QLTS-18): thêm SL đã giao, SL đã nhập kho, SL đã xuất kho; Số lượng = yêu cầu + phụ lục.',
        'SRS 58 (T124 B0): chỉ tính phiếu đã duyệt, chưa hủy (Dự thảo / Chờ duyệt / Từ chối / Đã hủy chưa lấy hàng). Khách 10/12 (T125 K1): không có đóng thủ công nên bỏ cột Hình thức đóng.'],
      q: ['P-QLTS-04', 'P-QLTS-06', 'P-QLTS-18'], src: 'task-management (danh sách chỉ xem) · Xuất Excel listPage' };
    return k.listPage({
      id: 'qrlt', exp: 'Cong no lay hang truoc', title: 'Công nợ lấy hàng trước', ph: 'Tìm kiếm theo mã phiếu, tên hàng, đơn vị', info,
      top: kpi([['Phiếu chưa hoàn tất', new Set(open.map((r) => r.x.code)).size], ['Dòng hàng chưa xuất kho', open.length], ['Dòng chưa nhập kho', open.filter((r) => !r.l.inAt).length]]) + onlyBox('lt', 'Chỉ hiện hàng hoá chưa hoàn thủ tục (chưa xuất kho)'),
      rows: () => rows.filter((r) => !RPT.lt || !r.l.outAt),
      kwText: (r) => `${r.x.code} ${r.l.mcode} ${r.l.name} ${r.x.unit}`,
      empty: () => ({ unit: null, buy: null, st: [] }),
      match: (r, f) => (!f.unit || r.x.unit === f.unit) && (!f.buy || ltBuy(r.x, r.l) === f.buy) && k.inSet(f.st, ltStKey(r.x)),
      adv: (txt, sel) => `${sel('unit', 'Đơn vị yêu cầu', { options: optL(Q.units) })}${sel('buy', 'Tình trạng mua', { options: opt(Q.buySt) })}
        ${sel('st', 'Trạng thái phiếu', { multi: true, searchable: false, options: Object.entries(LT_ST).map(([value, [label]]) => ({ value, label })) })}`,
      cols: [['Mã phiếu', 120], ['Đơn vị yêu cầu', 200], ['Người nhận hàng', 170], ['Hồ sơ ĐTMS', 150], ['Mã hàng', 120], ['Tên hàng', 240], ['ĐVT', 70], ['Số lượng', 100, 'r'], ['SL đã giao', 100, 'r'], ['SL đã nhập kho', 130, 'r'], ['SL đã xuất kho', 130, 'r'], ['Tình trạng mua', 190, 'c'],
        ['Ngày nhập kho', 120], ['Ngày KCS', 110], ['Ngày xuất kho', 120], ['Số ngày tồn', 110, 'r'], ['Trạng thái phiếu', 130, 'c']],
      href: (r) => ltHref(r.x),
      cell: (r) => `<td><a class="link" data-go="${ltHref(r.x)}">${esc(r.x.code)}</a></td><td>${k.clamp(r.x.unit)}</td><td>${k.clamp(pName(r.x.receiver))}</td><td>${ltLinkCell(r.x)}</td><td>${r.l.mcode ? esc(r.l.mcode) : dash}</td>
        <td>${k.clamp(r.l.name)}</td><td>${esc(r.l.uom)}</td><td class="r num">${num(r.l.cap)}</td><td class="r num">${num(r.l.giao)}</td><td class="r num">${num(r.l.nk)}</td><td class="r num">${num(r.l.xk)}</td><td class="c">${buyBadge(r.x, r.l)}</td><td class="num">${r.l.inAt ? esc(dmy(r.l.inAt)) : dash}</td>
        <td class="num">${r.l.kcsAt ? esc(dmy(r.l.kcsAt)) : dash}</td><td class="num">${r.l.outAt ? esc(dmy(r.l.outAt)) : dash}</td><td class="r num">${r.age}</td><td class="c">${ltBadge(r.x)}</td>`,
    });
  }
  /* Review 07/12 #525–529: Công nợ theo phiếu NXK — chỉ ô tìm kiếm (không tìm kiếm nâng cao), bỏ cột nhà cung cấp / hợp đồng, thêm mã giao dịch, nội dung, ngày tạo, ngày cập nhật (Blueprint SCR16). */
  function rpNh() {
    const k = K();
    const rows = nhAll().flatMap((x) => nhLines(x).map((l) => ({ x, l, code: `${x.code}:${l.id}` })));
    const open = rows.filter((r) => r.l.owe > 0);
    const info = { scr: 'SCR-QLTS-16', name: 'Công nợ theo phiếu NXK', uc: 'Blueprint F04 SCR16; RP-BR05; NH-BR13, NH-BR14; review 07/12 #525–529',
      notes: ['Theo từng dòng hàng của giao dịch nợ hàng: Số lượng theo phiếu, SL đã giao ban đầu, <b>SL nợ ban đầu = số lượng theo phiếu − đã giao ban đầu</b>, SL giao bổ sung (tổng các lần giao bổ sung), <b>SL còn nợ = nợ ban đầu − giao bổ sung</b> (khách 10/12, T125 K1: không đóng thủ công nên bỏ cột SL không giao). Mặc định chỉ dòng còn nợ; bỏ chọn để xem cả dòng đã giao đủ (review 08/12 #574: nợ hàng chỉ có giao).',
        'Review 07/12: chỉ <b>ô tìm kiếm</b> (mã giao dịch, mã phiếu NXK, nội dung, đơn vị, mã / tên hàng, trạng thái hàng hoá), không có tìm kiếm nâng cao (#525); bỏ cột nhà cung cấp, hợp đồng (#526, #527); thêm mã giao dịch, nội dung phiếu, ngày tạo, ngày cập nhật (#528, #529). Bấm mã giao dịch mở chi tiết.'],
      q: ['P-QLTS-01', 'P-QLTS-05'], src: 'task-management (danh sách chỉ xem) · Xuất Excel listPage' };
    return k.listPage({
      id: 'qrnh', exp: 'Cong no theo phieu NXK', title: 'Công nợ theo phiếu NXK', ph: 'Tìm kiếm theo mã giao dịch, mã phiếu NXK, đơn vị, tên hàng', info,
      top: '<style>button[data-tl="qrnh:adv"]{display:none}</style>' + kpi([['Giao dịch còn nợ', new Set(open.map((r) => r.x.code)).size], ['Dòng hàng còn nợ', open.length], ['Dòng đã giao một phần', rows.filter((r) => r.l.stK === 'PART').length]]) + onlyBox('nh', 'Chỉ hiện dòng còn nợ'),
      rows: () => rows.filter((r) => !RPT.nh || r.l.owe > 0),
      kwText: (r) => `${r.x.code} ${r.x.slip} ${r.x.content} ${Q.nhKinds[r.x.kind]} ${r.l.from} ${r.l.to} ${r.l.mcode} ${r.l.name} ${NHL_ST[r.l.stK][0]}`,
      empty: () => ({}), match: () => true, adv: () => '',
      cols: [['Trạng thái hàng hoá', 150, 'c'], ['Mã giao dịch', 130], ['Mã phiếu NXK', 150], ['Nội dung phiếu', 260], ['Loại nợ', 150], ['Ngày tạo', 110], ['Ngày cập nhật', 120], ['Đơn vị giao', 200], ['Đơn vị nhận', 200],
        ['Mã hàng', 120], ['Tên hàng', 240], ['ĐVT', 70], ['Số lượng theo phiếu', 150, 'r'], ['SL đã giao ban đầu', 150, 'r'], ['SL nợ ban đầu', 120, 'r'], ['SL giao bổ sung', 130, 'r'], ['SL còn nợ', 100, 'r']],
      href: (r) => nhHref(r.x),
      cell: (r) => `<td class="c">${badge(...NHL_ST[r.l.stK])}</td><td><a class="link" data-go="${nhHref(r.x)}">${esc(r.x.code)}</a></td><td>${esc(r.x.slip)}</td><td>${k.clamp(r.x.content)}</td><td>${esc(Q.nhKinds[r.x.kind] || '')}</td>
        <td class="num">${esc(dmy(r.x.created))}</td><td class="num">${esc(dmy(nhUpd(r.x)))}</td><td>${k.clamp(r.l.from)}</td><td>${k.clamp(r.l.to)}</td><td>${r.l.mcode ? esc(r.l.mcode) : dash}</td><td>${k.clamp(r.l.name)}</td><td>${esc(r.l.uom)}</td>
        <td class="r num">${num(r.l.req)}</td><td class="r num">${num(r.l.given0)}</td><td class="r num">${num(r.l.owe0)}</td><td class="r num">${num(r.l.extra)}</td><td class="r num">${r.l.owe > 0 ? `<b>${num(r.l.owe)}</b>` : 0}</td>`,
    });
  }

  /* ---------- Sự kiện chung ---------- */
  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-qlts-form]');
    if (!f) return;
    e.preventDefault();
    ({ mt: mtSave, lt: ltSave, nh: nhSave, kg: kgSave, kho: khoSave })[f.dataset.qltsForm](e.submitter && e.submitter.dataset.qltsMode);
  });
  const IMP = {
    /* mt: Mã hàng, Tên, Part number / Ký mã hiệu NSX, Hãng sản xuất và xuất xứ, Số serial, ĐVT, Mã Sloc (mã kho SAP), SL yêu cầu, Đề tài dự án (mã, cách nhau bằng dấu phẩy) — review 03/12, #636.
       Đơn giá không có trong file (T125 K8: theo danh mục). */
    mt: [['TB-DO-0207', 'Máy phân tích phổ Keysight N9020B', 'N9020B-526', 'Keysight Technologies — Malaysia', 'MY59441207', 'Bộ', '1100-HL02', '1', 'NV-KHCN-2026-014'], ['', 'Bộ suy hao RF 10 dB', 'VAT-10W2+', 'Mini-Circuits — Hoa Kỳ', '', 'Cái', '1100-HL02', '4', ''],
      ['PK-RF-0105', 'Cáp RF SMA-SMA 1 m', '', '', '', 'Sợi', '1100-HL02', '0', ''], ['', '', '', '', '', 'Cái', '', '2', '']],
    /* lt: Mã hàng, Tên, Part number / Ký mã hiệu NSX, Hãng sản xuất và xuất xứ, Số serial, ĐVT, Số lượng, Mã Sloc (kho nhập), Đối tác giao, Ngày giao dự kiến — review 07/12 #535–537, P-QLTS-18, #639. */
    lt: [['', 'Bộ nguồn DC di động 48 V / 20 A', 'MeanWell RSP-1000-48', 'Mean Well — Đài Loan', '', 'Bộ', '2', '1100-HL01', 'Công ty CP Điện tử Hưng Phát', '20/12/2026'], ['', 'Ắc quy lithium 48 V 100 Ah', 'Narada 48NPFC100', 'Narada — Trung Quốc', '', 'Bộ', 'hai', '', '', '31/02/2026']],
    /* nh: Mã hàng, Tên, ĐVT, Số lượng theo phiếu, SL đã giao ban đầu, Đơn vị giao, Đơn vị nhận. */
    nh: [['TB-DO-0207', 'Máy phân tích phổ Keysight N9020B', 'Bộ', '3', '1', 'Công ty TNHH Thiết bị đo Việt Á', '1100-HL02'], ['', 'Bộ suy hao RF 10 dB', 'Cái', '10', '12', 'Công ty TNHH Thiết bị đo Việt Á', '1100-HL02'],
      ['PK-RF-0105', 'Cáp RF SMA-SMA 1 m', 'Sợi', '20', '15', 'Trung tâm Vô tuyến', 'Kho Hòa Lạc']], // T125 K7: cột cuối là kho khi nợ nhập kho (đổi chỗ khi nợ xuất kho); dòng 3 sai kho
    /* kg: Mã hàng, Tên, Part number / Ký mã hiệu NSX, Hãng sản xuất và xuất xứ, Số serial, ĐVT, Số lượng ký gửi (#643). */
    kg: [['', 'Tủ rack mẫu thử 42U', 'TS-IT-42U', 'Rittal — Đức', 'RT2412088', 'Cái', '2'], ['', 'Bộ anten mẫu đối tác', '', '', '', 'Bộ', '']],
  };
  /* T127 (D-194): file mẫu chèn cột trường bổ sung ngay sau Số serial — mt: Batch, WBS, Vị trí cụ thể, Trạng thái hàng hóa; lt: Batch, WBS; kg: Batch, WBS, Số hợp đồng, Vị trí cụ thể, Trạng thái hàng hóa. */
  const IMP_X = { mt: [['LOT-2611-07', 'WBS-KHCN-014.01', 'Kệ A2 — tầng 3', 'Mới'], ['', '', 'Kệ C1 — tầng 1', 'Đã qua sử dụng'], ['', '', '', ''], ['', '', '', 'Hỏng']],
    lt: [['LOT-2612-01', 'WBS-DA-5G-02'], ['', '']], kg: [['', 'WBS-DA-5G-02', 'HĐ 125/2026/VHT-RIT', 'Khu B — dãy 4', 'Mới'], ['', '', '', '', '']] };
  Object.keys(IMP_X).forEach((kd) => { IMP[kd] = IMP[kd].map((r, i) => r.slice(0, 5).concat(IMP_X[kd][i], r.slice(5))); });
  /* Dòng nhập Excel của phiếu mượn: Mã Sloc → kho trong danh mục, Đề tài dự án → danh sách mã, thiếu đơn giá thì lấy theo mã hàng. */
  const impMt = (d) => ({ kho: khoBySloc(String(d.kho || '').trim()), projects: String(d.projects || '').split(',').map((s) => s.trim()).filter(Boolean),
    price: String(priceOf(d.mcode) || '') }); // T125 K8: đơn giá theo danh mục, bỏ qua cột Đơn giá của file
  function importLines() {
    const kind = F.kind;
    if (kind === 'nh' && !F.v.kind) { toast('Bạn cần chọn Loại nợ trước khi Nhập Excel (cột kho theo loại nợ).', 'warn'); return; }
    const cols = ({ mt: MT_COLS, lt: LT_COLS, nh: nhCols(F.v.kind), kg: KG_COLS })[kind], keys = cols.filter((c) => c[4] !== 'calc' && c[2] !== 'note').map((c) => c[2]);
    const side = kind === 'nh' ? (F.v.kind === 'NHAP' ? 'to' : 'from') : null;
    window.SxChung.importDlg({ entity: 'danh mục hàng hoá', tpl: `mau-nhap-danh-muc-hang-hoa-${kind}.xlsx`, file: 'danh-muc-hang-hoa.xlsx', unit: 'dòng hàng hoá',
      cols: cols.filter((c) => keys.includes(c[2])).map(([h, w]) => [h, Math.min(w, 220)]),
      rows: () => IMP[kind].map((v0) => {
        const vals = side === 'from' ? v0.slice(0, -2).concat([v0[v0.length - 1], v0[v0.length - 2]]) : v0; // mẫu nợ hàng: cột kho ở bên nhận (nhập kho) / bên giao (xuất kho)
        const data = Object.fromEntries(keys.map((k2, i) => [k2, vals[i]])), errs = [];
        if (side && String(data[side] || '').trim()) { const kn = khoBySloc(String(data[side]).trim()); if (kn) data[side] = kn; else errs.push(`${side === 'to' ? 'Đơn vị nhận' : 'Đơn vị giao'} phải là kho có trong danh mục (Mã Sloc).`); }
        cols.forEach(([h, , f, req, typ]) => { if (!keys.includes(f)) return; const v = String(data[f] || '').trim();
          if (req && !v) errs.push(`Thiếu ${h}.`); else if (typ === 'num' && v && !(f === 'given0' ? num0(v) >= 0 : num0(v) > 0)) errs.push(`${h} phải là số ${f === 'given0' ? 'không âm' : 'lớn hơn 0'}.`);
          else if (typ === 'date' && v && !fromDmy(v)) errs.push(`${h} phải đúng định dạng DD/MM/YYYY.`); });
        if (String(data.ast || '').trim() && !Q.assetStatuses.includes(String(data.ast).trim())) errs.push('Trạng thái hàng hóa không có trong danh mục.');
        if (kind === 'nh' && num0(data.given0) > num0(data.req)) errs.push('SL đã giao ban đầu không được lớn hơn Số lượng theo phiếu.');
        if ((kind === 'mt' || kind === 'lt') && String(data.kho || '').trim() && !khoBySloc(String(data.kho).trim())) errs.push('Mã Sloc không có trong danh mục kho.');
        else if (kind === 'mt' && String(data.mcode || '').trim() && num0(data.qty) > 0) { const st = atKhoOf(khoBySloc(String(data.kho).trim()), data.mcode); if (num0(data.qty) > st) errs.push(`Số lượng yêu cầu vượt tồn tại kho (còn ${num(st)}).`); }
        return { errs, data, cells: keys.map((k2) => data[k2]) };
      }),
      commit: (ok) => { keep(); F.v.lines = F.v.lines.filter((l) => Object.values(l).some((v) => String(v || '').trim())).concat(ok.map((r) => Object.assign(LINE0[kind](), r.data, kind === 'mt' ? impMt(r.data) : kind === 'lt' ? { kho: khoBySloc(String(r.data.kho || '').trim()) || '' } : {}))); delete F.err.lines; return ok.length; } });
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
      if (t.closest('[data-qlts-fadd]')) { keep(); const n = (F.v.files || []).length + 1; (F.v.files = F.v.files || []).push({ name: `${({ nh: 'Phieu-nhap-xuat-kho', kg: 'To-trinh-ky-gui-kho' })[F.kind] || 'To-trinh-de-xuat'}${F.kind === 'nh' ? '' : '-da-ky'}-${n}.pdf`, by: pid(), at: now(), new: true }); rerender(); return; }
      const fr = t.closest('[data-qlts-frm]');
      if (fr) { keep(); F.v.files = F.v.files.filter((f) => f.name !== fr.dataset.qltsFrm); rerender(); return; }
    }
    const ex = t.closest('[data-qlts-exp]'); if (ex) { MORE = null; exportDoc(ex.dataset.qltsExp); rerender(); return; }
    const up = t.closest('[data-qlts-up]');
    if (up) { MORE = null; const [kind, code] = up.dataset.qltsUp.split(':'); const x = ({ mt: mtOf, lt: ltOf, nh: nhOf, kg: kgOf })[kind](code);
      uploadDlg(x, ({ mt: ['DX', 'BBG', 'BBN', 'KHAC'], lt: ['DX', 'PL', 'KHAC'], nh: ['NXK', 'BBG', 'KHAC'], kg: ['DX', 'BBG', 'BBN', 'KHAC'] })[kind]); return; }
    const bbb = t.closest('[data-qlts-bb]'); if (bbb) { MORE = null; const [kind, code, ...lan] = bbb.dataset.qltsBb.split(':'); bbEdit(kind, code, lan.join(':')); return; }
    const g = t.closest('[data-qlts-giao]'); if (g) { mtGiao(g.dataset.qltsGiao); return; }
    const tr = t.closest('[data-qlts-tra]'); if (tr) { mtTra(tr.dataset.qltsTra); return; }
    const pg = t.closest('[data-qlts-prog]'); if (pg) { ltProgDlg(pg.dataset.qltsProg); return; }
    const ap = t.closest('[data-qlts-ap]'); if (ap) { const [act, kind, code] = ap.dataset.qltsAp.split(':'); apDlg(act, kind, code); return; }
    const gx = t.closest('[data-qlts-ltgx]'); if (gx) { ltGxDlg(gx.dataset.qltsLtgx); return; }
    const gb = t.closest('[data-qlts-gxbb]'); if (gb) { const [code, lan] = gb.dataset.qltsGxbb.split(':'); ltGxBb(code, lan); return; }
    const gr = t.closest('[data-qlts-gxrecv]'); if (gr) { const [code, id] = gr.dataset.qltsGxrecv.split(':'); gxRecvDlg(code, id); return; }
    const an = t.closest('[data-qlts-annex]'); if (an) { MORE = null; const [kind, code] = an.dataset.qltsAnnex.split(':'); annexDlg(kind, code); return; }
    const ng = t.closest('[data-qlts-nhgt]'); if (ng) { nhGt(ng.dataset.qltsNhgt); return; }
    const nb = t.closest('[data-qlts-nhbb]'); if (nb) { MORE = null; const [code, lan] = nb.dataset.qltsNhbb.split(':'); nhBb(code, lan); return; }
    const kgs = t.closest('[data-qlts-kggui]'); if (kgs) { kgGui(kgs.dataset.qltsKggui); return; }
    const kgt = t.closest('[data-qlts-kgtra]'); if (kgt) { kgTra(kgt.dataset.qltsKgtra); return; }
    const kgb = t.closest('[data-qlts-kgbb]'); if (kgb) { MORE = null; const [code, type, ...lan] = kgb.dataset.qltsKgbb.split(':'); kgBb(code, type, lan.join(':')); }
  });

  /* ---------- Route ---------- */
  const KIND = { 'muon-tra': 'mt', 'lay-truoc': 'lt', 'no-hang': 'nh', 'ky-gui': 'kg', kho: 'kho' };
  const VIEW = { mt: [mtList, mtForm, mtDetail], lt: [ltList, ltForm, ltDetail], nh: [nhList, nhForm, nhDetail], kg: [kgList, kgForm, kgDetail], kho: [khoList, khoForm, khoDetail] };
  function enter(parts) {
    const [a, b, c] = parts;
    MORE = null;
    if (KIND[a] && b === 'create') formReset(KIND[a], null);
    else if (KIND[a] && b && c === 'edit') formReset(KIND[a], decodeURIComponent(b));
    if (KIND[a] && b && b !== 'create') { SEL.clear(); K().setTab(`q${KIND[a]}:${decodeURIComponent(b)}`, 'lines'); }
  }
  function route(parts) {
    const [a, b, c] = parts;
    if (a === 'bao-cao') return b === 'lay-truoc' ? rpLt() : b === 'no-hang' ? rpNh() : rpMt(c ? decodeURIComponent(c) : '');
    if (a === 'viec-cua-toi') return redir('#/qlts/muon-tra'); // D-183: bỏ Việc của tôi QLTS
    if (a === 'ton-kho') return b ? tonDetail(decodeURIComponent(b)) : tonList();
    if (a === 'hang-hoa') return hangList();
    const kind = KIND[a];
    if (!kind) return mtList();
    const [list, form, detail] = VIEW[kind];
    if (b === 'create' || c === 'edit') {
      if (F.kind !== kind || (c === 'edit' && F.code !== decodeURIComponent(b)) || (b === 'create' && F.code)) formReset(kind, c === 'edit' ? decodeURIComponent(b) : null);
      return form();
    }
    return b ? detail(decodeURIComponent(b)) : list();
  }
  const redir = (h) => { setTimeout(() => location.replace(h), 0); return '<div class="pg"></div>'; };
  let lastR = null;
  (window.AppRoutes = window.AppRoutes || []).push({
    id: 'qlts', app: 'qlts', match: (r) => r === 'qlts' || r.startsWith('qlts/'),
    active: (r) => { const p = r.split('/'); return p[1] === 'bao-cao' ? p.slice(0, 3).join('/') : p.slice(0, 2).join('/'); },
    render: (r) => {
      if (r === 'qlts') return redir('#/qlts/muon-tra');
      /* Review 07/12: bỏ chuỗi PO – ASN – Nhập kho (về Nợ hàng theo phiếu NXK), bỏ menu Đơn vị tính — đường dẫn cũ chuyển hướng. */
      if (r === 'qlts/bao-cao/po') return redir('#/qlts/bao-cao/no-hang');
      if (/^qlts\/po(\/|$)/.test(r)) return redir('#/qlts/no-hang');
      if (/^qlts\/don-vi-tinh(\/|$)/.test(r)) return redir('#/qlts/ton-kho');
      const parts = r.split('/').slice(1);
      if (r !== lastR) { enter(parts); lastR = r; }
      return route(parts);
    },
  });
  window.addEventListener('hashchange', () => { if (!/^#\/qlts\//.test(location.hash)) lastR = null; });

  window.Qlts = { route, enter, reset, db, mtLines, ltLines, nhLines, kgLines, mtStKey, ltStKey, nhStKey, kgStKey, stockRows };
})();
