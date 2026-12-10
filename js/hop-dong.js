/* Quản lý hợp đồng theo Backlog W1_T10 (T16 B3, plan docs/dtms/prototype-W1T10-backlog-chuan-bi.md §2k). Màn tĩnh; riêng HĐ-2026-0052 chạy luồng (T25, D-48): dữ liệu lấy từ hồ sơ con (live()). 
   Hợp đồng là đối tượng cha (như KHLCNT): hình thành từ KQLCNT của gói thầu (MS22 bước 1) hoặc nhập từ dữ liệu cũ (Backlog 427).
   Vòng đời theo BPMN-DTMS 07/10: MS22 Thương thảo & ký → MS23 Theo dõi thực hiện (.01 Văn bản phát sinh, .02 Bàn giao, .03 Nghiệm thu, .04 Thanh lý) → MS24 Thanh toán theo đợt.
   SCR-84 #/hop-dong, SCR-85 #/hop-dong/create[/<mã gói>], SCR-86 #/hop-dong/<mã>, SCR-87 #/thoa-thuan-khung[/<mã>]. */
(function () {
  const D = window.D, Flow = window.Flow, S = window.Screens;
  const { esc, icon, ty, vSelect, badge, toast, vModal, persona } = window.UI;
  const rerender = () => window.App.render();
  const iconBtn = (ic, label, attrs) => `<button type="button" class="vbtn icon ghost" aria-label="${label}" ${attrs}>${icon(ic)}</button>`;
  const head = (o) => S.head(o);
  const K = () => window.Thau.kit;
  const T = () => window.Thau;
  const TODAY = '07/10/2026';
  const dk = (s) => { const [d, m, y] = String(s || '').split('/'); return y ? `${y}${m}${d}` : ''; };
  const days = (a, b) => { const p = (s) => { const [d, m, y] = s.split('/').map(Number); return new Date(y, m - 1, d).getTime(); }; return Math.round((p(b) - p(a)) / 86400000); };
  const r2 = (n) => Math.round(n * 1000) / 1000;
  /* [Review 28/11 Nhi #195, #196 — người dùng "theo đề xuất"] phân hệ Hợp đồng hiện / nhập tiền theo VNĐ như KĐT (Q-KDT-03); giá trị lưu vẫn tỷ đồng,
     eForm / văn bản (phụ lục, biên bản) / Báo cáo giữ tỷ đồng. Ô nhập VNĐ: chấm / khoảng trắng là phân cách nghìn, phẩy là thập phân. */
  const vnd = (t) => (t == null ? '' : Math.round(t * 1e9).toLocaleString('vi-VN'));
  const vndT = (t) => (t == null ? K().dash : vnd(t) + ' VNĐ');
  const vndIn = (sv) => { const t = String(sv == null ? '' : sv).trim().replace(/[\s.]/g, '').replace(',', '.'); return t === '' ? 0 : /^-?\d*\.?\d+$/.test(t) ? Number(t) / 1e9 : NaN; };
  const m3 = (v) => (v == null ? K().dash : vnd(v));

  /* [Kho comment 28/11 Nhi #185, trả lời 03/12] Trạng thái hợp đồng = 7 trạng thái của hệ thống cũ (HT-HD-IMG2), hệ thống tự cập nhật theo sự kiện luồng (không chọn tay):
     Soạn Hợp đồng (Lưu nháp / MS22 soạn, thương thảo) → Trình ký (MS22) → Đôn đốc giao hàng (đã ký, còn đợt bàn giao) → Nghiệm thu (giao đủ, MS23.03) → Thanh lý (MS23.04) → Hoàn thành; Hủy hợp đồng.
     Mã giữ nguyên (TT, KY, TH, TL, DONG, CD — các màn khác dùng); NT chỉ là trạng thái hiển thị, suy từ TH khi mọi đợt bàn giao đã có ngày thực tế (stOf). */
  /* [Kho comment 04/12 Nhi #501] thay 7 trạng thái hệ thống cũ bằng 5: Dự thảo (TT) · Chờ ký (KY) · Đang thực hiện (TH — gồm giao hàng, nghiệm thu, thanh toán, thanh lý chạy song song)
     · Đã hoàn thành (DONG) · Huỷ hợp đồng (CD). Mã NT / TL giữ cho màn khác đọc HD_ST[h.st], nhãn = Đang thực hiện; bộ lọc chỉ liệt kê 5 trạng thái (HD_ST5). */
  const HD_ST = { TT: ['Dự thảo', 'info'], KY: ['Chờ ký', 'warning'], TH: ['Đang thực hiện', 'success'], NT: ['Đang thực hiện', 'success'], TL: ['Đang thực hiện', 'success'], DONG: ['Đã hoàn thành', 'default'], CD: ['Huỷ hợp đồng', 'error'] };
  const HD_ST5 = ['TT', 'KY', 'TH', 'DONG', 'CD'];
  const stOf = (h) => { const s = h.stK || h.st; return ['NT', 'TL'].includes(s) ? 'TH' : s; };
  /* Giai đoạn nội bộ (không hiển thị): đã giao đủ mọi đợt bàn giao. */
  const allDelivered = (h) => (h.dl || []).length > 0 && h.dl.every((d) => d[3]);
  const HD_STEP = { TT: 'MS22 · Thương thảo, soạn thảo hợp đồng', KY: 'MS22 · Trình ký hợp đồng', TH: 'MS23 · Theo dõi thực hiện hợp đồng', TL: 'MS23.04 · Thanh lý hợp đồng', DONG: 'Kết thúc', CD: 'Kết thúc' };
  /* Review 30/11 Nhi #251, #252: Nguồn hình thành hai loại Gói thầu / Tờ trình ĐXMS (BA xác nhận nhánh Tờ trình — DX-17); Nhập từ dữ liệu cũ chỉ có ở bộ lọc. */
  const SRC_HD = { KQ: 'Gói thầu', TTR: 'Tờ trình', IMPORT: 'Nhập từ dữ liệu cũ' };

  /* ---------- Dữ liệu mẫu ----------
     Tiền: tỷ đồng (đã gồm thuế GTGT). items: [tên, ĐVT, số lượng, đơn giá (tỷ đồng), hạng mục gói thầu tương ứng]. */
  const H0 = [
    { code: 'HĐ-2026-0052', src: 'KQ', pkg: 'GT-2026-0021', mau: '1.6', title: 'Hợp đồng cung cấp dây chuyền lắp ráp bo mạch trạm thu phát', ncc: 'NCC-000009',
      jv: [['NCC-000009', 'Thành viên đứng đầu — cung cấp thiết bị', 82], ['NCC-000011', 'Thành viên — lắp đặt, chuyển giao', 18]],
      type: 'TRON_GOI', form: 'DTRR', value: 191.2, cap: 195.0, cur: 'VND', vat: 10, unit: 'Nhà máy sản xuất thử nghiệm', owner: 'Phan Văn Lộc', st: 'TT', held: 'Tạm dừng ký hợp đồng đến khi có văn bản giải quyết kiến nghị về KQLCNT (07/10/2026).',
      created: '05/10/2026', updated: '07/10/2026', exec: '210 ngày kể từ ngày hợp đồng có hiệu lực',
      items: [['Máy gắn linh kiện tốc độ cao', 'Máy', 4, 24.5], ['Lò hàn đối lưu 10 vùng nhiệt', 'Máy', 2, 9.3], ['Máy kiểm tra quang học tự động (AOI)', 'Máy', 2, 11.8], ['Máy kiểm tra X-ray 3D', 'Máy', 1, 51.0]],
      neg: { rounds: [['1', '06/10/2026', 'Phụ lục kỹ thuật (đơn vị sử dụng) và body, phụ lục giá (Phòng Hợp đồng)', 'Danh mục, cấu hình thiết bị; đơn giá theo HSDT; điều kiện thanh toán', 'Tiến độ giao hàng đợt 2; thời gian bảo hành lò hàn', 'BB-TT01-HĐ-2026-0052.pdf'],
        ['2', '07/10/2026', 'Thương thảo qua email về tiến độ và bảo hành', 'Tiến độ giao hàng đợt 2: 210 ngày', 'Bảo hành lò hàn: nhà thầu đề xuất 18 tháng (HSMT yêu cầu tối thiểu 24 tháng)', '']],
        check: [['KQLCNT', 'Giá hợp đồng bằng giá trúng thầu 191,20 tỷ đồng', 'Khớp'], ['KQLCNT', 'Phạm vi 4 hạng mục bằng phạm vi gói thầu', 'Khớp'], ['HSMT', 'Bảo hành thiết bị tối thiểu 24 tháng — dự thảo ghi 18 tháng cho lò hàn', 'Lệch'],
          ['HSDT trúng thầu', 'Tiến độ cam kết 240 ngày — dự thảo 210 ngày (rút ngắn)', 'Khớp'], ['KQLCNT', 'Loại hợp đồng Trọn gói', 'Khớp']],
        ai: ['Chưa đạt', 'Dự thảo v2 có 01 điều khoản trái HSMT (bảo hành lò hàn 18 tháng). Đề nghị thương thảo lại với nhà thầu trước khi trình ký nháy.'],
        versions: [['v1', '06/10/2026', 'Dự thảo theo mẫu hợp đồng mua sắm thiết bị (theo loại HĐ Trọn gói)', 'Phòng Hợp đồng'], ['v2', '07/10/2026', 'Cập nhật sau thương thảo vòng 2', 'Phòng Hợp đồng']],
        diff: [['Điều 5 — Tiến độ giao hàng đợt 2', '240 ngày kể từ ngày hợp đồng có hiệu lực', '210 ngày kể từ ngày hợp đồng có hiệu lực'], ['Điều 9 — Bảo hành lò hàn đối lưu', '24 tháng kể từ ngày nghiệm thu', '18 tháng kể từ ngày nghiệm thu']],
        sign: [] } },
    { code: 'HĐ-2025-0187', mau: '10', src: 'IMPORT', pkgText: 'GT-2025-0161', khText: 'KHLCNT-2025-0044', originText: 'ĐXMS-2025-0213', title: 'Hợp đồng cung cấp máy phân tích phổ và máy phân tích mạng vector', ncc: 'NCC-000008',
      type: 'TRON_GOI', form: 'DTRR', value: 45.6, cap: 47.0, cur: 'EUR', fx: 27450, vat: 10, unit: 'Phòng Chất lượng', owner: 'Bùi Minh Quang', st: 'TH', esign: false, no: '187/2025/HĐMB-VHT',
      sign: '15/12/2025', eff: '22/12/2025', end: '30/11/2026', created: '12/12/2025', updated: '05/09/2026', exec: '11 tháng kể từ ngày hợp đồng có hiệu lực',
      items: [['Máy phân tích phổ 50 GHz', 'Máy', 3, 6.2], ['Máy phân tích mạng vector 4 cổng', 'Máy', 2, 9.8], ['Bộ hiệu chuẩn điện tử', 'Bộ', 2, 1.5], ['Lắp đặt, đào tạo vận hành', 'Gói', 1, 4.4]],
      ms: [['Giao đợt 1: máy phân tích phổ', '30/04/2026', '28/04/2026', 40], ['Giao đợt 2: máy phân tích mạng vector, bộ hiệu chuẩn', '30/08/2026', null, 50], ['Lắp đặt, đào tạo vận hành', '30/10/2026', null, 10], ['Nghiệm thu tổng thể', '15/11/2026', null, 0]],
      dl: [['BG-01', 'Đợt 1', '30/04/2026', '28/04/2026', 'Phòng đo RF — Khu CNC Hòa Lạc', 'Máy phân tích phổ 50 GHz × 3', 'Đạt'], ['BG-02', 'Đợt 2', '30/08/2026', null, 'Phòng đo RF — Khu CNC Hòa Lạc', 'Máy phân tích mạng vector × 2; Bộ hiệu chuẩn × 2', null]],
      acc: [['NT-01', 'Đợt 1', '10/05/2026', 'Máy phân tích phổ 50 GHz × 3', 18.6, 'Đạt', '']],
      guar: [['BL_NH', 4.56, 10, '20/12/2025', '31/10/2026', 'Deutsche Bank AG — Chi nhánh Singapore']], adv: [['BL_NH', 13.68, '20/12/2025', '31/08/2026', 'Deutsche Bank AG — Chi nhánh Singapore', 'Đã hết hạn — đã thu hồi một phần tạm ứng']],
      warr: [['Máy phân tích phổ 50 GHz × 3', '24 tháng', '10/05/2026', '10/05/2028', 'Sửa chữa, thay thế trong 07 ngày làm việc']],
      plan: [['Tạm ứng', 'Ký hợp đồng và nộp bảo lãnh tạm ứng', 30, 13.68], ['Thanh toán đợt 1', 'Nghiệm thu đợt 1', 40, 18.6], ['Thanh toán đợt 2', 'Nghiệm thu đợt 2', 50, 22.6], ['Thanh toán cuối', 'Nghiệm thu tổng thể, hết hạn bảo hành phần giữ lại', 10, 4.4]],
      pays: [['TT-2026-0031', 'Tạm ứng', null, 13.68, 0, 0, 0, 'PAID', '05/01/2026'], ['TT-2026-0118', 'Thanh toán đợt 1', 'NT-01', 18.6, 5.58, 0, 0.93, 'PAID', '05/06/2026']],
      docs: [['Biên bản làm việc', 'BBLV-HĐ0187-02', '05/09/2026', 'Làm việc với nhà thầu về chậm giao đợt 2: nhà thầu nêu lý do chờ giấy phép xuất khẩu, cam kết giao trước 15/10/2026', null, 'Đã ký'],
        ['Biên bản phạt', 'BBP-HĐ0187-01', '07/10/2026', 'Phạt chậm giao đợt 2: 0,1%/ngày × 38 ngày × 22,60 tỷ đồng (tối đa 8% giá trị phần chậm)', -0.859, 'Dự thảo']],
      penalty: [['Phạt chậm tiến độ giao đợt 2', 0.859, 'Khấu trừ khi thanh toán đợt 2', 'Chưa khấu trừ']] },
    { code: 'HĐ-2026-0012', mau: '1.1', src: 'IMPORT', pkgText: 'GT-2026-0007', khText: 'KHLCNT-2026-0003', originText: 'ĐXMS-2025-0198', title: 'Hợp đồng cung cấp thiết bị mạng cho phòng lab kiểm thử 5G', ncc: 'NCC-000003',
      type: 'DG_DC', form: 'DTHC', value: 30.5, value0: 28.4, cap: 32.0, cur: 'VND', vat: 10, unit: 'Trung tâm Mạng lõi', owner: 'Đặng Thu Trang', st: 'TH', esign: true, no: '012/2026/HĐMB-VHT',
      sign: '20/03/2026', eff: '20/03/2026', end: '31/01/2027', end0: '31/12/2026', created: '16/03/2026', updated: '03/10/2026', exec: '10 tháng 11 ngày (sau Phụ lục 01)',
      items: [['Switch lõi 400G', 'Bộ', 5, 2.1], ['Router biên 100G', 'Bộ', 2, 4.5], ['Bộ phát lưu lượng kiểm thử', 'Bộ', 2, 5.5]],
      ms: [['Giao đợt 1: switch lõi, router biên', '30/05/2026', '25/05/2026', 45], ['Giao đợt 2: bộ phát lưu lượng', '30/09/2026', '26/09/2026', 36], ['Giao switch bổ sung (Phụ lục 01)', '30/11/2026', null, 7], ['Nghiệm thu tổng thể', '20/12/2026', null, 12]],
      dl: [['BG-01', 'Đợt 1', '30/05/2026', '25/05/2026', 'Lab 5G — Tòa nhà VHT, Hòa Lạc', 'Switch lõi 400G × 4; Router biên 100G × 2', 'Đạt'], ['BG-02', 'Đợt 2', '30/09/2026', '26/09/2026', 'Lab 5G — Tòa nhà VHT, Hòa Lạc', 'Bộ phát lưu lượng kiểm thử × 2', 'Không đạt 01 bộ'], ['BG-03', 'Bổ sung', '30/11/2026', null, 'Lab 5G — Tòa nhà VHT, Hòa Lạc', 'Switch lõi 400G × 1', null]],
      acc: [['NT-01', 'Đợt 1', '05/06/2026', 'Switch lõi × 4; Router biên × 2', 17.4, 'Đạt', ''], ['NT-02', 'Đợt 2', '03/10/2026', 'Bộ phát lưu lượng × 2', 11.0, 'Chưa đạt', '01 bộ lỗi cổng 100G số 3 — nhà thầu thay thế trong 07 ngày, nghiệm thu lại']],
      guar: [['BL_NH', 1.525, 5, '18/03/2026', '28/02/2027', 'Ngân hàng TMCP Quân đội']], warr: [['Thiết bị đợt 1', '12 tháng', '05/06/2026', '05/06/2027', 'Đổi mới thiết bị lỗi phần cứng']],
      plan: [['Thanh toán đợt 1', 'Nghiệm thu đợt 1', 57, 17.4], ['Thanh toán đợt 2', 'Nghiệm thu đợt 2', 36, 11.0], ['Thanh toán đợt 3', 'Nghiệm thu tổng thể (gồm thiết bị bổ sung)', 7, 2.1]],
      pays: [['TT-2026-0109', 'Thanh toán đợt 1', 'NT-01', 17.4, 0, 0, 0, 'PAID', '25/06/2026']],
      docs: [['Phụ lục hợp đồng', 'PL01/012/2026', '05/08/2026', 'Bổ sung 01 switch lõi 400G cho mở rộng phòng lab; gia hạn thời gian thực hiện 31 ngày', 2.1, 'Đã ký'],
        ['Biên bản làm việc', 'BBLV-HĐ0012-01', '03/10/2026', 'Thống nhất phương án thay thế bộ phát lưu lượng lỗi cổng 100G', null, 'Đã ký']],
      annex: [['Giá trị hợp đồng', '28,40 tỷ đồng', '30,50 tỷ đồng'], ['Switch lõi 400G — số lượng', '4 bộ', '5 bộ'], ['Ngày kết thúc hợp đồng', '31/12/2026', '31/01/2027']] },
    /* T67 dữ liệu demo: hợp đồng theo mẫu 1.8 (10 / 90, có tạm ứng — đã nghiệm thu chưa lập hồ sơ thanh toán) và 7.2 (100, không tạm ứng — giao hàng chậm). */
    { code: 'HĐ-2026-0058', src: 'IMPORT', mau: '1.8', pkgText: 'GT-2026-0019', khText: 'KHLCNT-2026-0008', originText: 'ĐXMS-2026-0061', title: 'Hợp đồng mở rộng bản quyền phần mềm điều khiển đo', ncc: 'NCC-000001',
      type: 'DG_CD', form: 'MSTT', value: 12.3, cap: 12.5, cur: 'VND', vat: 10, unit: 'Trung tâm Vô tuyến', owner: 'Trần Đức Hải', st: 'TH', esign: true, no: '058/2026/HĐMB-VHT',
      sign: '05/09/2026', eff: '05/09/2026', end: '05/12/2026', created: '28/08/2026', updated: '01/10/2026', exec: '30 ngày kể từ ngày hợp đồng có hiệu lực',
      items: [['Bản quyền mô-đun đo trường xa', 'Bản quyền', 6, 2.05]],
      ms: [['Bàn giao bản quyền, kích hoạt', '20/09/2026', '18/09/2026', 90], ['Nghiệm thu', '30/09/2026', '29/09/2026', 10]],
      dl: [['BG-01', 'Đợt 1', '20/09/2026', '18/09/2026', 'Phòng đo kiểm — Trung tâm Vô tuyến', 'Bản quyền mô-đun đo trường xa × 6', 'Đạt']],
      acc: [['NT-01', 'Tổng thể', '29/09/2026', 'Toàn bộ bản quyền đã kích hoạt', 12.3, 'Đạt', '']],
      guar: [['BL_NH', 0.37, 3, '04/09/2026', '05/01/2027', 'Ngân hàng TMCP Quân đội']], adv: [['BL_NH', 1.23, '04/09/2026', '31/12/2026', 'Ngân hàng TMCP Quân đội', 'Bảo lãnh tạm ứng 10% giá trị hợp đồng']],
      warr: [['Bản quyền phần mềm (hỗ trợ, cập nhật)', '12 tháng', '29/09/2026', '29/09/2027', 'Cập nhật bản vá trong 30 ngày']],
      pays: [['TT-2026-0231', 'Tạm ứng', null, 1.23, 0, 0, 0, 'PAID', '12/09/2026']], docs: [] },
    { code: 'HĐ-2026-0035', src: 'IMPORT', mau: '7.2', pkgText: 'GT-2026-0015', khText: 'KHLCNT-2026-0006', originText: 'ĐXMS-2026-0058', title: 'Hợp đồng cung cấp bộ nguồn, phụ kiện đo kiểm hiện trường', ncc: 'NCC-000010', noFile: true,
      type: 'TRON_GOI', form: 'CGTT', value: 2.4, cap: 2.6, cur: 'VND', vat: 10, unit: 'Phòng Chất lượng', owner: 'Bùi Minh Quang', st: 'TH', esign: false, no: '035/2026/HĐMB-VHT',
      sign: '20/07/2026', eff: '20/07/2026', end: '30/11/2026', created: '15/07/2026', updated: '05/10/2026', exec: '60 ngày kể từ ngày hợp đồng có hiệu lực',
      items: [['Bộ nguồn di động 2 kW', 'Bộ', 8, 0.18], ['Phụ kiện cáp, giá đỡ', 'Bộ', 8, 0.12]],
      ms: [['Giao hàng đợt 1', '20/08/2026', '18/08/2026', 50], ['Giao hàng đợt 2', '30/09/2026', null, 50]],
      dl: [['BG-01', 'Đợt 1', '20/08/2026', '18/08/2026', 'Kho Phòng Chất lượng', 'Bộ nguồn × 4; phụ kiện × 4', 'Đạt'], ['BG-02', 'Đợt 2', '30/09/2026', null, 'Kho Phòng Chất lượng', 'Bộ nguồn × 4; phụ kiện × 4', null]],
      acc: [], guar: [], warr: [['Bộ nguồn di động', '12 tháng', '18/08/2026', '18/08/2027', 'Đổi mới trong 15 ngày nếu lỗi kỹ thuật']], pays: [], docs: [] },
    { code: 'HĐ-2026-0021', src: 'IMPORT', pkgText: 'GT-2026-0011', khText: 'KHLCNT-2026-0004', originText: 'ĐXMS-2026-0031', title: 'Hợp đồng cung cấp máy chủ, lưu trữ cho phòng lab AI giai đoạn 1', ncc: 'NCC-000001',
      type: 'TRON_GOI', form: 'CGTT', value: 9.6, cap: 10.0, cur: 'VND', vat: 10, unit: 'Trung tâm Phần mềm', owner: 'Lương Thị Hạnh', st: 'TL', esign: true, no: '021/2026/HĐMB-VHT',
      sign: '15/04/2026', eff: '15/04/2026', end: '15/09/2026', created: '10/04/2026', updated: '02/10/2026', exec: '5 tháng',
      items: [['Máy chủ GPU 8 card', 'Máy', 2, 3.6], ['Hệ thống lưu trữ NVMe 200 TB', 'Hệ thống', 1, 2.4]],
      ms: [['Giao hàng, lắp đặt', '30/07/2026', '22/07/2026', 90], ['Nghiệm thu tổng thể', '10/09/2026', '10/09/2026', 10]],
      dl: [['BG-01', 'Đợt 1', '30/07/2026', '22/07/2026', 'Phòng máy chủ — Tòa nhà VHT', 'Máy chủ GPU × 2; Hệ thống lưu trữ × 1', 'Đạt']],
      acc: [['NT-01', 'Tổng thể', '10/09/2026', 'Toàn bộ hạng mục', 9.6, 'Đạt', '']],
      guar: [['BL_NH', 0.48, 5, '12/04/2026', '15/10/2026', 'Ngân hàng TMCP Ngoại thương Việt Nam']], warr: [['Máy chủ GPU, hệ thống lưu trữ', '36 tháng', '10/09/2026', '10/09/2029', 'Hỗ trợ tại chỗ 4 giờ']],
      plan: [['Thanh toán', 'Nghiệm thu tổng thể', 95, 9.12], ['Giữ lại', 'Hết thời hạn bảo hành năm đầu', 5, 0.48]],
      pays: [['TT-2026-0207', 'Thanh toán theo nghiệm thu tổng thể', 'NT-01', 9.6, 0, 0, 0.48, 'SIGN', null]],
      docs: [], liq: { cond: [['Hoàn thành giao hàng, nghiệm thu toàn bộ hạng mục', true], ['Thanh toán các đợt trước thanh lý (đợt cuối trả sau biên bản thanh lý)', false], ['Không còn vi phạm, phạt chưa xử lý', true], ['Nghĩa vụ bảo hành chuyển sang theo dõi riêng', true]],
        file: ['HSTL-2026-0009', '02/10/2026', 'Đang lập — chờ thanh toán đợt cuối (MS24) trước khi ký biên bản thanh lý'], final: 9.6 } },
    { code: 'HĐ-2025-0152', src: 'IMPORT', pkgText: 'GT-2025-0102', khText: 'KHLCNT-2025-0031', originText: 'ĐXMS-2025-0127', title: 'Hợp đồng dịch vụ bảo trì, hiệu chuẩn hệ thống buồng đo anten', ncc: 'NCC-000004',
      type: 'TRON_GOI', form: 'CDT_TT', value: 3.8, cap: 4.0, cur: 'VND', vat: 10, unit: 'Trung tâm Vô tuyến', owner: 'Nguyễn Văn Minh', st: 'DONG', esign: true, no: '152/2025/HĐDV-VHT',
      sign: '05/06/2025', eff: '05/06/2025', end: '05/06/2026', created: '30/05/2025', updated: '20/08/2026', exec: '12 tháng',
      items: [['Bảo trì định kỳ buồng đo (4 quý)', 'Quý', 4, 0.75], ['Hiệu chuẩn hệ thống đo, cấp chứng chỉ', 'Lần', 2, 0.4]],
      ms: [['Bảo trì quý III/2025', '30/09/2025', '26/09/2025', 20], ['Bảo trì quý IV/2025, hiệu chuẩn lần 1', '31/12/2025', '19/12/2025', 30], ['Bảo trì quý I/2026', '31/03/2026', '27/03/2026', 20], ['Bảo trì quý II/2026, hiệu chuẩn lần 2', '05/06/2026', '03/06/2026', 30]],
      dl: [], acc: [['NT-01', 'Quý III/2025', '02/10/2025', 'Bảo trì quý III/2025', 0.75, 'Đạt', ''], ['NT-02', 'Quý IV/2025', '24/12/2025', 'Bảo trì quý IV/2025; hiệu chuẩn lần 1', 1.15, 'Đạt', ''],
        ['NT-03', 'Quý I/2026', '31/03/2026', 'Bảo trì quý I/2026', 0.75, 'Đạt', ''], ['NT-04', 'Quý II/2026', '10/06/2026', 'Bảo trì quý II/2026 (hiệu chuẩn lần 2 không thực hiện do buồng đo đang nâng cấp)', 1.07, 'Đạt', 'Giảm trừ 0,08 tỷ đồng phần hiệu chuẩn lần 2']],
      guar: [['BL_NH', 0.19, 5, '03/06/2025', '05/07/2026', 'Ngân hàng TMCP Quân đội']], warr: [],
      plan: [['Thanh toán theo quý', 'Nghiệm thu từng quý', 100, 3.8]],
      pays: [['TT-2025-0281', 'Quý III/2025', 'NT-01', 0.75, 0, 0, 0, 'PAID', '15/10/2025'], ['TT-2026-0004', 'Quý IV/2025', 'NT-02', 1.15, 0, 0, 0, 'PAID', '08/01/2026'],
        ['TT-2026-0098', 'Quý I/2026', 'NT-03', 0.75, 0, 0, 0, 'PAID', '15/04/2026'], ['TT-2026-0161', 'Quý II/2026 (quyết toán)', 'NT-04', 1.07, 0, 0, 0, 'PAID', '15/08/2026']],
      docs: [['Biên bản làm việc', 'BBLV-HĐ0152-01', '20/05/2026', 'Thống nhất không thực hiện hiệu chuẩn lần 2, giảm trừ giá trị tương ứng khi quyết toán', -0.08, 'Đã ký']],
      liq: { cond: [['Hoàn thành giao hàng, nghiệm thu toàn bộ hạng mục', true], ['Thanh toán các đợt trước thanh lý (đợt cuối trả sau biên bản thanh lý)', true], ['Không còn vi phạm, phạt chưa xử lý', true], ['Nghĩa vụ bảo hành chuyển sang theo dõi riêng', true]],
        file: ['HSTL-2026-0007', '20/08/2026', 'Đã ký biên bản thanh lý — hợp đồng đã đóng'], final: 3.72, closed: '20/08/2026' } },
    /* 17/11 (phuctd7 "mock thêm dữ liệu cho phần Hợp đồng và Thầu"): 5 hợp đồng từ KQLCNT của gói mới (đang trình ký, đang thực hiện đúng / chậm tiến độ,
       đang thanh lý, đã thanh lý) + 9 hợp đồng nhập từ dữ liệu cũ (EUR / USD, chấm dứt do không nộp bảo đảm, phạt chậm giao, bảo đảm sắp hết hạn, hợp đồng sắp hết hạn, nghiệm thu chưa đạt). */
    { code: 'HĐ-2026-0047', src: 'KQ', pkg: 'GT-2026-0049', title: 'Hợp đồng dịch vụ kiểm định, hiệu chuẩn thiết bị đo năm 2026', ncc: 'NCC-000004',
      type: 'DG_CD', form: 'CGTT', value: 5.05, cap: 5.4, cur: 'VND', vat: 10, unit: 'Phòng Chất lượng', owner: 'Bùi Minh Quang', st: 'KY',
      created: '28/09/2026', updated: '06/10/2026', exec: '150 ngày kể từ ngày hợp đồng có hiệu lực',
      items: [['Hiệu chuẩn máy phân tích phổ, máy phát tín hiệu', 'Thiết bị', 46, 0.065], ['Kiểm định thiết bị đo điện, nguồn', 'Thiết bị', 80, 0.02575]],
      neg: { rounds: [['1', '30/09/2026', 'Phụ lục kỹ thuật (Phòng Chất lượng) và body, phụ lục giá (Phòng Hợp đồng)', 'Danh mục 126 thiết bị; đơn giá theo HSĐX; lịch hiệu chuẩn theo quý', '', 'BB-TT01-HĐ-2026-0047.pdf']],
        check: [['KQLCNT', 'Giá hợp đồng bằng giá trúng thầu 5,05 tỷ đồng', 'Khớp'], ['KQLCNT', 'Phạm vi 126 thiết bị bằng phạm vi gói thầu', 'Khớp'], ['HSYC', 'Chứng chỉ hiệu chuẩn có dấu công nhận VILAS', 'Khớp'], ['KQLCNT', 'Loại hợp đồng Theo đơn giá cố định', 'Khớp']],
        ai: ['Đạt', 'Dự thảo khớp KQLCNT, HSYC và hồ sơ đề xuất trúng thầu.'],
        versions: [['v1', '01/10/2026', 'Dự thảo theo mẫu hợp đồng dịch vụ phi tư vấn', 'Phòng Hợp đồng']], diff: [],
        sign: [['Ký soạn thảo', 'Trưởng phòng Hợp đồng', '01/10/2026', '02/10/2026', 'Đã ký'], ['Ký nháy Trung tâm Mua sắm, Đơn vị sử dụng', 'Trung tâm Mua sắm; Phòng Chất lượng', '02/10/2026', '05/10/2026', 'Đã ký'],
          ['Ký hợp đồng', 'Thủ trưởng VHT', '05/10/2026', null, 'Chờ ký']] } },
    { code: 'HĐ-2026-0014', src: 'KQ', pkg: 'GT-2026-0040', title: 'Hợp đồng cung cấp thiết bị truyền dẫn quang DWDM 400G', ncc: 'NCC-000002',
      type: 'TRON_GOI', form: 'DTRR', value: 25.1, cap: 26.4, cur: 'VND', vat: 10, unit: 'Trung tâm Mạng lõi', owner: 'Đặng Thu Trang', st: 'TH', esign: true, no: '014/2026/HĐMB-VHT',
      sign: '28/05/2026', eff: '28/05/2026', end: '31/10/2026', created: '22/05/2026', updated: '04/09/2026', exec: '150 ngày kể từ ngày hợp đồng có hiệu lực',
      items: [['Thiết bị ROADM 400G 20 hướng', 'Bộ', 4, 3.85], ['Card transponder 400G', 'Card', 16, 0.52], ['Phần mềm quản lý mạng quang', 'Bản quyền', 1, 1.38]],
      ms: [['Giao thiết bị ROADM, card transponder', '30/07/2026', '27/07/2026', 60], ['Lắp đặt, cài đặt phần mềm quản lý', '30/08/2026', '04/09/2026', 30], ['Nghiệm thu tổng thể', '15/10/2026', null, 10]],
      dl: [['BG-01', 'Đợt 1', '30/07/2026', '27/07/2026', 'Phòng lab mạng lõi — Tòa nhà VHT, Hòa Lạc', 'ROADM 400G × 4; Card transponder × 16', 'Đạt'],
        ['BG-02', 'Đợt 2', '30/08/2026', '04/09/2026', 'Phòng lab mạng lõi — Tòa nhà VHT, Hòa Lạc', 'Phần mềm quản lý mạng quang × 1', 'Đạt']],
      acc: [['NT-01', 'Đợt 1', '10/08/2026', 'ROADM 400G × 4; Card transponder × 16', 23.72, 'Đạt', '']],
      guar: [['BL_NH', 1.255, 5, '26/05/2026', '30/11/2026', 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam']], adv: [['BL_NH', 2.51, '26/05/2026', '31/10/2026', 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam', 'Bảo lãnh tạm ứng 10% giá trị hợp đồng']],
      warr: [['Thiết bị ROADM, card transponder', '36 tháng', '10/08/2026', '10/08/2029', 'Thay thế card lỗi trong 48 giờ']],
      plan: [['Tạm ứng', 'Ký hợp đồng và nộp bảo lãnh tạm ứng', 10, 2.51], ['Thanh toán đợt 1', 'Nghiệm thu đợt 1 — trừ tạm ứng tương ứng', 60, 15.06], ['Thanh toán đợt 2', 'Nghiệm thu tổng thể — trừ tạm ứng còn lại', 30, 7.53]],
      pays: [['TT-2026-0142', 'Tạm ứng', null, 2.51, 0, 0, 0, 'PAID', '05/06/2026'], ['TT-2026-0219', 'Thanh toán đợt 1', 'NT-01', 16.73, 1.67, 0, 0, 'PAID', '28/08/2026']],
      docs: [['Biên bản làm việc', 'BBLV-HĐ0014-01', '25/08/2026', 'Thống nhất lùi lắp đặt phần mềm quản lý 05 ngày do phòng lab chưa bàn giao mặt bằng — không phạt nhà thầu', null, 'Đã ký']],
      qty: { 'BG-01': [[0, 4], [1, 16]], 'BG-02': [[2, 1]], 'NT-01': [[0, 4], [1, 16]] } },
    { code: 'HĐ-2026-0016', src: 'KQ', pkg: 'GT-2026-0041', title: 'Hợp đồng cung cấp module quang, dây nhảy quang', ncc: 'NCC-000001',
      type: 'TRON_GOI', form: 'CGTT', value: 3.86, cap: 4.2, cur: 'VND', vat: 10, unit: 'Trung tâm Mạng lõi', owner: 'Đặng Thu Trang', st: 'TL', esign: true, no: '016/2026/HĐMB-VHT',
      sign: '15/05/2026', eff: '15/05/2026', end: '30/06/2026', created: '11/05/2026', updated: '30/09/2026', exec: '45 ngày kể từ ngày hợp đồng có hiệu lực',
      items: [['Module quang QSFP-DD 400G', 'Cái', 32, 0.105], ['Dây nhảy quang LC-LC 5 m', 'Sợi', 100, 0.005]],
      ms: [['Giao hàng', '15/06/2026', '12/06/2026', 100]],
      dl: [['BG-01', 'Đợt 1', '15/06/2026', '12/06/2026', 'Kho Trung tâm Mạng lõi', 'Module quang × 32; Dây nhảy quang × 100', 'Đạt']],
      acc: [['NT-01', 'Tổng thể', '19/06/2026', 'Toàn bộ hạng mục', 3.86, 'Đạt', '']], guar: [],
      warr: [['Module quang QSFP-DD 400G', '12 tháng', '19/06/2026', '19/06/2027', 'Đổi mới trong 07 ngày']],
      plan: [['Thanh toán', 'Bàn giao và nghiệm thu', 100, 3.86]],
      pays: [['TT-2026-0168', 'Thanh toán theo nghiệm thu', 'NT-01', 3.86, 0, 0, 0, 'PAID', '10/07/2026']], docs: [],
      liq: { cond: [['Hoàn thành giao hàng, nghiệm thu toàn bộ hạng mục', true], ['Thanh toán các đợt trước thanh lý (đợt cuối trả sau biên bản thanh lý)', true], ['Không còn vi phạm, phạt chưa xử lý', true], ['Nghĩa vụ bảo hành chuyển sang theo dõi riêng', false]],
        file: ['HSTL-2026-0011', '30/09/2026', 'Đang lập — chờ nhà thầu xác nhận cam kết bảo hành sau thanh lý'], final: 3.86 },
      qty: { 'BG-01': [[0, 32], [1, 100]], 'NT-01': [[0, 32], [1, 100]] } },
    { code: 'HĐ-2026-0018', src: 'KQ', pkg: 'GT-2026-0042', title: 'Hợp đồng tư vấn thẩm tra thiết kế vi mạch ASIC 28 nm', ncc: 'NCC-000006',
      type: 'THOI_GIAN', form: 'DTHC', value: 9.2, cap: 9.5, cur: 'VND', vat: 10, unit: 'Trung tâm Thiết kế vi mạch', owner: 'Trịnh Quốc Việt', st: 'TH', esign: true, no: '018/2026/HĐTV-VHT',
      sign: '06/07/2026', eff: '06/07/2026', end: '31/01/2027', created: '29/06/2026', updated: '02/10/2026', exec: '180 ngày kể từ ngày hợp đồng có hiệu lực',
      items: [['Thẩm tra thiết kế RTL, kiểm chứng chức năng', 'Tháng chuyên gia', 20, 0.31], ['Thẩm tra thiết kế vật lý, timing sign-off', 'Tháng chuyên gia', 12, 0.25]],
      ms: [['Báo cáo thẩm tra RTL đợt 1', '31/08/2026', '28/08/2026', 30], ['Báo cáo thẩm tra RTL đợt 2', '30/09/2026', null, 30], ['Báo cáo timing sign-off', '30/11/2026', null, 30], ['Báo cáo tổng hợp, bàn giao', '15/01/2027', null, 10]],
      dl: [], acc: [['NT-01', 'Đợt 1', '04/09/2026', 'Báo cáo thẩm tra RTL đợt 1 (6 tháng chuyên gia)', 1.86, 'Đạt', '']],
      guar: [['BL_NH', 0.276, 3, '03/07/2026', '28/02/2027', 'Ngân hàng TMCP Kỹ thương Việt Nam']], adv: [['BL_NH', 0.92, '03/07/2026', '31/12/2026', 'Ngân hàng TMCP Kỹ thương Việt Nam', 'Bảo lãnh tạm ứng 10% giá trị hợp đồng']],
      warr: [], plan: [['Tạm ứng', 'Ký hợp đồng và nộp bảo lãnh tạm ứng', 10, 0.92], ['Thanh toán theo tháng chuyên gia', 'Nghiệm thu từng báo cáo thẩm tra — trừ tạm ứng tương ứng', 90, 8.28]],
      pays: [['TT-2026-0187', 'Tạm ứng', null, 0.92, 0, 0, 0, 'PAID', '15/07/2026'], ['TT-2026-0241', 'Thanh toán đợt 1', 'NT-01', 1.86, 0.186, 0, 0, 'PAY', null]],
      docs: [['Biên bản làm việc', 'BBLV-HĐ0018-01', '02/10/2026', 'Nhà thầu đề nghị lùi báo cáo RTL đợt 2 đến 20/10/2026 do Chủ đầu tư đổi netlist; chờ đơn vị sử dụng xác nhận nguyên nhân', null, 'Dự thảo']] },
    { code: 'HĐ-2026-0023', src: 'KQ', pkg: 'GT-2026-0043', title: 'Hợp đồng đào tạo quy trình thiết kế vật lý (physical design)', ncc: 'NCC-000011',
      type: 'TRON_GOI', form: 'CDT_RG', value: 1.55, cap: 1.6, cur: 'VND', vat: 10, unit: 'Trung tâm Thiết kế vi mạch', owner: 'Trịnh Quốc Việt', st: 'DONG', esign: true, no: '023/2026/HĐDV-VHT',
      sign: '01/06/2026', eff: '01/06/2026', end: '31/07/2026', created: '27/05/2026', updated: '20/08/2026', exec: '60 ngày kể từ ngày hợp đồng có hiệu lực',
      items: [['Khoá đào tạo thiết kế vật lý nâng cao', 'Khoá', 2, 0.7], ['Tài liệu, bài thực hành', 'Bộ', 30, 0.005]],
      ms: [['Khoá 1', '30/06/2026', '26/06/2026', 50], ['Khoá 2', '31/07/2026', '24/07/2026', 50]], dl: [],
      acc: [['NT-01', 'Khoá 1', '29/06/2026', 'Khoá đào tạo 1; tài liệu × 15', 0.775, 'Đạt', ''], ['NT-02', 'Khoá 2', '28/07/2026', 'Khoá đào tạo 2; tài liệu × 15', 0.775, 'Đạt', '']],
      guar: [], warr: [], plan: [['Tạm ứng', 'Ký hợp đồng', 10, 0.155], ['Thanh toán', 'Nghiệm thu từng khoá — trừ tạm ứng tương ứng', 90, 1.395]],
      pays: [['TT-2026-0151', 'Tạm ứng', null, 0.155, 0, 0, 0, 'PAID', '08/06/2026'], ['TT-2026-0176', 'Khoá 1', 'NT-01', 0.775, 0.0775, 0, 0, 'PAID', '10/07/2026'],
        ['TT-2026-0203', 'Khoá 2 (quyết toán)', 'NT-02', 0.775, 0.0775, 0, 0, 'PAID', '12/08/2026']], docs: [],
      liq: { cond: [['Hoàn thành giao hàng, nghiệm thu toàn bộ hạng mục', true], ['Thanh toán các đợt trước thanh lý (đợt cuối trả sau biên bản thanh lý)', true], ['Không còn vi phạm, phạt chưa xử lý', true], ['Nghĩa vụ bảo hành chuyển sang theo dõi riêng', true]],
        file: ['HSTL-2026-0010', '20/08/2026', 'Đã ký biên bản thanh lý — hợp đồng đã đóng'], final: 1.55, closed: '20/08/2026' },
      qty: { 'NT-01': [[0, 1], [1, 15]], 'NT-02': [[0, 1], [1, 15]] } },
    { code: 'HĐ-2026-0039', src: 'IMPORT', mau: '10', pkgText: 'GT-2026-0017', khText: 'KHLCNT-2026-0008', originText: 'ĐXMS-2026-0061', title: 'Hợp đồng cung cấp hệ thống đo kiểm giao thức O-RAN', ncc: 'NCC-000003',
      type: 'TRON_GOI', form: 'DTRR', value: 52.8, cap: 55.0, cur: 'USD', fx: 25400, vat: 10, unit: 'Trung tâm Vô tuyến', owner: 'Nguyễn Văn Minh', st: 'TH', esign: false, no: '039/2026/HĐMB-VHT',
      sign: '10/07/2026', eff: '20/07/2026', end: '20/04/2027', created: '03/07/2026', updated: '06/10/2026', exec: '9 tháng kể từ ngày hợp đồng có hiệu lực',
      items: [['Hệ thống mô phỏng O-DU / O-RU', 'Hệ thống', 1, 31.5], ['Bộ kiểm thử giao diện fronthaul', 'Bộ', 3, 5.6], ['Đào tạo, chuyển giao', 'Gói', 1, 4.5]],
      ms: [['Giao bộ kiểm thử fronthaul', '30/09/2026', '22/09/2026', 30], ['Giao hệ thống mô phỏng O-DU / O-RU', '15/12/2026', null, 60], ['Đào tạo, nghiệm thu tổng thể', '31/03/2027', null, 10]],
      dl: [['BG-01', 'Đợt 1', '30/09/2026', '22/09/2026', 'Lab O-RAN — Tòa nhà VHT, Hòa Lạc', 'Bộ kiểm thử fronthaul × 3', 'Đạt'], ['BG-02', 'Đợt 2', '15/12/2026', null, 'Lab O-RAN — Tòa nhà VHT, Hòa Lạc', 'Hệ thống mô phỏng O-DU / O-RU × 1', null]],
      acc: [['NT-01', 'Đợt 1', '02/10/2026', 'Bộ kiểm thử fronthaul × 3', 16.8, 'Đạt', '']],
      guar: [['BL_NH', 5.28, 10, '15/07/2026', '20/06/2027', 'Standard Chartered Bank — Chi nhánh Singapore']], adv: [['BL_NH', 10.56, '15/07/2026', '31/12/2026', 'Standard Chartered Bank — Chi nhánh Singapore', 'Bảo lãnh tạm ứng 20% giá trị hợp đồng']],
      warr: [['Bộ kiểm thử fronthaul × 3', '24 tháng', '02/10/2026', '02/10/2028', 'Thay thế trong 15 ngày']],
      plan: [['Tạm ứng', 'Ký hợp đồng, nộp bảo lãnh tạm ứng', 20, 10.56], ['Thanh toán theo nghiệm thu', 'Nghiệm thu từng đợt — trừ tạm ứng tương ứng', 70, 36.96], ['Thanh toán cuối', 'Nghiệm thu tổng thể', 10, 5.28]],
      pays: [['TT-2026-0198', 'Tạm ứng', null, 10.56, 0, 0, 0, 'PAID', '30/07/2026'], ['TT-2026-0244', 'Thanh toán đợt 1', 'NT-01', 16.8, 3.36, 0, 0, 'DRAFT', null]], docs: [],
      qty: { 'BG-01': [[1, 3]], 'NT-01': [[1, 3]] } },
    { code: 'HĐ-2026-0031', src: 'IMPORT', mau: '7.1', pkgText: 'GT-2026-0014', khText: 'KHLCNT-2026-0003', originText: 'ĐXMS-2025-0198', title: 'Hợp đồng cung cấp máy tính trạm thiết kế và màn hình chuyên dụng', ncc: 'NCC-000002',
      type: 'TRON_GOI', form: 'CGTT', value: 4.62, cap: 4.8, cur: 'VND', vat: 10, unit: 'Trung tâm Thiết kế vi mạch', owner: 'Trịnh Quốc Việt', st: 'TL', esign: true, no: '031/2026/HĐMB-VHT',
      sign: '04/05/2026', eff: '04/05/2026', end: '04/08/2026', created: '28/04/2026', updated: '01/10/2026', exec: '60 ngày kể từ ngày hợp đồng có hiệu lực',
      items: [['Máy tính trạm thiết kế (32 nhân, RAM 256 GB)', 'Máy', 8, 0.48], ['Màn hình 32 inch 4K hiệu chuẩn màu', 'Cái', 16, 0.04875]],
      ms: [['Giao hàng, cài đặt', '15/06/2026', '12/06/2026', 90], ['Nghiệm thu', '25/06/2026', '24/06/2026', 10]],
      dl: [['BG-01', 'Đợt 1', '15/06/2026', '12/06/2026', 'Trung tâm Thiết kế vi mạch — Tòa nhà VHT', 'Máy tính trạm × 8; Màn hình × 16', 'Đạt']],
      acc: [['NT-01', 'Tổng thể', '24/06/2026', 'Toàn bộ hạng mục', 4.62, 'Đạt', '']],
      guar: [['BL_NH', 0.139, 3, '02/05/2026', '04/09/2026', 'Ngân hàng TMCP Quân đội']], warr: [['Máy tính trạm, màn hình', '36 tháng', '24/06/2026', '24/06/2029', 'Bảo hành tại chỗ ngày làm việc kế tiếp']],
      plan: [['Tạm ứng', 'Ký hợp đồng và nộp bảo lãnh tạm ứng', 10, 0.462], ['Thanh toán', 'Bàn giao và nghiệm thu — trừ tạm ứng', 90, 4.158]],
      pays: [['TT-2026-0121', 'Tạm ứng', null, 0.462, 0, 0, 0, 'PAID', '12/05/2026'], ['TT-2026-0172', 'Thanh toán', 'NT-01', 4.62, 0.462, 0, 0, 'PAID', '10/07/2026']], docs: [],
      liq: { cond: [['Hoàn thành giao hàng, nghiệm thu toàn bộ hạng mục', true], ['Thanh toán các đợt trước thanh lý (đợt cuối trả sau biên bản thanh lý)', true], ['Không còn vi phạm, phạt chưa xử lý', true], ['Nghĩa vụ bảo hành chuyển sang theo dõi riêng', true]],
        file: ['HSTL-2026-0012', '01/10/2026', 'Đang lập — chờ ký biên bản thanh lý'], final: 4.62 },
      qty: { 'BG-01': [[0, 8], [1, 16]], 'NT-01': [[0, 8], [1, 16]] } },
    { code: 'HĐ-2026-0027', src: 'IMPORT', mau: '1.8', pkgText: 'GT-2025-0229', khText: 'KHLCNT-2025-0066', originText: 'ĐXMS-2025-0258', title: 'Hợp đồng cung cấp bản quyền phần mềm mô phỏng điện từ trường 3D', ncc: 'NCC-000001',
      type: 'TRON_GOI', form: 'CDT_TT', value: 7.8, cap: 8.0, cur: 'VND', vat: 10, unit: 'Trung tâm Vô tuyến', owner: 'Trần Đức Hải', st: 'TH', esign: true, no: '027/2026/HĐMB-VHT',
      sign: '20/04/2026', eff: '20/04/2026', end: '20/04/2027', created: '14/04/2026', updated: '29/09/2026', exec: '12 tháng (thuê bao bản quyền)',
      items: [['Bản quyền phần mềm mô phỏng điện từ trường 3D (thuê bao năm)', 'Bản quyền', 4, 1.65], ['Mô-đun tối ưu anten mảng', 'Bản quyền', 2, 0.6]],
      ms: [['Kích hoạt bản quyền', '30/04/2026', '24/04/2026', 90], ['Nghiệm thu', '10/05/2026', '08/05/2026', 10]],
      dl: [['BG-01', 'Đợt 1', '30/04/2026', '24/04/2026', 'Trung tâm Vô tuyến (kích hoạt trực tuyến)', 'Bản quyền mô phỏng × 4; Mô-đun tối ưu × 2', 'Đạt']],
      acc: [['NT-01', 'Tổng thể', '08/05/2026', 'Toàn bộ bản quyền đã kích hoạt', 7.8, 'Đạt', '']],
      guar: [['BL_NH', 0.234, 3, '18/04/2026', '20/05/2027', 'Ngân hàng TMCP Quân đội']], adv: [['BL_NH', 0.78, '18/04/2026', '31/05/2026', 'Ngân hàng TMCP Quân đội', 'Đã hết hạn — đã thu hồi toàn bộ tạm ứng']],
      warr: [['Bản quyền phần mềm (hỗ trợ kỹ thuật, cập nhật)', '12 tháng', '08/05/2026', '20/04/2027', 'Phản hồi sự cố trong 01 ngày làm việc']],
      pays: [['TT-2026-0103', 'Tạm ứng', null, 0.78, 0, 0, 0, 'PAID', '28/04/2026'], ['TT-2026-0131', 'Thanh toán', 'NT-01', 7.8, 0.78, 0, 0, 'PAID', '05/06/2026']],
      docs: [['Phụ lục hợp đồng', 'PL01/027/2026', '29/09/2026', 'Bổ sung 01 bản quyền mô phỏng cho nhóm anten mảng pha, thời hạn đến 20/04/2027', 1.65, 'Dự thảo']],
      qty: { 'BG-01': [[0, 4], [1, 2]], 'NT-01': [[0, 4], [1, 2]] } },
    { code: 'HĐ-2026-0009', src: 'IMPORT', mau: '3.0', pkgText: 'GT-2025-0233', khText: 'KHLCNT-2025-0072', originText: 'ĐXMS-2025-0263', title: 'Hợp đồng dịch vụ bảo trì hệ thống UPS, máy phát điện năm 2026', ncc: 'NCC-000011',
      type: 'TRON_GOI', form: 'CDT_RG', value: 2.88, cap: 3.0, cur: 'VND', vat: 10, unit: 'Nhà máy sản xuất thử nghiệm', owner: 'Phan Văn Lộc', st: 'TH', esign: true, no: '009/2026/HĐDV-VHT',
      sign: '05/01/2026', eff: '05/01/2026', end: '31/12/2026', created: '29/12/2025', updated: '04/10/2026', exec: '12 tháng',
      items: [['Bảo trì định kỳ UPS 400 kVA', 'Quý', 4, 0.42], ['Bảo trì máy phát điện 1.250 kVA', 'Quý', 4, 0.3]],
      ms: [['Bảo trì quý I/2026', '31/03/2026', '27/03/2026', 25], ['Bảo trì quý II/2026', '30/06/2026', '26/06/2026', 25], ['Bảo trì quý III/2026', '30/09/2026', '29/09/2026', 25], ['Bảo trì quý IV/2026', '31/12/2026', null, 25]],
      dl: [], acc: [['NT-01', 'Quý I/2026', '02/04/2026', 'Bảo trì quý I/2026', 0.72, 'Đạt', ''], ['NT-02', 'Quý II/2026', '01/07/2026', 'Bảo trì quý II/2026', 0.72, 'Đạt', ''],
        ['NT-03', 'Quý III/2026', '03/10/2026', 'Bảo trì quý III/2026', 0.72, 'Chưa đạt', 'Máy phát điện chưa đạt thử tải 100% — nhà thầu thay bộ lọc nhiên liệu, thử lại trước 15/10/2026']],
      guar: [['BL_NH', 0.144, 5, '02/01/2026', '31/01/2027', 'Ngân hàng TMCP Quân đội']], warr: [],
      plan: [['Thanh toán theo quý', 'Nghiệm thu từng quý', 100, 2.88]],
      pays: [['TT-2026-0101', 'Quý I/2026', 'NT-01', 0.72, 0, 0, 0, 'PAID', '15/04/2026'], ['TT-2026-0183', 'Quý II/2026', 'NT-02', 0.72, 0, 0, 0, 'PAID', '15/07/2026']], docs: [],
      qty: { 'NT-01': [[0, 1], [1, 1]], 'NT-02': [[0, 1], [1, 1]], 'NT-03': [[0, 1], [1, 1]] } },
    { code: 'HĐ-2026-0003', src: 'IMPORT', mau: '1.2', pkgText: 'GT-2025-0214', khText: 'KHLCNT-2025-0061', originText: 'ĐXMS-2025-0252', title: 'Hợp đồng cung cấp nguồn DC lập trình và tải điện tử', ncc: 'NCC-000004',
      type: 'TRON_GOI', form: 'CGTT', value: 3.36, cap: 3.5, cur: 'VND', vat: 10, unit: 'Nhà máy sản xuất thử nghiệm', owner: 'Phan Văn Lộc', st: 'TH', esign: true, no: '003/2026/HĐMB-VHT',
      sign: '14/01/2026', eff: '14/01/2026', end: '15/11/2026', created: '09/01/2026', updated: '18/09/2026', exec: '10 tháng kể từ ngày hợp đồng có hiệu lực',
      items: [['Nguồn DC lập trình 1,5 kW', 'Bộ', 12, 0.18], ['Tải điện tử DC 600 W', 'Bộ', 12, 0.1]],
      ms: [['Giao hàng đợt 1', '31/03/2026', '27/03/2026', 50], ['Giao hàng đợt 2', '15/09/2026', '11/09/2026', 50]],
      dl: [['BG-01', 'Đợt 1', '31/03/2026', '27/03/2026', 'Xưởng lắp ráp — Nhà máy sản xuất thử nghiệm', 'Nguồn DC × 6; Tải điện tử × 6', 'Đạt'],
        ['BG-02', 'Đợt 2', '15/09/2026', '11/09/2026', 'Xưởng lắp ráp — Nhà máy sản xuất thử nghiệm', 'Nguồn DC × 6; Tải điện tử × 6', 'Đạt']],
      acc: [['NT-01', 'Đợt 1', '03/04/2026', 'Nguồn DC × 6; Tải điện tử × 6', 1.68, 'Đạt', ''], ['NT-02', 'Đợt 2', '17/09/2026', 'Nguồn DC × 6; Tải điện tử × 6', 1.68, 'Đạt', '']],
      guar: [['BL_NH', 0.168, 5, '12/01/2026', '15/12/2026', 'Ngân hàng TMCP Á Châu']], warr: [['Nguồn DC, tải điện tử', '24 tháng', '17/09/2026', '17/09/2028', 'Đổi mới trong 10 ngày']],
      plan: [['Thanh toán đợt 1', 'Nghiệm thu đợt 1', 50, 1.68], ['Thanh toán đợt 2', 'Nghiệm thu đợt 2', 50, 1.68]],
      pays: [['TT-2026-0094', 'Thanh toán đợt 1', 'NT-01', 1.68, 0, 0, 0, 'PAID', '20/04/2026'], ['TT-2026-0236', 'Thanh toán đợt 2', 'NT-02', 1.68, 0, 0, 0, 'DRAFT', null]], docs: [],
      qty: { 'BG-01': [[0, 6], [1, 6]], 'BG-02': [[0, 6], [1, 6]], 'NT-01': [[0, 6], [1, 6]], 'NT-02': [[0, 6], [1, 6]] } },
    { code: 'HĐ-2025-0266', src: 'IMPORT', mau: '3.0', pkgText: 'GT-2025-0199', khText: 'KHLCNT-2025-0057', originText: 'ĐXMS-2025-0244', title: 'Hợp đồng dịch vụ bảo trì hệ thống điện nhẹ toà nhà R&D', ncc: 'NCC-000007',
      type: 'TRON_GOI', form: 'CGTT', value: 2.1, cap: 2.3, cur: 'VND', vat: 10, unit: 'Nhà máy sản xuất thử nghiệm', owner: 'Phan Văn Lộc', st: 'CD', esign: false, no: '266/2025/HĐDV-VHT',
      sign: '10/11/2025', eff: '10/11/2025', end: '10/11/2026', created: '05/11/2025', updated: '05/01/2026', exec: '12 tháng',
      items: [['Bảo trì hệ thống điện nhẹ (camera, kiểm soát ra vào, báo cháy)', 'Quý', 4, 0.525]],
      ms: [], dl: [], acc: [], guar: [], warr: [], pays: [],
      docs: [['Văn bản khác', 'CV-0012/VHT-HĐ', '25/11/2025', 'Thông báo nhà thầu vi phạm: quá hạn 15 ngày chưa nộp bảo đảm thực hiện hợp đồng', null, 'Đã ký'],
        ['Biên bản làm việc', 'BBLV-HĐ0266-01', '05/12/2025', 'Nhà thầu xác nhận không thu xếp được bảo lãnh ngân hàng; hai bên thống nhất chấm dứt hợp đồng trước thời hạn', null, 'Đã ký'],
        ['Văn bản khác', '0004/QĐ-VHT', '05/01/2026', 'Quyết định chấm dứt hợp đồng; chuyển xử lý vi phạm nhà thầu (0415/QĐ-VHT ngày 02/01/2026)', null, 'Đã ký']] },
    { code: 'HĐ-2025-0241', src: 'IMPORT', mau: '8.1', pkgText: 'GT-2025-0034', khText: 'KHLCNT-2025-0009', originText: 'ĐXMS-2025-0041', title: 'Hợp đồng dịch vụ vận chuyển trạm đo kiểm lưu động năm 2025', ncc: 'NCC-000005',
      type: 'DG_CD', form: 'CDT_RG', value: 1.25, cap: 1.3, cur: 'VND', vat: 10, unit: 'Trung tâm Vô tuyến', owner: 'Nguyễn Văn Minh', st: 'DONG', esign: true, no: '241/2025/HĐDV-VHT',
      sign: '03/03/2025', eff: '03/03/2025', end: '31/12/2025', created: '25/02/2025', updated: '20/02/2026', exec: '10 tháng',
      items: [['Vận chuyển trạm đo lưu động nội tỉnh', 'Chuyến', 20, 0.025], ['Vận chuyển trạm đo lưu động liên tỉnh', 'Chuyến', 15, 0.05]],
      ms: [['Vận chuyển 6 tháng đầu năm 2025', '30/06/2025', '30/06/2025', 45], ['Vận chuyển 6 tháng cuối năm 2025', '31/12/2025', '26/12/2025', 55]], dl: [],
      acc: [['NT-01', '6 tháng đầu năm', '05/07/2025', '16 chuyến (9 nội tỉnh, 7 liên tỉnh)', 0.575, 'Đạt', ''], ['NT-02', '6 tháng cuối năm', '05/01/2026', '17 chuyến (10 nội tỉnh, 7 liên tỉnh)', 0.6, 'Đạt', 'Thực hiện 33 / 35 chuyến — quyết toán theo khối lượng thực tế']],
      guar: [], warr: [], plan: [['Thanh toán theo đợt', 'Nghiệm thu khối lượng 6 tháng', 100, 1.25]],
      pays: [['TT-2025-0207', '6 tháng đầu năm', 'NT-01', 0.575, 0, 0, 0, 'PAID', '20/07/2025'], ['TT-2026-0021', '6 tháng cuối năm (quyết toán)', 'NT-02', 0.6, 0, 0, 0, 'PAID', '22/01/2026']], docs: [],
      liq: { cond: [['Hoàn thành giao hàng, nghiệm thu toàn bộ hạng mục', true], ['Thanh toán các đợt trước thanh lý (đợt cuối trả sau biên bản thanh lý)', true], ['Không còn vi phạm, phạt chưa xử lý', true], ['Nghĩa vụ bảo hành chuyển sang theo dõi riêng', true]],
        file: ['HSTL-2026-0002', '20/02/2026', 'Đã ký biên bản thanh lý — hợp đồng đã đóng'], final: 1.175, closed: '20/02/2026' },
      qty: { 'NT-01': [[0, 9], [1, 7]], 'NT-02': [[0, 10], [1, 7]] } },
    { code: 'HĐ-2025-0219', src: 'IMPORT', mau: '10', pkgText: 'GT-2025-0061', khText: 'KHLCNT-2025-0018', originText: 'ĐXMS-2025-0077', title: 'Hợp đồng cung cấp module RF front-end cho mẫu thử trạm vô tuyến', ncc: 'NCC-000009',
      type: 'TRON_GOI', form: 'DTHC', value: 6.4, cap: 6.8, cur: 'USD', fx: 25400, vat: 10, unit: 'Trung tâm Vô tuyến', owner: 'Nguyễn Văn Minh', st: 'DONG', esign: false, no: '219/2025/HĐMB-VHT',
      sign: '08/04/2025', eff: '15/04/2025', end: '15/12/2025', created: '01/04/2025', updated: '30/03/2026', exec: '8 tháng kể từ ngày hợp đồng có hiệu lực',
      items: [['Module RF front-end 3,5 GHz', 'Bộ', 40, 0.1], ['Module RF front-end 4,9 GHz', 'Bộ', 40, 0.06]],
      ms: [['Giao module 3,5 GHz', '31/07/2025', '25/07/2025', 60], ['Giao module 4,9 GHz', '30/10/2025', '14/11/2025', 40]],
      dl: [['BG-01', 'Đợt 1', '31/07/2025', '25/07/2025', 'Kho Trung tâm Vô tuyến', 'Module 3,5 GHz × 40', 'Đạt'], ['BG-02', 'Đợt 2', '30/10/2025', '14/11/2025', 'Kho Trung tâm Vô tuyến', 'Module 4,9 GHz × 40', 'Đạt']],
      acc: [['NT-01', 'Đợt 1', '05/08/2025', 'Module 3,5 GHz × 40', 4.0, 'Đạt', ''], ['NT-02', 'Đợt 2', '20/11/2025', 'Module 4,9 GHz × 40', 2.4, 'Đạt', 'Giao chậm 15 ngày so với tiến độ hợp đồng']],
      guar: [['BL_NH', 0.64, 10, '10/04/2025', '15/01/2026', 'Woori Bank — Chi nhánh Hà Nội']], warr: [['Module RF front-end', '12 tháng', '20/11/2025', '20/11/2026', 'Đổi mới module lỗi trong 30 ngày']],
      plan: [['Thanh toán đợt 1', 'Nghiệm thu đợt 1', 62.5, 4.0], ['Thanh toán đợt 2', 'Nghiệm thu đợt 2', 37.5, 2.4]],
      pays: [['TT-2025-0198', 'Thanh toán đợt 1', 'NT-01', 4.0, 0, 0, 0, 'PAID', '20/08/2025'], ['TT-2025-0312', 'Thanh toán đợt 2', 'NT-02', 2.4, 0, 0.036, 0, 'PAID', '10/12/2025']],
      docs: [['Biên bản phạt', 'BBP-HĐ0219-01', '20/11/2025', 'Phạt chậm giao đợt 2: 0,1%/ngày × 15 ngày × 2,40 tỷ đồng', -0.036, 'Đã ký']],
      penalty: [['Phạt chậm giao đợt 2', 0.036, 'Khấu trừ khi thanh toán đợt 2', 'Đã khấu trừ']],
      liq: { cond: [['Hoàn thành giao hàng, nghiệm thu toàn bộ hạng mục', true], ['Thanh toán các đợt trước thanh lý (đợt cuối trả sau biên bản thanh lý)', true], ['Không còn vi phạm, phạt chưa xử lý', true], ['Nghĩa vụ bảo hành chuyển sang theo dõi riêng', true]],
        file: ['HSTL-2026-0004', '30/03/2026', 'Đã ký biên bản thanh lý — hợp đồng đã đóng'], final: 6.364, closed: '30/03/2026' },
      qty: { 'BG-01': [[0, 40]], 'BG-02': [[1, 40]], 'NT-01': [[0, 40]], 'NT-02': [[1, 40]] } },
    { code: 'HĐ-2025-0203', src: 'IMPORT', mau: '10', pkgText: 'GT-2025-0176', khText: 'KHLCNT-2025-0049', originText: 'ĐXMS-2025-0221', title: 'Hợp đồng cung cấp máy thu đo nhiễu EMI và anten đo chuẩn', ncc: 'NCC-000008',
      type: 'TRON_GOI', form: 'DTRR', value: 28.4, cap: 29.5, cur: 'EUR', fx: 27450, vat: 10, unit: 'Phòng Chất lượng', owner: 'Bùi Minh Quang', st: 'TH', esign: false, no: '203/2025/HĐMB-VHT',
      sign: '22/12/2025', eff: '05/01/2026', end: '30/11/2026', created: '18/12/2025', updated: '30/09/2026', exec: '10 tháng kể từ ngày hợp đồng có hiệu lực',
      items: [['Máy thu đo nhiễu EMI 9 kHz – 40 GHz', 'Máy', 2, 9.6], ['Anten đo chuẩn log-periodic, horn', 'Bộ', 3, 2.2], ['Bàn xoay, cột anten tự động', 'Bộ', 1, 2.6]],
      ms: [['Giao máy thu đo nhiễu EMI', '31/05/2026', '29/05/2026', 60], ['Giao anten, bàn xoay, cột anten', '31/08/2026', '26/08/2026', 30], ['Lắp đặt, nghiệm thu tổng thể', '30/10/2026', null, 10]],
      dl: [['BG-01', 'Đợt 1', '31/05/2026', '29/05/2026', 'Phòng đo EMC — Khu CNC Hòa Lạc', 'Máy thu đo nhiễu EMI × 2', 'Đạt'], ['BG-02', 'Đợt 2', '31/08/2026', '26/08/2026', 'Phòng đo EMC — Khu CNC Hòa Lạc', 'Anten đo chuẩn × 3; Bàn xoay, cột anten × 1', 'Đạt']],
      acc: [['NT-01', 'Đợt 1', '12/06/2026', 'Máy thu đo nhiễu EMI × 2', 19.2, 'Đạt', ''], ['NT-02', 'Đợt 2', '08/09/2026', 'Anten đo chuẩn × 3; Bàn xoay, cột anten × 1', 9.2, 'Đạt', '']],
      guar: [['BL_NH', 2.84, 10, '30/12/2025', '25/10/2026', 'Commerzbank AG — Chi nhánh Frankfurt']], adv: [['BL_NH', 5.68, '30/12/2025', '31/08/2026', 'Commerzbank AG — Chi nhánh Frankfurt', 'Đã hết hạn — đã thu hồi toàn bộ tạm ứng']],
      warr: [['Máy thu đo nhiễu EMI × 2', '24 tháng', '12/06/2026', '12/06/2028', 'Kỹ sư hãng sang sửa chữa trong 10 ngày'], ['Anten, bàn xoay, cột anten', '24 tháng', '08/09/2026', '08/09/2028', 'Thay thế linh kiện trong 15 ngày']],
      plan: [['Tạm ứng', 'Ký hợp đồng và nộp bảo lãnh tạm ứng', 20, 5.68], ['Thanh toán theo nghiệm thu', 'Nghiệm thu từng đợt — trừ tạm ứng, giữ lại 10%', 70, 19.88], ['Thanh toán cuối', 'Nghiệm thu tổng thể, hoàn trả phần giữ lại', 10, 2.84]],
      pays: [['TT-2026-0012', 'Tạm ứng', null, 5.68, 0, 0, 0, 'PAID', '12/01/2026'], ['TT-2026-0149', 'Thanh toán đợt 1', 'NT-01', 19.2, 3.84, 0, 1.92, 'PAID', '30/06/2026'],
        ['TT-2026-0228', 'Thanh toán đợt 2', 'NT-02', 9.2, 1.84, 0, 0.92, 'SIGN', null]],
      docs: [['Phụ lục hợp đồng', 'PL01/203/2025', '15/04/2026', 'Đổi model cột anten tự động theo thông báo ngừng sản xuất của hãng, giữ nguyên giá và tính năng', null, 'Đã ký']],
      qty: { 'BG-01': [[0, 2]], 'BG-02': [[1, 3], [2, 1]], 'NT-01': [[0, 2]], 'NT-02': [[1, 3], [2, 1]] } },
    /* 03/12 (người dùng): HĐ Khung chạy Thương thảo & ký (MS22), Thanh lý (MS23.04), không chạy thực hiện; HĐ PO chạy thực hiện (MS23, MS23.01–.03, MS24), không chạy
       thương thảo, ký, thanh lý. Mẫu: một HĐ khung đã ký (danh mục hạng mục, đơn giá khung) và một HĐ PO của nó (kế thừa đối tác, điều kiện thanh toán, hạng mục khung). */
    { code: 'HĐ-2026-0060', kindK: 'TTK', src: 'KQ', pkg: null, pkgText: 'GT-2026-0033', khText: '-', originText: '-', basis: 'KQLCNT GT-2026-0033 (0512/QĐ-VHT ngày 05/06/2026)',
      title: 'Hợp đồng khung cung cấp vật tư, linh kiện điện tử năm 2026–2027', ncc: 'NCC-000009', type: 'DG_CD', form: 'CGTT', value: 8.0, cap: 8.4, cur: 'VND', vat: 10,
      unit: 'Nhà máy sản xuất thử nghiệm', owner: 'Nguyễn Văn Minh', st: 'TH', esign: true, no: '060/2026/HĐK-VHT', sign: '15/06/2026', eff: '15/06/2026', end: '14/06/2028', fwTo: '14/06/2028',
      created: '08/06/2026', updated: '15/06/2026', exec: 'Theo từng HĐ PO trong thời hạn hiệu lực của hợp đồng khung', goods: 'Vật tư linh kiện', ttK: '10 / 90', mau: '2',
      items: [['Linh kiện thụ động (điện trở, tụ, cuộn cảm SMD)', 'Lô', 1, 2.5], ['IC nguồn, IC giao tiếp', 'Lô', 1, 3.5], ['Đầu nối, cáp RF', 'Lô', 1, 2.0]],
      hm: [{ key: null, name: 'Linh kiện thụ động (điện trở, tụ, cuộn cảm SMD)', pkg: null, value: 2.5 }, { key: null, name: 'IC nguồn, IC giao tiếp', pkg: null, value: 3.5 }, { key: null, name: 'Đầu nối, cáp RF', pkg: null, value: 2.0 }],
      neg: { rounds: [['1', '10/06/2026', 'Danh mục, đơn giá khung; điều kiện gọi hàng (Phụ lục VI)', 'Thống nhất đơn giá khung theo HSDT, thời hạn 24 tháng', '', 'BB-TT01-HĐ-2026-0060.pdf']], check: [],
        versions: [['v1', '10/06/2026', 'Dự thảo theo Mẫu 2 — Thỏa thuận khung hàng hóa', 'Phòng Hợp đồng'], ['v2', '12/06/2026', 'Dự thảo sau thương thảo (đơn giá khung, Phụ lục VI mẫu đơn hàng)', 'Phòng Hợp đồng']], diff: [],
        sign: [['Ký hợp đồng', 'Thủ trưởng VHT', '13/06/2026', '15/06/2026', 'Đã ký']] },
      ms: [], dl: [], acc: [], guar: [['BL_NH', 0.24, 3, '12/06/2026', '14/07/2028', 'Ngân hàng TMCP Quân đội']], warr: [], pays: [], docs: [] },
    { code: 'HĐ-2026-0061', kindK: 'PO', fw: 'HĐ-2026-0060', src: 'KQ', pkg: null, pkgText: 'GT-2026-0033', khText: '-', originText: 'HĐ-2026-0060',
      title: 'Đơn hàng linh kiện thụ động, IC nguồn cho lô RRU tháng 10', ncc: 'NCC-000009', type: 'DG_CD', form: 'CGTT', value: 2.1, cap: 8.0, cur: 'VND', vat: 10,
      unit: 'Nhà máy sản xuất thử nghiệm', owner: 'Nguyễn Văn Minh', st: 'TH', esign: true, no: '060/2026/HĐK-VHT/PO01', sign: '20/08/2026', eff: '20/08/2026', end: '30/11/2026',
      created: '20/08/2026', updated: '12/10/2026', exec: 'Giao hàng trước 15/10/2026', goods: 'Vật tư linh kiện', ttK: '10 / 90', mauNone: true,
      items: [['Điện trở, tụ SMD 0402/0603', 'Cuộn', 60, 0.015], ['IC nguồn DC-DC', 'Cái', 400, 0.003]],
      hm: [{ key: 'HĐ-2026-0060#0', name: 'Linh kiện thụ động (điện trở, tụ, cuộn cảm SMD)', pkg: null, value: 0.9, thau: 2.5 }, { key: 'HĐ-2026-0060#1', name: 'IC nguồn, IC giao tiếp', pkg: null, value: 1.2, thau: 3.5 }],
      ms: [['Giao hàng', '15/10/2026', '12/10/2026', 100]],
      dl: [['BG-01', 'Đợt 1', '15/10/2026', '12/10/2026', 'Kho Nhà máy sản xuất thử nghiệm', 'Điện trở, tụ SMD × 60 cuộn; IC nguồn DC-DC × 400', 'Đạt']],
      acc: [], guar: [], warr: [], pays: [['TT-2026-0240', 'Tạm ứng', null, 0.21, 0, 0, 0, 'PAID', '25/08/2026']], docs: [],
      qty: { 'BG-01': [[0, 60], [1, 400]] } },
  ];

  const FW = [
    { code: 'TTK-2026-0003', title: 'Thỏa thuận khung cung cấp linh kiện điện tử cho sản xuất thử nghiệm', ncc: 'NCC-000009', value: 30.0, from: '01/02/2026', to: '31/01/2028', unit: 'Nhà máy sản xuất thử nghiệm', basis: 'KQLCNT GT-2025-0177 (0042/QĐ-VHT ngày 20/01/2026)',
      orders: [['ĐH-2026-0003-01', '15/03/2026', 'Linh kiện thụ động, IC nguồn cho lô mẫu RRU', 6.2, 'Đã giao đủ'], ['ĐH-2026-0003-02', '20/05/2026', 'FPGA, bộ nhớ DDR cho lô sản xuất thử', 8.4, 'Đã giao đủ'],
        ['ĐH-2026-0003-03', '25/08/2026', 'Linh kiện RF, bộ lọc cho lô RRU tháng 9', 7.1, 'Đang giao'], ['ĐH-2026-0003-04', '02/10/2026', 'Linh kiện bổ sung lô RRU tháng 11', 5.0, 'Chờ nhà thầu xác nhận']] },
    { code: 'TTK-2025-0007', title: 'Thỏa thuận khung cung cấp vật tư tiêu hao cho phòng đo kiểm', ncc: 'NCC-000004', value: 4.5, from: '01/01/2025', to: '31/12/2026', unit: 'Phòng Chất lượng', basis: 'KQLCNT GT-2024-0230 (0918/QĐ-VHT ngày 20/12/2024)',
      orders: [['ĐH-2025-0007-01', '10/02/2025', 'Cáp RF, đầu nối đo kiểm năm 2025', 1.4, 'Đã giao đủ'], ['ĐH-2025-0007-02', '15/09/2025', 'Bộ suy hao, tải giả', 1.1, 'Đã giao đủ'], ['ĐH-2025-0007-03', '12/03/2026', 'Cáp RF, đầu nối đo kiểm năm 2026', 1.4, 'Đã giao đủ']] },
    { code: 'TTK-2026-0005', title: 'Thỏa thuận khung dịch vụ vận chuyển thiết bị đo kiểm', ncc: 'NCC-000005', value: 2.0, from: '01/06/2026', to: '31/05/2027', unit: 'Phòng Chất lượng', basis: 'KQLCNT GT-2026-0009 (0398/QĐ-VHT ngày 25/05/2026)',
      orders: [['ĐH-2026-0005-01', '18/07/2026', 'Vận chuyển buồng đo di động đến hiện trường Đà Nẵng', 0.35, 'Đã hoàn thành']] },
    /* 17/11 dữ liệu demo: thỏa thuận khung dịch vụ (đào tạo) và một thỏa thuận hàng hoá sắp hết hạn. */
    { code: 'TTK-2026-0008', title: 'Thỏa thuận khung dịch vụ đào tạo kỹ năng thiết kế, kiểm thử', ncc: 'NCC-000011', value: 3.2, from: '01/04/2026', to: '31/03/2028', unit: 'Trung tâm Thiết kế vi mạch', basis: 'KQLCNT GT-2026-0010 (0233/QĐ-VHT ngày 20/03/2026)',
      orders: [['ĐH-2026-0008-01', '15/04/2026', 'Khoá kiểm chứng thiết kế bằng UVM (2 lớp)', 0.42, 'Đã hoàn thành'], ['ĐH-2026-0008-02', '10/08/2026', 'Khoá kiểm thử phần mềm nhúng thời gian thực', 0.36, 'Đã hoàn thành'],
        ['ĐH-2026-0008-03', '01/10/2026', 'Khoá thiết kế anten mảng pha cơ bản', 0.28, 'Chờ nhà thầu xác nhận']] },
    { code: 'TTK-2025-0004', title: 'Thỏa thuận khung cung cấp thiết bị mạng văn phòng', ncc: 'NCC-000012', value: 6.0, from: '01/01/2025', to: '30/11/2026', unit: 'Trung tâm Phần mềm', basis: 'KQLCNT GT-2024-0211 (0861/QĐ-VHT ngày 18/12/2024)',
      orders: [['ĐH-2025-0004-01', '20/02/2025', 'Switch truy nhập, bộ phát Wi-Fi tầng 3–5', 1.8, 'Đã giao đủ'], ['ĐH-2025-0004-02', '05/09/2025', 'Tường lửa chi nhánh, switch lõi văn phòng', 2.1, 'Đã giao đủ'],
        ['ĐH-2026-0004-03', '14/05/2026', 'Bộ phát Wi-Fi 7 cho khu thử nghiệm', 0.9, 'Đang giao']] },
  ];
  /* SCR-87 (T108 sau L6, người dùng 03/12): thỏa thuận khung nhập từ hệ thống cũ cũng là **HĐ Khung** — một bản ghi hợp đồng (Danh sách hợp đồng, Chi tiết hợp đồng), mã cũ giữ nguyên.
     Đơn hàng ĐH-… của hệ thống cũ là HĐ PO của HĐ khung (#483, ordToH); đơn hàng mới = HĐ PO. Lĩnh vực theo nội dung: dịch vụ → mẫu 4, hàng hóa → mẫu 2. */
  const fwToH = (f) => {
    const dv = /dịch vụ/i.test(f.title), g = (/GT-\d{4}-\d{4}/.exec(f.basis) || [''])[0];
    return { code: f.code, kindK: 'TTK', legacy: true, src: 'KQ', pkg: null, pkgText: g || '-', khText: '-', originText: '-', basis: f.basis,
      title: f.title.replace(/^Thỏa thuận khung/, 'Hợp đồng khung'), ncc: f.ncc, type: 'DG_CD', form: 'CGTT', value: f.value, cap: f.value, cur: 'VND', vat: dv ? 8 : 10,
      unit: f.unit, owner: 'Nguyễn Văn Minh', st: 'TH', esign: false, no: `${f.code.slice(-4)}/${f.code.slice(4, 8)}/HĐK-VHT`, sign: f.from, eff: f.from, end: f.to, fwTo: f.to,
      created: f.from, updated: f.from, exec: 'Theo từng đơn hàng / HĐ PO trong thời hạn hiệu lực của hợp đồng khung', goods: dv ? (/vận chuyển/i.test(f.title) ? 'Dịch vụ vận chuyển' : /đào tạo/i.test(f.title) ? 'Dịch vụ đào tạo' : 'Dịch vụ') : 'Vật tư linh kiện',
      ttK: '10 / 90', mau: dv ? '4' : '2', items: [[f.title.replace(/^Thỏa thuận khung /, 'Toàn bộ phạm vi: '), 'Gói', 1, f.value]],
      hm: [{ key: null, name: f.title.replace(/^Thỏa thuận khung /, 'Toàn bộ phạm vi: '), pkg: null, value: f.value }], neg: { rounds: [], check: [], versions: [], diff: [], sign: [] },
      ms: [], dl: [], acc: [], guar: [], warr: [], pays: [], docs: [], orders: [] };
  };
  FW.forEach((f) => H0.push(fwToH(f)));

  /* [Kho comment 01/12 hienvd #298] hàng hoá của đơn hàng: [Part number, Hàng hoá / dịch vụ, ĐVT, Số lượng, Đơn giá (tỷ đồng)] — dữ liệu đơn hàng nhà cung cấp gửi.
     Đơn không có dòng mẫu: tách Nội dung đơn hàng theo dấu phẩy, chia đều giá trị (ordItems). */
  const ORD_ITEMS = {
    'ĐH-2026-0003-01': [['GRM188R71H104KA93D', 'Tụ gốm MLCC 0.1µF 50V 0603', 'Cái', 20000, 0.0000021], ['RC0603FR-0710KL', 'Điện trở 10kΩ 1% 0603', 'Cái', 30000, 0.0000009],
      ['TPS54360BDDAR', 'IC nguồn DC-DC 60V 3.5A', 'Cái', 2400, 0.0012], ['LTM4644EY', 'Module nguồn µModule 4 kênh 4A', 'Cái', 600, 0.0051]],
    'ĐH-2026-0003-02': [['XCZU9EG-2FFVB1156I', 'FPGA Zynq UltraScale+ ZU9EG', 'Cái', 40, 0.165], ['MT40A1G16TB-062E', 'Bộ nhớ DDR4 16Gb', 'Cái', 400, 0.0045]],
    'ĐH-2026-0003-03': [['QPL9547TR7', 'Khuếch đại tạp âm thấp LNA 0.6–6 GHz', 'Cái', 1500, 0.0021], ['B39242B9413P810', 'Bộ lọc SAW băng n78', 'Cái', 3000, 0.0012], ['SMA-KE-F', 'Đầu nối RF SMA cái', 'Cái', 5000, 0.00011]],
    'ĐH-2026-0003-04': [['ADRV9029BBCZ', 'Bộ thu phát RF tích hợp 4T4R', 'Cái', 40, 0.098], ['LMK04828BISQ', 'IC đồng bộ xung nhịp', 'Cái', 80, 0.0135]],
  };
  function ordItems(o) {
    const ls = ORD_ITEMS[o[0]];
    if (ls) {
      const rows = ls.map(([pn, name, uom, qty, price]) => ({ pn, name, uom, qty, price, value: qty * price }));
      /* Tổng thành tiền = giá trị đơn hàng: dòng cuối nhận phần chênh. */
      const last = rows[rows.length - 1];
      last.value = o[3] - rows.slice(0, -1).reduce((s, r) => s + r.value, 0);
      last.price = last.value / last.qty;
      return rows;
    }
    const parts = String(o[2]).split(/,\s*/).filter(Boolean);
    return parts.map((name) => ({ pn: '', name: name.charAt(0).toUpperCase() + name.slice(1), uom: 'Gói', qty: 1, price: r2(o[3] / parts.length), value: r2(o[3] / parts.length) }));
  }

  /* [Kho comment 03/12 Nhi #483 — người dùng duyệt 04/12] đơn hàng ĐH-… của hệ thống cũ là **HĐ PO** của HĐ khung (P-81): mở Chi tiết hợp đồng như mọi HĐ PO.
     Chuyển khi nhập dữ liệu: mã giữ nguyên; Ngày đặt → ngày ký / ngày tạo; Nội dung → tên; Giá trị → giá trị HĐ sau thuế; kế thừa đối tác, căn cứ, hình thức HĐ, hàng hóa,
     điều kiện thanh toán, đồng tiền, VAT của khung; hàng hoá của đơn → Hàng hóa (Phụ lục 1); hạng mục = "Toàn bộ phạm vi" của khung.
     Trạng thái (GIẢ LẬP P-HD-16): Chờ nhà thầu xác nhận / Đang giao → Đôn đốc giao hàng (MS23 chờ khởi tạo); Đã giao đủ → Nghiệm thu; Đã thanh toán / Đã hoàn thành → Hoàn thành.
     Bàn giao, nghiệm thu theo đơn hàng của hệ thống cũ chưa có nguồn — để trống; đơn đã thanh toán / hoàn thành ghi một dòng thanh toán đủ giá trị. */
  const ORD_TO_ST = { 'Chờ nhà thầu xác nhận': 'TH', 'Đang giao': 'TH', 'Đã giao đủ': 'NT', 'Đã thanh toán': 'DONG', 'Đã hoàn thành': 'DONG' };
  const ordToH = (k0, o) => {
    const st = ORD_TO_ST[o[4]] || 'TH', it = ordItems(o);
    return { code: o[0], kindK: 'PO', fw: k0.code, legacy: true, src: 'KQ', pkg: null, pkgText: k0.pkgText, khText: '-', originText: k0.code, basis: k0.basis,
      title: o[2], ncc: k0.ncc, type: k0.type, form: k0.form, value: o[3], cap: o[3], cur: 'VND', vat: k0.vat, unit: k0.unit, owner: k0.owner,
      st: st === 'NT' ? 'TH' : st, stK: st === 'NT' ? 'NT' : null, esign: false, no: o[0], sign: o[1], eff: o[1], end: k0.fwTo, created: o[1], updated: o[1],
      exec: 'Theo đơn hàng', goods: k0.goods, ttK: k0.ttK, mauNone: true, ms23Wait: st === 'TH' || undefined,
      items: it.map((r) => [r.name, r.uom, r.qty, r.price]), spec: it.map((r) => [r.pn || '']),
      hm: [{ key: k0.code + '#0', name: k0.hm[0].name, pkg: null, value: o[3] }], ms: [], dl: [], acc: [], guar: [], warr: [], docs: [],
      /* Đơn Đã thanh toán / Đã hoàn thành: ghi một dòng thanh toán đủ giá trị nhập từ hệ thống cũ (Tổng quan, Báo cáo không tính còn phải thanh toán). */
      pays: st === 'DONG' ? [['TT-' + o[0], 'Thanh toán đơn hàng (hệ thống cũ)', null, o[3], 0, 0, 0, 'PAID', o[1]]] : [] };
  };
  FW.forEach((f) => { const k0 = H0.find((x) => x.code === f.code); f.orders.forEach((o) => H0.push(ordToH(k0, o))); });

  /* Số lượng theo hạng mục (chỉ số dòng items) của từng biên bản bàn giao / nghiệm thu — dữ liệu biên bản do MS23.02 / 23.03 ghi. */
  const QTY = {
    'HĐ-2025-0187': { 'BG-01': [[0, 3]], 'BG-02': [[1, 2], [2, 2]], 'NT-01': [[0, 3]] },
    'HĐ-2026-0012': { 'BG-01': [[0, 4], [1, 2]], 'BG-02': [[2, 2]], 'BG-03': [[0, 1]], 'NT-01': [[0, 4], [1, 2]], 'NT-02': [[2, 2]] },
    'HĐ-2026-0021': { 'BG-01': [[0, 2], [1, 1]], 'NT-01': [[0, 2], [1, 1]] },
    'HĐ-2025-0152': { 'NT-01': [[0, 1]], 'NT-02': [[0, 1], [1, 1]], 'NT-03': [[0, 1]], 'NT-04': [[0, 1]] },
  };
  /* T67 H4 (T66 L4): mẫu hợp đồng của hợp đồng = mẫu đính kèm HSMT của gói (hoặc gợi ý theo gói); hợp đồng nhập từ dữ liệu cũ không có mẫu.
     Kế hoạch thanh toán sinh theo phương thức của mẫu khi hợp đồng chưa có kế hoạch riêng; kế hoạch đã ký (dữ liệu cũ) giữ nguyên. */
  const mauHd = (h) => { if (h.mau) return D.mauOf(h.mau); if (h.mauNone) return null; const g = h.pkg && T().pkOf(h.pkg); return g ? D.mauOf(g.mau || T().mauGoiY(g)) : null; };
  const TT_PLAN = { '10 / 30 / 60': [['Tạm ứng', 'Sau ký hợp đồng và nộp bảo lãnh tạm ứng', 10], ['Thanh toán đợt 1', 'Sau Biên bản bàn giao — 40% giá trị hợp đồng, trừ tạm ứng', 40], ['Thanh toán đợt 2', 'Sau nghiệm thu', 60]],
    '10 / 90': [['Tạm ứng', 'Sau ký hợp đồng và nộp bảo lãnh tạm ứng', 10], ['Thanh toán', 'Sau bàn giao và nghiệm thu — 90% giá trị hợp đồng, trừ tạm ứng', 90]],
    '100': [['Thanh toán', 'Sau bàn giao và nghiệm thu', 100]] };
  /* HD-NOTE Note 1 (03/12): hợp đồng tạo mới ghi Điều kiện thanh toán (h.ttK) — kế hoạch theo điều kiện này, kể cả khi chưa có mẫu. */
  const ttOf = (h) => h.ttK || (mauHd(h) || {}).tt || null;
  const planOf = (h) => { if ((h.plan || []).length) return { rows: h.plan, own: true }; const tt = ttOf(h);
    return { rows: tt ? TT_PLAN[tt].map(([a, b, r]) => [a, b, r, Math.round(h.value * r) / 100]) : [], own: false }; };
  const hasAdv = (h) => ttOf(h) !== '100';
  const qtyOf = (h, doc, i) => ((h.qty || QTY[h.code] || {})[doc] || []).filter((x) => x[0] === i).reduce((s0, x) => s0 + x[1], 0);

  /* ---------- T75 (D-128): bổ sung theo ảnh hệ thống cũ chụp 17/11 (HT-HD-IMG2) ----------
     Phân bổ nguồn: hợp đồng từ KQLCNT sao chép nguồn gói thầu (srcs / nguồn KHLCNT), chia theo tỷ lệ giá trị; hợp đồng nhập lấy từ tệp nhập
     (GIẢ LẬP P-274: bảng ALLOC — [mã đề tài / dự án, khoản mục chi phí, tỷ lệ %]). */
  const ALLOC = {
    'HĐ-2025-0187': [['KHN-2026-VHT', 'Chi phí thiết bị', 100]], 'HĐ-2026-0012': [['NV-KHCN-2025-031', 'Chi phí thiết bị', 70], ['KHN-2026-VHT', 'Chi phí thiết bị', 30]],
    'HĐ-2026-0058': [['NV-KHCN-2026-006', 'Chi phí bản quyền phần mềm', 100]], 'HĐ-2026-0035': [['KHN-2026-VHT', 'Chi phí thiết bị', 100]],
    'HĐ-2026-0021': [['009-26-VHT-RDP-DS', 'Chi phí thiết bị', 60], ['004-26-VHT-RDP-DS', 'Chi phí thiết bị', 40]], 'HĐ-2025-0152': [['KHN-2026-TTVT', 'Chi phí dịch vụ', 100]],
    'HĐ-2026-0039': [['NV-KHCN-2026-014', 'Chi phí thiết bị', 100]], 'HĐ-2026-0031': [['KHN-2026-VHT', 'Chi phí thiết bị', 100]],
    'HĐ-2026-0027': [['NV-KHCN-2026-006', 'Chi phí bản quyền phần mềm', 100]], 'HĐ-2026-0009': [['DA-2026-002', 'Chi phí dịch vụ', 100]],
    'HĐ-2026-0003': [['DA-2026-002', 'Chi phí thiết bị', 100]], 'HĐ-2025-0266': [['KHN-2026-VHT', 'Chi phí dịch vụ', 100]], 'HĐ-2025-0241': [['KHN-2026-TTVT', 'Chi phí dịch vụ', 100]],
    'HĐ-2025-0219': [['NV-KHCN-2026-014', 'Chi phí thiết bị', 100]], 'HĐ-2025-0203': [['005-26-VHT-BP-M', 'Chi phí thiết bị', 50], ['KHN-2026-VHT', 'Chi phí thiết bị', 50]],
  };
  const pkCtx = (h) => { const g = h.pkg && T().pkOf(h.pkg); if (!g) return null; const kh = T().khAll().find((x) => x.code === g.kh); return { g, kh, x: T().pkExtra(g, kh) }; };
  function allocOf(h) {
    const c = pkCtx(h);
    if (c) {
      const srcs = c.g.srcs || [[c.kh ? c.kh.src[0] : 'DXMS', c.kh ? c.kh.src[1] : '', c.g.price]], tot = srcs.reduce((s0, r) => s0 + r[2], 0) || 1;
      return srcs.map((r) => { const o = T().srcInfo(r[0], r[1]) || {}, nv = D.nvOf(o.nv) || {};
        return { src: r[1], nv: nv.code || o.nv || '', nvName: nv.name || '', loai: nv.loai || '', fund: o.fund || nv.fund || '', cost: c.x.cost, value: r2(h.value * r[2] / tot) }; });
    }
    return (h.alloc || ALLOC[h.code] || [['KHN-2026-VHT', 'Chi phí khác', 100]]).map(([nvc, cost, pct]) => { const nv = D.nvOf(nvc) || {};
      return { src: h.originText || '', nv: nvc, nvName: nv.name || '', loai: nv.loai || '', fund: nv.fund || '', cost, value: r2(h.value * pct / 100) }; });
  }
  /* T79 G4: Loại chi phí theo loại đề tài / dự án của dòng phân bổ (GIẢ LẬP P-HD-05 — bảng ánh xạ, thật là thuộc tính của khoản mục chi phí). */
  const COST_KIND = { KHCN: 'Chi phí nghiên cứu KHCN', 'Hoạt động TX': 'Chi phí hoạt động thường xuyên', 'Dự án đầu tư': 'Chi phí đầu tư', SXKD: 'Chi phí sản xuất kinh doanh' };
  const costKind = (a) => COST_KIND[a.loai] || 'Chi phí khác';
  const MAU_FLD = { HANG_HOA: 'Hàng hóa', PHI_TU_VAN: 'Phi tư vấn', TU_VAN: 'Tư vấn' };
  /* #388: Hàng hóa của hợp đồng mẫu chưa chọn loại — suy từ Lĩnh vực (GIẢ LẬP P-HD-09). */
  const goodsOf = (h) => (GOODS_K.includes(h.goods) ? h.goods : GOODS_OLD[h.goods] || { 'Phi tư vấn': 'Dịch vụ phi tư vấn', 'Tư vấn': 'Dịch vụ tư vấn' }[fieldOf(h)] || 'Hàng hóa sẵn có');
  /* T108 L6: HĐ PO không có gói thầu / mẫu riêng — lĩnh vực theo HĐ khung của nó (khung dịch vụ → PO dịch vụ). */
  const fieldOf = (h) => { if (h.kindK === 'PO' && h.fw) { const f = all().find((x) => x.code === h.fw); if (f && f !== h) return fieldOf(f); } const c = pkCtx(h); if (c && c.x.field) return c.x.field; const m = mauHd(h); return m ? MAU_FLD[m.field] || 'Hàng hóa' : /HĐDV/.test(h.no || '') ? 'Phi tư vấn' : /HĐTV/.test(h.no || '') ? 'Tư vấn' : 'Hàng hóa'; };
  const blockOf = (h) => D.unitBlock[h.unit] || 'Khối cơ quan';
  /* Thông số hàng hoá theo Phụ lục 1 (ảnh 6536–6537): [Part number, Hãng sản xuất, Xuất xứ / Nhà phân phối, Chủng loại, Năm sản xuất, Bảo hành (tháng)] theo chỉ số dòng items. */
  const SPEC = {
    'HĐ-2026-0052': [['NXT-M3III', 'Fuji', 'Nhật Bản', 'Máy gắn chip', 2026, 24], ['VXP+ 10Z', 'Rehm', 'Đức', 'Lò hàn đối lưu', 2026, 18], ['S3088 ULTRA', 'Saki', 'Nhật Bản', 'AOI 3D', 2026, 24], ['XD7600NT', 'Nordson', 'Mỹ', 'X-ray 3D', 2026, 24]],
    'HĐ-2025-0187': [['N9041B', 'Keysight', 'Malaysia', 'Máy phân tích phổ', 2025, 24], ['P5024B', 'Keysight', 'Malaysia', 'Máy phân tích mạng vector', 2025, 24], ['N4694D', 'Keysight', 'Mỹ', 'Bộ hiệu chuẩn', 2025, 24]],
    'HĐ-2026-0012': [['N9K-C9364D-GX2A', 'Cisco', 'Trung Quốc / Cisco Việt Nam', 'Switch lõi', 2026, 12], ['ASR-9903', 'Cisco', 'Mỹ / Cisco Việt Nam', 'Router biên', 2026, 12], ['XGS2-SFP28', 'Spirent', 'Mỹ', 'Bộ phát lưu lượng', 2025, 12]],
    'HĐ-2026-0014': [['1830 PSI-M', 'Nokia', 'Phần Lan', 'ROADM', 2026, 36], ['400G-ZR+', 'Nokia', 'Trung Quốc', 'Card transponder', 2026, 36], ['NSP 24.4', 'Nokia', 'Phần Lan', 'Phần mềm', 2026, 12]],
    'HĐ-2026-0003': [['IT6015C-80-450', 'ITECH', 'Trung Quốc', 'Nguồn DC', 2025, 24], ['IT8512G+', 'ITECH', 'Trung Quốc', 'Tải điện tử', 2025, 24]],
    'HĐ-2025-0203': [['ESW44', 'Rohde & Schwarz', 'Đức', 'Máy thu đo EMI', 2025, 24], ['HL050E / HF907', 'Rohde & Schwarz', 'Đức', 'Anten đo chuẩn', 2025, 24], ['HCT / HCM-4', 'Maturo', 'Đức', 'Bàn xoay, cột anten', 2025, 24]],
  };
  const hdNum = (h) => h.code.slice(3).replace('-', '');
  /* GIẢ LẬP P-273: số biên bản, serial, số đề nghị thanh toán, số SAP suy từ mã; ngày dự kiến thanh toán = mốc điều kiện + 15 ngày. */
  const bbbgNo = (h, d) => (d[3] ? `BBBG-${hdNum(h)}-${d[0].slice(3)}` : null);
  const dlValue = (h, d) => { const q = h.items.map((r, i) => qtyOf(h, d[0], i) * r[3]).reduce((s0, v) => s0 + v, 0); return q ? r2(q / (1 + (h.vat || 10) / 100)) : null; };
  /* #478: biên bản phạt / phụ lục điều chỉnh của đợt — văn bản phát sinh (MS23.01) có nội dung nhắc "đợt N". */
  const dlDoc = (h, d) => { const n = (d[1].match(/\d+/) || [])[0]; return n ? (h.docs || []).find((x) => ['Biên bản phạt', 'Phụ lục hợp đồng'].includes(x[0]) && new RegExp('đợt ' + n + '(?!\\d)', 'i').test(x[3])) || null : null; };
  const dlPenalty = (h, d) => { const n = (d[1].match(/\d+/) || [])[0]; const p = n && (h.penalty || []).find((x) => new RegExp('đợt ' + n, 'i').test(x[0])); return p ? p[1] : null; };
  function recvRows(h) {
    const out = [];
    (h.dl || []).filter((d) => d[3]).forEach((d) => h.items.forEach((r, i) => {
      const q = qtyOf(h, d[0], i); if (!q) return;
      const sp = (SPEC[h.code] || [])[i], pre = (sp ? sp[0] : 'SN').replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase(), base = `${pre}${d[3].slice(-2)}${String(i + 1).padStart(2, '0')}`;
      const unit = r2(r[3] / (1 + (h.vat || 10) / 100));
      /* T79 G7 / L4: thêm Hãng, Xuất xứ, Đơn giá chưa VAT, Thành tiền (nối Phụ lục 1), Mã tài sản (SAP), ID hàng hoá. */
      out.push([d[1], r[0], sp ? sp[0] : null, q > 1 ? `${base}001 … ${base}${String(q).padStart(3, '0')}` : `${base}001`, q, r[1], d[2], d[3], Math.max(0, days(d[2], d[3])),
        sp ? sp[1] : null, sp ? sp[2] : null, unit, r2(unit * q), assetOf(h, d, i), itemId(h, i)]);
    }));
    return out;
  }
  function payPlanDates(h, rows) {
    const ms = h.ms || [], n = rows.filter((p) => p[0] !== 'Tạm ứng').length;
    let k = 0;
    return rows.map((p) => { if (p[0] === 'Tạm ứng') return h.eff || h.sign ? dateAdd(h.eff || h.sign, 15) : null;
      const j = !ms.length ? -1 : n <= 1 ? ms.length - 1 : Math.round(k * (ms.length - 1) / (n - 1)); k++; return j >= 0 ? dateAdd(ms[j][1], 15) : h.end || null; });
  }
  function payExt(h, p) {
    const a = (h.acc || []).find((x) => x[0] === p[2]), num = p[0].slice(3);
    const req = p[7] === 'PAID' && p[8] ? dateAdd(p[8], -10) : a ? dateAdd(a[2], 5) : h.sign ? dateAdd(h.sign, 3) : null;
    return { no: p[7] === 'DRAFT' ? null : 'ĐNTT-' + num, req: p[7] === 'DRAFT' ? null : req, dnct: p[7] === 'PAID' && p[8] ? dateAdd(p[8], -5) : null, paidAt: p[7] === 'PAID' ? p[8] : null,
      inv: p[2] && p[7] !== 'DRAFT' ? `HĐGTGT-${num}` : null };
  }
  const sapOf = (h) => { const paid = (h.pays || []).filter((p) => p[7] === 'PAID'); if (!paid.length) return null; const n = hdNum(h), last = paid[paid.length - 1];
    return { hd: '46' + n, po: '45' + n, inv: invOf(h, last).map((v) => v[0]).join('; ') || '-', bth: 'BTH-' + last[0].slice(3), at: last[8] }; };
  const blNo = (g, h, kind) => `${kind}-${String(g[3] || g[2] || '').slice(-4)}/${hdNum(h)}`;
  /* Bảo lãnh bảo hành: mẫu 1.x (BM-HD-2026) có phụ lục mẫu bảo lãnh bảo hành. GIẢ LẬP P-273: 3% giá trị hợp đồng, hiệu lực từ nghiệm thu đến hết bảo hành, cùng ngân hàng bảo lãnh thực hiện. */
  const wgOf = (h) => { const m = mauHd(h); if (!m || !/^1\./.test(m.code) || !(h.warr || []).length || !(h.guar || []).length) return [];
    const a = (h.acc || []).filter((x) => x[5] === 'Đạt').pop(); if (!a) return [];
    return [['BL_NH', r2(h.value * 0.03), 3, a[2], h.warr[0][3], h.guar[0][5]]]; };
  /* ---------- T79 (D-131): phần còn lại so với hệ thống cũ (file Convert 19/11, ảnh HT-HD-IMG2) ---------- */
  /* G5: cột 7 "Mô tả" của Phụ lục 1 (mô tả kỹ thuật với hàng hoá, kết quả đạt được với dịch vụ) — theo chỉ số dòng items. */
  const DESC = {
    'HĐ-2026-0052': ['Gắn linh kiện 0201–55 mm, 4 đầu gắn, tốc độ ≥ 35.000 cph', 'Lò hàn đối lưu 10 vùng nhiệt, khí N2, băng tải kép', 'Kiểm tra quang học 3D, độ phân giải 10 µm', 'X-ray 3D CT, phân tích BGA / QFN tự động'],
    'HĐ-2025-0187': ['Dải tần 2 Hz – 50 GHz, băng phân tích 160 MHz', 'Dải tần 100 kHz – 26,5 GHz, 4 cổng', 'Bộ hiệu chuẩn điện tử 4 cổng, đầu nối 3,5 mm'],
    'HĐ-2026-0012': ['64 cổng 400G QSFP-DD, chuyển mạch 25,6 Tbps', 'Router biên 100G, 2 card dòng, nguồn dự phòng', 'Phát lưu lượng 8 cổng 25/10G, kiểm thử RFC 2544'],
    'HĐ-2026-0014': ['ROADM 20 hướng, C-band 96 kênh', 'Card transponder 400G ZR+ cự ly 1.200 km', 'Phần mềm quản lý mạng quang, bản quyền 1 năm'],
    'HĐ-2026-0003': ['Nguồn DC lập trình 80 V / 450 A', 'Tải điện tử DC 150 V / 30 A'],
    'HĐ-2025-0203': ['Máy thu đo EMI 2 Hz – 44 GHz theo CISPR 16', 'Anten đo chuẩn 30 MHz – 6 GHz, 1 – 18 GHz', 'Bàn xoay 2 tấn, cột anten 1 – 4 m điều khiển tự động'],
  };
  const itemId = (h, i) => `${hdNum(h).slice(-5)}${String(i + 1).padStart(2, '0')}`;
  /* L1 PAC / FAC (QT-10.2.5 thuật ngữ, bước 11; DG-MS23.03 mục 5 "loại hồ sơ nghiệm thu được lựa chọn theo hợp đồng") — đóng P-272.
     Mức nghiệm thu là trường của hợp đồng (AI trích ở MS23, sửa được — D-131 Q3). GIẢ LẬP P-HD-06: hàng hoá cần lắp đặt / tích hợp → PAC + FAC;
     hàng hoá khác → FAC; dịch vụ → nghiệm thu dịch vụ. */
  const NT_PAC = ['HĐ-2026-0052', 'HĐ-2026-0012', 'HĐ-2026-0014', 'HĐ-2025-0187', 'HĐ-2025-0203'];
  const ntLoai = (h) => h.ntLoai || (fieldOf(h) !== 'Hàng hóa' ? ['DV'] : NT_PAC.includes(h.code) ? ['PAC', 'FAC'] : ['FAC']);
  const NT_LB = { PAC: 'PAC / TAM', FAC: 'FAC / TAC', DV: 'Nghiệm thu dịch vụ' };
  /* Loại của đợt nghiệm thu: cột thứ 8 của dòng acc nếu có; hợp đồng có PAC → đợt theo đợt giao là PAC, đợt "Tổng thể" là FAC. */
  const accType = (h, a) => a[7] || (ntLoai(h)[0] === 'DV' ? 'DV' : ntLoai(h).includes('PAC') && !/Tổng thể/.test(a[1]) ? 'PAC' : 'FAC');
  const bbntNo = (h, a) => `BBNT-${hdNum(h)}-${a[0].slice(3)}`;
  /* G6: Thời hạn theo hợp đồng của từng biên bản (chữ — AI trích từ điều khoản hợp đồng ở MS23; GIẢ LẬP P-HD-06). */
  function milestones(h) {
    const dl = h.dl || [], ms = h.ms || [], acc = h.acc || [], L = ntLoai(h), allDl = dl.length && dl.every((d) => d[3]), lastDl = dl[dl.length - 1];
    const ok = (t) => acc.filter((a) => accType(h, a) === t), allOk = (t) => ok(t).length && ok(t).every((a) => a[5] === 'Đạt');
    const pacDone = L.includes('PAC') && allOk('PAC') && allDl, lastPac = ok('PAC').slice(-1)[0];
    const fin = L.includes('PAC') ? 'FAC' : L[0], finDone = ms.length && ms.every((m) => m[2]) && allOk(fin), lastFin = ok(fin).slice(-1)[0];
    const hocPlan = dl.length ? lastDl[2] : null, finPlan = ms.length ? ms[ms.length - 1][1] : null;
    return [['HOC — Biên bản bàn giao', 'Theo tiến độ giao hàng của hợp đồng', hocPlan, allDl ? lastDl[3] : null, allDl ? bbbgNo(h, lastDl) + '.pdf' : null, !dl.length],
      ['PAC — Biên bản kiểm tra kỹ thuật sơ bộ', L.includes('PAC') ? '15 ngày kể từ HOC' : 'Hợp đồng không áp dụng', L.includes('PAC') && hocPlan ? dateAdd(hocPlan, 15) : null, pacDone ? lastPac[2] : null, pacDone ? bbntNo(h, lastPac) + '.pdf' : null, !L.includes('PAC')],
      [fin === 'DV' ? 'Biên bản nghiệm thu dịch vụ' : 'FAC — Biên bản nghiệm thu kỹ thuật cuối cùng', fin === 'DV' ? 'Theo kết quả thực hiện dịch vụ' : L.includes('PAC') ? 'Sau vận hành thử, theo mốc nghiệm thu tổng thể' : 'Sau bàn giao, theo mốc nghiệm thu',
        finPlan, finDone ? lastFin[2] : null, finDone ? bbntNo(h, lastFin) + '.pdf' : null, false],
      tlYcOf(h) ? ['Biên bản thanh lý', '30 ngày kể từ khi hết hạn hợp đồng', h.end ? dateAdd(h.end, 30) : null, h.liq && h.liq.closed ? h.liq.closed : null, h.liq && h.liq.closed ? `BB-thanh-ly-${h.code}.pdf` : null, false]
        : ['Biên bản thanh lý', 'Hợp đồng không yêu cầu thanh lý', null, null, null, true]];
  }
  /* L2 Hoá đơn (DG-MS24 bước 5 "Cung cấp hoá đơn thanh toán"): một hồ sơ thanh toán có thể nhiều hoá đơn. GIẢ LẬP P-273: số / ngày suy từ hồ sơ;
     hồ sơ trên 15 tỷ đồng tách hai hoá đơn 60 / 40. Hàng: [số, ngày, mã hồ sơ, giá trị, tệp, ngày tải lên]. */
  function invOf(h, p) {
    const x = payExt(h, p);
    if (!x.inv) return [];
    const up = x.req ? dateAdd(x.req, 1) : null;
    return p[3] > 15 ? [[x.inv + 'A', x.req, p[0], r2(p[3] * 0.6), x.inv + 'A.xml', up], [x.inv + 'B', x.req, p[0], r2(p[3] - r2(p[3] * 0.6)), x.inv + 'B.xml', up]]
      : [[x.inv, x.req, p[0], p[3], x.inv + '.xml', up]];
  }
  const invAll = (h) => (h.pays || []).flatMap((p) => invOf(h, p));
  /* L3 Xuất nhập khẩu (DX-18, theo đề xuất; GIẢ LẬP P-HD-01): hợp đồng có hàng nhập khẩu = nhà thầu nước ngoài hoặc mẫu hợp đồng quốc tế (9 / 10).
     Thông tin nhập ở bước giao nhận MS23.02 khi hàng thông quan. */
  const isImport = (h) => D.nccOf(h.ncc).kind === 'NN' || ['9', '10'].includes(h.mau);
  function xnkOf(h) {
    const own = (U.add[h.code] || {}).xnk; // #505: bản đã cập nhật
    if (own && isImport(h)) return own;
    const d = (h.dl || []).find((x) => x[3]);
    if (!isImport(h) || !d || fieldOf(h) !== 'Hàng hóa') return null;
    const pre = r2(h.value / (1 + (h.vat || 10) / 100)), tax = r2(pre * 0.05), n = hdNum(h), day = dateAdd(d[3], -6);
    return { tk: `10${n}0${d[0].slice(3)}`, tkDate: day, hs: `HQ-${n}-${d[0].slice(3)}`, tax, vat: r2((pre + tax) * 0.1), fx: h.fx ? `${h.fx.toLocaleString('vi-VN')} VNĐ/${h.cur}` : '25.380 VNĐ/USD',
      qd: `${n.slice(-3)}/QĐ-VHT`, qdDate: h.sign, gp: 'Không thuộc danh mục phải có giấy phép', anqp: 'Không áp dụng', euc: `GCN-NSDCC-${n}`, eucDate: dateAdd(h.sign, 7), file: `XNK-${n}-${d[0].slice(3)}.zip` };
  }
  /* L4 Mã tài sản: chỉ xem, đồng bộ từ SAP sau khi ghi tăng (QLTS / SAP — tích hợp chưa giao PIC; GIẢ LẬP P-HD-02). Ghi tăng sau nghiệm thu Đạt của đợt. */
  const assetOf = (h, d, i) => { const a = (h.acc || []).find((x) => x[5] === 'Đạt' && qtyOf(h, x[0], i) > 0 && dk(x[2]) >= dk(d[3]));
    return fieldOf(h) !== 'Hàng hóa' ? 'Không áp dụng' : a ? `${String(Number(hdNum(h).slice(-4)) * 37 % 900 + 100)}${String(i + 1).padStart(3, '0')}` : 'Chưa ghi tăng'; };
  /* G2 / G3: Người chuyển tiền (nhân sự chuyên thanh toán — DG-MS24), Đầu mối dự án, đơn vị (ĐVSD — QT-10.2.5 bước 10), Đầu mối KCS (DG-MS23.03),
     File CTKT, Ghi chú. Chọn khi tạo hợp đồng (SCR-85), sửa ở MS22 bước 1 (D-131 Q5). Hợp đồng mẫu: GIẢ LẬP P-HD-04 theo persona. */
  const UNIT_FOCAL = { 'Nhà máy sản xuất thử nghiệm': 'Tạ Quỳnh Anh', 'Trung tâm Vô tuyến': 'Nguyễn Văn Minh', 'Phòng Chất lượng': 'Phạm Hồng Sơn' };
  const KCS_HH = 'Phòng Đảm bảo hàng hóa (Trung tâm Mua sắm)';
  const PAYERS = ['Trịnh Thị Yến', 'Mạc Văn Kiên'];
  const staffOf = (h) => ({ payer: h.payer || PAYERS[0], focal: h.focal || UNIT_FOCAL[h.unit] || h.owner,
    kcs: h.kcs || (fieldOf(h) === 'Hàng hóa' ? KCS_HH : 'Đơn vị sử dụng — ' + (h.focal || UNIT_FOCAL[h.unit] || h.owner)),
    ctkt: h.ctkt || (h.pkg ? `YCKT-HSMT-${h.pkg}.pdf` : h.src === 'IMPORT' ? `CTKT-${hdNum(h)}.pdf` : null), note: h.note || null });
  /* T80 L3 (phần hợp đồng): thông tin chuyển giao để ký hợp đồng — đọc MS19 bước 22 của gói (Thau.lcTrao; GIẢ LẬP P-THAU-04). Gói mẫu chưa chạy MS19 không có
     thư trao → null (không bịa). Người đại diện / chức vụ nhà thầu: biên bản thương thảo MS19 (lcDaiDienNt) → danh mục Nhà cung cấp SCR-31. */
  const nccRep = (code, u) => { u = u || {}; if (u.lcDaiDienNt) return { rep: u.lcDaiDienNt, position: u.lcChucVuNt || '' };
    const r = (window.Catalog ? window.Catalog.rows('nha-cung-cap') : []).find((x) => x.code === code) || {}; return { rep: r.rep || '', position: r.rep ? r.position || '' : '' }; };
  const traoOf = (pkg) => { const g = pkg && T().pkOf(pkg), C = g && Flow.caseOf(D.hdCaseCode(g.code, 'MS19')), u = C && C.ui;
    if (!u || !u.lcNgayThu) return null;
    const t = T().lcTrao(g, u, u.lcNgayThu), r = nccRep(t.win, u);
    return { win: t.win, gia: t.gia, ngayThu: t.ngayThu, hoanThien: t.hoanThien, kyKet: t.kyKet, hanKy: t.hanKy, tv: t.tv, baoLanh: t.baoLanh, hetHl: t.hetHl, quaHl: t.quaHl,
      ngayBanGiao: t.ngayBanGiao, tgGiaoHang: t.tgGiaoHang, dkTt: t.dkTt, dauMoi: t.dauMoi.map((x) => Object.assign({}, x)), rep: r.rep, position: r.position }; };
  const traoCard = (t, foot) => K().card('Thông tin chuyển giao để ký hợp đồng (từ gói thầu)', `<div class="ginfo c3">${K().kv('Ngày thư chấp thuận HSDT và trao hợp đồng', esc(t.ngayThu))}
      ${K().kv('Ký hợp đồng trước ngày', esc(t.hanKy))}${K().kv('Ngày hết hiệu lực HSDT', t.hetHl ? esc(t.hetHl) + (t.quaHl ? ' ' + badge('Trước hạn ký hợp đồng — đề nghị nhà thầu gia hạn', 'warning') : '') : null)}
      ${K().kv('Bảo đảm thực hiện hợp đồng', t.tv ? 'Không yêu cầu — gói tư vấn' : `${ty(t.baoLanh, 1)}% giá hợp đồng`)}${K().kv('Thời gian giao hàng', esc(t.tgGiaoHang))}${K().kv('Điều kiện thanh toán', esc(t.dkTt))}
      ${K().kv('Người đại diện nhà thầu', t.rep ? esc(t.rep) + (t.position ? ` — ${esc(t.position)}` : '') : null)}</div>`
    + K().table([['Đầu mối', 240], ['Họ và tên', 260], ['Điện thoại / email', 320]], t.dauMoi, (r) => `<td>${esc(r.vaiTro)}</td><td>${r.ten ? esc(r.ten) : '<span class="dash">-</span>'}</td><td>${r.lienHe ? esc(r.lienHe) : '<span class="dash">-</span>'}</td>`), foot);
  /* Nhật ký tác động (Lịch sử tác động) — audit log của hợp đồng và hồ sơ con. */
  function logOf(h) {
    const L = [[h.created, h.owner, h.src === 'IMPORT' ? 'Nhập hợp đồng từ dữ liệu cũ' : 'Tạo hợp đồng từ KQLCNT ' + (h.pkg || '')]];
    if (h.sign) L.push([h.sign, 'Thủ trưởng VHT', `Ký hợp đồng ${h.no || ''} (${h.esign ? 'ký điện tử' : 'ký giấy'})`]);
    (h.dl || []).filter((d) => d[3]).forEach((d) => L.push([d[3], h.owner, `Ghi nhận bàn giao ${d[0]} (${d[1]}) — ${bbbgNo(h, d)}`]));
    (h.acc || []).forEach((a) => L.push([a[2], h.owner, `Biên bản nghiệm thu ${a[0]} (${a[1]}) — ${a[5]}`]));
    (h.pays || []).filter((p) => p[8]).forEach((p) => L.push([p[8], 'Phòng Tài chính', `Thanh toán ${p[0]} — ${p[1]}`]));
    (h.docs || []).forEach((d) => L.push([d[2], h.owner, `${d[0]} ${d[1]} — ${d[5]}`]));
    (h.planAdd || []).forEach((p) => L.push([p.at, p.by, `Bổ sung đợt thanh toán ${p.name} (${p.rate}%) — căn cứ: ${p.base}`]));
    editsOf(h.code).forEach((x) => L.push([x.at, x.by, `Sửa thông tin: ${x.ch.map((c) => `${editLb(c[0])}: ${c[1] || '-'} → ${c[2] || '-'}`).join('; ')} — lý do: ${x.why}`]));
    if (h.liq && h.liq.closed) L.push([h.liq.closed, h.owner, 'Ký biên bản thanh lý, khoá dữ liệu hợp đồng']);
    ((U.tlYcLog || {})[h.code] || []).forEach((x) => L.push(x));
    if (h.updated) L.push([h.updated, h.owner, 'Cập nhật thông tin hợp đồng']);
    return L.filter((x) => x[0]).sort((a, b) => dk(b[0]).localeCompare(dk(a[0])));
  }
  /* Tab Tài liệu (B6, checklist hồ sơ của hệ thống cũ → card Danh sách tài liệu): [loại, số hiệu, ngày, cơ quan ban hành / người ký, số tiền, số bản, loại chứng từ, tệp]. */
  function docRows(h) {
    const R = [], n = nccName(h.ncc);
    (h.neg ? h.neg.rounds.filter((r) => r[5]) : []).forEach((r) => R.push(['Biên bản thương thảo', 'Vòng ' + r[0], r[1], 'VHT; ' + n, null, 2, 'Bản gốc', r[5]]));
    if (h.no) R.push(['Hợp đồng', h.no, h.sign, 'Thủ trưởng VHT; ' + n, h.value, h.esign ? 1 : 4, h.esign ? 'Bản điện tử (VContract)' : 'Bản gốc', h.noFile ? null : h.no.replace(/\//g, '-') + '.pdf', null, h.noFile ? 'Chưa tải bản đã ký lên hệ thống' : null]);
    (h.guar || []).forEach((g) => R.push(['Bảo lãnh thực hiện hợp đồng', blNo(g, h, 'BLTH'), g[3], g[5], g[1], 1, 'Bản gốc', blNo(g, h, 'BLTH').replace(/\//g, '-') + '.pdf']));
    (h.adv && hasAdv(h) ? h.adv : []).forEach((g) => R.push(['Bảo lãnh tạm ứng', blNo(g, h, 'BLTU'), g[2], g[4], g[1], 1, 'Bản gốc', blNo(g, h, 'BLTU').replace(/\//g, '-') + '.pdf']));
    (h.dl || []).filter((d) => d[3]).forEach((d) => {
      R.push(['Biên bản bàn giao', bbbgNo(h, d), d[3], 'VHT; ' + n, dlValue(h, d), 2, 'Bản gốc', bbbgNo(h, d) + '.pdf']);
      /* T79 G8: chứng từ bản sao của hàng nhập khẩu (CO / CQ) có Ngày sao CC/CT (GIẢ LẬP P-HD-01). */
      if (isImport(h) && fieldOf(h) === 'Hàng hóa') ['CO', 'CQ'].forEach((t) => R.push([t === 'CO' ? 'Chứng nhận xuất xứ (CO)' : 'Chứng nhận chất lượng (CQ)', `${t}-${hdNum(h)}-${d[0].slice(3)}`, dateAdd(d[3], -10), n, null, 1,
        'Bản sao chứng thực', `${t}-${hdNum(h)}-${d[0].slice(3)}.pdf`, dateAdd(d[3], -2), 'Kèm bộ chứng từ giao hàng ' + d[1].toLowerCase()]));
    });
    (h.acc || []).forEach((a) => R.push(['Biên bản nghiệm thu ' + NT_LB[accType(h, a)], bbntNo(h, a), a[2], 'VHT; ' + n, a[4], 2, 'Bản gốc', bbntNo(h, a) + '.pdf']));
    (h.pays || []).forEach((p) => { const x = payExt(h, p);
      invOf(h, p).forEach((v) => R.push(['Hóa đơn GTGT', v[0], v[1], n, v[3], 1, 'Hóa đơn điện tử', v[4], null, 'Hồ sơ thanh toán ' + p[0]]));
      if (x.no) R.push(['Đề nghị thanh toán', x.no, x.req, 'Trung tâm Mua sắm', net(p), 1, 'Bản gốc', x.no + '.pdf']); });
    (h.files || []).forEach((f) => R.push(['Tài liệu đính kèm khi tạo hợp đồng', '-', f.at, h.owner || 'VHT', null, 1, 'Bản điện tử', f.name]));
    (h.docs || []).forEach((d) => R.push([d[0], d[1], d[2], 'VHT; ' + n, d[4] == null ? null : Math.abs(d[4]), 2, d[5] === 'Đã ký' ? 'Bản gốc' : 'Dự thảo', d[5] === 'Đã ký' ? d[1].replace(/\//g, '-') + '.pdf' : null, null, d[5] === 'Đã ký' ? null : 'Chưa ký — chờ hoàn tất hồ sơ MS23.01']));
    if (h.liq && h.liq.file && h.liq.file[0] !== '-') R.push(['Hồ sơ thanh lý', h.liq.file[0], h.liq.file[1], 'VHT; ' + n, h.liq.final, 2, h.liq.closed ? 'Bản gốc' : 'Đang lập', h.liq.closed ? `BB-thanh-ly-${h.code}.pdf` : null]);
    return R;
  }
  /* [Kho comment 03/12 Nhi #398] bỏ khối Phân bổ nguồn vốn ở Chi tiết hợp đồng (allocTable / allocCard); allocOf vẫn dùng cho lọc Nguồn vốn, Loại / Tên đề tài dự án ở Danh sách. */
  /* T79 G7 / L4: Hàng hóa đã nhận — lọc Đợt + Từ khóa (như màn Hàng hóa nhận hệ thống cũ, ảnh 6530), thêm Hãng, Xuất xứ, Đơn giá chưa VAT, Thành tiền, Mã tài sản (SAP). */
  const RF = {};
  const DF = {}; // #510: lọc tab Tài liệu (Quy trình, Loại tài liệu, Từ khóa) theo hợp đồng
  /* #510: quy trình sinh ra tài liệu (văn bản đầu ra của hồ sơ) — theo loại tài liệu. */
  const DOC_SRC = [[/^(Biên bản thương thảo|Hợp đồng|Bảo lãnh)/, 'MS22 · Thương thảo và ký hợp đồng'], [/^(Biên bản bàn giao|Chứng nhận)/, 'MS23.02 · Bàn giao'], [/^Biên bản nghiệm thu/, 'MS23.03 · Nghiệm thu'],
    [/^(Hóa đơn|Đề nghị thanh toán)/, 'MS24 · Thanh toán'], [/^Hồ sơ thanh lý/, 'MS23.04 · Thanh lý'], [/^Tài liệu đính kèm/, 'Tạo hợp đồng']];
  const docSrc = (t) => (DOC_SRC.find((x) => x[0].test(t)) || [, 'MS23.01 · Văn bản phát sinh'])[1];
  const HF = {}; // #416: lọc tab Hàng hóa (Lô hàng, Mã & tên hàng hoá) theo hợp đồng
  /* [Kho comment 04/12 Nhi #496, #503] phân trang bảng dài trong Chi tiết hợp đồng (Hàng hóa, Hàng hóa đã nhận) — vpager như các danh sách (API phân trang). */
  const PG = {};
  const pgOf = (id) => PG[id] || (PG[id] = { page: 1, size: 10, psOpen: false });
  const paged = (id, rows) => { const s = pgOf(id), pages = Math.max(1, Math.ceil(rows.length / s.size)); if (s.page > pages) s.page = pages;
    return { rows: rows.slice((s.page - 1) * s.size, s.page * s.size), off: (s.page - 1) * s.size, nav: window.UI.pager({ id, total: rows.length, page: s.page, size: s.size, open: s.psOpen }) }; };
  const stt = (html, off) => (off ? html.replace(/<td class="ord">(\d+)<\/td>/g, (m0, n) => `<td class="ord">${Number(n) + off}</td>`) : html);
  /* [Kho comment 04/12 Nhi #503] Hàng hóa đã nhận tách thành tab riêng (danh sách dài, phân trang); cập nhật theo phụ lục danh sách hàng hóa của từng biên bản bàn giao (MS23.02). */
  function recvCard(h) {
    const k = K(), all0 = recvRows(h);
    if (!all0.length) return k.emptyCard('Hàng hóa đã nhận', 'Chưa có biên bản bàn giao — danh sách cập nhật theo phụ lục hàng hóa của biên bản bàn giao.');
    const f = RF[h.code] || (RF[h.code] = { dot: null, kw: '' }), kw = f.kw.trim().toLowerCase();
    const rows = all0.filter((r) => (!f.dot || r[0] === f.dot) && (!kw || `${r[1]} ${r[2] || ''} ${r[3]} ${r[13]}`.toLowerCase().includes(kw)));
    const dots = [...new Set(all0.map((r) => r[0]))];
    const bar = `<div class="grid3 mb8">${k.field('Đợt giao hàng', vSelect({ id: 'hd-rf-dot-' + hdNum(h), value: f.dot, placeholder: 'Tất cả', options: dots.map((x) => ({ value: x, label: x })), onChange: (x) => { f.dot = x; pgOf('hdp-nh-' + hdNum(h)).page = 1; rerender(); } }))}
      ${k.field('Từ khóa', `<input class="vctl" data-hd-rf-kw="${esc(h.code)}" placeholder="Tên hàng, Part number, serial, mã tài sản" value="${esc(f.kw)}">`)}</div>`;
    const pg = paged('hdp-nh-' + hdNum(h), rows);
    return k.card('Hàng hóa đã nhận', bar + stt(k.table([['Đợt', 100], ['ID hàng hóa', 110], ['Hàng hoá', 280], ['Ký mã hiệu / Part number', 170], ['Serial', 260], ['Hãng sản xuất', 140], ['Xuất xứ / Nhà phân phối', 170], ['Số lượng', 100, 'r'], ['Đơn vị tính', 110],
      ['Đơn giá chưa VAT (VNĐ)', 180, 'r'], ['Thành tiền chưa VAT (VNĐ)', 190, 'r'], ['Ngày giao theo HĐ', 140], ['Ngày giao thực tế', 140], ['Số ngày giao chậm', 140, 'r'], ['Mã tài sản (SAP)', 150]], pg.rows,
    (r) => `<td>${esc(r[0])}</td><td class="num">${esc(r[14])}</td><td>${k.clamp(r[1])}</td><td>${r[2] ? esc(r[2]) : k.dash}</td><td>${esc(r[3])}</td><td>${r[9] ? esc(r[9]) : k.dash}</td><td>${r[10] ? k.clamp(r[10]) : k.dash}</td><td class="r num">${r[4]}</td><td>${esc(r[5])}</td>
      <td class="r num">${vnd(r[11])}</td><td class="r num">${vnd(r[12])}</td><td class="num">${esc(r[6])}</td><td class="num">${esc(r[7])}</td><td class="r num">${r[8] ? `<span class="due-over">${r[8]}</span>` : '0'}</td>
      <td>${/^\d/.test(r[13]) ? esc(r[13]) : `<span class="cap">${esc(r[13])}</span>`}</td>`), pg.off) + pg.nav,
    'Cập nhật theo phụ lục hàng hóa của các biên bản bàn giao; mã tài sản đồng bộ từ SAP sau khi ghi tăng');
  }
  /* T79 L3: card Xuất nhập khẩu (theo đề xuất DX-18) — chỉ hiện với hợp đồng có hàng nhập khẩu. */
  function xnkCard(h) {
    const k = K();
    if (!isImport(h) || fieldOf(h) !== 'Hàng hóa') return '';
    /* [Kho comment 04/12 Nhi #505] mở cho người dùng chỉnh sửa (Phòng Hợp đồng, hợp đồng chưa đóng) — nút Cập nhật, hộp thoại xnkDlg. */
    const x = xnkOf(h), pid = Flow.state.persona, canEd = h.st !== 'DONG' && (pid === 'phd' || D.allAccess(pid));
    const hd0 = `<div class="vcard-h"><h3>Xuất nhập khẩu</h3>${canEd ? `<button type="button" class="vbtn secondary" data-hd-xnk="${esc(h.code)}">${icon('edit')} Cập nhật</button>` : ''}</div>`;
    if (!x) return `<section class="vcard pad24" data-hd-xnk-card>${hd0}<div class="empty-t">Chưa có tờ khai hải quan — thông tin nhập khi hàng thông quan.</div></section>`;
    const t = (v) => (v == null ? k.dash : vndT(v));
    return `<section class="vcard pad24" data-hd-xnk-card>${hd0}<div class="ginfo c3">
      ${k.kv('Số tờ khai hải quan', esc(x.tk))}${k.kv('Ngày tờ khai hải quan', esc(x.tkDate))}${k.kv('Mã hồ sơ hải quan', esc(x.hs))}
      ${k.kv('Thuế nhập khẩu', t(x.tax))}${k.kv('Thuế VAT hàng nhập khẩu', t(x.vat))}${k.kv('Tỉ giá của tờ khai hải quan', esc(x.fx))}
      ${k.kv('Số / ngày QĐ phê duyệt hợp đồng', x.qd ? esc(x.qd + (x.qdDate ? ' ngày ' + x.qdDate : '')) : null)}${k.kv('Giấy phép nhập khẩu', esc(x.gp))}${k.kv('Giấy xác nhận hàng ANQP', esc(x.anqp))}
      ${k.kv('Giấy chứng nhận người sử dụng cuối cùng', x.euc ? esc(x.euc + (x.eucDate ? ' ngày ' + x.eucDate : '')) : null)}${k.kv('File xuất nhập khẩu', `<a class="link-red" href="#" data-dl="${esc(x.file)}">${esc(x.file)}</a>`, 'span2')}</div></section>`;
  }
  /* Bản ghi tạo trên prototype (localStorage riêng). */
  const KEY = 'dtms-proto-hop-dong';
  let U = { hd: [], add: {} };
  try { U = Object.assign(U, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* bỏ qua */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(U)); } catch (e) { /* bỏ qua */ } };
  /* T108 L3 (BA 03/12, INDEX C20 d): Sửa thông tin = sửa dữ liệu nhập sai, không phải sửa đổi hợp đồng. Danh sách trường sửa được là cấu hình — chỉ trường quản lý
     không thuộc nội dung đã ký; giá trị, tiến độ, hạng mục, điều khoản, đối tác, số / ngày ký chỉ đổi qua Phụ lục hợp đồng (MS23.01, QT-10.2.4 bước 9).
     Mỗi lần sửa ghi Lịch sử tác động: trường, giá trị cũ → mới, lý do (audit log của hợp đồng). */
  const EDIT_F = [['title', 'Tên hợp đồng'], ['goods', 'Hàng hóa'], ['payer', 'Người chuyển tiền'], ['focal', 'Đầu mối dự án, đơn vị'], ['kcs', 'Đầu mối KCS'], ['note', 'Ghi chú']];
  const editLb = (f) => (EDIT_F.find((x) => x[0] === f) || [f, f])[1];
  const editsOf = (code) => ((U.edit || {})[code] || []);
  function applyEdit(o) { editsOf(o.code).forEach((x) => x.ch.forEach((c) => { o[c[0]] = c[2]; })); return o; }
  const canEdit = (h) => ['TH', 'TL'].includes(h.st) && (Flow.state.persona === 'phd' || D.allAccess(Flow.state.persona));
  /* #479: đợt bổ sung — hợp đồng chạy luồng nối vào D.hdPayPlan (hồ sơ MS24 đọc theo chỉ số đợt), hợp đồng khác nối vào kế hoạch hiển thị. */
  const all = () => U.hd.concat(H0).map((h) => { const a = U.add[h.code] || {}; const o = applyEdit(live(Object.assign({}, h, { docs: (h.docs || []).concat(a.docs || []), pays: (h.pays || []).concat(a.pays || []), dl: (h.dl || []).concat(a.dl || []), liq: h.liq || a.liq, st: a.st || h.st, planAdd: a.planAdd || [] })));
    if (o.planAdd.length && o.code !== RUN) o.plan = planOf(o).rows.concat(o.planAdd.map((p) => [p.name, p.cond, p.rate, p.value]));
    return o; });
  const hdOf = (code) => all().find((h) => h.code === code) || null;
  const byPkg = (pkg) => all().find((h) => h.pkg === pkg || (h.pkgs || []).includes(pkg)) || null;

  /* ---------- T25: hợp đồng chạy luồng (D-47, D-48) ----------
     Hồ sơ MS22 của hợp đồng ghi trạng thái, số / ngày ký, dữ liệu tab Thương thảo & ký kết. Chưa tạo hồ sơ thì hợp đồng giữ dữ liệu mẫu. */
  const RUN = 'HĐ-2026-0052', dateAdd = (s, n) => { const [d, m, y] = s.split('/').map(Number); return new Date(y, m - 1, d + n).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }); };
  ((U.add[RUN] || {}).planAdd || []).forEach((p) => D.hdPayPlan[RUN].push({ name: p.name, cond: p.cond, rate: p.rate, value: p.value, adv: 0, hold: 0, add: true }));
  const case22 = (code) => Flow.caseOf(D.hdCaseCode(code));
  const wOf = (c) => (c.ui.hdWarranty != null ? c.ui.hdWarranty : c.vars.hdFixed ? D.hdWarrantyMin : 18);
  /* Đối chiếu dự thảo: giá, phạm vi, tiến độ khớp theo KQLCNT; dòng bảo hành đọc kết quả thương thảo. */
  const checkRows = (w) => [{ canCu: 'KQLCNT', noiDung: 'Giá hợp đồng bằng giá trúng thầu 191,20 tỷ đồng', ketQua: 'Khớp' }, { canCu: 'KQLCNT', noiDung: 'Phạm vi 4 hạng mục bằng phạm vi gói thầu', ketQua: 'Khớp' },
    { canCu: 'HSMT', noiDung: `Bảo hành thiết bị tối thiểu ${D.hdWarrantyMin} tháng — dự thảo ghi ${w} tháng cho lò hàn`, ketQua: w >= D.hdWarrantyMin ? 'Khớp' : 'Không khớp' }, { canCu: 'KQLCNT', noiDung: 'Loại hợp đồng Trọn gói', ketQua: 'Khớp' }];
  function live(h) {
    if (h.code !== RUN) return h;
    const c = case22(h.code);
    if (!c) return h;
    const at = (n) => { const x = c.history.filter((y) => String(y.task) === String(n) && y.who).pop(); return x ? Flow.dateOf(x.t) : null; };
    const w = wOf(c), ai = c.vars.aiHd, st = c.status === 'approved' ? 'TH' : c.tokens.some((t) => Number(t.task) >= 9) ? 'KY' : 'TT';
    const rounds = [].concat(at(4) ? [['1', at(4), 'Phụ lục kỹ thuật (đơn vị sử dụng) và body, phụ lục giá (Phòng Hợp đồng)', c.ui.hdThongNhat || 'Danh mục, cấu hình thiết bị; đơn giá theo HSDT; điều kiện thanh toán', c.vars.hdFixed || (c.ui.hdWarranty || 0) >= D.hdWarrantyMin ? '' : `Bảo hành lò hàn: nhà thầu đề xuất ${w} tháng`, c.ui.hdBb1 ? `Bien-ban-thuong-thao-${h.code.replace('Đ', 'D')}.pdf` : '']] : [],
      at(6) ? [['2', at(6), 'Thống nhất lại qua email theo cảnh báo AI', c.ui.hdThongNhatLai || `Bảo hành lò hàn ${w} tháng`, '', '']] : []);
    const ver = 1 + c.history.filter((y) => ['6', '7'].includes(String(y.task)) && y.who).length;
    const sign = [['Ký soạn thảo', 'Trưởng phòng Hợp đồng', at(5) || at(4), at(8), at(8) ? 'Đã ký' : 'Chờ ký'], ['Ký nháy Trung tâm Mua sắm, Đơn vị sử dụng', 'Trung tâm Mua sắm; Đơn vị sử dụng', at(8), at(9), at(9) ? 'Đã ký' : 'Chờ ký'],
      ['Ký hợp đồng', 'Thủ trưởng VHT', at(9), at(10), at(10) ? 'Đã ký' : 'Chờ ký'], ['Nhà thầu ký', K().nccName(h.ncc), at(12), c.status === 'approved' ? at(13) : null, c.status === 'approved' ? 'Đã ký' : 'Chờ ký']].filter((r) => r[2]);
    const out = Object.assign({}, h, { st, stepName: c.tokens.length ? 'MS22 · ' + [...new Set(c.tokens.map((t) => window.BPMN_FLOWS.MS22.tasks[t.task].name))].join(', ') : null,
      neg: { rounds, check: checkRows(w).map((r) => [r.canCu, r.noiDung, r.ketQua === 'Khớp' ? 'Khớp' : 'Lệch']), ai: ai ? [ai.ok ? 'Đạt' : 'Chưa đạt', ai.ok ? 'Dự thảo khớp KQLCNT, HSMT và HSDT trúng thầu.' : ai.issues.map((x) => x.noiDung).join(' ')] : null,
        versions: at(4) ? [['v' + ver, at(6) || at(7) || at(4), `Dự thảo theo ${c.ui.hdMau || 'mẫu hợp đồng mua sắm thiết bị'}`, 'Phòng Hợp đồng']] : [], diff: [], sign } });
    /* T79 (D-131 Q5): người phụ trách sửa ở MS22 bước 1 ghi lại vào hợp đồng. */
    [['hdNguoiChuyenTien', 'payer'], ['hdDauMoi', 'focal'], ['hdDauMoiKcs', 'kcs'], ['hdGhiChu', 'note']].forEach(([a, b]) => { if (c.ui[a]) out[b] = c.ui[a]; });
    /* Gỡ tạm dừng ký: xong bước 9 (đã nhập số văn bản giải quyết kiến nghị — GIẢ LẬP P-134). */
    if (at(9)) delete out.held;
    if (c.status === 'approved') {
      const d = c.ui.hdNgayKy || at(13);
      Object.assign(out, { no: c.ui.hdSo || `${h.code.slice(-3)}/2026/HĐMB-VHT`, sign: d, eff: d, end: dateAdd(d, 210), esign: c.vars.hdSign !== 'GIAY', updated: at(13) });
      liveDocs(out);
      liveTrack(out);
      livePays(out);
      liveClose(out);
      liveBg(out);
    }
    return out;
  }
  /* MS23.01: hồ sơ đã xong là văn bản đã ký của hợp đồng (bất biến). Phụ lục đổi giá trị, ngày hết hạn, thêm dòng hạng mục để bảng Hạng mục khớp giá trị; Biên bản phạt ghi Phạt / bồi thường. */
  const casesOfP = (code, p) => Flow.cases(code).filter((c) => c.vars.process === p), casesOf01 = (code) => casesOfP(code, 'MS23.01');
  function liveDocs(out) {
    const list = casesOf01(out.code).filter((c) => c.status === 'approved');
    if (!list.length) return;
    const sua = list.filter((c) => D.hdVbSua(c.ui)), pen = list.filter((c) => c.ui.vbLoai === D.hdVbTypes[2]), v0 = out.value, e0 = out.end;
    const delta = (c) => Number(c.ui.vbGiaTri) || 0, day = (c) => Number(c.ui.vbGiaHan) || 0, sum = sua.reduce((s0, c) => s0 + delta(c), 0), ext = sua.reduce((s0, c) => s0 + day(c), 0);
    out.docs = (out.docs || []).concat(list.map((c) => [c.ui.vbLoai || D.hdVbTypes[0], c.ui.vbSo || c.code, c.ui.vbNgayKy || Flow.dateOf(c.clock), c.ui.vbNoiDung || c.name, D.hdVbSua(c.ui) ? delta(c) || null : pen.includes(c) ? -Number(c.ui.vbGiaPhat) || null : null, 'Đã ký']));
    if (pen.length) out.penalty = (out.penalty || []).concat(pen.map((c) => [c.ui.vbNoiDung || c.name, Number(c.ui.vbGiaPhat) || 0, 'Khấu trừ khi thanh toán', 'Chưa khấu trừ']));
    if (!sua.length) return;
    Object.assign(out, { value: r2(v0 + sum), end: ext ? dateAdd(e0, ext) : e0, exec: ext ? `${out.exec}; gia hạn ${ext} ngày theo phụ lục` : out.exec, annexName: sua.length > 1 ? `${sua.length} phụ lục` : `Phụ lục ${sua[0].ui.vbSo || sua[0].code}`,
      annex: [['Giá trị hợp đồng', `${ty(v0, 2)} tỷ đồng`, `${ty(r2(v0 + sum), 2)} tỷ đồng`], ['Ngày kết thúc hợp đồng', e0, ext ? dateAdd(e0, ext) : e0]], items: out.items.concat(sua.filter((c) => delta(c)).map((c) => [`Điều chỉnh theo ${c.ui.vbSo || c.code}`, 'Gói', 1, delta(c)])) });
    if (sum) out.value0 = v0;
    if (ext) out.end0 = e0;
  }
  /* MS23.02: trạng thái đợt theo hồ sơ bàn giao (cột thứ 8 của dòng đợt), không gộp các kết quả thành đã bàn giao (DG-MS23.02 §C.24). Hủy toàn bộ: hợp đồng Chấm dứt (GIẢ LẬP P-123). */
  function liveBg(out) {
    const list = casesOfP(out.code, 'MS23.02');
    if (!list.length || !out.track) return;
    const gi = out.track.vars.track.ms.filter((m) => m.kind === 'GIAO');
    const label = (c) => (c.vars.hold ? [c.vars.hold, 'warning'] : c.status !== 'approved' ? ['Đang bàn giao', 'info'] : c.ui.bgLoai === 'Dịch vụ' ? ['Đã chuyển nghiệm thu', 'info'] : ['Đã hủy', 'error']);
    (out.dl || []).forEach((d, i) => { const c = list.find((x) => x.vars.msName === gi[i].name); if (c && !d[3]) d[7] = label(c); });
    if (list.some((c) => c.status === 'approved' && c.ui.bgPhamVi === D.hdBgHuy[1])) out.st = 'CD';
  }
  /* MS24: kế hoạch thanh toán có sau khi ký; mỗi hồ sơ con là một dòng hồ sơ thanh toán. Đã qua bước 18 là đã chi tiền; cột SAP theo bước 20. */
  function livePays(out) {
    const plan = D.hdPayPlan[out.code], at = (c, n) => { const x = c.history.filter((y) => String(y.task) === String(n) && y.who).pop(); return x ? Flow.dateOf(x.t) : null; };
    const stOf = (c) => { const n = c.tokens.map((t) => Number(t.task)); return at(c, 18) ? 'PAID' : n.includes(18) ? 'PAY' : n.some((x) => (x >= 7 && x <= 10) || (x >= 13 && x <= 16)) ? 'SIGN' : 'DRAFT'; };
    const base = (p) => (!p.need ? null : p.need[0] === 'GIAO' ? 'BG-' + String(p.need[1] + 1).padStart(2, '0') : 'NT-01');
    out.plan = plan.map((p) => [p.name, p.cond, p.rate, p.value]);
    out.pays = (out.pays || []).concat(casesOf24(out.code).map((c) => { const p = plan[c.vars.dot], st = stOf(c);
      return [c.code, p.name, base(p), p.value, p.adv, 0, p.hold, st, c.ui.ttNgayTT || at(c, 18), c.status === 'approved' ? ['Đã đồng bộ ' + at(c, 19), 'success'] : c.tokens.some((t) => Number(t.task) === 20) ? ['Lỗi đồng bộ', 'error'] : ['Chưa đồng bộ', 'default'], true]; }));
  }
  /* MS23.04: có hồ sơ thanh lý thì hợp đồng Đang thanh lý, xong là Đã thanh lý; không yêu cầu thanh lý thì giữ nguyên. */
  function liveClose(out) {
    const c = Flow.caseOf(D.hdCaseCode(out.code, 'MS23.04'));
    if (!c || c.vars.plan === 'KHONG') return;
    const closed = c.status === 'approved', done = (out.ms || []).every((m) => m[2]), hold = D.hdPayPlan[out.code].slice(-1)[0].value;
    out.st = closed ? 'DONG' : 'TL';
    out.liq = { cond: [['Hoàn thành giao hàng, nghiệm thu toàn bộ hạng mục', done], ['Thanh toán các đợt trước thanh lý (đợt cuối trả sau biên bản thanh lý)', out.value - paidSum(out) <= hold + 0.001], ['Không còn vi phạm, phạt chưa xử lý', true], ['Nghĩa vụ bảo hành chuyển sang theo dõi riêng', true]],
      file: [c.code, Flow.dateOf(c.history[0].t), closed ? 'Đã ký biên bản thanh lý — hợp đồng đã đóng' : c.vars.hold || 'Đang lập'], final: c.ui.tlQuyetToan != null ? Number(c.ui.tlQuyetToan) : out.value, closed: closed ? c.ui.tlNgay || Flow.dateOf(c.clock) : null };
  }
  const casesOf24 = (code) => Flow.cases(code).filter((c) => c.vars.process === 'MS24');
  /* T108 L1: hợp đồng có yêu cầu thanh lý không (hồ sơ MS23.04 chọn "Không thực hiện thanh lý" thì không) và ngày ký biên bản thanh lý. */
  const tlCase = (h) => Flow.caseOf(D.hdCaseCode(h.code, 'MS23.04'));
  /* T108 L2 (INDEX C20 a, b; HD-NOTE Q&A 10 "tùy hợp đồng có yêu cầu biên bản thanh lý không"): Yêu cầu biên bản thanh lý là trường của hợp đồng — AI trích từ điều khoản
     ở MS23 bước 1, sửa được (nút Sửa thông tin, L3) tới khi MS23.03 chốt phương án ký ở cổng G3. Thứ tự đọc: giá trị đã chốt trên hồ sơ MS23.03 → giá trị đã sửa (U.tlYc,
     khi đã có hồ sơ theo dõi MS23) → theo mẫu hợp đồng: mẫu 9, 10 (hợp đồng ngoại) không có thanh lý, 28 mẫu trong nước có (BM-HD-2026). */
  const tlYcOf = (h) => {
    if (!h) return true;
    const n = Flow.caseOf(D.hdCaseCode(h.code, 'MS23.03')), t = Flow.caseOf(D.hdCaseCode(h.code, 'MS23')), tr = t && t.vars.track;
    if (n && n.vars.tlYc != null) return n.vars.tlYc;
    if (tr && (U.tlYc || {})[h.code] != null) return U.tlYc[h.code];
    return !['9', '10'].includes((mauHd(h) || {}).code || h.mau);
  };
  /* [Kho comment 10/12 Nhi #522] Điều kiện thanh lý là trường chữ của hợp đồng (AI trích từ điều khoản thanh lý ở MS23 bước 1 cùng Yêu cầu biên bản thanh lý, sửa được bằng Sửa thông tin).
     GIẢ LẬP P-HD-17: hợp đồng mẫu không có tlDk thì hiện câu điều khoản chung của mẫu trong nước (BM-HD-2026). */
  const tlDkOf = (h) => h.tlDk || (tlYcOf(h) ? 'Hai bên hoàn thành nghĩa vụ giao hàng, nghiệm thu, thanh toán theo hợp đồng; bên bán còn hiệu lực bảo lãnh bảo hành theo điều khoản bảo hành. Biên bản thanh lý lập trong 30 ngày kể từ khi hết hạn hợp đồng.'
    : 'Hợp đồng không quy định lập biên bản thanh lý.');
  /* Sửa trường (dữ liệu AI trích sai — C20 d: sửa trực tiếp, có nhật ký). Chỉ khi đã có hồ sơ theo dõi MS23 và MS23.03 chưa chốt phương án ký. */
  const tlYcEditable = (code) => { const n = Flow.caseOf(D.hdCaseCode(code, 'MS23.03')), t = Flow.caseOf(D.hdCaseCode(code, 'MS23')); return !!(t && t.vars.track) && !(n && n.vars.plan); };
  function setTlYc(code, val, by) {
    if (!tlYcEditable(code)) return false;
    const old = tlYcOf(hdOf(code));
    (U.tlYc = U.tlYc || {})[code] = !!val;
    if (old !== !!val) (U.tlYcLog = U.tlYcLog || {})[code] = ((U.tlYcLog || {})[code] || []).concat([[Flow.dateOf(Flow.state.clock), by || (D.personas.find((x) => x.id === Flow.state.persona) || {}).name || '', `Sửa Yêu cầu biên bản thanh lý: ${old ? 'Có' : 'Không'} → ${val ? 'Có' : 'Không'}`]]);
    persist();
    return true;
  }
  const tlReq = (h) => { const c = tlCase(h); return tlYcOf(h) && !(c && c.vars.plan === 'KHONG'); };
  const tlSigned = (h) => { const c = tlCase(h); return c && c.status === 'approved' ? c.ui.tlNgay || Flow.dateOf(c.clock) : null; };
  /* Đợt đến hạn (GIẢ LẬP P-147 phần checklist): đủ điều kiện khi mốc căn cứ có ngày thực tế (tạm ứng: ngày hợp đồng đã ký, bắt đầu theo dõi MS23); đợt cuối (liq) thêm biên bản thanh lý đã ký
     nếu hợp đồng có yêu cầu thanh lý. Ngày đủ điều kiện = ngày hệ thống gửi email + thông báo nhắc Đơn vị đề xuất (job theo kế hoạch thanh toán — sự kiện CONTRACT_PAYMENT_DUE). */
  function payDue(h) {
    const ms = h.track ? h.track.vars.track.ms : [], kind = (k) => ms.filter((m) => m.kind === k), used = casesOf24(h.code).map((c) => c.vars.dot);
    return D.hdPayPlan[h.code].map((p, i) => {
      const base = !p.need ? (h.track ? Flow.dateOf(h.track.clock) : null) : p.need[0] === 'HOLD' ? null : (kind(p.need[0])[p.need[1]] || {}).actual || null;
      const liq = p.liq && tlReq(h) ? tlSigned(h) : true, at = base && liq ? [base, liq === true ? base : liq].sort((a, b) => Flow.clockOf(a) - Flow.clockOf(b))[1] : null;
      return Object.assign({ i, used: used.includes(i), at, waitTl: !!(base && !liq) }, p);
    });
  }
  /* Đợt tạo được hồ sơ: chưa có hồ sơ, đã đến hạn. */
  const nextPays = (h) => payDue(h).filter((p) => !p.used && p.at);
  /* MS23 Tổng quan: hồ sơ theo dõi ghi mốc, đợt bàn giao, nghiệm thu về hợp đồng (DG-MS23 §B.5). Bàn giao, nghiệm thu chi tiết do MS23.02, MS23.03 ghi từ B4, B6. */
  function liveTrack(out) {
    const t = Flow.caseOf(D.hdCaseCode(out.code, 'MS23')), tr = t && t.vars.track;
    if (!tr) return;
    const gi = tr.ms.filter((m) => m.kind === 'GIAO'), nt = tr.ms.filter((m) => m.kind === 'NT' && m.actual), bg = (i) => 'BG-' + String(i + 1).padStart(2, '0');
    Object.assign(out, { track: t, ms: tr.ms.map((m) => [m.name, m.plan, m.actual, m.rate]),
      dl: gi.map((m, i) => [bg(i), `Đợt ${i + 1}`, m.plan, m.actual, m.site, m.goods, m.actual ? 'Đạt' : null]),
      acc: nt.map((m) => ['NT-01', 'Tổng thể', m.actual, 'Toàn bộ hạng mục', out.value, 'Đạt', '']),
      qty: Object.assign({}, ...gi.map((m, i) => ({ [bg(i)]: m.qty })), nt.length ? { 'NT-01': out.items.map((r, i) => [i, r[2]]) } : {}) });
  }

  /* ---------- Chỉ số suy ra (S4: từ mốc / nghiệm thu / thanh toán của chính hợp đồng) ---------- */
  function eff(h) {
    if (h.st === 'TT' || h.st === 'KY') return ['Chưa hiệu lực', 'default'];
    if (h.st === 'CD') return ['Chấm dứt', 'error'];
    if (h.st === 'DONG' || dk(h.end) < dk(TODAY)) return ['Hết hiệu lực', 'default'];
    return ['Đang hiệu lực', 'success'];
  }
  const lateMs = (h) => (h.ms || []).filter((m) => !m[2] && dk(m[1]) < dk(TODAY));
  function prog(h) {
    if (h.st === 'TT' || h.st === 'KY') return ['Chưa thực hiện', 'default'];
    if ((h.ms || []).length && h.ms.every((m) => m[2])) return ['Hoàn thành', 'success'];
    return lateMs(h).length ? ['Chậm tiến độ', 'error'] : ['Đúng tiến độ', 'info'];
  }
  const doneRate = (h) => (h.ms || []).filter((m) => m[2]).reduce((s, m) => s + m[3], 0);
  const accSum = (h) => r2((h.acc || []).filter((a) => a[5] === 'Đạt').reduce((s, a) => s + a[4], 0));
  const net = (p) => r2(p[3] - p[4] - p[5] - p[6]);
  const paidSum = (h) => r2((h.pays || []).filter((p) => p[7] === 'PAID').reduce((s, p) => s + net(p), 0));
  const advOf = (h) => (h.pays || []).filter((p) => p[1] === 'Tạm ứng' && p[7] === 'PAID').reduce((s, p) => s + p[3], 0);
  const advBack = (h) => r2((h.pays || []).filter((p) => p[7] === 'PAID').reduce((s, p) => s + p[4], 0));
  /* Đã thanh toán (ròng) gồm tạm ứng; còn phải thanh toán = giá trị HĐ - đã thanh toán ròng - phạt / giảm trừ đã chốt. */
  /* 03/12: HĐ Khung không thanh toán trực tiếp — thanh toán ở từng HĐ PO (không tính trùng giá trị khung vào còn phải thanh toán). */
  const remain = (h) => (h.kindK === 'TTK' ? 0 : r2(h.value - paidSum(h)));
  /* P-80 (giả lập, D-44): ngưỡng cảnh báo = tham số hệ thống (sys_config) — bảo đảm 30, hợp đồng 90, thỏa thuận khung 90 ngày. */
  const WARN = { guar: 30, hd: 90, fw: 90 };
  const warnDays = (k) => WARN[k];
  const guarWarn = (h) => (h.guar || []).filter((g) => ['TH', 'TL'].includes(h.st) && dk(g[4]) >= dk(TODAY) && days(TODAY, g[4]) <= warnDays('guar'));
  const hdSoon = (h) => !!h.end && ['TH', 'TL'].includes(h.st) && dk(h.end) >= dk(TODAY) && days(TODAY, h.end) <= warnDays('hd');
  const nccName = (c) => K().nccName(c);
  const pkgLink = (h) => (h.pkg ? `<a class="link" data-go="goi-thau/${encodeURIComponent(h.pkg)}">${esc(h.pkg)}</a>` : esc(h.pkgText || '-'));
  function srcObj(h) {
    if (!h.pkg) return { kh: h.khText, origin: h.originText, originHref: h.src === 'TTR' && h.originText ? T().srcHref('DXMS', h.originText) : null };
    const g = T().pkOf(h.pkg), k = g && T().khAll().find((x) => x.code === g.kh);
    return { g, kh: g && g.kh, origin: k ? k.src[1] : '', originHref: k ? T().srcHref(k.src[0], k.src[1]) : null };
  }
  /* T67 H5 (T66 L5, H-Q4 = A): cột / lọc theo màn Hợp đồng của hệ thống cũ (HT-HD-IMG), chỉ thứ đã có nguồn. Thanh toán chậm GIẢ LẬP = có biên bản nghiệm thu Đạt
     chưa lập hồ sơ thanh toán; Giao hàng chậm = mốc quá hạn chưa có ngày thực tế (lateMs). */
  /* [Kho comment 01/12 Nhi #184, #309] Hình thức ký đủ 4 loại theo hệ thống cũ: Ký cứng, Ký điện tử, Ký MSC, Đặc biệt (thay D-128 B1 chỉ giữ 2 loại).
     Hợp đồng mẫu: ký VContract → Ký điện tử, ký giấy → Ký cứng; h.signK đặt riêng cho Ký MSC / Đặc biệt (GIẢ LẬP P-HD-07: khi nào dùng Ký MSC / Đặc biệt chưa có trong quy trình mới). */
  const SIGN_K = ['Ký cứng', 'Ký điện tử', 'Ký MSC', 'Đặc biệt'];
  /* [Kho comment 03/12 Nhi #388] Hàng hóa của hợp đồng: dropdown một lựa chọn. Hợp đồng mẫu chưa ghi loại thì suy từ Lĩnh vực (GIẢ LẬP P-HD-09).
     [Kho comment 04/12 Nhi #500] danh sách 15 loại (màn Thêm mới, Tìm kiếm nâng cao) — trùng các nhóm mẫu BM-HD-DS: phức tạp 1.x / 3.x / 5, đơn giản 7.x / 11.x;
     giá trị cũ (11 loại hệ thống cũ) quy đổi bằng GOODS_OLD. */
  const GOODS_K = ['Hàng hóa sẵn có', 'Hàng hóa theo yêu cầu', 'Hàng hóa sẵn có và dịch vụ', 'Hàng hóa theo yêu cầu và dịch vụ', 'Hàng hóa phần mềm/license phần mềm',
    'Hàng hóa đơn giản, sẵn có', 'Hàng hóa đơn giản, sẵn có và dịch vụ', 'Hàng hóa đơn giản phần mềm/license phần mềm', 'Dịch vụ phi tư vấn', 'Dịch vụ phi tư vấn vận chuyển',
    'Dịch vụ phi tư vấn đào tạo', 'Dịch vụ tư vấn', 'Dịch vụ đơn giản', 'Dịch vụ đơn giản vận chuyển', 'Dịch vụ đơn giản đào tạo'];
  const GOODS_OLD = { 'HH Theo yêu cầu': GOODS_K[1], 'Vật tư linh kiện': GOODS_K[0], 'Phần mềm/License phần mềm': GOODS_K[4], 'Hàng hóa sẵn có và Dịch vụ': GOODS_K[2],
    'HH Theo yêu cầu và Dịch vụ': GOODS_K[3], 'Dịch vụ': GOODS_K[8], 'Dịch vụ vận chuyển': GOODS_K[9], 'Dịch vụ đào tạo': GOODS_K[10] };
  /* [Kho comment 04/12 Nhi #498] Phạm vi hợp đồng — mặc định theo đối tác (nước ngoài → HĐ quốc tế), sửa được; HĐ quốc tế dùng mẫu 9 / 10. */
  const SCOPE_K = ['HĐ trong nước', 'HĐ quốc tế'];
  const scopeDef = (ncc) => (ncc && (D.nccOf(ncc) || {}).kind === 'NN' ? SCOPE_K[1] : SCOPE_K[0]);
  const scopeOf = (h) => h.scopeK || scopeDef(h.ncc);
  const signForm = (h) => (!h.sign ? '' : h.signK || (h.esign ? 'Ký điện tử' : 'Ký cứng'));
  const row = (h) => { const pre = Math.round((h.value / (1 + (h.vat || 10) / 100)) * 1000) / 1000;
    const al = allocOf(h), pl = planOf(h).rows;
    return Object.assign({}, h, { eff: eff(h)[0], prog: prog(h)[0], nccN: nccName(h.ncc), signF: signForm(h), pre, paid: paidSum(h), left: remain(h),
      rate: h.value ? Math.round(paidSum(h) / h.value * 100) : 0, payLate: payable(h).length > 0, dlLate: lateMs(h).length > 0,
      /* T75: dữ liệu cho bộ lọc theo hệ thống cũ (HT-HD-IMG2 6505). */
      block: blockOf(h), field: fieldOf(h), funds: al.map((a) => a.fund), loais: al.map((a) => a.loai), nvs: al.map((a) => a.nv), itemsText: h.items.map((r) => r[0]).join(' '),
      dPayPlan: payPlanDates(h, pl), dPayAct: (h.pays || []).filter((p) => p[7] === 'PAID').map((p) => p[8]), dGhPlan: (h.ms || []).map((m) => m[1]).concat((h.dl || []).map((d) => d[2])),
      dGhAct: (h.ms || []).map((m) => m[2]).concat((h.dl || []).map((d) => d[3])), dHoc: (h.dl || []).map((d) => d[3]), dTl: [h.liq && h.liq.closed],
      /* T79: PAC / FAC tách hai lọc (L1); Phân loại (L5), Nguồn hình thành (L6). */
      dPac: (h.acc || []).filter((a) => a[5] === 'Đạt' && accType(h, a) === 'PAC').map((a) => a[2]), dFac: (h.acc || []).filter((a) => a[5] === 'Đạt' && accType(h, a) !== 'PAC').map((a) => a[2]),
      /* #460: HĐ PO tạo ở Thêm mới là dòng hợp đồng Phân loại HĐ PO (mở Chi tiết hợp đồng); stD = trạng thái hiển thị (#185). */
      kind: h.kindK === 'PO' || h.kindK === 'TTK' ? h.kindK : 'HD', stD: stOf(h), srcK: h.src, goodsK: goodsOf(h) }); };
  /* T79 L5 (D-131 Q4): lưới SCR-84 gộp dòng thỏa thuận khung / đơn hàng (PO) khi chọn Phân loại — mã dòng mở SCR-87. */
  /* SCR-87: HĐ khung đã là dòng hợp đồng (all()); chỉ thêm dòng đơn hàng ĐH-… cũ (chỉ xem) và thỏa thuận khung U.fw tạo trên prototype cũ. */
  const fwRows = () => fwAll().flatMap((f) => (f.hd ? [] : [Object.assign({ kind: 'TTK', code: f.code, title: f.title, ncc: f.ncc, nccN: nccName(f.ncc), value: f.value, sign: f.from, unit: f.unit, cur: 'VND', fwCode: f.code, fwSt: fwSt(f) })])
    .concat(ordersOf(f).filter((o) => !/^HĐ-/.test(o[0])).map((o) => ({ kind: 'PO', code: o[0], title: o[2], ncc: f.ncc, nccN: nccName(f.ncc), value: o[3], sign: o[1], unit: f.unit, cur: 'VND', fwCode: f.code, ordSt: o[4] }))));
  /* [Review 28/11 Nhi #183] tên ba phân loại theo hệ thống cũ (HT-HD-IMG2): HĐ thường · HĐ PO · HĐ Khung. */
  const KIND_LB = { HD: 'HĐ thường', PO: 'HĐ PO', TTK: 'HĐ Khung' };
  /* [Review 28/11 Nhi #202] hợp đồng Lưu nháp: chưa có mã, chưa khởi tạo MS22; lưu riêng (U.drafts), không vào all() nên Tổng quan / Báo cáo không tính. */
  /* #185 (03/12): bản nháp mang trạng thái Soạn Hợp đồng như hệ thống cũ (chưa có mã hợp đồng). */
  const NHAP = HD_ST.TT;
  const drafts = () => U.drafts || [];
  const draftRows = () => drafts().map((d) => ({ kind: 'HD', draft: true, st: 'NHAP', stD: 'TT', id: d.id, code: '', title: d.v.title, ncc: d.v.ncc, nccN: d.v.ncc ? nccName(d.v.ncc) : '', unit: d.v.unit, owner: d.owner, srcK: d.v.srcK,
    pkg: d.v.pkg, updated: d.updated }));
  const draftCell = (k, h) => `<td class="c">${badge(...NHAP)}</td><td><a class="link" data-go="hop-dong/nhap/${esc(h.id)}">${k.dash}</a></td><td>${k.dash}</td><td>${k.dash}</td><td>${k.clamp(h.title)}</td><td>${h.nccN ? k.clamp(h.nccN) : k.dash}</td>
      <td>${k.dash}</td><td class="r num">${k.dash}</td><td class="r num">${k.dash}</td><td>VND</td><td>${k.dash}</td><td>${h.unit ? k.clamp(h.unit) : k.dash}</td><td>${k.clamp(h.owner)}</td>`;
  const fwCell = (k, h) => { const d = k.dash, go = 'thoa-thuan-khung/' + encodeURIComponent(h.fwCode);
    return `<td class="c">${h.kind === 'TTK' ? badge(...h.fwSt) : ordBadge(h.ordSt)}</td><td><a class="link" data-go="${go}">${esc(h.code)}</a></td><td>${d}</td><td class="num">${esc(h.sign)}</td><td>${k.clamp(h.kind === 'PO' ? `${h.title} (${h.fwCode})` : h.title)}</td><td>${k.clamp(h.nccN)}</td>
      <td>${esc(KIND_LB[h.kind])}</td><td class="r num">${d}</td><td class="r num">${m3(h.value)}</td><td>${esc(h.cur)}</td><td>${d}</td><td>${k.clamp(h.unit)}</td><td>${d}</td>`; };
  const inAny = (arr, from, to) => (!from && !to) || (arr || []).some((d) => d && (!from || dk(d) >= K().dkey(from)) && (!to || dk(d) <= K().dkey(to)));
  const anyIn = (sel, arr) => !sel || !sel.length || (Array.isArray(sel) ? sel : [sel]).some((v) => (arr || []).includes(v));

  /* ---------- SCR-84 Danh sách hợp đồng ---------- */
  const hdHref = (h) => 'hop-dong/' + encodeURIComponent(h.code);
  function hdList() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/task-management/task-management.component.html (hợp đồng = đối tượng cha)
    const k = K();
    const A = all(), units = [...new Set(A.map((h) => h.unit))], uniq = (f) => [...new Set(A.flatMap(f).filter(Boolean))];
    const opt = (arr, lab) => arr.map((v) => ({ value: v, label: lab ? lab(v) : v }));
    const DR = [['pp', 'Ngày TT dự kiến', 'dPayPlan'], ['pa', 'Ngày TT thực tế', 'dPayAct'], ['gp', 'Ngày GH dự kiến', 'dGhPlan'], ['ga', 'Ngày GH thực tế', 'dGhAct'],
      ['hoc', 'Ngày ký biên bản bàn giao (HOC)', 'dHoc'], ['fac', 'Ngày ký FAC', 'dFac'], ['tl', 'Ngày ký biên bản thanh lý', 'dTl']];
    return k.listPage({
      id: 'hdl', title: 'Danh sách hợp đồng', ph: 'Tìm kiếm theo mã, tên hợp đồng, đối tác', exp: 'danh-sach-hop-dong',
      right: `<button class="vbtn secondary" data-hd-import>${icon('upload')} Nhập hợp đồng</button><button class="vbtn primary" data-go="hop-dong/create">${icon('add')} Thêm mới</button>`,
      rows: () => draftRows().concat(all().map(row), fwRows()), kwText: (h) => `${h.code} ${h.no || ''} ${h.title} ${h.nccN}`,
      empty: () => Object.assign({ kind: [], srcK: null, code: '', title: '', ncc: null, type: null, st: [], eff: null, prog: null, unit: null, block: null, owner: [persona(Flow.state.persona).name], signF: null, from: '', to: '', payLate: null, dlLate: null,
        cur: null, field: null, fund: null, loai: null, nv: null, hh: null }, ...DR.map(([x]) => ({ [x + 'F']: '', [x + 'T']: '' }))),
      match: (h, f) => ((f.kind || []).length ? f.kind.includes(h.kind) : h.kind === 'HD') && (!f.srcK || h.srcK === f.srcK) && k.has(f.code, h.code) && k.has(f.title, h.title) && (!f.ncc || h.ncc === f.ncc) && (!f.type || h.type === f.type)
        && k.inSet(f.st, h.stD || h.st) && (!f.eff || h.eff === f.eff) && (!f.prog || h.prog === f.prog) && (!f.unit || h.unit === f.unit) && (!f.block || h.block === f.block) && (h.kind !== 'HD' || k.inSet(f.owner, h.owner))
        && (!f.signF || h.signF === f.signF) && (!f.from || (h.sign && k.dkey(h.sign) >= k.dkey(f.from))) && (!f.to || (h.sign && k.dkey(h.sign) <= k.dkey(f.to)))
        && (!f.payLate || (f.payLate === 'CO') === h.payLate) && (!f.dlLate || (f.dlLate === 'CO') === h.dlLate)
        && (!f.cur || h.cur === f.cur) && (!f.field || h.field === f.field) && anyIn(f.fund, h.funds) && anyIn(f.loai, h.loais) && anyIn(f.nv, h.nvs) && (!f.hh || h.goodsK === f.hh)
        && DR.every(([x, , key]) => inAny(h[key], f[x + 'F'], f[x + 'T'])),
      adv: (txt, sel, range) => `${sel('kind', 'Loại hợp đồng', { multi: true, searchable: false, placeholder: 'HĐ thường', options: Object.entries(KIND_LB).map(([value, label]) => ({ value, label })) })}
        ${txt('code', 'Mã hợp đồng')}${txt('title', 'Tên hợp đồng')}
        ${sel('ncc', 'Đối tác', { options: [...new Set(A.map((h) => h.ncc))].map((c) => ({ value: c, label: nccName(c) })) })}
        ${sel('type', 'Hình thức hợp đồng', { options: k.catOpts('loai-hop-dong') })}
        ${sel('st', 'Trạng thái', { multi: true, searchable: false, options: HD_ST5.map((value) => ({ value, label: HD_ST[value][0] })) })}
        ${sel('eff', 'Hiệu lực', { searchable: false, options: ['Chưa hiệu lực', 'Đang hiệu lực', 'Hết hiệu lực', 'Chấm dứt'].map((x) => ({ value: x, label: x })) })}
        ${sel('prog', 'Tiến độ', { searchable: false, options: ['Chưa thực hiện', 'Đúng tiến độ', 'Chậm tiến độ', 'Hoàn thành'].map((x) => ({ value: x, label: x })) })}
        ${sel('block', 'Khối', { searchable: false, options: opt(D.blocks) })}
        ${sel('unit', 'Đơn vị sử dụng', { options: opt(units) })}
        ${sel('owner', 'Người thực hiện', { multi: true, options: opt([...new Set([persona(Flow.state.persona).name].concat(uniq((h) => [h.owner])))]) })}
        ${sel('signF', 'Hình thức ký', { searchable: false, options: SIGN_K.map((x) => ({ value: x, label: x })) })}
        ${sel('payLate', 'Thanh toán chậm', { searchable: false, options: [{ value: 'CO', label: 'Có' }, { value: 'KHONG', label: 'Không' }] })}
        ${sel('dlLate', 'Giao hàng chậm', { searchable: false, options: [{ value: 'CO', label: 'Có' }, { value: 'KHONG', label: 'Không' }] })}
        ${sel('cur', 'Đồng tiền ký', { searchable: false, options: k.catOpts('tien-te') })}
        ${sel('field', 'Lĩnh vực', { searchable: false, options: opt(uniq((h) => [fieldOf(h)])) })}
        ${sel('fund', 'Nguồn vốn', { options: opt(uniq((h) => allocOf(h).map((a) => a.fund)), (v) => k.cat('nguon-von', v)) })}
        ${sel('loai', 'Loại đề tài / dự án', { searchable: false, options: opt(uniq((h) => allocOf(h).map((a) => a.loai))) })}
        ${sel('nv', 'Tên đề tài / dự án', { options: opt(uniq((h) => allocOf(h).map((a) => a.nv)), (v) => `${v} — ${(D.nvOf(v) || {}).name || ''}`) })}
        ${sel('hh', 'Loại hàng hóa', { searchable: false, options: GOODS_K.map((x) => ({ value: x, label: x })) })}
        ${range('from', 'to', 'Ngày ký hợp đồng')}${DR.map(([x, l]) => range(x + 'F', x + 'T', l)).join('')}`,
      /* [Review 28/11 Nhi #192–#196, #200] Nhà thầu → Đối tác; Giá trị HĐ trước thuế rồi sau thuế (VNĐ); bỏ cột Hiệu lực (giữ bộ lọc).
         [Kho comment 01/12 Nhi #308, #310–#314] Ngày ký hợp đồng sau Số hợp đồng; bỏ cột Gói thầu / ĐXMS, Tiến độ, Đã thanh toán, Còn phải thanh toán, Tỷ lệ thanh toán
         (số liệu vẫn ở Chi tiết hợp đồng; lọc Tiến độ giữ). */
      cols: [['Trạng thái', 170, 'c'], ['Mã hợp đồng', 150], ['Số hợp đồng', 170], ['Ngày ký hợp đồng', 150], ['Tên hợp đồng', 320], ['Đối tác', 240], ['Hình thức hợp đồng', 180],
        ['Giá trị HĐ trước thuế (VNĐ)', 200, 'r'], ['Giá trị HĐ sau thuế (VNĐ)', 200, 'r'], ['Đồng tiền ký', 120], ['Hình thức ký', 130], ['Đơn vị sử dụng', 200], ['Người thực hiện', 180]],
      href: (h) => (h.draft ? 'hop-dong/nhap/' + encodeURIComponent(h.id) : !h.fwCode ? hdHref(h) : 'thoa-thuan-khung/' + encodeURIComponent(h.fwCode)),
      cell: (h) => (h.draft ? draftCell(k, h) : h.fwCode ? fwCell(k, h) : `<td class="c">${badge(...HD_ST[h.stD])}</td><td><a class="link" data-go="${hdHref(h)}">${esc(h.code)}</a></td><td>${h.no ? esc(h.no) : k.dash}</td><td class="num">${h.sign ? esc(h.sign) : k.dash}</td><td>${k.clamp(h.title)}</td><td>${k.clamp(h.nccN)}</td>
        <td>${k.clamp(k.cat('loai-hop-dong', h.type))}</td><td class="r num">${m3(h.pre)}</td><td class="r num">${m3(h.value)}</td><td>${esc(h.cur || 'VND')}</td><td>${h.signF ? esc(h.signF) : k.dash}</td><td>${k.clamp(h.unit)}</td><td>${k.clamp(h.owner)}</td>`),
      info: {
        scr: 'SCR-84', name: 'Danh sách hợp đồng', uc: 'Backlog W1_T10 › Quản lý hợp đồng › Thông tin hợp đồng (dòng 422–429)', bpmn: 'MS22 → MS23 → MS24 (BPMN-DTMS 07/10)',
        notes: [
          '<b>Kho comment 04/12 (Nhi #497, #500, #501):</b> lọc <b>Loại hàng hóa</b> dạng dropdown (15 loại, cùng danh mục với màn Thêm mới) thay ô nhập tên hàng hóa; <b>Trạng thái</b> còn 5: Dự thảo · Chờ ký · Đang thực hiện · Đã hoàn thành · Huỷ hợp đồng — hệ thống tự cập nhật theo sự kiện luồng (Dự thảo = Lưu nháp / MS22 soạn; Chờ ký = MS22 trình ký; Đang thực hiện = đã ký, bàn giao, nghiệm thu, thanh toán, thanh lý chạy song song; Đã hoàn thành = thanh lý xong hoặc hoàn tất mọi đợt khi không thanh lý). Thay quyết định 7 trạng thái hệ thống cũ (#185, 03/12).',
          '<b>Kho comment 28/11 (Nhi #183–#200):</b> Phân loại đổi tên <b>HĐ thường · HĐ PO · HĐ Khung</b> (HT-HD-IMG2); Nhà thầu → <b>Đối tác</b> (lọc, cột; cả form Thêm mới, Chi tiết hợp đồng và Thỏa thuận khung cho đồng nhất); lọc / cột <b>Gói thầu / ĐXMS</b> — tìm theo mã gói thầu hoặc mã ĐXMS đã phê duyệt (ĐXMS nguồn của KHLCNT, hoặc ĐXMS của hợp đồng lập theo tờ trình); cột <b>Giá trị HĐ trước thuế</b> rồi <b>Giá trị HĐ sau thuế</b>, mọi tiền theo <b>VNĐ</b>; bỏ cột Hiệu lực; lọc Ngày ký → <b>Ngày ký hợp đồng</b>, Ngày ký FAC / nghiệm thu → <b>Ngày ký FAC</b>. Giữ vì có nguồn: Nguồn hình thành (hệ thống cũ tạo HĐ từ gói thầu hoặc từ tờ trình — HT-HD-IMG2; nhánh Tờ trình / ĐXMS theo đề xuất DX-17), Ngày ký PAC (QT-10.2.5, DG-MS23.03 mục 5), Đã thanh toán / Còn phải thanh toán / Tỷ lệ thanh toán (cột của hệ thống cũ HT-HD-IMG; số liệu từ các đợt MS24 đã thanh toán). Hình thức ký giữ Ký điện tử / Ký giấy (D-128 B1); Trạng thái giữ theo quy trình mới, trạng thái cũ chuyển đổi theo bảng Nhập hợp đồng (D-131). Thêm <b>Bản nháp</b> (#202).',
          '<b>Kho comment 01/12 (Nhi #304–#315):</b> bỏ lọc <b>Nguồn hình thành</b> và <b>Ngày ký PAC</b>; lọc Gói thầu / ĐXMS đổi tên <b>Gói thầu/Tờ trình</b> (tìm theo mã gói thầu hoặc mã ĐXMS của tờ trình); <b>Hình thức ký</b> đủ 4 loại Ký cứng · Ký điện tử · Ký MSC · Đặc biệt (GIẢ LẬP P-HD-07); <b>Người thực hiện</b> mặc định là người đăng nhập (áp khi Tìm kiếm nâng cao); cột Ngày ký hợp đồng đứng sau Số hợp đồng; bỏ cột Gói thầu / ĐXMS, Tiến độ, Đã thanh toán, Còn phải thanh toán, Tỷ lệ thanh toán (số liệu xem ở Chi tiết hợp đồng). Dòng đơn hàng PO ghi mã thỏa thuận khung sau tên.',
          'Hợp đồng là <b>đối tượng cha</b> (như KHLCNT): hình thành từ KQLCNT của gói thầu (Thêm mới / nút Tạo hợp đồng ở Chi tiết gói thầu = MS22 bước 1 tiếp nhận) hoặc <b>Nhập hợp đồng</b> cho hợp đồng đã ký trước khi có hệ thống (migration, Backlog 427 — không phải luồng chính; gói thầu của hợp đồng nhập là mã văn bản, không liên kết).',
          '<b>Trạng thái</b> = 7 trạng thái của hệ thống cũ (#185, HT-HD-IMG2), hệ thống tự cập nhật theo sự kiện luồng: Soạn Hợp đồng (Lưu nháp, MS22 soạn / thương thảo) → Trình ký (MS22 ký nháy, Thủ trưởng ký, VContract) → Đôn đốc giao hàng (đã ký, còn đợt bàn giao) → Nghiệm thu (mọi đợt bàn giao đã có ngày thực tế) → Thanh lý (MS23.04) → Hoàn thành; Hủy hợp đồng. Bản nháp hiện Soạn Hợp đồng, chưa có mã. Bỏ lọc <b>Gói thầu/Tờ trình</b> (#306 — hệ thống cũ chỉ có cột Gói thầu/ tờ trình). <b>Hiệu lực</b> và <b>Tiến độ</b> là chỉ số suy ra: hiệu lực theo ngày hiệu lực / hết hạn; chậm tiến độ khi có mốc quá ngày kế hoạch chưa hoàn thành (job quét mốc, sự kiện CONTRACT_MILESTONE_LATE).',
          'Hợp đồng mẫu xem tĩnh; HĐ-2026-0052 chạy luồng (T25, D-48): Tạo hồ sơ ở tab Thương thảo & ký kết; ký xong tự có hồ sơ theo dõi MS23 ở tab Tiến độ thực hiện, tạo hồ sơ thanh toán MS24 ở tab Thanh toán; đến hạn nghiệm thu thì tạo hồ sơ MS23.03 ở tab Tiến độ, hồ sơ MS23.04 tự sinh từ G1. văn bản phát sinh MS23.01 tạo hồ sơ ở tab Văn bản phát sinh; hồ sơ bàn giao MS23.02 tự sinh khi ghi nhận thông báo giao hàng của nhà thầu (MS23 bước 3, 4).',
          'Không có cột Thao tác (D-43, team BA 30/10/2026: chưa có thao tác trên dòng).',
          '<b>T67 H5</b> (T66 L5): thêm cột theo màn Hợp đồng của hệ thống cũ (HT-HD-IMG) — Giá trị trước thuế, Hình thức ký, Đã thanh toán, Còn phải thanh toán, Tỷ lệ thanh toán; lọc Ngày ký, Hình thức ký, Thanh toán chậm (GIẢ LẬP: có biên bản nghiệm thu Đạt chưa lập hồ sơ thanh toán), Giao hàng chậm (mốc quá hạn chưa có ngày thực tế). Không làm HOC / FAC, Cập nhật mã tài sản, Hóa đơn, Xuất nhập khẩu, SAP — hệ thống cũ có, chưa có quy trình mới.',
          '<b>T75</b> (D-128, ảnh hệ thống cũ 17/11 HT-HD-IMG2): thêm lọc khoảng ngày TT dự kiến / thực tế, GH dự kiến / thực tế, ký biên bản bàn giao (HOC), nghiệm thu, thanh lý (ngày biên bản do MS23.02 / 23.03 / 23.04 ghi); Khối, Người thực hiện (chọn nhiều), Đồng tiền ký, Lĩnh vực, Nguồn vốn, Loại / Tên đề tài dự án (theo phân bổ nguồn của hợp đồng), Hàng hóa; nút Xuất Excel. "Đơn vị quản lý" đổi thành <b>Đơn vị sử dụng</b>, thêm cột <b>Người thực hiện</b> (B2). Không thêm Hình thức ký Ký MSC / Đặc biệt (B1). Mã tài sản, Xuất nhập khẩu vẫn là phần hệ thống cũ có, chưa có quy trình mới.',
          '<b>T79</b> (D-131, đối chiếu file Convert 19/11 với ảnh HT-HD-IMG2): lọc <b>Phân loại</b> (Hợp đồng · Đơn hàng PO · Thỏa thuận khung — chọn thì lưới gộp dòng thỏa thuận khung / đơn hàng, mở sang SCR-87; mặc định chỉ hợp đồng), <b>Nguồn hình thành</b> (KQLCNT · Tờ trình / ĐXMS theo đề xuất · Nhập dữ liệu cũ — như nút HĐ / TTr của hệ thống cũ), lọc ngày ký <b>PAC</b> và <b>FAC</b> tách riêng (QT-10.2.5, DG-MS23.03); cột <b>Số hợp đồng</b>, <b>Đồng tiền ký</b>; tìm theo số hợp đồng. Vẫn không có cột Thao tác (D-43).',
          '<b>Nhập hợp đồng</b> từ hệ thống cũ — trạng thái giữ nguyên 7 trạng thái của hệ thống cũ (#185). Loại hợp đồng 12 giá trị cũ → 8 loại QC-12869 Điều 43: ba kiểu "Trọn gói và / Theo đơn giá … và …" → Hỗn hợp; Thỏa thuận khung → SCR-87. Phân loại HĐ Thường → hợp đồng; HĐ Khung → thỏa thuận khung; HĐ PO → đơn hàng của thỏa thuận khung.',
        ],
        q: ['P-80', 'P-274', 'P-HD-03', 'P-HD-06', 'P-HD-07'], src: 'task-management/task-management.component · /task-management',
      },
    });
  }

  /* ---------- SCR-85 Khởi tạo hợp đồng từ KQLCNT / tờ trình (T79 L6 — theo đề xuất DX-17) ---------- */
  const F = { v: {}, err: {} };
  /* [Kho comment 03/12 Nhi #482; HD-NOTE Q&A 3] một gói thầu chia được nhiều hợp đồng: chọn được gói còn khoản mục chưa phân bổ hết (Giá trị thầu phân bổ > 0). */
  const eligible = () => { const m = usedMap(); return T().PK.filter((g) => T().pkRow(g).stx === 'KQ' && g.bidders && g.winner && !(g.events || []).some((e) => /Tạm dừng/.test(e[0]) && /hiệu lực/.test(e[3]))
    && pkgLines(g).some((r) => r.full - usedKey(m, r.key) > 1e-9)); };
  /* T79 L6 (D-131 Q2): nhánh tờ trình chọn ĐXMS đã phê duyệt chưa đưa vào KHLCNT nào và chưa có hợp đồng (GIẢ LẬP P-HD-03 — các trường hợp được không qua LCNT). */
  const KM = ['Chi phí thiết bị', 'Chi phí dịch vụ', 'Chi phí bản quyền phần mềm', 'Chi phí mua sắm thường xuyên', 'Chi phí khác'];
  /* Nguồn: ĐXMS đã phê duyệt chưa đưa vào KHLCNT (giá trị = giá trị ĐXMS) hoặc phần công việc không áp dụng LCNT của KHLCNT (Điều 23 khoản 2 điểm e —
     BM01 "công việc không áp dụng KHLCNT"; giá trị = tổng phần đó). */
  function ttrSrc(code) {
    const s = T().srcInfo('DXMS', code);
    if (!s || !s.approved || !s.value) return null;
    const ks = T().khAll().filter((kh) => kh.src[1] === code && kh.st !== 'CANCEL');
    if (!ks.length) return Object.assign({}, s, { cap: s.value, basis: s.doc });
    const na = ks.flatMap((kh) => ((kh.parts || {}).na || []).map((x) => Object.assign({ kh: kh.code }, x)));
    return na.length ? Object.assign({}, s, { cap: r2(na.reduce((a, x) => a + x.value, 0)), basis: `${s.doc} · ${na[0].kh}: phần không áp dụng LCNT — ${na.map((x) => x.name).join('; ')}`, naName: na[0].name, na }) : null;
  }
  const ttrList = () => Flow.dxmsAll().map((x) => ttrSrc(x.code)).filter((s) => s && !all().some((h) => h.src === 'TTR' && h.originText === s.code) && !(U.fw || []).some((f) => f.dx === s.code));
  /* [Kho comment 01/12 hienvd #296] hàng hoá của hợp đồng nguồn Tờ trình ĐXMS: sao chép các dòng bóc tách chi phí của ĐXMS (tab Căn cứ & hạng mục —
     Khoản mục chi phí, ĐVT, Số lượng đề xuất, Giá trị dự tính), đơn giá = giá trị / số lượng. Thật: đọc bảng bóc tách của ĐXMS đã phê duyệt. */
  function ttrGoods(code) {
    const x = Flow.findDxms(code);
    if (!x) return [];
    const lines = x.nv ? D.duToanOf(x.nv) : [];
    const own = (x.cost || []).length ? x.cost : window.DeTai.costOf(x);
    return own.map((r) => { const l = lines.find((y) => y.id === (r.line || r.id)) || {}, m = Object.assign({}, l, r), qty = m.qty == null ? 1 : Number(m.qty) || 1;
      return { name: m.item || m.name || '', uom: m.uom || 'Gói', qty, price: r2((Number(m.value) || 0) / qty), value: Number(m.value) || 0 }; }).filter((r) => r.name);
  }
  const goodsCard = (rows, sub) => K().card('Danh sách hàng hoá / dịch vụ / công việc', K().table([['Hàng hoá / dịch vụ / công việc', 380], ['Đơn vị tính', 110], ['Số lượng', 100, 'r'], ['Đơn giá (VNĐ)', 160, 'r'], ['Thành tiền (VNĐ)', 170, 'r']], rows,
    (r) => `<td>${K().clamp(r.name)}</td><td>${esc(r.uom)}</td><td class="r num">${ty(r.qty, 0)}</td><td class="r num">${vnd(r.price)}</td><td class="r num">${vnd(r.value)}</td>`), sub);
  /* [Kho comment 01/12 Nhi #325] Thành phần tham gia của hợp đồng — khuôn khối Thành phần tham gia của Lập ĐXMS (D-75): mỗi dòng một Vai trò thực hiện + một người.
     Vai trò = vai trò có bước người dùng trong MS22, MS23 (.01–.04), MS24; người được chọn nhận việc của vai trò trên các hồ sơ của hợp đồng (BE đổi roleCode → username như ĐXMS).
     Thay hai ô Đầu mối dự án, đơn vị / Đầu mối KCS (#326, #327). Mặc định: Chuyên viên Phòng Hợp đồng = người tạo, Chuyên viên Đơn vị sử dụng = đầu mối của đơn vị (nếu có). */
  const HD_PROCS = ['MS22', 'MS23', 'MS23.01', 'MS23.02', 'MS23.03', 'MS23.04', 'MS24'];
  const hdRoles = () => { const out = new Map(); HD_PROCS.forEach((p) => window.Luong.rolesOf(p).forEach((r) => { if (!out.has(r.code)) out.set(r.code, { code: r.code, name: r.name }); })); return [...out.values()]; };
  const memRow = (role, person) => ({ id: 'm' + (++F.mseq), role, person });
  const setFocal = (name) => { F.v.mem = F.v.mem.filter((r) => r.role !== 'R-DVSD' || r.person !== F.v.focal); F.v.focal = name || null; if (name) F.v.mem.push(memRow('R-DVSD', name)); };
  function resetForm(pkg) {
    F.err = {}; F.draft = null; F.files = []; F.fseq = 0; F.mseq = 0;
    /* [Kho comment 03/12 Nhi #389] pkg / dx = gói thầu / tờ trình đang chọn (một); km = khoản mục đang chọn của nó; hm = các dòng đã Thêm mới vào Hạng mục hợp đồng. */
    F.v = { srcK: 'KQ', pkg: pkg || null, title: '', unit: null, cur: 'VND', dx: null, km: [], hm: [], ncc: null, val: '', type: null, payer: PAYERS[0], focal: null, mem: [],
      kind: 'HD', scope: null, goods: null, signF: null, no: '', signD: '', field: null, vat: 10, tt: null, fw: null };
    F.v.mem.push(memRow('R-DVMS', persona(Flow.state.persona).name));
    if (pkg) fill(pkg);
  }
  function fill(pkg) {
    const g = T().pkOf(pkg);
    F.v.km = [];
    if (!g || F.v.hm.length) return; // thông tin chung lấy theo gói đầu tiên
    F.v.title = 'Hợp đồng ' + g.name.replace(/^./, (c) => c.toLowerCase());
    F.v.unit = (T().srcInfo(...(T().khAll().find((k) => k.code === g.kh) || { src: ['DXMS', ''] }).src) || {}).unit || null;
    const t = traoOf(pkg), dm = t && (t.dauMoi.find((x) => /đơn vị sử dụng/i.test(x.vaiTro)) || {}).ten;
    setFocal(dm && D.personas.some((p) => p.name === dm) ? dm : UNIT_FOCAL[F.v.unit]);
  }
  function fillDx(code) {
    const s = ttrSrc(code);
    F.v.km = []; F.v.hm = []; F.v.val = ''; // một hợp đồng theo một tờ trình: đổi tờ trình thì làm lại hạng mục
    if (!s) return;
    F.v.title = 'Hợp đồng ' + (s.naName || s.title).replace(/^./, (c) => c.toLowerCase());
    F.v.unit = s.unit || null; setFocal(UNIT_FOCAL[F.v.unit]);
  }
  /* [Kho comment 01/12 Nhi #318–#320] Khoản mục chi phí = các dòng của gói thầu (phạm vi gói — Hạng mục) hoặc của tờ trình (bảng bóc tách chi phí ĐXMS);
     người dùng chọn một hoặc nhiều dòng để đưa vào hợp đồng. Bảng Hạng mục hợp đồng và Phân bổ nguồn vốn hiện ngay dưới, theo các dòng đã chọn.
     Gói thầu: đơn giá = giá trúng thầu chia đều theo khối lượng (như trước), giá trị hợp đồng = tổng dòng đã chọn (chọn đủ = giá trúng thầu). */
  /* [Kho comment 02/12 Nhi #343, #344] Ngữ cảnh của một dòng hạng mục: gói thầu (số, tên, hình thức LCNT, giá gói, giá trúng thầu, người phụ trách KHLCNT),
     tờ trình = đối tượng nguồn của KHLCNT (ĐXMS / KĐT), đề tài / dự án của nguồn. Thật: đọc từ gói thầu, KHLCNT và nguồn đã phê duyệt. */
  function pkgCtx(code) {
    const g = T().pkOf(code);
    if (!g) return null;
    const kh = T().khOf(g.kh), s = kh ? T().srcInfo(...kh.src) : null, win = g.bidders && g.bidders.find((b) => b[0] === g.winner);
    return { pkg: g.code, pkgName: g.name, form: K().cat('hinh-thuc-lcnt', g.form), price: g.price, win: win ? win[1] : null, owner: kh ? kh.owner || kh.creator || '' : '', ...srcCtx(s) };
  }
  /* [Kho comment 03/12 Nhi #391, #392] bỏ cột Hàng hoá / dịch vụ / công việc; thêm Loại chi phí, Khoản mục chi phí sau Tên dự án / đề tài (khoản mục = dòng của gói thầu / tờ trình).
     Loại chi phí theo loại đề tài / dự án (COST_KIND — GIẢ LẬP P-HD-05). del: màn Thêm mới có cột Thao tác xoá dòng. */
  /* [Kho comment 03/12 Nhi #482] thêm Giá trị thầu phân bổ (phần khoản mục của gói còn lại sau khi đã phân bổ vào các hợp đồng khác) trước Giá trị HĐ phân bổ;
     màn Thêm mới: Giá trị HĐ phân bổ là ô nhập (dòng của gói thầu), mặc định bằng Giá trị thầu phân bổ, không vượt. */
  /* 03/12: HĐ PO — cột Giá trị thầu phân bổ thành Giá trị khung còn lại (phần hạng mục HĐ khung chưa gọi), Khoản mục chi phí là hạng mục của HĐ khung. */
  const hmTable = (rows, total, del, po) => K().table([...(del ? [['Thao tác', 80, 'c']] : []), ['Số gói thầu', 130], ['Tên gói thầu', 260], ['Hình thức', 200], ['Giá gói thầu (VNĐ)', 170, 'r'],
    ['Giá trúng thầu (VNĐ)', 170, 'r'], ['Người phụ trách', 170], ['Số tờ trình', 150], ['Tên tờ trình', 260], ['Tên dự án / đề tài', 260], ['Loại chi phí', 200], [po ? 'Hạng mục HĐ khung' : 'Khoản mục chi phí', 260],
    [po ? 'Giá trị khung còn lại (VNĐ)' : 'Giá trị thầu phân bổ (VNĐ)', 180, 'r'], ['Giá trị HĐ phân bổ (VNĐ)', 190, 'r']], rows,
    (r, i) => { const d = K().dash, t = (x) => (x ? K().clamp(x) : d), n = (x) => (x == null || x === '' ? d : vnd(x)), e = del && (F.err.hmv || {})[i];
      const val = del && r.thau != null ? `<input class="vctl r num" data-hd-hmval="${i}" inputmode="decimal" aria-label="Giá trị HĐ phân bổ dòng ${i + 1}" value="${esc(r.raw != null ? r.raw : vnd(r.value))}" ${e ? 'aria-invalid="true"' : ''}>` : vnd(r.value);
      return `${del ? `<td class="c">${iconBtn('del', 'Xóa dòng', `data-hd-hmdel="${i}"`)}</td>` : ''}<td>${r.pkg ? `<a class="link-red" href="#/goi-thau/${encodeURIComponent(r.pkg)}">${esc(r.pkg)}</a>` : d}</td><td>${t(r.pkgName)}</td><td>${t(r.form)}</td>
        <td class="r num">${n(r.price)}</td><td class="r num">${n(r.win)}</td><td>${t(r.owner)}</td><td>${r.ttr ? esc(r.ttr) : d}</td><td>${t(r.ttrName)}</td><td>${t(r.nvName)}</td><td>${t(r.costK)}</td><td>${K().clamp(r.name)}</td><td class="r num">${n(r.thau)}</td><td class="r num">${val}</td>`; },
    total == null ? '' : `<tfoot><tr><td></td>${del ? '<td></td>' : ''}<td colspan="12"><b>Cộng</b></td><td class="r num"><b>${vnd(total)}</b></td></tr></tfoot>`);
  /* [Kho comment 02/12 Nhi #375] Đơn vị hiển thị "đơn vị cấp 5 - đơn vị cấp 4" (đơn vị - đơn vị cha theo cây đơn vị SSO). Prototype: đơn vị cha = Khối chứa đơn vị (D.unitBlock). */
  /* #386: hạng mục của hợp đồng đã có — lưu khi tạo (h.hm) hoặc dựng từ hàng hoá + gói thầu / tờ trình nguồn (hợp đồng mẫu, nhập từ hệ thống cũ). */
  const hmRows = (h) => {
    const cOf = (pkg) => (pkg ? pkgCtx(pkg) : h.src === 'TTR' ? Object.assign(srcCtx(T().srcInfo('DXMS', h.originText)), { form: TTR_FORM }) : null) || {};
    if (h.hm) return h.hm.map((r) => Object.assign({}, cOf(r.pkg), { name: r.name, value: r.value, thau: r.thau }));
    const c = cOf(h.pkg);
    return (h.items || []).map((r) => Object.assign({}, c, { name: r[0], value: r2(r[2] * r[3]) }));
  };
  const unitLb = (u) => (u ? `${u} - ${D.blockOf(u)}` : '');
  const TTR_FORM = 'Không qua LCNT (theo tờ trình)';
  const srcCtx = (s) => ({ ttr: s ? s.code : '', ttrName: s ? s.title : '', nv: s ? s.nv || '' : '', nvName: s && s.nv ? (D.nvOf(s.nv) || {}).name || s.nvText || '' : '',
    costK: s ? costKind(D.nvOf(s.nv) || {}) : '' });
  function kmLines(v) {
    /* 03/12: HĐ PO chọn hạng mục của HĐ khung; Giá trị khung còn lại = giá trị dòng khung − phần các HĐ PO khác đã gọi (thau), Giá trị HĐ phân bổ mặc định bằng phần còn lại. */
    if (v.kind === 'PO') { const f = v.fw && fwAll().find((x) => x.code === v.fw); if (!f || !f.hd) return []; const m = usedMap();
      return fwLines(f.hd).map((r) => { const thau = Math.max(0, r.full - usedKey(m, r.key)); return Object.assign({}, r.pkg ? pkgCtx(r.pkg) : {}, { key: r.key, name: r.name, pkg: r.pkg, thau, value: thau, fwc: f.code }); }); }
    if (v.srcK === 'TTR') { const sx = v.dx && ttrSrc(v.dx); if (!sx) return [];
      /* Phần công việc không áp dụng LCNT của KHLCNT: khoản mục = các dòng của phần đó; ĐXMS chưa vào KHLCNT: các dòng bóc tách của ĐXMS. */
      const c = Object.assign(srcCtx(sx), { form: TTR_FORM });
      return (sx.na ? sx.na.map((x) => ({ name: x.name, uom: 'Gói', qty: 1, price: x.value, value: x.value })) : ttrGoods(v.dx)).map((r, i) => Object.assign(r, c, { key: v.dx + '#' + i })); }
    /* [Kho comment 03/12 Nhi #389] khoản mục là các dòng của gói thầu đang chọn (mỗi dòng mang mã gói). */
    /* #482: thau = Giá trị thầu phân bổ (giá trị dòng theo giá trúng thầu − phần hợp đồng khác đã phân bổ); Giá trị HĐ phân bổ mặc định bằng thau. */
    const g = v.pkg && T().pkOf(v.pkg);
    if (!g) return [];
    const c = pkgCtx(g.code), m = usedMap();
    return pkgLines(g).map((r) => { const thau = Math.max(0, r.full - usedKey(m, r.key)); return Object.assign({ key: r.key, name: r.name, uom: r.uom, qty: r.qty, price: r.price, thau, value: thau }, c); });
  }
  /* Dòng của gói thầu: giá trúng thầu chia đều theo khối lượng (full = giá trị dòng). */
  function pkgLines(g) {
    const win = g.bidders && g.bidders.find((b) => b[0] === g.winner);
    if (!win) return [];
    const q = (g.items || []).reduce((s0, r) => s0 + r[2], 0) || 1;
    return (g.items || []).map((r, i) => ({ key: g.code + '#' + i, name: r[0], uom: r[1], qty: r[2], price: win[1] / q, full: win[1] * r[2] / q }));
  }
  /* Phần đã phân bổ theo khoản mục (mã gói#dòng) của mọi hợp đồng và thỏa thuận khung tạo trên prototype. Hợp đồng mẫu / nhập không lưu hạng mục theo dòng
     thì coi đã dùng hết gói (khoá "<gói>#*"). Thật: BE tổng hợp từ bảng hạng mục hợp đồng theo khoản mục gói thầu. */
  const usedMap = () => { const m = new Map(), add = (k0, x) => m.set(k0, (m.get(k0) || 0) + x);
    all().concat(U.fw || []).forEach((h) => { if (h.hm && h.hm.length && h.hm.every((r) => r.key)) h.hm.forEach((r) => add(r.key, Number(r.value) || 0));
      else [h.pkg].concat(h.pkgs || []).filter(Boolean).forEach((p) => m.set(p + '#*', Infinity)); });
    return m; };
  const usedKey = (m, key) => (m.get(String(key).split('#')[0] + '#*') || 0) + (m.get(key) || 0);
  /* Dòng còn chọn được = dòng của nguồn đang chọn chưa có trong Hạng mục hợp đồng, còn Giá trị thầu phân bổ. */
  const kmFree = (v) => { const used = new Set(v.hm.map((r) => r.key)); return kmLines(v).map((r, i) => Object.assign(r, { ix: String(i) })).filter((r) => !used.has(r.key) && (r.thau == null || r.thau > 1e-9)); };
  const kmSel = (v) => v.hm;
  /* #482: giá trị hợp đồng = tổng Giá trị HĐ phân bổ các dòng (người dùng sửa được). */
  const kmValue = (v) => v.hm.reduce((s0, r) => s0 + (Number(r.value) || 0), 0);
  const pkgsOfV = (v) => [...new Set(v.hm.map((r) => r.pkg).filter(Boolean))].map((c) => T().pkOf(c)).filter(Boolean);
  /* Thêm mới: đưa khoản mục đang chọn vào bảng Hạng mục hợp đồng. Các gói thầu của một hợp đồng phải cùng đối tác trúng thầu (#343). */
  function kmAdd() {
    grab();
    const v = F.v, L = kmFree(v), pick = L.filter((r) => v.km.includes(r.ix));
    if (!pick.length) return;
    const g = v.srcK === 'KQ' && T().pkOf(v.pkg), other = pkgsOfV(v).find((x) => g && x.winner !== g.winner);
    if (other) { F.err.km = `Gói thầu ${g.code} khác đối tác trúng thầu với gói ${other.code} đã thêm — một hợp đồng chỉ gồm các gói cùng đối tác.`; rerender(); return; }
    v.hm.push(...pick); v.km = []; delete F.err.km;
    if (v.srcK === 'TTR') { const sx0 = v.dx && ttrSrc(v.dx), t0 = kmValue(v); v.val = t0 ? vnd(sx0 ? Math.min(t0, sx0.cap) : t0) : ''; }
    rerender();
  }
  const preTax = (post, vat) => (Number(post) || 0) / (1 + (Number(vat) || 0) / 100); // tỷ đồng, không làm tròn (vnd() làm tròn tới đồng)
  /* Giữ giá trị ô nhập trước khi vẽ lại (vSelect onChange). */
  const grab = () => { [['hd-title', 'title'], ['hd-val', 'val'], ['hd-no', 'no'], ['hd-signd', 'signD']].forEach(([id, key]) => { const e = document.getElementById(id); if (e) F.v[key] = e.value; });
    /* #482: ô Giá trị HĐ phân bổ của từng dòng hạng mục (raw giữ chữ người dùng gõ khi không hợp lệ). */
    document.querySelectorAll('[data-hd-hmval]').forEach((e) => { const r = F.v.hm[Number(e.dataset.hdHmval)], x = vndIn(e.value); if (r) { r.raw = e.value; r.value = Number.isFinite(x) ? x : 0; } }); };
  const ttrAlloc = (v) => { const s = v.dx && ttrSrc(v.dx), sel = kmSel(v), tot = sel.reduce((s0, r) => s0 + r.value, 0); return s && sel.length ? sel.map((r) => [s.nv, r.name, tot ? r.value / tot * 100 : 100 / sel.length]) : null; };
  /* [HD-NOTE Note 1, Q&A 1; BM-HD-DS] Điều kiện thanh toán (10-30-60 / 10-90 / 100) và mẫu hợp đồng: mẫu phụ thuộc Loại HĐ × Hàng hóa × Điều kiện thanh toán.
     Hệ thống chọn mẫu theo bảng dưới (BM-HD-DS sheet tổng hợp: nhóm phức tạp 1.x / 3.x / 5; thỏa thuận khung 2 / 4 / 6; đối tác nước ngoài → HĐ quốc tế 9 / 10), mẫu đang hoạt động
     ở danh mục Mẫu hợp đồng (SCR-103). GIẢ LẬP P-HD-10 (INDEX C21): chưa có tiêu chí chọn nhóm đơn giản 7.x / 8.x / 11.x; Vật tư linh kiện theo mẫu hàng hóa sẵn có; Xây dựng chưa có mẫu.
     HĐ PO dùng Mẫu đơn hàng (Phụ lục VI) của thỏa thuận khung (BM-HD-2026-2). Mẫu dùng để soạn hợp đồng ở MS22; không hiện ở Chi tiết hợp đồng (#377). */
  /* T108 L5 (INDEX C21 b–d, f): danh mục Mẫu hợp đồng (SCR-103) theo BM-HD-DS — thêm 11.0–11.2 "VHT tự xây dựng" (chưa có tệp mẫu → Ngừng áp dụng, nạp tệp
     rồi bật); 7.3 / 7.4 / 7.5 / 7.7 (không có trong sheet tổng hợp) và 8.x (có thể được 11.x thay) giữ nguyên, ghi chờ xác nhận — ❓ C21 b, c (P-HD-10);
     mẫu 2 / 4 / 6 là bản sửa 18/11/2026 (C21 d). Tỷ lệ 10-30-60 theo tên tệp (C21 f). Thật: danh mục cấu hình có cờ Đang áp dụng, mẫu lưu theo phiên bản. */
  (() => {
    const c = window.Catalog && window.Catalog.CATALOGS.find((x) => x.key === 'mau-hop-dong');
    if (!c || c.t108) return;
    c.t108 = true;
    c.seed.forEach((r) => {
      if (['7.3', '7.4', '7.5', '7.7'].includes(r[0])) r[2] = 'Chờ VHT xác nhận còn áp dụng — danh mục mẫu 11/2026 không liệt kê';
      else if (/^8\./.test(r[0])) r[2] = 'Chờ VHT xác nhận — có thể được mẫu 11.x thay thế';
      else if (['2', '4', '6'].includes(r[0])) r[2] = 'Bản sửa 18/11/2026: thêm ký điện tử, căn cứ luật chuyên ngành, phụ lục I–VI';
    });
    const at = c.seed.findIndex((r) => r[0] === '9');
    c.seed.splice(at, 0, ...[['11.0', 'HĐ dịch vụ phi tư vấn đơn giản (VHT tự xây dựng)'], ['11.1', 'HĐ dịch vụ phi tư vấn đơn giản — vận chuyển (VHT tự xây dựng)'],
      ['11.2', 'HĐ dịch vụ phi tư vấn đơn giản — đào tạo (VHT tự xây dựng)']].map(([code, name]) => [code, name, 'Chưa có tệp mẫu — bật áp dụng khi VHT gửi tệp', false, 0,
      { group: 'DON_GIAN', field: 'PHI_TU_VAN', nature: 'KAD', svc: 'CO', tt: '10 / 90', lang: 'VI', file: '' }]));
  })();
  const TT_K = [['10 / 30 / 60', '10-30-60'], ['10 / 90', '10-90'], ['100', '100']];
  const ttLb = (tt) => (TT_K.find((x) => x[0] === tt) || [, tt])[1];
  /* #500: mỗi loại hàng hóa một nhóm mẫu — hàng hóa / dịch vụ "đơn giản" chọn thẳng nhóm 7.x / 11.x (8.x khi 11.x chưa có tệp), bỏ phần GIẢ LẬP chọn nhóm của P-HD-10. */
  const MAU_GOODS = { [GOODS_K[0]]: ['1.0', '1.1', '1.2'], [GOODS_K[1]]: ['1.3', '1.4', '1.5'], [GOODS_K[2]]: ['1.6'], [GOODS_K[3]]: ['1.7'], [GOODS_K[4]]: ['1.8'],
    [GOODS_K[5]]: ['7.0', '7.1', '7.2'], [GOODS_K[6]]: ['7.6'], [GOODS_K[7]]: ['7.8'], [GOODS_K[8]]: ['3.0'], [GOODS_K[9]]: ['3.1'], [GOODS_K[10]]: ['3.2'], [GOODS_K[11]]: ['5'],
    [GOODS_K[12]]: ['11.0', '8.0'], [GOODS_K[13]]: ['11.1', '8.1'], [GOODS_K[14]]: ['11.2', '8.2'] };
  const SVC_K = GOODS_K.slice(8);
  function mauPick(kind, goods, tt, ncc, scope) {
    if (kind === 'PO') return { text: 'Mẫu đơn hàng — Phụ lục VI của thỏa thuận khung' };
    if (!goods || !tt) return { text: '' };
    goods = GOODS_OLD[goods] || goods;
    const nn = scope ? scope === SCOPE_K[1] : ncc && (D.nccOf(ncc) || {}).kind === 'NN';
    const cands = kind === 'TTK' ? (goods === 'Dịch vụ tư vấn' ? ['6'] : SVC_K.includes(goods) ? ['4'] : ['2'])
      : nn ? (SVC_K.includes(goods) ? ['9'] : ['10']) : MAU_GOODS[goods] || [];
    const code = cands.find((c) => { const m = D.mauOf(c); return m && m.active && m.tt === tt; });
    if (code) return { code, text: `Mẫu ${code} — ${D.mauOf(code).name} (${ttLb(tt)})` };
    return { text: cands.length ? `Chưa có mẫu cho "${goods}" với điều kiện thanh toán ${ttLb(tt)} — soạn tay ở MS22` : `Chưa có mẫu hợp đồng cho "${goods}" — soạn tay ở MS22` };
  }
  /* T109 B0c (D-169 Q5): hợp đồng tạo từ gói thầu dùng mẫu hợp đồng của HSMT (Thau mẫu gói = mẫu chốt ở MS19 / gợi ý theo loại gói), không chọn lại
     theo bộ ba; chỉ hợp đồng từ tờ trình (không có HSMT) mới tự chọn theo Loại HĐ × Hàng hóa × Điều kiện thanh toán (mauPick). */
  function mauHsmt(g, v) {
    const code = g.mau || T().mauGoiY(g), m = D.mauOf(code);
    /* HĐ Khung: HSMT gói không dùng mẫu thỏa thuận khung (2 / 4 / 6) thì chọn mẫu khung theo Hàng hóa — GIẢ LẬP, ❓ E2 (khung 1 hay 3 mẫu). */
    if (v.kind === 'TTK' && !['2', '4', '6'].includes(code)) return mauPick(v.kind, v.goods, v.tt, g.winner, v.scope);
    if (!m) return { text: `Gói ${g.code} chưa có mẫu hợp đồng trong HSMT — soạn tay ở MS22` };
    return { code, text: `Mẫu ${code} — ${m.name} (theo HSMT gói ${g.code})` };
  }
  /* Thỏa thuận khung chọn được cho HĐ PO: còn hiệu lực, còn giá trị chưa gọi. */
  const fwOpen = () => fwAll().filter((f) => !['Hết hạn', 'Chưa hiệu lực', 'Hết hiệu lực'].includes(fwSt(f)[0]) && f.value - called(f) > 1e-9);
  const addYears = (s, n) => { const [d, m, y] = s.split('/').map(Number), x = new Date(y + n, m - 1, d - 1); return [x.getDate(), x.getMonth() + 1].map((p) => String(p).padStart(2, '0')).join('/') + '/' + x.getFullYear(); };
  /* HD-NOTE Note 1: Thêm mới thành công thì chạy luồng MS22. Prototype giữ D-48 (chỉ HĐ-2026-0052 chạy luồng) — hợp đồng / thỏa thuận khung tạo mới ghi MS22 chờ khởi tạo (GIẢ LẬP). */
  const MS22_WAIT = 'Hồ sơ Thương thảo và ký hợp đồng (MS22) đang chờ khởi tạo.';
  const MS23_WAIT = 'Hồ sơ Theo dõi thực hiện hợp đồng (MS23) đang chờ khởi tạo.';
  function hdForm() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/task-management/components/task-create/task-create.component.html (mode create)
    const k = K(), v = F.v, err = F.err, ttr = v.srcK === 'TTR', po = v.kind === 'PO';
    const g = ttr ? null : pkgsOfV(v)[0] || (v.pkg ? T().pkOf(v.pkg) : null), win = g && g.bidders.find((b) => b[0] === g.winner), tr0 = g && traoOf(g.code);
    const units = [...new Set(T().khAll().map((x) => (T().srcInfo(...x.src) || {}).unit).concat(v.unit ? [v.unit] : []).filter(Boolean))];
    const sx = ttr && v.dx ? ttrSrc(v.dx) : null;
    const people = D.personas.filter((p) => !p.all && p.id !== 'td').map((p) => ({ value: p.name, label: `${p.name} — ${p.role}` }));
    const ch = (key, fn) => (x) => { grab(); v[key] = x; delete err[key]; if (fn) fn(x); rerender(); };
    const info = {
      scr: 'SCR-85', name: 'Thêm mới hợp đồng', uc: 'Backlog W1_T10 › Hợp đồng › Khởi tạo hợp đồng từ KQLCNT; Sao chép thông tin từ gói thầu / KQLCNT; Liên kết gói thầu, đối tượng nguồn (dòng 425–429)', bpmn: 'MS22 bước 1 — Tiếp nhận kết quả LCNT',
      notes: [
        '<b>Kho comment 04/12 (Nhi #498–#500):</b> thêm <b>Phạm vi hợp đồng</b> (HĐ trong nước / HĐ quốc tế) sau Loại hợp đồng — mặc định theo đối tác (nhà thầu nước ngoài → HĐ quốc tế), sửa được; HĐ quốc tế chọn mẫu 9 / 10. <b>Điều kiện thanh toán</b> đứng trước Hình thức ký. <b>Hàng hóa</b> 15 loại (danh mục, dùng chung Tìm kiếm nâng cao) — mỗi loại ứng với một nhóm mẫu BM-HD-DS: phức tạp 1.x / 3.x / 5, đơn giản 7.x / 11.x (8.x khi 11.x chưa có tệp); người dùng chọn hàng hóa / dịch vụ đơn giản nên không còn phải đoán nhóm đơn giản (P-HD-10). Giá trị cũ quy đổi: HH Theo yêu cầu → Hàng hóa theo yêu cầu, Vật tư linh kiện → Hàng hóa sẵn có, Dịch vụ → Dịch vụ phi tư vấn…; bỏ Xây dựng (chưa có mẫu).',
        'Theo task-create (mode create). Chỉ chọn được gói thầu <b>Đã có KQLCNT</b>, chưa có hợp đồng, không bị tạm dừng ký (kiến nghị). Nhà thầu, giá trúng thầu, phạm vi (hạng mục), hình thức LCNT, loại hợp đồng <b>sao chép từ KQLCNT, chỉ xem</b> — tránh nhập lại (Backlog 426).',
        'Lưu = tạo hợp đồng ở trạng thái <b>Soạn Hợp đồng</b> (#185). Thật: khởi tạo MS22 ngay (HD-NOTE Note 1); prototype chỉ HĐ-2026-0052 chạy luồng (D-48) — hợp đồng tạo mới ghi <b>MS22 chờ khởi tạo</b> ở tab Thương thảo & ký kết (GIẢ LẬP). Số hợp đồng cấp khi ký.',
        '<b>Bộ Hợp đồng 03/12 (HD-NOTE, BM-HD-DS, BM-HD-2026-2; comment Nhi #460, #482):</b> '
          + '<b>(1) Một gói thầu chia nhiều hợp đồng</b> (HD-NOTE Q&A 3): chọn được gói còn khoản mục chưa phân bổ hết; bảng Hạng mục có <b>Giá trị thầu phân bổ</b> (giá trị khoản mục theo giá trúng thầu − phần các hợp đồng khác đã phân bổ) và <b>Giá trị HĐ phân bổ</b> là ô nhập, mặc định bằng Giá trị thầu phân bổ, không vượt (kiểm lại khi Lưu); Giá trị HĐ sau thuế = tổng Giá trị HĐ phân bổ. '
          + '<b>(2) Loại hợp đồng</b> (HD-NOTE Q&A 2; người dùng chốt 03/12): <b>HĐ Khung</b> chạy Thương thảo & ký (MS22) và Thanh lý (MS23.04), không chạy thực hiện — Lưu tạo hợp đồng Loại HĐ Khung ở Soạn Hợp đồng (MS22 chờ khởi tạo), cũng là dòng của SCR-87; giá trị khung = tổng hạng mục; hiệu lực 24 tháng từ ngày ký (GIẢ LẬP P-HD-11). '
          + '<b>HĐ PO</b> chạy thực hiện (MS23, MS23.01–.03, MS24), không thương thảo, ký, thanh lý — chọn <b>HĐ khung</b> đã ký, còn hiệu lực, còn giá trị; <b>kế thừa</b> đối tác, căn cứ, hình thức hợp đồng, hàng hóa, điều kiện thanh toán, đồng tiền, VAT, đơn vị (chỉ xem); chọn <b>Hạng mục HĐ khung</b>, cột <b>Giá trị khung còn lại</b> = giá trị dòng khung − phần các HĐ PO khác đã gọi, Giá trị HĐ phân bổ không vượt (khung nhập từ hệ thống cũ không có hạng mục: nhập giá trị, không vượt phần còn lại). Lưu là vào thực hiện (Đôn đốc giao hàng; MS23 chờ khởi tạo — D-48); PO hiện ở Danh sách HĐ PO của khung. '
          + '<b>(3) Điều kiện thanh toán</b> 10-30-60 / 10-90 / 100 (bắt buộc); <b>Mẫu hợp đồng áp dụng</b> không hiển thị (#484, người dùng duyệt 04/12) — hệ thống tự xác định khi Lưu, lưu vào hợp đồng; xem ở MS22 bước soạn dự thảo; đổi mẫu khi xác định sai: ❓ P-HD-15. Từ gói thầu = <b>mẫu của HSMT</b> gói (D-169); từ tờ trình = tự chọn theo Loại HĐ × Hàng hóa × Điều kiện thanh toán (BM-HD-DS — GIẢ LẬP P-HD-10 phần chưa có quy tắc); HĐ PO = mẫu đơn hàng của thỏa thuận khung; kế hoạch thanh toán ở tab Thanh toán theo điều kiện này.',
        'Giá trị hợp đồng không được vượt giá trúng thầu / giá gói thầu (kiểm tra ở bước đối chiếu MS22 và khi lập phụ lục).',
        '<b>T75</b> (D-128): <b>Phân bổ nguồn vốn / đề tài, dự án</b> sao chép từ nguồn gói thầu, chia theo tỷ lệ giá trị (hệ thống cũ cho một hợp đồng phân bổ nhiều dự án / nguồn vốn — HT-HD-IMG2 6541). Nhãn theo hệ thống cũ: <b>Đơn vị sử dụng</b>, <b>Người thực hiện</b>.',
        '<b>T79 — Nguồn hình thành Tờ trình / ĐXMS</b> (D-131, dựng <b>theo đề xuất DX-17, chờ BA</b>; hệ thống cũ tạo hợp đồng / TTr MS từ tờ trình + khoản mục chi phí — HT-HD-IMG2 6507, 6508, 6540): chọn ĐXMS đã phê duyệt chưa đưa vào KHLCNT hoặc <b>phần công việc không áp dụng LCNT</b> của KHLCNT (Điều 23 khoản 2 điểm e; BM01), khoản mục chi phí (một hoặc nhiều), nhà thầu từ danh mục, giá trị (không vượt giá trị ĐXMS / phần không áp dụng LCNT), loại hợp đồng. Thật: cổng <code>nguonHopDong</code> ở MS22 bước 1, nhánh tờ trình bỏ bước đối chiếu KQLCNT; các bước sau giữ nguyên. GIẢ LẬP: các trường hợp được không qua LCNT chưa có nguồn.',
        '<b>T80 L3 — Thông tin chuyển giao</b> (GIẢ LẬP P-THAU-04, theo tab Trao HĐ / TT Ký HĐ hệ thống cũ — HT-THAU-CONV): gói đã qua MS19 bước 22 thì sao chép thư chấp thuận HSDT và trao hợp đồng (ngày thư, hạn ký, bảo đảm thực hiện hợp đồng), đầu mối, thời gian giao hàng, điều kiện thanh toán, người đại diện nhà thầu (biên bản thương thảo / danh mục Nhà cung cấp) — chỉ xem; Đầu mối dự án, đơn vị gợi ý theo đầu mối đơn vị sử dụng; thời gian thực hiện hợp đồng lấy thời gian giao hàng. Gói chưa có thư trao: không hiện.',
        '<b>Kho comment 01/12 (Nhi #316–#329):</b> ẩn Mã hợp đồng (hệ thống tự sinh khi Lưu); Nguồn hình thành hai loại <b>Gói thầu</b> · <b>Tờ trình</b>; thêm <b>Khoản mục chi phí</b> (chọn nhiều) — danh sách là các dòng của gói thầu / tờ trình đã chọn, dòng được chọn đưa vào hợp đồng; bảng <b>Hạng mục hợp đồng</b> và <b>Phân bổ nguồn vốn</b> hiện ngay dưới, theo dòng đã chọn; thêm khối <b>Thành phần tham gia</b> (vai trò MS22–MS24 + người, khuôn Lập ĐXMS) thay Đầu mối dự án, đơn vị / Đầu mối KCS; bỏ File CTKT, Ghi chú (vẫn sửa được ở MS22 bước 1); Danh sách file đính kèm bỏ cột Dung lượng, Ngày tải lên, tên tệp là liên kết tải xuống.',
        '<b>Kho comment 02/12 (Nhi #343–#367):</b> <b>Gói thầu chọn nhiều</b> (các gói phải đã có KQLCNT, chưa có hợp đồng, cùng đối tác trúng thầu — kiểm khi Lưu); Khoản mục chi phí là dòng của mọi gói đã chọn. Bảng <b>Hạng mục hợp đồng</b>: bỏ Đơn vị tính, Số lượng, Đơn giá (cập nhật ở Phụ lục 1 khi thương thảo), thêm Số / Tên gói thầu, Hình thức LCNT, Giá gói thầu, Giá trúng thầu, Người phụ trách (KHLCNT), Số / Tên tờ trình (đối tượng nguồn của KHLCNT — ĐXMS / KĐT), Tên dự án / đề tài; Thành tiền → <b>Giá trị HĐ phân bổ</b>. Bỏ bảng Phân bổ nguồn vốn, Hình thức LCNT, QĐ phê duyệt KQLCNT trên màn tạo. Thêm <b>Loại hợp đồng</b> (HĐ thường / HĐ PO / HĐ Khung — cùng giá trị Phân loại của Danh sách), <b>Hàng hóa</b>, <b>Hình thức ký</b>, Số hợp đồng, Ngày ký, Lĩnh vực, Giá trị HĐ trước / sau thuế, VAT, Giá trị tiết kiệm; danh mục Loại hợp đồng của gói thầu đổi tên <b>Hình thức hợp đồng</b>; Tiền tệ → <b>Đồng tiền ký</b>. GIẢ LẬP P-HD-09: Hàng hóa là ô tóm tắt (gợi ý từ khoản mục đã chọn); HĐ Khung / HĐ PO tạo ở đây chỉ ghi loại, chưa sinh thỏa thuận khung.',
        '<b>Kho comment 03/12 (Nhi #388–#392):</b> <b>Hàng hóa</b> là dropdown một lựa chọn (11 loại theo hệ thống cũ: Hàng hóa sẵn có, HH Theo yêu cầu, Vật tư linh kiện, Phần mềm/License phần mềm, Hàng hóa sẵn có và Dịch vụ, HH Theo yêu cầu và Dịch vụ, Dịch vụ, Dịch vụ vận chuyển, Dịch vụ đào tạo, Dịch vụ tư vấn, Xây dựng). Chọn <b>từng gói thầu</b> (tờ trình) như khối chọn Đề tài / dự án của ĐXMS: Khoản mục chi phí theo gói đang chọn, nút <b>Thêm mới</b> đưa vào bảng Hạng mục hợp đồng (xoá được từng dòng); gói khác đối tác trúng thầu với gói đã thêm thì báo lỗi ngay khi Thêm mới. Đổi tờ trình thì làm lại hạng mục (một hợp đồng theo một tờ trình). Bảng <b>Hạng mục hợp đồng</b> (bỏ phần trong ngoặc): bỏ cột Hàng hoá / dịch vụ / công việc, thêm <b>Loại chi phí</b>, <b>Khoản mục chi phí</b> sau Tên dự án / đề tài (Loại chi phí theo loại đề tài / dự án — GIẢ LẬP P-HD-05).',
        '<b>T79 — Người chuyển tiền</b> (nhân sự chuyên thanh toán của Phòng Hợp đồng — DG-MS24), <b>Đầu mối dự án, đơn vị</b> (Đơn vị sử dụng — QT-10.2.5 bước 10), <b>Đầu mối KCS</b> (Phòng Đảm bảo hàng hóa với hàng hoá, Đơn vị sử dụng với dịch vụ — DG-MS23.03), <b>File CTKT</b> (yêu cầu kỹ thuật lấy từ HSMT của gói; nhánh tờ trình tải lên), <b>Ghi chú</b>: chọn khi tạo, sửa ở MS22 bước 1 (D-131 Q5).',
      ],
      q: ['P-HD-03', 'P-HD-04', 'P-HD-07', 'P-HD-09', 'P-HD-10', 'P-HD-11', 'P-HD-15'], src: 'task-management/components/task-create · /task-management/create',
    };
    const lines = kmFree(v), sel = kmSel(v), selVal = kmValue(v), srcOn = po ? !!v.fw : ttr ? !!v.dx : !!v.pkg;
    /* [Kho comment 03/12 Nhi #389] như khối chọn Đề tài / dự án của ĐXMS: chọn từng gói thầu (tờ trình), Khoản mục chi phí theo gói đang chọn, nút Thêm mới đưa vào Hạng mục hợp đồng. */
    const kmField = k.field(po ? 'Hạng mục HĐ khung' : 'Khoản mục chi phí', vSelect({ id: 'hd-km', value: v.km, multi: true, searchable: true, disabled: !lines.length, invalid: !!err.km,
      placeholder: !srcOn ? (po ? 'Chọn HĐ khung trước' : ttr ? 'Chọn tờ trình trước' : 'Chọn gói thầu trước') : lines.length ? (po ? 'Chọn hạng mục HĐ khung' : 'Chọn khoản mục chi phí') : 'Đã thêm hết ' + (po ? 'hạng mục của HĐ khung' : 'khoản mục của ' + (ttr ? 'tờ trình' : 'gói thầu')),
      options: lines.map((r) => ({ value: r.ix, label: `${r.name} — ${vnd(r.value)} VNĐ` })), onChange: ch('km') }), { req: true, err: err.km, cls: 'span2' })
      + `<div class="vfield"><div class="lr"><label>&nbsp;</label></div><div class="row"><button type="button" class="vbtn secondary" data-hd-kmadd ${v.km.length ? '' : 'disabled'}>${icon('add')} Thêm mới</button></div></div>`;
    const subT = (t, body) => `<div class="span3"><h4 class="sub-h">${t}</h4>${body}</div>`;
    /* [Kho comment 02/12 Nhi #344–#351; 03/12 #390] Bảng Hạng mục hợp đồng (tiêu đề không còn phần trong ngoặc): thông tin gói thầu, tờ trình, đề tài / dự án, loại chi phí,
       khoản mục chi phí, Giá trị HĐ phân bổ; xoá dòng ở cột Thao tác. Bỏ bảng Phân bổ nguồn vốn trên màn tạo. */
    const hmvE = Object.entries(err.hmv || {}).map(([i, m]) => `<p class="msg" role="alert">Dòng ${Number(i) + 1}: ${esc(m)}</p>`).join('');
    const kmBlock = subT('Hạng mục hợp đồng', hmTable(sel, sel.length ? selVal : null, true, po) + (hmvE ? `<div class="vfield invalid" data-hd-hmerr>${hmvE}</div>` : ''));
    const roles = hdRoles(), merr = err.mem || {};
    const members = `<section class="vcard" data-hd-members><div class="vcard-h"><h3>Thành phần tham gia</h3><div class="row"><button type="button" class="vbtn secondary" data-hd-madd>${icon('add')} Thêm dòng</button></div></div>
      ${k.table([['Thao tác', 80, 'c'], ['Vai trò thực hiện', 340], ['Người thực hiện', 380]], v.mem, (r) => { const e = merr[r.id] || {}, used = v.mem.filter((x) => x !== r && x.role).map((x) => x.role);
        return `<td class="c">${iconBtn('del', 'Xóa dòng', `data-hd-mdel="${r.id}"`)}</td>
        <td><div class="vfield ${e.role ? 'invalid' : ''}">${vSelect({ id: 'hd-mrole-' + r.id, value: r.role, searchable: true, placeholder: 'Chọn vai trò thực hiện', invalid: !!e.role, options: roles.filter((x) => !used.includes(x.code)).map((x) => ({ value: x.code, label: x.name })),
          onChange: (x) => { grab(); if (r.role !== x) r.person = null; r.role = x; if (merr[r.id]) delete merr[r.id].role; rerender(); } })}${e.role ? `<p class="msg" role="alert">${esc(e.role)}</p>` : ''}</div></td>
        <td><div class="vfield ${e.person ? 'invalid' : ''}">${vSelect({ id: 'hd-mp-' + r.id, value: r.person, searchable: true, disabled: !r.role, placeholder: 'Chọn người thực hiện', invalid: !!e.person, options: people,
          onChange: (x) => { grab(); r.person = x; if (merr[r.id]) delete merr[r.id].person; rerender(); } })}${e.person ? `<p class="msg" role="alert">${esc(e.person)}</p>` : ''}</div></td>`; })}</section>`;
    const gs = pkgsOfV(v), opts = eligible().concat(gs.filter((x) => !eligible().includes(x))).map((x) => ({ value: x.code, label: `${x.code} - ${x.name}` }));
    const winSum = r2(gs.reduce((s0, x) => s0 + ((x.bidders.find((b) => b[0] === x.winner) || [])[1] || 0), 0));
    const ncc = window.Catalog.rows('nha-cung-cap').filter((r) => r.active && !r.ban).map((r) => ({ value: r.code, label: r.name }));
    /* #352, #353: bỏ Hình thức LCNT, QĐ phê duyệt KQLCNT (xem ở bảng Hạng mục); #365: Loại hợp đồng (danh mục loai-hop-dong) đổi tên Hình thức hợp đồng. */
    const kq = `
          ${k.field('Gói thầu', vSelect({ id: 'hd-pkg', value: v.pkg, searchable: true, placeholder: 'Chọn gói thầu', invalid: !!err.pkg, options: opts,
            onChange: (x) => { grab(); v.pkg = x || null; delete err.pkg; delete err.km; fill(v.pkg); rerender(); } }), { req: true, err: err.pkg, cls: 'span3' })}
          ${kmField}${kmBlock}
          ${k.field('Tên hợp đồng', `<input class="vctl" id="hd-title" maxlength="500" placeholder="Nhập tên hợp đồng" value="${esc(v.title)}" ${err.title ? 'aria-invalid="true"' : ''}>`, { req: true, err: err.title, cls: 'span3' })}
          ${k.field('Đối tác ký hợp đồng', `<input class="vctl" value="${esc(win ? nccName(win[0]) : '')}" placeholder="Lấy từ KQLCNT" disabled>`, { cls: 'span2' })}
          ${k.field('Giá trúng thầu (VNĐ)', `<input class="vctl" value="${gs.length ? vnd(winSum) : ''}" placeholder="Lấy từ KQLCNT" disabled>`)}
          ${k.field('Hình thức hợp đồng', `<input class="vctl" value="${esc(g ? k.cat('loai-hop-dong', g.contract) : '')}" placeholder="Lấy từ gói thầu" disabled>`)}`;
    const tr = `
          ${k.field('Tờ trình', vSelect({ id: 'hd-dx', value: v.dx, searchable: true, placeholder: 'Chọn tờ trình (ĐXMS đã phê duyệt)', invalid: !!err.dx, options: ttrList().map((s) => ({ value: s.code, label: `${s.code} - ${s.title}` })), onChange: ch('dx', fillDx) }), { req: true, err: err.dx, cls: 'span2' })}
          ${kmField}${kmBlock}
          ${k.field('Căn cứ', `<input class="vctl" value="${esc(sx ? sx.basis : '')}" title="${esc(sx ? sx.basis : '')}" placeholder="Lấy từ ĐXMS / KHLCNT" disabled>`, { cls: 'span2' })}
          ${k.field('Tên hợp đồng', `<input class="vctl" id="hd-title" maxlength="500" placeholder="Nhập tên hợp đồng" value="${esc(v.title)}" ${err.title ? 'aria-invalid="true"' : ''}>`, { req: true, err: err.title, cls: 'span3' })}
          ${k.field('Giá trị được phép (VNĐ)', `<input class="vctl" value="${sx ? vnd(sx.cap) : ''}" placeholder="Lấy từ ĐXMS / KHLCNT" disabled>`)}
          ${k.field('Đối tác ký hợp đồng', vSelect({ id: 'hd-ncc', value: v.ncc, searchable: true, placeholder: 'Chọn đối tác', invalid: !!err.ncc, options: ncc, onChange: ch('ncc') }), { req: true, err: err.ncc, cls: 'span2' })}
          ${k.field('Hình thức hợp đồng', vSelect({ id: 'hd-type', value: v.type, placeholder: 'Chọn hình thức hợp đồng', invalid: !!err.type, options: k.catOpts('loai-hop-dong'), onChange: ch('type') }), { req: true, err: err.type })}`;
    /* [Kho comment 03/12 Nhi #460; HD-NOTE Q&A 2, Note 1] HĐ PO gắn vào một HĐ khung: chọn thỏa thuận khung còn hiệu lực, còn giá trị; đối tác, căn cứ lấy theo khung (chỉ xem);
       giá trị không vượt giá trị còn lại của khung. Không chọn gói thầu / khoản mục (đã ở thỏa thuận khung). Lưu: hợp đồng HĐ PO + dòng đơn hàng của thỏa thuận khung. */
    /* 03/12 (người dùng): HĐ PO kế thừa HĐ khung — đối tác, căn cứ, hình thức hợp đồng, hàng hóa, điều kiện thanh toán, đồng tiền, VAT, đơn vị lấy theo khung;
       hạng mục chọn từ hạng mục của khung, không vượt phần khung còn lại. Khung nhập từ hệ thống cũ (không có hạng mục): nhập giá trị như trước. */
    const fwSel = po && v.fw ? fwAll().find((f) => f.code === v.fw) : null, fwLeft = fwSel ? fwSel.value - called(fwSel) : null, poH = fwSel && fwSel.hd;
    const titleF = k.field('Tên hợp đồng', `<input class="vctl" id="hd-title" maxlength="500" placeholder="Nhập tên hợp đồng" value="${esc(v.title)}" ${err.title ? 'aria-invalid="true"' : ''}>`, { req: true, err: err.title, cls: 'span3' });
    const poB = `
          ${k.field('HĐ khung', vSelect({ id: 'hd-fw', value: v.fw, searchable: true, placeholder: 'Chọn HĐ khung (thỏa thuận khung)', invalid: !!err.fw, options: fwOpen().map((f) => ({ value: f.code, label: `${f.code} - ${f.title}` })),
            onChange: (x) => { grab(); v.fw = x || null; v.hm = []; v.km = []; ['fw', 'km', 'hmv', 'val'].forEach((e) => delete err[e]); const f = x && fwAll().find((y) => y.code === x);
              if (f) { v.unit = f.unit; v.title = 'Đơn hàng ' + f.title.replace(/^(Thỏa thuận khung|Hợp đồng khung) /i, '');
                if (f.hd) Object.assign(v, { goods: (f.hd.goods && goodsOf(f.hd)) || v.goods, tt: f.hd.ttK || v.tt, vat: f.hd.vat, cur: f.hd.cur }); } rerender(); } }), { req: true, err: err.fw, cls: 'span2' })}
          ${k.field('Giá trị còn lại của HĐ khung (VNĐ)', `<input class="vctl" id="hd-fw-left" value="${fwSel ? vnd(fwLeft) : ''}" placeholder="Lấy từ HĐ khung" disabled>`)}
          ${poH ? kmField + kmBlock : ''}
          ${titleF}
          ${k.field('Đối tác ký hợp đồng', `<input class="vctl" value="${esc(fwSel ? nccName(fwSel.ncc) : '')}" placeholder="Lấy từ HĐ khung" disabled>`, { cls: 'span2' })}
          ${k.field('Căn cứ', `<input class="vctl" value="${esc(fwSel ? fwSel.basis : '')}" title="${esc(fwSel ? fwSel.basis : '')}" placeholder="Lấy từ HĐ khung" disabled>`)}
          ${poH ? k.field('Hình thức hợp đồng', `<input class="vctl" value="${esc(k.cat('loai-hop-dong', poH.type))}" placeholder="Lấy từ HĐ khung" disabled>`) : ''}`;
    /* #354: Giá trị HĐ sau thuế (gói thầu: tổng Giá trị HĐ phân bổ; tờ trình, HĐ PO: nhập), VAT, trước thuế = sau thuế / (1 + VAT), tiết kiệm = giá gói (giá trị được phép) − giá trị HĐ. */
    const vIn = ttr || (po && !poH), post = vIn ? vndIn(v.val) || 0 : selVal, capV = ttr ? (sx ? sx.cap : 0) : r2(gs.reduce((s0, x) => s0 + (x.price || 0), 0));
    const vals = `
          ${k.field('Giá trị HĐ trước thuế (VNĐ)', `<input class="vctl" id="hd-pre" value="${post ? vnd(preTax(post, v.vat)) : ''}" placeholder="Tính từ giá trị sau thuế và VAT" disabled>`)}
          ${k.field('VAT', vSelect({ id: 'hd-vat', value: String(v.vat), searchable: false, disabled: !!poH, options: [0, 5, 8, 10].map((x) => ({ value: String(x), label: x + '%' })), onChange: (x) => { grab(); v.vat = Number(x); rerender(); } }))}
          ${vIn ? k.field('Giá trị HĐ sau thuế (VNĐ)', `<input class="vctl" id="hd-val" inputmode="decimal" placeholder="Nhập giá trị (VNĐ)" value="${esc(v.val)}" ${err.val ? 'aria-invalid="true"' : ''}>`, { req: true, err: err.val })
            : k.field('Giá trị HĐ sau thuế (VNĐ)', `<input class="vctl" value="${post ? vnd(post) : ''}" placeholder="Tổng Giá trị HĐ phân bổ" disabled>`)}
          ${po ? '' : k.field('Giá trị tiết kiệm (VNĐ)', `<input class="vctl" id="hd-save-v" value="${post && capV ? vnd(r2(capV - post)) : ''}" placeholder="${ttr ? 'Giá trị được phép − giá trị HĐ' : 'Giá gói thầu − giá trị HĐ'}" disabled>`)}`;
    /* #366, #367: Loại hợp đồng (HĐ thường / HĐ Khung / HĐ PO — như Phân loại ở Danh sách hợp đồng), Hàng hóa, Hình thức ký; #354: Số hợp đồng, Ngày ký, Lĩnh vực. */
    /* HD-NOTE Note 1: thêm Điều kiện thanh toán; mẫu hợp đồng áp dụng tự chọn (chỉ xem). Đổi Loại hợp đồng giữa HĐ PO và loại khác thì làm lại phần nguồn (PO không có gói thầu / khoản mục). */
    /* [Kho comment 04/12 Nhi #484] ẩn trường Mẫu hợp đồng áp dụng: hệ thống tự xác định khi Lưu (gói thầu = mẫu HSMT, D-169; tờ trình = Loại HĐ × Hàng hóa × Điều kiện thanh toán; HĐ PO = mẫu đơn hàng của khung)
       và lưu vào hợp đồng — kế hoạch thanh toán, lĩnh vực, Yêu cầu biên bản thanh lý, bảo lãnh bảo hành đọc mẫu này; người soạn xem mẫu ở MS22 bước soạn dự thảo. */
    const head3 = `
          ${k.field('Loại hợp đồng', vSelect({ id: 'hd-kind', value: v.kind, searchable: false, options: Object.entries(KIND_LB).map(([value, label]) => ({ value, label })),
            onChange: (x) => { grab(); if ((x === 'PO') !== po) { Object.assign(v, { hm: [], km: [], pkg: null, dx: null, fw: null, val: '' }); Object.keys(err).forEach((e) => delete err[e]); } v.kind = x; rerender(); } }), { req: true })}
          ${k.field('Phạm vi hợp đồng', vSelect({ id: 'hd-scope', value: v.scope || scopeDef(v.ncc || (g && g.winner) || (fwSel && fwSel.ncc)), searchable: false, options: SCOPE_K.map((x) => ({ value: x, label: x })), onChange: ch('scope') }), { req: true })}
          ${k.field('Hàng hóa', vSelect({ id: 'hd-goods', value: GOODS_OLD[v.goods] || v.goods, searchable: false, disabled: !!poH, placeholder: 'Chọn hàng hóa', options: GOODS_K.map((x) => ({ value: x, label: x })), onChange: ch('goods') }))}
          ${k.field('Điều kiện thanh toán', vSelect({ id: 'hd-tt', value: v.tt, searchable: false, disabled: !!poH, placeholder: 'Chọn điều kiện thanh toán', invalid: !!err.tt, options: TT_K.map(([value, label]) => ({ value, label })), onChange: ch('tt') }), { req: true, err: err.tt })}
          ${k.field('Hình thức ký', vSelect({ id: 'hd-signf', value: v.signF, searchable: false, placeholder: 'Chọn hình thức ký', options: SIGN_K.map((x) => ({ value: x, label: x })), onChange: ch('signF') }))}`;
    const tail = `
          ${k.field('Số hợp đồng', `<input class="vctl" id="hd-no" maxlength="100" placeholder="Nhập số hợp đồng (khi đã ký)" value="${esc(v.no)}">`)}
          ${k.field('Ngày ký', window.UI.vDate('id="hd-signd"', v.signD, { invalid: !!err.signD }), { err: err.signD })}
          ${k.field('Lĩnh vực', vSelect({ id: 'hd-field', value: v.field, searchable: false, placeholder: 'Chọn lĩnh vực', options: Object.values(MAU_FLD).map((x) => ({ value: x, label: x })), onChange: ch('field') }))}
          ${vals}`;
    const alloc = !po && !ttr && g && tr0 ? traoCard(tr0, 'Sao chép từ thư trao hợp đồng của gói (MS19 bước 22), chỉ xem') : '';
    return `<form class="pg" data-hd-form>
      ${head({ title: 'Thêm mới hợp đồng', back: 'hop-dong', lg: true, info, right: `<button type="button" class="vbtn secondary grey" data-go="hop-dong">Huỷ</button><button type="button" class="vbtn secondary" id="hd-draft">Lưu nháp</button><button type="submit" class="vbtn primary" id="hd-save">Lưu</button>` })}
      <section class="vcard"><h3>Thông tin chung hợp đồng</h3>
        <div class="grid3">
          ${po ? '' : k.field('Nguồn hình thành', vSelect({ id: 'hd-srck', value: v.srcK, searchable: false, options: [{ value: 'KQ', label: 'Gói thầu' }, { value: 'TTR', label: 'Tờ trình' }],
            onChange: (x) => { grab(); const keep = { payer: v.payer, kind: v.kind, scope: v.scope, signF: v.signF, goods: v.goods, tt: v.tt }; resetForm(); Object.assign(F.v, keep, { srcK: x }); rerender(); } }))}
          ${head3}
          ${po ? poB : ttr ? tr : kq}
          ${tail}
          ${k.field('Đơn vị sử dụng', vSelect({ id: 'hd-unit', value: v.unit, searchable: true, placeholder: 'Chọn đơn vị', invalid: !!err.unit, options: units.map((u) => ({ value: u, label: unitLb(u) })), onChange: (x) => { grab(); v.unit = x; delete err.unit; v.focal = UNIT_FOCAL[x] || v.focal; rerender(); } }), { req: true, err: err.unit })}
          ${k.field('Đồng tiền ký', vSelect({ id: 'hd-cur', value: v.cur, disabled: !!poH, options: k.catOpts('tien-te'), onChange: (x) => { grab(); v.cur = x; rerender(); } }))}
          ${k.field('Người thực hiện', `<input class="vctl" value="${esc(persona(Flow.state.persona).name)}" disabled>`)}
          ${k.field('Người chuyển tiền', vSelect({ id: 'hd-payer', value: v.payer, searchable: false, options: PAYERS.map((x) => ({ value: x, label: x + ' — Phòng Hợp đồng' })), onChange: ch('payer') }))}
        </div></section>
      ${alloc}
      ${members}
      <section class="vcard pad24" data-hd-files><div class="vcard-h"><h3>Danh sách file đính kèm</h3><label class="vbtn secondary" data-hd-fadd>${icon('upload')} Tải lên<input type="file" id="hd-file" multiple hidden></label></div>
        ${k.table([['Thao tác', 80, 'c'], ['Tên tài liệu', 640]], F.files || [],
          (f) => `<td class="c">${iconBtn('del', 'Xóa tài liệu', `data-hd-fdel="${f.id}"`)}</td><td><a class="link-red" href="#" data-dl="${esc(f.name)}">${esc(f.name)}</a></td>`)}</section></form>`;
  }
  /* [Review 28/11 Nhi #202] Lưu nháp: chỉ cần Tên hợp đồng; chưa cấp mã, chưa khởi tạo MS22. Mở lại từ dòng Bản nháp ở Danh sách hợp đồng; Lưu đủ trường thì thành hợp đồng, bỏ bản nháp. */
  function saveDraft() {
    grab();
    const v = F.v, err = F.err = {};
    if (!v.title.trim()) { err.title = 'Bạn cần nhập Tên hợp đồng.'; rerender(); return; }
    const now = Flow.dateOf(Flow.state.clock);
    U.drafts = drafts();
    const d = F.draft && U.drafts.find((x) => x.id === F.draft);
    const rec = { v: JSON.parse(JSON.stringify(v)), files: JSON.parse(JSON.stringify(F.files || [])), updated: now };
    if (d) Object.assign(d, rec);
    else U.drafts.unshift(Object.assign({ id: 'BN' + Date.now().toString(36), owner: persona(Flow.state.persona).name, created: now }, rec));
    persist();
    toast('<b>Thành công</b><br>Lưu nháp hợp đồng thành công!');
    location.hash = '#/hop-dong';
  }
  function openDraft(id) {
    const d = drafts().find((x) => x.id === id);
    resetForm();
    if (!d) return;
    F.v = Object.assign(F.v, JSON.parse(JSON.stringify(d.v)));
    F.files = JSON.parse(JSON.stringify(d.files || []));
    F.fseq = F.files.length;
    if (!Array.isArray(F.v.hm)) { F.v.hm = []; F.v.km = []; } // bản nháp lưu trước 03/12 (chọn nhiều gói) — chọn lại khoản mục
    F.draft = id;
  }
  function saveHd() {
    grab();
    const v = F.v, err = F.err = {}, po = v.kind === 'PO', ttr = !po && v.srcK === 'TTR', sx = ttr && v.dx ? ttrSrc(v.dx) : null, val = vndIn(v.val) || 0;
    const fw = po && v.fw ? fwAll().find((f) => f.code === v.fw) : null, fwLeft = fw ? fw.value - called(fw) : 0, fwH = fw && fw.hd;
    if (po) {
      if (!fw) err.fw = 'Bạn cần chọn HĐ khung.';
      /* HĐ khung có hạng mục: PO chọn hạng mục khung, Giá trị HĐ phân bổ không vượt Giá trị khung còn lại của dòng (kiểm lại khi Lưu). Khung nhập từ hệ thống cũ: nhập giá trị. */
      else if (fwH) {
        if (!v.hm.length) err.km = 'Bạn cần thêm Hạng mục HĐ khung vào Hạng mục hợp đồng.';
        const m = usedMap(), hv = {};
        v.hm.forEach((r, i) => { const line = fwLines(fwH).find((x) => x.key === r.key), thau = line ? Math.max(0, line.full - usedKey(m, r.key)) : r.thau;
          r.thau = thau;
          if (!(r.value > 0)) hv[i] = 'Giá trị HĐ phân bổ phải lớn hơn 0.';
          else if (r.value > thau + 1e-6) hv[i] = `Giá trị HĐ phân bổ vượt Giá trị khung còn lại ${vndT(thau)}.`; });
        if (Object.keys(hv).length) err.hmv = hv;
      } else if (!(val > 0)) err.val = 'Bạn cần nhập Giá trị hợp đồng.';
      else if (val > fwLeft + 1e-9) err.val = `Giá trị hợp đồng vượt giá trị còn lại ${vndT(fwLeft)} của HĐ khung ${fw.code}.`;
    } else if (ttr) {
      if (!v.dx) err.dx = 'Bạn cần chọn Tờ trình.';
      if (!v.ncc) err.ncc = 'Bạn cần chọn Đối tác ký hợp đồng.';
      if (!(val > 0)) err.val = 'Bạn cần nhập Giá trị hợp đồng.';
      else if (sx && val > sx.cap + 1e-9) err.val = `Giá trị hợp đồng vượt giá trị được phép ${vndT(sx.cap)} (ĐXMS đã phê duyệt / phần không áp dụng LCNT).`;
      if (!v.type) err.type = 'Bạn cần chọn Loại hợp đồng.';
    } else if (!v.hm.length && !v.pkg) err.pkg = 'Bạn cần chọn Gói thầu.';
    else if (new Set(pkgsOfV(v).map((x) => x.winner)).size > 1) err.pkg = 'Các gói thầu của một hợp đồng phải cùng đối tác trúng thầu.';
    if (!po && !v.hm.length) err.km = 'Bạn cần thêm Khoản mục chi phí vào Hạng mục hợp đồng.';
    /* #482: Giá trị HĐ phân bổ từng dòng của gói thầu > 0 và không vượt Giá trị thầu phân bổ — tính lại lúc Lưu (hợp đồng khác có thể vừa phân bổ cùng khoản mục). */
    if (!po && !ttr) {
      const m = usedMap(), hv = {};
      v.hm.forEach((r, i) => { const line = pkgLines(T().pkOf(r.pkg) || {}).find((x) => x.key === r.key), thau = line ? Math.max(0, line.full - usedKey(m, r.key)) : r.thau;
        r.thau = thau;
        if (!(r.value > 0)) hv[i] = 'Giá trị HĐ phân bổ phải lớn hơn 0.';
        else if (r.value > thau + 1e-6) hv[i] = `Giá trị HĐ phân bổ vượt Giá trị thầu phân bổ ${vndT(thau)}.`; });
      if (Object.keys(hv).length) err.hmv = hv;
    }
    if (!v.tt) err.tt = 'Bạn cần chọn Điều kiện thanh toán.';
    if (v.signD && !/^\d{2}\/\d{2}\/\d{4}$/.test(v.signD)) err.signD = 'Ngày ký không đúng định dạng DD/MM/YYYY.';
    if (!v.title.trim()) err.title = 'Bạn cần nhập Tên hợp đồng.';
    if (!v.unit) err.unit = 'Bạn cần chọn Đơn vị sử dụng.';
    const me = {};
    v.mem.forEach((r) => { if (!r.role) (me[r.id] = me[r.id] || {}).role = 'Bạn cần chọn Vai trò thực hiện.'; if (!r.person) (me[r.id] = me[r.id] || {}).person = 'Bạn cần chọn Người thực hiện.'; });
    if (Object.keys(me).length) err.mem = me;
    if (Object.keys(err).length) { rerender(); return; }
    const n = Math.max(...all().filter((h) => h.code.startsWith('HĐ-2026')).map((h) => Number(h.code.slice(-4)))) + 1;
    const code = 'HĐ-2026-' + String(n).padStart(4, '0'), now = Flow.dateOf(Flow.state.clock);
    const staff = { payer: v.payer, members: v.mem.map((r) => [r.role, r.person]) };
    const fo = v.mem.find((r) => r.role === 'R-DVSD');
    if (fo) staff.focal = fo.person;
    const sel = po && !fwH ? [] : kmSel(v), gs0 = po ? [] : pkgsOfV(v);
    /* #354, #366, #367: Loại hợp đồng, Hàng hóa, Hình thức ký, Số hợp đồng, Ngày ký, Lĩnh vực, VAT; #344: dòng hạng mục giữ ngữ cảnh gói thầu / tờ trình;
       #482: dòng giữ khoản mục (key), Giá trị thầu phân bổ, Giá trị HĐ phân bổ; HD-NOTE: Điều kiện thanh toán, mẫu hợp đồng tự chọn; MS22 chờ khởi tạo (D-48). */
    const mp = po || ttr || !gs0[0] ? mauPick(v.kind, v.goods, v.tt, po ? fw.ncc : v.ncc, v.scope) : mauHsmt(gs0[0], v);
    /* 03/12 (người dùng): HĐ Khung chạy MS22 (thương thảo, ký) — MS22 chờ khởi tạo (D-48); hiệu lực khung 24 tháng từ ngày ký (chưa ký: ngày tạo — GIẢ LẬP P-HD-11).
       HĐ PO không chạy MS22: Lưu là vào thực hiện (Đôn đốc giao hàng), MS23 chờ khởi tạo (D-48). */
    Object.assign(staff, { kindK: v.kind, scopeK: v.scope || scopeDef(po ? fw.ncc : ttr ? v.ncc : (gs0[0] || {}).winner), goods: (v.goods || '').trim() || null, signF: v.signF || null, noIn: (v.no || '').trim() || null, signD: v.signD || null, fieldK: v.field || null,
      ttK: v.tt, mau: mp.code || null, mauNone: !mp.code, ms22Wait: !po, ms23Wait: po || undefined,
      hm: sel.map((r) => ({ key: r.key || null, name: r.name, pkg: r.pkg || null, value: r.value, thau: r.thau })) });
    if (v.kind === 'TTK') Object.assign(staff, { fwTo: addYears(v.signD || now, 2), basis: ttr ? `Tờ trình ${v.dx}` : `KQLCNT ${gs0.map((x) => x.code).join(', ')}` });
    if (po) {
      /* Kế thừa từ HĐ khung: đối tác, căn cứ, hình thức hợp đồng, hàng hóa, điều kiện thanh toán, đồng tiền, VAT (form đã điền theo khung, chỉ xem). */
      const pv = fwH ? kmValue(v) : val;
      U.hd.unshift(Object.assign({ code, src: 'KQ', pkg: null, pkgText: fwH ? fwH.pkgText || '-' : (/GT-\d{4}-\d{4}/.exec(fw.basis) || ['-'])[0], khText: '-', originText: fw.code, fw: fw.code, title: v.title.trim(), ncc: fw.ncc,
        type: fwH ? fwH.type : null, form: fwH ? fwH.form : null, value: r2(pv), cap: r2(fwLeft), cur: v.cur, vat: v.vat, unit: v.unit, owner: persona(Flow.state.persona).name, st: 'TH', eff: now, created: now, updated: now,
        exec: 'Theo HĐ khung ' + fw.code, items: sel.length ? sel.map((r) => [r.name, 'Lô', 1, r.value]) : [], guar: [], warr: [], pays: [], docs: [] }, staff));
    } else if (ttr) {
      U.hd.unshift(Object.assign({ code, src: 'TTR', pkgText: '-', khText: '-', originText: v.dx, title: v.title.trim(), ncc: v.ncc, type: v.type, form: null, value: r2(val), cap: sx.cap, cur: v.cur, vat: v.vat, unit: v.unit,
        owner: persona(Flow.state.persona).name, st: 'TT', created: now, updated: now, exec: 'Theo hợp đồng', alloc: ttrAlloc(v),
        /* #296, #318: hàng hoá = các khoản mục chi phí của tờ trình đã chọn. */
        items: sel.map((r) => [r.name, r.uom, r.qty, r.price]), neg: { rounds: [], check: [], versions: [], diff: [], sign: [] } }, staff));
    } else {
      const gs = gs0, g = gs[0];
      U.hd.unshift(Object.assign({ code, src: 'KQ', pkg: g.code, pkgs: gs.length > 1 ? gs.map((x) => x.code) : undefined, title: v.title.trim(), ncc: g.winner, type: g.contract, form: g.form,
        value: kmValue(v), cap: r2(gs.reduce((s0, x) => s0 + x.price, 0)), cur: v.cur, vat: v.vat, unit: v.unit,
        owner: persona(Flow.state.persona).name, st: 'TT', created: now, updated: now, exec: (traoOf(g.code) || {}).tgGiaoHang || g.execTime, trao: traoOf(g.code) || undefined,
        items: sel.map((r) => [r.name, r.uom, r.qty, r.price]), neg: { rounds: [], check: [], versions: [], diff: [], sign: [] } }, staff));
    }
    if ((F.files || []).length) U.hd[0].files = F.files.map((f) => ({ name: f.name, at: f.at }));
    if (F.draft) U.drafts = drafts().filter((x) => x.id !== F.draft);
    persist();
    toast(`<b>Thành công</b><br>${v.kind === 'TTK' ? 'Thêm mới hợp đồng khung thành công!' : 'Thêm mới hợp đồng thành công!'}`);
    location.hash = '#/hop-dong/' + encodeURIComponent(code);
  }

  /* ---------- SCR-86 Chi tiết hợp đồng ---------- */
  const PAY_ST = { DRAFT: ['Đang lập', 'default'], SIGN: ['Đang ký đề nghị', 'warning'], PAY: ['Chờ thanh toán', 'warning'], PAID: ['Đã thanh toán', 'success'] };
  function hdDetail(code) {
    // Theo: task-create (mode detail) + app-tabs, như SCR-80 Chi tiết KHLCNT
    const k = K(), h = hdOf(code);
    if (!h) return `<div class="pg">${head({ title: 'Xem chi tiết hợp đồng', back: 'hop-dong', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy hợp đồng.')}</div>`;
    const locked = h.st === 'DONG';
    const info = {
      scr: 'SCR-86', name: 'Chi tiết hợp đồng', uc: 'Backlog W1_T10 › Quản lý hợp đồng (dòng 424–504)', bpmn: 'MS22 Thương thảo & ký; MS23 Theo dõi thực hiện (.01–.04); MS24 Thanh toán theo đợt',
      notes: [
        '<b>Kho comment 04/12 (Nhi #496, #502–#510) — người dùng 04/12: bàn giao, nghiệm thu, thanh toán của một hợp đồng chạy song song; thanh toán (tạm ứng) lập được ngay sau ký; thanh lý chỉ khi mọi đợt bàn giao, nghiệm thu, thanh toán đã xong.</b> Hàng hóa: bỏ dòng chú thích, phân trang. Bàn giao & nghiệm thu: nút <b>Tạo yêu cầu bàn giao</b> (Phòng Hợp đồng) chọn một đợt dự kiến → khởi tạo hồ sơ MS23.02, việc vào Việc của tôi; bảng thêm <b>Mã hồ sơ</b>, cột <b>Trạng thái</b> Chưa bàn giao → Sắp đến hạn (còn dưới 7 ngày, tham số hệ thống) → Quá hạn; Đang bàn giao (đã khởi tạo MS23.02); Đã bàn giao (MS23.02 hoàn thành). KCS theo đợt: bỏ cột Hàng hoá kiểm tra, thêm File kết quả KCS. Xuất nhập khẩu: nút Cập nhật. <b>Tạo đợt nghiệm thu</b> theo đợt bàn giao (tạm: đợt từ Đang bàn giao trở đi) → hồ sơ MS23.03. Tab <b>Hàng hóa đã nhận</b> tách riêng, phân trang, cập nhật theo phụ lục hàng hóa của biên bản bàn giao. Thanh toán: <b>Tạo hồ sơ thanh toán</b> theo đợt dự kiến chưa có hồ sơ → MS24 (Căn cứ nghiệm thu chọn khi có). Văn bản phát sinh: <b>Tạo văn bản phát sinh</b> = thông tin đầu vào bước 1 MS23.01 (Loại văn bản, Nội dung) → hồ sơ MS23.01; bảng thêm Mã hồ sơ, Trạng thái. Thanh lý: bảng Điều kiện thanh lý + <b>Tạo hồ sơ thanh lý</b> (bấm được khi đủ điều kiện) → MS23.04. Tài liệu: văn bản đầu ra của các hồ sơ, cột Quy trình, lọc Quy trình / Loại tài liệu / Từ khóa. Thật: API tạo hồ sơ gửi message start quy trình theo mã hợp đồng; trạng thái dòng đọc từ hồ sơ. <b>GIẢ LẬP (D-48):</b> chỉ HĐ-2026-0052 chạy luồng — hợp đồng khác ghi hồ sơ dừng ở bước đầu, mã hồ sơ chưa mở được. ❓ Q-HD-02: điều kiện thanh lý đòi thanh toán đủ mọi đợt — vênh P-160 / BM-HD-2026 (đợt cuối trả sau biên bản thanh lý).',
        '<b>Kho comment 10/12 (Nhi #513–#522):</b> Thanh lý: bỏ bảng nghĩa vụ cố định — card <b>Thông tin thanh lý</b> gồm Yêu cầu lập biên bản thanh lý, Thời hạn thanh lý, <b>Điều kiện thanh lý</b> (chữ trích từ điều khoản hợp đồng — GIẢ LẬP P-HD-17); hệ thống vẫn kiểm mọi đợt bàn giao, nghiệm thu, thanh toán đã xong trước khi cho tạo (#509) và ghi điều còn thiếu. Nút <b>Tạo yêu cầu thanh lý</b> (Phòng Hợp đồng, cả HĐ khung) → hồ sơ MS23.04, việc vào Việc của tôi; card Hồ sơ thanh lý: <b>Mã hồ sơ</b>, <b>Trạng thái hồ sơ</b>, <b>Bước hiện tại</b>; bỏ Tình trạng, Trạng thái dữ liệu. Tài liệu: bỏ Xuất Excel. SCR-87: cột Giá trị PO đã ký, Giá trị còn lại.',
        'Khuôn task-create (mode detail) + app-tabs; các tab chỉ xem, dữ liệu do bước BPMN ghi: <b>Thương thảo & ký kết</b> = MS22 (vòng thương thảo email, AI kiểm tra dự thảo — Not OK thì làm lại với NCC / sửa nội bộ, ký nháy TTMS + ĐVSD, Thủ trưởng VHT ký, gửi NCC ký VContract / giấy); <b>Tiến độ</b> = MS23 tổng quan (AI đọc HĐ trích mốc, đôn đốc giao hàng, cập nhật ngày thực tế); <b>Bàn giao & nghiệm thu</b> = MS23.02 / 23.03; <b>Văn bản phát sinh</b> = MS23.01; <b>Thanh lý</b> = MS23.04; <b>Thanh toán</b> = MS24 (hồ sơ thanh toán → đề nghị chuyển tiền ký 4 cấp → thanh toán → đồng bộ SAP).',
        'Bản đã ký là <b>bất biến</b>; thay đổi sau ký chỉ bằng phụ lục (MS23.01). Kiểm soát điều chỉnh: giá trị sau điều chỉnh không vượt giá gói thầu / giá trị nguồn; thời gian phù hợp dự án — validate khi lập phụ lục.',
        'So sánh phiên bản dự thảo / phụ lục = DEV-1 (như ĐXMS). Đồng bộ SAP = tích hợp tài chính (chưa giao PIC).',
        `Cảnh báo: bảo đảm thực hiện sắp hết hạn trong ${warnDays('guar')} ngày khi nghĩa vụ chưa xong; hợp đồng sắp hết hạn trong ${warnDays('hd')} ngày; mốc quá hạn → Chậm tiến độ (sự kiện CONTRACT_GUARANTEE_EXPIRING / CONTRACT_EXPIRING / CONTRACT_MILESTONE_LATE).`,
        '<b>Giả lập P-80</b>: ngưỡng là tham số hệ thống (sys_config) cố định — bảo đảm 30 ngày, hợp đồng 90 ngày (D-44: bỏ màn Trigger thông báo). Khách chưa chốt số ngày, chưa chốt có tách theo loại hợp đồng hay không.',
        '<b>MS23 Tổng quan không có màn riêng (D-49):</b> HĐ-2026-0052 ký xong (MS22 bước 13) tự sinh hồ sơ theo dõi; tab Tiến độ thực hiện đọc hồ sơ này. Hệ thống thật cần API tổng hợp theo mã hợp đồng từ các hồ sơ con (plan T25 §5).',
        '<b>Giả lập:</b> các sự kiện đến mốc, nhà thầu thông báo, đến hạn, biên bản đã ký bấm ở công cụ demo; bộ phận nhận thông báo, thời điểm nhắc 7 ngày trước hạn, mốc AI trích xuất là giả định, ngày thực tế lấy bằng ngày kế hoạch (P-120, P-135…P-143). HOC, biên bản nghiệm thu, thanh lý đã nối thật: MS23.02 bước 22, MS23.03 và MS23.04 bước 14 phát sự kiện bước 5.',
        '<b>MS23.04 không có nút Tạo hồ sơ:</b> sự kiện bắt đầu trên bản vẽ là G1 từ MS23.03 bước 6. Hợp đồng sang Đang thanh lý khi có hồ sơ thanh lý, Đã thanh lý khi hồ sơ xong; không yêu cầu thanh lý thì giữ nguyên (P-155, P-160).',
        '<b>MS23.02 (HĐ-2026-0052):</b> Không có nút Tạo hồ sơ: mỗi đợt một hồ sơ, tự sinh từ MS23 bước 4. Đợt chỉ có ngày thực tế khi HOC đã ký đủ; nhánh dịch vụ, phạt, xin ý kiến, hủy hiện trạng thái riêng ở bảng Đợt bàn giao. <b>Giả lập P-122, P-123, P-178, P-179:</b> hạn 7 ngày làm việc; hủy toàn bộ thì hợp đồng Chấm dứt; nhánh phạt và xin ý kiến giữ trạng thái chờ.',
        '<b>MS23.01 (HĐ-2026-0052):</b> Tạo hồ sơ ở tab Văn bản phát sinh hoặc dòng Luồng con cần khởi tạo; mỗi văn bản một hồ sơ con. Bảng Văn bản phát sinh chỉ gồm bản đã ký. Phụ lục xong thì giá trị, ngày hết hạn đổi, mốc chưa hoàn thành dời theo số ngày gia hạn (MS23 bước 5). <b>Giả lập P-171, P-173:</b> mốc có hiệu lực ngay sau bước 12; kế hoạch thanh toán giữ nguyên, chênh lệch hiện ở Còn phải thanh toán.',
        '<b>T75</b> (D-128, ảnh hệ thống cũ 17/11 HT-HD-IMG2): Thông tin chung thêm Khối, Đơn vị sử dụng / Người thực hiện (đổi tên từ Đơn vị quản lý / Đầu mối theo dõi), Lĩnh vực, Người / Ngày tạo + <b>Lịch sử tác động</b> (audit log), Giá trị tiết kiệm (giá gói thầu − giá trúng thầu), card <b>Phân bổ nguồn vốn / đề tài, dự án</b> (sao chép nguồn gói thầu; hợp đồng nhập lấy từ tệp nhập — GIẢ LẬP P-274). Hạng mục theo <b>Phụ lục 1</b> (Part number, hãng, xuất xứ, chủng loại, năm SX, bảo hành; nhập Excel khi thương thảo). Bảo đảm thêm Số văn bản và <b>Bảo lãnh bảo hành</b> (mẫu 1.x). Tiến độ thêm <b>Mốc biên bản</b> HOC / nghiệm thu / thanh lý (P-272: chưa tách PAC / FAC). Bàn giao thêm ngày theo thông báo, người giao, số biên bản, giá trị đợt, phạt và bảng <b>Hàng hóa đã nhận</b> (serial, số ngày chậm — bảng lặp eForm MS23.02). Thanh toán thêm ngày dự kiến, số / ngày đề nghị, ĐNCT, ngày thanh toán, hóa đơn (tài liệu của hồ sơ thanh toán) và card <b>Thông tin SAP</b> chỉ xem. Tab <b>Tài liệu</b> thay checklist hồ sơ của hệ thống cũ. Không làm tab Hóa đơn / Tài sản / Xuất nhập khẩu / SAP riêng (D-118, D-128). Số biên bản, serial, số đề nghị, số SAP, ngày dự kiến thanh toán là dữ liệu minh hoạ (GIẢ LẬP P-273).',
        '<b>T79</b> (D-131, đối chiếu file Convert 19/11 với ảnh HT-HD-IMG2): <b>PAC / FAC</b> có nguồn (QT-10.2.5 thuật ngữ, bước 11; DG-MS23.03 mục 5 — loại hồ sơ nghiệm thu chọn theo hợp đồng): Thông tin chung có <b>Mức nghiệm thu áp dụng</b> (AI trích ở MS23, sửa được; GIẢ LẬP hàng hoá cần lắp đặt → PAC → FAC, hàng hoá khác → FAC, dịch vụ → nghiệm thu dịch vụ), Mốc biên bản HOC · PAC · FAC · Thanh lý có cột <b>Thời hạn theo hợp đồng</b>, Đợt nghiệm thu có cột <b>Loại nghiệm thu</b> (trường <code>tnLoai</code> eForm MS23.03 bước 3). Thông tin chung thêm <b>Người chuyển tiền</b>, <b>Đầu mối dự án, đơn vị</b>, <b>Đầu mối KCS</b>, <b>File CTKT</b>, <b>Ghi chú</b> (chọn ở SCR-85, sửa ở MS22 bước 1). Phân bổ nguồn thêm cột <b>Loại chi phí</b>. Hạng mục thêm <b>ID hàng hóa</b>, <b>Mô tả</b> (cột 7 Phụ lục 1). Tab Thanh toán thêm card <b>Hóa đơn</b> (MS24 bước 5, nhiều hoá đơn / hồ sơ). Tab Bàn giao: Hàng hóa đã nhận có lọc đợt / từ khóa, thêm hãng, xuất xứ, đơn giá, thành tiền, <b>Mã tài sản</b> chỉ xem (đồng bộ SAP sau ghi tăng — tích hợp chưa giao PIC); card <b>Xuất nhập khẩu</b> cho hợp đồng có hàng nhập khẩu (theo đề xuất DX-18 — nhóm trường eForm ở bước giao nhận MS23.02). Tab Tài liệu thêm <b>Ngày sao CC/CT</b>, <b>Ghi chú</b>, Xuất Excel. Nguồn hình thành <b>Tờ trình / ĐXMS</b> theo đề xuất DX-17. Không có tab Tài sản / Hóa đơn / XNK riêng.',
        '<b>Kho comment 02/12 (Nhi #355–#386):</b> bỏ tab Đối tác (đối tác ký, đại diện ký, thông tin chuyển giao chuyển sang tab Thương thảo & ký kết); Hạng mục → <b>Hàng hóa</b>; thêm tab <b>Lô hàng theo HĐ</b> (GIẢ LẬP P-HD-08). Thông tin chung theo màn Thêm mới; bỏ Đối tượng nguồn, Bước hiện tại, Nguồn hình thành, Gói thầu, KHLCNT, Hình thức LCNT, Khối, Mẫu hợp đồng, Phương thức thanh toán, Mức nghiệm thu áp dụng, File CTKT (mẫu hợp đồng vẫn quyết định kế hoạch thanh toán; mức nghiệm thu vẫn dùng ở Mốc biên bản); Đơn vị sử dụng hiện "đơn vị - đơn vị cha" (thật: cấp 5 - cấp 4 theo cây đơn vị SSO; prototype: đơn vị - Khối); Người chuyển tiền sau Người thực hiện; Trạng thái, Tiến độ ở Thông tin chung, bỏ khối Thời gian. Giá trị chỉ còn trước / sau thuế, bỏ quy đổi nguyên tệ, tỷ giá, giới hạn. Thêm bảng <b>Hạng mục hợp đồng</b> như màn Thêm mới.',
        '<b>Kho comment 03/12 (Nhi #396–#419):</b> Giá trị: bỏ Giá trị ban đầu (trước phụ lục) — hệ thống cũ không có, giá trị theo phụ lục xem ở tab Văn bản phát sinh. Thông tin chung: bảng Hạng mục hợp đồng cùng cột với màn Thêm mới, bỏ khối Phân bổ nguồn vốn. Tab <b>Hàng hóa</b> theo tab Hàng hoá theo PL HĐ của hệ thống cũ: tìm theo Lô hàng, Mã & tên hàng hoá; cột STT, ID hàng hoá, Mã tài sản, Số lô, Tên hàng hoá, Ký mã hiệu / PART NUMBER, Hãng sản xuất, Xuất xứ / NPP, Chủng loại, Mô tả, Năm sản xuất, Bảo hành, Đóng gói / ĐVT, Số lượng, Đơn giá chưa VAT, Thành tiền; mỗi dòng là hàng hoá trong một lô (khối lượng theo lô từ kế hoạch giao hàng). Tab <b>Lô hàng theo HĐ</b>: Mã lô hàng → Số lô, bỏ Hàng hoá trong lô, thêm Giá trị phạt chưa / có VAT (GIẢ LẬP P-HD-08: phạt chậm giao của đợt theo biên bản phạt, giá trị biên bản là chưa VAT). Tab <b>Thương thảo & ký kết</b> chỉ còn hồ sơ MS22, <b>Dự thảo hợp đồng đã gửi đối tác</b> (mỗi phiên bản gửi đối tác, tệp dự thảo) và <b>Bản hợp đồng ký cuối cùng gửi đối tác</b>; bỏ Đối tác ký, Đại diện ký, Hợp đồng đã ký, thông tin chuyển giao, vòng thương thảo, đối chiếu, trình ký (xem trong hồ sơ MS22); giữ Liên danh nhà thầu khi có. Hợp đồng nhập từ dữ liệu cũ: hai khối để trống, bản ký xem ở tab Tài liệu.',
        '<b>HĐ Khung / HĐ PO (người dùng chốt 03/12):</b> tab theo loại. <b>HĐ Khung</b> (MS22 + MS23.04): Thông tin chung (thêm Hiệu lực HĐ khung, Tình trạng khung), Hàng hóa (danh mục, đơn giá khung), Thương thảo & ký kết, Bảo đảm & bảo hành, <b>Danh sách HĐ PO</b> (đã gọi / còn lại theo tổng và theo hạng mục khung; giá trị, đã nghiệm thu, đã thanh toán, tiến độ, trạng thái từng PO), Văn bản phát sinh, Thanh lý (mở khi mọi HĐ PO Hoàn thành / Hủy — HD-NOTE Note 5), Tài liệu; không có Lô hàng, Tiến độ, Bàn giao & nghiệm thu, Thanh toán. Trạng thái: Soạn Hợp đồng → Trình ký → Đôn đốc giao hàng (đã ký, đang gọi PO) → Thanh lý → Hoàn thành. '
          + '<b>HĐ PO</b> (MS23, MS23.01–.03, MS24): tab thực hiện; <b>Theo HĐ khung</b> thay Thương thảo & ký kết (HĐ khung đã ký, đối tác, căn cứ, điều kiện thanh toán, giá trị khung / còn lại, bảo đảm theo khung); không có Thanh lý. Trạng thái: Đôn đốc giao hàng → Nghiệm thu → Hoàn thành. Thật: BE tổng hợp phần đã gọi, nghiệm thu, thanh toán của các PO theo mã HĐ khung; chặn PO khi khung chưa ký, hết hiệu lực, hết giá trị.',
        '<b>MS24 (HĐ-2026-0052):</b> Tạo hồ sơ thanh toán ở tab Thanh toán = phát sinh một đợt, mỗi đợt một hồ sơ con. <b>Giả lập P-147:</b> kế hoạch và số tiền từng đợt đặt trong dữ liệu mẫu; đợt có mốc chưa có ngày thực tế thì chưa tạo được hồ sơ. Đợt Giữ lại bảo hành chưa tới kỳ.',
        '<b>T108 L1 (BA 03/12, INDEX C20 c):</b> hồ sơ thanh toán (yêu cầu chuyển tiền) do <b>Đơn vị đề xuất mua sắm</b> lập — bước 1, 3 của MS24; Phòng Hợp đồng tiếp nhận từ bước 2 (lệch QT-10.2.5 bước 2, 11, theo BA). <b>Giả lập P-HD-13</b>: Đơn vị đề xuất = Đơn vị sử dụng. Đến đợt (mốc căn cứ có ngày thực tế) hệ thống gửi email + thông báo nhắc — sự kiện CONTRACT_PAYMENT_DUE, cột <b>Nhắc đến đợt</b>. <b>Đợt cuối</b> của hợp đồng có yêu cầu thanh lý mở khi biên bản thanh lý đã ký (BM-HD-2026 mẫu trong nước; BB-2909 §2.4), kể cả khi hợp đồng đã thanh lý. <b>Bổ sung đợt thanh toán</b> (kho comment 03/12 #479): Phòng Hợp đồng, căn cứ hợp đồng đã ký hoặc phụ lục đã ký; tổng tỷ lệ vượt 100% chỉ với phụ lục; ghi Lịch sử tác động. <b>Thông tin SAP</b> chuyển sang tab Thông tin chung (#450).',
        '<b>T108 L2 (INDEX C20 a, b):</b> Thông tin chung có <b>Yêu cầu biên bản thanh lý</b> (Có / Không — AI trích điều khoản ở MS23, sửa được tới khi nghiệm thu chốt phương án ký; mặc định theo mẫu: 9, 10 hợp đồng ngoại không có thanh lý, 28 mẫu trong nước có — BM-HD-2026). Cổng G3 MS23.03 đọc trường này: Không → chỉ nghiệm thu, Mốc biên bản ghi "Hợp đồng không yêu cầu thanh lý"; Có → MS23.03 bước 6 chỉ chọn ký chung / ký riêng (không chọn tay "không thanh lý"). Ký chung chỉ khi biên bản thanh lý đã hoàn thiện (G2). Thanh lý khởi tạo tại G1, không chặn khi chưa thanh toán đủ; đợt thanh toán cuối chờ biên bản thanh lý (P-160 — ❓ C20 a còn hỏi BA).',
        '<b>T108 L3 (BA 03/12, INDEX C20 d):</b> văn bản phát sinh / phụ lục (MS23.01) chỉ lập khi hợp đồng đã ký — nút Tạo hồ sơ, Thêm phụ lục ẩn khi hợp đồng còn Soạn / Trình ký (luật hiện nút theo trạng thái hợp đồng, BPMN MS23.01 không kiểm). Sửa đổi hợp đồng = loại Phụ lục hợp đồng của MS23.01, qua đề xuất duyệt (QT-10.2.4 bước 9; P-161). <b>Sửa thông tin</b> (Phòng Hợp đồng, hợp đồng đã ký chưa đóng) chỉ sửa dữ liệu nhập sai của trường không thuộc nội dung đã ký — Tên hợp đồng, Hàng hóa, Người chuyển tiền, Đầu mối dự án, Đầu mối KCS, Ghi chú (danh sách trường = cấu hình); bắt buộc lý do, ghi Lịch sử tác động giá trị cũ → mới. Giá trị, tiến độ, hạng mục, điều khoản giữ bất biến, chỉ đổi qua phụ lục. Khuôn: task-create mode edit + API cập nhật hợp đồng có audit log, không dev riêng.',
        '<b>T108 L4 (INDEX C20 e, g; BB-0110 §2.3):</b> tab Tiến độ — Lịch sử nhắc giao hàng: email cho nhà thầu trước hạn 7 ngày, đồng gửi Đầu mối theo dõi, Đơn vị sử dụng (hàng hóa thêm Phòng Quản lý tài sản). Thông báo giao hàng chuyển theo lĩnh vực: hàng hóa → Phòng Quản lý tài sản; dịch vụ → Đơn vị sử dụng, bản sao Phòng Thầu (P-138). Hạn bổ sung / thay thế khi bàn giao: 7 ngày lịch từ ngày lập biên bản không đạt (P-122, ❓ C20 g ngày lịch / làm việc).',
        '<b>T108 L5 (HD-NOTE Note 1):</b> Văn bản đầu ra = tài liệu hệ thống sinh của hợp đồng và các hồ sơ con, đã gom ở tab <b>Tài liệu</b> (lọc theo Loại tài liệu) — không thêm tab riêng.',
        '<b>Kho comment 03/12 Nhi (#421, #424, #473–#478, #480, #481, #483; người dùng duyệt 04/12):</b> tab Bảo đảm & bảo hành: một bảng <b>Bảo lãnh</b> (thực hiện HĐ / tạm ứng / bảo hành) theo cột hệ thống cũ. Tiến độ: bỏ chú thích "(theo khối lượng mốc)"; Kết quả KCS chuyển sang tab Bàn giao, theo từng lần bàn giao. '
          + 'Bàn giao & nghiệm thu: bảng Đợt bàn giao theo cột hệ thống cũ (BB phạt / PL điều chỉnh = văn bản phát sinh MS23.01 nhắc tới đợt), bỏ Phần còn phải bàn giao; nút <b>Thêm mới đợt bàn giao</b> (Phòng Hợp đồng, hợp đồng Đôn đốc giao hàng): có hồ sơ theo dõi MS23 thì vào MS23 bước 3 (ghi nhận thông báo giao hàng → bước 4 sinh hồ sơ MS23.02), chưa có thì ghi đợt theo thông báo (GIẢ LẬP P-HD-14). '
          + 'Hàng hóa: Xuất Excel thay Tải mẫu Phụ lục 1. Văn bản phát sinh: bỏ Kiểm soát điều chỉnh (kiểm giá trị ở hộp thoại Thêm phụ lục). Tài liệu: bỏ dòng chú thích. Thanh lý: nút <b>Tạo BB thanh lý</b> khi hợp đồng yêu cầu thanh lý, đã giao đủ, chưa có hồ sơ thanh lý và MS23.04 không tự khởi tạo (hợp đồng nhập từ hệ thống cũ) — thật: message khởi tạo MS23.04 như G1 (GIẢ LẬP P-HD-14); HĐ khung: khi mọi HĐ PO xong. '
          + 'Đơn hàng ĐH-… của hệ thống cũ là HĐ PO của HĐ khung, mở màn này (GIẢ LẬP P-HD-16).',
      ],
      q: ['P-80', 'P-273', 'P-274', 'P-HD-01', 'P-HD-02', 'P-HD-04', 'P-HD-05', 'P-HD-06', 'P-HD-08', 'P-HD-09', 'P-HD-13', 'P-HD-14', 'P-HD-16', 'P-HD-17', 'P-161', 'P-120', 'P-135', 'P-136', 'P-138', 'P-139', 'P-140', 'P-141', 'P-142', 'P-143', 'P-147', 'P-122', 'P-123', 'P-171', 'P-173', 'P-178', 'P-179'], src: 'task-management/components/task-create (mode detail) · /task-management/detail/:id',
    };
    const warn = [];
    if (h.held) warn.push(['error', h.held]);
    guarWarn(h).forEach((g) => warn.push(['warning', `Bảo đảm thực hiện hợp đồng hết hiệu lực ngày ${g[4]} (còn ${days(TODAY, g[4])} ngày) trong khi nghĩa vụ hợp đồng chưa hoàn thành.`]));
    if (hdSoon(h)) warn.push(['warning', `Hợp đồng hết hạn ngày ${h.end} (còn ${days(TODAY, h.end)} ngày) — rà soát nghĩa vụ còn lại, lập phụ lục gia hạn hoặc chuẩn bị thanh lý.`]);
    lateMs(h).forEach((m) => warn.push(['error', `Mốc "${m[0]}" quá hạn ${days(m[1], TODAY)} ngày (kế hoạch ${m[1]}).`]));
    if (h.noFile && ['TH', 'TL'].includes(h.st)) warn.push(['warning', 'Chưa có bản hợp đồng đã ký trên hệ thống — tải lên bản chính thức ở tab Tài liệu.']);
    /* HĐ PO không thanh lý (03/12): Hoàn thành không có biên bản thanh lý — vd đơn hàng cũ ĐH-… Đã thanh toán (#483). */
    if (locked) warn.push(['info', h.liq && h.liq.closed ? `Hợp đồng đã thanh lý ngày ${h.liq.closed} — dữ liệu đã khoá chỉnh sửa.` : 'Hợp đồng đã hoàn thành — dữ liệu đã khoá chỉnh sửa.']);
    const alerts = warn.length ? `<div class="hd-alerts">${warn.map(([t, x]) => `<div class="hd-alert ${t}">${icon('info')}<span>${esc(x)}</span></div>`).join('')}</div>` : '';

    /* [Kho comment 02/12 Nhi #368–#386] Thông tin chung theo màn Thêm mới (#384): bỏ Bước hiện tại, Nguồn hình thành, Gói thầu, KHLCNT, Đối tượng nguồn, Hình thức LCNT,
       Khối, Mẫu hợp đồng, Phương thức thanh toán, Mức nghiệm thu, File CTKT (#368–#374, #377–#380; vẫn có ở bảng Hàng hóa / tab liên quan); Đơn vị "cấp 5 - cấp 4" (#375);
       Người chuyển tiền sau Người thực hiện (#376); Trạng thái, Tiến độ đưa lên đây, bỏ khối Thời gian (#385). Giá trị: chỉ trước / sau thuế, bỏ quy đổi và Giới hạn (#382, #383);
       Tiền tệ → Đồng tiền ký (#381). Thêm bảng Hạng mục hợp đồng như màn Thêm mới, trên khối Phân bổ nguồn vốn (#386). */
    const st = staffOf(h);
    /* [Kho comment 03/12 Nhi #450] Thông tin SAP là một phần của tab Thông tin chung (trước ở tab Thanh toán): Số hợp đồng / PO trên SAP, Số hóa đơn, Số bảng tổng hợp thanh toán. */
    const sapCard = () => ((x) => k.card('Thông tin SAP', x ? `<div class="ginfo c3">${k.kv('Số hợp đồng trên SAP', esc(x.hd))}${k.kv('Số PO trên SAP', esc(x.po))}${k.kv('Số hóa đơn', esc(x.inv))}${k.kv('Số bảng tổng hợp thanh toán', esc(x.bth))}</div>`
          : '<p class="cap">Chưa đồng bộ SAP — các số được ghi khi hồ sơ thanh toán đầu tiên hoàn tất.</p>', x ? `Chỉ xem — đồng bộ từ SAP lần cuối ${esc(x.at)}` : 'Chỉ xem — đồng bộ từ SAP'))(sapOf(h));
    const tInfo = () => `<section class="vcard pad24"><div class="vcard-h"><h3>Thông tin chung hợp đồng</h3>${canEdit(h) ? `<button type="button" class="vbtn secondary" data-hd-edit="${esc(h.code)}">${icon('edit')} Sửa thông tin</button>` : ''}</div><div class="ginfo c3">
        ${k.kv('Mã hợp đồng', esc(h.code))}${k.kv('Tên hợp đồng', esc(h.title), 'span2')}
        ${k.kv('Số hợp đồng', h.no || h.noIn ? esc(h.no || h.noIn) : null)}${k.kv('Ngày ký', h.sign || h.signD || null)}${k.kv('Trạng thái', badge(...HD_ST[stOf(h)]))}
        ${k.kv('Loại hợp đồng', esc(KIND_LB[h.kindK || 'HD']))}${k.kv('Phạm vi hợp đồng', esc(scopeOf(h)))}${k.kv('Hàng hóa', esc(goodsOf(h)))}
        ${h.kindK === 'TTK' ? k.kv('Hiệu lực HĐ khung', `${esc(fwOfH(h).from)} – ${esc(fwOfH(h).to)}`) + k.kv('Tình trạng khung', badge(...fwSt(fwOfH(h)))) : ''}
        ${h.kindK === 'PO' && h.fw ? k.kv('HĐ khung', `<a class="link" data-go="${hdOf(h.fw) ? 'hop-dong' : 'thoa-thuan-khung'}/${encodeURIComponent(h.fw)}">${esc(h.fw)}</a>`) : ''}${h.ttK ? k.kv('Điều kiện thanh toán', esc(ttLb(h.ttK))) : ''}
        ${k.kv('Hình thức ký', h.sign ? (h.signK || (h.esign ? 'Ký điện tử (VContract)' : 'Ký cứng')) : h.signF ? esc(h.signF) : null)}${k.kv('Hình thức hợp đồng', esc(k.cat('loai-hop-dong', h.type)))}${k.kv('Tiến độ', badge(...prog(h)))}
        ${k.kv('Đối tác ký hợp đồng', esc(nccName(h.ncc)), 'span2')}${k.kv('Lĩnh vực', esc(h.fieldK || fieldOf(h)))}
        ${k.kv('Đơn vị sử dụng', esc(unitLb(h.unit)))}${k.kv('Người thực hiện', esc(h.owner))}${k.kv('Người chuyển tiền', esc(st.payer))}
        ${k.kv('Đầu mối dự án, đơn vị', esc(st.focal))}${k.kv('Đầu mối KCS', esc(st.kcs))}${k.kv('Ghi chú', st.note ? esc(st.note) : null)}
        ${k.kv('Yêu cầu biên bản thanh lý', tlYcOf(h) ? 'Có' : 'Không')}
        ${k.kv('Người / Ngày tạo', `${esc(h.owner)} / ${esc(h.created)} · <a class="link-red" href="#" data-hd-log="${esc(h.code)}">Lịch sử tác động</a>`, 'span2')}</div></section>`
      + k.card('Giá trị hợp đồng', `<div class="ginfo c3">
        ${k.kv('Giá trị HĐ trước thuế', vndT(preTax(h.value, h.vat)))}${k.kv('Giá trị HĐ sau thuế', vndT(h.value))}${k.kv('Thuế GTGT', h.vat + '%')}${k.kv('Đồng tiền ký', esc(k.cat('tien-te', h.cur)))}
        ${k.kv('Giá trị tiết kiệm', vnd(r2(h.cap - (h.value0 || h.value))) + ' VNĐ (giá gói thầu − giá trúng thầu)')}${k.kv('Đã thanh toán', vndT(paidSum(h)))}${k.kv('Còn phải thanh toán', vndT(remain(h)))}</div>`)
      + ((rows) => (rows.length ? k.card('Hạng mục hợp đồng', hmTable(rows, r2(rows.reduce((s0, r) => s0 + r.value, 0))), 'Thông tin gói thầu, tờ trình, đề tài / dự án, khoản mục chi phí của từng hạng mục') : ''))(hmRows(h))
      + (h.members && h.members.length ? (() => { const rn = new Map(hdRoles().map((r) => [r.code, r.name]));
        return k.card('Thành phần tham gia', k.table([['Vai trò thực hiện', 340], ['Người thực hiện', 380]], h.members, (r) => `<td>${esc(rn.get(r[0]) || r[0])}</td><td>${esc(r[1])}</td>`), 'Chọn khi tạo hợp đồng; người được chọn nhận việc của vai trò trên các hồ sơ MS22–MS24 của hợp đồng'); })() : '');
    /* [Kho comment 03/12 Nhi #417–#419] tab Thương thảo & ký kết chỉ còn: hồ sơ MS22, các bản dự thảo đã gửi đối tác và bản hợp đồng ký cuối cùng gửi đối tác.
       Bỏ Đối tác ký hợp đồng (đã ở Thông tin chung), Đại diện ký hợp đồng (#417), Hợp đồng đã ký (#418), thông tin chuyển giao, vòng thương thảo, đối chiếu, trình ký
       (xem trong hồ sơ MS22). Giữ Liên danh nhà thầu khi hợp đồng ký với liên danh (tỷ lệ phần việc không hiện ở nơi khác). */
    const tJv = () => (h.jv ? k.card('Liên danh nhà thầu', k.table([['Mã đối tác', 140], ['Tên đối tác', 320], ['Vai trò', 300], ['Tỷ lệ phần việc', 140, 'r'], ['Giá trị phần việc (VNĐ)', 190, 'r']], h.jv,
      (r) => `<td>${esc(r[0])}</td><td>${k.clamp(nccName(r[0]))}</td><td>${esc(r[1])}</td><td class="r num">${r[2]}%</td><td class="r num">${m3(r2(h.value * r[2] / 100))}</td>`), 'Thỏa thuận liên danh ghi trong HSDT trúng thầu') : '');
    /* [Kho comment 03/12 Nhi #408, #416] tab Hàng hóa theo tab Hàng hoá theo PL HĐ của hệ thống cũ: tìm theo Lô hàng, Mã & tên hàng hoá; mỗi dòng là một hàng hoá trong một lô
       (khối lượng theo lô từ kế hoạch giao hàng MS23; phần chưa xếp lô để trống Số lô). Mã tài sản chỉ xem, đồng bộ SAP sau ghi tăng (GIẢ LẬP P-HD-02). */
    const tHm = () => {
      const f = HF[h.code] || (HF[h.code] = { lot: null, kw: '' }), kw = f.kw.trim().toLowerCase(), vat = h.vat || 10, sp = SPEC[h.code] || h.spec || [], canImp = h.st === 'TT';
      const all0 = [];
      h.items.forEach((r, i) => { let left = r[2];
        (h.dl || []).forEach((d) => { const q = qtyOf(h, d[0], i); if (q > 0) { all0.push({ r, i, q, d }); left -= q; } });
        if (left > 0) all0.push({ r, i, q: left, d: null }); });
      const lots = (h.dl || []).map((d) => d[0]);
      const rows = all0.filter((x) => (!f.lot || (x.d ? x.d[0] : '') === f.lot) && (!kw || `${itemId(h, x.i)} ${x.r[0]} ${(sp[x.i] || [])[0] || ''}`.toLowerCase().includes(kw)));
      const unit = (x) => x.r[3] / (1 + vat / 100), tot = rows.reduce((s0, x) => s0 + unit(x) * x.q, 0); // tỷ đồng, vnd() làm tròn tới đồng
      const pg = paged('hdp-hh-' + hdNum(h), rows); // #496: phân trang; dòng Cộng tính trên toàn bộ kết quả lọc
      const asset = (x) => (fieldOf(h) !== 'Hàng hóa' ? 'Không áp dụng' : x.d && x.d[3] ? assetOf(h, x.d, x.i) : 'Chưa ghi tăng');
      const bar = `<div class="grid3 mb8">${k.field('Lô hàng', vSelect({ id: 'hd-hf-lot-' + hdNum(h), value: f.lot, placeholder: 'Tất cả', options: lots.map((x) => ({ value: x, label: x })), onChange: (x) => { f.lot = x; pgOf('hdp-hh-' + hdNum(h)).page = 1; rerender(); } }))}
        ${k.field('Mã & tên hàng hoá', `<input class="vctl" data-hd-hf-kw="${esc(h.code)}" placeholder="Nhập ID, tên hàng hoá hoặc Part number" value="${esc(f.kw)}">`)}</div>`;
      return `<section class="vcard pad24"><div class="vcard-h"><h3>Danh sách hàng hoá</h3><div class="r"><button type="button" class="vbtn secondary" data-hd-hhxls="${esc(h.code)}">${icon('download')} Xuất Excel</button>
          ${canImp ? `<button type="button" class="vbtn secondary" data-hd-pl1="${esc(h.code)}">${icon('upload')} Nhập từ Excel Phụ lục 1</button>` : ''}</div></div>${bar}
        ${stt(k.table([['ID hàng hoá', 110], ['Mã tài sản', 130], ['Số lô', 90], ['Tên hàng hoá', 300], ['Ký mã hiệu / PART NUMBER', 180], ['Hãng sản xuất', 140], ['Xuất xứ / NPP', 170], ['Chủng loại', 150], ['Mô tả', 280],
          ['Năm sản xuất', 110, 'r'], ['Bảo hành (tháng)', 120, 'r'], ['Đóng gói / Đơn vị tính', 150], ['Số lượng', 100, 'r'], ['Đơn giá (chưa VAT) (VNĐ)', 180, 'r'], ['Thành tiền (VNĐ)', 160, 'r']], pg.rows,
        (x, j) => { const s = sp[x.i] || [], ds = (DESC[h.code] || [])[x.i], a = asset(x);
          return `<td class="num">${esc(itemId(h, x.i))}</td><td>${/^\d/.test(a) ? esc(a) : `<span class="cap">${esc(a)}</span>`}</td><td>${x.d ? esc(x.d[0]) : k.dash}</td><td>${k.clamp(x.r[0])}</td>
          <td>${s[0] ? esc(s[0]) : k.dash}</td><td>${s[1] ? esc(s[1]) : k.dash}</td><td>${s[2] ? k.clamp(s[2]) : k.dash}</td><td>${s[3] ? esc(s[3]) : k.dash}</td><td>${ds ? k.clamp(ds) : k.dash}</td><td class="r num">${s[4] || k.dash}</td><td class="r num">${s[5] || k.dash}</td>
          <td>${esc(x.r[1])}</td><td class="r num">${ty(x.q, 0)}</td><td class="r num">${vnd(unit(x))}</td><td class="r num">${vnd(unit(x) * x.q)}</td>`; },
        rows.length ? `<tfoot><tr><td></td><td colspan="14"><b>Cộng (chưa VAT)</b>${f.lot || kw ? '' : ' ' + (Math.abs(tot - preTax(h.value, vat)) < 0.01 ? badge('Khớp giá trị hợp đồng', 'success') : badge('Lệch giá trị hợp đồng', 'error'))}</td><td class="r num"><b>${vnd(tot)}</b></td></tr></tfoot>` : ''), pg.off)}
        ${pg.nav}</section>`;
    };
    const tTt = () => {
      const n = h.neg, fNo = (x) => String(x).replace(/\//g, '-');
      const drafts = n ? k.card('Dự thảo hợp đồng đã gửi đối tác', k.table([['Phiên bản', 100], ['Ngày gửi', 120], ['Nội dung', 420], ['Người gửi', 200], ['Tệp dự thảo', 280]], n.versions,
          (r) => { const fn = `Du-thao-${fNo(h.code)}-${r[0]}.docx`; return `<td>${esc(r[0])}</td><td class="num">${esc(r[1])}</td><td>${k.clamp(r[2])}</td><td>${esc(r[3])}</td><td><a class="link-red" href="#" data-dl="${esc(fn)}">${esc(fn)}</a></td>`; }),
          'Mỗi lần gửi dự thảo cho đối tác trong vòng thương thảo (MS22) là một phiên bản')
        : k.emptyCard('Dự thảo hợp đồng đã gửi đối tác', 'Hợp đồng nhập từ dữ liệu cũ: không có dự thảo trên hệ thống.');
      const signK = h.signK || (h.esign ? 'Ký điện tử (VContract)' : h.signF || 'Ký cứng');
      const final = n && h.sign && h.no ? k.card('Bản hợp đồng ký cuối cùng gửi đối tác', `<div class="ginfo c3">${k.kv('Số hợp đồng', esc(h.no))}${k.kv('Ngày ký', esc(h.sign))}${k.kv('Hình thức ký', esc(signK))}
          ${k.kv('Ngày gửi đối tác', esc(h.sign))}${k.kv('Bản chính thức', `<a class="link-red" href="#" data-dl="${esc(fNo(h.no))}.pdf">${esc(fNo(h.no))}.pdf</a> · bất biến`, 'span2')}</div>`)
        : k.emptyCard('Bản hợp đồng ký cuối cùng gửi đối tác', n ? 'Có sau khi Thủ trưởng VHT và đối tác ký hợp đồng (MS22).' : 'Hợp đồng nhập từ dữ liệu cũ: bản hợp đồng đã ký xem ở tab Tài liệu.');
      return (h.ms22Wait ? k.emptyCard('Danh sách hồ sơ', MS22_WAIT) : n ? caseCard(h) : '') + drafts + final + tJv();
    };
    /* 03/12 (người dùng): HĐ Khung không chạy thực hiện — tab Danh sách HĐ PO phản ánh các HĐ PO gắn khung: đã gọi / còn lại (tổng và theo hạng mục khung),
       trạng thái, giao hàng, nghiệm thu, thanh toán của từng PO. Thật: BE tổng hợp theo mã HĐ khung từ các HĐ PO. */
    const tPo = () => {
      const f = fwOfH(h), P = posOf(h.code), c = called(f), left = r2(f.value - c), pct = f.value ? Math.round(c / f.value * 100) : 0, used = usedMap();
      const lines = fwLines(h).map((r) => [r.name, r.full, r2(usedKey(used, r.key))]);
      const sum = (fn) => r2(P.reduce((s0, x) => s0 + fn(x), 0));
      return k.card('Giá trị HĐ khung', `<div class="ginfo c3">${k.kv('Giá trị khung', vndT(f.value))}${k.kv('Giá trị PO đã ký', vnd(c) + ' VNĐ (' + pct + '%)')}${k.kv('Giá trị còn lại', vndT(left))}
          ${k.kv('Đã nghiệm thu (các HĐ PO)', vndT(sum(accSum)))}${k.kv('Đã thanh toán (các HĐ PO)', vndT(sum(paidSum)))}${k.kv('Hiệu lực', `${esc(f.from)} – ${esc(f.to)}`)}</div>
          <div class="hd-bar" role="img" aria-label="Đã gọi ${pct}%"><span style="width:${pct}%"></span></div>`)
        + k.card('Danh sách HĐ PO', k.table([['Mã hợp đồng', 150], ['Ngày tạo', 110], ['Tên hợp đồng', 340], ['Giá trị (VNĐ)', 150, 'r'], ['Đã nghiệm thu (VNĐ)', 160, 'r'], ['Đã thanh toán (VNĐ)', 160, 'r'], ['Tiến độ', 170, 'c'], ['Trạng thái', 180, 'c']], P,
          (x) => `<td><a class="link" data-go="hop-dong/${encodeURIComponent(x.code)}">${esc(x.code)}</a></td><td class="num">${esc(x.created)}</td><td>${k.clamp(x.title)}</td><td class="r num">${vnd(x.value)}</td>
            <td class="r num">${vnd(accSum(x))}</td><td class="r num">${vnd(paidSum(x))}</td><td class="c">${badge(...prog(x))}</td><td class="c">${badge(...HD_ST[stOf(x)])}</td>`),
          P.some((x) => x.legacy) ? `${P.length} HĐ PO — gồm đơn hàng nhập từ hệ thống cũ` : `${P.length} HĐ PO`)
        + (lines.length ? k.card('Đã gọi theo hạng mục khung', k.table([['Hạng mục HĐ khung', 380], ['Giá trị khung (VNĐ)', 170, 'r'], ['Giá trị PO đã ký (VNĐ)', 170, 'r'], ['Giá trị còn lại (VNĐ)', 160, 'r']], lines,
          (r) => `<td>${k.clamp(r[0])}</td><td class="r num">${vnd(r[1])}</td><td class="r num">${vnd(r[2])}</td><td class="r num">${vnd(r2(r[1] - r[2]))}</td>`)) : '');
    };
    /* HĐ PO không thương thảo, không ký riêng: áp dụng điều khoản của HĐ khung đã ký (kế thừa đối tác, căn cứ, đơn giá, điều kiện thanh toán, bảo đảm). */
    const tFw = () => {
      const fh = h.fw && hdOf(h.fw), f = fh ? fwOfH(fh) : fwAll().find((x) => x.code === h.fw);
      if (!f) return k.emptyCard('Theo HĐ khung', 'Không tìm thấy HĐ khung.');
      const left = r2(f.value - called(f));
      return k.card('Theo HĐ khung', `<div class="ginfo c3">${k.kv('Mã HĐ khung', `<a class="link" data-go="${fh ? 'hop-dong' : 'thoa-thuan-khung'}/${encodeURIComponent(f.code)}">${esc(f.code)}</a>`)}${k.kv('Tên HĐ khung', esc(f.title), 'span2')}
          ${k.kv('Số HĐ khung', fh && fh.no ? esc(fh.no) : null)}${k.kv('Ngày ký', fh && fh.sign ? esc(fh.sign) : esc(f.from))}${k.kv('Hiệu lực', `${esc(f.from)} – ${esc(f.to)}`)}
          ${k.kv('Đối tác', esc(nccName(f.ncc)))}${k.kv('Căn cứ', esc(f.basis), 'span2')}
          ${k.kv('Điều kiện thanh toán', fh && fh.ttK ? esc(ttLb(fh.ttK)) : null)}${k.kv('Giá trị khung', vndT(f.value))}${k.kv('Còn lại', vndT(left))}
          ${k.kv('Bản HĐ khung đã ký', fh && fh.no ? `<a class="link-red" href="#" data-dl="${esc(String(fh.no).replace(/\//g, '-'))}.pdf">${esc(String(fh.no).replace(/\//g, '-'))}.pdf</a>` : null, 'span3')}</div>`,
        'HĐ PO không thương thảo, ký riêng — áp dụng điều khoản HĐ khung đã ký; đối tác, đơn giá, điều kiện thanh toán, bảo đảm theo HĐ khung')
        + (fh && (fh.guar || []).length ? k.card('Bảo đảm thực hiện (theo HĐ khung)', k.table([['Hình thức', 260], ['Giá trị (VNĐ)', 150, 'r'], ['Tỷ lệ', 80, 'r'], ['Hiệu lực từ', 120], ['Hiệu lực đến', 120], ['Tổ chức phát hành', 280]], fh.guar,
          (g) => `<td>${esc(k.cat('hinh-thuc-bao-dam', g[0]) || g[0])}</td><td class="r num">${vnd(g[1])}</td><td class="r num">${g[2]}%</td><td class="num">${esc(g[3])}</td><td class="num">${esc(g[4])}</td><td>${k.clamp(g[5])}</td>`)) : '');
    };
    /* [Kho comment 03/12 Nhi #421] một bảng Bảo lãnh theo hệ thống cũ: Nội dung (thực hiện HĐ / tạm ứng / bảo hành), Tỷ lệ, Số tiền, Số văn bản, Ngày phát hành, Ngày hết hiệu lực, Ngân hàng.
       Nguồn: bảo lãnh thực hiện (MS22 ký hợp đồng), bảo lãnh tạm ứng (hồ sơ tạm ứng MS24), bảo lãnh bảo hành (mẫu 1.x, khi nghiệm thu). Tạm ứng không có tỷ lệ riêng → số tiền / giá trị hợp đồng. */
    const blRows = () => (h.guar || []).map((g) => ['Bảo lãnh thực hiện hợp đồng', g[2], g[1], blNo(g, h, 'BLTH'), g[3], g[4], g[5]])
      .concat(h.adv && hasAdv(h) ? h.adv.map((g) => ['Bảo lãnh tạm ứng', h.value ? r2(g[1] / h.value * 100) : null, g[1], blNo(g, h, 'BLTU'), g[2], g[3], g[4]]) : [])
      .concat(wgOf(h).map((g) => ['Bảo lãnh bảo hành', g[2], g[1], blNo(g, h, 'BLBH'), g[3], g[4], g[5]]));
    const tBd = () => k.card('Bảo lãnh', k.table([['Nội dung', 240], ['Tỷ lệ bảo lãnh (%)', 150, 'r'], ['Số tiền bảo lãnh (VNĐ)', 180, 'r'], ['Số văn bản', 180], ['Ngày phát hành', 140], ['Ngày hết hiệu lực', 150], ['Ngân hàng', 300]], blRows(),
        (r) => `<td>${esc(r[0])}</td><td class="r num">${r[1] == null ? k.dash : String(r[1]).replace('.', ',')}</td><td class="r num">${vnd(r[2])}</td><td>${esc(r[3])}</td><td class="num">${esc(r[4])}</td><td class="num">${esc(r[5])}</td><td>${k.clamp(r[6])}</td>`),
        blRows().length ? '' : 'Lập khi ký hợp đồng')
      + k.card('Bảo hành', k.table([['Hạng mục', 300], ['Thời gian bảo hành', 150], ['Từ ngày', 120], ['Đến ngày', 120], ['Điều kiện', 300], ['Trạng thái', 160, 'c']], h.warr || [],
        (w) => `<td>${k.clamp(w[0])}</td><td>${esc(w[1])}</td><td class="num">${esc(w[2])}</td><td class="num">${esc(w[3])}</td><td>${k.clamp(w[4])}</td><td class="c">${dk(w[3]) >= dk(TODAY) ? badge('Đang bảo hành', 'info') : badge('Hết bảo hành', 'default')}</td>`), 'Nghĩa vụ kéo dài sau nghiệm thu');
    /* [Kho comment 02/12 Nhi #358] tab Lô hàng theo HĐ: mỗi đợt giao hàng theo kế hoạch hợp đồng là một lô (MS23 mốc giao hàng → MS23.02 đợt bàn giao). GIẢ LẬP P-HD-08. */
    /* [Kho comment 03/12 Nhi #402, #405, #407] Mã lô hàng → Số lô; bỏ Hàng hoá trong lô (xem tab Hàng hóa, lọc theo lô); thêm Giá trị phạt chưa / có VAT của lô
       (phạt chậm giao của đợt — biên bản phạt MS23.01; GIẢ LẬP P-HD-08: giá trị phạt trong biên bản là chưa VAT, có VAT = × (1 + VAT)). */
    const tLo = () => k.card('Lô hàng theo hợp đồng', k.table([['Số lô', 110], ['Đợt', 110], ['Ngày giao kế hoạch', 150], ['Ngày giao thực tế', 150], ['Địa điểm giao nhận', 240],
        ['Giá trị lô chưa VAT (VNĐ)', 190, 'r'], ['Giá trị phạt (chưa VAT) (VNĐ)', 200, 'r'], ['Giá trị phạt (có VAT) (VNĐ)', 200, 'r'], ['Số biên bản bàn giao', 190], ['Trạng thái', 150, 'c']], h.dl || [],
      (d) => { const no = bbbgNo(h, d), v = dlValue(h, d), pn = dlPenalty(h, d);
        return `<td>${esc(d[0])}</td><td>${esc(d[1])}</td><td class="num">${esc(d[2])}</td><td class="num">${d[3] ? esc(d[3]) : k.dash}</td><td>${k.clamp(d[4])}</td>
          <td class="r num">${v == null ? k.dash : vnd(v)}</td><td class="r num">${pn ? vnd(pn) : k.dash}</td><td class="r num">${pn ? vnd(pn * (1 + (h.vat || 10) / 100)) : k.dash}</td><td>${no ? `<a class="link-red" href="#" data-dl="${esc(no)}.pdf">${esc(no)}</a>` : k.dash}</td>
          <td class="c">${d[7] ? badge(...d[7]) : !d[3] ? (dk(d[2]) < dk(TODAY) ? badge('Quá hạn giao', 'error') : badge('Chưa giao', 'default')) : badge('Đã giao', 'success')}</td>`; }),
      (h.dl || []).length ? 'Theo kế hoạch giao hàng của hợp đồng; lô đã giao có biên bản bàn giao (tab Bàn giao & nghiệm thu)' : 'Lô hàng được lập khi hợp đồng có kế hoạch giao hàng (MS23)');
    const tTd = () => {
      if (h.ms23Wait && !(h.ms || []).length) return k.emptyCard('Danh sách hồ sơ', MS23_WAIT) + k.emptyCard('Kế hoạch / mốc thực hiện', 'Mốc thực hiện được lập khi hồ sơ theo dõi thực hiện (MS23) khởi tạo.');
      if (!(h.ms || []).length) return k.emptyCard('Kế hoạch / mốc thực hiện', 'Mốc thực hiện được lập sau khi hợp đồng có hiệu lực (AI đọc hợp đồng trích mốc — MS23).');
      const rate = doneRate(h);
      return caseCard(h, 'MS23') + trackInfo(h) + k.card('Tình hình thực hiện', `<div class="ginfo c3">${k.kv('Tỷ lệ hoàn thành', rate + '%')}${k.kv('Giá trị đã nghiệm thu', vnd(accSum(h)) + ' VNĐ (' + Math.round(accSum(h) / h.value * 100) + '%)')}${k.kv('Tiến độ', badge(...prog(h)))}</div>
          <div class="hd-bar" role="img" aria-label="Tỷ lệ hoàn thành ${rate}%"><span style="width:${rate}%"></span></div>`)
        + k.card('Mốc biên bản', k.table([['Biên bản', 300], ['Thời hạn theo hợp đồng', 260], ['Ngày dự kiến', 130], ['Ngày thực tế', 130], ['Tệp biên bản', 280], ['Trạng thái', 170, 'c']], milestones(h),
          (m) => `<td>${esc(m[0])}</td><td>${k.clamp(m[1])}</td><td class="num">${m[2] ? esc(m[2]) : k.dash}</td><td class="num">${m[3] ? esc(m[3]) : k.dash}</td><td>${m[4] ? `<a class="link-red" href="#" data-dl="${esc(m[4])}">${esc(m[4])}</a>` : k.dash}</td>
            <td class="c">${m[5] ? badge('Không áp dụng', 'default') : m[3] ? badge('Đã ký', 'success') : m[2] && dk(m[2]) < dk(TODAY) ? badge('Quá hạn', 'error') : badge('Chưa ký', 'default')}</td>`),
          'HOC (MS23.02) · PAC / FAC theo mức nghiệm thu của hợp đồng (MS23.03; QT-10.2.5) · thanh lý (MS23.04)')
        + k.card('Kế hoạch / mốc thực hiện', k.table([['Mốc', 360], ['Kế hoạch', 120], ['Thực tế', 120], ['Khối lượng', 110, 'r'], ['Trạng thái', 190, 'c']], h.ms,
          (m) => { const late = !m[2] && dk(m[1]) < dk(TODAY), lateDone = m[2] && dk(m[2]) > dk(m[1]);
            return `<td>${k.clamp(m[0])}</td><td class="num">${esc(m[1])}</td><td class="num">${m[2] ? esc(m[2]) : k.dash}</td><td class="r num">${m[3]}%</td>
            <td class="c">${m[2] ? (lateDone ? badge(`Hoàn thành chậm ${days(m[1], m[2])} ngày`, 'warning') : badge('Hoàn thành', 'success')) : late ? badge(`Quá hạn ${days(m[1], TODAY)} ngày`, 'error') : badge('Chưa đến hạn', 'default')}</td>`; }), 'So sánh kế hoạch và thực tế')
        + trackCards(h);
    };
    /* MS23 Tổng quan: kết quả AI trích xuất và các sự kiện đã ghi về hồ sơ theo dõi. */
    const trackInfo = (x) => (x.track ? k.card('Thông tin AI trích xuất từ hợp đồng đã ký', `<div class="ginfo c3">${k.kv('Số hợp đồng', esc(x.no))}${k.kv('Ngày ký', esc(x.sign))}${k.kv('Đối tác', esc(nccName(x.ncc)))}
        ${k.kv('Giá trị hợp đồng', vndT(x.value))}${k.kv('Thời gian thực hiện', esc(x.exec))}${k.kv('Số mốc theo dõi', String(x.ms.length))}</div>`) : '');
    const trackCards = (x) => {
      if (!x.track) return '';
      const v = x.track.vars;
      return ((v.reminds || []).length ? k.card('Lịch sử nhắc giao hàng', k.table([['Mốc', 320], ['Hạn giao', 110], ['Ngày gửi', 110], ['Gửi tới', 220], ['Đồng gửi (cc)', 260], ['Kênh', 100], ['Trạng thái', 110, 'c']], v.reminds,
          (r) => `<td>${k.clamp(r.ms)}</td><td class="num">${esc(r.plan)}</td><td class="num">${esc(r.at)}</td><td>${k.clamp(r.to)}</td><td>${r.cc ? k.clamp(r.cc) : k.dash}</td><td>${k.clamp(r.ch)}</td><td class="c">${badge(r.st || 'Đã gửi', 'success')}</td>`), 'Email tự động trước hạn giao 7 ngày') : '')
        + ((v.notices || []).length ? k.card('Thông báo giao hàng của nhà thầu', k.table([['Đợt', 260], ['Ngày dự kiến giao', 130], ['Địa điểm', 230], ['Kênh tiếp nhận', 120], ['Đã thông báo', 280]], v.notices,
          (r) => `<td>${k.clamp(r.dot)}</td><td class="num">${esc(r.ngay)}</td><td>${k.clamp(r.site)}</td><td>${esc(r.kenh)}</td><td>${k.clamp(r.to)}</td>`), 'Hồ sơ giao hàng chuyển sang Bàn giao hàng hoá / dịch vụ') : '')
        + ((v.triggers || []).length ? k.card('Luồng con cần khởi tạo', k.table([['Quy trình', 120], ['Tên', 200], ['Lý do', 280], ['Ngày', 120], ['Trạng thái', 150, 'c'], ['Hồ sơ', 170]], v.triggers,
          (r, i) => { const P = D.hdProcesses[r.flow], cc = !P ? null : P.many ? casesOfP(x.code, r.flow).find((c) => c.vars.trg === i) : Flow.caseOf(D.hdCaseCode(x.code, r.flow)), can = P && !cc && (Flow.state.persona === 'phd' || D.allAccess(Flow.state.persona));
            return `<td>${esc(r.flow)}</td><td>${esc(r.name)}</td><td>${k.clamp(r.why)}</td><td class="num">${esc(r.at)}</td><td class="c">${cc ? badge('Đã khởi tạo', 'success') : badge('Chờ khởi tạo', 'warning')}</td>
            <td>${cc ? `<a class="link" data-go="ho-so-hd/${esc(cc.code)}">${esc(cc.code)}</a>` : can ? `<button type="button" class="vbtn sm primary" data-hd-newnt="${esc(r.flow)}" data-trg="${i}"${r.kcs ? ` data-kcs="${esc(r.kcs)}"` : ''}>Tạo hồ sơ</button>` : k.dash}</td>`; }), 'Phòng Hợp đồng khởi tạo') : '')
        + k.card('Nhật ký theo dõi', k.table([['Ngày', 120], ['Sự kiện', 340], ['Kết quả', 560]], v.trackLog || [], (r) => `<td class="num">${esc(r[0])}</td><td>${k.clamp(r[1])}</td><td>${k.clamp(r[2])}</td>`));
    };
    /* [Kho comment 03/12 Nhi #478] Đợt bàn giao theo cột tab Bàn giao của hệ thống cũ; #473 Kết quả KCS đi theo từng lần bàn giao (chuyển từ tab Tiến độ);
       #474 bỏ card Phần còn phải bàn giao (số lượng còn lại xem ở tab Hàng hóa); #480 nút Thêm mới đợt bàn giao vào luồng Bàn giao:
       hợp đồng có hồ sơ theo dõi MS23 → sự kiện "Nhà thầu thông báo giao hàng" (MS23 bước 3 Phòng Hợp đồng ghi nhận → bước 4 sinh hồ sơ MS23.02 của đợt);
       hợp đồng nhập từ hệ thống cũ chưa có MS23 → hộp thoại ghi đợt giao hàng theo thông báo (cùng trường eForm bước 3). */
    const tBg = () => {
      /* [Kho comment 04/12 Nhi #502] nút Tạo yêu cầu bàn giao (Phòng Hợp đồng): mở hộp thoại chọn một đợt bàn giao dự kiến → khởi tạo hồ sơ bàn giao (MS23.02), việc vào Việc của tôi;
         bảng thêm Mã hồ sơ, cột Trạng thái thay Tình trạng: Chưa bàn giao → Sắp đến hạn (còn dưới 7 ngày tới ngày dự kiến) → Quá hạn (qua ngày dự kiến); Đang bàn giao (đã khởi tạo MS23.02);
         Đã bàn giao (hoàn thành MS23.02). Bàn giao, nghiệm thu, thanh toán chạy song song — không chờ nhau (người dùng 04/12). HĐ-2026-0052: đợt đi theo MS23 bước 3 → bước 4 (như cũ). */
      const cases = caseCard(h, 'MS23.02', 'Hồ sơ bàn giao') + caseCard(h, 'MS23.03', 'Hồ sơ nghiệm thu'), pid = Flow.state.persona, isPhd = pid === 'phd' || D.allAccess(pid);
      const live0 = h.code === RUN, open = ['TH', 'TL'].includes(h.st) && h.kindK !== 'TTK';
      const canBg = open && isPhd && (live0 ? !!Flow.caseOf(D.hdCaseCode(RUN, 'MS23')) : bgPlanned(h).length > 0);
      const dlRows = h.dl || [], dlSt = (d) => badge(...(d[7] && live0 ? d[7] : dlState(h, d)));
      const ntList = ntPlanned(h), canNt = open && isPhd && !live0 && ntList.length > 0;
      const ntRows = (h.acc || []).map((a) => ({ a })).concat(live0 ? [] : csAll(h, 'MS23.03').map((c) => ({ c })));
      return cases + `<section class="vcard pad24" data-hd-bg><div class="vcard-h"><h3>Đợt bàn giao</h3>${canBg ? `<button type="button" class="vbtn primary" data-hd-bgnew="${esc(h.code)}">${icon('add')} Tạo yêu cầu bàn giao</button>` : ''}</div>
          ${k.table([['Đợt GH', 100], ['Mã hồ sơ', 170], ['Ngày GH dự kiến', 140], ['Người GH', 220], ['Địa điểm GH', 240], ['Ghi chú', 240], ['BB phạt / PL điều chỉnh', 190], ['Ngày GH thực tế', 140], ['Số BBBG', 170], ['File BBBG', 210], ['Ngày upload BBBG', 150], ['Trạng thái', 150, 'c']], dlRows,
          (d) => { const no = bbbgNo(h, d), x = d[8] || {}, pd = dlDoc(h, d), c = dlCase(h, d);
            return `<td>${esc(d[1])}</td><td>${c ? esc(c.code) : k.dash}</td><td class="num">${esc(d[2])}</td><td>${k.clamp(x.by || 'Đại diện ' + nccName(h.ncc))}</td><td>${k.clamp(d[4])}</td><td>${x.note ? k.clamp(x.note) : d[1] === 'Bổ sung' ? k.clamp('Bổ sung, thay thế hàng không đạt') : k.dash}</td>
            <td>${pd ? esc(pd[1]) : k.dash}</td><td class="num">${d[3] ? esc(d[3]) : k.dash}</td><td>${no ? esc(no) : k.dash}</td><td>${no ? `<a class="link-red" href="#" data-dl="${esc(no)}.pdf">${esc(no)}.pdf</a>` : k.dash}</td>
            <td class="num">${d[3] ? esc(x.up || d[3]) : k.dash}</td><td class="c">${dlSt(d)}</td>`; })}
          <p class="cap">Hàng không đạt xử lý bổ sung, thay thế trong 07 ngày.</p></section>`
        /* #504: kết quả KCS ghi theo đợt bàn giao (không theo từng hàng hoá) — bỏ cột Hàng hoá kiểm tra, thêm File kết quả KCS. */
        + k.card('Kết quả kiểm tra chất lượng (KCS)', k.table([['Đợt GH', 100], ['Số BBBG', 170], ['Ngày kiểm tra', 130], ['Kết quả', 170, 'c'], ['File kết quả KCS', 260]], dlRows.filter((d) => d[3]),
          (d) => { const fk = `KCS-${hdNum(h)}-${d[0].slice(3)}.pdf`;
            return `<td>${esc(d[1])}</td><td>${esc(bbbgNo(h, d))}</td><td class="num">${esc(d[3])}</td><td class="c">${d[6] === 'Đạt' ? badge('Đạt', 'success') : badge(d[6] || 'Chưa kiểm tra', d[6] ? 'error' : 'default')}</td>
            <td>${d[6] ? `<a class="link-red" href="#" data-dl="${esc(fk)}">${esc(fk)}</a>` : k.dash}</td>`; }), 'Theo từng đợt bàn giao — Đơn vị sử dụng kiểm tra')
        + xnkCard(h)
        /* #506: Tạo đợt nghiệm thu theo đợt bàn giao — chỉ chọn đợt đủ điều kiện (tạm: đợt từ Đang bàn giao trở đi, chưa có đợt nghiệm thu); khởi tạo hồ sơ nghiệm thu (MS23.03). */
        + `<section class="vcard pad24" data-hd-nt><div class="vcard-h"><h3>Đợt nghiệm thu</h3><div class="r"><span class="cap">Lũy kế đã nghiệm thu: ${vnd(accSum(h))} / ${vndT(h.value)} (${h.value ? Math.round(accSum(h) / h.value * 100) : 0}%)</span>
          ${canNt ? `<button type="button" class="vbtn primary" data-hd-ntnew="${esc(h.code)}">${icon('add')} Tạo đợt nghiệm thu</button>` : ''}</div></div>
          ${k.table([['Mã hồ sơ', 170], ['Mã', 90], ['Đợt', 140], ['Đợt bàn giao', 120], ['Loại nghiệm thu', 160], ['Ngày', 110], ['Khối lượng nghiệm thu', 320], ['Giá trị (VNĐ)', 140, 'r'], ['Kết quả', 120, 'c'], ['Trạng thái', 150, 'c'], ['Nội dung chưa đạt / cần khắc phục', 300]], ntRows,
          ({ a, c }) => (a ? `<td>${k.dash}</td><td>${esc(a[0])}</td><td>${esc(a[1])}</td><td>${esc(((h.dl || []).find((d) => d[1] === a[1]) || [k.dash])[0])}</td><td>${esc(NT_LB[accType(h, a)])}</td><td class="num">${esc(a[2])}</td><td>${k.clamp(a[3])}</td><td class="r num">${m3(a[4])}</td>
              <td class="c">${a[5] === 'Đạt' ? badge('Đạt', 'success') : badge('Chưa đạt', 'error')}</td><td class="c">${badge('Hoàn thành', 'success')}</td><td>${k.clamp(a[6])}</td>`
            : `<td>${esc(c.code)}</td><td>${k.dash}</td><td>${esc(c.name)}</td><td>${esc(c.ref)}</td><td>${esc(NT_LB[c.loai] || k.dash)}</td><td class="num">${k.dash}</td><td>${k.clamp(c.note || 'Theo đợt bàn giao ' + c.ref)}</td><td class="r num">${k.dash}</td>
              <td class="c">${k.dash}</td><td class="c">${badge('Đang nghiệm thu', 'info')}</td><td>${k.dash}</td>`))}</section>`;
    };
    const tPay = () => {
      /* T108 L1: hồ sơ thanh toán (yêu cầu chuyển tiền) do Đơn vị đề xuất mua sắm lập — GIẢ LẬP P-HD-13 = Đơn vị sử dụng; Phòng Hợp đồng bổ sung đợt (#479).
         Đã thanh lý vẫn lập được đợt còn lại: đợt cuối trả sau biên bản thanh lý (BM-HD-2026). */
      const pid = Flow.state.persona, isDx = pid === 'dvsd' || D.allAccess(pid), due = h.code === RUN && h.track ? payDue(h) : null;
      /* #507 (người dùng 04/12): thanh toán lập bất cứ lúc nào sau ký, theo đợt dự kiến chưa có hồ sơ (payNext) — không chờ bàn giao / nghiệm thu. */
      const can = h.code === RUN ? ['TH', 'TL', 'DONG'].includes(h.st) && isDx && nextPays(h).length : ['TH', 'TL'].includes(h.st) && h.kindK !== 'TTK' && isDx && payNext(h).length > 0;
      const canAdd = ['TH', 'TL'].includes(h.st) && (pid === 'phd' || D.allAccess(pid)), waitTl = due && due.find((p) => !p.used && p.waitTl);
      const remind = (i) => { const p = due && due[i]; return !p ? k.dash : p.used ? badge('Đã lập hồ sơ', 'success') : p.at ? badge('Đã nhắc ' + p.at, 'warning') : p.waitTl ? badge('Chờ biên bản thanh lý', 'default') : badge('Chưa đến đợt', 'default'); };
      return k.card('Tổng hợp thanh toán', `<div class="ginfo c3">${k.kv('Giá trị hợp đồng', vndT(h.value))}${k.kv('Đã tạm ứng', vndT(advOf(h)))}${k.kv('Đã thu hồi tạm ứng', vndT(advBack(h)))}
          ${k.kv('Đã thanh toán (lũy kế, ròng)', vndT(paidSum(h)))}${k.kv('Còn phải thanh toán', vndT(remain(h)))}${k.kv('Tỷ lệ thanh toán', (h.value ? Math.round(paidSum(h) / h.value * 100) : 0) + '%')}</div>`)
        + ((pl) => { const dd = payPlanDates(h, pl.rows), cap = !mauHd(h) ? '' : pl.own && h.code !== RUN ? 'Kế hoạch theo hợp đồng đã ký' : 'Theo phương thức thanh toán của mẫu hợp đồng';
          return `<section class="vcard pad24"><div class="vcard-h"><h3>Kế hoạch thanh toán</h3>${canAdd ? `<button type="button" class="vbtn secondary" data-hd-payadd="${esc(h.code)}">${icon('add')} Bổ sung đợt thanh toán</button>` : ''}</div>
          ${k.table([['Mốc', 220], ['Điều kiện thanh toán', 380], ['Ngày thanh toán dự kiến', 170], ['Tỷ lệ', 90, 'r'], ['Giá trị (VNĐ)', 150, 'r'], ['Nhắc đến đợt', 190, 'c']], pl.rows,
          (p, i) => `<td>${esc(p[0])}</td><td>${k.clamp(p[1])}</td><td class="num">${dd[i] ? esc(dd[i]) : k.dash}</td><td class="r num">${p[2]}%</td><td class="r num">${m3(p[3])}</td><td class="c">${remind(i)}</td>`)}
          <p class="cap">${cap ? esc(cap) + '. ' : ''}Đến đợt, hệ thống gửi email và thông báo nhắc Đơn vị đề xuất mua sắm lập hồ sơ thanh toán.</p></section>`; })(planOf(h))
        + `<section class="vcard pad24"><div class="vcard-h"><h3>Hồ sơ thanh toán</h3>${can ? `<button type="button" class="vbtn primary" data-hd-pay="${esc(h.code)}">${icon('add')} Tạo hồ sơ thanh toán</button>` : ''}</div>
          ${waitTl ? `<p class="cap">${esc(waitTl.name)}: mở khi biên bản thanh lý hợp đồng đã ký.</p>` : ''}
          ${k.table([['Trạng thái', 160, 'c'], ['Đồng bộ SAP', 190, 'c'], ['Mã hồ sơ', 180], ['Đợt', 200], ['Căn cứ nghiệm thu', 130], ['Đề nghị (VNĐ)', 130, 'r'], ['Khấu trừ tạm ứng', 130, 'r'], ['Phạt', 100, 'r'], ['Giữ lại', 100, 'r'], ['Thanh toán ròng', 130, 'r'],
            ['Số đề nghị thanh toán', 170], ['Ngày đề nghị', 120], ['Ngày ban hành ĐNCT', 150], ['Ngày thanh toán', 130], ['Hóa đơn', 170]], h.pays || [],
            (p) => `<td class="c">${badge(...PAY_ST[p[7]])}</td><td class="c">${p[9] ? badge(...p[9]) : p[7] === 'PAID' ? badge('Đã đồng bộ ' + p[8], 'success') : badge('Chưa đồng bộ', 'default')}</td><td>${p[10] ? `<a class="link" data-go="ho-so-hd/${esc(p[0])}">${esc(p[0])}</a>` : esc(p[0])}</td><td>${k.clamp(p[1])}</td><td>${p[2] ? esc(p[2]) : k.dash}</td><td class="r num">${vnd(p[3])}</td><td class="r num">${vnd(p[4])}</td><td class="r num">${vnd(p[5])}</td><td class="r num">${vnd(p[6])}</td>
              <td class="r num">${vnd(net(p))}</td>${((x) => `<td>${x.no ? esc(x.no) : k.dash}</td><td class="num">${x.req ? esc(x.req) : k.dash}</td><td class="num">${x.dnct ? esc(x.dnct) : k.dash}</td><td class="num">${x.paidAt ? esc(x.paidAt) : k.dash}</td>
              <td>${((iv) => (iv.length ? `<a class="link-red" href="#" data-dl="${esc(iv[0][4])}">${esc(iv[0][0])}</a>${iv.length > 1 ? ` +${iv.length - 1}` : ''}` : k.dash))(invOf(h, p))}</td>`)(payExt(h, p))}`)}</section>`
        /* T79 L2 (D-131): card Hoá đơn — MS24 bước 5 "Cung cấp hoá đơn thanh toán" ghi; một hồ sơ có thể nhiều hoá đơn. */
        + (invAll(h).length ? k.card('Hóa đơn', k.table([['Số hóa đơn', 180], ['Ngày hóa đơn', 130], ['Hồ sơ thanh toán', 170], ['Giá trị (VNĐ)', 150, 'r'], ['Tệp hóa đơn', 240], ['Ngày tải lên', 130]], invAll(h),
          (v) => `<td>${esc(v[0])}</td><td class="num">${v[1] ? esc(v[1]) : k.dash}</td><td>${esc(v[2])}</td><td class="r num">${vnd(v[3])}</td><td><a class="link-red" href="#" data-dl="${esc(v[4])}">${esc(v[4])}</a></td><td class="num">${v[5] ? esc(v[5]) : k.dash}</td>`),
          'Phòng Hợp đồng cung cấp ở bước 5 của hồ sơ thanh toán (MS24) — đầu vào bảng tổng hợp thanh toán') : '')
        + ((h.penalty || []).length ? k.card('Phạt / bồi thường', k.table([['Nội dung', 360], ['Giá trị (VNĐ)', 150, 'r'], ['Cách xử lý', 260], ['Trạng thái', 160, 'c']], h.penalty,
          (p) => `<td>${k.clamp(p[0])}</td><td class="r num">${vnd(p[1])}</td><td>${k.clamp(p[2])}</td><td class="c">${badge(p[3], 'warning')}</td>`)) : '');
    };
    const tVb = () => {
      /* T108 L3 (BA 03/12, INDEX C20 d): văn bản phát sinh / phụ lục chỉ lập khi hợp đồng đã ký (MS22 hoàn tất) — luật hiện nút theo trạng thái hợp đồng, không chặn trong BPMN MS23.01. */
      /* #508: Tạo văn bản phát sinh → hồ sơ MS23.01; cột Mã hồ sơ, Trạng thái (Đang xử lý / Hoàn thành) theo dõi công việc. */
      const can = ['TH', 'TL'].includes(h.st) && h.code !== RUN, unsigned = ['TT', 'KY'].includes(h.st);
      return caseCard(h, 'MS23.01') + `<section class="vcard pad24"><div class="vcard-h"><h3>Văn bản phát sinh</h3>${can ? `<button type="button" class="vbtn primary" data-hd-annex="${esc(h.code)}">${icon('add')} Tạo văn bản phát sinh</button>` : ''}</div>
          ${unsigned ? '<p class="cap" data-hd-vb-wait>Văn bản phát sinh và phụ lục sửa đổi hợp đồng lập được sau khi hợp đồng đã ký.</p>' : ''}
          ${k.table([['Mã hồ sơ', 170], ['Loại văn bản', 170], ['Số văn bản', 170], ['Ngày', 110], ['Nội dung', 400], ['Ảnh hưởng giá trị (VNĐ)', 180, 'r'], ['Trạng thái', 140, 'c']], h.docs || [],
            (d) => `<td>${d[6] ? esc(d[6]) : k.dash}</td><td>${esc(d[0])}</td><td>${d[1] && d[1] !== '-' ? esc(d[1]) : k.dash}</td><td class="num">${esc(d[2])}</td><td>${k.clamp(d[3])}</td><td class="r num">${d[4] == null ? k.dash : (d[4] > 0 ? '+' : '') + vnd(d[4])}</td>
              <td class="c">${d[5] === 'Đã ký' ? badge('Hoàn thành', 'success') : badge('Đang xử lý', 'info')}</td>`)}</section>`
        /* [Kho comment 03/12 Nhi #475] bỏ card Kiểm soát điều chỉnh — kiểm giá trị / thời gian sau điều chỉnh nằm ở hộp thoại Thêm phụ lục (MS23.01). */
        + (h.annex ? k.card(`So sánh trước / sau điều chỉnh (${h.annexName || 'Phụ lục 01'})`, k.table([['Nội dung', 300], ['Trước điều chỉnh', 300], ['Sau điều chỉnh', 300]], h.annex,
          (d) => `<td>${k.clamp(d[0])}</td><td><span class="diff-old">${esc(d[1])}</span></td><td><span class="diff-new">${esc(d[2])}</span></td>`)) : '');
    };
    const tTl = () => {
      const l = h.liq, pid = Flow.state.persona, isPhd = pid === 'phd' || D.allAccess(pid), yc = tlYcOf(h);
      /* [Kho comment 10/12 Nhi #522] điều kiện thanh lý không cố định — tùy điều khoản từng hợp đồng: Thông tin thanh lý gồm Yêu cầu lập biên bản thanh lý (Có / Không, trường của hợp đồng — T108 L2),
         Điều kiện thanh lý (chữ trích từ điều khoản hợp đồng — GIẢ LẬP P-HD-17), Thời hạn thanh lý (như Mốc biên bản). Hệ thống vẫn kiểm điều kiện tối thiểu trước khi cho tạo yêu cầu (#509, người dùng 04/12). */
      const ms = milestones(h).find((x) => x[0] === 'Biên bản thanh lý');
      const info = (btn, note) => `<section class="vcard pad24" data-hd-tl-info><div class="vcard-h"><h3>Thông tin thanh lý</h3>${btn || ''}</div><div class="ginfo c3">
          ${k.kv('Yêu cầu lập biên bản thanh lý', yc ? 'Có' : 'Không')}${k.kv('Thời hạn thanh lý', yc ? esc(ms ? ms[1] : '30 ngày kể từ khi hết hạn hợp đồng') + (ms && ms[2] ? ` (dự kiến ${esc(ms[2])})` : '') : null)}${k.kv('Ngày hết hạn hợp đồng', h.end ? esc(h.end) : null)}
          ${k.kv('Điều kiện thanh lý', esc(tlDkOf(h)), 'span3')}</div>${note ? `<p class="cap" data-hd-tl-note>${note}</p>` : ''}</section>`;
      const btn = (ok) => (isPhd ? `<button type="button" class="vbtn primary" data-hd-tlnew="${esc(h.code)}"${ok ? '' : ' disabled'}>${icon('add')} Tạo yêu cầu thanh lý</button>` : '');
      /* [Kho comment 10/12 Nhi #519–#521] Hồ sơ thanh lý: Mã hồ sơ để theo dõi công việc, Trạng thái hồ sơ (Đang xử lý / Hoàn thành) và Bước hiện tại của hồ sơ MS23.04 đang chạy trong Việc của tôi;
         bỏ Tình trạng (#521), Trạng thái dữ liệu thay bằng Trạng thái hồ sơ (#520). Thật: đọc từ hồ sơ MS23.04 theo mã hợp đồng. */
      const liqCard = () => { const cs = csAll(h, 'MS23.04')[0], done = !!l.closed;
        return k.card('Hồ sơ thanh lý', `<div class="ginfo c3">${k.kv('Mã hồ sơ', esc(l.file[0]))}${k.kv('Ngày lập', esc(l.file[1]))}${k.kv('Trạng thái hồ sơ', done ? badge('Hoàn thành', 'success') : badge('Đang xử lý', 'info'))}
          ${k.kv('Bước hiện tại', done ? null : esc((cs && cs.step) || l.step || csStep('MS23.04')))}${k.kv('Giá trị quyết toán cuối cùng', vndT(l.final))}${k.kv('Biên bản thanh lý', done ? `<a class="link-red" href="#" data-dl="BB-thanh-ly-${esc(h.code)}.pdf">BB-thanh-ly-${esc(h.code)}.pdf</a>` : null)}</div>`,
          done ? 'Dữ liệu hợp đồng đã khoá chỉnh sửa' : 'Công việc của hồ sơ chạy trong Việc của tôi theo quy trình Thanh lý hợp đồng (MS23.04)'); };
      /* 03/12: thanh lý HĐ khung khi mọi HĐ PO đã Hoàn thành / Hủy (nghiệm thu, thanh toán xong ở từng PO — HD-NOTE Note 5); biên bản tổng hợp giá trị thực hiện các PO.
         #519: nút Tạo yêu cầu thanh lý luôn hiện với Phòng Hợp đồng khi HĐ khung đang hiệu lực, chỉ bấm được khi mọi HĐ PO đã xong. */
      if (h.kindK === 'TTK') {
        const P = posOf(h.code), open = P.filter((x) => !['DONG', 'CD'].includes(x.st)), done = r2(P.filter((x) => x.st === 'DONG').reduce((s0, x) => s0 + x.value, 0));
        return caseCard(h, 'MS23.04') + info(!l && h.st === 'TH' ? btn(!open.length) : '', l ? '' : open.length ? `Tạo yêu cầu thanh lý khi mọi HĐ PO đã Hoàn thành hoặc Hủy — còn ${open.length} HĐ PO đang thực hiện.` : 'Mọi HĐ PO đã hoàn thành — Phòng Hợp đồng tạo yêu cầu thanh lý HĐ khung (MS23.04).')
          + k.card('HĐ PO thuộc HĐ khung', k.table([['HĐ PO', 150], ['Tên hợp đồng', 360], ['Giá trị (VNĐ)', 150, 'r'], ['Trạng thái', 180, 'c'], ['Điều kiện', 170, 'c']], P,
            (x) => `<td><a class="link" data-go="hop-dong/${encodeURIComponent(x.code)}">${esc(x.code)}</a></td><td>${k.clamp(x.title)}</td><td class="r num">${vnd(x.value)}</td><td class="c">${badge(...HD_ST[stOf(x)])}</td>
              <td class="c">${['DONG', 'CD'].includes(x.st) ? badge('Đã hoàn thành', 'success') : badge('Chưa hoàn thành', 'warning')}</td>`),
            `Giá trị thực hiện (HĐ PO hoàn thành): ${vndT(done)} / giá trị khung ${vndT(h.value)}`)
          + (l ? liqCard() : '');
      }
      /* [Kho comment 03/12 Nhi #481] hợp đồng nhập từ hệ thống cũ (không có MS23.03 — MS23.04 không tự khởi tạo ở G1): Phòng Hợp đồng tạo yêu cầu thanh lý — message khởi tạo MS23.04 như G1 (P-HD-14).
         [Kho comment 04/12 Nhi #509] chỉ bấm được khi mọi đợt bàn giao, nghiệm thu, thanh toán đã xong (tlCond); #522: không hiện bảng nghĩa vụ cố định — chỉ ghi các điều kiện còn thiếu. */
      const manual = !l && h.code !== RUN && h.kindK !== 'PO' && ['TH', 'TL'].includes(h.st);
      const cond = manual ? tlCond(h) : [], ok = cond.every((c) => c[1]), miss = cond.filter((c) => !c[1]).map((c) => c[0].charAt(0).toLowerCase() + c[0].slice(1));
      const docs = [].concat(h.neg ? h.neg.rounds.filter((r) => r[5]).map((r) => ['Biên bản thương thảo vòng ' + r[0], r[1]]) : [], h.no ? [['Hợp đồng ' + h.no + ' (bản chính thức)', h.sign]] : [],
        (h.dl || []).filter((d) => d[3]).map((d) => ['Biên bản bàn giao ' + d[0], d[3]]), (h.acc || []).map((a) => ['Biên bản nghiệm thu ' + a[0], a[2]]),
        (h.pays || []).map((p) => ['Hồ sơ thanh toán ' + p[0], p[8] || '-']), (h.docs || []).map((d) => [d[0] + ' ' + d[1], d[2]]), l && l.file ? [['Hồ sơ thanh lý ' + l.file[0], l.file[1]]] : []);
      const note = l ? '' : manual ? (ok ? 'Hợp đồng đủ điều kiện tạo yêu cầu thanh lý.' : `Chưa tạo được yêu cầu thanh lý — còn: ${esc(miss.join('; '))}.`)
        : !yc ? 'Hợp đồng không yêu cầu biên bản thanh lý — kết thúc sau khi nghiệm thu, thanh toán đủ các đợt.'
        : h.kindK === 'PO' ? 'HĐ PO không thanh lý riêng — thanh lý cùng HĐ khung.'
        : ['TT', 'KY'].includes(h.st) ? 'Thanh lý lập được sau khi hợp đồng đã ký và thực hiện xong.' : 'Hồ sơ thanh lý (MS23.04) tự lập khi biên bản nghiệm thu đã hoàn thiện nội dung, chưa cần ký xong.';
      return caseCard(h, 'MS23.04') + info(manual ? btn(ok) : '', note) + (l ? liqCard() : '')
        + `<p class="cap">Hồ sơ vòng đời hợp đồng (${docs.length} văn bản) xem ở tab <b>Tài liệu</b>.</p>`;
    };
    /* T75 B6: checklist hồ sơ của hệ thống cũ → card Danh sách tài liệu (S3 loại 4), thêm Số bản / Loại chứng từ. */
    /* [Kho comment 04/12 Nhi #510] tab Tài liệu = văn bản đầu ra của các hồ sơ của hợp đồng (MS22, MS23.01–.04, MS24) + tài liệu tải lên; cột Quy trình, bộ lọc Quy trình / Loại tài liệu / Từ khóa. */
    const tDoc = () => {
      const A0 = docRows(h).map((d) => d.concat([docSrc(d[0])])), f = DF[h.code] || (DF[h.code] = { src: null, type: null, kw: '' }), kw = f.kw.trim().toLowerCase();
      const R0 = A0.filter((d) => (!f.src || d[10] === f.src) && (!f.type || d[0] === f.type) && (!kw || `${d[0]} ${d[1] || ''} ${d[3] || ''} ${d[7] || ''}`.toLowerCase().includes(kw)));
      const uq = (i) => [...new Set(A0.map((d) => d[i]))].map((x) => ({ value: x, label: x }));
      const bar = `<div class="grid3 mb8">${k.field('Quy trình', vSelect({ id: 'hd-df-src-' + hdNum(h), value: f.src, placeholder: 'Tất cả', searchable: false, options: uq(10), onChange: (x) => { f.src = x; rerender(); } }))}
        ${k.field('Loại tài liệu', vSelect({ id: 'hd-df-type-' + hdNum(h), value: f.type, placeholder: 'Tất cả', options: uq(0), onChange: (x) => { f.type = x; rerender(); } }))}
        ${k.field('Từ khóa', `<input class="vctl" data-hd-df-kw="${esc(h.code)}" placeholder="Loại, số hiệu, nội dung, tên tệp" value="${esc(f.kw)}">`)}</div>`;
      return `<section class="vcard pad24" data-hd-docs><div class="vcard-h"><h3>Danh sách tài liệu</h3><div class="r">${!locked ? `<button type="button" class="vbtn secondary" data-hd-upload="${esc(h.code)}">${icon('upload')} Tải lên</button>` : ''}</div></div>${bar}
        ${k.table([['Quy trình', 220], ['Loại tài liệu', 220], ['Số hiệu văn bản', 190], ['Ngày', 110], ['Cơ quan ban hành / người ký', 280], ['Số tiền (VNĐ)', 150, 'r'], ['Số bản', 90, 'r'], ['Loại chứng từ', 190], ['Ngày sao CC/CT', 130], ['Tệp', 260], ['Ghi chú', 260]], R0,
          (d) => `<td>${k.clamp(d[10])}</td><td>${esc(d[0])}</td><td>${esc(d[1] || '-')}</td><td class="num">${d[2] ? esc(d[2]) : k.dash}</td><td>${k.clamp(d[3])}</td><td class="r num">${d[4] == null ? k.dash : vnd(d[4])}</td><td class="r num">${d[5]}</td><td>${esc(d[6])}</td>
            <td class="num">${d[8] ? esc(d[8]) : k.dash}</td><td>${d[7] ? `<a class="link-red" href="#" data-dl="${esc(d[7])}">${esc(d[7])}</a>` : badge('Chưa có tệp', 'warning')}</td><td>${d[9] ? k.clamp(d[9]) : k.dash}</td>`)}</section>`;
    };
    return `<div class="pg">
      ${head({ title: 'Xem chi tiết hợp đồng', back: 'hop-dong', lg: true, info })}${alerts}
      ${k.tabs('hd:' + h.code, TABS_OF(h.kindK), { info: () => tInfo() + sapCard(), hm: tHm, lo: tLo, tt: tTt, fw: tFw, bd: tBd, td: tTd, bg: tBg, nh: () => recvCard(h), pay: tPay, po: tPo, vb: tVb, tl: tTl, doc: tDoc })}</div>`;
  }
  /* 03/12 (người dùng): tab theo loại hợp đồng. HĐ Khung: Thương thảo & ký kết (MS22), Thanh lý (MS23.04), Danh sách HĐ PO; không có tab thực hiện (Lô hàng, Tiến độ,
     Bàn giao & nghiệm thu, Thanh toán). HĐ PO: các tab thực hiện (MS23, MS23.01–.03, MS24); Thương thảo & ký kết thay bằng Theo HĐ khung; không có Thanh lý. */
  const TABS_OF = (kind) => (kind === 'TTK' ? [['info', 'Thông tin chung'], ['hm', 'Hàng hóa'], ['tt', 'Thương thảo & ký kết'], ['bd', 'Bảo đảm & bảo hành'], ['po', 'Danh sách HĐ PO'], ['vb', 'Văn bản phát sinh'], ['tl', 'Thanh lý'], ['doc', 'Tài liệu']]
    : kind === 'PO' ? [['info', 'Thông tin chung'], ['hm', 'Hàng hóa'], ['lo', 'Lô hàng theo HĐ'], ['fw', 'Theo HĐ khung'], ['td', 'Tiến độ thực hiện'], ['bg', 'Bàn giao & nghiệm thu'], ['nh', 'Hàng hóa đã nhận'], ['pay', 'Thanh toán'], ['vb', 'Văn bản phát sinh'], ['doc', 'Tài liệu']]
    : [['info', 'Thông tin chung'], ['hm', 'Hàng hóa'], ['lo', 'Lô hàng theo HĐ'], ['tt', 'Thương thảo & ký kết'], ['bd', 'Bảo đảm & bảo hành'], ['td', 'Tiến độ thực hiện'],
      ['bg', 'Bàn giao & nghiệm thu'], ['nh', 'Hàng hóa đã nhận'], ['pay', 'Thanh toán'], ['vb', 'Văn bản phát sinh'], ['tl', 'Thanh lý'], ['doc', 'Tài liệu']]);
  /* [Kho comment 04/12 Nhi #502, #506–#509] Khởi tạo hồ sơ từ Chi tiết hợp đồng: bàn giao (MS23.02), nghiệm thu (MS23.03), thanh toán (MS24), văn bản phát sinh (MS23.01), thanh lý (MS23.04).
     Người dùng 04/12: bàn giao, nghiệm thu, thanh toán chạy song song (thanh toán / tạm ứng được ngay sau ký); thanh lý chỉ khi mọi đợt bàn giao, nghiệm thu, thanh toán đã xong.
     Thật: API tạo hồ sơ gửi message start quy trình theo mã hợp đồng (biến đợt / căn cứ), user task đầu vào Việc của tôi; trạng thái dòng đọc từ hồ sơ.
     GIẢ LẬP (D-48 — chỉ HĐ-2026-0052 chạy luồng): hợp đồng khác ghi hồ sơ U.add[mã].cs = { code, proc, ref, name, at, step } dừng ở bước đầu của quy trình. */
  const csStep = (proc) => { const t = ((window.BPMN_FLOWS || {})[proc] || {}).tasks || {}, k0 = Object.keys(t).sort((a, b) => a - b)[0]; return k0 ? t[k0].name : ''; };
  const csAll = (h, proc) => ((U.add[h.code] || {}).cs || []).filter((c) => !proc || c.proc === proc);
  const csRef = (h, proc, ref) => csAll(h, proc).find((c) => c.ref === ref) || null;
  function csNew(h, proc, ref, name, more) {
    const a = U.add[h.code] = U.add[h.code] || {}, P = D.hdProcesses[proc] || {}, n = csAll(h, proc).length + 1;
    const c = Object.assign({ code: `${P.prefix || 'HS-'}${hdNum(h)}-${String(n).padStart(2, '0')}`, proc, ref, name, at: Flow.dateOf(Flow.state.clock), step: csStep(proc) }, more || {});
    a.cs = (a.cs || []).concat([c]);
    persist();
    return c;
  }
  /* #502: trạng thái đợt bàn giao. Ngưỡng Sắp đến hạn 7 ngày = tham số hệ thống (như cảnh báo P-80). */
  const dlCase = (h, d) => csRef(h, 'MS23.02', d[0]);
  const dlState = (h, d) => (d[3] ? ['Đã bàn giao', 'success'] : dlCase(h, d) ? ['Đang bàn giao', 'info'] : dk(d[2]) < dk(TODAY) ? ['Quá hạn', 'error']
    : days(TODAY, d[2]) < 7 ? ['Sắp đến hạn', 'warning'] : ['Chưa bàn giao', 'default']);
  const bgPlanned = (h) => (h.dl || []).filter((d) => !d[3] && !dlCase(h, d));
  /* #506: đợt bàn giao đủ điều kiện nghiệm thu — tạm: từ Đang bàn giao trở đi, chưa có đợt nghiệm thu của đợt đó. */
  const ntPlanned = (h) => (h.dl || []).filter((d) => (d[3] || dlCase(h, d)) && !(h.acc || []).some((a) => a[1] === d[1]) && !csRef(h, 'MS23.03', d[0]));
  /* #507: đợt thanh toán dự kiến chưa có hồ sơ — không cần chờ nghiệm thu (tạm ứng lập ngay sau ký). */
  const payNext = (h) => planOf(h).rows.filter((p) => !(h.pays || []).some((x) => x[1] === p[0]));
  /* #509: điều kiện thanh lý — mọi đợt bàn giao, nghiệm thu, thanh toán đã xong (người dùng 04/12). */
  const tlCond = (h) => {
    const openCs = (proc) => csAll(h, proc).length > 0, dl = h.dl || [];
    return [['Mọi đợt bàn giao đã bàn giao xong', dl.every((d) => d[3]) && !dl.some((d) => dlCase(h, d) && !d[3])],
      ['Mọi đợt nghiệm thu đạt, đủ giá trị hợp đồng', accSum(h) >= h.value - 1e-9 && !openCs('MS23.03')],
      ['Đã thanh toán đủ các đợt, không còn hồ sơ thanh toán đang xử lý', remain(h) <= 1e-9 && (h.pays || []).every((p) => p[7] === 'PAID')],
      ['Không còn vi phạm, phạt chưa xử lý', !(h.penalty || []).some((p) => p[3] !== 'Đã khấu trừ')]];
  };
  /* Danh sách hồ sơ của hợp đồng (như card Danh sách hồ sơ của ĐXMS / KĐT): Tạo hồ sơ = start MS22, giao Phòng Hợp đồng (D-48: chỉ HĐ-2026-0052). */
  function caseCard(h, proc, title) {
    if (h.code !== RUN) return '';
    const k = K(), many = proc && D.hdProcesses[proc].many, c = many ? null : Flow.caseOf(D.hdCaseCode(h.code, proc || 'MS22')), pid = Flow.state.persona, canNew = (many ? !D.hdProcesses[proc].auto && ['TH', 'TL'].includes(h.st) : !proc && !c) && (pid === 'phd' || D.allAccess(pid));
    const rows = many ? casesOfP(h.code, proc) : c ? [c] : [];
    if (proc && !rows.length && !canNew) return '';
    return `<section class="vcard pad24" data-hd-cases><div class="vcard-h"><h3>${esc(title || 'Danh sách hồ sơ')}</h3>${canNew ? `<button type="button" class="vbtn primary" ${many ? `data-hd-newnt="${esc(proc)}"` : `data-hd-newcase="${esc(h.code)}"`}>${icon('add')} Tạo hồ sơ</button>` : ''}</div>
      ${k.table([['Mã hồ sơ', 170], ['Quy trình', 300], ['Trạng thái', 130, 'c'], ['Bước hiện tại', 320]], rows,
    (x) => `<td><a class="link" data-go="ho-so-hd/${esc(x.code)}">${esc(x.code)}</a></td><td>${esc(x.vars.process)} — ${esc(D.hdProcesses[x.vars.process].name)}</td><td class="c">${x.status === 'approved' ? badge('Hoàn thành', 'success') : badge('Đang xử lý', 'info')}</td>
          <td>${k.clamp(x.tokens.length ? [...new Set(x.tokens.map((t) => window.BPMN_FLOWS[x.vars.process].tasks[t.task].name))].join(', ') : x.vars.hold || x.vars.endText || D.hdProcesses[x.vars.process].end)}</td>`)}</section>`;
  }
  /* [Kho comment 04/12 Nhi #507] Tạo hồ sơ thanh toán theo đợt thanh toán dự kiến (kế hoạch thanh toán) → hồ sơ thanh toán (MS24). Thanh toán lập được bất cứ lúc nào sau ký
     (tạm ứng ngay khi hợp đồng ký xong — người dùng 04/12), không chờ nghiệm thu; Căn cứ nghiệm thu chọn khi đợt gắn với nghiệm thu (Backlog 491: lấy khối lượng đã nghiệm thu). */
  const payable = (h) => (h.acc || []).filter((a) => a[5] === 'Đạt' && !(h.pays || []).some((p) => p[2] === a[0]));
  function payDlg(code) {
    const h = hdOf(code), list = payNext(h), accs = payable(h), NONE = '-';
    let pick = list[0][0], acc = NONE;
    const calc = () => { const p = list.find((x) => x[0] === pick), adv = p[0] === 'Tạm ứng', advLeft = r2(advOf(h) - advBack(h)), ded = adv ? 0 : r2(Math.min(advLeft, p[3] * (advOf(h) / h.value || 0)));
      const pen = adv ? 0 : r2((h.penalty || []).filter((x) => x[3] !== 'Đã khấu trừ').reduce((s0, x) => s0 + x[1], 0));
      return { p, ded, pen }; };
    const body = () => { const c = calc(); return `<div class="tb-grid2">
        <div class="vfield"><div class="lr"><label>Đợt thanh toán</label><span class="req">*</span></div>${vSelect({ id: 'pay-dot', value: pick, searchable: false, options: list.map((p) => ({ value: p[0], label: p[0] })), onChange: (x) => { pick = x; m.el.querySelector('.vmodal-b').firstElementChild.outerHTML = body(); } })}</div>
        <div class="vfield"><div class="lr"><label>Căn cứ nghiệm thu</label></div>${vSelect({ id: 'pay-acc', value: acc, searchable: false, options: [{ value: NONE, label: 'Không áp dụng' }].concat(accs.map((a) => ({ value: a[0], label: `${a[0]} — ${a[1]} (${vndT(a[4])})` }))), onChange: (x) => { acc = x; } })}</div>
        <div class="vfield span2"><div class="lr"><label>Điều kiện thanh toán</label></div><input class="vctl" value="${esc(c.p[1])}" disabled></div>
        <div class="vfield"><div class="lr"><label>Giá trị đề nghị (VNĐ)</label></div><input class="vctl" value="${vnd(c.p[3])}" disabled></div>
        <div class="vfield"><div class="lr"><label>Khấu trừ tạm ứng</label></div><input class="vctl" value="${vnd(c.ded)}" disabled></div>
        <div class="vfield"><div class="lr"><label>Khấu trừ phạt</label></div><input class="vctl" value="${vnd(c.pen)}" disabled></div>
        <div class="vfield"><div class="lr"><label>Thanh toán ròng</label></div><input class="vctl" value="${vnd(r2(c.p[3] - c.ded - c.pen))}" disabled></div></div>`; };
    const m = vModal({ title: 'Tạo hồ sơ thanh toán', size: 'w780', body: body(), actions: '<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="pay-ok">Lưu</button>' });
    m.el.querySelector('#pay-ok').onclick = () => {
      const c = calc(), cs = csNew(h, 'MS24', c.p[0], c.p[0]), a = U.add[code] = U.add[code] || {};
      a.pays = (a.pays || []).concat([[cs.code, c.p[0], acc === NONE ? null : acc, c.p[3], c.ded, c.pen, 0, 'DRAFT', null]]);
      persist(); m.close();
      toast(`<b>Thành công</b><br>Tạo hồ sơ thanh toán thành công — hồ sơ ${esc(cs.code)}`);
      rerender();
    };
  }
  /* MS24: Tạo hồ sơ thanh toán = phát sinh đợt thanh toán, start một hồ sơ con (T25 B3). Đồng hồ hồ sơ bắt đầu từ ngày mốc điều kiện, chưa có mốc thì từ lúc ký. */
  function payCaseDlg(code) {
    const h = hdOf(code), list = nextPays(h);
    let pick = list[0].i;
    const body = () => { const p = list.find((x) => x.i === pick); return `<div class="tb-grid2">
        <div class="vfield"><div class="lr"><label>Đợt thanh toán</label><span class="req">*</span></div>${vSelect({ id: 'pay-dot', value: pick, options: list.map((x) => ({ value: x.i, label: x.name })), onChange: (x) => { pick = Number(x); m.el.querySelector('.vmodal-b').firstElementChild.outerHTML = body(); } })}</div>
        <div class="vfield"><div class="lr"><label>Điều kiện thanh toán</label></div><input class="vctl" value="${esc(p.cond)}" disabled></div>
        <div class="vfield"><div class="lr"><label>Giá trị đề nghị (VNĐ)</label></div><input class="vctl" value="${vnd(p.value)}" disabled></div>
        <div class="vfield"><div class="lr"><label>Khấu trừ tạm ứng</label></div><input class="vctl" value="${vnd(p.adv)}" disabled></div>
        <div class="vfield"><div class="lr"><label>Giữ lại bảo hành</label></div><input class="vctl" value="${vnd(p.hold)}" disabled></div>
        <div class="vfield"><div class="lr"><label>Thanh toán ròng</label></div><input class="vctl" value="${vnd(r2(p.value - p.adv - p.hold))}" disabled></div></div>`; };
    const m = vModal({ title: 'Tạo hồ sơ thanh toán', size: 'w780', body: body(), actions: '<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="pay-ok">Lưu</button>' });
    m.el.querySelector('#pay-ok').onclick = () => {
      const p = list.find((x) => x.i === pick), ms = p.need ? h.track.vars.track.ms.filter((x) => x.kind === p.need[0])[p.need[1]] : null;
      const cc = D.hdCaseCode(code, 'MS24', casesOf24(code).length + 1);
      m.close();
      Flow.startCase('MS24', { code: cc, parent: code, name: p.name, clock: Math.max(h.track.clock, ms ? Flow.clockOf(ms.actual) : 0), vars: { dot: p.i } });
      toast('<b>Thành công</b><br>Thêm mới hồ sơ thành công');
      location.hash = '#/task/' + Flow.caseOf(cc).tokens[0].id;
    };
  }
  /* [Kho comment 03/12 Nhi #479] Bổ sung đợt thanh toán (Phòng Hợp đồng): kế hoạch thanh toán là nội dung hợp đồng đã ký nên phải có căn cứ — phụ lục đã ký (MS23.01, BA 03/12)
     hoặc đợt có trong hợp đồng đã ký mà kế hoạch chưa nhập (sửa dữ liệu nhập thiếu). Tổng tỷ lệ vượt 100% chỉ khi căn cứ là phụ lục đã ký (phụ lục đổi giá trị / kế hoạch). Ghi Lịch sử tác động. */
  const PAY_BASE = ['Hợp đồng đã ký (đợt chưa nhập vào kế hoạch)', 'Phụ lục hợp đồng đã ký'];
  /* #502: Tạo yêu cầu bàn giao. HĐ-2026-0052 (chạy luồng): phát sự kiện nhà thầu thông báo giao hàng → MS23 bước 3 → bước 4 sinh hồ sơ MS23.02 (như cũ).
     Hợp đồng khác: chọn một đợt bàn giao dự kiến (Chưa bàn giao / Sắp đến hạn / Quá hạn), nhập thông tin đầu vào của bước 1 MS23.02 → khởi tạo hồ sơ bàn giao. */
  function bgNewDlg(code) {
    if (code === RUN) {
      if (!Flow.hdEvent(RUN, 3)) return;
      toast('<b>Thành công</b><br>Tạo yêu cầu bàn giao thành công');
      location.hash = '#/ho-so-hd/' + D.hdCaseCode(RUN, 'MS23');
      return;
    }
    const h = hdOf(code), list = bgPlanned(h);
    let pick = list[0][0];
    const fld = (id, label, ctl, req) => `<div class="vfield" id="bg-f-${id}"><div class="lr"><label>${label}</label>${req ? '<span class="req">*</span>' : ''}</div>${ctl}<p class="msg" hidden></p></div>`;
    const dOf = () => list.find((d) => d[0] === pick);
    const m = vModal({ title: 'Tạo yêu cầu bàn giao', size: 'w780', body: `
        <div class="tb-grid2">${fld('d', 'Đợt bàn giao dự kiến', vSelect({ id: 'bg-dot', value: pick, searchable: false, options: list.map((d) => ({ value: d[0], label: `${d[1]} — dự kiến ${d[2]} (${dlState(h, d)[0]})` })),
          onChange: (x) => { pick = x; const d = dOf(); m.el.querySelector('#bg-n').value = d[2]; m.el.querySelector('#bg-s').value = d[4] || ''; m.el.querySelector('#bg-h').value = d[5] || ''; } }), true)}
        ${fld('n', 'Ngày bàn giao dự kiến', window.UI.vDate('id="bg-n"', dOf()[2]), true)}
        ${fld('b', 'Người giao hàng', `<input class="vctl" id="bg-b" maxlength="200" placeholder="Nhập người giao hàng" value="${esc('Đại diện ' + nccName(h.ncc))}">`, true)}
        ${fld('s', 'Địa điểm giao hàng', `<input class="vctl" id="bg-s" maxlength="500" placeholder="Nhập địa điểm giao hàng" value="${esc(dOf()[4] || '')}">`, true)}</div>
        ${fld('h', 'Hàng hóa bàn giao', `<textarea class="vctl ta" id="bg-h" rows="2" maxlength="1000" placeholder="Nhập hàng hóa bàn giao">${esc(dOf()[5] || '')}</textarea>`)}
        ${fld('g', 'Ghi chú', '<textarea class="vctl ta" id="bg-g" rows="2" maxlength="1000" placeholder="Nhập ghi chú"></textarea>')}`,
      actions: '<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="bg-ok">Lưu</button>' });
    const $ = (id) => m.el.querySelector(id);
    const bad = (id, msg) => { const f = $('#bg-f-' + id); f.classList.toggle('invalid', !!msg); f.querySelector('.msg').hidden = !msg; f.querySelector('.msg').textContent = msg || ''; return !!msg; };
    $('#bg-ok').onclick = () => {
      const nd = $('#bg-n').value.trim(), by = $('#bg-b').value.trim(), site = $('#bg-s').value.trim();
      const e1 = bad('n', !nd ? 'Bạn cần nhập Ngày bàn giao dự kiến.' : !/^\d{2}\/\d{2}\/\d{4}$/.test(nd) ? 'Ngày không đúng định dạng DD/MM/YYYY.' : '');
      const e2 = bad('b', by ? '' : 'Bạn cần nhập Người giao hàng.'), e3 = bad('s', site ? '' : 'Bạn cần nhập Địa điểm giao hàng.');
      if (e1 || e2 || e3) return;
      const d = dOf(), c = csNew(h, 'MS23.02', d[0], 'Bàn giao ' + d[1].toLowerCase(), { plan: nd, by, site, goods: $('#bg-h').value.trim(), note: $('#bg-g').value.trim() });
      m.close();
      toast(`<b>Thành công</b><br>Tạo yêu cầu bàn giao thành công — hồ sơ ${esc(c.code)}`);
      rerender();
    };
  }
  /* #506: Tạo đợt nghiệm thu theo đợt bàn giao → hồ sơ nghiệm thu (MS23.03). Loại nghiệm thu theo mức nghiệm thu của hợp đồng (ntLoai). */
  function ntNewDlg(code) {
    const h = hdOf(code), list = ntPlanned(h), types = ntLoai(h);
    let pick = list[0][0], loai = types[0];
    const m = vModal({ title: 'Tạo đợt nghiệm thu', size: 'w780', body: `
        <div class="tb-grid2"><div class="vfield"><div class="lr"><label>Đợt bàn giao</label><span class="req">*</span></div>${vSelect({ id: 'nt-dot', value: pick, searchable: false,
          options: list.map((d) => ({ value: d[0], label: `${d[1]} — ${dlState(h, d)[0]}` })), onChange: (x) => { pick = x; } })}</div>
        <div class="vfield"><div class="lr"><label>Loại nghiệm thu</label><span class="req">*</span></div>${vSelect({ id: 'nt-loai', value: loai, searchable: false, options: types.map((x) => ({ value: x, label: NT_LB[x] })), onChange: (x) => { loai = x; } })}</div></div>
        <div class="vfield"><div class="lr"><label>Ghi chú</label></div><textarea class="vctl ta" id="nt-g" rows="2" maxlength="1000" placeholder="Nhập ghi chú"></textarea></div>`,
      actions: '<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="nt-ok">Lưu</button>' });
    m.el.querySelector('#nt-ok').onclick = () => {
      const d = list.find((x) => x[0] === pick), n = (h.acc || []).length + csAll(h, 'MS23.03').length + 1;
      const c = csNew(h, 'MS23.03', d[0], 'Nghiệm thu đợt ' + n, { loai, note: m.el.querySelector('#nt-g').value.trim() || null });
      m.close();
      toast(`<b>Thành công</b><br>Tạo đợt nghiệm thu thành công — hồ sơ ${esc(c.code)}`);
      rerender();
    };
  }
  /* #481 / #509: Tạo hồ sơ thanh lý — khởi tạo hồ sơ thanh lý (MS23.04); điều kiện = tlCond (người dùng 04/12: mọi đợt bàn giao, nghiệm thu, thanh toán đã xong).
     Hợp đồng vẫn Đang thực hiện tới khi biên bản thanh lý ký xong. */
  function tlNewDlg(code) {
    const h = hdOf(code), P = h.kindK === 'TTK' ? posOf(code) : null;
    const cond = P ? [['Mọi HĐ PO đã Hoàn thành / Hủy', true], ['Giá trị thực hiện các HĐ PO đã đối chiếu', true]]
      : tlCond(h).concat([['Nghĩa vụ bảo hành chuyển sang theo dõi riêng', true]]);
    /* #519 (10/12): Tạo yêu cầu thanh lý — hộp thoại hiện Điều kiện thanh lý của hợp đồng (#522) và kết quả hệ thống kiểm; Xác nhận = khởi tạo hồ sơ MS23.04, việc vào Việc của tôi. */
    const m = vModal({ title: 'Tạo yêu cầu thanh lý', size: 'w780', body: `<p>Tạo yêu cầu thanh lý cho hợp đồng <b>${esc(h.code)}</b> — ${esc(h.title)}?</p>
        <div class="ginfo c3 mb8">${K().kv('Điều kiện thanh lý theo hợp đồng', esc(tlDkOf(h)), 'span3')}</div>
        ${K().table([['Hệ thống kiểm', 520], ['Kết quả', 160, 'c']], cond, (c) => `<td>${esc(c[0])}</td><td class="c">${c[1] ? badge('Đã hoàn thành', 'success') : badge('Chưa hoàn thành', 'warning')}</td>`)}`,
      actions: '<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="tl-ok">Xác nhận</button>' });
    m.el.querySelector('#tl-ok').onclick = () => {
      const ad = U.add[code] = U.add[code] || {}, at = Flow.dateOf(Flow.state.clock);
      const cs = csNew(h, 'MS23.04', null, 'Thanh lý hợp đồng');
      ad.liq = { cond, file: [cs.code, at, 'Đang lập'], final: P ? r2(P.filter((x) => x.st === 'DONG').reduce((s0, x) => s0 + x.value, 0)) : h.value };
      ad.st = 'TL';
      persist(); m.close();
      toast(`<b>Thành công</b><br>Tạo yêu cầu thanh lý thành công — hồ sơ ${esc(cs.code)}`);
      rerender();
    };
  }
  function payAddDlg(code) {
    /* Tỷ lệ đã dùng: đợt sau trừ lại tạm ứng thì tạm ứng không cộng hai lần (HĐ-2026-0052: 10 + 40 + 60, đợt 1 trừ tạm ứng). */
    const h = hdOf(code), rows = planOf(h).rows, sum = (f) => rows.filter(f).reduce((s0, p) => s0 + Number(p[2] || 0), 0);
    const used = r2(sum(() => true) > 100 + 1e-9 ? sum((p) => p[0] !== 'Tạm ứng') : sum(() => true));
    let base = PAY_BASE[0];
    const fld = (id, label, ctl, msg) => `<div class="vfield" id="pa-f-${id}"><div class="lr"><label>${label}</label><span class="req">*</span></div>${ctl}<p class="msg" hidden>${msg}</p></div>`;
    const m = vModal({ title: 'Bổ sung đợt thanh toán', size: 'w780', body: `
        <div class="tb-grid2">${fld('n', 'Tên đợt thanh toán', '<input class="vctl" id="pa-n" maxlength="200" placeholder="Nhập tên đợt thanh toán">', 'Bạn cần nhập Tên đợt thanh toán.')}
        ${fld('r', 'Tỷ lệ (%)', '<input class="vctl" id="pa-r" type="number" min="0" max="100" step="0.01" placeholder="Nhập tỷ lệ">', '')}</div>
        ${fld('c', 'Điều kiện thanh toán', '<textarea class="vctl ta" id="pa-c" rows="2" maxlength="1000" placeholder="Nhập điều kiện thanh toán"></textarea>', 'Bạn cần nhập Điều kiện thanh toán.')}
        <div class="tb-grid2"><div class="vfield"><div class="lr"><label>Căn cứ</label><span class="req">*</span></div>${vSelect({ id: 'pa-b', value: base, searchable: false, options: PAY_BASE.map((x) => ({ value: x, label: x })), onChange: (x) => { base = x; } })}</div>
        <div class="vfield"><div class="lr"><label>Giá trị (VNĐ)</label></div><input class="vctl" id="pa-v" value="" disabled></div></div>
        <p class="tb-hint">Các đợt hiện có chiếm ${used}% giá trị hợp đồng ${vndT(h.value)}.</p>`,
      actions: '<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="pa-ok">Lưu</button>' });
    const $ = (id) => m.el.querySelector(id), rate = () => Number($('#pa-r').value);
    $('#pa-r').oninput = () => { $('#pa-v').value = $('#pa-r').value ? vnd(r2(h.value * rate() / 100)) : ''; };
    const bad = (id, msg) => { const f = $('#pa-f-' + id); f.classList.toggle('invalid', !!msg); f.querySelector('.msg').hidden = !msg; if (msg) f.querySelector('.msg').textContent = msg; return !!msg; };
    $('#pa-ok').onclick = () => {
      const n = $('#pa-n').value.trim(), c = $('#pa-c').value.trim(), r = rate();
      const e1 = bad('n', n ? '' : 'Bạn cần nhập Tên đợt thanh toán.'), e2 = bad('c', c ? '' : 'Bạn cần nhập Điều kiện thanh toán.');
      const e3 = bad('r', !$('#pa-r').value || !(r > 0) || r > 100 ? 'Bạn cần nhập Tỷ lệ lớn hơn 0 và không quá 100.' : used + r > 100 + 1e-9 && base !== PAY_BASE[1] ? `Tổng tỷ lệ các đợt ${r2(used + r)}% vượt 100% giá trị hợp đồng — cần căn cứ Phụ lục hợp đồng đã ký.` : '');
      if (e1 || e2 || e3) return;
      const a = U.add[code] = U.add[code] || {}, p = { name: n, cond: c, rate: r, value: r2(h.value * r / 100), base, at: Flow.dateOf(Flow.state.clock), by: (D.personas.find((x) => x.id === Flow.state.persona) || {}).name || '' };
      a.planAdd = (a.planAdd || []).concat([p]);
      if (code === RUN) D.hdPayPlan[RUN].push({ name: n, cond: c, rate: r, value: p.value, adv: 0, hold: 0, add: true });
      persist(); m.close();
      toast('<b>Thành công</b><br>Bổ sung đợt thanh toán thành công');
      rerender();
    };
  }
  /* [Kho comment 04/12 Nhi #508] Tạo văn bản phát sinh = màn soạn thông tin đầu vào (trường bước 1 eForm MS23.01: vbLoai, vbNoiDung) → khởi tạo hồ sơ MS23.01, việc vào Việc của tôi.
     Phụ lục: kiểm tra giá trị sau điều chỉnh không vượt giới hạn (Backlog 473). Bảng Văn bản phát sinh có Mã hồ sơ, Trạng thái để theo dõi. */
  function annexDlg(code) {
    const h = hdOf(code), T0 = D.hdVbTypes;
    let loai = T0[0];
    const m = vModal({ title: 'Tạo văn bản phát sinh', size: 'w780', body: `
        <div class="vfield"><div class="lr"><label>Loại văn bản</label><span class="req">*</span></div>${vSelect({ id: 'ax-loai', value: loai, searchable: false, options: T0.map((x) => ({ value: x, label: x })),
          onChange: (x) => { loai = x; m.el.querySelector('#ax-pl').hidden = x !== T0[0]; } })}</div>
        <div class="vfield" id="ax-f1"><div class="lr"><label>Nội dung / sự việc phát sinh</label><span class="req">*</span></div><textarea class="vctl ta" id="ax-c" rows="3" maxlength="1000" placeholder="Nhập nội dung / sự việc phát sinh"></textarea><p class="msg" hidden>Bạn cần nhập Nội dung / sự việc phát sinh.</p></div>
        <div id="ax-pl"><div class="tb-grid2"><div class="vfield" id="ax-f2"><div class="lr"><label>Giá trị điều chỉnh (VNĐ)</label></div><input class="vctl" id="ax-v" inputmode="decimal" value="0"><p class="msg" hidden></p></div>
        <div class="vfield"><div class="lr"><label>Gia hạn (ngày)</label></div><input class="vctl" id="ax-d" type="number" min="0" value="0"></div></div>
        <p class="tb-hint">Giá trị hiện tại ${vndT(h.value)} · giới hạn ${vndT(h.cap)} (giá gói thầu / nguồn).</p></div>`,
      actions: '<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="ax-ok">Lưu</button>' });
    m.el.querySelector('#ax-ok').onclick = () => {
      const pl = loai === T0[0], c = m.el.querySelector('#ax-c').value.trim(), v = pl ? vndIn(m.el.querySelector('#ax-v').value) || 0 : 0, d = pl ? Number(m.el.querySelector('#ax-d').value || 0) : 0;
      const f1 = m.el.querySelector('#ax-f1'), f2 = m.el.querySelector('#ax-f2');
      f1.classList.toggle('invalid', !c); f1.querySelector('.msg').hidden = !!c;
      const over = pl && h.value + v > h.cap + 1e-9;
      f2.classList.toggle('invalid', over); f2.querySelector('.msg').hidden = !over;
      f2.querySelector('.msg').textContent = `Giá trị hợp đồng sau điều chỉnh ${vndT(r2(h.value + v))} vượt giới hạn ${vndT(h.cap)}.`;
      if (!c || over) return;
      const cs = csNew(h, 'MS23.01', null, loai), a = U.add[code] = U.add[code] || {};
      a.docs = (a.docs || []).concat([[loai, '-', cs.at, c + (d ? `; gia hạn ${d} ngày` : ''), v || null, 'Đang xử lý', cs.code]]);
      persist(); m.close();
      toast(`<b>Thành công</b><br>Tạo văn bản phát sinh thành công — hồ sơ ${esc(cs.code)}`);
      rerender();
    };
  }
  /* #505: Xuất nhập khẩu sửa được (Phòng Hợp đồng) — trường của nhóm XNK (DX-18); lưu U.add[mã].xnk. */
  const XNK_F = [['tk', 'Số tờ khai hải quan'], ['tkDate', 'Ngày tờ khai hải quan', 'date'], ['hs', 'Mã hồ sơ hải quan'], ['tax', 'Thuế nhập khẩu (VNĐ)', 'money'], ['vat', 'Thuế VAT hàng nhập khẩu (VNĐ)', 'money'],
    ['fx', 'Tỉ giá của tờ khai hải quan'], ['qd', 'Số QĐ phê duyệt hợp đồng'], ['qdDate', 'Ngày QĐ phê duyệt hợp đồng', 'date'], ['gp', 'Giấy phép nhập khẩu'], ['anqp', 'Giấy xác nhận hàng ANQP'],
    ['euc', 'Giấy chứng nhận người sử dụng cuối cùng'], ['eucDate', 'Ngày giấy chứng nhận', 'date']];
  function xnkDlg(code) {
    const h = hdOf(code), x = xnkOf(h) || {};
    const val = (f) => (f[2] === 'money' ? (x[f[0]] == null ? '' : vnd(x[f[0]])) : x[f[0]] || '');
    const m = vModal({ title: 'Cập nhật xuất nhập khẩu', size: 'w780', body: `<div class="tb-grid2">${XNK_F.map((f) => `<div class="vfield"><div class="lr"><label>${f[1]}</label></div>${f[2] === 'date' ? window.UI.vDate(`id="xk-${f[0]}"`, val(f))
        : `<input class="vctl" id="xk-${f[0]}" maxlength="200" ${f[2] === 'money' ? 'inputmode="decimal"' : ''} placeholder="Nhập ${f[1].replace(/ \(VNĐ\)$/, '').toLowerCase()}" value="${esc(val(f))}">`}</div>`).join('')}</div>`,
      actions: '<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="xk-ok">Lưu</button>' });
    m.el.querySelector('#xk-ok').onclick = () => {
      const o = Object.assign({}, x);
      XNK_F.forEach((f) => { const v = m.el.querySelector('#xk-' + f[0]).value.trim(); o[f[0]] = f[2] === 'money' ? (v === '' ? null : vndIn(v)) : v; });
      if (!o.file) o.file = `XNK-${hdNum(h)}.pdf`;
      const a = U.add[code] = U.add[code] || {};
      a.xnk = o; persist(); m.close();
      toast('<b>Thành công</b><br>Cập nhật thành công');
      rerender();
    };
  }
  /* T108 L3: Sửa thông tin (dialog như Thêm phụ lục) — bắt buộc lý do; không có thay đổi thì báo lỗi; lưu ghi Lịch sử tác động. */
  function editDlg(code) {
    const h = hdOf(code), st = staffOf(h), cur = { title: h.title, goods: goodsOf(h), payer: st.payer, focal: st.focal, kcs: st.kcs, note: st.note || '' }, v = Object.assign({}, cur);
    /* T108 L2: Yêu cầu biên bản thanh lý (AI trích ở MS23) sửa được tới khi MS23.03 chốt phương án ký — ghi qua setTlYc, có Lịch sử tác động. */
    const tlOn = tlYcEditable(code), tl0 = tlYcOf(h) ? 'CO' : 'KHONG'; let tl = tl0;
    const inp = (f, req) => `<div class="vfield" id="ed-f-${f}"><div class="lr"><label>${editLb(f)}</label>${req ? '<span class="req">*</span>' : ''}</div><input class="vctl" id="ed-${f}" maxlength="500" value="${esc(cur[f])}"><p class="msg" hidden>Bạn cần nhập ${editLb(f)}.</p></div>`;
    const m = vModal({ title: 'Sửa thông tin hợp đồng', size: 'w780', body: `
        <p class="tb-hint">Sửa thông tin quản lý nhập sai. Giá trị, tiến độ, hạng mục và điều khoản của hợp đồng đã ký chỉ thay đổi bằng phụ lục hợp đồng (tab Văn bản phát sinh).</p>
        ${inp('title', true)}
        <div class="tb-grid2"><div class="vfield"><div class="lr"><label>Hàng hóa</label><span class="req">*</span></div>${vSelect({ id: 'ed-goods', value: cur.goods, searchable: false, options: GOODS_K.map((x) => ({ value: x, label: x })), onChange: (x) => { v.goods = x; } })}</div>
        <div class="vfield"><div class="lr"><label>Người chuyển tiền</label><span class="req">*</span></div>${vSelect({ id: 'ed-payer', value: cur.payer, searchable: false, options: [...new Set(PAYERS.concat(cur.payer))].map((x) => ({ value: x, label: x })), onChange: (x) => { v.payer = x; } })}</div>
        ${inp('focal', true)}${inp('kcs', true)}</div>
        <div class="vfield"><div class="lr"><label>Ghi chú</label></div><textarea class="vctl ta" id="ed-note" rows="2" maxlength="1000">${esc(cur.note)}</textarea></div>
        ${tlOn ? `<div class="vfield"><div class="lr"><label>Yêu cầu biên bản thanh lý</label><span class="req">*</span></div>${vSelect({ id: 'ed-tl', value: tl0, searchable: false, options: [{ value: 'CO', label: 'Có' }, { value: 'KHONG', label: 'Không' }], onChange: (x) => { tl = x; } })}</div>` : ''}
        <div class="vfield" id="ed-f-why"><div class="lr"><label>Lý do sửa</label><span class="req">*</span></div><textarea class="vctl ta" id="ed-why" rows="2" maxlength="1000" placeholder="Nhập lý do sửa"></textarea><p class="msg" hidden>Bạn cần nhập Lý do sửa.</p></div>
        <p class="msg err" id="ed-none" hidden>Chưa có thông tin nào thay đổi.</p>`,
      actions: '<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="ed-ok">Lưu</button>' });
    m.el.querySelector('#ed-ok').onclick = () => {
      ['title', 'focal', 'kcs', 'note'].forEach((f) => { v[f] = m.el.querySelector('#ed-' + f).value.trim(); });
      const why = m.el.querySelector('#ed-why').value.trim();
      let bad = false;
      ['title', 'focal', 'kcs'].forEach((f) => { const el = m.el.querySelector('#ed-f-' + f); el.classList.toggle('invalid', !v[f]); el.querySelector('.msg').hidden = !!v[f]; bad = bad || !v[f]; });
      const fw = m.el.querySelector('#ed-f-why'); fw.classList.toggle('invalid', !why); fw.querySelector('.msg').hidden = !!why;
      const ch = EDIT_F.map(([f]) => [f, cur[f], v[f]]).filter((c) => (c[1] || '') !== (c[2] || ''));
      const tlCh = tlOn && tl !== tl0;
      m.el.querySelector('#ed-none').hidden = !!ch.length || tlCh || bad;
      if (bad || !why || (!ch.length && !tlCh)) return;
      const by = (D.personas.find((x) => x.id === Flow.state.persona) || {}).name || '';
      if (tlCh) setTlYc(code, tl === 'CO', by);
      if (ch.length) { U.edit = U.edit || {}; U.edit[code] = editsOf(code).concat([{ at: Flow.dateOf(Flow.state.clock), by, ch, why }]); }
      persist(); m.close();
      toast('<b>Thành công</b><br>Cập nhật thông tin hợp đồng thành công');
      rerender();
    };
  }
  /* Nhập hợp đồng (vht-import-dialog 2 bước, như Nhập biểu mẫu). */
  /* T75: bảng chuyển đổi khi nhập hợp đồng từ hệ thống cũ (HT-HD-IMG2 6511, 6539, 6542). */
  const IMP_MAP = [['Trạng thái', 'Soạn Hợp đồng; Trình ký; Đôn đốc giao hàng; Nghiệm thu; Thanh lý; Hoàn thành; Hủy hợp đồng', 'Giữ nguyên'],
    ['Loại hợp đồng', 'Trọn gói; Theo đơn giá cố định; Theo đơn giá điều chỉnh; Theo thời gian; Theo chi phí cộng phí; Theo kết quả đầu ra; Theo tỉ lệ phần trăm; Hỗn hợp', 'Giữ nguyên (8 loại QC-12869 Điều 43)'],
    ['Loại hợp đồng', 'Trọn gói và Theo đơn giá cố định; Trọn gói và Theo đơn giá điều chỉnh; Theo đơn giá cố định và Theo đơn giá điều chỉnh', 'Hỗn hợp'],
    ['Loại hợp đồng', 'Thỏa thuận khung', 'Nhập vào Thỏa thuận khung (SCR-87)'], ['Phân loại HĐ', 'HĐ Thường', 'Hợp đồng'], ['Phân loại HĐ', 'HĐ Khung', 'Thỏa thuận khung'], ['Phân loại HĐ', 'HĐ PO', 'Đơn hàng của thỏa thuận khung']];
  /* T75: Lịch sử tác động (Xem Logs của hệ thống cũ) — audit log của hợp đồng và hồ sơ con. */
  function logDlg(code) {
    const h = hdOf(code), k = K();
    vModal({ title: 'Lịch sử tác động — ' + h.code, size: 'lg', body: k.table([['Ngày', 120], ['Người thực hiện', 200], ['Nội dung', 520]], logOf(h),
      (r) => `<td class="num">${esc(r[0])}</td><td>${esc(r[1])}</td><td>${k.clamp(r[2])}</td>`), actions: '<button class="vbtn secondary" data-close>Đóng</button>' });
  }
  function importDlg() {
    const rows = [['HĐ-2024-0233', 'Hợp đồng thuê kênh truyền dẫn phòng lab', 'NCC-000012', 1.8, ''], ['HĐ-2025-0055', 'Hợp đồng cung cấp tủ rack, PDU phòng máy chủ', 'NCC-000001', 2.6, ''],
      ['HĐ-2025-0187', 'Hợp đồng cung cấp máy phân tích phổ và máy phân tích mạng vector', 'NCC-000008', 45.6, 'Mã hợp đồng HĐ-2025-0187 đã tồn tại.']];
    const m = vModal({ title: 'Kết quả nhập dữ liệu', size: 'xl', body: `<div class="imp-res"><div class="imp-top"><span class="imp-sum">2/3 hợp đồng hợp lệ · tệp hop-dong-da-ky-2024-2025.xlsx</span></div>
        <div class="vtable-vp"><table class="vtable cat"><thead><tr><th class="ord">STT</th><th class="c" style="min-width:110px">Kết quả</th><th style="min-width:220px">Nội dung lỗi</th><th style="min-width:140px">Mã hợp đồng</th><th style="min-width:300px">Tên hợp đồng</th><th style="min-width:240px">Nhà thầu</th><th class="r" style="min-width:140px">Giá trị (VNĐ)</th></tr></thead>
        <tbody>${rows.map((r, i) => `<tr><td class="ord">${i + 1}</td><td class="c">${r[4] ? badge('Lỗi', 'error') : badge('Hợp lệ', 'success')}</td><td>${r[4] ? `<span class="imp-err">${esc(r[4])}</span>` : K().dash}</td><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(nccName(r[2]))}</td><td class="r num">${vnd(r[3])}</td></tr>`).join('')}</tbody></table></div>
        <h4 style="margin:16px 0 8px">Quy tắc chuyển đổi dữ liệu hệ thống cũ</h4>
        ${K().table([['Trường', 160], ['Giá trị hệ thống cũ', 340], ['Giá trị hệ thống mới', 300]], IMP_MAP, (m) => `<td>${esc(m[0])}</td><td>${esc(m[1])}</td><td>${esc(m[2])}</td>`)}</div>`,
      actions: '<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="imp-ok">Xác nhận nhập</button>' });
    m.el.querySelector('#imp-ok').onclick = () => {
      rows.filter((r) => !r[4] && !hdOf(r[0])).forEach((r) => U.hd.push({ code: r[0], src: 'IMPORT', pkgText: '-', khText: '-', originText: '-', title: r[1], ncc: r[2], type: 'TRON_GOI', form: 'CGTT', value: r[3], cap: r[3], cur: 'VND', vat: 10,
        unit: 'Trung tâm Phần mềm', owner: persona(Flow.state.persona).name, st: 'DONG', esign: false, no: r[0].replace('HĐ-', '') + '/HĐ-VHT', sign: '15/03/2025', eff: '15/03/2025', end: '15/12/2025', created: Flow.dateOf(Flow.state.clock), updated: Flow.dateOf(Flow.state.clock),
        exec: '9 tháng', items: [[r[1].replace(/^Hợp đồng /, ''), 'Gói', 1, r[3]]], ms: [], dl: [], acc: [], plan: [], pays: [], docs: [], liq: { cond: [['Đã thanh lý trước khi nhập hệ thống', true]], file: ['-', '-', 'Nhập từ dữ liệu cũ'], final: r[3], closed: '15/12/2025' } }));
      persist(); m.close();
      toast('<b>Thành công</b><br>Nhập hợp đồng thành công (2 hợp đồng)');
      rerender();
    };
  }

  /* ---------- SCR-87 Thỏa thuận khung & đơn hàng ---------- */
  /* P-81 (giả lập): đơn hàng tạo trên prototype lưu ở U.ord[mã khung], trạng thái đã chuyển ở U.ordSt[mã đơn]. */
  const ORD_ST = ['Chờ nhà thầu xác nhận', 'Đang giao', 'Đã giao đủ', 'Đã thanh toán'];
  /* 03/12 (người dùng): HĐ Khung là một hợp đồng (Danh sách hợp đồng, Loại = HĐ Khung) chạy MS22 + MS23.04; SCR-87 là danh sách lọc sẵn các HĐ khung, mở Chi tiết hợp đồng.
     Thỏa thuận khung = HĐ Khung (hf: hợp đồng gốc) + mẫu FW / U.fw (nhập từ hệ thống cũ, xem ở SCR-87). */
  const fwOfH = (h) => ({ code: h.code, title: h.title, ncc: h.ncc, value: h.value, from: h.eff || h.signD || h.created, to: h.fwTo || h.end || addYears(h.eff || h.created, 2), unit: h.unit,
    basis: h.basis || `KQLCNT ${h.pkgText || h.pkg || ''}`.trim(), orders: h.orders || [], hd: h });
  const fwAll = () => (U.fw || []).concat(all().filter((h) => h.kindK === 'TTK').map(fwOfH));
  /* Hạng mục của HĐ khung (danh mục, giá trị khung theo dòng) — HĐ PO chọn hạng mục ở đây; khoá dòng = mã HĐ khung#thứ tự. */
  const fwLines = (h) => (h.hm || []).map((r, i) => ({ key: h.code + '#' + i, name: r.name, pkg: r.pkg || null, full: Number(r.value) || 0 }));
  /* HĐ PO của một HĐ khung (03/12): PO phản ánh về khung — đã gọi, còn lại, trạng thái, giao hàng, nghiệm thu, thanh toán. */
  const posOf = (fc) => all().filter((h) => h.kindK === 'PO' && h.fw === fc);
  /* Đơn hàng của thỏa thuận khung = đơn hàng cũ (mẫu / U.ord) + HĐ PO gắn khung (trạng thái theo hợp đồng, #185). */
  const ordersOf = (f) => f.orders.concat(((U.ord || {})[f.code] || []).filter((o) => !/^HĐ-/.test(o[0])))
    .map((o) => (U.ordSt && U.ordSt[o[0]] ? o.slice(0, 4).concat([U.ordSt[o[0]]]) : o))
    .concat(posOf(f.code).map((h) => [h.code, h.created, h.title, h.value, HD_ST[stOf(h)][0]]));
  const ordBadge = (st) => badge(st, /Đã|Hoàn thành/.test(st) ? 'success' : /Chờ|Hủy/.test(st) ? 'warning' : 'info');
  const called = (f) => r2(ordersOf(f).reduce((s0, o) => s0 + o[3], 0));
  /* HĐ khung chưa ký (Soạn / Trình ký) chưa hiệu lực; đã thanh lý / hủy thì hết hiệu lực — không gọi PO được. */
  const fwSt = (f) => (f.hd && ['TT', 'KY'].includes(f.hd.st) ? ['Chưa hiệu lực', 'default'] : f.hd && f.hd.st !== 'TH' ? ['Hết hiệu lực', 'default']
    : dk(f.to) < dk(TODAY) ? ['Hết hạn', 'default'] : days(TODAY, f.to) <= warnDays('fw') ? [`Sắp hết hạn (${days(TODAY, f.to)} ngày)`, 'warning'] : ['Đang hiệu lực', 'success']);
  function fwList() {
    // Theo: task-management (danh sách đối tượng cha)
    const k = K();
    return k.listPage({
      id: 'ttk', title: 'Danh sách HĐ khung', ph: 'Tìm kiếm theo mã, tên HĐ khung, nhà thầu',
      /* [Kho comment 04/12 Nhi #511] như Danh sách hợp đồng: Trạng thái theo 5 trạng thái hợp đồng (#501), tình trạng khung chuyển sang cột Hiệu lực; lọc Trạng thái, Loại hàng hóa (#497, #500). */
      rows: () => fwAll().map((f) => Object.assign({}, f, { nccN: nccName(f.ncc), stD: f.hd ? stOf(f.hd) : 'TH', goodsK: f.hd ? goodsOf(f.hd) : null })), kwText: (f) => `${f.code} ${f.title} ${f.nccN}`,
      empty: () => ({ code: '', title: '', ncc: null, st: [], hh: null }),
      match: (f, x) => k.has(x.code, f.code) && k.has(x.title, f.title) && (!x.ncc || f.ncc === x.ncc) && k.inSet(x.st, f.stD) && (!x.hh || f.goodsK === x.hh),
      adv: (txt, sel) => `${txt('code', 'Mã HĐ khung')}${txt('title', 'Tên HĐ khung')}${sel('ncc', 'Đối tác', { options: fwAll().map((f) => ({ value: f.ncc, label: nccName(f.ncc) })) })}
        ${sel('st', 'Trạng thái', { multi: true, searchable: false, options: HD_ST5.map((value) => ({ value, label: HD_ST[value][0] })) })}${sel('hh', 'Loại hàng hóa', { searchable: false, options: GOODS_K.map((x) => ({ value: x, label: x })) })}`,
      cols: [['Trạng thái', 170, 'c'], ['Hiệu lực', 150, 'c'], ['Mã HĐ khung', 160], ['Tên HĐ khung', 320], ['Đối tác', 240], ['Giá trị khung (VNĐ)', 160, 'r'], ['Giá trị PO đã ký (VNĐ)', 170, 'r'], ['Giá trị còn lại (VNĐ)', 160, 'r'], ['Thời hạn', 200]],
      href: (f) => (f.hd ? 'hop-dong/' : 'thoa-thuan-khung/') + encodeURIComponent(f.code),
      cell: (f) => `<td class="c">${badge(...HD_ST[f.stD])}</td><td class="c">${badge(...fwSt(f))}</td><td><a class="link" data-go="${f.hd ? 'hop-dong' : 'thoa-thuan-khung'}/${encodeURIComponent(f.code)}">${esc(f.code)}</a></td><td>${k.clamp(f.title)}</td><td>${k.clamp(f.nccN)}</td>
        <td class="r num">${m3(f.value)}</td><td class="r num">${m3(called(f))}</td><td class="r num">${m3(r2(f.value - called(f)))}</td><td class="num">${esc(f.from)} – ${esc(f.to)}</td>`,
      info: {
        scr: 'SCR-87', name: 'HĐ khung & HĐ PO', uc: 'Backlog W1_T10 › Thỏa thuận khung & Đơn hàng (dòng 465–469)',
        notes: ['Khuôn task-management. Thỏa thuận khung hình thành từ KQLCNT (Quy chế cho phép); đơn hàng là các lần gọi hàng trong phạm vi khung. BE chặn đơn hàng làm tổng giá trị đã gọi vượt giá trị khung.',
          '<b>03/12 (người dùng):</b> HĐ Khung là hợp đồng (Danh sách hợp đồng, Loại hợp đồng HĐ Khung) — danh sách này lọc sẵn các HĐ khung, bấm mở <b>Chi tiết hợp đồng</b> (một bản ghi); tình trạng Chưa hiệu lực khi chưa ký. Đơn hàng của khung = các <b>HĐ PO</b> gắn khung. <b>Sau T108 L6:</b> thỏa thuận khung TTK-… nhập từ hệ thống cũ cũng là HĐ Khung (mã cũ giữ nguyên, có trong Danh sách hợp đồng, mở Chi tiết hợp đồng); đơn hàng ĐH-… cũ ở tab Danh sách HĐ PO, chỉ xem. Lĩnh vực của khung cũ suy từ nội dung (dịch vụ → mẫu 4, hàng hóa → mẫu 2) — thật: lấy từ dữ liệu chuyển đổi.',
          `Cảnh báo sắp hết hạn trong ${warnDays('fw')} ngày (tham số hệ thống — giả lập P-80).`,
          '<b>P-81 (người dùng 03/12, T108 L6):</b> đơn hàng = <b>HĐ PO</b> — hợp đồng gắn HĐ khung, chạy thực hiện (MS23, giao hàng MS23.02, nghiệm thu MS23.03) và thanh toán (MS24); không còn luồng đơn hàng 4 bước. Đơn hàng ĐH-… của thỏa thuận khung TTK-… (hệ thống cũ) chuyển thành <b>HĐ PO</b> của HĐ khung khi nhập dữ liệu (#483, người dùng duyệt 04/12): mã giữ nguyên, mở Chi tiết hợp đồng; trạng thái theo bảng chuyển đổi — GIẢ LẬP P-HD-16.'],
        q: ['P-81', 'P-HD-16'], src: 'task-management/task-management.component · /task-management',
      },
    });
  }
  function fwDetail(code) {
    const k = K(), f = fwAll().find((x) => x.code === code);
    if (f && f.hd) return hdDetail(code); // HĐ Khung: một bản ghi — Chi tiết hợp đồng
    if (!f) return `<div class="pg">${head({ title: 'Xem chi tiết thỏa thuận khung', back: 'thoa-thuan-khung', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy thỏa thuận khung.')}</div>`;
    const c = called(f), left = r2(f.value - c);
    const info = { scr: 'SCR-87', name: 'Chi tiết thỏa thuận khung', uc: 'Backlog W1_T10 › Thỏa thuận khung & Đơn hàng (dòng 465–469)',
      notes: ['Khuôn task-create (detail). Bấm mã đơn hàng mở hộp thoại chi tiết (vht-modal). Giá trị đã gọi = tổng đơn hàng; còn lại = giá trị khung − đã gọi.',
        '<b>Review 01/12 (hienvd #297, #298):</b> bỏ nút <b>Thêm đơn hàng</b> — đơn hàng sinh từ nhà cung cấp của gói thầu tương ứng (nhà thầu trúng thầu của gói thầu ở Căn cứ gửi đơn hàng, hệ thống nhận và gắn vào thỏa thuận khung; BE vẫn chặn tổng đã gọi vượt giá trị khung). Kênh nhận (cổng nhà cung cấp / tích hợp) chưa có trong tài liệu — GIẢ LẬP P-81. Hộp thoại Chi tiết đơn hàng thêm bảng <b>Hàng hoá</b> (Part number, ĐVT, Số lượng, Đơn giá, Thành tiền; tổng = giá trị đơn hàng).'],
      q: ['P-81'], src: 'task-management/components/task-create (mode detail)' };
    return `<div class="pg">${head({ title: 'Xem chi tiết thỏa thuận khung', back: 'thoa-thuan-khung', lg: true, info })}
      ${k.card('Thông tin chung', `<div class="ginfo c3">${k.kv('Mã thỏa thuận khung', esc(f.code))}${k.kv('Tên thỏa thuận khung', esc(f.title), 'span2')}${k.kv('Đối tác', esc(nccName(f.ncc)))}${k.kv('Căn cứ', esc(f.basis), 'span2')}
        ${k.kv('Hiệu lực từ', esc(f.from))}${k.kv('Hiệu lực đến', esc(f.to))}${k.kv('Tình trạng', badge(...fwSt(f)))}${k.kv('Đơn vị quản lý', esc(f.unit))}</div>`)}
      ${k.card('Giá trị thỏa thuận khung', `<div class="ginfo c3">${k.kv('Giá trị khung', vndT(f.value))}${k.kv('Đã gọi (tổng đơn hàng)', vnd(c) + ' VNĐ (' + Math.round(c / f.value * 100) + '%)')}${k.kv('Còn lại', vndT(left))}</div>
        <div class="hd-bar" role="img" aria-label="Đã gọi ${Math.round(c / f.value * 100)}%"><span style="width:${Math.round(c / f.value * 100)}%"></span></div>`)}
      ${f.ms22Wait ? k.emptyCard('Danh sách hồ sơ', MS22_WAIT) : ''}
      ${'' /* [Kho comment 01/12 hienvd #297] bỏ nút Thêm đơn hàng (trước: data-fw-new khi còn hiệu lực) — đơn hàng sinh từ nhà cung cấp của gói thầu. orderNewDlg giữ trong mã. */}
      ${k.card('Danh sách đơn hàng', `<p class="cap mb8">Đơn hàng do ${esc(nccName(f.ncc))} — nhà cung cấp của gói thầu ${esc((/GT-\d{4}-\d{4}/.exec(f.basis) || [''])[0])} gửi.</p>${k.table([['Mã đơn hàng', 170], ['Ngày đặt', 120], ['Nội dung', 380], ['Giá trị (VNĐ)', 150, 'r'], ['Trạng thái', 200, 'c']], ordersOf(f),
        (o) => `<td>${/^HĐ-/.test(o[0]) ? `<a class="link" data-go="hop-dong/${encodeURIComponent(o[0])}">${esc(o[0])}</a>` : `<a class="link" href="#" data-fw-order="${esc(f.code)}|${esc(o[0])}">${esc(o[0])}</a>`}</td><td class="num">${esc(o[1])}</td><td>${k.clamp(o[2])}</td><td class="r num">${vnd(o[3])}</td><td class="c">${ordBadge(o[4])}</td>`)}`, `${ordersOf(f).length} đơn hàng`)}</div>`;
  }
  function orderDlg(fc, oc) {
    const f = fwAll().find((x) => x.code === fc), o = ordersOf(f).find((x) => x[0] === oc), k = K();
    /* T108 L6 (03/12): đơn hàng mới = HĐ PO (giao hàng MS23.02, thanh toán MS24); đơn hàng ĐH-… là dữ liệu nhập từ hệ thống cũ — chỉ xem, không chuyển trạng thái tay. */
    const i = ORD_ST.indexOf(o[4]), next = null;
    const steps = `<ol class="ord-steps">${ORD_ST.map((st, j) => `<li class="${i < 0 || j <= i ? 'done' : ''}${j === i ? ' cur' : ''}">${esc(st)}</li>`).join('')}</ol>`;
    /* [Kho comment 01/12 hienvd #298] thêm bảng Hàng hoá của đơn hàng; hộp thoại rộng 980px cho bảng. */
    const items = ordItems(o);
    const goods = `<h4 class="mt16 mb8">Hàng hoá</h4>${k.table([['Ký mã hiệu / Part number', 190], ['Hàng hoá / dịch vụ', 260], ['ĐVT', 70], ['Số lượng', 90, 'r'], ['Đơn giá (VNĐ)', 130, 'r'], ['Thành tiền (VNĐ)', 140, 'r']], items,
      (r) => `<td>${r.pn ? esc(r.pn) : k.dash}</td><td>${k.clamp(r.name)}</td><td>${esc(r.uom)}</td><td class="r num">${Number(r.qty).toLocaleString('vi-VN')}</td><td class="r num">${vnd(r.price)}</td><td class="r num">${vnd(r.value)}</td>`)}
      <div class="r mt8"><b>Tổng cộng: ${vndT(items.reduce((s, r) => s + r.value, 0))}</b></div>`;
    const m = vModal({ title: 'Chi tiết đơn hàng ' + o[0], size: 'docv', body: `${steps}<div class="ginfo c3">${k.kv('Thỏa thuận khung', esc(f.code))}${k.kv('Đối tác', esc(nccName(f.ncc)))}${k.kv('Ngày đặt', esc(o[1]))}${k.kv('Giá trị', vndT(o[3]))}
      ${k.kv('Trạng thái', ordBadge(o[4]))}${k.kv('Địa điểm giao', esc(f.unit))}${k.kv('Nội dung', esc(o[2]), 'span3')}</div>${goods}
      <p class="tb-hint">Đơn hàng nhập từ hệ thống cũ, chỉ xem. Đơn hàng mới lập dưới dạng HĐ PO của hợp đồng khung — giao hàng, nghiệm thu, thanh toán theo hợp đồng.</p>`,
      actions: `<button class="vbtn secondary" data-close>Đóng</button>${next ? `<button class="vbtn primary" id="ord-next">Chuyển: ${esc(next)}</button>` : ''}` });
    const b = m.el.querySelector('#ord-next');
    if (b) b.onclick = () => {
      U.ordSt = U.ordSt || {}; U.ordSt[o[0]] = next; persist(); m.close();
      toast(`<b>Thành công</b><br>Đơn hàng ${esc(o[0])} chuyển sang ${esc(next)}`);
      rerender();
    };
  }
  /* Thêm đơn hàng (P-81 giả lập): BE chặn tổng giá trị đã gọi vượt giá trị khung. */
  function orderNewDlg(fc) {
    const f = fwAll().find((x) => x.code === fc), left = r2(f.value - called(f));
    const m = vModal({ title: 'Thêm đơn hàng', size: 'w580', body: `
        <div class="vfield" id="od-f1"><div class="lr"><label>Nội dung đơn hàng</label><span class="req">*</span></div><textarea class="vctl ta" id="od-c" rows="3" maxlength="1000" placeholder="Nhập hàng hoá / dịch vụ gọi"></textarea><p class="msg" hidden>Bạn cần nhập Nội dung đơn hàng.</p></div>
        <div class="vfield" id="od-f2"><div class="lr"><label>Giá trị đơn hàng (VNĐ)</label><span class="req">*</span></div><input class="vctl" id="od-v" inputmode="decimal" placeholder="Nhập giá trị (VNĐ)"><p class="msg" hidden></p></div>
        <p class="tb-hint">Giá trị còn lại của thỏa thuận khung: ${vndT(left)}.</p>`,
      actions: '<button class="vbtn secondary" data-close>Hủy</button><button class="vbtn primary" id="od-ok">Lưu</button>' });
    m.el.querySelector('#od-ok').onclick = () => {
      const c = m.el.querySelector('#od-c').value.trim(), v = vndIn(m.el.querySelector('#od-v').value) || 0;
      const f1 = m.el.querySelector('#od-f1'), f2 = m.el.querySelector('#od-f2');
      f1.classList.toggle('invalid', !c); f1.querySelector('.msg').hidden = !!c;
      const e2 = !(v > 0) ? 'Bạn cần nhập Giá trị đơn hàng.' : v > left + 1e-9 ? `Giá trị đơn hàng vượt giá trị còn lại ${vndT(left)} của thỏa thuận khung.` : '';
      f2.classList.toggle('invalid', !!e2); f2.querySelector('.msg').hidden = !e2; f2.querySelector('.msg').textContent = e2;
      if (!c || e2) return;
      U.ord = U.ord || {};
      const list = U.ord[f.code] = U.ord[f.code] || [];
      const no = `ĐH-${f.code.slice(4)}-${String(ordersOf(f).length + 1).padStart(2, '0')}`;
      list.push([no, Flow.dateOf(Flow.state.clock), c, r2(v), ORD_ST[0]]);
      persist(); m.close();
      toast(`<b>Thành công</b><br>Thêm đơn hàng ${esc(no)} thành công`);
      rerender();
    };
  }

  /* ---------- Sự kiện ---------- */
  document.addEventListener('submit', (e) => { if (e.target.matches('[data-hd-form]')) { e.preventDefault(); saveHd(); } });
  /* #354: nguồn Tờ trình — gõ Giá trị HĐ sau thuế thì cập nhật ngay trước thuế, tiết kiệm. */
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'hd-val') return;
    const p = vndIn(e.target.value) || 0, sx = F.v.dx && ttrSrc(F.v.dx), pre = document.getElementById('hd-pre'), sv = document.getElementById('hd-save-v');
    if (pre) pre.value = p ? vnd(preTax(p, F.v.vat)) : '';
    if (sv) sv.value = p && sx ? vnd(r2(sx.cap - p)) : '';
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('#hd-draft')) { saveDraft(); return; }
    const fd = e.target.closest('[data-hd-fdel]');
    if (fd) { grab(); F.files = (F.files || []).filter((f) => f.id !== fd.dataset.hdFdel); rerender(); }
    /* #325 Thành phần tham gia: Thêm dòng / Xóa dòng. */
    if (e.target.closest('[data-hd-madd]')) { grab(); F.v.mem.push(memRow(null, null)); rerender(); }
    /* #389: Thêm mới khoản mục vào Hạng mục hợp đồng; xoá dòng hạng mục. */
    if (e.target.closest('[data-hd-kmadd]')) kmAdd();
    const hd0 = e.target.closest('[data-hd-hmdel]');
    if (hd0) { grab(); F.v.hm.splice(Number(hd0.dataset.hdHmdel), 1); if (F.v.srcK === 'TTR') { const t0 = kmValue(F.v); F.v.val = t0 ? vnd(t0) : ''; } rerender(); }
    const md = e.target.closest('[data-hd-mdel]');
    if (md) { grab(); F.v.mem = F.v.mem.filter((r) => r.id !== md.dataset.hdMdel); if (F.err.mem) delete F.err.mem[md.dataset.hdMdel]; rerender(); }
  });
  /* #482: rời ô Giá trị HĐ phân bổ thì tính lại tổng, giá trị hợp đồng, tiết kiệm. */
  document.addEventListener('change', (e) => {
    const x = e.target.closest && e.target.closest('[data-hd-hmval]');
    if (!x) return;
    grab();
    if (F.err.hmv) { delete F.err.hmv[x.dataset.hdHmval]; if (!Object.keys(F.err.hmv).length) delete F.err.hmv; }
    rerender();
  });
  document.addEventListener('change', (e) => {
    if (e.target.id !== 'hd-file') return;
    grab();
    const now = Flow.dateOf(Flow.state.clock);
    [...e.target.files].forEach((f) => { F.fseq = (F.fseq || 0) + 1; F.files.push({ id: 'f' + F.fseq, name: f.name, size: Math.max(1, Math.round(f.size / 1024)).toLocaleString('vi-VN') + ' KB', at: now }); });
    rerender();
  });
  /* T79 G7: từ khóa lọc Hàng hóa đã nhận (đổi khi rời ô / Enter). */
  document.addEventListener('change', (e) => { const x = e.target.closest && e.target.closest('[data-hd-rf-kw]'); if (x) { (RF[x.dataset.hdRfKw] = RF[x.dataset.hdRfKw] || { dot: null, kw: '' }).kw = x.value; pgOf('hdp-nh-' + hdNum({ code: x.dataset.hdRfKw })).page = 1; rerender(); } });
  document.addEventListener('change', (e) => { const x = e.target.closest && e.target.closest('[data-hd-df-kw]'); if (x) { (DF[x.dataset.hdDfKw] = DF[x.dataset.hdDfKw] || { src: null, type: null, kw: '' }).kw = x.value; rerender(); } });
  document.addEventListener('change', (e) => { const x = e.target.closest && e.target.closest('[data-hd-hf-kw]'); if (x) { (HF[x.dataset.hdHfKw] = HF[x.dataset.hdHfKw] || { lot: null, kw: '' }).kw = x.value; pgOf('hdp-hh-' + hdNum({ code: x.dataset.hdHfKw })).page = 1; rerender(); } });
  document.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.closest('[data-hd-import]')) { importDlg(); return; }
    const lg = t.closest('[data-hd-log]');
    if (lg) { e.preventDefault(); logDlg(lg.dataset.hdLog); return; }
    const pl1 = t.closest('[data-hd-pl1]');
    if (pl1) { const h = hdOf(pl1.dataset.hdPl1); toast(`<b>Thành công</b><br>Nhập Phụ lục 1: ${h.items.length} dòng hàng hóa hợp lệ, đã cập nhật Part number, hãng, xuất xứ, chủng loại, bảo hành`); return; }
    if (t.closest('[data-hd-upload]')) { toast('<b>Thành công</b><br>Tải lên tài liệu thành công'); return; }
    /* [Kho comment 03/12 Nhi #477] tab Hàng hóa: Xuất Excel danh sách hàng hoá theo bộ lọc đang chọn (thay link Tải mẫu Phụ lục 1). */
    if (t.closest('[data-hd-hhxls]')) { toast('<b>Thành công</b><br>Xuất Excel danh sách hàng hoá thành công'); return; }
    const nn = t.closest('[data-hd-newnt]');
    if (nn) {
      const cc = Flow.startHd(nn.dataset.hdNewnt, RUN, Object.assign(nn.dataset.trg != null ? { trg: Number(nn.dataset.trg) } : {}, nn.dataset.kcs ? { kcs: nn.dataset.kcs } : {}));
      toast('<b>Thành công</b><br>Thêm mới hồ sơ thành công');
      location.hash = '#/ho-so-hd/' + cc;
      return;
    }
    const nc = t.closest('[data-hd-newcase]');
    if (nc) {
      const hd = nc.dataset.hdNewcase;
      Flow.startCase('MS22', { code: D.hdCaseCode(hd), parent: hd, clock: D.hdCaseClock });
      toast('<b>Thành công</b><br>Thêm mới hồ sơ thành công');
      location.hash = '#/task/' + Flow.caseTokens(Flow.state.persona, hd)[0].id;
      return;
    }
    const p = t.closest('[data-hd-pay]');
    if (p) { if (p.dataset.hdPay === RUN) payCaseDlg(RUN); else payDlg(p.dataset.hdPay); return; }
    const tn = t.closest('[data-hd-tlnew]');
    if (tn) { tlNewDlg(tn.dataset.hdTlnew); return; }
    const bn = t.closest('[data-hd-bgnew]');
    if (bn) { bgNewDlg(bn.dataset.hdBgnew); return; }
    const nt = t.closest('[data-hd-ntnew]');
    if (nt) { ntNewDlg(nt.dataset.hdNtnew); return; }
    const xk = t.closest('[data-hd-xnk]');
    if (xk) { xnkDlg(xk.dataset.hdXnk); return; }
    /* #496, #503: phân trang bảng trong Chi tiết hợp đồng. */
    const pgr = t.closest('[data-pager^="hdp-"]');
    if (pgr) {
      const s = pgOf(pgr.dataset.pager), b = t.closest('[data-pg]'), z = t.closest('[data-ps]');
      if (b) s.page = Number(b.dataset.pg);
      else if (z) { s.size = Number(z.dataset.ps); s.page = 1; s.psOpen = false; } else if (t.closest('[data-ps-open]')) s.psOpen = !s.psOpen;
      else return;
      rerender(); return;
    }
    const pa = t.closest('[data-hd-payadd]');
    if (pa) { payAddDlg(pa.dataset.hdPayadd); return; }
    const ed = t.closest('[data-hd-edit]');
    if (ed) { editDlg(ed.dataset.hdEdit); return; }
    const a = t.closest('[data-hd-annex]');
    if (a) { annexDlg(a.dataset.hdAnnex); return; }
    const nw = t.closest('[data-fw-new]');
    if (nw) { orderNewDlg(nw.dataset.fwNew); return; }
    const o = t.closest('[data-fw-order]');
    if (o) { e.preventDefault(); e.stopImmediatePropagation(); orderDlg(...o.dataset.fwOrder.split('|')); return; }
  }, true);

  function route(parts) {
    const [a, b] = parts;
    if (a === 'thoa-thuan-khung') return b ? fwDetail(decodeURIComponent(b)) : fwList();
    return b === 'create' || b === 'nhap' ? hdForm() : b ? hdDetail(decodeURIComponent(b)) : hdList();
  }
  function enter(parts) {
    if (parts[0] === 'hop-dong' && parts[1] === 'create') resetForm(parts[2] && decodeURIComponent(parts[2]));
    if (parts[0] === 'hop-dong' && parts[1] === 'nhap') openDraft(decodeURIComponent(parts[2] || ''));
  }
  function reset() { U = { hd: [], add: {}, ord: {}, ordSt: {}, drafts: [], edit: {} }; D.hdPayPlan[RUN] = D.hdPayPlan[RUN].filter((p) => !p.add); persist(); }
  /* Cho Tổng quan / Báo cáo (S4: cùng một nguồn dữ liệu). */
  /* Mở một tab của Chi tiết hợp đồng (công cụ demo). */
  const setTab = (code, tab) => K().setTab('hd:' + code, tab);
  const openTab = (code, tab) => { setTab(code, tab); location.hash = '#/hop-dong/' + encodeURIComponent(code); };
  window.HopDong = { mauHd, mauPick, mauHsmt, ttrGoods, ordItems, planOf, find: hdOf, kit: K, pkgOf: (h) => (h.pkg ? T().pkOf(h.pkg) : null), checkRows, setTab, openTab, route, enter, reset, byPkg, all, eff, prog, paidSum, remain, advOf, accSum, lateMs, guarWarn, doneRate, HD_ST, PAY_ST, FW, fwAll, posOf, stOf, called, ordersOf, hdSoon, warnDays, TODAY, days, dk,
    /* T79: dùng ở eForm MS22 bước 1, MS23.02 bước 3. */
    isImport, staffOf, ntLoai, PAYERS, KCS_HH,
    /* T80 L3: dùng ở eForm MS22 (người đại diện nhà thầu, thư trao hợp đồng). */
    nccRep, traoOf,
    /* T108 L2: trường Yêu cầu biên bản thanh lý — cổng G3 MS23.03, eForm bước 6, nút Sửa thông tin (L3). */
    tlYc: (code) => tlYcOf(hdOf(code)), tlYcEditable, setTlYc, fieldOf: (code) => { const h = hdOf(code); return h ? fieldOf(h) : 'Hàng hóa'; } };
  /* T108 L1: nhắc đến đợt thanh toán cho Đơn vị đề xuất mua sắm (GIẢ LẬP P-HD-13 = Đơn vị sử dụng) — chuông đọc qua window.TbFeeds (sự kiện CONTRACT_PAYMENT_DUE). */
  window.HopDong.payReminders = (pid) => { if (pid !== 'dvsd' && !D.allAccess(pid)) return []; const h = hdOf(RUN);
    return h && h.track && ['TH', 'TL', 'DONG'].includes(h.st) ? payDue(h).filter((p) => !p.used && p.at).map((p) => ({ code: h.code, title: h.title, name: p.name, value: p.value, at: p.at })) : []; };
})();
