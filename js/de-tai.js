/* T29 S6, S7 — Đề tài / dự án (plan docs/dtms/prototype-T29-dxms-khao-sat-0411-chuan-bi.md v0.5 §3.10; YC-DXMS-PROTO §2, §3;
   HT-DXMS-NOTE màn 1, 2, 4, 5, 6; TPL-DADT-EX). SCR-103 Danh sách #/de-tai, SCR-104 Chi tiết #/de-tai/<mã> (tab Thông tin chung, Dự toán chi phí,
   ĐXMS / KĐT liên quan, Gói thầu / Hợp đồng, Văn bản pháp lý — T31 B2). Danh mục = D.nhiemVu (D-66: nhiệm vụ KHCN là Loại KHCN; cùng nguồn ô Đề tài / dự án của ĐXMS và KĐT).
   Thông tin chung chỉ xem (Loại KHCN đồng bộ từ phân hệ KHCN — D-60, GIẢ LẬP tới DTMS_Q_0070). Dự toán chi phí nhập tại ĐTMS cho mọi Loại
   (D-65, bảng D.duToanOf dùng chung với card bóc tách chi phí SCR-96); cờ Chi mua sắm chỉ TTMS đổi (D-64). */
(function () {
  const D = window.D, Flow = window.Flow;
  const { esc, icon, persona, ty, vSelect, badge, pager, norm, toast, vTreeTable } = window.UI;
  const rerender = () => window.App.render();
  const head = (o) => window.Screens.head(o);
  const dash = '<span class="dash">-</span>';
  const clamp = (v) => (v ? `<span class="clamp">${esc(v)}</span>` : dash);
  const kv = (k, v, cls) => `<div class="${cls || ''}"><div class="k">${k}</div><div class="v clamp">${v || '-'}</div></div>`;
  const iconBtn = (ic, label, attrs) => `<button type="button" class="vbtn icon ghost" aria-label="${label}" ${attrs}>${icon(ic)}</button>`;
  const table = (cols, rows, cell, empty) => `<div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th>${cols.map(([h, w, a]) => `<th class="${a || ''}" style="width:${w}px;min-width:${w}px">${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.length ? rows.map((r, i) => `<tr><td class="ord">${i + 1}</td>${cell(r)}</tr>`).join('') : `<tr><td class="vtable-empty" colspan="${cols.length + 1}"><img src="assets/empty-table.svg" alt="">${empty || 'Chưa có dữ liệu'}</td></tr>`}</tbody></table></div>`;
  const href = (code) => 'de-tai/' + encodeURIComponent(code);
  const r2 = (v) => Math.round(v * 100) / 100;
  const num = (v) => (v == null ? dash : ty(r2(v)));
  const parse = (s) => { const t = String(s == null ? '' : s).trim(); if (!t) return null; const n = Number(t.replace(/\./g, '').replace(',', '.')); return Number.isNaN(n) ? NaN : n; };
  const csv = (name, lines) => {
    const q = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + lines.map((r) => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' }));
    a.download = name;
    a.click();
    toast('<b>Thành công</b><br>Xuất file thành công');
  };

  /* ---------- Danh mục lọc (HT-DXMS-NOTE màn 1; SRS-DADT DTMS_CN_0240 ô 2–13, rà 11/11/2026) ----------
     Giá trị đọc từ Danh mục dùng chung (thật: phân hệ Danh mục dùng chung — Cấp phê duyệt SCR-110, Loại dự án / đề tài SCR-111,
     Loại dự án (chi tiết) có Loại cha SCR-112, Nguồn vốn SCR-32), mọi bản ghi kể cả ngừng sử dụng (BR-DADT-C-13).
     Đề tài mẫu lưu tên Cấp phê duyệt, Loại, Loại chi tiết (thật lưu mã); Nguồn vốn lưu mã. Trạng thái: giá trị cố định SRS 2.3.1.1. */
  const cat = (key) => window.Catalog.rows(key);
  const catNames = (key) => cat(key).map((r) => r.name);
  const fundName = (code) => (cat('nguon-von').find((r) => r.code === code) || {}).name || code || '';
  const STATUS = { 'Đang thực hiện': 'info', 'Hoàn thành': 'success', 'Dừng thực hiện': 'default' };
  /* Loại chi tiết theo các Loại đã chọn (cột Loại cha); chưa chọn Loại thì mọi giá trị. */
  const loaiCtOf = (loais) => cat('loai-dadt-ct').filter((r) => !(loais || []).length || loais.includes(r.parent)).map((r) => r.name);
  /* Khối = đơn vị cấp Khối chứa Đơn vị lập (BR-DADT-01-05). Thật: cây đơn vị be/sso /api/v1/units, cấp Khối = tham số (mặc định cấp 4);
     prototype: D.blocks, D.unitBlock (GIẢ LẬP P-190), đơn vị chưa có trong bảng thì lấy khối ghi ở đề tài mẫu. */
  const blockOf = (r) => D.unitBlock[r.unit] || r.block || '';

  /* ---------- Thuộc tính thông tin chung (HT-DXMS-NOTE màn 3, TPL-DADT-EX sheet1, sheet5) — thật: bảng đề tài / dự án của ĐTMS. ---------- */
  const L = (no, date, signer, content) => ({ no, date, signer, content });
  const INFO = {
    'NV-KHCN-2026-014': { sap: 'RD-93011', level: 'Tổng Công ty', group: 'B', unit: 'Trung tâm Vô tuyến', block: 'Khối 1', owner: 'Nguyễn Quang Huy', start: '12/03/2026', end: '31/12/2027',
      status: 'Đang thực hiện', legal: [L('1482/QĐ-VHT', '12/03/2026', 'Tổng Giám đốc Tổng Công ty', 'Phê duyệt nhiệm vụ KHCN "Phát triển trạm gNodeB thế hệ 2"')] },
    'NV-KHCN-2026-006': { sap: 'RD-92874', level: 'Tổng Công ty', group: 'C', unit: 'Trung tâm Vô tuyến', block: 'Khối 1', owner: 'Lê Minh Châu', start: '20/01/2026', end: '30/06/2027',
      status: 'Đang thực hiện', secret: true, legal: [L('0917/QĐ-VHT', '20/01/2026', 'Tổng Giám đốc Tổng Công ty', 'Phê duyệt nhiệm vụ KHCN "Anten mảng pha băng Ka"')] },
    'NV-KHCN-2025-031': { sap: 'RD-91520', level: 'Tập đoàn', group: 'A', unit: 'Trung tâm Mạng lõi', block: 'Khối 1', owner: 'Trịnh Văn Đức', start: '05/12/2025', end: '30/11/2027',
      status: 'Đang thực hiện', legal: [L('2210/QĐ-TĐ', '05/12/2025', 'Tổng Giám đốc Tập đoàn', 'Phê duyệt nhiệm vụ KHCN "Hệ thống mạng lõi 5G SA"')] },
    'DA-2026-002': { sap: 'PO-91877', level: 'Tập đoàn', group: 'A', unit: 'Nhà máy sản xuất thử nghiệm', block: 'Khối 3', owner: 'Phạm Hồng Sơn', start: '01/05/2026', end: '31/12/2028',
      status: 'Đang thực hiện', legal: [L('1876/QĐ-TĐ', '14/04/2026', 'Tổng Giám đốc Tập đoàn', 'Phê duyệt Phương án kinh doanh "Sản xuất module RRU 5G giai đoạn 2026–2028"')] },
    'KHN-2026-TTVT': { sap: '', level: 'Tổng Công ty', group: 'C', unit: 'Trung tâm Vô tuyến', block: 'Khối 1', owner: 'Hoàng Thu Hà', start: '01/01/2026', end: '31/12/2026',
      status: 'Đang thực hiện', legal: [L('0412/QĐ-VHT', '15/01/2026', 'Tổng Giám đốc Tổng Công ty', 'Phê duyệt Kế hoạch SXKD năm 2026 của Trung tâm Vô tuyến')] },
    'KHN-2026-VHT': { sap: '', level: 'Tổng Công ty', group: 'C', unit: 'Ban Kế hoạch đầu tư', block: 'Khối cơ quan', owner: 'Đỗ Thanh Tâm', start: '01/01/2026', end: '31/12/2026',
      status: 'Đang thực hiện', legal: [] },
    'DT-KHCN-2027-002': { sap: '', level: 'Tổng Công ty', group: 'B', unit: 'Trung tâm Vô tuyến', block: 'Khối 1', owner: 'Nguyễn Quang Huy', start: '01/01/2027', end: '31/12/2028',
      status: 'Đang thực hiện', legal: [L('2391/QĐ-VHT', '28/10/2026', 'Tổng Giám đốc Tổng Công ty', 'Giao nhiệm vụ KHCN cấp cơ sở năm 2027 "Đề tài phát triển trạm 5G-Advanced"')] },
    'KHN-2027-DTPT': { sap: '', level: 'Tổng Công ty', group: 'B', unit: 'Ban Kế hoạch đầu tư', block: 'Khối cơ quan', owner: 'Đỗ Thanh Tâm', start: '01/01/2027', end: '31/12/2027',
      status: 'Đang thực hiện', legal: [L('2410/QĐ-VHT', '30/10/2026', 'Tổng Giám đốc Tổng Công ty', 'Phê duyệt Kế hoạch đầu tư phát triển năm 2027')] },
    /* TPL-DADT-EX sheet1 dòng 1–4, sheet5; tên chủ nhiệm đổi thành tên mẫu. */
    '009-26-VHT-RDP-DS': { sap: 'RD-93103', level: 'Tổng Công ty', group: 'B', unit: 'Trung tâm Giải pháp và tích hợp', block: 'Khối 2', owner: 'Đỗ Hoài Nam', start: '12/08/2026', end: '31/01/2028',
      status: 'Đang thực hiện', legal: [L('16558/QĐ-VHT', '12/08/2026', 'Tổng Giám đốc Tập đoàn', 'QĐ giao nhiệm vụ thực hiện nhiệm vụ KHCN cấp cơ sở "Nghiên cứu, phát triển mạng 5G dành cho đường sắt tốc độ cao"')] },
    /* Rà 11/11/2026: Hoàn thành mà khoản mục Chi mua sắm chưa đóng — mẫu cho ô lọc Còn khoản mục chưa đóng (BR-DADT-02-09). */
    '020-26-VHT-BP-C': { sap: 'PO-92220', level: 'Tổng Công ty', group: 'C', unit: 'Trung tâm Giải pháp và tích hợp', block: 'Khối 2', owner: 'Ngô Thị Linh', start: '02/07/2026', end: '30/09/2026',
      status: 'Hoàn thành', legal: [L('12922/TTr-KD', '02/07/2026', 'Tổng Giám đốc Tổng Công ty', 'PAKD hệ thống 5G Private Network cho đối tác Công ty JST (Thái Lan)')] },
    /* Rà 11/11/2026: đánh dấu Không còn ở nguồn (BR-DADT-04-02) — GIẢ LẬP, chỉ nhãn ở danh sách / chi tiết. */
    '004-26-VHT-RDP-DS': { missing: '01/11/2026', sap: 'RD-92150', level: 'Tổng Công ty', group: 'C', unit: 'Trung tâm Nghiên cứu công nghệ kinh tế tầm thấp', block: 'Khối 3', owner: 'Vũ Đình Hùng', start: '08/05/2026', end: '30/04/2028',
      status: 'Đang thực hiện', legal: [L('8952B/QĐ-VHT', '07/05/2026', 'Tổng Giám đốc Tổng Công ty', 'Phê duyệt đề tài KHCN cấp cơ sở "Nghiên cứu xây dựng hệ thống quản lý không phận tầm thấp và thử nghiệm giải pháp phục vụ nền kinh tế tầm thấp"'),
        L('9050/QĐ-VHT', '08/05/2026', 'Tổng Giám đốc Tổng Công ty', 'Giao nhiệm vụ thực hiện đề tài KHCN cấp cơ sở')] },
    /* Rà 11/11/2026: Mã cũ (BR-DADT-C-02) — đề tài mã cũ không còn trên ĐTMS nên không có liên kết. */
    '005-26-VHT-BP-M': { prevCode: '005-25-VHT-BP-M', sap: '', level: 'Tổng Công ty', group: 'B', unit: 'Trung tâm Giải pháp và tích hợp', block: 'Khối 2', owner: 'Ngô Thị Linh', start: '01/03/2026', end: '31/12/2026',
      status: 'Đang thực hiện', dtms: 431.95, legal: [L('25A/TTr-K2-KD', '27/02/2026', 'Tổng Giám đốc Tổng Công ty', 'Phương án kinh doanh VHT.26.GP.MX.5G.26')] },
  };

  /* T31 B2 — trường IA-DXMS dòng 5–7 còn thiếu (plan T31 §1a K3). Hệ thống cũ có, TPL-DADT-EX không xuất → giá trị mẫu GIẢ LẬP.
     Người phê duyệt là text như IA (mặc định "Tổng Giám đốc" cho chủ trương, dự án); SRS-KDT lấy người phê duyệt theo profile_classification. */
  const X = (o) => o;
  const EXTRA = {
    'NV-KHCN-2026-014': X({ plan: true, product: 'Thiết bị vô tuyến', khdt: 'KHĐT26-KHCN-014', portal: '', ttrCt: ['1320/TTr-TTVT', '02/03/2026'], qdDt: ['1483/QĐ-VHT', '12/03/2026'],
      scope: 'Thiết kế, chế tạo 02 mẫu trạm gNodeB thế hệ 2 (băng n78, n41); bộ phần mềm điều khiển; tài liệu thiết kế và quy trình đo kiểm.', reporter: 'Hoàng Thu Hà',
      apDt: 'Tổng Giám đốc Tổng Công ty', place: 'Hòa Lạc, Hà Nội' }),
    'NV-KHCN-2026-006': X({ plan: true, product: 'Thiết bị vô tuyến', khdt: 'KHĐT26-KHCN-006', ttrCt: ['0611/TTr-TTVT', '08/01/2026'], qdDt: ['0918/QĐ-VHT', '20/01/2026'],
      scope: 'Nghiên cứu, chế tạo 04 anten mảng pha băng Ka 256 phần tử và bộ điều khiển chùm tia.', reporter: 'Lê Minh Châu', apDt: 'Tổng Giám đốc Tổng Công ty', place: 'Hòa Lạc, Hà Nội' }),
    'NV-KHCN-2025-031': X({ plan: true, product: 'Phần mềm, hệ thống', khdt: 'KHĐT26-KHCN-031', portal: 'PL2600012345', ttrCt: ['2104/TTr-VHT', '20/11/2025'], qdDt: ['2211/QĐ-TĐ', '05/12/2025'],
      scope: 'Hệ thống mạng lõi 5G SA (AMF, SMF, UPF) đạt chuẩn 3GPP Rel-16; thử nghiệm tại 02 tỉnh.', reporter: 'Phạm Thị Lan', apDt: 'Tổng Giám đốc Tập đoàn', place: 'Hà Nội; TP Hồ Chí Minh' }),
    'DA-2026-002': X({ plan: false, product: 'Sản phẩm công nghiệp', khdt: 'KHĐT26-DA-002', portal: 'PL2600056789', ttrCt: ['1702/TTr-NMSX', '28/03/2026'], qdDt: ['1877/QĐ-TĐ', '14/04/2026'],
      scope: 'Sản xuất 1.200 module RRU 5G mỗi năm giai đoạn 2026–2028.', reporter: 'Phạm Hồng Sơn', apDt: 'Tổng Giám đốc Tập đoàn', place: 'Nhà máy sản xuất thử nghiệm, Hòa Lạc' }),
    'DT-KHCN-2027-002': X({ plan: true, product: 'Thiết bị vô tuyến', khdt: 'KHĐT27-KHCN-002', ttrCt: ['2280/TTr-TTVT', '15/10/2026'], qdDt: ['2392/QĐ-VHT', '28/10/2026'],
      scope: 'Phát triển trạm 5G-Advanced; trang bị hệ thống đo kiểm anten trong buồng vi sóng phục vụ đề tài.', reporter: 'Nguyễn Quang Huy', apDt: 'Tổng Giám đốc Tổng Công ty', place: 'Hòa Lạc, Hà Nội' }),
    'KHN-2027-DTPT': X({ plan: true, product: 'Hạ tầng, trang thiết bị', khdt: 'KHĐT27', scope: 'Danh mục đầu tư phát triển năm 2027 của Tổng Công ty.', reporter: 'Đỗ Thanh Tâm', place: 'Các đơn vị Tổng Công ty' }),
    'KHN-2026-TTVT': X({ plan: true, reporter: 'Hoàng Thu Hà', place: 'Trung tâm Vô tuyến' }),
    'KHN-2026-VHT': X({ plan: true, reporter: 'Đỗ Thanh Tâm' }),
  };
  const DEF_AP = 'Tổng Giám đốc';
  const pair = (p) => (p && p[0] ? `${esc(p[0])} ngày ${esc(p[1])}` : null);

  /* ---------- Đợt ĐXMS theo dòng dự toán (accordion, YC-DXMS-PROTO §3.2) ----------
     Thật: bảng giữ chỗ dòng dự toán ↔ hạng mục ĐXMS do BE ghi ở bước 1, 5. ĐXMS mẫu (GIẢ LẬP): mã → [số thứ tự dòng, số lượng].
     ĐXMS tạo trên prototype: lấy từ bảng bóc tách chi phí đã lưu (x.cost, cách 1 SCR-96 — chỉ có giá trị). */
  const USES = {
    'ĐXMS-2026-0117': { nv: 'NV-KHCN-2026-014', lines: [[1, 2], [6, 3]] },
    'ĐXMS-2026-0101': { nv: 'NV-KHCN-2026-014', lines: [[1, 1], [6, 2]] },
    'ĐXMS-2026-0072': { nv: 'NV-KHCN-2026-006', lines: [[1, 4], [2, 1], [6, 2]] },
    'ĐXMS-2026-0103': { nv: 'NV-KHCN-2025-031', lines: [[1, 3], [2, 1]] },
    /* T37 (RV-PROTO-0911 #2): ĐXMS mẫu Đã phê duyệt còn lại có bảng bóc tách để màn Điều chỉnh điền sẵn. */
    'ĐXMS-2026-0089': { nv: 'KHN-2026-VHT', lines: [[1, 2], [2, 1]] },
    'ĐXMS-2026-0112': { nv: 'KHN-2026-VHT', lines: [[3, 1]] },
  };
  const HELD = ['PD', 'DC'];
  /* ĐXMS có bảng bóc tách đã lưu (tạo trên prototype, kể cả khi nhận lại mã của ca demo) thì dùng bảng đó, không dùng USES. */
  const own = (x) => Array.isArray(x.cost) && x.cost.length > 0;
  const nvOfDxms = (x) => (!own(x) && USES[x.code] ? USES[x.code].nv : x.nv);
  const dxmsOf = (code) => Flow.dxmsAll().filter((x) => nvOfDxms(x) === code);
  /* Giá trị đã lưu là số (Lưu đã chuyển); chỉ chuỗi nhập tay mới đọc theo dấu phẩy thập phân. */
  const valOf = (v) => (typeof v === 'number' ? v : parse(v) || 0);
  function usesOf(code) {
    const lines = D.duToanOf(code), cases = window.Screens.allCases(), out = {};
    lines.forEach((l) => { out[l.id] = []; });
    dxmsOf(code).forEach((x) => {
      const st = window.Screens.dxmsMeta(x, cases).state, dot = window.Screens.s5.dotOf(x);
      const add = (id, qty, value) => { if (out[id]) out[id].push({ x, st, dot, qty, value }); };
      if (!own(x) && USES[x.code]) USES[x.code].lines.forEach(([n, qty]) => { const l = lines.find((y) => y.id === `${code}-${n}`); if (l) add(l.id, qty, r2((l.value / l.qty) * qty)); });
      else (x.cost || []).forEach((r) => add(r.line || r.id, r.qty == null ? null : r.qty, valOf(r.value)));
    });
    /* T31 B3 (D-68): KĐT bóc tách từ cùng bảng dự toán — khả dụng tính chung ĐXMS + KĐT. KĐT đã lưu là đang giữ (kể cả chưa có hồ sơ:
       BE ghi bảng giữ chỗ khi Lưu SCR-55); đã phê duyệt = đã đăng ký; dừng theo chỉ đạo thì trả lại phần giữ. */
    kdtOf(code).filter((x) => Array.isArray(x.cost) && x.cost.length).forEach((x) => {
      /* T45: KĐT mới duyệt chủ trương (CT_OK) vẫn là đang giữ; đăng ký khi KĐT đã duyệt (meta.approved). */
      const m = window.Kdt.meta(x), stage = m.stage, st = m.approved ? 'OK' : stage === 'STOP' ? 'STOP' : 'PD';
      x.cost.forEach((r) => { const id = r.line || r.id; if (out[id]) out[id].push({ x, st, kdt: true, stage, qty: r.qty == null ? null : r.qty, value: valOf(r.value) }); });
    });
    return out;
  }
  /* Chỉ số thực hiện của đề tài (SRS-DADT V1.4 BR-DADT-02-07, 10 chỉ số). Đã đăng ký, Đang giữ, ba mốc, Giá trị tiết kiệm: tổng mọi khoản mục
     (kể cả khoản mục đã bỏ Chi mua sắm còn phần đã dùng); ba mốc, tiết kiệm chỉ cộng khoản mục có giá trị, không có thì null ("-").
     Còn lại khả dụng = Giá trị chi mua sắm − Đã đăng ký − Đang giữ. */
  function totals(code) {
    const lines = D.duToanOf(code), uses = usesOf(code);
    const t = { value: 0, buy: 0, ok: 0, held: 0, bid: null, hd: null, tt: null, saving: null };
    lines.forEach((l) => {
      t.value += l.value;
      if (l.buy) t.buy += l.value;
      const s = D.duToanStats(l, uses[l.id]);
      t.ok += s.ok; t.held += s.held;
      ['bid', 'hd', 'tt', 'saving'].forEach((k) => { if (s[k] != null) t[k] = (t[k] || 0) + s[k]; });
    });
    Object.keys(t).forEach((k) => { if (t[k] != null) t[k] = r2(t[k]); });
    t.remain = r2(t.buy - t.ok - t.held);
    return t;
  }

  /* Quyền: Thêm / Copy / Cập nhật / Xoá dòng dự toán — đơn vị lập đề tài (luật theo vai trò, D-65); Chi mua sắm — TTMS (D-64). */
  const me = () => persona(Flow.state.persona);
  const canTick = () => me().urd === 'R-TTMS';

  /* ---------- Bản ghi đề tài / dự án ---------- */
  const today = new Date(2026, 10, 4); /* ngày demo cố định: số ngày còn lại không đổi theo máy */
  const toDate = (s) => { const [d, m, y] = String(s || '').split('/').map(Number); return y ? new Date(y, m - 1, d) : null; };
  const dk = (s) => { const [d, m, y] = String(s || '').split('/'); return y ? `${y}${m.padStart(2, '0')}${d.padStart(2, '0')}` : ''; };
  function rowOf(nv) {
    const i = INFO[nv.code] || {}, legal = i.legal || [];
    const qd = legal[legal.length - 1] || {};
    const end = toDate(i.end), cases = window.Screens.allCases();
    const ok = dxmsOf(nv.code).map((x) => window.Screens.dxmsMeta(x, cases)).filter((m) => m.state === 'OK' || m.state === 'DC');
    return Object.assign({ code: nv.code, name: nv.name, nv, loai: nv.loai, loaiCt: nv.loaiCt, nguon: nv.nguon, fundCode: nv.fund, fund: fundName(nv.fund), qdNo: qd.no || '', qdDate: qd.date || '',
      value: r2(D.duToanOf(nv.code).reduce((s, l) => s + l.value, 0)),
      dtms: i.dtms != null ? i.dtms : r2(ok.reduce((s, m) => s + (m.value || 0), 0)),
      days: end ? Math.max(0, Math.ceil((end - today) / 86400000)) : null }, i, { x: Object.assign({ apCt: DEF_AP, apDa: DEF_AP }, EXTRA[nv.code] || {}) });
  }
  const withBlock = (r) => Object.assign(r, { block: blockOf(r) });
  const rows = () => D.nhiemVu.map((nv) => withBlock(rowOf(nv)));
  /* T36 (D-96, Q8): Nguồn dữ liệu tách theo nguồn đồng bộ; 'cu' = chuyển một lần từ hệ thống cũ (BR-DADT-C-01). */
  /* 11/11/2026: bỏ Nhập theo mẫu (người dùng bỏ chức năng DTMS_CN_0251) — Nguồn dữ liệu theo SRS-DBDA mục 2.3.1.4. */
  const SRC_LABEL = { khcn: 'Đồng bộ KHCN', hrtool: 'Đồng bộ HR Tool', cu: 'Chuyển từ hệ thống cũ' };
  const srcLabel = (r) => SRC_LABEL[r.nguon] || SRC_LABEL.cu;
  const fieldName = (c) => { const x = (window.Catalog.rows('linh-vuc') || []).find((y) => y.code === c); return x ? x.name : c || ''; };
  const stBadge = (s) => badge(s, STATUS[s] || 'default');

  /* ---------- SCR-103 Danh sách đề tài / dự án ---------- */
  /* Ô lọc theo SRS-DADT DTMS_CN_0240 (rà 11/11/2026): ô 7–10, 13 chọn nhiều; ô 12 Còn khoản mục chưa đóng; từ khóa luôn hiện và áp cùng điều kiện nâng cao. */
  const emptyF = () => ({ level: null, block: null, unit: null, from: '', to: '', fund: [], st: [], loai: [], loaiCt: [], secret: null, open: false, src: [] });
  const S = { kw: '', kwIn: '', adv: false, f: emptyF(), d: emptyF(), err: {}, page: 1, size: 10, psOpen: false };
  const inSet = (set, v) => !set.length || set.includes(v);
  /* Khoản mục chưa đóng của đề tài đã kết thúc (BR-DADT-02-09): khoản mục Chi mua sắm còn hiệu lực, chưa Hoàn thành. */
  const ENDED = ['Hoàn thành', 'Dừng thực hiện'];
  const hasOpenItems = (r) => ENDED.includes(r.status) && D.duToanOf(r.code).some((l) => l.buy && l.status !== 'Hoàn thành' && l.active !== false);
  /* Quyền Xem đề tài / dự án Mật (BR-DADT-C-10) — GIẢ LẬP: TTMS, Quản trị hệ thống, Ban Giám đốc; thật là quyền cấp trong IAM (DTMS_Q_0415). */
  const canSecret = () => ['R-TTMS', 'R-QTHT', 'R-PTGD', 'R-TGD-VHT'].includes(me().urd);
  function filtered() {
    const f = S.f, kw = norm(S.kw);
    return rows().filter((r) => (!kw || norm(`${r.code} ${r.prevCode || ''} ${r.name}`).includes(kw))
      && (!f.level || r.level === f.level) && (!f.block || r.block === f.block) && (!f.unit || r.unit === f.unit)
      && (!f.from || dk(r.qdDate) >= dk(f.from)) && (!f.to || dk(r.qdDate) <= dk(f.to)) && inSet(f.fund, r.fundCode) && inSet(f.st, r.status)
      && inSet(f.loai, r.loai) && inSet(f.loaiCt, r.loaiCt) && (!f.secret || !canSecret() || (f.secret === 'Mật') === !!r.secret)
      && (!f.open || hasOpenItems(r)) && inSet(f.src, srcLabel(r)));
  }
  /* Số ngày còn thực hiện (BR-DADT-01-02): đề tài đã kết thúc hiện "-"; Đang thực hiện bằng 0 nền đỏ, tới ngưỡng (tham số, mặc định 60 ngày) nền vàng. */
  const DAYS_WARN = 60;
  const daysOf = (r) => (ENDED.includes(r.status) || r.days == null ? null : r.days);
  const daysCell = (r) => { const d = daysOf(r); return d == null ? `<td class="r num">${dash}</td>` : `<td class="r num ${d === 0 ? 'dt-day-red' : d <= DAYS_WARN ? 'dt-day-yellow' : ''}">${d}</td>`; };
  /* Nguồn dữ liệu kèm nhãn Không còn ở nguồn (BR-DADT-04-02). */
  const srcCell = (r) => `${esc(srcLabel(r))}${r.missing ? ` ${badge('Không còn ở nguồn', 'warning')}` : ''}`;
  /* Số điều kiện đã áp — hiện trên nút khi đóng khối (ô 16). */
  const nCond = (f) => Object.keys(f).filter((k) => (Array.isArray(f[k]) ? f[k].length : !!f[k]) && (k !== 'secret' || canSecret())).length;
  const unitsOf = (block) => [...new Set(rows().filter((r) => !block || r.block === block).map((r) => r.unit))].sort((a, b) => a.localeCompare(b, 'vi'));
  const DATE_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;
  const okDate = (v) => { const m = DATE_RE.exec(v); if (!m) return false; const d = new Date(+m[3], m[2] - 1, +m[1]); return d.getDate() === +m[1] && d.getMonth() === m[2] - 1; };
  /* Kiểm tra ô ngày (SRS mục 4.5): sai định dạng, Đến < Từ → lỗi tại ô, không tìm. */
  function checkDates(d) {
    const e = {};
    ['from', 'to'].forEach((k) => { if (d[k] && !okDate(d[k])) e[k] = 'Ngày không hợp lệ, nhập theo định dạng DD/MM/YYYY.'; });
    if (!e.from && !e.to && d.from && d.to && dk(d.to) < dk(d.from)) e.to = 'Đến ngày phải lớn hơn hoặc bằng Từ ngày.';
    return e;
  }
  const CAL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="3.5" y="5" width="17" height="15.5" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  function advPanel() {
    const d = S.d;
    /* vht-calendar như Danh mục dùng chung: ô DD/MM/YYYY + icon lịch (bộ chọn ngày của trình duyệt). */
    const date = (k, label) => `<div class="vfield ${S.err[k] ? 'invalid' : ''}"><div class="lr"><label>${label}</label></div><div class="vdate"><input class="vctl" data-dtf="${k}" maxlength="10" inputmode="numeric" placeholder="DD/MM/YYYY" value="${esc(d[k])}" aria-invalid="${!!S.err[k]}">
        <button type="button" class="vdate-ic" data-dt-pick="${k}" tabindex="-1" aria-label="Chọn ngày">${CAL}</button><input type="date" class="vdate-native" data-dt-nat="${k}" tabindex="-1" aria-hidden="true"></div>
        ${S.err[k] ? `<p class="msg">${esc(S.err[k])}</p>` : ''}</div>`;
    const sel = (k, label, ph, options, o) => { const opts = options.map((v) => (typeof v === 'string' ? { value: v, label: v } : v));
      return `<div class="vfield"><div class="lr"><label>${label}</label></div>${vSelect(Object.assign({ id: 'dtf-' + k, value: d[k], clear: true, multi: Array.isArray(d[k]), searchable: opts.length > 6, placeholder: ph,
        options: opts, onChange: (v) => { d[k] = v; rerender(); } }, o))}</div>`; };
    const funds = cat('nguon-von').map((r) => ({ value: r.code, label: r.active ? r.name : `${r.name} (ngừng sử dụng)` }));
    return `<form class="adv" data-dt-adv><div class="grid3">
        ${sel('level', 'Cấp phê duyệt', 'Tất cả', catNames('cap-phe-duyet'))}
        ${sel('block', 'Khối đơn vị', 'Chọn khối đơn vị', D.blocks, { onChange: (v) => { d.block = v; if (d.unit && !unitsOf(v).includes(d.unit)) d.unit = null; rerender(); } })}
        ${sel('unit', 'Đơn vị lập ĐT/DA', 'Chọn đơn vị lập', unitsOf(d.block), { searchable: true })}
        ${window.UI.vDateRange({ label: 'Ngày QĐ đầu tư', from: ['data-dtf="from"', d.from], to: ['data-dtf="to"', d.to], err: S.err.from || S.err.to })}
        ${sel('fund', 'Nguồn vốn', 'Chọn nguồn vốn', funds)}
        ${sel('st', 'Trạng thái', 'Chọn trạng thái', Object.keys(STATUS))}
        ${sel('loai', 'Loại dự án / đề tài', 'Chọn loại dự án / đề tài', catNames('loai-dadt'), { onChange: (v) => { d.loai = v; const ok = loaiCtOf(v); d.loaiCt = d.loaiCt.filter((x) => ok.includes(x)); rerender(); } })}
        ${sel('loaiCt', 'Loại dự án (chi tiết)', 'Chọn loại dự án (chi tiết)', loaiCtOf(d.loai), { searchable: true })}
        ${canSecret() ? sel('secret', 'DA Mật / Không Mật', 'Tất cả', ['Mật', 'Không Mật']) : ''}
        ${sel('src', 'Nguồn dữ liệu', 'Chọn nguồn dữ liệu', Object.values(SRC_LABEL))}
        <div class="vfield"><div class="lr"><label>&nbsp;</label></div><label class="check"><input type="checkbox" data-dt-open ${d.open ? 'checked' : ''}> Còn khoản mục chưa đóng</label></div></div>
      <div class="acts"><button type="button" class="vbtn secondary" data-dt="reset">Đặt lại</button><button type="submit" class="vbtn primary">Tìm kiếm</button></div></form>`;
  }
  function list() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/task-management/task-management.component.html
    //       + utils/task-management-columns.utils.ts (vht-table, ô tìm kiếm phải); panel nâng cao theo profile-list (như SCR-27)
    const rs = filtered();
    const pages = Math.max(1, Math.ceil(rs.length / S.size));
    if (S.page > pages) S.page = pages;
    const from = (S.page - 1) * S.size;
    const cols = [['Trạng thái', 140, 'c'], ['Loại dự án / đề tài', 150], ['Mã dự án / đề tài', 170], ['Tên dự án / đề tài', 320], ['Đơn vị lập', 220], ['Chủ nhiệm', 160],
      ['Nguồn vốn', 190], ['Tổng dự toán (tỷ đồng)', 170, 'r'], ['TG bắt đầu', 120], ['TG kết thúc', 120], ['Số ngày còn thực hiện', 160, 'r'], ['Nguồn dữ liệu', 160]];
    const body = rs.slice(from, from + S.size).map((r, i) => `<tr class="click" data-go="${href(r.code)}">
        <td class="ord">${from + i + 1}</td><td class="c">${stBadge(r.status)}</td><td>${esc(r.loai)}</td><td><a class="link" data-go="${href(r.code)}">${esc(r.code)}</a></td>
        <td>${clamp(r.name)}</td><td>${clamp(r.unit)}</td><td>${clamp(r.owner)}</td><td>${clamp(r.fund)}</td><td class="r num">${num(r.value)}</td>
        <td class="num">${esc(r.start)}</td><td class="num">${esc(r.end)}</td>${daysCell(r)}<td>${srcCell(r)}</td></tr>`).join('');
    const info = {
      scr: 'SCR-103', name: 'Danh sách đề tài / dự án', uc: 'YC-DXMS-PROTO §2.2 · HT-DXMS-NOTE màn 1, 2 · plan T29 S6 (D-60, D-61, D-63, D-66)',
      notes: [
        '<b>Đề tài / dự án là thực thể chung, nhiệm vụ KHCN là Loại KHCN</b> (D-66). Danh mục này cũng là nguồn ô Đề tài / dự án của ĐXMS và KĐT. ĐTMS không khởi tạo đề tài / dự án (YC-DXMS-PROTO §2.1) nên không có Thêm mới, Sửa, Xoá; form Thêm mới / Cập nhật đề tài của hệ thống cũ (Note màn 3) chưa dựng (TODO).',
        'Loại KHCN: thông tin chung đồng bộ từ phân hệ KHCN — GIẢ LẬP tới khi có trả lời <code>DTMS_Q_0070</code> (KHCN FE hiện chỉ có Tổng kinh phí); <b>cần dev riêng</b>: job đồng bộ + API danh sách. Loại khác: "Nhập ở hệ thống cũ" (P-195). Danh sách hiện mọi Loại (D-61).',
        '<b>T36 (D-96)</b>: nút <b>Đồng bộ đề tài / dự án ▾</b> (khuôn nút Thao tác khác của my-task-detail), chỉ Quản trị hệ thống và TTMS (K2): <b>Đồng bộ từ KHCN</b>, <b>Đồng bộ từ HR Tool</b> mở hộp thoại Phạm vi (Thay đổi từ mốc / Toàn bộ / Một đề tài); <b>Xem lịch sử đồng bộ</b> mở SCR-109. Mỗi nguồn khoá riêng khi đang có lần chạy (Q6). Chạy nền, thông báo bắt đầu và kết quả kèm link Xem chi tiết. Nguồn dữ liệu: Đồng bộ KHCN / Đồng bộ HR Tool / Chuyển từ hệ thống cũ (bỏ Nhập theo mẫu 11/11/2026), thêm ô lọc (Q8). HR Tool cấp Loại SXKD, Dự án đầu tư (GIẢ LẬP P-227); API HR Tool cần làm thêm (P-228). SRS: <code>docs/SRS/11-srs-dong-bo-dadt</code>.',
        'Tìm kiếm theo SRS-DADT DTMS_CN_0240 (rà 11/11/2026, đối chiếu HT-DXMS-NOTE màn 1, IA-DXMS dòng 2–3, ảnh hệ thống cũ): Từ khóa (mã, Mã cũ, tên) luôn hiện và áp cùng điều kiện nâng cao; Cấp phê duyệt, Khối đơn vị → Đơn vị lập, Ngày QĐ đầu tư từ / đến (kiểm tra định dạng, Đến ≥ Từ), Nguồn vốn, Trạng thái, Loại → Loại chi tiết (chọn nhiều), DA Mật / Không Mật (chỉ người có quyền Xem đề tài Mật — GIẢ LẬP TTMS, Quản trị, Ban Giám đốc), Nguồn dữ liệu, Còn khoản mục chưa đóng (BR-DADT-02-09; mẫu 020-26-VHT-BP-C). Đóng khối vẫn giữ điều kiện, nút ghi số điều kiện. Cột theo Note màn 2; bỏ cột Hành động, mở chi tiết bằng mã (như D-43). Thêm cột Nguồn dữ liệu (D-61).',
        '<b>Nguồn giá trị ô lọc</b>: Cấp phê duyệt SCR-110, Loại dự án / đề tài SCR-111, Loại dự án (chi tiết) SCR-112 (cột Loại cha), Nguồn vốn SCR-32 — Danh mục dùng chung, gồm cả giá trị ngừng sử dụng (BR-DADT-C-13). Ba danh mục đầu <b>chưa có</b> trong ecat common-catalog bản 10/11/2026 — cần dev thêm. Nguồn vốn dùng chung Nguồn kinh phí (ecat funding-sources) hay danh mục riêng: <code>DTMS_Q_0650</code>. Khối đơn vị = đơn vị cấp Khối trên cây đơn vị (be/sso /api/v1/units có cấp, cấp trên; không có thuộc tính Khối) — GIẢ LẬP P-190, cấp nào: <code>DTMS_Q_0422</code>. Trạng thái, Nguồn dữ liệu: giá trị cố định.',
        'Tổng dự toán = tổng giá trị sau thuế của bảng dự toán nhập tại ĐTMS (D-65). Xuất Excel theo TPL-DADT-EX sheet1 (18 cột, có 6 cột danh sách không hiện: Mã SAP, Cấp phê duyệt, Nhóm, Số / Ngày QĐ, Tổng giá trị ĐTMS). Lọc Mật, Khối, Loại chi tiết không có cột tương ứng ở danh sách lẫn mẫu xuất. Note có 6 Loại, TPL-DADT-IM chỉ 4.',
        'Số ngày còn thực hiện = TG kết thúc − ngày hiện tại, hết hạn thì 0; đề tài Hoàn thành / Dừng thực hiện hiện "-". Đang thực hiện: 0 nền đỏ, ≤ 60 ngày (tham số) nền vàng (BR-DADT-01-02, như ảnh hệ thống cũ).',
        '<b>Rà 11/11/2026</b>: Nguồn dữ liệu kèm nhãn <b>Không còn ở nguồn</b> (mẫu 004-26-VHT-RDP-DS, GIẢ LẬP — chưa chặn bóc tách); Mã cũ (mẫu 005-26-VHT-BP-M, tìm được bằng từ khóa "005-25"; Chi tiết hiện "Mã cũ:" / "Được thay bởi:"). Không có tính năng Nhập từ tệp (người dùng 11/11/2026).',
      ],
      q: ['P-190', 'P-195', 'P-198', 'P-227', 'P-228'], src: 'task-management/task-management.component · /task-management · nút menu xổ: my-tasks/my-task-detail (Thao tác khác)',
    };
    return `<div class="pg">
      ${head({ title: 'Danh sách đề tài / dự án', info, right: `${window.DtSync.button()}<button type="button" class="vbtn secondary" data-dt="export">${icon('excel')} Xuất Excel</button>` })}
      <div class="vcard">
        <div class="pg-head"><span></span><div class="r">
          <label class="vsearch" style="width:264px">${icon('search')}<input id="dt-kw" maxlength="255" placeholder="Tìm kiếm theo mã, tên dự án / đề tài" value="${esc(S.kwIn)}"></label>
          <button type="button" class="vbtn ${S.adv ? 'active' : 'secondary'}" data-dt="adv">${S.adv ? 'Ẩn tìm kiếm nâng cao' : `Tìm kiếm nâng cao${nCond(S.f) ? ` (${nCond(S.f)})` : ''}`}</button></div></div>
        ${S.adv ? advPanel() : ''}
        <div class="vtable-vp"><table class="vtable" data-dt-list><thead><tr><th class="ord">STT</th>${cols.map(([h, w, a]) => `<th class="${a || ''}" style="width:${w}px;min-width:${w}px">${h}</th>`).join('')}</tr></thead>
          <tbody>${body || `<tr><td class="vtable-empty" colspan="${cols.length + 1}"><img src="assets/empty-table.svg" alt="">Không có dữ liệu</td></tr>`}</tbody></table></div>
        ${pager({ id: 'dt', total: rs.length, page: S.page, size: S.size, open: S.psOpen })}
      </div></div>`;
  }
  /* Mẫu xuất = TPL-DADT-EX sheet1 (tiền theo đồng). */
  const EXPORT_HEAD = ['STT', 'Dự án/ Đề tài/ …', 'Tên dự án/ đề tài', 'Mã dự án/ đề tài', 'Mã dự án/ đề tài SAP', 'Cấp phê duyệt', 'Nguồn vốn', 'Nhóm dự án/ đề tài', 'Số quyết định',
    'Ngày quyết định', 'Tổng dự toán được duyệt', 'Tổng Giá trị đầu tư mua sắm', 'Bắt đầu', 'Kết thúc', 'Số ngày còn lại', 'Đơn vị lập dự án/ đề tài', 'Chủ nhiệm dự án/ đề tài', 'Trạng thái'];
  const exportRow = (r, i) => [i + 1, r.loai, r.name, r.code, r.sap, r.level, r.fund, r.group, r.qdNo, r.qdDate, Math.round(r.value * 1e9), Math.round((r.dtms || 0) * 1e9),
    r.start, r.end, r.days == null ? '' : r.days, r.block ? `${r.unit} - ${r.block}` : r.unit, r.owner, r.status];
  const exportList = () => csv('Danh sach Du an De tai.csv', [['DANH SÁCH DỰ ÁN ĐỀ TÀI - TCT CÔNG NGHIỆP CÔNG NGHỆ CAO VIETTEL'], [], EXPORT_HEAD].concat(filtered().map(exportRow)));

  /* ---------- SCR-104 Chi tiết đề tài / dự án ---------- */
  const T = { code: null, tab: 'info', open: new Set(), seen: false, edit: false, draft: {} };
  /* SRS-DADT V1.4 BR-DADT-02-10 — chế độ chỉnh sửa Chi mua sắm, Trạng thái: bảng mặc định chỉ xem, TTMS bấm [Chỉnh sửa]; đổi là nháp trên màn
     (T.draft: mã dòng → { buy, done }), chưa ghi, chưa kiểm tra; [Lưu] kiểm tra mọi khoản mục rồi ghi một lần; [Hủy] bỏ nháp.
     Thật: FE giữ nháp + phiên bản từng khoản mục, BE POST /projects/{id}/cost-items/save trong một giao dịch, khóa lạc quan (be/dtms T55 L2). */
  const savedOf = (l) => ({ buy: !!l.buy, done: l.status === 'Hoàn thành' });
  const curOf = (l) => Object.assign(savedOf(l), T.edit ? T.draft[l.id] || {} : {});
  const isChanged = (l) => { const a = savedOf(l), b = curOf(l); return a.buy !== b.buy || a.done !== b.done; };
  const dirty = () => T.edit && !!T.code && D.duToanOf(T.code).some(isChanged);
  function setDraft(l, patch) {
    const v = Object.assign(curOf(l), patch), s = savedOf(l);
    if (!v.buy) v.done = false; /* bỏ Chi mua sắm thì bỏ Hoàn thành của nháp */
    if (v.buy === s.buy && v.done === s.done) delete T.draft[l.id]; else T.draft[l.id] = v;
  }
  const endEdit = () => { T.edit = false; T.draft = {}; };
  /* Dấu "đã sửa" (FE: chấm đỏ + tooltip PROJECT_MANAGEMENT.DETAIL.ESTIMATE.CHANGED). */
  const DIRTY_DOT = '<span class="dt-dirty" title="Đã sửa" aria-label="Đã sửa" data-dt-dirty></span>';
  const discardOk = () => window.Catalog.confirm({ sev: 'warning', title: 'Xác nhận', desc: 'Các thay đổi chưa lưu sẽ bị bỏ. Bạn có chắc chắn?', hl: '', cancel: 'Hủy', ok: 'Đồng ý' });
  const typeName = (t) => (D.costTypes.find(([k]) => k === t) || [t, t])[1];
  const dxmsHref = (code) => (window.Luong.isGop() ? 'luong/' : 'dxms/') + encodeURIComponent(code);
  const dxBadge = (s) => badge(window.Screens.DXMS_STATUS[s][0], window.Screens.DXMS_STATUS[s][1]);
  /* Mã kèm Mã cũ / Được thay bởi (DTMS_CN_0242 ô 4): liên kết khi đề tài đó có trên ĐTMS. */
  function codeInfo(r) {
    const all = rows(), link = (c) => (all.some((x) => x.code === c) ? `<a class="link" data-go="${href(c)}">${esc(c)}</a>` : esc(c));
    const by = all.find((x) => x.prevCode === r.code);
    return esc(r.code) + (r.prevCode ? `<br>Mã cũ: ${link(r.prevCode)}` : '') + (by ? `<br>Được thay bởi: ${link(by.code)}` : '');
  }
  /* 11/12/2026 (người dùng): Thông tin chung chia 6 khối theo nhóm trường (định danh, phân loại, phê duyệt, nội dung, đơn vị, tiến độ). Phê duyệt: mỗi
     cấp một hàng (số / ngày văn bản | người phê duyệt). Giá trị hiện đủ VND. Chỉ đổi cách xếp, trường và nguồn giữ nguyên. */
  const GAP = '<div aria-hidden="true"></div>'; /* ô trống giữ hàng: giá trị / người quyết toán bắt đầu hàng mới */
  const vnd = (n) => (n == null ? null : Math.round(n * 1e9).toLocaleString('vi-VN'));
  const block = (title, attr, cells, cls) => `<section class="vcard pad24 gen"${attr ? ' ' + attr : ''}><h3>${title}</h3><div class="ginfo ${cls || 'c3'}">${cells}</div></section>`;
  function infoTab(r) {
    return block('Thông tin chung dự án', 'data-dt-blk="dinh-danh"',
      kv('Mã đề tài / dự án', codeInfo(r)) + kv('Tên đề tài / dự án', esc(r.name), 'span2')
      + kv('Mã dự án theo KHĐT năm', esc(r.x.khdt || '')) + kv('Mã dự án SAP', esc(r.sap)) + kv('ID dự án trên cổng Đấu thầu QG', esc(r.x.portal || ''))
      + kv('Nguồn dữ liệu', esc(srcLabel(r)) + (r.missing ? ` ${badge(`Không còn ở nguồn từ ${r.missing}`, 'warning')}` : '')))
    + block('Phân loại &amp; nguồn vốn', 'data-dt-blk="phan-loai"',
      kv('Loại đề tài / dự án', esc(r.loai)) + kv('Loại (chi tiết)', esc(r.loaiCt)) + kv('Nhóm dự án', esc(r.group))
      + kv('Loại sản phẩm', esc(r.x.product || '')) + kv('Lập theo kế hoạch năm', r.x.plan == null ? null : r.x.plan ? 'Có' : 'Không') + kv('Mật / Không mật', r.secret ? 'Mật' : 'Không mật')
      + kv('Nguồn vốn', esc(r.fund)) + kv('Lĩnh vực', esc(fieldName(r.nv.field))))
    + block('Phê duyệt', 'data-dt-approve',
      kv('Cấp phê duyệt', esc(r.level), 'span3')
      + kv('Số / ngày TTr chủ trương', pair(r.x.ttrCt)) + kv('Người phê duyệt chủ trương', esc(r.x.apCt || ''))
      + kv('Số / ngày QĐ phê duyệt dự án', pair([r.qdNo, r.qdDate])) + kv('Người phê duyệt dự án', esc(r.x.apDa || ''))
      + kv('Số / ngày QĐ phê duyệt dự toán', pair(r.x.qdDt)) + kv('Người phê duyệt dự toán', esc(r.x.apDt || ''))
      + GAP + kv('Người phê duyệt quyết toán', esc(r.x.apQt || '')), 'c2')
    + block('Nội dung, quy mô &amp; địa điểm đầu tư', 'data-dt-blk="noi-dung"',
      kv('Nội dung, quy mô dự án (thông tin sản phẩm)', esc(r.x.scope || ''), 'span3') + kv('Địa điểm đầu tư', esc(r.x.place || ''), 'span3'))
    + block('Đơn vị &amp; nhân sự phụ trách', 'data-dt-blk="don-vi"',
      kv('Đơn vị lập dự án', esc(r.unit)) + kv('Khối đơn vị', esc(r.block)) + kv('Chủ nhiệm dự án', esc(r.owner)) + kv('Người phụ trách báo cáo', esc(r.x.reporter || '')))
    + block('Tiến độ &amp; giá trị đầu tư', 'data-dt-blk="tien-do"',
      kv('Tình trạng dự án', stBadge(r.status)) + kv('Thời gian bắt đầu', esc(r.start || '')) + kv('Thời gian kết thúc', esc(r.end || ''))
      + kv('Số ngày còn thực hiện', daysOf(r) == null ? null : String(daysOf(r))) + kv('Ngày nghiệm thu', esc(r.x.accept || '')) + GAP
      + kv('Tổng dự toán DA (VND)', vnd(r.value)) + kv('Tổng giá trị ĐTMS (có VAT, VND)', vnd(r.dtms || 0)));
  }
  /* T29 B15 (D-79, Huylx4 #7; thay phần chọn tay của D-72): Trạng thái khoản mục Chi mua sắm do hệ thống suy từ các ĐXMS / KĐT bóc tách khoản mục —
     Chưa mua sắm (chưa có, hoặc chỉ có bản Dừng xử lý) / Đang mua sắm (có bản đang xử lý) / Đã phê duyệt (mọi bản đã phê duyệt). TTMS chỉ đặt thêm
     Hoàn thành = không bóc tách thêm (GIẢ LẬP P-203); bỏ Hoàn thành thì về trạng thái suy. Thật: BE tính khi đọc dự toán từ bảng giữ chỗ (S4). */
  const LINE_BADGE = { 'Chưa mua sắm': 'default', 'Đang mua sắm': 'info', 'Đã phê duyệt': 'success', 'Hoàn thành': 'warning' };
  function lineState(l, us) {
    if (l.status === 'Hoàn thành') return 'Hoàn thành';
    const live = (us || []).filter((u) => u.st !== 'STOP');
    if (!live.length) return 'Chưa mua sắm';
    return live.every((u) => u.st === 'OK') ? 'Đã phê duyệt' : 'Đang mua sắm';
  }
  const lineBadge = (s) => badge(s, LINE_BADGE[s] || 'default');
  /* Ô Trạng thái trong chế độ chỉnh sửa (BR-DADT-02-04): hai lựa chọn — trạng thái suy hiện tại và Hoàn thành; đổi là nháp. */
  const stSel = (l, auto, c) => vSelect({ id: 'dts-' + l.id, value: c.done ? 'Hoàn thành' : 'auto', searchable: false,
    options: [{ value: 'auto', label: auto }, { value: 'Hoàn thành', label: 'Hoàn thành' }],
    onChange: (v) => { setDraft(l, { done: v === 'Hoàn thành' }); rerender(); } });
  const negNum = (v) => (v == null ? dash : `<span class="${v < 0 ? 't-err' : ''}">${num(v)}</span>`);
  /* 10 chỉ số (BR-DADT-02-07; nhãn, tooltip theo FE PROJECT_MANAGEMENT.DETAIL.INDICATOR.*): [nhãn, giá trị tỷ đồng | null, tooltip, âm tô đỏ].
     Tỷ lệ đã đăng ký mua = (Đã đăng ký + Đang giữ) / Giá trị chi mua sắm, 1 chữ số thập phân; Giá trị chi mua sắm = 0 thì "-". */
  const kpiRows = (t) => [
    ['Tổng dự toán (gồm VAT)', t.value], ['Giá trị chi mua sắm', t.buy],
    ['Đã đăng ký', t.ok, 'Đề xuất mua sắm, khoản đầu tư đã phê duyệt'], ['Đang giữ', t.held, 'Đề xuất mua sắm, khoản đầu tư đang xử lý'],
    ['Còn lại khả dụng', t.remain, '', true], ['Giá trị chọn thầu', t.bid], ['Giá trị chọn HĐ', t.hd], ['Giá trị sau khi tất toán HĐ', t.tt],
    ['Giá trị tiết kiệm', t.saving, 'Giá trị dự toán − Giá trị mới nhất', true],
    ['Tỷ lệ đã đăng ký mua', t.buy ? Math.round(((t.ok + t.held) / t.buy) * 1000) / 10 : null, '', false, '%'],
  ];
  const kpiText = (v, pctUnit) => (pctUnit ? String(v).replace('.', ',') + '%' : ty(v) + ' tỷ đồng');
  const kpiBlock = (t) => `<section class="vcard pad24 gen" data-dt-kpi><h3>Chỉ số thực hiện</h3><div class="ginfo c5">
      ${kpiRows(t).map(([k, v, tip, neg, pctUnit]) => kv(tip ? `<span class="dt-tip" title="${esc(tip)}">${esc(k)} ${icon('info')}</span>` : esc(k),
        v == null ? null : `<span class="${neg && v < 0 ? 't-err' : ''}">${kpiText(v, pctUnit)}</span>`)).join('')}</div></section>`;
  function duToanTab(r) {
    const lines = D.duToanOf(r.code), uses = usesOf(r.code), t = totals(r.code), tick = canTick(), editing = tick && T.edit;
    const groups = [...new Set(lines.map((l) => l.type))].sort().map((type) => {
      const ls = lines.filter((l) => l.type === type);
      return { key: 'g:' + type, kind: 'g', type, pre: ls.reduce((s, l) => s + l.pre, 0), tax: ls.reduce((s, l) => s + l.tax, 0), value: ls.reduce((s, l) => s + l.value, 0),
        children: ls.map((l) => ({ key: l.id, kind: 'l', l, s: D.duToanStats(l, uses[l.id]),
          children: uses[l.id].map((u, i) => ({ key: `${l.id}:${u.x.code}`, kind: 'u', u, n: i + 1, moc: D.duToanMocOf(l.id, u.x.code) })) })) };
    });
    /* Chi mua sắm: mờ khi chưa vào chế độ chỉnh sửa hoặc không phải TTMS; khoản mục Ngừng sử dụng chưa đánh dấu thì mờ + tooltip. */
    const buyCell = (x) => {
      const c = curOf(x.l), stop = x.l.active === false && !x.l.buy, on = editing && !stop;
      return `<span class="dt-cell"><label class="check" ${editing && stop ? 'title="Khoản mục ngừng sử dụng"' : ''}><input type="checkbox" data-dt-buy="${esc(x.l.id)}" aria-label="Chi mua sắm" ${c.buy ? 'checked' : ''} ${on ? '' : 'disabled'}></label>${editing && c.buy !== x.l.buy ? DIRTY_DOT : ''}</span>`;
    };
    /* Trạng thái: chỉ khi Chi mua sắm (theo nháp) = Có; ngoài chế độ chỉnh sửa là nhãn; khoản mục vừa đánh dấu trong nháp hiện trạng thái suy, chưa chọn Hoàn thành được. */
    const stCell = (x) => {
      const c = curOf(x.l);
      if (!c.buy) return dash;
      const auto = lineState(Object.assign({}, x.l, { status: '' }), uses[x.l.id]);
      if (!editing || !x.l.buy) return lineBadge(c.done ? 'Hoàn thành' : auto);
      return `<span class="dt-cell">${stSel(x.l, auto, c)}${c.done !== savedOf(x.l).done ? DIRTY_DOT : ''}</span>`;
    };
    const moc = (k) => cell({ l: (x) => num(x.s[k]), u: (x) => (x.moc ? num(x.moc[k]) : dash) });
    if (!T.seen) { groups.forEach((g) => T.open.add(g.key)); T.seen = true; }
    const cell = (f) => (x) => (f[x.kind] ? f[x.kind](x) : '');
    const columns = [
      { h: 'Loại chi phí / Khoản mục chi phí', w: 320, toggler: true, pin: true, cell: cell({ g: (g) => `<b>${esc(typeName(g.type))}</b>`, l: (x) => clamp(x.l.item),
        u: (x) => (x.u.kdt ? `KĐT — <a class="link" data-go="kdt/${encodeURIComponent(x.u.x.code)}">${esc(x.u.x.code)}</a>`
          : `Đợt ${x.u.dot || x.n} — <a class="link" data-go="${dxmsHref(x.u.x.code)}">${esc(x.u.x.code)}</a>`) }) },
    ].concat([
      /* T29 B15 (Huylx4 #6): số lượng đứng trước ĐVT. */
      { h: 'Khối lượng cần thực hiện', w: 150, align: 'r', cell: cell({ l: (x) => (x.l.qty == null ? dash : String(x.l.qty)) }) },
      { h: 'ĐVT', w: 80, cell: cell({ l: (x) => esc(x.l.uom || '') }) },
      { h: 'Giá trị trước thuế', w: 130, align: 'r', cell: cell({ g: (g) => num(g.pre), l: (x) => num(x.l.pre) }) },
      { h: '%VAT', w: 70, align: 'r', cell: cell({ l: (x) => x.l.vat + '%' }) },
      { h: 'Thuế GTGT', w: 110, align: 'r', cell: cell({ g: (g) => num(g.tax), l: (x) => num(x.l.tax) }) },
      { h: 'Giá trị sau thuế', w: 130, align: 'r', cell: cell({ g: (g) => num(g.value), l: (x) => num(x.l.value), u: (x) => num(x.u.value) }) },
      /* V1.4 BR-DADT-02-05: ba mốc thay cột Giá trị thực hiện; chưa có thì "-". */
      { h: 'Giá trị chọn thầu', w: 130, align: 'r', cell: moc('bid') },
      { h: 'Giá trị chọn HĐ', w: 130, align: 'r', cell: moc('hd') },
      { h: 'Giá trị sau khi tất toán HĐ', w: 150, align: 'r', cell: moc('tt') },
      { h: 'Giá trị tiết kiệm', w: 130, align: 'r', cell: cell({ l: (x) => negNum(x.s.saving), u: (x) => (x.moc ? negNum(r2((x.u.value || 0) - x.moc.latest)) : dash) }) },
      { h: 'Khối lượng đã thực hiện', w: 150, align: 'r', cell: cell({ l: (x) => (x.l.buy ? String(x.s.qty) : dash), u: (x) => (x.u.qty == null ? dash : String(x.u.qty)) }) },
      { h: 'Còn lại khả dụng', w: 130, align: 'r', cell: cell({ l: (x) => (x.l.buy ? `<span class="${x.s.remain < 0 ? 't-err' : ''}">${num(x.s.remain)}</span>` : dash) }) },
      { h: 'Chi mua sắm', w: 110, align: 'c', cell: cell({ l: buyCell }) },
      { h: 'Trạng thái', w: 190, align: 'c', cell: cell({ l: stCell, u: (x) => (x.u.kdt ? badge(window.Kdt.KDT_STAGE[x.u.stage][0], window.Kdt.KDT_STAGE[x.u.stage][1]) : dxBadge(x.u.st)) }) },
      { h: 'Ghi chú', w: 200, cell: cell({ l: (x) => clamp(x.l.note) }) },
    ]);
    /* [Chỉnh sửa] chỉ TTMS, chỉ khi đề tài có dự toán chi tiết; đang chỉnh sửa thì [Hủy], [Lưu]. */
    const editBtns = !tick || !lines.length ? '' : T.edit
      ? '<button type="button" class="vbtn secondary" data-dt-e="cancel">Hủy</button><button type="button" class="vbtn primary" data-dt-e="save">Lưu</button>'
      : `<button type="button" class="vbtn secondary" data-dt-e="edit">${icon('edit')} Chỉnh sửa</button>`;
    return `${kpiBlock(t)}
      <section class="vcard" data-dt-dutoan><div class="vcard-h"><h3>Dự toán chi phí</h3><div class="row"><span class="cap">Đơn vị tiền: tỷ đồng</span>
        ${editBtns}<button type="button" class="vbtn secondary" data-dt-x="export">${icon('excel')} Xuất Excel</button></div></div>
        ${vTreeTable({ id: 'dt-dutoan', columns, rows: groups, expanded: T.open, empty: 'Chưa có dự toán',
          onToggle: (k) => { if (T.open.has(k)) T.open.delete(k); else T.open.add(k); rerender(); } })}</section>`;
  }
  /* Xuất dự toán (DTMS_CN_0246, BR-DADT-02-08 V1.4): cùng cột với màn, ba mốc + Giá trị tiết kiệm; phần "Chỉ số thực hiện" 10 chỉ số, chỉ số "-" để trống.
     Theo giá trị đã lưu (nháp của chế độ chỉnh sửa không vào tệp). GIẢ LẬP: một tệp CSV, phần Chỉ số thực hiện nằm dưới bảng (thật: tệp Excel hai sheet). */
  function exportDuToan(code) {
    const uses = usesOf(code), v = (x) => (x == null ? '' : x);
    const head = ['STT', 'Loại chi phí', 'Khoản mục chi phí', 'Khối lượng cần thực hiện', 'ĐVT', 'Giá trị trước thuế', '%VAT', 'Thuế GTGT', 'Giá trị sau thuế',
      'Giá trị chọn thầu', 'Giá trị chọn HĐ', 'Giá trị sau khi tất toán HĐ', 'Giá trị tiết kiệm', 'Khối lượng đã thực hiện', 'Còn lại khả dụng', 'Chi mua sắm', 'Trạng thái', 'Ghi chú'];
    const body = D.duToanOf(code).map((l, i) => {
      const s = D.duToanStats(l, uses[l.id]);
      return [i + 1, typeName(l.type), l.item, l.qty, l.uom, l.pre, l.vat, l.tax, l.value, v(s.bid), v(s.hd), v(s.tt), v(s.saving),
        l.buy ? s.qty : '', l.buy ? s.remain : '', l.buy ? 'Có' : 'Không', l.buy ? lineState(l, uses[l.id]) : '', l.note];
    });
    const kpi = kpiRows(totals(code)).map(([k, x]) => [k, v(x)]);
    csv(`Du toan ${code}.csv`, [['Dự toán chi phí'], head].concat(body, [[], ['Chỉ số thực hiện'], ['Chỉ số', 'Giá trị (tỷ đồng; tỷ lệ: %)']], kpi));
  }
  function dxmsTab(r) {
    const cases = window.Screens.allCases();
    const list0 = dxmsOf(r.code).map((x) => Object.assign({ m: window.Screens.dxmsMeta(x, cases) }, x));
    return `<section class="vcard"><h3>ĐXMS liên quan</h3>
      ${table([['Trạng thái', 150, 'c'], ['Mã ĐXMS', 170], ['Tên ĐXMS', 340], ['Đợt', 70, 'c'], ['Đơn vị đề xuất', 200], ['Giá trị đề xuất (tỷ đồng)', 180, 'r'], ['Người tạo', 170], ['Ngày cập nhật', 140]], list0,
    (x) => `<td class="c">${dxBadge(x.m.state)}</td><td><a class="link" data-go="${dxmsHref(x.code)}">${esc(x.code)}</a></td><td>${clamp(x.title)}</td>
        <td class="c">${window.Screens.s5.dotOf(x) || dash}</td><td>${clamp(x.unit)}</td><td class="r num">${x.m.value != null ? ty(x.m.value) : dash}</td><td>${clamp(x.creator)}</td><td class="num">${esc(x.updated)}</td>`, 'Chưa có ĐXMS')}</section>
`;
  }
  /* T31 B2 (D-69): KĐT chọn đề tài / dự án này (D-45). Trạng thái, tổng mức vốn hiệu lực suy từ hồ sơ như SCR-54. */
  /* T45 (D-104): KĐT liên quan khi đề tài nằm trong nvs (KĐT chọn nhiều đề tài / dự án). */
  const kdtOf = (code) => Flow.kdtAll().filter((x) => (x.nvs || (x.nv ? [x.nv] : [])).includes(code));
  function kdtTab(r) {
    const K = window.Kdt, list0 = kdtOf(r.code).map((x) => Object.assign({ m: K.meta(x) }, x));
    return `<section class="vcard" data-dt-kdt><h3>KĐT liên quan</h3>
      ${table([['Trạng thái', 200, 'c'], ['Mã KĐT', 150], ['Tên KĐT', 340], ['Đơn vị đề xuất', 200], ['Mức độ KĐT', 170], ['Tổng mức vốn (tỷ đồng)', 170, 'r'], ['Người tạo', 170], ['Ngày cập nhật', 140]], list0,
    (x) => `<td class="c">${badge(K.KDT_STAGE[x.m.stage][0], K.KDT_STAGE[x.m.stage][1])}</td><td><a class="link" data-go="kdt/${encodeURIComponent(x.code)}">${esc(x.code)}</a></td><td>${clamp(x.title)}</td>
        <td>${clamp(x.unit)}</td><td>${x.m.group ? esc(D.kdtGroups[x.m.group]) : dash}</td><td class="r num">${x.m.value != null ? ty(x.m.value) : dash}</td>
        <td>${clamp(x.creator)}</td><td class="num">${esc(x.updated)}</td>`, 'Chưa có KĐT')}</section>`;
  }
  /* T31 B2 — IA dòng 4, TPL-DADT-EX Sheet2, Sheet6: gói thầu của KHLCNT lập từ ĐXMS / KĐT của đề tài; hợp đồng của gói thầu. Gói có nhiều nguồn
     (srcs) lấy giá trị phân bổ cho nguồn thuộc đề tài. Hợp đồng không qua gói thầu (Sheet3) chưa có trên prototype. */
  function thauOf(code) {
    const T = window.Thau, H = window.HopDong;
    const mine = dxmsOf(code).map((x) => ['DXMS', x.code]).concat(kdtOf(code).map((x) => ['KDT', x.code]));
    const pk = [];
    T.khAll().forEach((k) => T.pkgsOf(k).forEach((g) => {
      const hits = (g.srcs || [k.src]).filter(([kind, c]) => mine.some(([a, b]) => a === kind && b === c));
      if (hits.length) pk.push({ g: T.pkRow(g), k, hits, alloc: g.srcs ? r2(hits.reduce((s0, h) => s0 + (h[2] || 0), 0)) : g.price });
    }));
    return { pk, hd: pk.map((p) => ({ p, h: H.byPkg(p.g.code) })).filter((x) => x.h) };
  }
  function thauTab(r) {
    const T = window.Thau, H = window.HopDong, k = T.kit, { pk, hd } = thauOf(r.code);
    const srcLink = (h) => `<a class="link" data-go="${h[0] === 'KDT' ? 'kdt/' : 'dxms/'}${encodeURIComponent(h[1])}">${esc(h[1])}</a>`;
    const win = (g) => { const b = (g.bidders || []).find((x) => x[0] === g.winner); return b ? b[1] : null; };
    const qd = (kh) => (kh.docs || {}).bm03 || [];
    return `<section class="vcard" data-dt-pk><div class="vcard-h"><h3>Gói thầu</h3><span class="cap">Đơn vị tiền: tỷ đồng</span></div>
      ${table([['Trạng thái', 190, 'c'], ['Số gói thầu', 150], ['Tên gói thầu', 300], ['Nguồn', 170], ['Lĩnh vực', 170], ['Hình thức LCNT', 190], ['Giá gói thầu', 120, 'r'], ['Giá trị phân bổ', 130, 'r'],
      ['Giá trúng thầu', 130, 'r'], ['Người phụ trách', 170], ['KHLCNT', 160], ['Số / ngày QĐ phê duyệt KHLCNT', 230]], pk,
    (p) => `<td class="c">${badge(...T.pkStLabel(p.g))}</td><td><a class="link" data-go="goi-thau/${encodeURIComponent(p.g.code)}">${esc(p.g.code)}</a></td><td>${clamp(p.g.name)}</td>
        <td>${p.hits.map(srcLink).join(', ')}</td><td>${clamp(k.cat('loai-goi-thau', p.g.type))}</td><td>${clamp(k.cat('hinh-thuc-lcnt', p.g.form))}</td><td class="r num">${num(p.g.price)}</td>
        <td class="r num">${num(p.alloc)}</td><td class="r num">${win(p.g) == null ? dash : num(win(p.g))}</td><td>${clamp(p.k.owner || p.k.creator)}</td>
        <td><a class="link" data-go="khlcnt/${encodeURIComponent(p.k.code)}">${esc(p.k.code)}</a></td><td>${qd(p.k)[0] ? `${esc(qd(p.k)[0])} ngày ${esc(qd(p.k)[1])}` : dash}</td>`, 'Chưa có gói thầu')}</section>
      <section class="vcard" data-dt-hd><div class="vcard-h"><h3>Hợp đồng</h3><span class="cap">Đơn vị tiền: tỷ đồng</span></div>
      ${table([['Trạng thái', 170, 'c'], ['Mã hợp đồng', 150], ['Số hợp đồng', 190], ['Tên hợp đồng', 300], ['Gói thầu', 150], ['Ngày ký', 120], ['Đối tác ký HĐ', 220], ['Giá trị ký HĐ', 130, 'r'],
      ['Loại HĐ', 170], ['Người theo dõi HĐ', 170]], hd,
    (x) => `<td class="c">${badge(...H.HD_ST[x.h.st])}</td><td><a class="link" data-go="hop-dong/${encodeURIComponent(x.h.code)}">${esc(x.h.code)}</a></td><td>${x.h.no ? esc(x.h.no) : dash}</td>
        <td>${clamp(x.h.title)}</td><td><a class="link" data-go="goi-thau/${encodeURIComponent(x.p.g.code)}">${esc(x.p.g.code)}</a></td><td class="num">${x.h.sign ? esc(x.h.sign) : dash}</td>
        <td>${clamp(k.nccName(x.h.ncc))}</td><td class="r num">${num(x.h.value)}</td><td>${clamp(k.cat('loai-hop-dong', x.h.type))}</td><td>${clamp(x.h.owner)}</td>`, 'Chưa có hợp đồng')}</section>`;
  }
  /* Góp ý 05/11: cột tải file văn bản pháp lý (tệp bản ký; nguồn: KHCN đồng bộ / hệ thống cũ — GIẢ LẬP tên tệp). */
  const legalFile = (v) => `${String(v.no).replace(/\//g, '-')}.pdf`;
  function phapLyTab(r) {
    return `<section class="vcard"><h3>Văn bản pháp lý</h3>
      ${table([['Thao tác', 90, 'c'], ['Số văn bản', 160], ['Ngày văn bản', 130], ['Người ký', 220], ['Nội dung', 520]], r.legal || [],
    (v) => `<td class="c"><div class="acts">${iconBtn('download', 'Tải file', `data-dl="${esc(legalFile(v))}"`)}</div></td><td>${esc(v.no)}</td><td class="num">${esc(v.date)}</td><td>${clamp(v.signer)}</td><td>${clamp(v.content)}</td>`)}</section>`;
  }
  function detail(code) {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/task-management/components/task-create/task-create.component.html (mode detail) + app-tabs, vht-tree-table (@khcn-core/ui)
    const nv = D.nvOf(code);
    if (!nv) return `<div class="pg">${head({ title: 'Xem chi tiết đề tài / dự án', back: 'de-tai', lg: true })}<section class="vcard pad24"><div class="empty-t">Không tìm thấy đề tài / dự án.</div></section></div>`;
    const r = rowOf(nv);
    /* T29 B15 (D-80): tab Gói thầu / Hợp đồng ẩn theo cờ D.show.dtThau. 11/11/2026 (người dùng): tách tab KĐT liên quan riêng,
       hiện mặc định (KĐT đã trong phạm vi từ T45); cờ D.show.dtKdt vẫn tắt được khi đóng gói bản chỉ ĐXMS. */
    const tabs = [['info', 'Thông tin chung'], ['du-toan', 'Dự toán chi phí'], ['dxms', 'ĐXMS liên quan'], ['kdt', 'KĐT liên quan'],
      ['thau', 'Gói thầu / Hợp đồng'], ['phap-ly', 'Văn bản pháp lý']].filter(([k]) => (k !== 'thau' || D.show.dtThau) && (k !== 'kdt' || D.show.dtKdt));
    if (T.code !== code) Object.assign(T, { code, tab: 'info', open: new Set(), seen: false, edit: false, draft: {} });
    if (!tabs.some(([k]) => k === T.tab)) T.tab = 'info';
    const body = { info: infoTab, 'du-toan': duToanTab, dxms: dxmsTab, kdt: kdtTab, thau: thauTab, 'phap-ly': phapLyTab }[T.tab](r);
    const info = {
      scr: 'SCR-104', name: 'Chi tiết đề tài / dự án', uc: 'YC-DXMS-PROTO §2.2, §3 · HT-DXMS-NOTE màn 3–6 · TPL-DADT-EX sheet2, 5, 6 · IA-DXMS dòng 4–9 · plan T29 S6, S7 (D-60, D-64, D-65, D-66), plan T31 K3 (D-69)',
      notes: [
        'Thông tin chung chỉ xem: Loại KHCN đồng bộ từ phân hệ KHCN (GIẢ LẬP, <code>DTMS_Q_0070</code>), loại khác từ hệ thống cũ (P-195). Trường theo YC-DXMS-PROTO §2.2 (Tên, Mã, Chủ nhiệm, Đơn vị chủ trì, Tổng kinh phí, Thời gian, Lĩnh vực) và Note màn 3. Lĩnh vực chỉ YC-DXMS-PROTO có.',
        '<b>SRS-DADT V1.4</b> (11/11/2026, đối chiếu bản viết lại V3.0 — <code>docs/SRS/10-srs-dadt/doi-chieu-v3.md</code>): tab Dự toán chi phí theo DTMS_CN_0243 – 0246 — chế độ chỉnh sửa BR-DADT-02-10, ba mốc giá trị BR-DADT-02-05, 10 chỉ số BR-DADT-02-07, tệp xuất BR-DADT-02-08. Điểm V3.0 không nhận (Hoàn thành tự động, Mật, HR Tool, Đồng bộ ngay…) chờ trả lời <code>DTMS_Q_0673</code> – <code>DTMS_Q_0675</code>. Code thật đã có ở <code>fe/repo-khcn-dtms-fe</code> <code>project-management</code> (T55 L6).',
        '<b>Dự toán chi phí chỉ xem</b> (góp ý người dùng 05/11, thay phần nhập tại ĐTMS của D-65): không có Thêm mới / Sao chép / Sửa / Xoá; mọi người xem và Xuất Excel. Nguồn dữ liệu chờ trả lời P-204 (GIẢ LẬP: dữ liệu mẫu). Cột <b>Loại chi phí / Khoản mục chi phí</b> ghim khi cuộn ngang. Một bảng dự toán dùng chung với card bóc tách ở Thêm mới luồng mua sắm và Thêm mới KĐT.',
        'Khối lượng cần thực hiện = số lượng dự toán; Khối lượng đã thực hiện tính từ ĐXMS / KĐT. <b>Ba mốc</b> (BR-DADT-02-05): Giá trị chọn thầu = giá trúng thầu, Giá trị chọn HĐ = giá trị ký, Giá trị sau khi tất toán HĐ = giá trị sau tất toán, mỗi mốc × tỉ lệ của hạng mục trong gói; lấy từ Lựa chọn nhà thầu, Hợp đồng, không nhập trên ĐTMS; chưa có thì "-". <b>Giá trị tiết kiệm</b> = giá trị dự toán của phần đã có mốc − Giá trị mới nhất (tất toán, chưa có thì chọn HĐ, chưa có thì chọn thầu), âm tô đỏ. GIẢ LẬP: số mốc mẫu ở <code>D.duToanMoc</code> (đề tài NV-KHCN-2026-006 đủ ba mốc / hai mốc, NV-KHCN-2025-031 một mốc; đề tài khác "-"), chưa nối gói thầu / hợp đồng của prototype.',
        'Khuôn bảng <code>vht-tree-table</code>: Loại chi phí (PL1–PL6) → Khoản mục → <b>các đợt ĐXMS</b> của khoản mục (YC-DXMS-PROTO §3.2), mã ĐXMS mở chi tiết.',
        '<b>Chế độ chỉnh sửa</b> (BR-DADT-02-10, DTMS_CN_0244): bảng mặc định chỉ xem, kể cả TTMS. Chỉ TTMS thấy <b>[Chỉnh sửa]</b> (đề tài chưa có dự toán chi tiết thì không có nút); vào chế độ chỉnh sửa thì hộp Chi mua sắm, ô Trạng thái đổi được, hiện [Hủy], [Lưu]. Đổi là <b>nháp trên màn</b> (chấm đỏ "Đã sửa"), chưa ghi, chưa kiểm tra, khối Chỉ số chưa đổi. <b>[Lưu]</b> kiểm tra mọi khoản mục đã đổi: một khoản mục không đạt (bỏ Chi mua sắm khi còn ĐXMS / KĐT Đang giữ — BR-DADT-02-03; đánh dấu khoản mục Ngừng sử dụng) thì không ghi khoản mục nào, toast lỗi (nhiều khoản mục: mỗi khoản mục một dòng, đầu dòng là tên), giữ nháp; đạt mà có bỏ Chi mua sắm hoặc chọn Hoàn thành thì hộp xác nhận "Cập nhật khoản mục" một dòng mỗi khoản mục; đồng ý thì ghi một lần, toast "Cập nhật khoản mục thành công.". Không đổi gì thì [Lưu] chỉ thoát. <b>[Hủy]</b> bỏ nháp. Còn nháp mà chuyển tab, rời màn, tải lại thì hỏi "Các thay đổi chưa lưu sẽ bị bỏ. Bạn có chắc chắn?" (tải lại: hộp của trình duyệt). Kiểm tra phiên bản dữ liệu (khóa lạc quan) chỉ có ở code thật.',
        '<b>Chi mua sắm</b> (YC-DXMS-PROTO §3.1, BR-DADT-02-03): đơn vị đề xuất chỉ bóc tách được khoản mục đã đánh dấu (B9). Dòng không đánh dấu thì Trạng thái "-" (Note màn 4). <b>Trạng thái</b> (BR-DADT-02-04): hệ thống suy Chưa mua sắm / Đang mua sắm / Đã phê duyệt; trong chế độ chỉnh sửa TTMS chọn giữa trạng thái suy và Hoàn thành; khoản mục vừa đánh dấu trong nháp chưa chọn Hoàn thành được tới khi lưu; bỏ Chi mua sắm thì bỏ Hoàn thành. Hoàn thành thì khoản mục không còn bóc tách được ở ĐXMS / KĐT (P-203).',
        '<b>Chỉ số thực hiện — 10 chỉ số</b> (BR-DADT-02-07): Tổng dự toán, Giá trị chi mua sắm, Đã đăng ký (ĐXMS / KĐT đã phê duyệt), Đang giữ (đang xử lý), Còn lại khả dụng = chi mua sắm − đã đăng ký − đang giữ (cùng số với phần còn dùng được khi làm văn bản căn cứ, BR-DADT-C-06), ba mốc, Giá trị tiết kiệm, Tỷ lệ đã đăng ký mua = (đã đăng ký + đang giữ) / chi mua sắm. Đã đăng ký, Đang giữ, ba mốc, tiết kiệm cộng mọi khoản mục, kể cả khoản mục đã bỏ Chi mua sắm còn phần đã dùng. <b>Cần dev riêng</b>: bảng giữ chỗ dòng dự toán ↔ hạng mục ĐXMS / KĐT và truy vấn tổng hợp. Xuất Excel (BR-DADT-02-08): cùng cột với bảng + phần Chỉ số thực hiện, theo giá trị đã lưu — GIẢ LẬP một tệp CSV (thật: Excel hai sheet).',
        'Đợt của ĐXMS mẫu GIẢ LẬP; ĐXMS tạo ở Thêm mới luồng lấy từ bảng bóc tách chi phí đã lưu (chưa có số lượng — B9). Tab Văn bản pháp lý theo TPL-DADT-EX sheet5, thêm cột <b>Thao tác</b> tải file văn bản (góp ý 05/11; tên tệp GIẢ LẬP theo số văn bản).',
        '<b>11/12/2026</b> (người dùng): tab Thông tin chung chia <b>6 khối</b> — Thông tin chung dự án · Phân loại &amp; nguồn vốn · Phê duyệt (mỗi cấp một hàng: số / ngày văn bản | người phê duyệt) · Nội dung, quy mô &amp; địa điểm · Đơn vị &amp; nhân sự · Tiến độ &amp; giá trị (đủ VND). Chỉ đổi cách xếp, trường và nguồn giữ nguyên; "Đơn vị chủ trì" hiện là Đơn vị lập dự án. Code thật (<code>project-management</code>) và SRS-DADT DTMS_CN_0242 chưa theo bố cục này.',
        '<b>T31 B2</b> (IA-DXMS dòng 4–7; D-69): Thông tin chung thêm các trường IA còn thiếu — Lập theo kế hoạch năm, Loại sản phẩm, Mã dự án theo KHĐT năm, ID dự án trên cổng Đấu thầu QG, Người phụ trách báo cáo, Địa điểm đầu tư, Ngày nghiệm thu, Nội dung, quy mô dự án; card <b>Phê duyệt</b>: Số / ngày TTr chủ trương, QĐ phê duyệt dự án, QĐ phê duyệt dự toán, Người phê duyệt chủ trương / dự án / dự toán / quyết toán. "Tình trạng dự án" = Trạng thái. Người phê duyệt là <b>text</b> như IA (mặc định Tổng Giám đốc cho chủ trương, dự án) — khác SRS-KDT (người phê duyệt theo <code>profile_classification</code>). GIẢ LẬP: giá trị mẫu; IA không cho danh sách giá trị Loại sản phẩm, Nhóm dự án.',
        '<b>T31 B2</b>: tab <b>ĐXMS / KĐT liên quan</b> thêm bảng KĐT chọn đề tài này (D-45; trạng thái, nhóm, tổng mức vốn như Danh sách KĐT). Tab <b>Gói thầu / Hợp đồng</b> (IA dòng 4, TPL-DADT-EX Sheet2, Sheet6): gói thầu của các KHLCNT lập từ ĐXMS / KĐT của đề tài, gói có nhiều nguồn hiện Giá trị phân bổ cho đề tài; hợp đồng của các gói đó. Thật: truy vấn liên kết KHLCNT ↔ nguồn ↔ đề tài, không dev riêng. Hợp đồng không qua gói thầu (Sheet3) chưa có trên prototype.',
        '<b>T29 B15</b> (review Huylx4 05/11): cột Khối lượng cần thực hiện đứng trước ĐVT (#6). <b>Trạng thái khoản mục do hệ thống suy</b> từ ĐXMS / KĐT bóc tách khoản mục — Chưa mua sắm / Đang mua sắm / Đã phê duyệt; TTMS chỉ đặt thêm Hoàn thành (D-79, thay phần chọn tay của D-72). Bản demo ĐXMS <b>ẩn bảng KĐT liên quan và tab Gói thầu / Hợp đồng</b> theo cờ cấu hình (D-80; bật lại khi demo KĐT / Thầu).',
      ],
      q: ['P-195', 'P-198', 'P-203', 'P-204'], src: 'task-management/components/task-create (mode detail) · /task-management/detail/:id · @khcn-core/ui app-tabs, vht-tree-table',
    };
    return `<div class="pg">
      ${head({ title: 'Xem chi tiết đề tài / dự án', back: 'de-tai', lg: true, info })}
      <nav class="tabs dx-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" class="tab ${T.tab === k ? 'on' : ''}" role="tab" aria-selected="${T.tab === k}" data-dt-tab="${k}">${l}</button>`).join('')}</nav>
      ${body}</div>`;
  }

  /* ---------- Sự kiện ---------- */
  const onList = () => /^#\/de-tai\/?$/.test(location.hash);
  const lineOf = (id) => D.duToanOf(T.code).find((x) => x.id === id);
  document.addEventListener('click', async (e) => {
    const t = e.target;
    const tb = t.closest('[data-dt-tab]');
    if (tb) {
      if (tb.dataset.dtTab === T.tab) return;
      if (dirty() && !(await discardOk())) return;
      endEdit(); T.tab = tb.dataset.dtTab; rerender(); return;
    }
    const x = t.closest('[data-dt-x]');
    if (x) { exportDuToan(T.code); return; }
    const ed = t.closest('[data-dt-e]');
    if (ed) {
      if (!canTick()) return;
      if (ed.dataset.dtE === 'edit') { T.edit = true; T.draft = {}; rerender(); return; }
      if (ed.dataset.dtE === 'cancel') { endEdit(); rerender(); return; }
      if (ed.dataset.dtE === 'save') { await saveDraft(); return; }
    }
    if (!onList()) return;
    const pg = t.closest('[data-pager="dt"]');
    if (pg) {
      const b = t.closest('[data-pg]'), s = t.closest('[data-ps]');
      if (b) S.page = Number(b.dataset.pg);
      else if (s) { S.size = Number(s.dataset.ps); S.page = 1; S.psOpen = false; } else if (t.closest('[data-ps-open]')) S.psOpen = !S.psOpen;
      else return;
      rerender(); return;
    }
    if (S.psOpen) { S.psOpen = false; rerender(); }
    const a = t.closest('[data-dt]');
    if (!a) return;
    if (a.dataset.dt === 'export') { exportList(); return; }
    if (a.dataset.dt === 'adv') { S.adv = !S.adv; S.d = JSON.parse(JSON.stringify(S.f)); S.err = {}; }
    /* Đặt lại (ô 18): xóa từ khóa, điều kiện về giá trị khởi tạo, trang 1. */
    if (a.dataset.dt === 'reset') { S.kw = ''; S.kwIn = ''; S.d = emptyF(); S.f = emptyF(); S.err = {}; S.page = 1; }
    rerender();
  });
  /* Chi mua sắm trong chế độ chỉnh sửa: chỉ ghi nháp, không kiểm tra (BR-DADT-02-10). */
  document.addEventListener('change', (e) => {
    const c = e.target.closest && e.target.closest('[data-dt-buy]');
    if (!c) return;
    const l = lineOf(c.dataset.dtBuy);
    if (l && canTick() && T.edit) setDraft(l, { buy: c.checked });
    rerender();
  });
  /* Hộp xác nhận "Cập nhật khoản mục" (DTMS_CN_0244 ô 6): mỗi khoản mục một dòng; [Hủy] / Esc giữ nháp. */
  const confirmSave = (notes) => new Promise((resolve) => {
    const m = window.UI.vModal({ title: 'Cập nhật khoản mục', size: 'md',
      body: `<div class="dt-confirm" data-dt-confirm>${notes.map((n) => `<p>${esc(n)}</p>`).join('')}<p>Bạn có chắc chắn?</p></div>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-dt-ok>Đồng ý</button>' });
    let done = false;
    const end = (v) => { if (!done) { done = true; resolve(v); } };
    m.el.querySelector('[data-dt-ok]').onclick = () => { end(true); m.close(); };
    new MutationObserver((_, ob) => { if (!m.el.isConnected) { ob.disconnect(); end(false); } }).observe(document.body, { childList: true });
  });
  /* [Lưu] (BR-DADT-02-10): kiểm tra mọi khoản mục đã đổi theo BR-DADT-02-03, 02-04; một khoản mục không đạt thì không ghi gì, giữ nháp. */
  async function saveDraft() {
    const ch = D.duToanOf(T.code).filter(isChanged);
    if (!ch.length) { endEdit(); rerender(); return; }
    const uses = usesOf(T.code), errs = [];
    ch.forEach((l) => {
      const c = curOf(l);
      if (l.buy && !c.buy) {
        const held = uses[l.id].filter((u) => HELD.includes(u.st));
        if (held.length) errs.push([l, 'Không thể bỏ Chi mua sắm.', `Khoản mục đang được giữ bởi ${held.map((u) => u.x.code).join(', ')}.`]);
      }
      if (!l.buy && c.buy && l.active === false) errs.push([l, 'Không thể đánh dấu Chi mua sắm.', 'Khoản mục đã ngừng sử dụng, không đánh dấu Chi mua sắm được.']);
    });
    if (errs.length) {
      toast(errs.length === 1 ? `<b>${esc(errs[0][1])}</b><br>${esc(errs[0][2])}`
        : `<b>Không thể lưu</b><br>${errs.map(([l, a, b]) => `${esc(l.item)}: ${esc(a)} ${esc(b)}`).join('<br>')}`, 'error');
      return;
    }
    const notes = [];
    ch.forEach((l) => {
      const c = curOf(l), s = D.duToanStats(l, uses[l.id]);
      if (l.buy && !c.buy) notes.push(`Khoản mục ${l.item} sẽ không còn bóc tách được vào đề xuất mua sắm, khoản đầu tư và không tính vào Tổng giá trị đầu tư mua sắm.${s.ok > 0 ? ` Khoản mục đã được đăng ký ${ty(s.ok)} tỷ đồng; phần này giữ nguyên.` : ''}`);
      else if (c.done && !savedOf(l).done) notes.push(`Khoản mục ${l.item} sẽ không còn bóc tách được vào đề xuất mua sắm, khoản đầu tư.`);
    });
    if (notes.length && !(await confirmSave(notes))) return;
    ch.forEach((l) => { const c = curOf(l); D.duToanSave(T.code, Object.assign({}, l, { buy: c.buy, status: c.buy && c.done ? 'Hoàn thành' : '' })); });
    endEdit();
    toast('<b>Thành công</b><br>Cập nhật khoản mục thành công.');
    rerender();
  }
  /* Còn nháp mà rời màn (liên kết, nút quay lại, menu): hỏi trước (capture — chạy trước bộ điều hướng của app). Tải lại: hộp của trình duyệt. */
  document.addEventListener('click', async (e) => {
    const nav = e.target.closest && e.target.closest('[data-go], [data-back]');
    if (!nav || !dirty() || nav.closest('.overlay')) return;
    e.preventDefault(); e.stopPropagation();
    if (!(await discardOk())) return;
    endEdit();
    nav.click();
  }, true);
  window.addEventListener('beforeunload', (e) => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('hashchange', () => { if (T.code && !location.hash.startsWith('#/' + href(T.code))) endEdit(); });
  /* [Tìm kiếm] (ô 17): kiểm tra ô ngày, áp đồng thời từ khóa và mọi điều kiện, về trang 1. */
  function applySearch() {
    S.kw = S.kwIn.trim();
    if (S.adv) {
      S.err = checkDates(S.d);
      if (Object.keys(S.err).length) { rerender(); return; }
      S.f = JSON.parse(JSON.stringify(S.d));
    }
    S.page = 1;
    rerender();
  }
  document.addEventListener('submit', (e) => { if (e.target.matches('[data-dt-adv]')) { e.preventDefault(); applySearch(); } });
  document.addEventListener('input', (e) => {
    /* Từ khóa đang gõ giữ qua các lần vẽ lại (chọn điều kiện nâng cao), chỉ áp khi [Tìm kiếm] / Enter. */
    if (e.target.id === 'dt-kw') { S.kwIn = e.target.value; return; }
    const f = e.target.closest && e.target.closest('[data-dtf]');
    if (!f) return;
    /* Gõ số thì tự chèn dấu / (như vht-calendar ở Danh mục dùng chung). */
    const v = f.value.replace(/\D/g, '').slice(0, 8);
    f.value = [v.slice(0, 2), v.slice(2, 4), v.slice(4)].filter(Boolean).join('/');
    S.d[f.dataset.dtf] = f.value;
  });
  document.addEventListener('change', (e) => {
    if (!e.target.closest) return;
    if (e.target.matches('[data-dt-open]')) { S.d.open = e.target.checked; return; }
    const n = e.target.closest('[data-dt-nat]');
    if (n && n.value) { const [y, m, d] = n.value.split('-'); S.d[n.dataset.dtNat] = `${d}/${m}/${y}`; rerender(); }
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-dt-pick]');
    if (!b) return;
    const k = b.dataset.dtPick, nat = document.querySelector(`[data-dt-nat="${k}"]`), m = DATE_RE.exec(S.d[k] || '');
    nat.value = m ? `${m[3]}-${m[2]}-${m[1]}` : '';
    try { nat.showPicker(); } catch (err) { nat.focus(); }
  });
  /* vht-search-input: tìm khi Enter (như SCR-27). */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.id !== 'dt-kw') return;
    e.preventDefault();
    applySearch();
    const k = document.getElementById('dt-kw');
    if (k) { k.focus(); k.setSelectionRange(k.value.length, k.value.length); }
  });

  function route(parts) {
    if (parts[1] === 'dong-bo') return window.DtSync.page();
    const code = parts[1] ? decodeURIComponent(parts[1]) : null;
    return code ? detail(code) : list();
  }
  /* B9 (S8) đọc phần còn lại khả dụng và đợt ĐXMS khi bóc tách dòng dự toán vào ĐXMS. */
  /* T34 (người dùng 09/11): bản ghi Đề tài / dự án theo mã — Thông tin chung của Chi tiết luồng mua sắm (SCR-97) lấy Nguồn vốn, Số / ngày TTr, QĐ. */
  const info = (code) => { const nv = D.nvOf(code); return nv ? rowOf(nv) : null; };
  /* T37 (RV-PROTO-0911 #2): bảng bóc tách của một ĐXMS — bảng đã lưu (x.cost) hoặc dòng mẫu USES; dùng khi Điều chỉnh điền sẵn từ ĐXMS cũ. */
  function costOf(x) {
    if (!x) return [];
    if (own(x)) return x.cost.map((r) => ({ line: r.line || r.id, qty: r.qty, value: valOf(r.value), pkg: r.pkg || '' }));
    const u = USES[x.code];
    if (!u) return [];
    const lines = D.duToanOf(u.nv);
    return u.lines.map(([n, qty]) => { const l = lines.find((y) => y.id === `${u.nv}-${n}`); return l ? { line: l.id, qty: l.qty == null ? null : qty, value: r2((l.value / (l.qty || 1)) * qty), pkg: '' } : null; }).filter(Boolean);
  }
  window.DeTai = { route, usesOf, rows, href, kdtOf, thauOf, info, pair, costOf };
})();
