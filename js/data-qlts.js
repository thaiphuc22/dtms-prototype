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
    khos: ['Kho tổng VHT — Hòa Lạc', 'Kho thiết bị đo kiểm — Hòa Lạc', 'Kho vật tư linh kiện — Láng Hòa Lạc'],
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
  };

  /* ---------- Dữ liệu mẫu (đặt lại bằng Reset dữ liệu mẫu) ---------- */
  const L = (id, mcode, name, uom, qty, origin, note) => ({ id, mcode, name, uom, qty, origin: origin || '', note: note || '' });
  D.QLTS.seed = () => ({
    mt: [
      { code: 'MT-000006', unit: 'Trung tâm Vô tuyến', purpose: 'MUON', start: '2026-11-28', due: '2026-12-26', project: 'NV-KHCN-2026-014', kho: 'Kho thiết bị đo kiểm — Hòa Lạc',
        note: 'Phục vụ đo kiểm trạm gNodeB thế hệ 2 tại phòng lab tầng 6.', creator: 'minh', created: '2026-11-27 09:12', closed: null, files: [],
        lines: [L(1, 'TB-DO-0412', 'Máy phát tín hiệu vector R&S SMBV100B', 'Bộ', 1, 'Hàng tồn kho dự án NV-KHCN-2024-009'), L(2, 'PK-RF-0031', 'Bộ chia công suất RF 2 đường 6 GHz', 'Cái', 4, 'Hàng tồn kho dùng chung')], tx: [] },
      { code: 'MT-000005', unit: 'Nhà máy sản xuất thử nghiệm', purpose: 'MUON', start: '2026-10-05', due: '2026-10-30', project: null, kho: 'Kho tổng VHT — Hòa Lạc',
        note: 'Mượn bàn đo ESD tạm thời trong thời gian chờ mua sắm.', creator: 'dvsd', created: '2026-10-03 14:20', files: [{ name: 'De-xuat-muon-MT-000005-da-ky.pdf', kind: 'DX', by: 'dvsd', at: '2026-10-04 10:02' }],
        closed: { by: 'thukho', at: '2026-11-18 16:40', reason: 'Đơn vị đã hoàn tất thủ tục xuất kho ngoài hệ thống', manual: true },
        lines: [L(1, 'CCDC-ESD-021', 'Bàn đo chống tĩnh điện 1,8 m', 'Cái', 2, 'Hàng tồn kho dùng chung'), L(2, 'CCDC-ESD-034', 'Vòng đeo tay chống tĩnh điện', 'Cái', 10, 'Hàng tồn kho dùng chung')],
        tx: [{ id: 1, type: 'GIAO', line: 1, qty: 2, date: '2026-10-05', by: 'thukho', at: '2026-10-05 08:30', note: '' }, { id: 2, type: 'GIAO', line: 2, qty: 10, date: '2026-10-05', by: 'thukho', at: '2026-10-05 08:30', note: '' },
          { id: 3, type: 'TRA', line: 2, qty: 6, date: '2026-10-31', by: 'thukho', at: '2026-10-31 15:10', note: '4 vòng hỏng, đơn vị làm thủ tục xuất kho.' }] },
      { code: 'MT-000004', unit: 'Trung tâm Mạng lõi', purpose: 'LAY_SD', start: '2026-11-24', due: '2026-12-31', project: 'NV-KHCN-2025-031', kho: 'Kho tổng VHT — Hòa Lạc',
        note: 'Lấy máy chủ dự phòng lắp cho cụm thử nghiệm 5G SA, chờ làm thủ tục xuất kho.', creator: 'minh', created: '2026-11-21 10:05', closed: null, files: [],
        lines: [L(1, 'TB-MC-0118', 'Máy chủ Dell PowerEdge R750', 'Chiếc', 2, 'Hàng tồn kho dự án NV-KHCN-2025-031'), L(2, 'PK-MC-0201', 'Ổ SSD NVMe 3,84 TB', 'Cái', 8, 'Hàng tồn kho dự án NV-KHCN-2025-031')], tx: [] },
      { code: 'MT-000003', unit: 'Phòng Chất lượng', purpose: 'KCS', start: '2026-11-17', due: '2026-12-11', project: 'DA-2026-002', kho: 'Kho tổng VHT — Hòa Lạc',
        note: 'Mượn mẫu module RRU để KCS lô sản xuất tháng 11.', creator: 'quang', created: '2026-11-14 15:30', closed: null, files: [{ name: 'De-xuat-muon-KCS-RRU-da-ky.pdf', kind: 'DX', by: 'quang', at: '2026-11-16 09:00' }],
        lines: [L(1, 'SP-RRU-5G-02', 'Module RRU 5G băng n78 (mẫu)', 'Bộ', 3, 'Sản phẩm sau nghiên cứu nhập kho'), L(2, 'PK-RF-0107', 'Cáp RF N-N 2 m', 'Sợi', 6, 'Hàng tồn kho dùng chung')],
        tx: [{ id: 1, type: 'GIAO', line: 1, qty: 2, date: '2026-11-17', by: 'thukho', at: '2026-11-17 09:15', note: 'Còn 1 bộ đang kiểm định, giao sau.' }, { id: 2, type: 'GIAO', line: 2, qty: 6, date: '2026-11-17', by: 'thukho', at: '2026-11-17 09:15', note: '' }] },
      { code: 'MT-000002', unit: 'Trung tâm Vô tuyến', purpose: 'MUON', start: '2026-11-03', due: '2026-11-28', project: 'NV-KHCN-2026-014', kho: 'Kho thiết bị đo kiểm — Hòa Lạc',
        note: 'Đo kiểm thực địa tuyến truyền dẫn vi ba tại Hòa Bình.', creator: 'ngoc', created: '2026-10-30 11:45', closed: null,
        files: [{ name: 'De-xuat-muon-MT-000002-da-ky.pdf', kind: 'DX', by: 'ngoc', at: '2026-11-02 08:40' }, { name: 'Bien-ban-giao-hang-MT-000002.pdf', kind: 'BBG', by: 'thukho', at: '2026-11-04 10:20' }],
        lines: [L(1, 'TB-DO-0207', 'Máy phân tích phổ Keysight N9020B', 'Bộ', 2, 'Hàng tồn kho dự án NV-KHCN-2024-009'), L(2, 'PK-RF-0012', 'Bộ suy hao RF 30 dB', 'Cái', 6, 'Hàng tồn kho dùng chung'),
          L(3, 'PK-RF-0105', 'Cáp RF SMA-SMA 1 m', 'Sợi', 20, 'Hàng tồn kho dùng chung')],
        tx: [{ id: 1, type: 'GIAO', line: 1, qty: 2, date: '2026-11-04', by: 'thukho', at: '2026-11-04 09:30', note: '' }, { id: 2, type: 'GIAO', line: 2, qty: 6, date: '2026-11-04', by: 'thukho', at: '2026-11-04 09:30', note: '' },
          { id: 3, type: 'GIAO', line: 3, qty: 20, date: '2026-11-04', by: 'thukho', at: '2026-11-04 09:30', note: '' },
          { id: 4, type: 'TRA', line: 1, qty: 1, date: '2026-11-25', by: 'thukho', at: '2026-11-25 14:05', note: '' }, { id: 5, type: 'TRA', line: 3, qty: 20, date: '2026-11-25', by: 'thukho', at: '2026-11-25 14:05', note: '' },
          { id: 6, type: 'XK', line: 2, qty: 2, date: '2026-11-26', by: 'thukho', at: '2026-11-26 10:00', note: 'Đơn vị làm thủ tục xuất kho phần suy hao lắp cố định tại trạm.', pxk: 'PXK-2026-1162' }] },
      { code: 'MT-000001', unit: 'Trung tâm Sản xuất', purpose: 'MUON', start: '2026-09-08', due: '2026-10-09', project: 'DA-2026-002', kho: 'Kho vật tư linh kiện — Láng Hòa Lạc',
        note: 'Mượn dụng cụ hàn phục vụ chạy thử dây chuyền lắp ráp.', creator: 'minh', created: '2026-09-05 08:50', files: [{ name: 'Bien-ban-nhan-hang-MT-000001.pdf', kind: 'BBN', by: 'thukho', at: '2026-10-08 16:00' }],
        closed: { by: 'system', at: '2026-10-08 16:02', reason: '', manual: false },
        lines: [L(1, 'CCDC-HAN-014', 'Trạm hàn khò Quick 861DW', 'Bộ', 2, 'Hàng tồn kho dùng chung')],
        tx: [{ id: 1, type: 'GIAO', line: 1, qty: 2, date: '2026-09-08', by: 'thukho', at: '2026-09-08 09:00', note: '' }, { id: 2, type: 'TRA', line: 1, qty: 2, date: '2026-10-08', by: 'thukho', at: '2026-10-08 16:00', note: '' }] },
    ],
    lt: [
      { code: 'LT-000004', unit: 'Phòng Chất lượng', reason: 'R01', receiver: 'quang', order: '', purpose: 'Lắp tạm buồng đo phản xạ để nghiệm thu nội bộ trước khi có đề xuất mua sắm chính thức.',
        project: 'NV-KHCN-2026-014', dxms: null, hd: null, note: '', creator: 'quang', created: '2026-11-30 10:10', closed: null, files: [], log: [],
        lines: [{ id: 1, mcode: '', name: 'Tấm hấp thụ sóng dải 1–18 GHz', uom: 'Cái', qty: 40, note: '', buy: 'CHUA_DX', inAt: null, kcs: false, outAt: null, upd: null }] },
      { code: 'LT-000003', unit: 'Trung tâm Vô tuyến', reason: 'R04', receiver: 'minh', order: 'HĐ-2026-0035 — đợt giao 2', purpose: 'Lấy trước bộ nguồn đo kiểm hiện trường phục vụ đợt đo tháng 12.',
        project: 'NV-KHCN-2026-014', dxms: null, hd: 'HĐ-2026-0035', note: '', creator: 'minh', created: '2026-11-19 09:00', closed: null,
        files: [{ name: 'De-xuat-lay-hang-truoc-LT-000003-da-ky.pdf', kind: 'DX', by: 'minh', at: '2026-11-20 14:30' }],
        lines: [{ id: 1, mcode: 'PK-NG-0044', name: 'Bộ nguồn DC di động 48 V / 20 A', uom: 'Bộ', qty: 4, note: '', buy: 'DA_NK', inAt: '2026-11-26', kcs: true, outAt: null, upd: '2026-11-27 10:15' },
          { id: 2, mcode: 'PK-NG-0051', name: 'Ắc quy lithium 48 V 100 Ah', uom: 'Bộ', qty: 4, note: 'Nhà cung cấp giao đợt 3.', buy: 'DA_HD', inAt: null, kcs: false, outAt: null, upd: null }],
        log: [{ line: 1, field: 'Tình trạng', from: 'Đã ký hợp đồng', to: 'Đã nhập kho', by: 'thukho', at: '2026-11-26 15:40', note: 'Nhập kho theo PNK-2026-0951.' },
          { line: 1, field: 'Đã KCS', from: 'Không', to: 'Có', by: 'thukho', at: '2026-11-27 10:15', note: '' }] },
      { code: 'LT-000002', unit: 'Nhà máy sản xuất thử nghiệm', reason: 'R02', receiver: 'dvsd', order: '', purpose: 'Lấy trước bàn đo ESD để kịp lắp ráp lô bo mạch tháng 12.',
        project: null, dxms: 'ĐXMS-2026-0139', hd: null, note: '', creator: 'dvsd', created: '2026-11-25 13:40', closed: null, files: [], log: [],
        lines: [{ id: 1, mcode: 'CCDC-ESD-021', name: 'Bàn đo chống tĩnh điện 1,8 m', uom: 'Cái', qty: 4, note: '', buy: 'DA_DX', inAt: null, kcs: false, outAt: null, upd: null }] },
      { code: 'LT-000001', unit: 'Trung tâm Mạng lõi', reason: 'R03', receiver: 'minh', order: 'Đơn hàng ĐH-2026-0311', purpose: 'Lấy trước máy chủ cho phòng lab AI, chờ ký hợp đồng.',
        project: 'NV-KHCN-2025-031', dxms: 'ĐXMS-2026-0121', hd: 'HĐ-2026-0021', note: '', creator: 'minh', created: '2026-10-12 09:30', closed: { by: 'system', at: '2026-11-20 11:00', reason: '', manual: false },
        files: [{ name: 'De-xuat-lay-hang-truoc-LT-000001-da-ky.pdf', kind: 'DX', by: 'minh', at: '2026-10-13 08:20' }],
        lines: [{ id: 1, mcode: 'TB-MC-0131', name: 'Máy chủ GPU 8 x H100', uom: 'Chiếc', qty: 2, note: '', buy: 'DA_NK', inAt: '2026-11-12', kcs: true, outAt: '2026-11-20', upd: '2026-11-20 11:00' }],
        log: [{ line: 1, field: 'Tình trạng', from: 'Đã chọn đối tác', to: 'Đã ký hợp đồng', by: 'thukho', at: '2026-10-28 09:00', note: '' },
          { line: 1, field: 'Tình trạng', from: 'Đã ký hợp đồng', to: 'Đã nhập kho', by: 'thukho', at: '2026-11-12 16:20', note: '' },
          { line: 1, field: 'Đã KCS', from: 'Không', to: 'Có', by: 'thukho', at: '2026-11-14 10:00', note: '' },
          { line: 1, field: 'Đã xuất kho', from: 'Không', to: 'Có', by: 'thukho', at: '2026-11-20 11:00', note: 'PXK-2026-1140' }] },
    ],
    /* Danh mục kho (menu Quản lý kho). sap = mã kho SAP (plant / storage location) khi tích hợp. */
    kho: [
      { code: 'KHO-HL-01', name: 'Kho tổng VHT — Hòa Lạc', type: 'Kho tổng', unit: 'Phòng Quản lý tài sản', keeper: 'thukho', sap: '1100-HL01', addr: 'Khu Công nghệ cao Hòa Lạc, Thạch Thất, Hà Nội', active: true, note: '', created: '2026-01-05 08:00' },
      { code: 'KHO-HL-02', name: 'Kho thiết bị đo kiểm — Hòa Lạc', type: 'Kho thiết bị đo kiểm', unit: 'Phòng Quản lý tài sản', keeper: 'thukho', sap: '1100-HL02', addr: 'Tòa nhà R&D, Khu Công nghệ cao Hòa Lạc', active: true, note: 'Thiết bị đo cho mượn theo phiếu mượn trả.', created: '2026-01-05 08:00' },
      { code: 'KHO-LHL-01', name: 'Kho vật tư linh kiện — Láng Hòa Lạc', type: 'Kho vật tư linh kiện', unit: 'Phòng Quản lý tài sản', keeper: 'khoch', sap: '1100-LHL1', addr: 'Km 29 Đại lộ Thăng Long, Thạch Thất, Hà Nội', active: true, note: '', created: '2026-01-05 08:00' },
      { code: 'KHO-CL-01', name: 'Kho Phòng Chất lượng — Tòa nhà VHT', type: 'Kho đơn vị', unit: 'Phòng Chất lượng', keeper: 'quang', sap: '', addr: 'Tầng 3, Tòa nhà VHT, 380 Lạc Long Quân, Hà Nội', active: false, note: 'Ngừng từ 01/10/2026, hàng chuyển về Kho thiết bị đo kiểm.', created: '2026-02-10 09:00' },
    ],
    /* Số dư tồn kho đầu kỳ 01/09/2026 (thật: đồng bộ tồn SAP MM — P-QLTS-10). Phát sinh sau đó tính từ phiếu nhập kho (PO) và giao / trả / xuất kho của phiếu mượn. */
    ton0: [
      ['Kho thiết bị đo kiểm — Hòa Lạc', 'TB-DO-0412', 'Máy phát tín hiệu vector R&S SMBV100B', 'Bộ', 2], ['Kho thiết bị đo kiểm — Hòa Lạc', 'PK-RF-0031', 'Bộ chia công suất RF 2 đường 6 GHz', 'Cái', 10],
      ['Kho thiết bị đo kiểm — Hòa Lạc', 'TB-DO-0207', 'Máy phân tích phổ Keysight N9020B', 'Bộ', 3], ['Kho thiết bị đo kiểm — Hòa Lạc', 'PK-RF-0012', 'Bộ suy hao RF 30 dB', 'Cái', 20],
      ['Kho thiết bị đo kiểm — Hòa Lạc', 'PK-RF-0105', 'Cáp RF SMA-SMA 1 m', 'Sợi', 80], ['Kho thiết bị đo kiểm — Hòa Lạc', 'PK-NG-0044', 'Bộ nguồn di động 2 kW', 'Bộ', 0],
      ['Kho tổng VHT — Hòa Lạc', 'CCDC-ESD-021', 'Bàn đo chống tĩnh điện 1,8 m', 'Cái', 6], ['Kho tổng VHT — Hòa Lạc', 'CCDC-ESD-034', 'Vòng đeo tay chống tĩnh điện', 'Cái', 40],
      ['Kho tổng VHT — Hòa Lạc', 'TB-MC-0118', 'Máy chủ Dell PowerEdge R750', 'Chiếc', 4], ['Kho tổng VHT — Hòa Lạc', 'PK-MC-0201', 'Ổ SSD NVMe 3,84 TB', 'Cái', 16],
      ['Kho tổng VHT — Hòa Lạc', 'SP-RRU-5G-02', 'Module RRU 5G băng n78 (mẫu)', 'Bộ', 5], ['Kho tổng VHT — Hòa Lạc', 'PK-RF-0107', 'Cáp RF N-N 2 m', 'Sợi', 30],
      ['Kho vật tư linh kiện — Láng Hòa Lạc', 'CCDC-HAN-014', 'Trạm hàn khò Quick 861DW', 'Bộ', 4], ['Kho vật tư linh kiện — Láng Hòa Lạc', 'VT-LK-2210', 'Tụ gốm 100 nF 0402 (cuộn 10.000)', 'Hộp', 50],
    ].map(([kho, mcode, name, uom, qty]) => ({ kho, mcode, name, uom, qty })),
    /* Đơn hàng mua (PO) theo hợp đồng ĐTMS → thông báo giao hàng của NCC (ASN) → phiếu nhập kho (PNK). Nợ hàng của NCC = SL đặt − SL đã nhập kho đạt. */
    po: [
      { code: 'PO-000003', sap: '4500018412', hd: 'HĐ-2026-0014', ncc: 'NCC-000002', kho: 'Kho tổng VHT — Hòa Lạc', orderDate: '2026-10-20', due: '2026-12-20', project: null,
        note: 'Giao hai đợt theo tiến độ lắp đặt mạng truyền dẫn thử nghiệm.', creator: 'thukho', created: '2026-10-20 10:00', closed: null, files: [],
        lines: [{ id: 1, mcode: 'TB-TD-0401', name: 'Thiết bị ROADM 400G 20 hướng', uom: 'Bộ', qty: 4 }, { id: 2, mcode: 'PK-TD-0416', name: 'Card transponder 400G', uom: 'Card', qty: 16 }],
        asn: [{ code: 'ASN-000004', dn: 'PGH-2612-1187', shipDate: '2026-12-01', by: 'thukho', at: '2026-12-01 16:20', note: 'Đợt 1: 2 bộ ROADM, toàn bộ card.', files: [],
          lines: [{ line: 1, qty: 2 }, { line: 2, qty: 16 }] }], gr: [] },
      { code: 'PO-000002', sap: '4500017733', hd: 'HĐ-2026-0035', ncc: 'NCC-000010', kho: 'Kho thiết bị đo kiểm — Hòa Lạc', orderDate: '2026-07-22', due: '2026-09-30', project: 'NV-KHCN-2026-014',
        note: 'Nhà cung cấp giao thiếu phụ kiện đợt 2, cam kết giao bù trước 15/12.', creator: 'thukho', created: '2026-07-22 14:00', closed: null,
        files: [{ name: 'Bien-ban-kiem-tra-hang-nhap-PNK-2026-0954.pdf', kind: 'BBKT', by: 'thukho', at: '2026-11-26 16:10' }],
        lines: [{ id: 1, mcode: 'PK-NG-0044', name: 'Bộ nguồn di động 2 kW', uom: 'Bộ', qty: 8 }, { id: 2, mcode: 'PK-NG-0060', name: 'Phụ kiện cáp, giá đỡ', uom: 'Bộ', qty: 8 }],
        asn: [{ code: 'ASN-000002', dn: 'PGH-2608-012', shipDate: '2026-08-18', by: 'thukho', at: '2026-08-18 09:10', note: 'Đợt 1 theo hợp đồng.', files: [], lines: [{ line: 1, qty: 4 }, { line: 2, qty: 4 }] },
          { code: 'ASN-000003', dn: 'PGH-2611-047', shipDate: '2026-11-25', by: 'thukho', at: '2026-11-25 08:40', note: 'Đợt 2 (trễ hạn), thiếu 2 bộ phụ kiện.', files: [], lines: [{ line: 1, qty: 4 }, { line: 2, qty: 2 }] }],
        gr: [{ code: 'PNK-2026-0812', asn: 'ASN-000002', date: '2026-08-18', by: 'thukho', at: '2026-08-18 15:30', note: '', lines: [{ line: 1, qty: 4, rej: 0 }, { line: 2, qty: 4, rej: 0 }] },
          { code: 'PNK-2026-0954', asn: 'ASN-000003', date: '2026-11-26', by: 'thukho', at: '2026-11-26 16:10', note: '1 bộ phụ kiện cong giá đỡ, trả lại nhà cung cấp.', lines: [{ line: 1, qty: 4, rej: 0 }, { line: 2, qty: 1, rej: 1, why: 'Hàng hỏng, lỗi ngoại quan' }] }] },
      { code: 'PO-000001', sap: '4500016120', hd: 'HĐ-2026-0021', ncc: 'NCC-000001', kho: 'Kho tổng VHT — Hòa Lạc', orderDate: '2026-04-20', due: '2026-07-30', project: 'NV-KHCN-2025-031',
        note: '', creator: 'thukho', created: '2026-04-20 09:00', closed: { by: 'system', at: '2026-07-22 16:00', reason: '', manual: false }, files: [],
        lines: [{ id: 1, mcode: 'TB-MC-0131', name: 'Máy chủ GPU 8 card', uom: 'Máy', qty: 2 }, { id: 2, mcode: 'TB-LT-0200', name: 'Hệ thống lưu trữ NVMe 200 TB', uom: 'Hệ thống', qty: 1 }],
        asn: [{ code: 'ASN-000001', dn: 'PGH-2607-221', shipDate: '2026-07-22', by: 'thukho', at: '2026-07-21 17:00', note: '', files: [], lines: [{ line: 1, qty: 2 }, { line: 2, qty: 1 }] }],
        gr: [{ code: 'PNK-2026-0705', asn: 'ASN-000001', date: '2026-07-22', by: 'thukho', at: '2026-07-22 16:00', note: '', lines: [{ line: 1, qty: 2, rej: 0 }, { line: 2, qty: 1, rej: 0 }] }] },
    ],
  });

  /* ---------- Điểm chưa chốt (hiện trong nút (i) của màn) ---------- */
  Object.assign(D.openPoints, {
    'P-QLTS-01': { scr: 'QLTS', q: 'Vai trò và phân quyền của 3 luồng (Đơn vị yêu cầu, Thủ kho, Cán bộ quản lý tài sản) và phạm vi dữ liệu mỗi vai thấy.', def: 'GIẢ LẬP: mọi người dùng lập đề xuất của đơn vị mình; Thủ kho, chuyên viên / Trưởng phòng Quản lý tài sản cập nhật giao / trả, tiến độ, nợ hàng, đóng phiếu và xem toàn bộ. Thật: quyền theo chức danh (IAM), phạm vi theo đơn vị.' },
    'P-QLTS-02': { scr: 'QLTS', q: 'Biểu mẫu export (đề xuất mượn, biên bản giao hàng, biên bản nhận hàng, đề xuất lấy hàng trước, biên bản kiểm tra hàng nhập kho) — chờ anh Trí gửi (BBLV 01/12 mục 3.1).', def: 'GIẢ LẬP: nút Export tải tệp .docx đặt tên theo mã phiếu; thật: sinh từ mẫu Word (engine văn bản đầu ra như ĐTMS) khi có mẫu.' },
    'P-QLTS-03': { scr: 'QLTS', q: 'Đóng phiếu thủ công: có ghi nhận số lượng trả / xuất kho cho phần còn nợ không, hay chỉ đổi trạng thái?', def: 'GIẢ LẬP: giữ nguyên lịch sử thực tế, đánh dấu dòng "Đã trả đủ" / "Đã xuất kho" kèm cờ đóng thủ công, lý do, người đóng; báo cáo tách riêng dòng đóng thủ công (RP-BR11).' },
    'P-QLTS-04': { scr: 'QLTS', q: 'Lấy hàng trước có theo dõi nhập / xuất kho từng phần theo số lượng không?', def: 'GIẢ LẬP: chỉ theo mốc hoàn thành từng dòng (đã nhập kho, đã KCS, đã xuất kho) như BBLV; chưa tính số lượng từng phần.' },
    'P-QLTS-05': { scr: 'QLTS', q: 'Nợ hàng theo phiếu NXK (BBLV 01/12 §2.4) hiểu là theo dõi chuỗi đơn hàng mua PO → thông báo giao hàng của NCC (ASN) → phiếu nhập kho (chỉ đạo 02/12). PO, ASN, phiếu nhập kho lấy từ đâu khi chưa tích hợp SAP?', def: 'GIẢ LẬP: Thủ kho lập PO trên hệ thống từ hợp đồng ĐTMS (dòng hàng lấy từ danh mục hàng của hợp đồng), ghi ASN theo phiếu giao hàng của NCC, ghi phiếu nhập kho kèm số chứng từ SAP. Thật: đồng bộ PO và phiếu nhập kho (GR) từ SAP MM; ASN nhập trên hệ thống hoặc cổng nhà cung cấp.' },
    'P-QLTS-09': { scr: 'QLTS', q: 'Bản đầu có "Nợ hàng xuất kho" (kho xuất thiếu cho đơn vị nhận). Sau khi đổi sang chuỗi PO → ASN → nhập kho, khách còn cần theo dõi nợ xuất kho không?', def: 'GIẢ LẬP: tạm bỏ. Hàng đơn vị lấy dùng trước theo dõi ở Lấy hàng trước, hàng mượn theo dõi ở Mượn trả. Cần thì thêm loại chứng từ xuất kho thiếu vào cùng khuôn.' },
    'P-QLTS-10': { scr: 'QLTS', q: 'Tồn kho lấy từ SAP hay hệ thống tự tính? Đã cho mượn có trừ vào tồn sổ sách không?', def: 'GIẢ LẬP: tồn sổ sách = số dư đầu kỳ + nhập kho đạt theo PO − xuất kho; đang cho mượn tách riêng (vẫn thuộc sổ sách kho); tồn thực tế tại kho = sổ sách − đang cho mượn. Thật: số dư và nhập / xuất đồng bộ SAP MM, hệ thống chỉ cộng phần cho mượn.' },
    'P-QLTS-11': { scr: 'QLTS', q: 'Việc của tôi khi phân hệ không có luồng duyệt: việc nào hiện cho ai?', def: 'GIẢ LẬP: việc sinh từ trạng thái phiếu. Thủ kho: giao hàng phiếu mượn, theo dõi trả quá hạn, cập nhật tiến độ lấy hàng trước, nhập kho theo ASN, đôn đốc NCC giao bù PO quá hạn. Đơn vị: trả hàng mượn quá hạn, tải tờ trình đã ký.' },
    'P-QLTS-12': { scr: 'QLTS', q: 'Danh mục kho do phân hệ quản lý hay đồng bộ từ SAP (plant / storage location)? Ai được thêm, sửa, ngừng kho?', def: 'GIẢ LẬP: Chỉ huy Kho, Thủ kho thêm / sửa / ngừng hoạt động; xoá chỉ khi kho chưa có tồn và chưa có phiếu. Mã kho SAP nhập tay để đối chiếu.' },
    'P-QLTS-06': { scr: 'QLTS', q: 'Liên kết với ĐTMS: lấy hàng trước chọn ĐXMS / hợp đồng liên quan để theo dõi tiến độ mua; đơn hàng mua (PO) lập từ hợp đồng ĐTMS. Khách đã đồng ý cách liên kết này chưa?', def: 'GIẢ LẬP: chọn ĐXMS / hợp đồng từ ĐTMS (không bắt buộc); lý do lấy hàng trước và tình trạng mua gợi ý theo hồ sơ đã chọn, thủ kho vẫn sửa được. Thật: API đọc ĐXMS / hợp đồng của ĐTMS.' },
    'P-QLTS-07': { scr: 'QLTS', q: 'Tên phân hệ: "Quản lý tài sản" (BBLV) hay "Quản lý hàng hóa đề tài dự án" (thẻ COMING_SOON trong danh sách phân hệ của core-fe)?', def: 'GIẢ LẬP: dùng "Quản lý tài sản", thay thẻ COMING_SOON trong Danh sách phân hệ.' },
    'P-QLTS-08': { scr: 'QLTS', q: 'Mã phiếu (MT-/LT-/PO-/ASN- + 6 số) và mã hàng hóa: dùng mã SAP hay mã nội bộ khi chưa tích hợp?', def: 'GIẢ LẬP: mã phiếu MT-000001…; mã hàng nhập tay (không bắt buộc) — khi tích hợp SAP chọn từ danh mục vật tư (DC-01).' },
  });
})();
