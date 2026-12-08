/* Dữ liệu MỚI của phân hệ Quản trị (quy trình, ma trận, eForm, DMDC, thông báo, trình ký) (`quan-tri`) — T77 S3 (D-129). BA của phân hệ sửa tệp này, không thêm vào js/data.js.
   Nạp ngay sau data.js / sx-data.js (index.html), trước flow.js và các màn: đọc / bổ sung window.D được.
   Mẫu:
     D.menu.find((g) => g.label === "<nhóm menu>").children.push({ label: "<mục mới>", path: "<route>" });
     D.openPoints["P-QT-01"] = { scr: "SCR-…", q: "<câu hỏi>", def: "GIẢ LẬP …" };
   Màn mới đăng ký route ở tệp màn của phân hệ: (window.AppRoutes = window.AppRoutes || []).push({ match, active, render }) — xem js/app.js. */
(function () {
  const D = window.D; // eslint-disable-line no-unused-vars
  /* 08/12/2026 — Quản trị quy trình dùng chung toàn VHT (thiết kế docs/quy-trinh-chung/thiet-ke-service-quy-trinh.md của cds-vht; người dùng chọn "chuyển hẳn").
     Phân hệ dùng service (mã = subsystemCode, tenant Camunda riêng). Tên theo Danh sách Phân hệ (phan-he.js). */
  D.qtApps = {
    KHCN: { name: 'Quản trị khoa học công nghệ', tenant: 'khcn', client: 'svc-khcn-workflow', status: 'ACTIVE', since: '15/10/2026' },
    DTMS: { name: 'Đầu tư mua sắm', tenant: 'dtms', client: 'svc-dtms', status: 'ACTIVE', since: '01/07/2026' },
    SX: { name: 'Quản lý sản xuất', tenant: 'sx', client: 'svc-sx', status: 'ACTIVE', since: '01/12/2026' },
    QLTS: { name: 'Quản lý tài sản', tenant: 'qlts', client: 'svc-qlts', status: 'INACTIVE', since: '' },
    HRTOOL: { name: 'Quản lý nhân công', tenant: '', client: '', status: 'INACTIVE', since: '' },
  };
  /* Nhóm menu Quản lý quy trình (Quản lý quy trình, Ma trận hành động, Giám sát tiến trình) rời menu ĐTMS — vào qua thẻ Quản trị quy trình ở Danh sách Phân hệ (khung qt). */
  const qtGroup = D.menu.findIndex((g) => g.label === 'Quản lý quy trình' && (g.children || []).some((c) => c.path === 'quy-trinh'));
  if (qtGroup >= 0) D.menu.splice(qtGroup, 1);

  /* Danh mục nghiệp vụ mẫu. rules: prio (nhỏ trước), cond (FEEL trên biến ngữ cảnh; '' = quy tắc mặc định), proc (mã quy trình), pin (phiên bản ghim; null = mới nhất),
     from (hiệu lực từ), on (đang dùng). used = số hồ sơ đã chọn quy trình qua nghiệp vụ (dữ liệu mẫu) — > 0 thì không xóa được, chỉ ngừng sử dụng. */
  const KHOI = { name: 'khoi', label: 'Khối chủ trì', type: 'enum', values: [['KHOI_1', 'Khối 1'], ['KHOI_2', 'Khối 2'], ['KHOI_3', 'Khối 3'], ['CO_QUAN', 'Khối cơ quan']] };
  const KHCN_CALL = 'Tạo hồ sơ nhiệm vụ — be/workflow ProfileService.createProfile';
  const rule = (proc, extra) => Object.assign({ prio: 99, cond: '', proc, pin: null, from: '15/10/2026', on: true }, extra);
  const khcn = (code, name, o) => Object.assign({ app: 'KHCN', code, name, parent: '', desc: '', calledBy: KHCN_CALL, status: 'ACTIVE', ctx: [], rules: [rule(code)], used: 0, updated: '15/10/2026' }, o);
  D.qtSeed = {
    businesses: [
      khcn('RD01.01', 'Quy trình xét duyệt Chủ trương cấp Cơ sở', { used: 6 }),
      khcn('RD01.02', 'Quy trình xét duyệt Chủ trương cấp Tập đoàn', { used: 3 }),
      khcn('RD02.01', 'Quy trình xét duyệt Nhiệm vụ KHCN cấp Cơ sở', { used: 14, ctx: [KHOI], updated: '01/12/2026',
        desc: 'Từ 01/12/2026 Khối 1 thí điểm quy trình hồ sơ điện tử; các khối khác giữ quy trình hiện hành.',
        rules: [rule('RD02.01-TD', { prio: 1, cond: 'khoi = "KHOI_1"', from: '01/12/2026' }), rule('RD02.01')] }),
      khcn('RD02.02', 'Quy trình xét duyệt Nhiệm vụ KHCN cấp Tập đoàn', { used: 9, updated: '20/11/2026',
        desc: 'Phiên bản 2 (20/11) đang chờ Ban KHCN rà soát — giữ phiên bản 1 tới khi duyệt.', rules: [rule('RD02.02', { pin: 1 })] }),
      ...[['RD04.01', 'Quy trình điều chỉnh chủ nhiệm đề tài qua cơ quan KHCN cấp Cơ sở'], ['RD04.02', 'Quy trình điều chỉnh nội dung, dự toán không tăng tổng dự toán qua Hội đồng KHCN cấp Cơ sở'],
        ['RD04.03', 'Quy trình điều chỉnh mục tiêu, tăng dự toán nhưng không vượt chủ trương qua Hội đồng xây dựng điều chỉnh cấp Cơ sở'], ['RD04.04', 'Quy trình xét tạm dừng nhiệm vụ KHCN cấp Cơ sở'],
        ['RD04.05', 'Quy trình xét dừng nhiệm vụ KHCN cấp Cơ sở'], ['RD05.01', 'Quy trình nghiệm thu nhiệm vụ KHCN cấp Cơ sở'], ['RD06.01', 'Quy trình quyết toán nhiệm vụ KHCN cấp Cơ sở']]
        .map(([c, n]) => khcn(c, n, { parent: 'RD02.01', used: c === 'RD04.02' ? 2 : c === 'RD05.01' ? 1 : 0 })),
      ...[['RD04.06', 'Quy trình điều chỉnh chủ nhiệm đề tài qua cơ quan KHCN cấp Tập đoàn'], ['RD04.07', 'Quy trình điều chỉnh nội dung, dự toán không tăng tổng dự toán qua Hội đồng KHCN cấp Tập đoàn'],
        ['RD04.08', 'Quy trình điều chỉnh mục tiêu, tăng dự toán nhưng không vượt chủ trương qua Hội đồng xây dựng điều chỉnh cấp Tập đoàn'], ['RD04.09', 'Quy trình xét tạm dừng nhiệm vụ KHCN cấp Tập đoàn'],
        ['RD04.10', 'Quy trình xét dừng nhiệm vụ KHCN cấp Tập đoàn'], ['RD05.02', 'Quy trình nghiệm thu nhiệm vụ KHCN cấp Tập đoàn'], ['RD06.02', 'Quy trình quyết toán nhiệm vụ KHCN cấp Tập đoàn']]
        .map(([c, n]) => khcn(c, n, { parent: 'RD02.02' })),
      khcn('RD07', 'Quản lý danh mục dịch vụ, sản phẩm nghiên cứu', { calledBy: 'Danh mục sản phẩm nghiên cứu — be/workflow ResearchProductService' }),
      khcn('RD08.01', 'Quy trình xây dựng công nghệ lõi', { calledBy: '' }),
      khcn('RD08.02', 'Quy trình thẩm định đề xuất công bố bài báo khoa học', { calledBy: '' }),
      khcn('RD08.03', 'Quy trình đăng ký tài sản trí tuệ (sáng chế)', { calledBy: '' }),
      khcn('RD09', 'Quản lý, tổng hợp thông tin', { calledBy: '' }),
      { app: 'DTMS', code: 'MS01', name: 'Phê duyệt đề xuất mua sắm', parent: '', calledBy: 'Gửi ĐXMS — be/dtms ProposalService (thay proposal.process-id)', status: 'ACTIVE', ctx: [], used: 31, updated: '01/07/2026',
        desc: 'Luồng con MS01.01 / .02 / .03 rẽ trong quy trình theo giá trị ĐXMS (cổng sau bước 10, 48) — không chọn ở đây.', rules: [rule('MS01', { from: '01/07/2026' })] },
      { app: 'DTMS', code: 'MS02', name: 'Điều chỉnh đề xuất mua sắm', parent: 'MS01', calledBy: 'Lập điều chỉnh ĐXMS — be/dtms (thay proposal.adjust-process-id)', status: 'ACTIVE', ctx: [], used: 4, updated: '15/07/2026',
        desc: 'Nhánh MS02.01 / .02 / .03 theo giá trị sau điều chỉnh, có thể đổi nhánh giữa chừng (DG-MS02 §B.6) — rẽ trong BPMN, không chọn ở đây.', rules: [rule('MS02', { from: '15/07/2026' })] },
      { app: 'DTMS', code: 'KDT_CT', name: 'Phê duyệt chủ trương khoản đầu tư', parent: '', calledBy: 'Lưu hồ sơ chủ trương KĐT — be/dtms InvestmentService (thay investment.policy-process-id)', status: 'ACTIVE', ctx: [], used: 7, updated: '04/08/2026',
        desc: 'Nhóm KĐT (MS13 / MS14 / MS15) do DMN bước 13 đặt trong quy trình.', rules: [rule('MS13', { from: '04/08/2026' })] },
      { app: 'DTMS', code: 'KDT_DA', name: 'Phê duyệt dự án đầu tư', parent: 'KDT_CT', calledBy: 'Chuyển luồng hồ sơ KĐT — be/dtms InvestmentService (thay investment.approval-process-id)', status: 'ACTIVE', ctx: [], used: 2, updated: '04/08/2026',
        rules: [rule('MS14', { from: '04/08/2026' })] },
      { app: 'DTMS', code: 'KDT_DC_CT', name: 'Điều chỉnh chủ trương khoản đầu tư', parent: 'KDT_CT', calledBy: 'Điều chỉnh chủ trương KĐT (YC-DC-KDT, T113) — chưa code', status: 'INACTIVE', ctx: [], used: 0, updated: '08/12/2026',
        desc: 'Chờ BPMN điều chỉnh chủ trương KĐT.', rules: [] },
      { app: 'DTMS', code: 'KHLCNT', name: 'Lập và phê duyệt kế hoạch lựa chọn nhà thầu', parent: '', calledBy: 'Khởi tạo KHLCNT — be/dtms', status: 'ACTIVE', ctx: [], used: 5, updated: '01/10/2026', rules: [rule('MS18', { from: '01/10/2026' })] },
      { app: 'DTMS', code: 'LCNT', name: 'Tổ chức lựa chọn nhà thầu', parent: 'KHLCNT', calledBy: 'Mở gói thầu — be/dtms', status: 'ACTIVE', ctx: [], used: 3, updated: '01/10/2026', rules: [rule('MS19', { from: '01/10/2026' })] },
    ],
    /* Lần gọi mẫu (phân hệ gọi resolve) — kết quả tính lại bằng chính bộ chọn của SCR-QT-03 khi nạp. */
    calls: [
      ['07/12/2026 10:02', 'KHCN', 'RD02.01', { khoi: 'KHOI_2' }, 'svc-khcn-workflow'],
      ['07/12/2026 09:14', 'KHCN', 'RD02.01', { khoi: 'KHOI_1' }, 'svc-khcn-workflow'],
      ['06/12/2026 15:40', 'DTMS', 'MS02', {}, 'svc-dtms'],
      ['06/12/2026 08:31', 'DTMS', 'KDT_DC_CT', {}, 'svc-dtms'],
      ['05/12/2026 14:20', 'KHCN', 'RD02.02', {}, 'svc-khcn-workflow'],
      ['05/12/2026 11:05', 'KHCN', 'RD02.01', {}, 'svc-khcn-workflow'],
      ['04/12/2026 16:47', 'DTMS', 'MS01', {}, 'svc-dtms'],
    ],
  };
  Object.assign(D.openPoints, {
    'P-QT-03': { q: 'Service Quản trị quy trình dùng chung là service mới tách từ be/workflow hay be/workflow kiêm; ai khởi chạy instance (phân hệ hay service chung)', src: 'Thiết kế service quản trị quy trình, Q-1, Q-2',
      def: 'GIẢ LẬP — service mới (mã nguồn tách từ phần quản trị của be/workflow); service chỉ chọn quy trình (resolve), phân hệ tự khởi chạy instance với biến khởi tạo của mình', scr: 'SCR-QT-04' },
    'P-QT-04': { q: 'Mã quyền của phân hệ Quản trị quy trình dùng chung (đề xuất QTC00–QTC04) do IAM cấp theo module nào', src: 'Thiết kế, Q-8; màn business-management của bpmn-fe đang mượn quyền module QT00',
      def: 'GIẢ LẬP — dùng mã quyền sẵn có: QT00 / QT01 xem, QT02 sửa nghiệp vụ và quy tắc, QT03 quản lý phân hệ đăng ký (như Đồng bộ từ Camunda)', scr: 'SCR-QT-01' },
    'P-QT-05': { q: 'Quản trị có bị giới hạn theo phân hệ không (người quản trị ĐTMS chỉ thấy nghiệp vụ ĐTMS)', src: 'Thiết kế, Q-6',
      def: 'GIẢ LẬP — người có quyền thấy nghiệp vụ, quy trình của mọi phân hệ (cột / lọc Phân hệ). Thật: phạm vi phân hệ gán cho người dùng, BE lọc theo subsystemCode', scr: 'SCR-QT-01' },
    'P-QT-06': { q: 'KHCN: cấp Cơ sở và cấp Tập đoàn khác nhau về cấu trúc quy trình hay chỉ khác người tham gia (gộp được thành một nghiệp vụ / một quy trình có cổng không)', src: 'Thiết kế, Q-4; md_business_code của be/workflow',
      def: 'GIẢ LẬP — giữ mỗi mã RD một nghiệp vụ, mỗi nghiệp vụ một quy trình (cấp đã nằm trong mã, không cần điều kiện)', scr: 'SCR-QT-01' },
    'P-QT-07': { q: 'RD08 tách thành RD08.01 Công nghệ lõi / RD08.02 Bài báo / RD08.03 Sáng chế theo tài liệu khách không; RD03 Thực hiện nhiệm vụ có vào danh mục không', src: 'Thiết kế, Q-5; tài liệu KHCN khách gửi (thư mục RD08.01–03, RD03.06)',
      def: 'GIẢ LẬP — RD08 tách 3 mã; RD03 chưa đưa vào (BE còn chặn loại hồ sơ Thực hiện)', scr: 'SCR-QT-01' },
    'P-QT-08': { q: 'Có giữ ràng buộc "một quy trình chỉ gắn một nghiệp vụ đang bật" như wf_business không', src: 'Thiết kế, Q-3; be/workflow BusinessService.ensureWorkflowNotTaken (08/12)',
      def: 'GIẢ LẬP — không giữ: một quy trình dùng chung được cho nhiều nghiệp vụ; màn Chi tiết quy trình… chỉ cảnh báo khi lưu', scr: 'SCR-QT-02' },
    'P-QT-09': { q: 'Đổi quy tắc chọn quy trình có cần người khác duyệt (người sửa khác người duyệt) không', src: 'Thiết kế, Q-7',
      def: 'GIẢ LẬP — không duyệt; lưu là có hiệu lực theo ngày hiệu lực, mọi thay đổi ghi Lịch sử thay đổi', scr: 'SCR-QT-02' },
  });
  /* 01/12/2026 — service thông báo dùng chung toàn VHT (thiết kế docs/thong-bao/thiet-ke-service-thong-bao.md của cds-vht, câu Q-3, Q-6). */
  Object.assign(D.openPoints, {
    'P-QT-01': { q: 'Chuông thông báo ở mỗi ứng dụng (ĐTMS, Sản xuất, KHCN, Quản lý nhân công) hiện thông báo của mọi phân hệ hay chỉ của phân hệ đang mở', src: 'Thiết kế service thông báo dùng chung, câu Q-3; vht-notification-bell (core-fe) hiện không lọc appCode',
      def: 'GIẢ LẬP — hiện thông báo của mọi phân hệ trong một danh sách như vht-notification-bell hiện có; bấm thông báo của phân hệ khác thì mở ứng dụng đó (ctaLink). Prototype sinh thông báo giao việc / nhắc hạn từ việc đang chờ của phân hệ đang mở theo mẫu In-app, thông báo phân hệ khác là dữ liệu mẫu đã đọc; số trên chuông giữ bằng số việc chờ (thật: số chưa đọc của hộp thư)', scr: 'Chuông (topbar), SCR-88' },
    'P-QT-02': { q: 'Ai quản trị mẫu thông báo của phân hệ nào: một Quản trị hệ thống chung cho toàn VHT hay quản trị riêng từng phân hệ', src: 'Thiết kế service thông báo dùng chung, câu Q-6; quyền MTB00–MTB05 của repo-khcn-bpmn-fe',
      def: 'GIẢ LẬP — Quản trị hệ thống thấy và sửa mẫu của mọi phân hệ (cột, bộ lọc Phân hệ); người dùng khác chỉ phân hệ đang mở (Sản xuất trong phân hệ Sản xuất, ĐTMS ở các màn còn lại). Thật: quyền MTB00–MTB05 + phạm vi phân hệ gán cho người dùng, BE lọc app_code', scr: 'SCR-88, SCR-89' },
  });
})();
