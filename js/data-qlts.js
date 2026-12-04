/* Dữ liệu của phân hệ Quản lý tài sản (`qlts`) — T102 (02/12/2026). Phân hệ mới, cùng nền CĐS với ĐTMS (khung riêng AppShells.qlts, js/qlts.js).
   Nguồn: BBLV QLTS 01/12/2026 (3 luồng ngoài SAP: mượn trả, lấy hàng trước, nợ hàng theo phiếu NXK), Blueprint "Mượn, trả, nợ tài sản" (F01–F04, SCR01–SCR16,
   MT-/LT-/NH-/RP-/CM-BR) — vht-knowledge/06. Quản lý tài sản/02. Tài liệu BA (chưa đăng ký INDEX, căn cứ tạm cho demo 03/12).
   Dữ liệu mẫu đặt tên như thật; đơn vị, kho, hàng hoá là mẫu (thật: danh mục đơn vị IAM, danh mục kho / mã hàng đồng bộ SAP khi tích hợp — DC-01). */
(function () {
  const D = window.D;

  /* Vai Thủ kho cho 3 luồng (BBLV 01/12: thủ kho cập nhật giao / trả, tiến độ, nợ hàng). Mã vai GIẢ LẬP P-QLTS-01. */
  if (!D.personas.some((p) => p.id === 'thukho')) {
    const at = D.personas.findIndex((p) => p.id === 'khoch');
    D.personas.splice(at + 1, 0, { id: 'thukho', name: 'Phùng Văn Đạt', short: 'Đạt', role: 'Thủ kho', unit: 'Phòng Quản lý tài sản — Kho VHT', urd: 'R-QLTS-KHO', actor: '—' });
  }

  D.QLTS = {
    today: '2026-12-02',
    units: ['Trung tâm Vô tuyến', 'Trung tâm Mạng lõi', 'Phòng Chất lượng', 'Nhà máy sản xuất thử nghiệm', 'Trung tâm Sản xuất', 'Trung tâm Mua sắm'],
    /* Tên kho mặc định — danh mục kho thật nằm ở menu Quản lý kho (db().kho, sửa được). */
    khos: ['Kho tổng VHT — Hòa Lạc', 'Kho thiết bị đo kiểm — Hòa Lạc', 'Kho vật tư linh kiện — Láng Hòa Lạc', 'Kho sản phẩm mẫu — Nhà máy SXTN', 'Kho dự án vô tuyến — Tòa nhà R&D'],
    khoTypes: ['Kho tổng', 'Kho thiết bị đo kiểm', 'Kho vật tư linh kiện', 'Kho thành phẩm', 'Kho đơn vị'],
    uoms: ['Cái', 'Bộ', 'Chiếc', 'Sợi', 'Mét', 'Hộp', 'Kg'],
    /* Mục đích mượn — BBLV 01/12 / MT-BR05: ba giá trị khách cung cấp. */
    purposes: { MUON: 'Mượn có thời hạn và sẽ hoàn trả', KCS: 'Mượn KCS', LAY_SD: 'Lấy hàng để sử dụng và chờ làm thủ tục xuất kho sau' },
    /* Lý do lấy hàng trước — LT-BR04 (bốn lý do khách quy định); tình trạng mua khởi tạo theo lý do (LT-BR05). */
    reasons: { R01: 'Chưa có đề xuất mua', R02: 'Đã có đề xuất mua nhưng chưa chọn đối tác', R03: 'Đã chọn đối tác nhưng chưa có hợp đồng', R04: 'Đã ký hợp đồng nhưng chưa nhập kho' },
    buySt: { CHUA_DX: 'Chưa có đề xuất mua', DA_DX: 'Đã có đề xuất mua', DA_DT: 'Đã chọn đối tác', DA_HD: 'Đã ký hợp đồng', DA_NK: 'Đã nhập kho' },
    buyOfReason: { R01: 'CHUA_DX', R02: 'DA_DX', R03: 'DA_DT', R04: 'DA_HD' },
    docKinds: { DX: 'Tờ trình đề xuất đã ký', BBG: 'Biên bản giao hàng', BBN: 'Biên bản nhận hàng', ASN: 'Phiếu giao hàng của NCC', PNK: 'Phiếu nhập kho', BBKT: 'Biên bản kiểm tra hàng nhập', KHAC: 'Hồ sơ khác' },
    rejReasons: ['Thiếu so với phiếu giao hàng', 'Hàng hỏng, lỗi ngoại quan', 'Không đạt KCS', 'Sai chủng loại / cấu hình'],
    poCloseReasons: ['Thanh lý hợp đồng, nhà cung cấp không giao phần còn lại', 'Điều chỉnh giảm số lượng theo phụ lục hợp đồng', 'Huỷ đơn hàng theo chỉ đạo', 'Lý do khác'],
    closeReasons: ['Đơn vị đã hoàn tất thủ tục xuất kho ngoài hệ thống', 'Hàng đã trả đủ, đối chiếu xong với đơn vị', 'Huỷ đề xuất theo chỉ đạo', 'Lý do khác'],
    /* Review 03/12 (#399, #415): đơn giá theo mã hàng (VNĐ, chưa VAT) — GIẢ LẬP P-QLTS-13: thật lấy giá bình quân của vật tư trên SAP MM. */
    prices: {
      'CCDC-DO-008': 14500000, 'CCDC-ESD-021': 8200000, 'CCDC-ESD-034': 350000, 'CCDC-HAN-014': 6800000, 'CCDC-HAN-021': 42000000,
      'PK-ANT-0102': 96000000, 'PK-FLT-078': 3200000, 'PK-MC-0201': 18500000, 'PK-NG-0044': 27000000, 'PK-NG-0051': 31000000, 'PK-NG-0060': 4500000,
      'PK-QG-0005': 180000, 'PK-QG-0400': 21000000, 'PK-QG-0401': 26500000, 'PK-RF-0012': 2400000, 'PK-RF-0031': 5600000, 'PK-RF-0105': 950000,
      'PK-RF-0107': 1250000, 'PK-RF-0220': 68000000, 'PK-RF-0330': 7400000, 'PK-TD-0416': 145000000,
      'SP-ANT-M01': 380000000, 'SP-BBU-5G-01': 215000000, 'SP-RFFE-078': 12800000, 'SP-RRU-4G-03': 96000000, 'SP-RRU-5G-02': 142000000,
      'TB-DO-0207': 1450000000, 'TB-DO-0315': 820000000, 'TB-DO-0412': 690000000, 'TB-DO-0520': 1180000000, 'TB-DO-0611': 54000000,
      'TB-DO-0701': 610000000, 'TB-DO-0805': 4200000000, 'TB-DO-0910': 2350000000, 'TB-DO-0950': 1650000000, 'TB-DO-0951': 1280000000,
      'TB-LT-0200': 3900000000, 'TB-MC-0118': 385000000, 'TB-MC-0131': 6800000000, 'TB-MC-0144': 142000000, 'TB-MN-0301': 16500000,
      'TB-NG-0060': 98000000, 'TB-NG-0061': 76000000, 'TB-TD-0118': 520000000, 'TB-TD-0205': 860000000, 'TB-TD-0310': 410000000,
      'TB-TD-0401': 2750000000, 'VT-LK-2210': 2600000, 'VT-LK-3305': 48000000, 'VT-LK-4102': 3100000,
    },
  };

  /* ---------- Dữ liệu mẫu (đặt lại bằng Reset dữ liệu mẫu) ----------
     Mã phiếu MT- / LT- / PO- / ASN- đánh theo thứ tự ngày tạo khi sinh dữ liệu (numberAll); tên tệp viết {code} để khớp mã. Đợt 02/12: thêm dữ liệu cho demo 03/12. */
  const L = (id, mcode, name, uom, qty, origin, note) => ({ id, mcode, name, uom, qty, origin: origin || '', note: note || '' });
  const T = (id, type, line, qty, date, note, pxk) => Object.assign({ id, type, line, qty, date, by: 'thukho', at: `${date} ${type === 'GIAO' ? '09:00' : '15:30'}`, note: note || '' }, pxk ? { pxk } : {});
  const G = (line, qty, rej, why) => Object.assign({ line, qty, rej: rej || 0 }, why ? { why } : {});
  const DEM = 'Hàng tồn kho dùng chung';
  const mtSeed = () => [
    { unit: 'Trung tâm Vô tuyến', purpose: 'MUON', start: '2026-09-03', due: '2026-09-30', project: 'NV-KHCN-2026-006', kho: 'Kho thiết bị đo kiểm — Hòa Lạc',
      note: 'Đo dạng sóng khối RF mẫu thử trạm vô tuyến thế hệ mới.', creator: 'ngoc', created: '2026-09-02 09:00',
      files: [{ name: 'Bien-ban-giao-hang-{code}.pdf', kind: 'BBG', by: 'thukho', at: '2026-09-03 10:00' }, { name: 'Bien-ban-nhan-hang-{code}.pdf', kind: 'BBN', by: 'thukho', at: '2026-09-28 16:00' }],
      closed: { by: 'system', at: '2026-09-28 15:31', reason: '', manual: false },
      lines: [L(1, 'TB-DO-0315', 'Máy hiện sóng Tektronix MSO64 6 GHz', 'Bộ', 2, DEM), L(2, 'PK-RF-0220', 'Đầu đo công suất RF 18 GHz', 'Cái', 4, DEM)],
      tx: [T(1, 'GIAO', 1, 2, '2026-09-03'), T(2, 'GIAO', 2, 4, '2026-09-03'), T(3, 'TRA', 1, 2, '2026-09-28'), T(4, 'TRA', 2, 4, '2026-09-28')] },
    { unit: 'Trung tâm Sản xuất', purpose: 'MUON', start: '2026-09-08', due: '2026-10-09', project: 'DA-2026-002', kho: 'Kho vật tư linh kiện — Láng Hòa Lạc',
      note: 'Mượn dụng cụ hàn phục vụ chạy thử dây chuyền lắp ráp.', creator: 'minh', created: '2026-09-05 08:50', files: [{ name: 'Bien-ban-nhan-hang-{code}.pdf', kind: 'BBN', by: 'thukho', at: '2026-10-08 16:00' }],
      closed: { by: 'system', at: '2026-10-08 16:02', reason: '', manual: false },
      lines: [L(1, 'CCDC-HAN-014', 'Trạm hàn khò Quick 861DW', 'Bộ', 2, DEM)],
      tx: [{ id: 1, type: 'GIAO', line: 1, qty: 2, date: '2026-09-08', by: 'thukho', at: '2026-09-08 09:00', note: '' }, { id: 2, type: 'TRA', line: 1, qty: 2, date: '2026-10-08', by: 'thukho', at: '2026-10-08 16:00', note: '' }] },
    { unit: 'Trung tâm Mạng lõi', purpose: 'MUON', start: '2026-09-16', due: '2026-10-31', project: 'NV-KHCN-2025-031', kho: 'Kho tổng VHT — Hòa Lạc',
      note: 'Dựng tuyến truyền dẫn thử nghiệm giữa hai phòng lab; dây nhảy quang lắp cố định, đơn vị làm thủ tục xuất kho.', creator: 'minh', created: '2026-09-15 14:10',
      files: [{ name: 'De-xuat-muon-{code}-da-ky.pdf', kind: 'DX', by: 'minh', at: '2026-09-15 16:40' }], closed: { by: 'system', at: '2026-10-30 15:31', reason: '', manual: false },
      lines: [L(1, 'TB-TD-0118', 'Switch lõi 100G 32 cổng', 'Chiếc', 1, DEM), L(2, 'PK-QG-0005', 'Dây nhảy quang LC-LC 5 m', 'Sợi', 20, DEM)],
      tx: [T(1, 'GIAO', 1, 1, '2026-09-16'), T(2, 'GIAO', 2, 20, '2026-09-16'), T(3, 'TRA', 1, 1, '2026-10-29'), T(4, 'XK', 2, 20, '2026-10-30', 'Dây nhảy lắp cố định tại phòng lab, xuất kho cho đơn vị.', 'PXK-2026-1018')] },
    { unit: 'Nhà máy sản xuất thử nghiệm', purpose: 'MUON', start: '2026-10-05', due: '2026-10-30', project: null, kho: 'Kho tổng VHT — Hòa Lạc',
      note: 'Mượn bàn đo ESD tạm thời trong thời gian chờ mua sắm.', creator: 'dvsd', created: '2026-10-03 14:20', files: [{ name: 'De-xuat-muon-{code}-da-ky.pdf', kind: 'DX', by: 'dvsd', at: '2026-10-04 10:02' }],
      closed: { by: 'system', at: '2026-11-18 16:40', reason: '', manual: false }, // review 04/12 #490: phiếu mượn không đóng thủ công — phần đơn vị giữ lại lập phiếu xuất
      lines: [L(1, 'CCDC-ESD-021', 'Bàn đo chống tĩnh điện 1,8 m', 'Cái', 2, DEM), L(2, 'CCDC-ESD-034', 'Vòng đeo tay chống tĩnh điện', 'Cái', 10, DEM)],
      tx: [{ id: 1, type: 'GIAO', line: 1, qty: 2, date: '2026-10-05', by: 'thukho', at: '2026-10-05 08:30', note: '' }, { id: 2, type: 'GIAO', line: 2, qty: 10, date: '2026-10-05', by: 'thukho', at: '2026-10-05 08:30', note: '' },
        { id: 3, type: 'TRA', line: 2, qty: 6, date: '2026-10-31', by: 'thukho', at: '2026-10-31 15:10', note: '4 vòng hỏng, đơn vị làm thủ tục xuất kho.' },
        { id: 4, type: 'XK', line: 1, qty: 2, date: '2026-11-18', by: 'thukho', at: '2026-11-18 16:40', note: 'Đơn vị giữ lại bàn đo, đã hoàn tất thủ tục xuất kho.', pxk: 'PXK-2026-1102' },
        { id: 5, type: 'XK', line: 2, qty: 4, date: '2026-11-18', by: 'thukho', at: '2026-11-18 16:40', note: '4 vòng hỏng, xuất kho cho đơn vị.', pxk: 'PXK-2026-1102' }] },
    { unit: 'Phòng Chất lượng', purpose: 'KCS', start: '2026-10-15', due: '2026-11-14', project: 'DA-2026-002', kho: 'Kho sản phẩm mẫu — Nhà máy SXTN',
      note: 'Mượn mẫu RRU 4G để thử nghiệm độ bền nhiệt lô sản xuất tháng 10.', creator: 'quang', created: '2026-10-14 08:45',
      files: [{ name: 'De-xuat-muon-KCS-{code}-da-ky.pdf', kind: 'DX', by: 'quang', at: '2026-10-14 15:00' }], closed: null,
      lines: [L(1, 'SP-RRU-4G-03', 'Module RRU 4G băng 1800 (mẫu)', 'Bộ', 2, 'Sản phẩm sau nghiên cứu nhập kho')],
      tx: [T(1, 'GIAO', 1, 2, '2026-10-15'), T(2, 'TRA', 1, 1, '2026-11-10', '1 bộ còn đang chạy thử nghiệm nhiệt, trả sau.')] },
    { unit: 'Trung tâm Sản xuất', purpose: 'LAY_SD', start: '2026-10-22', due: '2026-12-15', project: 'DA-2026-002', kho: 'Kho vật tư linh kiện — Láng Hòa Lạc',
      note: 'Lấy linh kiện lắp mẫu bo điều khiển, chờ làm thủ tục xuất kho.', creator: 'minh', created: '2026-10-20 10:30', files: [], closed: null,
      lines: [L(1, 'VT-LK-3305', 'Vi điều khiển STM32H7 (khay 100)', 'Hộp', 5, DEM), L(2, 'VT-LK-4102', 'Đầu nối RF SMA cái hàn mạch (túi 50)', 'Hộp', 8, DEM)],
      tx: [T(1, 'GIAO', 1, 5, '2026-10-22'), T(2, 'GIAO', 2, 8, '2026-10-22'), T(3, 'XK', 1, 5, '2026-11-15', 'Đã hàn lên bo mẫu, xuất kho cho đơn vị.', 'PXK-2026-1102')] },
    { unit: 'Trung tâm Vô tuyến', purpose: 'MUON', start: '2026-11-03', due: '2026-11-28', project: 'NV-KHCN-2026-014', kho: 'Kho thiết bị đo kiểm — Hòa Lạc',
      note: 'Đo kiểm thực địa tuyến truyền dẫn vi ba tại Hòa Bình.', creator: 'ngoc', created: '2026-10-30 11:45', closed: null,
      files: [{ name: 'De-xuat-muon-{code}-da-ky.pdf', kind: 'DX', by: 'ngoc', at: '2026-11-02 08:40' }, { name: 'Bien-ban-giao-hang-{code}.pdf', kind: 'BBG', by: 'thukho', at: '2026-11-04 10:20' }],
      lines: [L(1, 'TB-DO-0207', 'Máy phân tích phổ Keysight N9020B', 'Bộ', 2, 'Hàng tồn kho dự án NV-KHCN-2024-009'), L(2, 'PK-RF-0012', 'Bộ suy hao RF 30 dB', 'Cái', 6, DEM),
        L(3, 'PK-RF-0105', 'Cáp RF SMA-SMA 1 m', 'Sợi', 20, DEM)],
      tx: [{ id: 1, type: 'GIAO', line: 1, qty: 2, date: '2026-11-04', by: 'thukho', at: '2026-11-04 09:30', note: '' }, { id: 2, type: 'GIAO', line: 2, qty: 6, date: '2026-11-04', by: 'thukho', at: '2026-11-04 09:30', note: '' },
        { id: 3, type: 'GIAO', line: 3, qty: 20, date: '2026-11-04', by: 'thukho', at: '2026-11-04 09:30', note: '' },
        { id: 4, type: 'TRA', line: 1, qty: 1, date: '2026-11-25', by: 'thukho', at: '2026-11-25 14:05', note: '' }, { id: 5, type: 'TRA', line: 3, qty: 20, date: '2026-11-25', by: 'thukho', at: '2026-11-25 14:05', note: '' },
        { id: 6, type: 'XK', line: 2, qty: 2, date: '2026-11-26', by: 'thukho', at: '2026-11-26 10:00', note: 'Đơn vị làm thủ tục xuất kho phần suy hao lắp cố định tại trạm.', pxk: 'PXK-2026-1162' }] },
    { unit: 'Nhà máy sản xuất thử nghiệm', purpose: 'MUON', start: '2026-11-06', due: '2026-11-20', project: null, kho: 'Kho vật tư linh kiện — Láng Hòa Lạc',
      note: 'Mượn kính hiển vi và đồng hồ đo cho tổ kiểm tra ngoại quan bo mạch.', creator: 'dvsd', created: '2026-11-05 09:20',
      files: [{ name: 'De-xuat-muon-{code}-da-ky.pdf', kind: 'DX', by: 'dvsd', at: '2026-11-05 14:00' }], closed: null,
      lines: [L(1, 'CCDC-HAN-021', 'Kính hiển vi soi mạch 3D', 'Bộ', 1, DEM), L(2, 'CCDC-DO-008', 'Đồng hồ vạn năng Fluke 87V', 'Cái', 4, DEM)],
      tx: [T(1, 'GIAO', 1, 1, '2026-11-06'), T(2, 'GIAO', 2, 4, '2026-11-06')] },
    { unit: 'Trung tâm Vô tuyến', purpose: 'MUON', start: '2026-11-12', due: '2027-01-15', project: 'NV-KHCN-2026-014', kho: 'Kho dự án vô tuyến — Tòa nhà R&D',
      note: 'Mô phỏng kênh pha-đinh cho bài đo hiệu năng MIMO.', creator: 'ngoc', created: '2026-11-10 13:30',
      files: [{ name: 'De-xuat-muon-{code}-da-ky.pdf', kind: 'DX', by: 'ngoc', at: '2026-11-11 09:10' }, { name: 'Bien-ban-giao-hang-{code}.pdf', kind: 'BBG', by: 'thukho', at: '2026-11-12 10:00' }], closed: null,
      lines: [L(1, 'TB-DO-0805', 'Bộ mô phỏng kênh vô tuyến Keysight PROPSIM', 'Bộ', 1, 'Hàng tồn kho dự án NV-KHCN-2026-014'), L(2, 'PK-RF-0330', 'Bộ ghép định hướng 20 dB', 'Cái', 4, DEM)],
      tx: [T(1, 'GIAO', 1, 1, '2026-11-12'), T(2, 'GIAO', 2, 4, '2026-11-12')] },
    { unit: 'Phòng Chất lượng', purpose: 'KCS', start: '2026-11-17', due: '2026-12-11', project: 'DA-2026-002', kho: 'Kho tổng VHT — Hòa Lạc',
      note: 'Mượn mẫu module RRU để KCS lô sản xuất tháng 11.', creator: 'quang', created: '2026-11-14 15:30', closed: null, files: [{ name: 'De-xuat-muon-KCS-RRU-{code}-da-ky.pdf', kind: 'DX', by: 'quang', at: '2026-11-16 09:00' }],
      lines: [L(1, 'SP-RRU-5G-02', 'Module RRU 5G băng n78 (mẫu)', 'Bộ', 3, 'Sản phẩm sau nghiên cứu nhập kho'), L(2, 'PK-RF-0107', 'Cáp RF N-N 2 m', 'Sợi', 6, DEM)],
      tx: [{ id: 1, type: 'GIAO', line: 1, qty: 2, date: '2026-11-17', by: 'thukho', at: '2026-11-17 09:15', note: 'Còn 1 bộ đang kiểm định, giao sau.' }, { id: 2, type: 'GIAO', line: 2, qty: 6, date: '2026-11-17', by: 'thukho', at: '2026-11-17 09:15', note: '' }] },
    { unit: 'Trung tâm Mạng lõi', purpose: 'MUON', start: '2026-11-20', due: '2026-12-20', project: 'NV-KHCN-2025-031', kho: 'Kho tổng VHT — Hòa Lạc',
      note: 'Máy trạm cho nhóm phát triển phần mềm lõi 5G trong thời gian chờ mua sắm.', creator: 'minh', created: '2026-11-18 10:00',
      files: [{ name: 'De-xuat-muon-{code}-da-ky.pdf', kind: 'DX', by: 'minh', at: '2026-11-19 08:30' }], closed: null,
      lines: [L(1, 'TB-MC-0144', 'Máy trạm Dell Precision 7960', 'Chiếc', 2, DEM), L(2, 'TB-MN-0301', 'Màn hình 32 inch 4K', 'Chiếc', 4, DEM)],
      tx: [T(1, 'GIAO', 1, 2, '2026-11-20', 'Màn hình chưa về kho, giao sau.')] },
    { unit: 'Trung tâm Mạng lõi', purpose: 'LAY_SD', start: '2026-11-24', due: '2026-12-31', project: 'NV-KHCN-2025-031', kho: 'Kho tổng VHT — Hòa Lạc',
      note: 'Lấy máy chủ dự phòng lắp cho cụm thử nghiệm 5G SA, chờ làm thủ tục xuất kho.', creator: 'minh', created: '2026-11-21 10:05', closed: null, files: [],
      lines: [L(1, 'TB-MC-0118', 'Máy chủ Dell PowerEdge R750', 'Chiếc', 2, 'Hàng tồn kho dự án NV-KHCN-2025-031'), L(2, 'PK-MC-0201', 'Ổ SSD NVMe 3,84 TB', 'Cái', 8, 'Hàng tồn kho dự án NV-KHCN-2025-031')], tx: [] },
    { unit: 'Phòng Chất lượng', purpose: 'KCS', start: '2026-12-01', due: '2026-12-19', project: 'DA-2026-002', kho: 'Kho sản phẩm mẫu — Nhà máy SXTN',
      note: 'Mượn mẫu anten Massive MIMO để đo bức xạ trong buồng đo.', creator: 'quang', created: '2026-11-26 16:15',
      files: [{ name: 'De-xuat-muon-KCS-{code}-da-ky.pdf', kind: 'DX', by: 'quang', at: '2026-11-27 09:00' }], closed: null,
      lines: [L(1, 'SP-ANT-M01', 'Anten Massive MIMO 64T64R (mẫu)', 'Bộ', 1, 'Sản phẩm sau nghiên cứu nhập kho')], tx: [] },
    { unit: 'Trung tâm Vô tuyến', purpose: 'MUON', start: '2026-11-28', due: '2026-12-26', project: 'NV-KHCN-2026-014', kho: 'Kho thiết bị đo kiểm — Hòa Lạc',
      note: 'Phục vụ đo kiểm trạm gNodeB thế hệ 2 tại phòng lab tầng 6.', creator: 'minh', created: '2026-11-27 09:12', closed: null, files: [],
      lines: [L(1, 'TB-DO-0412', 'Máy phát tín hiệu vector R&S SMBV100B', 'Bộ', 1, 'Hàng tồn kho dự án NV-KHCN-2024-009'), L(2, 'PK-RF-0031', 'Bộ chia công suất RF 2 đường 6 GHz', 'Cái', 4, DEM)], tx: [] },
    { unit: 'Trung tâm Vô tuyến', purpose: 'MUON', start: '2026-12-03', due: '2027-01-08', project: 'NV-KHCN-2026-006', kho: 'Kho thiết bị đo kiểm — Hòa Lạc',
      note: 'Đo vùng phủ thực địa trạm thử nghiệm tại Hòa Lạc.', creator: 'ngoc', created: '2026-11-29 08:40', files: [], closed: null,
      lines: [L(1, 'TB-DO-0701', 'Máy phân tích phổ cầm tay FieldFox N9952B', 'Bộ', 2, DEM), L(2, 'TB-DO-0611', 'Máy đo công suất RF cầm tay', 'Cái', 2, DEM)], tx: [] },
    { unit: 'Trung tâm Sản xuất', purpose: 'MUON', start: '2026-12-04', due: '2026-12-31', project: 'DA-2026-002', kho: 'Kho tổng VHT — Hòa Lạc',
      note: 'Mượn khối BBU mẫu để chạy thử dây chuyền kiểm tra cuối.', creator: 'minh', created: '2026-12-01 11:00', files: [],
      closed: { by: 'thukho', at: '2026-12-02 09:30', reason: 'Huỷ đề xuất theo chỉ đạo', manual: true },
      lines: [L(1, 'SP-BBU-5G-01', 'Khối xử lý băng gốc BBU 5G (mẫu)', 'Bộ', 2, 'Sản phẩm sau nghiên cứu nhập kho')], tx: [] },
  ];
  const P = (id, mcode, name, uom, qty, note, buy, inAt, kcs, outAt, upd) => ({ id, mcode, name, uom, qty, note: note || '', buy, inAt: inAt || null, kcs: !!kcs, outAt: outAt || null, upd: upd || null });
  const lg = (line, field, from, to, at, note) => ({ line, field, from, to, by: 'thukho', at, note: note || '' });
  const ltSeed = () => [
    { unit: 'Trung tâm Mạng lõi', reason: 'R03', receiver: 'minh', order: 'Đơn hàng ĐH-2026-0248', purpose: 'Lấy trước module quang để lắp tuyến thử nghiệm DWDM trước đợt đo tháng 11.',
      project: 'NV-KHCN-2025-031', dxms: 'ĐXMS-2026-0101', hd: 'HĐ-2026-0016', note: '', creator: 'minh', created: '2026-09-22 10:00', closed: { by: 'system', at: '2026-11-05 10:30', reason: '', manual: false },
      files: [{ name: 'De-xuat-lay-hang-truoc-{code}-da-ky.pdf', kind: 'DX', by: 'minh', at: '2026-09-23 08:15' }],
      lines: [P(1, 'PK-QG-0400', 'Module quang QSFP-DD 400G', 'Cái', 8, '', 'DA_NK', '2026-10-28', true, '2026-11-05', '2026-11-05 10:30')],
      log: [lg(1, 'Tình trạng', 'Đã chọn đối tác', 'Đã ký hợp đồng', '2026-10-02 09:00'), lg(1, 'Tình trạng', 'Đã ký hợp đồng', 'Đã nhập kho', '2026-10-28 15:00', 'Nhập kho theo PNK-2026-0861.'),
        lg(1, 'Đã KCS', 'Không', 'Có', '2026-10-30 10:00'), lg(1, 'Đã xuất kho', 'Không', 'Có', '2026-11-05 10:30', 'PXK-2026-1090')] },
    { unit: 'Trung tâm Sản xuất', reason: 'R04', receiver: 'minh', order: 'HĐ-2026-0031 — giao đợt 1', purpose: 'Lấy trước máy trạm thiết kế cho nhóm thiết kế vi mạch.',
      project: null, dxms: null, hd: 'HĐ-2026-0031', note: '', creator: 'minh', created: '2026-10-08 14:00', closed: { by: 'thukho', at: '2026-11-28 16:00', reason: 'Đơn vị đã hoàn tất thủ tục xuất kho ngoài hệ thống', manual: true },
      files: [{ name: 'De-xuat-lay-hang-truoc-{code}-da-ky.pdf', kind: 'DX', by: 'minh', at: '2026-10-09 09:00' }],
      lines: [P(1, 'TB-MC-0144', 'Máy trạm Dell Precision 7960', 'Chiếc', 3, '', 'DA_NK', '2026-10-11', true, null, '2026-10-14 09:00')],
      log: [lg(1, 'Tình trạng', 'Đã ký hợp đồng', 'Đã nhập kho', '2026-10-11 16:00', 'Nhập kho theo PO 4500017905.'), lg(1, 'Đã KCS', 'Không', 'Có', '2026-10-14 09:00')] },
    { unit: 'Trung tâm Mạng lõi', reason: 'R03', receiver: 'minh', order: 'Đơn hàng ĐH-2026-0311', purpose: 'Lấy trước máy chủ cho phòng lab AI, chờ ký hợp đồng.',
      project: 'NV-KHCN-2025-031', dxms: 'ĐXMS-2026-0121', hd: 'HĐ-2026-0021', note: '', creator: 'minh', created: '2026-10-12 09:30', closed: { by: 'system', at: '2026-11-20 11:00', reason: '', manual: false },
      files: [{ name: 'De-xuat-lay-hang-truoc-{code}-da-ky.pdf', kind: 'DX', by: 'minh', at: '2026-10-13 08:20' }],
      lines: [{ id: 1, mcode: 'TB-MC-0131', name: 'Máy chủ GPU 8 x H100', uom: 'Chiếc', qty: 2, note: '', buy: 'DA_NK', inAt: '2026-11-12', kcs: true, outAt: '2026-11-20', upd: '2026-11-20 11:00' }],
      log: [{ line: 1, field: 'Tình trạng', from: 'Đã chọn đối tác', to: 'Đã ký hợp đồng', by: 'thukho', at: '2026-10-28 09:00', note: '' },
        { line: 1, field: 'Tình trạng', from: 'Đã ký hợp đồng', to: 'Đã nhập kho', by: 'thukho', at: '2026-11-12 16:20', note: '' },
        { line: 1, field: 'Đã KCS', from: 'Không', to: 'Có', by: 'thukho', at: '2026-11-14 10:00', note: '' },
        { line: 1, field: 'Đã xuất kho', from: 'Không', to: 'Có', by: 'thukho', at: '2026-11-20 11:00', note: 'PXK-2026-1140' }] },
    { unit: 'Trung tâm Vô tuyến', reason: 'R04', receiver: 'ngoc', order: 'HĐ-2026-0039 — giao đợt 1', purpose: 'Lấy trước bộ đo O-RAN để kịp chạy thử liên thông O-DU / O-RU tháng 12.',
      project: 'NV-KHCN-2026-014', dxms: null, hd: 'HĐ-2026-0039', note: '', creator: 'ngoc', created: '2026-11-03 10:20', closed: null,
      files: [{ name: 'De-xuat-lay-hang-truoc-{code}-da-ky.pdf', kind: 'DX', by: 'ngoc', at: '2026-11-04 08:30' }],
      lines: [P(1, 'TB-DO-0950', 'Bộ kiểm thử giao thức O-RAN fronthaul', 'Bộ', 1, '', 'DA_NK', '2026-11-20', true, null, '2026-11-24 14:00'),
        P(2, 'TB-DO-0951', 'Bộ mô phỏng O-DU / O-RU', 'Bộ', 1, 'Nhà cung cấp giao đợt 2.', 'DA_HD')],
      log: [lg(1, 'Tình trạng', 'Đã ký hợp đồng', 'Đã nhập kho', '2026-11-20 16:00', 'Nhập kho theo PO 4500018377.'), lg(1, 'Đã KCS', 'Không', 'Có', '2026-11-24 14:00')] },
    { unit: 'Phòng Chất lượng', reason: 'R02', receiver: 'quang', order: '', purpose: 'Lấy trước nguồn DC lập trình và tải điện tử phục vụ thử nghiệm độ bền sản phẩm.',
      project: 'DA-2026-002', dxms: 'ĐXMS-2026-0119', hd: null, note: '', creator: 'quang', created: '2026-11-12 09:00', closed: null, files: [],
      lines: [P(1, '', 'Nguồn DC lập trình 60 V / 50 A', 'Bộ', 2, '', 'DA_DX'), P(2, '', 'Tải điện tử DC 600 W', 'Bộ', 2, '', 'DA_DT', null, false, null, '2026-11-26 10:00')],
      log: [lg(2, 'Tình trạng', 'Đã có đề xuất mua', 'Đã chọn đối tác', '2026-11-26 10:00', 'Theo kết quả chào giá cạnh tranh.')] },
    { unit: 'Trung tâm Vô tuyến', reason: 'R04', receiver: 'minh', order: 'HĐ-2026-0035 — đợt giao 2', purpose: 'Lấy trước bộ nguồn đo kiểm hiện trường phục vụ đợt đo tháng 12.',
      project: 'NV-KHCN-2026-014', dxms: null, hd: 'HĐ-2026-0035', note: '', creator: 'minh', created: '2026-11-19 09:00', closed: null,
      files: [{ name: 'De-xuat-lay-hang-truoc-{code}-da-ky.pdf', kind: 'DX', by: 'minh', at: '2026-11-20 14:30' }],
      lines: [{ id: 1, mcode: 'PK-NG-0044', name: 'Bộ nguồn DC di động 48 V / 20 A', uom: 'Bộ', qty: 4, note: '', buy: 'DA_NK', inAt: '2026-11-26', kcs: true, outAt: null, upd: '2026-11-27 10:15' },
        { id: 2, mcode: 'PK-NG-0051', name: 'Ắc quy lithium 48 V 100 Ah', uom: 'Bộ', qty: 4, note: 'Nhà cung cấp giao đợt 3.', buy: 'DA_HD', inAt: null, kcs: false, outAt: null, upd: null }],
      log: [{ line: 1, field: 'Tình trạng', from: 'Đã ký hợp đồng', to: 'Đã nhập kho', by: 'thukho', at: '2026-11-26 15:40', note: 'Nhập kho theo PNK-2026-0951.' },
        { line: 1, field: 'Đã KCS', from: 'Không', to: 'Có', by: 'thukho', at: '2026-11-27 10:15', note: '' }] },
    { unit: 'Nhà máy sản xuất thử nghiệm', reason: 'R02', receiver: 'dvsd', order: '', purpose: 'Lấy trước bàn đo ESD để kịp lắp ráp lô bo mạch tháng 12.',
      project: null, dxms: 'ĐXMS-2026-0139', hd: null, note: '', creator: 'dvsd', created: '2026-11-25 13:40', closed: null, files: [], log: [],
      lines: [{ id: 1, mcode: 'CCDC-ESD-021', name: 'Bàn đo chống tĩnh điện 1,8 m', uom: 'Cái', qty: 4, note: '', buy: 'DA_DX', inAt: null, kcs: false, outAt: null, upd: null }] },
    { unit: 'Nhà máy sản xuất thử nghiệm', reason: 'R01', receiver: 'dvsd', order: '', purpose: 'Lấy trước kính hiển vi soi mạch 4K cho tổ kiểm tra ngoại quan khi chưa có đề xuất mua.',
      project: null, dxms: null, hd: null, note: '', creator: 'dvsd', created: '2026-11-27 15:10', closed: null, files: [], log: [],
      lines: [P(1, '', 'Kính hiển vi điện tử soi mạch 4K', 'Bộ', 1, '', 'CHUA_DX')] },
    { unit: 'Phòng Chất lượng', reason: 'R01', receiver: 'quang', order: '', purpose: 'Lắp tạm buồng đo phản xạ để nghiệm thu nội bộ trước khi có đề xuất mua sắm chính thức.',
      project: 'NV-KHCN-2026-014', dxms: null, hd: null, note: '', creator: 'quang', created: '2026-11-30 10:10', closed: null, files: [], log: [],
      lines: [{ id: 1, mcode: '', name: 'Tấm hấp thụ sóng dải 1–18 GHz', uom: 'Cái', qty: 40, note: '', buy: 'CHUA_DX', inAt: null, kcs: false, outAt: null, upd: null }] },
    { unit: 'Trung tâm Vô tuyến', reason: 'R03', receiver: 'ngoc', order: '', purpose: 'Lấy trước anten đo chuẩn để hiệu chuẩn buồng đo trước đợt nghiệm thu.',
      project: 'NV-KHCN-2026-006', dxms: 'ĐXMS-2026-0124', hd: null, note: '', creator: 'ngoc', created: '2026-12-01 14:20', closed: null, files: [], log: [],
      lines: [P(1, '', 'Anten loa đo chuẩn 1–18 GHz', 'Bộ', 2, '', 'DA_DT')] },
  ];
  /* PO: asn[].lines theo dòng; gr[].asn = số thứ tự ASN trong PO (1, 2…) — numberAll đổi thành mã ASN. */
  const A = (dn, shipDate, at, note, lines) => ({ dn, shipDate, by: 'thukho', at, note: note || '', files: [], lines: lines.map(([line, qty]) => ({ line, qty })) });
  const R = (code, asn, date, at, note, lines) => ({ code, asn, date, by: 'thukho', at, note: note || '', lines });
  const poSeed = () => [
    { sap: '4500014877', hd: 'HĐ-2025-0203', ncc: 'NCC-000008', kho: 'Kho thiết bị đo kiểm — Hòa Lạc', orderDate: '2026-02-10', due: '2026-04-30', project: null,
      note: '', creator: 'thukho', created: '2026-02-10 10:00', closed: { by: 'system', at: '2026-04-22 15:00', reason: '', manual: false }, files: [],
      lines: [{ id: 1, mcode: 'TB-DO-0910', name: 'Máy thu đo nhiễu EMI 9 kHz – 7 GHz', uom: 'Bộ', qty: 1 }, { id: 2, mcode: 'PK-ANT-0102', name: 'Anten log-periodic 30 MHz – 6 GHz', uom: 'Bộ', qty: 2 }],
      asn: [A('PGH-2604-0315', '2026-04-20', '2026-04-20 09:30', '', [[1, 1], [2, 2]])], gr: [R('PNK-2026-0233', 1, '2026-04-22', '2026-04-22 15:00', '', [G(1, 1), G(2, 2)])] },
    { sap: '4500015302', hd: 'HĐ-2025-0219', ncc: 'NCC-000009', kho: 'Kho sản phẩm mẫu — Nhà máy SXTN', orderDate: '2026-03-15', due: '2026-06-30', project: 'DA-2026-002',
      note: 'Phụ lục 02 điều chỉnh giảm 2 module, nhà cung cấp không giao bù.', creator: 'thukho', created: '2026-03-15 14:00',
      closed: { by: 'thukho', at: '2026-08-15 10:00', reason: 'Điều chỉnh giảm số lượng theo phụ lục hợp đồng', manual: true },
      files: [{ name: 'Bien-ban-kiem-tra-hang-nhap-PNK-2026-0611.pdf', kind: 'BBKT', by: 'thukho', at: '2026-06-26 16:00' }],
      lines: [{ id: 1, mcode: 'SP-RFFE-078', name: 'Module RF front-end băng n78', uom: 'Cái', qty: 40 }, { id: 2, mcode: 'PK-FLT-078', name: 'Bộ lọc khoang băng n78', uom: 'Cái', qty: 40 }],
      asn: [A('PGH-2605-0117', '2026-05-20', '2026-05-20 08:45', 'Đợt 1.', [[1, 20], [2, 20]]), A('PGH-2606-0402', '2026-06-25', '2026-06-25 09:00', 'Đợt 2.', [[1, 20], [2, 20]])],
      gr: [R('PNK-2026-0402', 1, '2026-05-21', '2026-05-21 15:30', '', [G(1, 20), G(2, 20)]),
        R('PNK-2026-0611', 2, '2026-06-26', '2026-06-26 16:00', '2 module không đạt KCS, trả lại nhà cung cấp.', [G(1, 18, 2, 'Không đạt KCS'), G(2, 20)])] },
    { sap: '4500016120', hd: 'HĐ-2026-0021', ncc: 'NCC-000001', kho: 'Kho tổng VHT — Hòa Lạc', orderDate: '2026-04-20', due: '2026-07-30', project: 'NV-KHCN-2025-031',
      note: '', creator: 'thukho', created: '2026-04-20 09:00', closed: { by: 'system', at: '2026-07-22 16:00', reason: '', manual: false }, files: [],
      lines: [{ id: 1, mcode: 'TB-MC-0131', name: 'Máy chủ GPU 8 card', uom: 'Máy', qty: 2 }, { id: 2, mcode: 'TB-LT-0200', name: 'Hệ thống lưu trữ NVMe 200 TB', uom: 'Hệ thống', qty: 1 }],
      asn: [A('PGH-2607-221', '2026-07-22', '2026-07-21 17:00', '', [[1, 2], [2, 1]])], gr: [R('PNK-2026-0705', 1, '2026-07-22', '2026-07-22 16:00', '', [G(1, 2), G(2, 1)])] },
    { sap: '4500016655', hd: 'HĐ-2026-0012', ncc: 'NCC-000003', kho: 'Kho tổng VHT — Hòa Lạc', orderDate: '2026-05-10', due: '2026-07-31', project: 'NV-KHCN-2025-031',
      note: '', creator: 'thukho', created: '2026-05-10 10:30', closed: { by: 'system', at: '2026-07-16 15:00', reason: '', manual: false }, files: [],
      lines: [{ id: 1, mcode: 'TB-TD-0118', name: 'Switch lõi 100G 32 cổng', uom: 'Chiếc', qty: 2 }, { id: 2, mcode: 'TB-TD-0205', name: 'Router biên 5G', uom: 'Chiếc', qty: 2 },
        { id: 3, mcode: 'TB-TD-0310', name: 'Bộ định thời PTP grandmaster', uom: 'Bộ', qty: 1 }],
      asn: [A('PGH-2607-0088', '2026-07-15', '2026-07-15 10:00', '', [[1, 2], [2, 2], [3, 1]])], gr: [R('PNK-2026-0688', 1, '2026-07-16', '2026-07-16 15:00', '', [G(1, 2), G(2, 2), G(3, 1)])] },
    { sap: '4500017733', hd: 'HĐ-2026-0035', ncc: 'NCC-000010', kho: 'Kho thiết bị đo kiểm — Hòa Lạc', orderDate: '2026-07-22', due: '2026-09-30', project: 'NV-KHCN-2026-014',
      note: 'Nhà cung cấp giao thiếu phụ kiện đợt 2, cam kết giao bù trước 15/12.', creator: 'thukho', created: '2026-07-22 14:00', closed: null,
      files: [{ name: 'Bien-ban-kiem-tra-hang-nhap-PNK-2026-0954.pdf', kind: 'BBKT', by: 'thukho', at: '2026-11-26 16:10' }],
      lines: [{ id: 1, mcode: 'PK-NG-0044', name: 'Bộ nguồn di động 2 kW', uom: 'Bộ', qty: 8 }, { id: 2, mcode: 'PK-NG-0060', name: 'Phụ kiện cáp, giá đỡ', uom: 'Bộ', qty: 8 }],
      asn: [A('PGH-2608-012', '2026-08-18', '2026-08-18 09:10', 'Đợt 1 theo hợp đồng.', [[1, 4], [2, 4]]), A('PGH-2611-047', '2026-11-25', '2026-11-25 08:40', 'Đợt 2 (trễ hạn), thiếu 2 bộ phụ kiện.', [[1, 4], [2, 2]])],
      gr: [R('PNK-2026-0812', 1, '2026-08-18', '2026-08-18 15:30', '', [G(1, 4), G(2, 4)]),
        R('PNK-2026-0954', 2, '2026-11-26', '2026-11-26 16:10', '1 bộ phụ kiện cong giá đỡ, trả lại nhà cung cấp.', [G(1, 4), G(2, 1, 1, 'Hàng hỏng, lỗi ngoại quan')])] },
    { sap: '4500017905', hd: 'HĐ-2026-0031', ncc: 'NCC-000002', kho: 'Kho tổng VHT — Hòa Lạc', orderDate: '2026-08-25', due: '2026-10-15', project: null,
      note: '', creator: 'thukho', created: '2026-08-25 09:00', closed: { by: 'system', at: '2026-10-11 16:00', reason: '', manual: false }, files: [],
      lines: [{ id: 1, mcode: 'TB-MC-0144', name: 'Máy trạm Dell Precision 7960', uom: 'Chiếc', qty: 6 }, { id: 2, mcode: 'TB-MN-0301', name: 'Màn hình 32 inch 4K', uom: 'Chiếc', qty: 12 }],
      asn: [A('PGH-2610-0151', '2026-10-10', '2026-10-10 14:00', '', [[1, 6], [2, 12]])], gr: [R('PNK-2026-0899', 1, '2026-10-11', '2026-10-11 16:00', '', [G(1, 6), G(2, 12)])] },
    { sap: '4500018412', hd: 'HĐ-2026-0014', ncc: 'NCC-000002', kho: 'Kho tổng VHT — Hòa Lạc', orderDate: '2026-10-20', due: '2026-12-20', project: null,
      note: 'Giao hai đợt theo tiến độ lắp đặt mạng truyền dẫn thử nghiệm.', creator: 'thukho', created: '2026-10-20 10:00', closed: null, files: [],
      lines: [{ id: 1, mcode: 'TB-TD-0401', name: 'Thiết bị ROADM 400G 20 hướng', uom: 'Bộ', qty: 4 }, { id: 2, mcode: 'PK-TD-0416', name: 'Card transponder 400G', uom: 'Card', qty: 16 }],
      asn: [A('PGH-2612-1187', '2026-12-01', '2026-12-01 16:20', 'Đợt 1: 2 bộ ROADM, toàn bộ card.', [[1, 2], [2, 16]])], gr: [] },
    { sap: '4500018250', hd: 'HĐ-2026-0003', ncc: 'NCC-000004', kho: 'Kho thiết bị đo kiểm — Hòa Lạc', orderDate: '2026-10-28', due: '2026-11-25', project: 'DA-2026-002',
      note: 'Nhà cung cấp báo tải điện tử hết hàng, dự kiến giao bù tháng 12.', creator: 'thukho', created: '2026-10-28 15:20', closed: null, files: [],
      lines: [{ id: 1, mcode: 'TB-NG-0060', name: 'Nguồn DC lập trình 60 V / 50 A', uom: 'Bộ', qty: 4 }, { id: 2, mcode: 'TB-NG-0061', name: 'Tải điện tử DC 600 W', uom: 'Bộ', qty: 4 }],
      asn: [A('PGH-2611-0390', '2026-11-20', '2026-11-20 08:30', 'Thiếu 2 tải điện tử.', [[1, 4], [2, 2]])], gr: [R('PNK-2026-0938', 1, '2026-11-21', '2026-11-21 10:00', '', [G(1, 4), G(2, 2)])] },
    { sap: '4500018377', hd: 'HĐ-2026-0039', ncc: 'NCC-000003', kho: 'Kho dự án vô tuyến — Tòa nhà R&D', orderDate: '2026-11-15', due: '2027-01-20', project: 'NV-KHCN-2026-014',
      note: 'Giao theo hai đợt; đợt 2 kèm cài đặt và đào tạo.', creator: 'thukho', created: '2026-11-15 09:40', closed: null, files: [],
      lines: [{ id: 1, mcode: 'TB-DO-0950', name: 'Bộ kiểm thử giao thức O-RAN fronthaul', uom: 'Bộ', qty: 1 }, { id: 2, mcode: 'TB-DO-0951', name: 'Bộ mô phỏng O-DU / O-RU', uom: 'Bộ', qty: 1 }],
      asn: [A('PGH-2611-0412', '2026-11-19', '2026-11-19 15:00', 'Đợt 1.', [[1, 1]])], gr: [R('PNK-2026-0941', 1, '2026-11-20', '2026-11-20 16:00', '', [G(1, 1)])] },
    { sap: '4500018466', hd: 'HĐ-2026-0016', ncc: 'NCC-000001', kho: 'Kho tổng VHT — Hòa Lạc', orderDate: '2026-11-28', due: '2026-12-28', project: 'NV-KHCN-2025-031',
      note: '', creator: 'thukho', created: '2026-11-28 10:15', closed: null, files: [],
      lines: [{ id: 1, mcode: 'PK-QG-0401', name: 'Module quang QSFP-DD 400G LR4', uom: 'Cái', qty: 24 }, { id: 2, mcode: 'PK-QG-0005', name: 'Dây nhảy quang LC-LC 5 m', uom: 'Sợi', qty: 100 }], asn: [], gr: [] },
  ];
  /* Đánh mã theo ngày tạo (cũ → mới), thay {code} trong tên tệp; ASN đánh mã theo thời điểm ghi nhận trên mọi PO. */
  const pad = (pre, n) => `${pre}-${String(n).padStart(6, '0')}`;
  function numberAll(list, pre) {
    list.sort((a, b) => (a.created < b.created ? -1 : 1)).forEach((x, i) => {
      x.code = pad(pre, i + 1);
      (x.files || []).forEach((f) => { f.name = f.name.replace('{code}', x.code); });
    });
    return list.reverse();
  }
  /* Review 03/12 (#404, #406, #409–#411): phiếu mượn không còn Kho, Đề tài / dự án ở đầu phiếu — mỗi dòng hàng có Mã Sloc (kho) và Đề tài dự án (chọn nhiều);
     Đơn vị yêu cầu đổi thành Người nhận quản lý tài sản (đơn vị lấy theo người nhận); dòng hàng có đơn giá. Dữ liệu mẫu cũ chuyển sang cấu trúc mới tại đây. */
  function mtV3(x) {
    x.lines.forEach((l) => {
      l.kho = x.kho; l.projects = x.project ? [x.project] : []; l.price = D.QLTS.prices[l.mcode] || 0; delete l.origin;
    });
    x.receiver = x.creator;
    const p = D.personas.find((y) => y.id === x.receiver); if (p) x.unit = p.unit; // đơn vị theo người nhận (P-QLTS-14)
    delete x.kho; delete x.project;
    return x;
  }
  /* Review 04/12 #495: danh mục dùng chung của phân hệ — Hàng hoá, Đơn vị tính (thêm / sửa / xoá khi chưa tích hợp SAP, P-QLTS-15).
     Dữ liệu mẫu gom từ số dư tồn kho, PO, phiếu mượn / lấy hàng trước; đơn giá theo bảng giá mẫu (P-QLTS-13). */
  const GROUP_OF = [['TB-', 'Thiết bị'], ['PK-', 'Phụ kiện'], ['VT-', 'Vật tư linh kiện'], ['CCDC-', 'Công cụ dụng cụ'], ['SP-', 'Sản phẩm mẫu']];
  D.QLTS.itemGroups = GROUP_OF.map((g) => g[1]);
  const uomCode = (name) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  function hangSeed(o) {
    const M = new Map(), add = (mcode, name, uom) => { if (mcode && !M.has(mcode)) M.set(mcode, { mcode, name, uom }); };
    o.ton0.forEach((t) => add(t.mcode, t.name, t.uom));
    o.po.forEach((x) => x.lines.forEach((l) => add(l.mcode, l.name, l.uom)));
    o.mt.concat(o.lt).forEach((x) => x.lines.forEach((l) => add(l.mcode, l.name, l.uom)));
    return [...M.values()].sort((a, b) => (a.mcode < b.mcode ? -1 : 1)).map((h) => ({ code: h.mcode, name: h.name, uom: h.uom,
      group: (GROUP_OF.find(([p]) => h.mcode.startsWith(p)) || [, 'Thiết bị'])[1], price: D.QLTS.prices[h.mcode] || 0, sap: '', desc: '', active: true, created: '2026-09-01 08:00' }));
  }
  function dvtSeed(hang) {
    const names = [...new Set(D.QLTS.uoms.concat(hang.map((h) => h.uom)))];
    const DESC = { 'Hệ thống': 'Thiết bị gồm nhiều thành phần lắp đặt đồng bộ', Card: 'Card mở rộng lắp vào thiết bị', Hộp: 'Linh kiện đóng hộp, khay, cuộn' };
    return names.map((name) => ({ code: uomCode(name), name, desc: DESC[name] || '', active: true, created: '2026-09-01 08:00' }));
  }
  D.QLTS.seed = () => {
    const o = seedAll(); o.hang = hangSeed(o); o.dvt = dvtSeed(o.hang);
    return o;
  };
  function seedAll() {
    const po = numberAll(poSeed(), 'PO');
    po.flatMap((x) => x.asn).sort((a, b) => (a.at < b.at ? -1 : 1)).forEach((a, i) => { a.code = pad('ASN', i + 1); });
    po.forEach((x) => x.gr.forEach((g) => { g.asn = x.asn[g.asn - 1].code; }));
    return {
      mt: numberAll(mtSeed(), 'MT').map(mtV3),
      lt: numberAll(ltSeed(), 'LT'),
      po,
      /* Danh mục kho (menu Quản lý kho). sap = mã kho SAP (plant / storage location) khi tích hợp. */
      kho: [
        { code: 'KHO-HL-01', name: 'Kho tổng VHT — Hòa Lạc', type: 'Kho tổng', unit: 'Phòng Quản lý tài sản', keeper: 'thukho', sap: '1100-HL01', addr: 'Khu Công nghệ cao Hòa Lạc, Thạch Thất, Hà Nội', active: true, note: '', created: '2026-01-05 08:00' },
        { code: 'KHO-HL-02', name: 'Kho thiết bị đo kiểm — Hòa Lạc', type: 'Kho thiết bị đo kiểm', unit: 'Phòng Quản lý tài sản', keeper: 'thukho', sap: '1100-HL02', addr: 'Tòa nhà R&D, Khu Công nghệ cao Hòa Lạc', active: true, note: 'Thiết bị đo cho mượn theo phiếu mượn trả.', created: '2026-01-05 08:00' },
        { code: 'KHO-LHL-01', name: 'Kho vật tư linh kiện — Láng Hòa Lạc', type: 'Kho vật tư linh kiện', unit: 'Phòng Quản lý tài sản', keeper: 'khoch', sap: '1100-LHL1', addr: 'Km 29 Đại lộ Thăng Long, Thạch Thất, Hà Nội', active: true, note: '', created: '2026-01-05 08:00' },
        { code: 'KHO-NM-01', name: 'Kho sản phẩm mẫu — Nhà máy SXTN', type: 'Kho thành phẩm', unit: 'Nhà máy sản xuất thử nghiệm', keeper: 'thukho', sap: '1100-NM01', addr: 'Nhà xưởng A2, Khu Công nghệ cao Hòa Lạc', active: true, note: 'Sản phẩm mẫu sau nghiên cứu, mẫu KCS.', created: '2026-02-02 08:30' },
        { code: 'KHO-RD-01', name: 'Kho dự án vô tuyến — Tòa nhà R&D', type: 'Kho đơn vị', unit: 'Trung tâm Vô tuyến', keeper: 'thukho', sap: '1100-RD01', addr: 'Tầng 2, Tòa nhà R&D, Khu Công nghệ cao Hòa Lạc', active: true, note: 'Thiết bị đo chuyên dụng của dự án vô tuyến.', created: '2026-03-12 10:00' },
        { code: 'KHO-CL-01', name: 'Kho Phòng Chất lượng — Tòa nhà VHT', type: 'Kho đơn vị', unit: 'Phòng Chất lượng', keeper: 'quang', sap: '', addr: 'Tầng 3, Tòa nhà VHT, 380 Lạc Long Quân, Hà Nội', active: false, note: 'Ngừng từ 01/10/2026, hàng chuyển về Kho thiết bị đo kiểm.', created: '2026-02-10 09:00' },
      ],
      /* Số dư tồn kho đầu kỳ 01/09/2026 (thật: đồng bộ tồn SAP MM — P-QLTS-10). Phát sinh sau đó tính từ phiếu nhập kho (PO) và giao / trả / xuất kho của phiếu mượn. */
      ton0: [
        ['Kho thiết bị đo kiểm — Hòa Lạc', 'TB-DO-0412', 'Máy phát tín hiệu vector R&S SMBV100B', 'Bộ', 2], ['Kho thiết bị đo kiểm — Hòa Lạc', 'PK-RF-0031', 'Bộ chia công suất RF 2 đường 6 GHz', 'Cái', 10],
        ['Kho thiết bị đo kiểm — Hòa Lạc', 'TB-DO-0207', 'Máy phân tích phổ Keysight N9020B', 'Bộ', 3], ['Kho thiết bị đo kiểm — Hòa Lạc', 'PK-RF-0012', 'Bộ suy hao RF 30 dB', 'Cái', 20],
        ['Kho thiết bị đo kiểm — Hòa Lạc', 'PK-RF-0105', 'Cáp RF SMA-SMA 1 m', 'Sợi', 80], ['Kho thiết bị đo kiểm — Hòa Lạc', 'PK-NG-0044', 'Bộ nguồn di động 2 kW', 'Bộ', 0],
        ['Kho thiết bị đo kiểm — Hòa Lạc', 'TB-DO-0315', 'Máy hiện sóng Tektronix MSO64 6 GHz', 'Bộ', 4], ['Kho thiết bị đo kiểm — Hòa Lạc', 'PK-RF-0220', 'Đầu đo công suất RF 18 GHz', 'Cái', 8],
        ['Kho thiết bị đo kiểm — Hòa Lạc', 'TB-DO-0701', 'Máy phân tích phổ cầm tay FieldFox N9952B', 'Bộ', 3], ['Kho thiết bị đo kiểm — Hòa Lạc', 'TB-DO-0611', 'Máy đo công suất RF cầm tay', 'Cái', 6],
        ['Kho thiết bị đo kiểm — Hòa Lạc', 'TB-DO-0520', 'Máy phân tích mạng vector R&S ZNB20', 'Bộ', 2],
        ['Kho tổng VHT — Hòa Lạc', 'CCDC-ESD-021', 'Bàn đo chống tĩnh điện 1,8 m', 'Cái', 6], ['Kho tổng VHT — Hòa Lạc', 'CCDC-ESD-034', 'Vòng đeo tay chống tĩnh điện', 'Cái', 40],
        ['Kho tổng VHT — Hòa Lạc', 'TB-MC-0118', 'Máy chủ Dell PowerEdge R750', 'Chiếc', 4], ['Kho tổng VHT — Hòa Lạc', 'PK-MC-0201', 'Ổ SSD NVMe 3,84 TB', 'Cái', 16],
        ['Kho tổng VHT — Hòa Lạc', 'SP-RRU-5G-02', 'Module RRU 5G băng n78 (mẫu)', 'Bộ', 5], ['Kho tổng VHT — Hòa Lạc', 'PK-RF-0107', 'Cáp RF N-N 2 m', 'Sợi', 30],
        ['Kho tổng VHT — Hòa Lạc', 'TB-TD-0118', 'Switch lõi 100G 32 cổng', 'Chiếc', 1], ['Kho tổng VHT — Hòa Lạc', 'PK-QG-0005', 'Dây nhảy quang LC-LC 5 m', 'Sợi', 120],
        ['Kho tổng VHT — Hòa Lạc', 'SP-BBU-5G-01', 'Khối xử lý băng gốc BBU 5G (mẫu)', 'Bộ', 4],
        ['Kho vật tư linh kiện — Láng Hòa Lạc', 'CCDC-HAN-014', 'Trạm hàn khò Quick 861DW', 'Bộ', 4], ['Kho vật tư linh kiện — Láng Hòa Lạc', 'VT-LK-2210', 'Tụ gốm 100 nF 0402 (cuộn 10.000)', 'Hộp', 50],
        ['Kho vật tư linh kiện — Láng Hòa Lạc', 'VT-LK-3305', 'Vi điều khiển STM32H7 (khay 100)', 'Hộp', 30], ['Kho vật tư linh kiện — Láng Hòa Lạc', 'VT-LK-4102', 'Đầu nối RF SMA cái hàn mạch (túi 50)', 'Hộp', 40],
        ['Kho vật tư linh kiện — Láng Hòa Lạc', 'CCDC-HAN-021', 'Kính hiển vi soi mạch 3D', 'Bộ', 3], ['Kho vật tư linh kiện — Láng Hòa Lạc', 'CCDC-DO-008', 'Đồng hồ vạn năng Fluke 87V', 'Cái', 10],
        ['Kho sản phẩm mẫu — Nhà máy SXTN', 'SP-RRU-4G-03', 'Module RRU 4G băng 1800 (mẫu)', 'Bộ', 6], ['Kho sản phẩm mẫu — Nhà máy SXTN', 'SP-ANT-M01', 'Anten Massive MIMO 64T64R (mẫu)', 'Bộ', 2],
        ['Kho dự án vô tuyến — Tòa nhà R&D', 'TB-DO-0805', 'Bộ mô phỏng kênh vô tuyến Keysight PROPSIM', 'Bộ', 1], ['Kho dự án vô tuyến — Tòa nhà R&D', 'PK-RF-0330', 'Bộ ghép định hướng 20 dB', 'Cái', 10],
      ].map(([kho, mcode, name, uom, qty]) => ({ kho, mcode, name, uom, qty, date: '2026-09-01', note: '' })), // #495: số dư sửa được ở Quản lý tồn kho
    };
  }

  /* ---------- Điểm chưa chốt (hiện trong nút (i) của màn) ---------- */
  Object.assign(D.openPoints, {
    'P-QLTS-01': { scr: 'QLTS', q: 'Vai trò và phân quyền của 3 luồng (Đơn vị yêu cầu, Thủ kho, Cán bộ quản lý tài sản) và phạm vi dữ liệu mỗi vai thấy.', def: 'GIẢ LẬP: mọi người dùng lập đề xuất của đơn vị mình; Thủ kho, chuyên viên / Trưởng phòng Quản lý tài sản cập nhật giao / trả, tiến độ, nợ hàng, đóng phiếu và xem toàn bộ. Thật: quyền theo chức danh (IAM), phạm vi theo đơn vị.' },
    'P-QLTS-02': { scr: 'QLTS', q: 'Biểu mẫu export (đề xuất mượn, biên bản giao hàng, biên bản nhận hàng, đề xuất lấy hàng trước, biên bản kiểm tra hàng nhập kho) — chờ anh Trí gửi (BBLV 01/12 mục 3.1).', def: 'GIẢ LẬP: nút Export tải tệp .docx đặt tên theo mã phiếu; thật: sinh từ mẫu Word (engine văn bản đầu ra như ĐTMS) khi có mẫu.' },
    'P-QLTS-03': { scr: 'QLTS', q: 'Đóng phiếu thủ công: có ghi nhận số lượng trả / xuất kho cho phần còn nợ không, hay chỉ đổi trạng thái? (Phiếu mượn trả: đã chốt bỏ đóng thủ công — review 04/12 #490, D-172; còn áp dụng cho Lấy hàng trước, PO.)', def: 'GIẢ LẬP (Lấy hàng trước, PO): giữ nguyên lịch sử thực tế, đánh dấu dòng "Đã trả đủ" / "Đã xuất kho" kèm cờ đóng thủ công, lý do, người đóng; báo cáo tách riêng dòng đóng thủ công (RP-BR11).' },
    'P-QLTS-04': { scr: 'QLTS', q: 'Lấy hàng trước có theo dõi nhập / xuất kho từng phần theo số lượng không?', def: 'GIẢ LẬP: chỉ theo mốc hoàn thành từng dòng (đã nhập kho, đã KCS, đã xuất kho) như BBLV; chưa tính số lượng từng phần.' },
    'P-QLTS-05': { scr: 'QLTS', q: 'Nợ hàng theo phiếu NXK (BBLV 01/12 §2.4) hiểu là theo dõi chuỗi đơn hàng mua PO → thông báo giao hàng của NCC (ASN) → phiếu nhập kho (chỉ đạo 02/12). PO, ASN, phiếu nhập kho lấy từ đâu khi chưa tích hợp SAP?', def: 'GIẢ LẬP: Thủ kho lập PO trên hệ thống từ hợp đồng ĐTMS (dòng hàng lấy từ danh mục hàng của hợp đồng), ghi ASN theo phiếu giao hàng của NCC, ghi phiếu nhập kho kèm số chứng từ SAP. Thật: đồng bộ PO và phiếu nhập kho (GR) từ SAP MM; ASN nhập trên hệ thống hoặc cổng nhà cung cấp.' },
    'P-QLTS-09': { scr: 'QLTS', q: 'Bản đầu có "Nợ hàng xuất kho" (kho xuất thiếu cho đơn vị nhận). Sau khi đổi sang chuỗi PO → ASN → nhập kho, khách còn cần theo dõi nợ xuất kho không?', def: 'GIẢ LẬP: tạm bỏ. Hàng đơn vị lấy dùng trước theo dõi ở Lấy hàng trước, hàng mượn theo dõi ở Mượn trả. Cần thì thêm loại chứng từ xuất kho thiếu vào cùng khuôn.' },
    'P-QLTS-10': { scr: 'QLTS', q: 'Tồn kho lấy từ SAP hay hệ thống tự tính? Đã cho mượn có trừ vào tồn sổ sách không?', def: 'GIẢ LẬP: tồn sổ sách = số dư đầu kỳ + nhập kho đạt theo PO − xuất kho; đang cho mượn tách riêng (vẫn thuộc sổ sách kho); tồn thực tế tại kho = sổ sách − đang cho mượn. Thật: số dư và nhập / xuất đồng bộ SAP MM, hệ thống chỉ cộng phần cho mượn.' },
    'P-QLTS-11': { scr: 'QLTS', q: 'Việc của tôi khi phân hệ không có luồng duyệt: việc nào hiện cho ai?', def: 'GIẢ LẬP: việc sinh từ trạng thái phiếu. Thủ kho: giao hàng phiếu mượn, theo dõi trả quá hạn, cập nhật tiến độ lấy hàng trước, nhập kho theo ASN, đôn đốc NCC giao bù PO quá hạn. Đơn vị: trả hàng mượn quá hạn, tải tờ trình đã ký.' },
    'P-QLTS-12': { scr: 'QLTS', q: 'Danh mục kho do phân hệ quản lý hay đồng bộ từ SAP (plant / storage location)? Ai được thêm, sửa, ngừng kho?', def: 'GIẢ LẬP: menu Danh mục dùng chung › Quản lý kho của phân hệ (review 04/12 #495); Chỉ huy Kho, Thủ kho thêm / sửa / ngừng hoạt động; xoá chỉ khi kho chưa có tồn và chưa có phiếu. Mã kho SAP nhập tay để đối chiếu.' },
    'P-QLTS-15': { scr: 'QLTS', q: 'Review 04/12 #495: Danh mục dùng chung của phân hệ (hàng hoá, đơn vị tính, kho, số dư tồn kho) đang thêm / sửa / xoá tay vì chưa tích hợp SAP. Khi tích hợp, danh mục nào khoá sửa tay và đồng bộ một chiều từ SAP MM? Hàng hoá, đơn vị tính có gộp với Danh mục dùng chung toàn hệ thống (SCR-68 Đơn vị tính) không?', def: 'GIẢ LẬP: nhóm menu "Danh mục dùng chung" ngay trong phân hệ (D-172), Chỉ huy Kho / Thủ kho / chuyên viên Phòng Quản lý tài sản thêm / sửa / xoá; xoá khi chưa dùng, đã dùng thì ngừng hoạt động. Số dư tồn nhập tay, phát sinh tự tính. Thật: đồng bộ vật tư, kho, tồn từ SAP MM, khoá sửa tay.' },
    'P-QLTS-13': { scr: 'QLTS', q: 'Đơn giá hàng hoá (Tổng tiền phiếu mượn, giá trị tồn kho — review 03/12 #399, #415) lấy từ đâu: giá bình quân SAP, giá hợp đồng mua hay nhập tay?', def: 'GIẢ LẬP: đơn giá theo mã hàng (danh mục giá mẫu), tự điền khi chọn mã hàng ở phiếu mượn, sửa được; giá trị tồn = tồn sổ sách × đơn giá. Thật: giá bình quân vật tư đồng bộ SAP MM.' },
    'P-QLTS-14': { scr: 'QLTS', q: 'Review 03/12 #409: "Người nhận quản lý tài sản" thay "Đơn vị yêu cầu" — đơn vị của phiếu (phạm vi xem, báo cáo công nợ theo đơn vị) có lấy theo đơn vị của người nhận không? Loại trả "Lập phiếu xuất" có bắt buộc nhập Mã phiếu không?', def: 'GIẢ LẬP: chọn người nhận (bắt buộc), đơn vị tự lấy theo người nhận, chỉ xem; báo cáo vẫn lọc theo đơn vị. Lập phiếu xuất bắt buộc nhập Mã phiếu xuất để đối chiếu SAP.' },
    'P-QLTS-06': { scr: 'QLTS', q: 'Liên kết với ĐTMS: lấy hàng trước chọn ĐXMS / hợp đồng liên quan để theo dõi tiến độ mua; đơn hàng mua (PO) lập từ hợp đồng ĐTMS. Khách đã đồng ý cách liên kết này chưa?', def: 'GIẢ LẬP: chọn ĐXMS / hợp đồng từ ĐTMS (không bắt buộc); lý do lấy hàng trước và tình trạng mua gợi ý theo hồ sơ đã chọn, thủ kho vẫn sửa được. Thật: API đọc ĐXMS / hợp đồng của ĐTMS.' },
    'P-QLTS-07': { scr: 'QLTS', q: 'Tên phân hệ: "Quản lý tài sản" (BBLV) hay "Quản lý hàng hóa đề tài dự án" (thẻ COMING_SOON trong danh sách phân hệ của core-fe)?', def: 'GIẢ LẬP: dùng "Quản lý tài sản", thay thẻ COMING_SOON trong Danh sách phân hệ.' },
    'P-QLTS-08': { scr: 'QLTS', q: 'Mã phiếu (MT-/LT-/PO-/ASN- + 6 số) và mã hàng hóa: dùng mã SAP hay mã nội bộ khi chưa tích hợp?', def: 'GIẢ LẬP: mã phiếu MT-000001…; mã hàng nhập tay (không bắt buộc) — khi tích hợp SAP chọn từ danh mục vật tư (DC-01).' },
  });
})();
