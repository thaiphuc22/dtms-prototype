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
    khos: ['Kho tổng VHT — Hòa Lạc', 'Kho thiết bị đo kiểm — Hòa Lạc', 'Kho vật tư linh kiện — Láng Hòa Lạc'],
    uoms: ['Cái', 'Bộ', 'Chiếc', 'Sợi', 'Mét', 'Hộp', 'Kg'],
    /* Mục đích mượn — BBLV 01/12 / MT-BR05: ba giá trị khách cung cấp. */
    purposes: { MUON: 'Mượn có thời hạn và sẽ hoàn trả', KCS: 'Mượn KCS', LAY_SD: 'Lấy hàng để sử dụng và chờ làm thủ tục xuất kho sau' },
    /* Lý do lấy hàng trước — LT-BR04 (bốn lý do khách quy định); tình trạng mua khởi tạo theo lý do (LT-BR05). */
    reasons: { R01: 'Chưa có đề xuất mua', R02: 'Đã có đề xuất mua nhưng chưa chọn đối tác', R03: 'Đã chọn đối tác nhưng chưa có hợp đồng', R04: 'Đã ký hợp đồng nhưng chưa nhập kho' },
    buySt: { CHUA_DX: 'Chưa có đề xuất mua', DA_DX: 'Đã có đề xuất mua', DA_DT: 'Đã chọn đối tác', DA_HD: 'Đã ký hợp đồng', DA_NK: 'Đã nhập kho' },
    buyOfReason: { R01: 'CHUA_DX', R02: 'DA_DX', R03: 'DA_DT', R04: 'DA_HD' },
    nhKinds: { NHAP: 'Nợ hàng nhập kho', XUAT: 'Nợ hàng xuất kho' },
    docKinds: { DX: 'Đề xuất đã trình ký', BBG: 'Biên bản giao hàng', BBN: 'Biên bản nhận hàng', BBBG: 'Biên bản bàn giao', KHAC: 'Hồ sơ khác' },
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
    nh: [
      { code: 'NH-000003', kind: 'XUAT', slip: 'PXK-2026-1187', slipDate: '2026-11-21', party: 'Trung tâm Vô tuyến', kho: 'Kho tổng VHT — Hòa Lạc', project: 'NV-KHCN-2026-014',
        note: 'Kho chưa đủ hàng khi xuất, nợ lại phần thiếu.', creator: 'thukho', created: '2026-11-21 15:00', files: [],
        lines: [{ id: 1, mcode: 'PK-RF-0105', name: 'Cáp RF SMA-SMA 1 m', uom: 'Sợi', req: 50, given0: 30, note: '' }, 
          { id: 2, mcode: 'PK-RF-0012', name: 'Bộ suy hao RF 30 dB', uom: 'Cái', req: 10, given0: 6, note: '' }],
        tx: [{ id: 1, line: 1, qty: 10, date: '2026-11-28', by: 'thukho', at: '2026-11-28 10:30', note: '' }] },
      { code: 'NH-000002', kind: 'NHAP', slip: 'PNK-2026-0954', slipDate: '2026-11-26', party: 'Công ty TNHH Thiết bị Đo lường Sao Việt', kho: 'Kho thiết bị đo kiểm — Hòa Lạc', project: null,
        note: 'Nhà cung cấp giao thiếu theo hợp đồng HĐ-2026-0035, cam kết giao bù trước 15/12.', creator: 'thukho', created: '2026-11-26 16:10', files: [],
        lines: [{ id: 1, mcode: 'PK-NG-0051', name: 'Ắc quy lithium 48 V 100 Ah', uom: 'Bộ', req: 12, given0: 8, note: '' }], tx: [] },
      { code: 'NH-000001', kind: 'XUAT', slip: 'PXK-2026-1098', slipDate: '2026-10-15', party: 'Nhà máy sản xuất thử nghiệm', kho: 'Kho vật tư linh kiện — Láng Hòa Lạc', project: 'DA-2026-002',
        note: '', creator: 'thukho', created: '2026-10-15 09:20', files: [{ name: 'Bien-ban-ban-giao-NH-000001.pdf', kind: 'BBBG', by: 'thukho', at: '2026-11-05 14:00' }],
        lines: [{ id: 1, mcode: 'VT-LK-2210', name: 'Tụ gốm 100 nF 0402 (cuộn 10.000)', uom: 'Hộp', req: 20, given0: 15, note: '' }],
        tx: [{ id: 1, line: 1, qty: 3, date: '2026-10-28', by: 'thukho', at: '2026-10-28 10:00', note: '' }, { id: 2, line: 1, qty: 2, date: '2026-11-05', by: 'thukho', at: '2026-11-05 14:00', note: '' }] },
    ],
  });

  /* ---------- Điểm chưa chốt (hiện trong nút (i) của màn) ---------- */
  Object.assign(D.openPoints, {
    'P-QLTS-01': { scr: 'QLTS', q: 'Vai trò và phân quyền của 3 luồng (Đơn vị yêu cầu, Thủ kho, Cán bộ quản lý tài sản) và phạm vi dữ liệu mỗi vai thấy.', def: 'GIẢ LẬP: mọi người dùng lập đề xuất của đơn vị mình; Thủ kho, chuyên viên / Trưởng phòng Quản lý tài sản cập nhật giao / trả, tiến độ, nợ hàng, đóng phiếu và xem toàn bộ. Thật: quyền theo chức danh (IAM), phạm vi theo đơn vị.' },
    'P-QLTS-02': { scr: 'QLTS', q: 'Biểu mẫu export (đề xuất mượn, biên bản giao hàng, biên bản nhận hàng, đề xuất lấy hàng trước, biên bản bàn giao nợ hàng) — chờ anh Trí gửi (BBLV 01/12 mục 3.1).', def: 'GIẢ LẬP: nút Export tải tệp .docx đặt tên theo mã phiếu; thật: sinh từ mẫu Word (engine văn bản đầu ra như ĐTMS) khi có mẫu.' },
    'P-QLTS-03': { scr: 'QLTS', q: 'Đóng phiếu thủ công: có ghi nhận số lượng trả / xuất kho cho phần còn nợ không, hay chỉ đổi trạng thái?', def: 'GIẢ LẬP: giữ nguyên lịch sử thực tế, đánh dấu dòng "Đã trả đủ" / "Đã xuất kho" kèm cờ đóng thủ công, lý do, người đóng; báo cáo tách riêng dòng đóng thủ công (RP-BR11).' },
    'P-QLTS-04': { scr: 'QLTS', q: 'Lấy hàng trước có theo dõi nhập / xuất kho từng phần theo số lượng không?', def: 'GIẢ LẬP: chỉ theo mốc hoàn thành từng dòng (đã nhập kho, đã KCS, đã xuất kho) như BBLV; chưa tính số lượng từng phần.' },
    'P-QLTS-05': { scr: 'QLTS', q: 'Nợ hàng NXK: bên nợ / bên được nợ xác định theo từng dòng hay cả giao dịch?', def: 'GIẢ LẬP: theo cả giao dịch — Nợ hàng xuất kho: kho nợ đơn vị nhận; Nợ hàng nhập kho: bên giao (nhà cung cấp / đơn vị) nợ kho.' },
    'P-QLTS-06': { scr: 'QLTS', q: 'Liên kết với ĐTMS: lấy hàng trước chọn ĐXMS / hợp đồng liên quan để theo dõi tiến độ mua; nợ hàng nhập kho chọn hợp đồng. Khách đã đồng ý cách liên kết này chưa?', def: 'GIẢ LẬP: chọn ĐXMS / hợp đồng từ ĐTMS (không bắt buộc); lý do lấy hàng trước và tình trạng mua gợi ý theo hồ sơ đã chọn, thủ kho vẫn sửa được. Thật: API đọc ĐXMS / hợp đồng của ĐTMS.' },
    'P-QLTS-07': { scr: 'QLTS', q: 'Tên phân hệ: "Quản lý tài sản" (BBLV) hay "Quản lý hàng hóa đề tài dự án" (thẻ COMING_SOON trong danh sách phân hệ của core-fe)?', def: 'GIẢ LẬP: dùng "Quản lý tài sản", thay thẻ COMING_SOON trong Danh sách phân hệ.' },
    'P-QLTS-08': { scr: 'QLTS', q: 'Mã phiếu (MT-/LT-/NH- + 6 số) và mã hàng hóa: dùng mã SAP hay mã nội bộ khi chưa tích hợp?', def: 'GIẢ LẬP: mã phiếu MT-000001…; mã hàng nhập tay (không bắt buộc) — khi tích hợp SAP chọn từ danh mục vật tư (DC-01).' },
  });
})();
