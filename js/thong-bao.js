/* Thông báo theo Backlog W1_T10 (T16 B3, plan docs/dtms/prototype-W1T10-backlog-chuan-bi.md §2k).
   Dựng theo source có sẵn: repo-khcn-bpmn-fe features/notification-template, features/notification-channel; core-fe custom/vht-notification
   (chuông); BE be/messages (NotificationTemplateController, NotificationChannelConfigController, bảng notification_event_config cho sự kiện).
   SCR-88 #/mau-thong-bao, SCR-89 #/mau-thong-bao/create | edit/<id> | detail/<id>, SCR-90 #/kenh-thong-bao. SCR-91 Trigger thông báo bỏ theo D-44 (team BA 30/10/2026): sự kiện do BE cấu hình (notification_event_config), không có màn quản trị.
   01/12/2026 — service thông báo dùng chung toàn VHT (thiết kế docs/thong-bao/thiet-ke-service-thong-bao.md ở workspace cds-vht): mẫu, sự kiện gắn phân hệ (app_code);
   khoá mẫu (phân hệ, sự kiện, kênh); chuông hiện thông báo của mọi phân hệ (GIẢ LẬP P-QT-01); phạm vi quản trị theo phân hệ (GIẢ LẬP P-QT-02). */
(function () {
  const D = window.D, Flow = window.Flow, S = window.Screens;
  const { esc, icon, vSelect, badge, toast, vModal } = window.UI;
  const rerender = () => window.App.render();
  const head = (o) => S.head(o);
  const K = () => window.Thau.kit;
  const confirm = (o) => window.Catalog.confirm(o);

  /* ---------- Phân hệ (app_registry của service thông báo) ----------
     [mã, tên trên Danh sách Phân hệ, route mở khi bấm thông báo của phân hệ]. KHCN, Quản lý nhân công chưa dựng → trang Đang phát triển (A7). */
  const APPS = [['DTMS', 'Đầu tư mua sắm', 'viec-cua-toi'], ['SX', 'Quản lý sản xuất', 'sx/viec-cua-toi'], ['KHCN', 'Quản trị khoa học công nghệ', 'ph/he-khcn'], ['HRTOOL', 'Quản lý nhân công', 'ph/he-nhan-cong']];
  const appName = (c) => (APPS.find((a) => a[0] === c) || [c, c])[1];
  /* Người dùng của phân hệ Sản xuất (persona có cờ sx). */
  const sxUser = () => !!(D.personas.find((p) => p.id === Flow.state.persona) || {}).sx;
  const shellApp = () => (sxUser() ? 'SX' : 'DTMS');
  /* GIẢ LẬP P-QT-02: Quản trị hệ thống quản trị mẫu của mọi phân hệ; người khác chỉ mẫu của phân hệ mình (Sản xuất hoặc ĐTMS). Thật: quyền MTB00–MTB05 + phạm vi phân hệ gán cho người dùng, BE lọc app_code. */
  const appsOf = () => { const p = Flow.state.persona; return (p === 'qt' || D.allAccess(p)) ? APPS.map((a) => a[0]) : [shellApp()]; };

  /* ---------- Dữ liệu mẫu ----------
     Mẫu = (phân hệ, sự kiện, kênh). Mã mẫu mặc định <mã sự kiện>_<KÊNH>, chỉ duy nhất trong phân hệ. Cột cuối: phân hệ (trống = DTMS, mã SX_ = SX). */
  const CH = { EMAIL: 'Email', IN_APP: 'In-app', SMS: 'SMS' };
  const CH_CLS = { EMAIL: 'em', IN_APP: 'ia', SMS: 'sm' };
  /* Biến hỗ trợ (SRS 49 BR-TB-01-13…15, Phụ lục 7.4): biến chung + biến riêng của sự kiện (notification_event_config.variables); [ý nghĩa, ví dụ]. */
  const VAR_COMMON = { recipientName: ['Họ và tên người nhận', 'Nguyễn Văn Minh'], ctaLink: ['Đường dẫn mở đối tượng', 'https://…/my-tasks/1234'], ctaButton: ['Nhãn nút mở đối tượng', 'Xem chi tiết'] };
  const VAR_INFO = {
    DTMS: { maHoSo: ['Mã hồ sơ', 'HS-2026-0117'], tenHoSo: ['Tên hồ sơ / đề xuất', 'Mua sắm thiết bị đo kiểm trạm gNodeB thế hệ 2'], loaiHoSo: ['Loại hồ sơ', 'Phê duyệt đề xuất mua sắm'],
      tenQuyTrinh: ['Tên quy trình', 'MS01.01 Đề xuất mua sắm'], tenBuoc: ['Tên bước đang xử lý', 'Chọn căn cứ và nội dung mua sắm'], hanXuLy: ['Hạn xử lý của bước', '05/12/2026 17:00'],
      nguoiXuLy: ['Họ tên người xử lý', 'Nguyễn Văn Minh'], lyDo: ['Lý do trả lại', 'Thiếu báo giá thứ ba'], thoiGianQuaHan: ['Thời gian đã quá hạn', '2 ngày'],
      maDoiTuong: ['Mã đối tượng (yêu cầu báo giá, đề nghị thanh toán, thỏa thuận khung)', 'YCBG-2026-0045'], tenDoiTuong: ['Tên đối tượng', 'Thỏa thuận khung linh kiện RF'],
      maHopDong: ['Mã hợp đồng', 'HĐ-2026-0052'], tenNhaThau: ['Tên nhà thầu', 'Công ty Iota Electronics'], ngayHetHan: ['Ngày hết hạn / hết hiệu lực', '31/12/2026'],
      giaTri: ['Giá trị tiền', '1.250.000.000 VNĐ'], tenDot: ['Tên đợt thanh toán', 'Thanh toán đợt 1'], duongDan: ['Đường dẫn truy cập', 'https://…'] },
    SX: { maHoSo: ['Mã hồ sơ / phiếu / tài liệu', 'BT-2026-003'], tenHoSo: ['Tên hồ sơ / phiếu / tài liệu', 'Lỗi hàn thiếu thiếc chân chip Wi-Fi, lô 5'], tenQuyTrinh: ['Tên luồng', 'Kế hoạch sản xuất'],
      tenBuoc: ['Tên bước / hạng mục', 'Phê duyệt kế hoạch'], maDoiTuong: ['Mã dự án / công việc / vật tư', 'DA-SX-2026-001'], tenDoiTuong: ['Tên dự án / công việc / vật tư', 'Bộ phát VT-25'],
      hanXuLy: ['Hạn xử lý', '05/12/2026 17:00'], ngayHetHan: ['Ngày đến hạn', '20/12/2026'], thoiGianQuaHan: ['Thời gian quá hạn / chậm', '3 ngày'], nguoiXuLy: ['Người xử lý', 'Trần Quốc Việt'],
      giaTri: ['Số lượng còn thiếu', '120 cái'], duongDan: ['Đường dẫn truy cập', 'https://…'] },
    KHCN: { taskCode: ['Mã nhiệm vụ', 'ĐT.2026.015'], taskName: ['Tên nhiệm vụ', 'Nghiên cứu, thiết kế anten mảng pha băng X'], profileCode: ['Mã hồ sơ', 'HS-NV-2026-031'],
      stepName: ['Tên bước', 'Thẩm định thuyết minh'], dueDate: ['Hạn xử lý', '05/12/2026 17:00'], overdueDuration: ['Thời gian đã quá hạn', '2 ngày'],
      pauseStartDate: ['Ngày bắt đầu tạm dừng', '25/11/2026'], pauseEndDate: ['Ngày kết thúc tạm dừng', '25/02/2027'], resumeDate: ['Ngày tiếp tục', '26/02/2027'],
      executionStartMonth: ['Tháng bắt đầu thực hiện', '01/2026'], executionEndMonth: ['Tháng kết thúc thực hiện', '12/2027'], daysBefore: ['Số ngày còn lại trước khi tiếp tục', '3'] },
    HRTOOL: { maNhiemVu: ['Mã nhiệm vụ', 'NV-2026-042'], thang: ['Tháng bảng công', '11/2026'] },
  };
  /* Biến riêng của từng sự kiện ("<phân hệ>:<sự kiện>"). */
  const EV_VARS = {
    'DTMS:TASK_ASSIGNED': 'maHoSo tenHoSo tenQuyTrinh tenBuoc hanXuLy nguoiXuLy duongDan', 'DTMS:TASK_DUE_SOON': 'maHoSo tenHoSo tenBuoc hanXuLy',
    'DTMS:TASK_OVERDUE': 'maHoSo tenHoSo tenBuoc hanXuLy nguoiXuLy thoiGianQuaHan duongDan', 'DTMS:PROFILE_RETURNED': 'maHoSo tenHoSo tenBuoc lyDo',
    'DTMS:PROFILE_APPROVED': 'maHoSo tenHoSo loaiHoSo duongDan', 'DTMS:YCBG_SENT': 'maDoiTuong tenDoiTuong ngayHetHan',
    'DTMS:CONTRACT_GUARANTEE_EXPIRING': 'maHopDong tenNhaThau ngayHetHan', 'DTMS:CONTRACT_MILESTONE_LATE': 'maHopDong tenBuoc thoiGianQuaHan',
    'DTMS:CONTRACT_EXPIRING': 'maHopDong tenNhaThau ngayHetHan', 'DTMS:PAYMENT_REQUEST_SIGNED': 'maDoiTuong maHopDong giaTri', 'DTMS:CONTRACT_PAYMENT_DUE': 'maHopDong tenDoiTuong tenDot giaTri duongDan', 'DTMS:FRAMEWORK_EXPIRING': 'maDoiTuong tenDoiTuong ngayHetHan giaTri',
    'SX:SX_TASK_ASSIGNED': 'maHoSo tenQuyTrinh maDoiTuong tenBuoc hanXuLy', 'SX:SX_WORK_DUE_SOON': 'maDoiTuong tenDoiTuong ngayHetHan',
    'SX:SX_WORK_OVERDUE': 'maDoiTuong tenDoiTuong ngayHetHan thoiGianQuaHan nguoiXuLy duongDan', 'SX:SX_ISSUE_SLA_OVERDUE': 'maHoSo tenHoSo maDoiTuong tenBuoc thoiGianQuaHan nguoiXuLy',
    'SX:SX_PLAN_LATE': 'maDoiTuong tenDoiTuong tenBuoc thoiGianQuaHan', 'SX:SX_MATERIAL_ORDER_DUE': 'maDoiTuong tenDoiTuong ngayHetHan giaTri',
    'SX:SX_ECN_ISSUED': 'maHoSo tenHoSo maDoiTuong', 'SX:SX_SIGN_REQUEST': 'maHoSo tenHoSo',
    'KHCN:TASK_CREATED': 'taskCode taskName profileCode stepName dueDate', 'KHCN:TASK_OVERDUE': 'taskCode taskName profileCode stepName dueDate overdueDuration',
    'KHCN:MISSION_SUSPENDED': 'taskCode taskName pauseStartDate pauseEndDate executionStartMonth executionEndMonth', 'KHCN:MISSION_STOPPED': 'taskCode taskName',
    'HRTOOL:TIMESHEET_PM_CONFIRMED': 'maNhiemVu thang', 'HRTOOL:MISSION_USER_ASSIGNED': 'maNhiemVu',
  };
  /* [tên, ý nghĩa, ví dụ] — biến riêng của sự kiện rồi biến chung (BR-TB-01-14). */
  const varsOf = (app, ev) => (EV_VARS[`${app}:${ev}`] || '').split(' ').filter(Boolean).map((n) => [n].concat((VAR_INFO[app] || {})[n] || ['', '']))
    .concat(Object.entries(VAR_COMMON).map(([n, x]) => [n].concat(x)));
  const T0 = [
    ['TASK_ASSIGNED_IN_APP', 'Giao việc xử lý hồ sơ', 'IN_APP', 'Bạn có việc mới: {{tenBuoc}} - {{maHoSo}}', 'Hồ sơ {{maHoSo}} - {{tenHoSo}} đang chờ bạn xử lý bước {{tenBuoc}}. Hạn xử lý: {{hanXuLy}}.', '12/08/2026'],
    ['TASK_ASSIGNED_EMAIL', 'Giao việc xử lý hồ sơ qua email', 'EMAIL', '[ĐTMS] Hồ sơ {{maHoSo}} chờ bạn xử lý', 'Kính gửi {{nguoiXuLy}},\nHồ sơ {{maHoSo}} - {{tenHoSo}} ({{tenQuyTrinh}}) đang chờ Anh/Chị xử lý bước {{tenBuoc}}.\nHạn xử lý: {{hanXuLy}}.\nTruy cập hệ thống: {{duongDan}}', '12/08/2026'],
    ['TASK_DUE_SOON_IN_APP', 'Nhắc việc sắp đến hạn xử lý', 'IN_APP', 'Sắp đến hạn: {{tenBuoc}} - {{maHoSo}}', 'Bước {{tenBuoc}} của hồ sơ {{maHoSo}} sẽ đến hạn xử lý vào {{hanXuLy}}.', '14/08/2026'],
    ['TASK_OVERDUE_EMAIL', 'Cảnh báo việc quá hạn xử lý', 'EMAIL', '[ĐTMS] Quá hạn xử lý hồ sơ {{maHoSo}}', 'Kính gửi {{nguoiXuLy}},\nBước {{tenBuoc}} của hồ sơ {{maHoSo}} đã quá hạn {{thoiGianQuaHan}}. Đề nghị Anh/Chị hoàn thành xử lý.\nTruy cập hệ thống: {{duongDan}}', '14/08/2026'],
    ['TASK_OVERDUE_SMS', 'Cảnh báo quá hạn xử lý qua tin nhắn', 'SMS', '', '[DTMS] Ho so {{maHoSo}} qua han xu ly buoc {{tenBuoc}} {{thoiGianQuaHan}}.', '14/08/2026', 'INACTIVE'],
    ['PROFILE_RETURNED_IN_APP', 'Hồ sơ bị trả lại', 'IN_APP', 'Hồ sơ {{maHoSo}} bị trả lại', 'Hồ sơ {{maHoSo}} bị trả lại ở bước {{tenBuoc}}. Lý do: {{lyDo}}.', '20/08/2026'],
    ['PROFILE_APPROVED_EMAIL', 'Hồ sơ được phê duyệt', 'EMAIL', '[ĐTMS] Hồ sơ {{maHoSo}} đã được phê duyệt', 'Kính gửi Anh/Chị,\nHồ sơ {{maHoSo}} - {{tenHoSo}} ({{loaiHoSo}}) đã được phê duyệt.\nTruy cập hệ thống: {{duongDan}}', '20/08/2026'],
    ['YCBG_SENT_EMAIL', 'Gửi yêu cầu báo giá đến nhà cung cấp', 'EMAIL', '[Viettel High Tech] Yêu cầu báo giá {{maDoiTuong}}', 'Kính gửi Quý Công ty,\nTổng công ty Công nghiệp Công nghệ cao Viettel đề nghị Quý Công ty gửi báo giá cho danh mục hàng hoá, dịch vụ kèm theo trước ngày {{ngayHetHan}}.', '02/09/2026'],
    ['CONTRACT_GUARANTEE_EXPIRING_EMAIL', 'Bảo đảm thực hiện hợp đồng sắp hết hạn', 'EMAIL', '[ĐTMS] Bảo đảm thực hiện hợp đồng {{maHopDong}} sắp hết hạn', 'Bảo đảm thực hiện hợp đồng {{maHopDong}} với {{tenNhaThau}} hết hiệu lực ngày {{ngayHetHan}} trong khi nghĩa vụ hợp đồng chưa hoàn thành. Đề nghị yêu cầu nhà thầu gia hạn bảo đảm.', '18/09/2026'],
    ['CONTRACT_MILESTONE_LATE_IN_APP', 'Hợp đồng chậm tiến độ', 'IN_APP', 'Hợp đồng {{maHopDong}} chậm tiến độ', 'Mốc {{tenBuoc}} của hợp đồng {{maHopDong}} đã quá hạn {{thoiGianQuaHan}}.', '18/09/2026'],
    ['CONTRACT_EXPIRING_EMAIL', 'Hợp đồng sắp hết hạn', 'EMAIL', '[ĐTMS] Hợp đồng {{maHopDong}} sắp hết hạn', 'Hợp đồng {{maHopDong}} với {{tenNhaThau}} hết hạn ngày {{ngayHetHan}}. Đề nghị rà soát nghĩa vụ còn lại, lập phụ lục gia hạn hoặc chuẩn bị thanh lý.', '18/09/2026'],
    /* T108 L1 (INDEX C20 c, BA 03/12): đến đợt thanh toán theo hợp đồng, email nhắc Đơn vị đề xuất mua sắm tạo yêu cầu chuyển tiền (MS24). */
    ['CONTRACT_PAYMENT_DUE_EMAIL', 'Nhắc đến đợt thanh toán hợp đồng', 'EMAIL', '[ĐTMS] Đến đợt thanh toán hợp đồng {{maHopDong}}', 'Kính gửi Anh/Chị,\nHợp đồng {{maHopDong}} - {{tenDoiTuong}} đã đến đợt {{tenDot}} ({{giaTri}}). Đề nghị đơn vị lập hồ sơ thanh toán (yêu cầu chuyển tiền) trên hệ thống.\nTruy cập: {{duongDan}}', '03/12/2026'],
    ['CONTRACT_PAYMENT_DUE_IN_APP', 'Nhắc đến đợt thanh toán hợp đồng trên ứng dụng', 'IN_APP', 'Đến đợt thanh toán {{maHopDong}}', 'Hợp đồng {{maHopDong}} đã đến đợt {{tenDot}} ({{giaTri}}). Đề nghị lập hồ sơ thanh toán.', '03/12/2026'],
    ['PAYMENT_REQUEST_SIGNED_IN_APP', 'Đề nghị thanh toán đã được ký', 'IN_APP', 'Đề nghị thanh toán {{maDoiTuong}} đã ký', 'Đề nghị thanh toán {{maDoiTuong}} của hợp đồng {{maHopDong}} ({{giaTri}}) đã được ký, chuyển bộ phận tài chính thanh toán.', '25/09/2026'],
    ['FRAMEWORK_EXPIRING_EMAIL', 'Thỏa thuận khung sắp hết hạn', 'EMAIL', '[ĐTMS] Thỏa thuận khung {{maDoiTuong}} sắp hết hạn', 'Thỏa thuận khung {{maDoiTuong}} - {{tenDoiTuong}} hết hạn ngày {{ngayHetHan}}. Giá trị còn lại: {{giaTri}}.', '25/09/2026', 'INACTIVE'],
    /* T71 S12 (D-124): mẫu của phân hệ Quản lý sản xuất — hiện ở #/sx/mau-thong-bao. */
    ['SX_TASK_ASSIGNED_IN_APP', 'Giao việc xử lý hồ sơ sản xuất', 'IN_APP', 'Bạn có việc mới: {{tenBuoc}} - {{maHoSo}}', 'Hồ sơ {{maHoSo}} ({{tenQuyTrinh}}) của dự án {{maDoiTuong}} đang chờ bạn xử lý bước {{tenBuoc}}. Hạn xử lý: {{hanXuLy}}.', '16/11/2026'],
    ['SX_WORK_DUE_SOON_IN_APP', 'Nhắc công việc sắp đến hạn', 'IN_APP', 'Sắp đến hạn: {{tenDoiTuong}}', 'Công việc {{maDoiTuong}} - {{tenDoiTuong}} đến hạn hoàn thành vào {{ngayHetHan}}.', '16/11/2026'],
    ['SX_WORK_OVERDUE_EMAIL', 'Cảnh báo công việc quá hạn', 'EMAIL', '[QLSX] Công việc {{maDoiTuong}} quá hạn', 'Kính gửi {{nguoiXuLy}},\nCông việc {{maDoiTuong}} - {{tenDoiTuong}} đã quá hạn {{thoiGianQuaHan}}. Đề nghị Anh/Chị cập nhật tiến độ.\nTruy cập: {{duongDan}}', '16/11/2026'],
    /* 01/12: chuông nhắc cả công việc quá hạn (khớp số nhắc hạn của Việc của tôi SX) → thêm mẫu In-app. */
    ['SX_WORK_OVERDUE_IN_APP', 'Cảnh báo công việc quá hạn trên ứng dụng', 'IN_APP', 'Quá hạn: {{tenDoiTuong}}', 'Công việc {{maDoiTuong}} - {{tenDoiTuong}} đã quá hạn hoàn thành ({{ngayHetHan}}).', '01/12/2026'],
    ['SX_ISSUE_SLA_OVERDUE_EMAIL', 'Phiếu bất thường quá hạn xử lý', 'EMAIL', '[QLSX] Phiếu bất thường {{maHoSo}} quá hạn', 'Phiếu bất thường {{maHoSo}} - {{tenHoSo}} của dự án {{maDoiTuong}} đã quá thời hạn xử lý {{thoiGianQuaHan}} (bước {{tenBuoc}}, người xử lý {{nguoiXuLy}}).', '16/11/2026'],
    ['SX_PLAN_LATE_IN_APP', 'Hạng mục kế hoạch chậm tiến độ', 'IN_APP', 'Dự án {{maDoiTuong}} chậm tiến độ', 'Hạng mục {{tenBuoc}} của dự án {{maDoiTuong}} - {{tenDoiTuong}} chậm {{thoiGianQuaHan}} so với kế hoạch gốc.', '16/11/2026'],
    ['SX_MATERIAL_ORDER_DUE_IN_APP', 'Vật tư đến hạn đặt hàng', 'IN_APP', 'Vật tư đến hạn đặt hàng - {{maDoiTuong}}', 'Vật tư {{tenDoiTuong}} của dự án {{maDoiTuong}} cần đặt hàng trước {{ngayHetHan}} để kịp ngày cần (còn thiếu {{giaTri}}).', '16/11/2026'],
    ['SX_ECN_ISSUED_EMAIL', 'Ban hành thông báo thay đổi kỹ thuật', 'EMAIL', '[QLSX] Ban hành {{maHoSo}} cho dự án {{maDoiTuong}}', 'Kính gửi Nhà máy, Trung tâm Đảm bảo chất lượng,\nThông báo thay đổi kỹ thuật {{maHoSo}} ({{tenHoSo}}) đã ban hành, áp dụng cho dự án {{maDoiTuong}}. Đề nghị cập nhật tài liệu, thu hồi tài liệu cũ.', '16/11/2026'],
    ['SX_SIGN_REQUEST_IN_APP', 'Yêu cầu ký số tài liệu', 'IN_APP', 'Tài liệu chờ bạn ký số: {{tenHoSo}}', 'Tài liệu {{tenHoSo}} của hồ sơ {{maHoSo}} đang chờ bạn ký số trên ứng dụng MySign.', '16/11/2026'],
    /* 01/12: mẫu của KHCN, HR Tool (đang có trong be/messages, be/hrtool) — cùng màn quản trị khi service thông báo dùng chung. TASK_OVERDUE_EMAIL trùng mã với ĐTMS: được, vì mã chỉ duy nhất trong phân hệ. */
    ['TASK_CREATED_IN_APP', 'Giao việc xử lý nhiệm vụ', 'IN_APP', 'Bạn có việc mới: {{stepName}} - {{taskCode}}', 'Nhiệm vụ {{taskCode}} - {{taskName}} đang chờ bạn xử lý bước {{stepName}}. Hạn xử lý: {{dueDate}}.', '07/10/2026', null, 'KHCN'],
    ['TASK_OVERDUE_EMAIL', 'Cảnh báo nhiệm vụ quá hạn xử lý', 'EMAIL', '[KHCN] Nhiệm vụ {{taskCode}} quá hạn xử lý', 'Kính gửi {{recipientName}},\nBước {{stepName}} của nhiệm vụ {{taskCode}} - {{taskName}} đã quá hạn xử lý ({{dueDate}}).\nXem chi tiết: {{ctaLink}}', '09/10/2026', null, 'KHCN'],
    ['MISSION_SUSPENDED_IN_APP', 'Thông báo tạm dừng nhiệm vụ', 'IN_APP', 'Nhiệm vụ {{taskCode}} tạm dừng', 'Nhiệm vụ {{taskCode}} - {{taskName}} đã tạm dừng từ ngày {{pauseStartDate}} đến ngày {{pauseEndDate}}.', '20/10/2026', null, 'KHCN'],
    ['MISSION_STOPPED_EMAIL', 'Thông báo dừng thực hiện nhiệm vụ', 'EMAIL', '[KHCN] Dừng thực hiện nhiệm vụ {{taskCode}}', 'Kính gửi {{recipientName}},\nNhiệm vụ {{taskCode}} - {{taskName}} đã được quyết định dừng thực hiện.\nXem chi tiết: {{ctaLink}}', '07/10/2026', null, 'KHCN'],
    ['TIMESHEET_PM_CONFIRMED_IN_APP', 'PM xác nhận bảng công', 'IN_APP', 'PM xác nhận bảng công', 'PM đã xác nhận bảng công tháng {{thang}} của nhiệm vụ {{maNhiemVu}}. Kính đề nghị Đ/c kiểm tra thông tin tại đường link {{ctaLink}}', '28/10/2026', null, 'HRTOOL'],
    ['MISSION_USER_ASSIGNED_EMAIL', 'Thêm nhân sự tham gia nhiệm vụ', 'EMAIL', '[HR Tool] Đồng chí được thêm vào nhiệm vụ {{maNhiemVu}}', 'Kính gửi {{recipientName}},\nĐồng chí đã được thêm vào danh sách nhân sự tham gia nhiệm vụ {{maNhiemVu}}. Kính mời đồng chí kiểm tra tại {{ctaLink}}', '28/10/2026', null, 'HRTOOL'],
    ['GIAO_VIEC_EMAIL_2025', 'Giao việc xử lý hồ sơ qua email (mẫu năm 2025)', 'EMAIL', '[ĐTMS] Có hồ sơ chờ xử lý: {{maHoSo}}', 'Kính gửi {{nguoiXuLy}},\nHồ sơ {{maHoSo}} đang chờ Anh/Chị xử lý bước {{tenBuoc}}.\n{{ctaButton}}', '05/08/2026', 'INACTIVE', 'DTMS', 'TASK_ASSIGNED'],
  ].map(([code, name, channel, subject, content, created, status, app, event], i) => ({ id: String(i + 1), app: app || (/^SX_/.test(code) ? 'SX' : 'DTMS'), event: event || code.replace(/_(EMAIL|IN_APP|SMS)$/, ''),
    code, name, channel, subject, content, status: status || 'ACTIVE', createdAt: created }));

  /* Kênh thông báo: bảng notification_channel_config — dùng chung mọi phân hệ. 01/12 (comment #299–#302): bỏ Chỉnh sửa cấu hình, bỏ kênh App;
     kênh Web đổi tên In-app (mã IN_APP) như kênh của mẫu. Ba kênh Email, In-app, SMS, chỉ bật / tắt (gói đặc tả 0101 BR-02). */
  const CH0 = [
    { code: 'EMAIL', name: 'Email', on: true, desc: 'Gửi thư đến hòm thư cá nhân' },
    { code: 'IN_APP', name: 'In-app', on: true, desc: 'Chuông thông báo trên ứng dụng' },
    { code: 'SMS', name: 'SMS', on: false, desc: 'Gửi tin nhắn đến điện thoại di động' },
  ];
  const CH_ICON = {
    EMAIL: '<svg viewBox="0 0 24 24" fill="none"><rect x="2.5" y="4.5" width="19" height="15" rx="3" stroke="currentColor" stroke-width="1.5"/><path d="m3 7 7.6 5.3a2.4 2.4 0 0 0 2.8 0L21 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    SMS: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5v-9Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 9.5h8M8 12.5h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    IN_APP: '<svg viewBox="0 0 24 24" fill="none"><path d="M6 10a6 6 0 1 1 12 0v4l1.5 3h-15L6 14v-4Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 20a2 2 0 0 0 4 0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  };

  /* Sự kiện = notification_event_config, khoá (phân hệ, mã sự kiện): phân hệ gửi yêu cầu thông báo qua cổng chung khi sự kiện xảy ra (EVENT_DRIVEN)
     hoặc job nhắc hạn của phân hệ (SCHEDULED). BE cấu hình, không có màn quản trị (D-44); dùng cho ô Sự kiện của mẫu và khối "Sự kiện sử dụng mẫu".
     Kênh = kênh sự kiện bật (enabled_channels): mẫu chỉ tạo cho các kênh này. */
  const E0 = [
    ['TASK_ASSIGNED', 'Giao việc xử lý bước quy trình', 'DTMS', 'EVENT_DRIVEN', null, null, ['Người xử lý bước'], ['IN_APP', 'EMAIL'], '/my-tasks/{id}', 'Task người dùng được tạo (globalusertask nhánh ĐTMS)'],
    ['TASK_DUE_SOON', 'Nhắc việc sắp đến hạn xử lý', 'DTMS', 'SCHEDULED', 'BEFORE_DUE', 1, ['Người xử lý bước'], ['IN_APP'], '/my-tasks/{id}', 'Hạn xử lý của task (SLA theo bước) — job nhắc hạn be/job'],
    ['TASK_OVERDUE', 'Cảnh báo việc quá hạn xử lý', 'DTMS', 'SCHEDULED', 'AFTER_DUE', 0, ['Người xử lý bước', 'Lãnh đạo đơn vị đề xuất'], ['EMAIL', 'IN_APP', 'SMS'], '/my-tasks/{id}', 'Hạn xử lý của task (SLA theo bước) — job nhắc hạn be/job'],
    ['PROFILE_RETURNED', 'Hồ sơ bị trả lại', 'DTMS', 'EVENT_DRIVEN', null, null, ['Người lập hồ sơ'], ['IN_APP'], '/ho-so/{id}', 'Hành động Trả lại / Không đồng ý của bước duyệt'],
    ['PROFILE_APPROVED', 'Hồ sơ được phê duyệt', 'DTMS', 'EVENT_DRIVEN', null, null, ['Người lập hồ sơ', 'Lãnh đạo đơn vị đề xuất'], ['EMAIL'], '/ho-so/{id}', 'Kết thúc quy trình ở nhánh phê duyệt'],
    ['YCBG_SENT', 'Gửi yêu cầu báo giá đến nhà cung cấp', 'DTMS', 'EVENT_DRIVEN', null, null, ['Nhà cung cấp (ngoài hệ thống)'], ['EMAIL'], '', 'Gửi yêu cầu báo giá đến nhà cung cấp (quy trình ĐXMS, khoản đầu tư)'],
    ['CONTRACT_GUARANTEE_EXPIRING', 'Bảo đảm thực hiện hợp đồng sắp hết hạn', 'DTMS', 'SCHEDULED', 'BEFORE_DUE', 30, ['Đơn vị quản lý hợp đồng', 'Chuyên viên TTMS'], ['EMAIL', 'IN_APP'], '/hop-dong/{id}', 'Ngày hết hiệu lực bảo đảm thực hiện hợp đồng'],
    ['CONTRACT_MILESTONE_LATE', 'Hợp đồng chậm tiến độ', 'DTMS', 'SCHEDULED', 'AFTER_DUE', 1, ['Đơn vị quản lý hợp đồng'], ['IN_APP'], '/hop-dong/{id}', 'Ngày kế hoạch của mốc thực hiện hợp đồng (MS23)'],
    ['CONTRACT_EXPIRING', 'Hợp đồng sắp hết hạn', 'DTMS', 'SCHEDULED', 'BEFORE_DUE', 90, ['Đơn vị quản lý hợp đồng'], ['EMAIL', 'IN_APP'], '/hop-dong/{id}', 'Ngày hết hạn hợp đồng (hợp đồng đang thực hiện)'],
    ['CONTRACT_PAYMENT_DUE', 'Đến đợt thanh toán hợp đồng', 'DTMS', 'SCHEDULED', 'AFTER_DUE', 0, ['Đơn vị đề xuất mua sắm của hợp đồng'], ['EMAIL', 'IN_APP'], '/hop-dong/{id}', 'Đợt thanh toán đủ điều kiện theo kế hoạch thanh toán: mốc căn cứ (MS23) có ngày thực tế; đợt cuối thêm biên bản thanh lý đã ký (MS23.04)'],
    ['PAYMENT_REQUEST_SIGNED', 'Đề nghị thanh toán đã được ký', 'DTMS', 'EVENT_DRIVEN', null, null, ['Phòng Tài chính', 'Đơn vị quản lý hợp đồng'], ['IN_APP'], '/hop-dong/{id}', 'Ký xong đề nghị chuyển tiền (MS24)'],
    ['FRAMEWORK_EXPIRING', 'Thỏa thuận khung sắp hết hạn', 'DTMS', 'SCHEDULED', 'BEFORE_DUE', 90, ['Đơn vị quản lý hợp đồng'], ['EMAIL'], '/thoa-thuan-khung/{id}', 'Ngày hết hạn thỏa thuận khung', 'INACTIVE'],
    /* T71 S12: sự kiện của phân hệ Quản lý sản xuất — luồng D.sxFlows và job quét hạn công việc / SLA / kế hoạch / hạn đặt hàng. */
    ['SX_TASK_ASSIGNED', 'Giao việc xử lý bước quy trình sản xuất', 'SX', 'EVENT_DRIVEN', null, null, ['Người xử lý bước'], ['IN_APP'], '/sx/viec/{id}', 'Việc của luồng sản xuất được tạo'],
    ['SX_WORK_DUE_SOON', 'Nhắc công việc sắp đến hạn', 'SX', 'SCHEDULED', 'BEFORE_DUE', 2, ['Người thực hiện'], ['IN_APP'], '/sx/cong-viec/{id}', 'Hạn hoàn thành − Nhắc trước hạn của công việc'],
    ['SX_WORK_OVERDUE', 'Cảnh báo công việc quá hạn', 'SX', 'SCHEDULED', 'AFTER_DUE', 0, ['Người thực hiện', 'Người giao'], ['EMAIL', 'IN_APP'], '/sx/cong-viec/{id}', 'Hạn hoàn thành của công việc'],
    ['SX_ISSUE_SLA_OVERDUE', 'Phiếu bất thường quá hạn xử lý', 'SX', 'SCHEDULED', 'AFTER_DUE', 0, ['Giám đốc dự án', 'Lãnh đạo Khối'], ['EMAIL', 'IN_APP'], '/sx/bat-thuong/{id}', 'Hạn xử lý theo danh mục Loại bất thường và SLA'],
    ['SX_PLAN_LATE', 'Hạng mục kế hoạch chậm tiến độ', 'SX', 'SCHEDULED', 'AFTER_DUE', 1, ['Giám đốc dự án'], ['IN_APP'], '/sx/du-an/{id}', 'Ngày kết thúc kế hoạch gốc của hạng mục (tab Kế hoạch & mốc)'],
    ['SX_MATERIAL_ORDER_DUE', 'Vật tư đến hạn đặt hàng', 'SX', 'SCHEDULED', 'BEFORE_DUE', 7, ['Giám đốc dự án', 'Sub PM'], ['IN_APP'], '/sx/nhu-cau', 'Hạn đặt hàng của Nhu cầu vật tư (ngày cần − leadtime)'],
    ['SX_ECN_ISSUED', 'Ban hành thông báo thay đổi kỹ thuật', 'SX', 'EVENT_DRIVEN', null, null, ['Nhà máy', 'Đảm bảo chất lượng'], ['EMAIL'], '/sx/thay-doi/{id}', 'Bước 8 luồng Thay đổi kỹ thuật (cấp mã ECN)'],
    ['SX_SIGN_REQUEST', 'Yêu cầu ký số tài liệu', 'SX', 'EVENT_DRIVEN', null, null, ['Người ký'], ['IN_APP'], '/sx/viec/{id}', 'Bước có cấu hình ký số MySign của luồng sản xuất'],
    /* 01/12: sự kiện của KHCN, HR Tool — các job hiện tại của be/messages / be/hrtool, sau khi tách thì phân hệ tự gửi (thiết kế §10). */
    ['TASK_CREATED', 'Giao việc xử lý nhiệm vụ', 'KHCN', 'EVENT_DRIVEN', null, null, ['Người xử lý bước'], ['IN_APP', 'EMAIL'], '/my-tasks/{id}', 'Tạo / giao user task (globalusertask nhánh KHCN)'],
    ['TASK_OVERDUE', 'Cảnh báo nhiệm vụ quá hạn xử lý', 'KHCN', 'SCHEDULED', 'AFTER_DUE', 0, ['Người xử lý bước'], ['IN_APP', 'EMAIL'], '/my-tasks/{id}', 'Hạn xử lý của task — job nhắc hạn be/job'],
    ['MISSION_SUSPENDED', 'Tạm dừng nhiệm vụ', 'KHCN', 'EVENT_DRIVEN', null, null, ['Chủ nhiệm', 'Thành viên tham gia'], ['IN_APP'], '/khcn-profile-management/{id}/view', 'Điều chỉnh tạm dừng nhiệm vụ (workflow)'],
    ['MISSION_STOPPED', 'Dừng thực hiện nhiệm vụ', 'KHCN', 'EVENT_DRIVEN', null, null, ['Chủ nhiệm', 'Thành viên hội đồng'], ['EMAIL', 'IN_APP'], '/khcn-profile-management/{id}/view', 'Quyết định dừng nhiệm vụ (workflow)'],
    ['TIMESHEET_PM_CONFIRMED', 'PM xác nhận bảng công', 'HRTOOL', 'EVENT_DRIVEN', null, null, ['Nhân sự tham gia'], ['IN_APP', 'EMAIL'], '/timesheet', 'PM xác nhận bảng công (be/hrtool)'],
    ['MISSION_USER_ASSIGNED', 'Thêm nhân sự tham gia nhiệm vụ', 'HRTOOL', 'EVENT_DRIVEN', null, null, ['Nhân sự được thêm'], ['EMAIL', 'IN_APP'], '/missions/{id}', 'Nhập file / thêm nhân sự tham gia (be/hrtool)'],
  ].map(([code, name, app, trig, timing, offset, roles, channels, cta, src, status]) => ({ code, name, app, trig, timing, offset, roles, channels, cta, src, status: status || 'ACTIVE' }));

  /* v2 (01/12): mẫu / sự kiện thêm phân hệ — dữ liệu localStorage của bản trước bỏ, dựng lại từ dữ liệu mẫu. */
  const KEY = 'dtms-proto-thong-bao-v2';
  let U = null;
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const load = () => { try { U = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { U = null; }
    if (!U) U = { t: clone(T0), ch: CH0.map((c) => ({ code: c.code, on: c.on })), ev: clone(E0), read: {} };
    if (!U.read) U.read = {};
    /* Kênh lưu từ bản trước (WEB / APP): thêm kênh mới theo mã, bỏ kênh không còn. */
    CH0.filter((c) => !U.ch.some((x) => x.code === c.code)).forEach((c) => U.ch.push({ code: c.code, on: c.on }));
    U.ch = U.ch.filter((x) => CH0.some((c) => c.code === x.code));
    /* Dữ liệu lưu từ bản trước: bổ sung sự kiện / mẫu mới theo (phân hệ, mã). */
    E0.filter((e) => !U.ev.some((x) => x.app === e.app && x.code === e.code)).forEach((e) => U.ev.push(clone(e)));
    T0.filter((t) => !U.t.some((x) => x.app === t.app && x.code === t.code)).forEach((t) => U.t.push(Object.assign(clone(t), { id: String(Math.max(0, ...U.t.map((x) => Number(x.id) || 0)) + 1) }))); };
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(U)); } catch (e) { /* bỏ qua */ } };
  load();
  const tOf = (id) => U.t.find((t) => t.id === id) || null;
  const evOf = (app, code) => U.ev.find((e) => e.app === app && e.code === code) || null;
  /* SRS 49 V0.5 BR-TB-C-03: mỗi (phân hệ, sự kiện, kênh) chỉ một mẫu Đang hoạt động; gửi chọn mẫu theo bộ này, KHÔNG theo mã (mã sửa tay vẫn gửi được). */
  const activeTpl = (app, ev, ch, exceptId) => U.t.find((t) => t.app === app && t.event === ev && t.channel === ch && t.status === 'ACTIVE' && t.id !== exceptId) || null;
  const usedBy = (t) => U.ev.filter((e) => e.app === t.app && e.code === t.event);
  const chPill = (c) => `<span class="ch-pill ${CH_CLS[c] || ''}">${esc(CH[c] || c)}</span>`;
  const sw = (on, attr, label) => `<button type="button" class="vswitch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="${label || 'Trạng thái'}" ${attr}><span></span></button>`;

  /* 01/12: Quản lý thông báo thành phân hệ riêng (thẻ ở Danh sách Phân hệ, khung tb) — route #/tb/mau-thong-bao, #/tb/kenh-thong-bao; route cũ
     #/mau-thong-bao, #/kenh-thong-bao (ĐTMS), #/sx/mau-thong-bao (Sản xuất, T71 S12) chuyển sang đây. */
  const BASE = () => 'tb/mau-thong-bao';
  const DESIGN = 'Thiết kế service thông báo dùng chung (docs/thong-bao/thiet-ke-service-thong-bao.md, 01/12/2026)';
  /* ---------- SCR-88 Mẫu thông báo ---------- */
  function tplList() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/notification-template/notification-template.component.html (+ utils/notification-template-columns.utils.ts)
    const k = K(), apps = appsOf();
    return k.listPage({
      id: 'mtb', title: 'Mẫu thông báo', ph: 'Tìm kiếm theo mã, tên mẫu thông báo',
      /* SRS 49 V0.3 BR-TB-01-04: [Thêm mới] mở thẳng màn Tạo mới như notification-template (onAddNew); kênh chọn trong form sau Sự kiện. */
      right: `<button class="vbtn primary" data-go="${BASE()}/create">${icon('add')} Thêm mới</button>`,
      rows: () => U.t.filter((t) => apps.includes(t.app)), kwText: (t) => `${t.code} ${t.name}`,
      empty: () => ({ code: '', name: '', app: null, channel: null, status: null }),
      match: (t, f) => k.has(f.code, t.code) && k.has(f.name, t.name) && (!f.app || t.app === f.app) && (!f.channel || t.channel === f.channel) && (!f.status || t.status === f.status),
      adv: (txt, sel) => `${txt('code', 'Mã mẫu thông báo')}${txt('name', 'Tên mẫu thông báo')}
        ${apps.length > 1 ? sel('app', 'Phân hệ', { searchable: false, placeholder: 'Tất cả', options: apps.map((a) => ({ value: a, label: appName(a) })) }) : ''}
        ${sel('channel', 'Kênh thông báo', { searchable: false, placeholder: 'Tất cả', options: Object.entries(CH).map(([value, label]) => ({ value, label })) })}
        ${sel('status', 'Trạng thái', { searchable: false, placeholder: 'Tất cả', options: [{ value: 'ACTIVE', label: 'Đang hoạt động' }, { value: 'INACTIVE', label: 'Dừng hoạt động' }] })}`,
      cols: [['Thao tác', 90, 'c'], ['Trạng thái', 90, 'c'], ['Mã mẫu thông báo', 220], ['Tên mẫu thông báo', 200], ['Phân hệ', 140], ['Kênh thông báo', 120, 'c'], ['Ngày tạo', 110]],
      href: (t) => BASE() + '/detail/' + t.id,
      cell: (t) => `<td class="c"><div class="acts"><button type="button" class="cat-ic" data-tb-edit="${t.id}" aria-label="Chỉnh sửa">${icon('edit')}</button><span class="sep"></span>
          <button type="button" class="cat-ic del" data-tb-del="${t.id}" aria-label="Xóa">${icon('del')}</button></div></td>
        <td class="c">${sw(t.status === 'ACTIVE', `data-tb-tg="${t.id}"`)}</td>
        <td><a class="link" data-go="${BASE()}/detail/${t.id}">${esc(t.code)}</a></td><td>${k.clamp(t.name)}</td><td>${esc(appName(t.app))}</td><td class="c">${chPill(t.channel)}</td><td class="num">${esc(t.createdAt)}</td>`,
      info: {
        scr: 'SCR-88 (SX-21)', name: 'Mẫu thông báo', uc: 'Backlog W1_T10 › Thông báo › Mẫu thông báo (dòng 183–187); SX-ULNL nhóm Quản lý thông báo',
        q: ['P-QT-01', 'P-QT-02', 'P-258'],
        notes: [
          '<b>Phân hệ Quản lý thông báo</b> (01/12, người dùng chọn "chuyển hẳn"): thẻ riêng ở Danh sách Phân hệ, khung riêng (menu Mẫu thông báo, Kênh thông báo) — một chỗ quản trị cho mọi phân hệ. Nhóm menu Thông báo của ĐTMS và mục Mẫu thông báo của Sản xuất (SX-21, T71 S12) bỏ; route cũ chuyển sang đây. Thật: thêm một dòng SUBSYSTEMS (subsystem.constants.ts), màn notification-template / notification-channel dời sang app riêng (hoặc giữ ở bpmn-fe với base path riêng).',
          'Mẫu Sản xuất: giao việc của luồng sản xuất, công việc sắp đến hạn / quá hạn, phiếu bất thường quá hạn SLA, hạng mục kế hoạch chậm, vật tư đến hạn đặt hàng, ban hành ECN, yêu cầu ký số MySign (P-258).',
          `Dùng nguyên màn notification-template của repo-khcn-bpmn-fe và API /message/api/v1/notification-templates (BE be/messages) — <b>service thông báo dùng chung toàn VHT</b> (ĐTMS, Sản xuất, KHCN, Quản lý nhân công, AI). ${DESIGN}.`,
          'Mỗi mẫu thuộc một <b>phân hệ</b> và một <b>sự kiện</b> của phân hệ đó. Khoá (phân hệ, sự kiện, kênh) là duy nhất: một sự kiện có tối đa một mẫu cho mỗi kênh. Mã mẫu chỉ cần duy nhất trong phân hệ (TASK_OVERDUE_EMAIL có ở cả ĐTMS và KHCN). <b>Cần dev</b>: BE thêm app_code, event_code vào notification_template, tra mẫu theo khoá này thay quy ước tên &lt;mã sự kiện&gt;_&lt;KÊNH&gt; (thiết kế §6).',
          'Cột / bộ lọc Phân hệ hiện khi người dùng quản trị mẫu của hơn một phân hệ (GIẢ LẬP P-QT-02: Quản trị hệ thống thấy mọi phân hệ).',
          'Sự kiện và kênh gửi của sự kiện do phân hệ khai báo (notification_event_config, không có màn quản trị — D-44). Phân hệ gửi yêu cầu thông báo qua cổng chung (Kafka vht.notification.requested.v1 hoặc API nội bộ), messages không đọc CSDL nghiệp vụ.',
          'Kênh của mẫu: Email, In-app, SMS (enum NotificationChannel của BE). Web / App ở Kênh thông báo đều nhận mẫu In-app. Mẫu Dừng hoạt động thì kênh đó không gửi.',
        ],
        src: 'notification-template/notification-template.component · /notification-template',
      },
    });
  }

  /* ---------- SCR-89 Thêm mới / Chỉnh sửa / Xem chi tiết mẫu thông báo ---------- */
  const F = { mode: 'CREATE', id: null, v: {}, err: {}, snap: '', auto: '' };
  const autoCode = (v) => (v.event && v.channel ? `${v.event}_${v.channel}` : '');
  /* SRS 49 V0.5: chọn Phân hệ → Kênh → Sự kiện trong form (BR-TB-01-04, 01-05). */
  function enterForm(mode, id) {
    const t = mode !== 'CREATE' && id ? tOf(id) : null;
    const apps = appsOf();
    F.mode = mode; F.id = mode === 'CREATE' ? null : id; F.err = {};
    F.v = t ? { app: t.app, event: t.event, code: t.code, channel: t.channel, name: t.name, subject: t.subject, content: t.content }
      : { app: apps.includes(shellApp()) ? shellApp() : apps[0], event: '', code: '', channel: '', name: '', subject: '', content: '' };
    F.auto = autoCode(F.v);
    F.snap = JSON.stringify(F.v);
  }
  /* Đổi kênh / sự kiện: mã đang trống hoặc đang là mã tự điền thì điền lại <SỰ KIỆN>_<KÊNH> (BR-TB-01-06). */
  function syncAuto() {
    const v = F.v, a = autoCode(v);
    if (!v.code || v.code === F.auto) v.code = a;
    F.auto = a;
  }
  /* BR-TB-01-05: sự kiện Đang hoạt động của phân hệ có bật kênh đã chọn (enabled_channels chứa kênh). */
  const eventsFor = (app, ch) => U.ev.filter((e) => e.app === app && e.status === 'ACTIVE' && e.channels.includes(ch));
  const NAME_OK = /^[\p{L}0-9\s_-]+$/u;
  const varHint = (app, ev) => {
    const l = ev ? varsOf(app, ev) : [];
    return `<div class="tb-hint" data-tb-vars>Biến hỗ trợ: ${l.map(([n, m, x]) => `<span class="tb-var" title="${esc(`${m} — ví dụ ${x}`)}">${esc(`{{${n}}}`)}</span>`).join(', ')}</div>`;
  };
  function tplForm() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/notification-template/components/notification-template-form/notification-template-form.component.html (+ utils/notification-template-form.utils.ts)
    const t = F.id ? tOf(F.id) : null;
    if (F.mode !== 'CREATE' && !t) return `<div class="pg">${head({ title: 'Chi tiết mẫu thông báo', back: BASE(), lg: true })}${K().emptyCard('Thông tin chung', 'Không tìm thấy mẫu thông báo')}</div>`;
    const view = F.mode === 'DETAIL', v = F.v, err = F.err, k = K(), apps = appsOf();
    const title = { CREATE: 'Tạo mới mẫu thông báo', EDIT: 'Chỉnh sửa mẫu thông báo', DETAIL: 'Chi tiết mẫu thông báo' }[F.mode];
    const info = {
      scr: 'SCR-89', name: title, uc: 'Backlog W1_T10 › Mẫu thông báo › Tạo mới / Xem chi tiết / Chỉnh sửa (dòng 184–186); SRS 49 Quản lý thông báo DTMS_CN_0097–0099', q: ['P-QT-02'],
      notes: [
        'Theo notification-template-form (mode CREATE / EDIT / DETAIL) và SRS 49 V0.5: [Thêm mới] mở thẳng màn Tạo mới; chọn <b>Phân hệ → Kênh → Sự kiện</b> (người dùng 01/12). Phân hệ (bắt buộc; chỉ phân hệ được quản trị; một phân hệ thì không cho chọn), Kênh (bắt buộc; Email, In-app, SMS), Sự kiện (bắt buộc; không cho chọn đến khi chọn Kênh; sự kiện Đang hoạt động của phân hệ có bật kênh — enabled_channels; dòng đã có mẫu đang hoạt động ghi "đang dùng mẫu …"), Mã (bắt buộc, tối đa 50, viết hoa, chữ, số, - và _; tự điền &lt;SỰ KIỆN&gt;_&lt;KÊNH&gt;, sửa được; duy nhất trong phân hệ), Tên, Tiêu đề, Nội dung. <b>Mỗi Kênh + Sự kiện chỉ một mẫu Đang hoạt động</b>: tạo mẫu khi đã có mẫu đang hoạt động → mẫu mới lưu Dừng hoạt động; kích hoạt lại khi đã có mẫu khác đang hoạt động → không cho. Gửi chọn mẫu theo (phân hệ, sự kiện, kênh, Đang hoạt động), không theo mã — mã sửa tay vẫn gửi được (ví dụ GIAO_VIEC_EMAIL_2025). Rời trang khi đã sửa → hỏi xác nhận.',
        '<b>Chỉnh sửa</b>: Phân hệ, Sự kiện, Kênh, Mã chỉ hiển thị (đổi sự kiện = mẫu khác); sửa Tên, Tiêu đề, Nội dung.',
        '<b>Biến hỗ trợ</b> (BR-TB-01-13, 01-14): biến riêng của sự kiện (phân hệ khai báo, cột variables của notification_event_config) rồi biến chung {{recipientName}}, {{ctaLink}}, {{ctaButton}}; rê chuột thấy ý nghĩa, ví dụ. Lưu: biến không có trong danh sách → "… không đúng định dạng." (VL006). <b>Cần dev</b>: API danh sách sự kiện kèm biến theo phân hệ; BE kiểm biến khi lưu; chỉ một mẫu ACTIVE mỗi (app_code, event_code, channel); findTemplate tra theo bộ này thay quy ước tên.',
        'Trạng thái bật / tắt ở cột Trạng thái của danh sách, không có trong form (như source).',
      ],
      src: 'notification-template/components/notification-template-form · /notification-template/create, /edit/:id, /detail/:id',
    };
    if (view) {
      const used = usedBy(t), e = used[0];
      return `<div class="pg">
        ${head({ title, back: BASE(), lg: true, info, right: `<button type="button" class="vbtn primary" data-go="${BASE()}/edit/${t.id}">Chỉnh sửa</button>` })}
        <section class="vcard pad24"><h3>Thông tin chung</h3>
          <div class="ginfo c3">${k.kv('Mã mẫu thông báo', esc(t.code))}${k.kv('Phân hệ', esc(appName(t.app)))}${k.kv('Trạng thái', t.status === 'ACTIVE' ? 'Đang hoạt động' : 'Dừng hoạt động')}
            ${k.kv('Sự kiện', esc(e ? `${e.code} - ${e.name}` : t.event), 'span2')}${k.kv('Kênh thông báo', esc(CH[t.channel]))}
            ${k.kv('Tên mẫu thông báo', esc(t.name), 'span3')}${k.kv('Tiêu đề mẫu thông báo', esc(t.subject || '-'), 'span3')}</div>
          <div><div class="tb-k">Nội dung mẫu thông báo</div><div class="tb-content">${esc(t.content || '-')}</div></div></section>
        ${k.card('Sự kiện sử dụng mẫu', k.table([['Mã sự kiện', 240], ['Tên sự kiện', 320], ['Kênh gửi của sự kiện', 220], ['Trạng thái sự kiện', 170, 'c']], used,
          (x) => `<td>${esc(x.code)}</td><td>${k.clamp(x.name)}</td><td><span class="ch-pills">${x.channels.map(chPill).join('')}</span></td><td class="c">${x.status === 'ACTIVE' ? badge('Đang hoạt động', 'success') : badge('Dừng hoạt động', 'default')}</td>`))}
      </div>`;
    }
    const inp = (key, ph, max, extra) => `<input class="vctl" id="tb-${key}" data-tbf="${key}" maxlength="${max}" placeholder="${ph}" value="${esc(v[key])}" ${err[key] ? 'aria-invalid="true"' : ''} ${extra || ''}>`;
    const ro = (id, val) => `<input class="vctl" id="${id}" value="${esc(val)}" disabled>`;
    const edit = F.mode === 'EDIT', ev = evOf(v.app, v.event), evOpts = v.channel ? eventsFor(v.app, v.channel) : [];
    return `<form class="pg" data-tb-form>
      ${head({ title, back: BASE(), lg: true, info, right: `<button type="button" class="vbtn secondary grey" data-tb-cancel>Hủy</button><button type="submit" class="vbtn primary" id="tb-save">Lưu</button>` })}
      <section class="vcard pad24"><h3>Thông tin chung</h3>
        <div class="tb-grid2">
          ${k.field('Phân hệ', edit ? ro('tb-app', appName(v.app)) : vSelect({ id: 'tb-app', value: v.app, placeholder: 'Chọn phân hệ', searchable: false, disabled: apps.length < 2, invalid: !!err.app,
            options: apps.map((a) => ({ value: a, label: appName(a) })), onChange: (x) => { if (x === v.app) return; v.app = x; v.event = ''; syncAuto(); rerender(); } }), { req: true, err: err.app })}
          ${k.field('Kênh thông báo', edit ? ro('tb-channel', CH[v.channel]) : vSelect({ id: 'tb-channel', value: v.channel || null, placeholder: 'Chọn kênh thông báo', searchable: false, invalid: !!err.channel,
            options: CH0.map((c) => ({ value: c.code, label: c.name })), onChange: (x) => { if (x === v.channel) return; v.channel = x; const e2 = evOf(v.app, v.event); if (!e2 || !e2.channels.includes(x)) v.event = ''; syncAuto(); rerender(); } }), { req: true, err: err.channel })}
          ${k.field('Sự kiện', edit ? ro('tb-event', ev ? `${ev.code} - ${ev.name}` : v.event) : vSelect({ id: 'tb-event', value: v.event || null, placeholder: 'Chọn sự kiện', searchable: true, disabled: !v.channel, invalid: !!err.event, panelWidth: 460,
            options: evOpts.map((x) => { const a = activeTpl(v.app, x.code, v.channel); return { value: x.code, label: `${x.code} - ${x.name}${a ? ` (đang dùng mẫu ${a.code})` : ''}` }; }), onChange: (x) => { v.event = x; syncAuto(); rerender(); } }), { req: true, err: err.event })}
          ${k.field('Mã mẫu thông báo', edit ? ro('tb-code', v.code) : inp('code', 'Nhập mã mẫu thông báo', 50, 'style="text-transform:uppercase"'), { req: true, err: err.code })}
        </div>
        ${k.field('Tên mẫu thông báo', inp('name', 'Nhập tên mẫu thông báo', 255), { req: true, err: err.name })}
        ${k.field('Tiêu đề mẫu thông báo', inp('subject', 'Nhập tiêu đề mẫu thông báo', 255), { err: err.subject })}
        ${k.field('Nội dung mẫu thông báo', `<textarea class="vctl ta" id="tb-content" data-tbf="content" rows="5" maxlength="${v.channel === 'SMS' ? 255 : 4000}" placeholder="Nhập nội dung mẫu thông báo" ${err.content ? 'aria-invalid="true"' : ''}>${esc(v.content)}</textarea>`, { err: err.content })}
        ${varHint(v.app, v.event)}</section></form>`;
  }
  const normCode = (s) => String(s || '').toUpperCase().replace(/\s+/g, '_').replace(/[^A-Z0-9_-]/g, '');
  /* BR-TB-01-09: mọi {{…}} phải là biến hỗ trợ của sự kiện; thẻ mã lệnh → VL006 (BR-TB-C-09). */
  const badVars = (s, ok) => /<\s*script/i.test(s || '') || [...String(s || '').matchAll(/\{\{\s*([^}]*?)\s*\}\}/g)].some((m) => !ok.has(m[1]));
  function saveTpl() {
    const v = F.v, err = F.err = {}, edit = F.mode === 'EDIT';
    if (!edit) v.code = normCode(v.code);
    v.name = String(v.name || '').replace(/[^\p{L}0-9\s_-]/gu, '').trim();
    if (!v.app) err.app = 'Bạn cần chọn Phân hệ';
    if (!v.channel) err.channel = 'Bạn cần chọn Kênh thông báo';
    if (!v.event) err.event = 'Bạn cần chọn Sự kiện';
    if (!v.code) err.code = 'Vui lòng nhập Mã mẫu thông báo';
    else if (!edit && U.t.some((t) => t.app === v.app && t.code === v.code)) err.code = 'Mã mẫu thông báo đã tồn tại trên hệ thống. Vui lòng nhập mã mẫu thông báo khác';
    if (!v.name) err.name = 'Vui lòng nhập Tên mẫu thông báo';
    else if (!NAME_OK.test(v.name)) err.name = 'Tên mẫu thông báo không đúng định dạng.';
    const ok = new Set(v.event ? varsOf(v.app, v.event).map((x) => x[0]) : []);
    if (badVars(v.subject, ok)) err.subject = 'Tiêu đề mẫu thông báo không đúng định dạng.';
    if (badVars(v.content, ok)) err.content = 'Nội dung mẫu thông báo không đúng định dạng.';
    if (Object.keys(err).length) { rerender(); return; }
    const rec = { app: v.app, event: v.event, code: v.code, name: v.name, channel: v.channel, subject: v.subject.trim(), content: v.content.trim() };
    /* BR-TB-01-16: (sự kiện, kênh) đã có mẫu Đang hoạt động → mẫu mới lưu ở Dừng hoạt động. */
    const cur = F.mode === 'CREATE' ? activeTpl(v.app, v.event, v.channel) : null;
    if (F.mode === 'CREATE') U.t.unshift(Object.assign({ id: String(Math.max(...U.t.map((t) => Number(t.id)), 0) + 1), status: cur ? 'INACTIVE' : 'ACTIVE', createdAt: Flow.dateOf(Flow.state.clock) }, rec));
    else Object.assign(tOf(F.id), rec);
    persist();
    F.snap = JSON.stringify(F.v);
    toast(`<b>Thông báo</b><br>${F.mode === 'CREATE' ? 'Thêm mới mẫu thông báo thành công' : 'Cập nhật mẫu thông báo thành công'}`);
    if (cur) toast(`Sự kiện đã có mẫu đang hoạt động cho kênh này (${esc(cur.code)}). Mẫu mới được lưu ở trạng thái Dừng hoạt động.`, 'warn');
    location.hash = '#/' + BASE();
  }
  async function leave() {
    if (F.mode !== 'DETAIL' && JSON.stringify(F.v) !== F.snap) {
      const ok = await confirm({ sev: 'warning', title: 'Bạn có chắc chắn muốn rời khỏi trang?', desc: 'Dữ liệu bạn đã nhập sẽ không được lưu. Bạn có chắc chắn muốn tiếp tục?', hl: '', cancel: 'Tiếp tục chỉnh sửa', ok: 'Rời khỏi trang' });
      if (!ok) return;
    }
    F.snap = JSON.stringify(F.v);
    location.hash = '#/' + BASE();
  }

  /* ---------- SCR-90 Kênh thông báo ---------- */
  function channels() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/notification-channel/notification-channel.component.html (+ components/notification-channel-card)
    const info = {
      scr: 'SCR-90', name: 'Kênh thông báo', uc: 'Backlog W1_T10 › Thông báo › Kênh — Cấu hình Email / SMS / Web / App (dòng 188); comment #299–#302',
      notes: [
        'Theo notification-channel, <b>ba thẻ Email, In-app, SMS</b> (comment #299–#302, 01/12): mỗi thẻ chỉ có công tắc Bật / Tắt, hỏi xác nhận (Kích hoạt / Dừng). Bỏ nút Chỉnh sửa cấu hình (cấu hình máy chủ thư, cổng tin nhắn do vận hành đặt ở cấu hình triển khai, không trên màn — gói đặc tả 0101 BR-02); bỏ kênh App (không có ứng dụng di động). Kênh Web của source đổi tên In-app, mã IN_APP như kênh của mẫu. API /message/api/v1/notification-channels/{code}/status (sẵn có). Kênh tắt thì BE bỏ qua kênh đó với mọi sự kiện.',
        `Kênh <b>dùng chung toàn VHT</b>: tắt một kênh là tắt cho mọi phân hệ (ĐTMS, Sản xuất, KHCN, Quản lý nhân công). Chỉ Quản trị hệ thống được bật / tắt (BE kiểm quyền, thiết kế §9). ${DESIGN}.`,
        '<b>Cần dev</b>: FE notification-channel bỏ thẻ App, nút cấu hình; BE seed notification_channel_config còn ba dòng EMAIL, IN_APP, SMS (hiện lẫn APP / IN_APP).',
      ],
      src: 'notification-channel/notification-channel.component · /notification-channel',
    };
    const card = (c) => {
      const s = U.ch.find((x) => x.code === c.code);
      return `<article class="ch-card"><div class="ch-top">
          <div class="ch-l"><span class="ch-ic ${s.on ? 'on' : ''}">${CH_ICON[c.code]}</span><span class="ch-t">${esc(c.name)}</span>${s.on ? badge('Đang bật', 'success') : badge('Đang tắt', 'default')}</div>
          <div class="ch-r"><span class="ch-st ${s.on ? 'on' : ''}">${s.on ? 'Bật' : 'Tắt'}</span>${sw(s.on, `data-ch-tg="${c.code}"`, 'Bật / tắt kênh ' + c.name)}</div></div>
        <p class="ch-d">${esc(c.desc)}</p></article>`;
    };
    return `<div class="pg">${head({ title: 'Kênh thông báo', info })}<div class="ch-grid">${CH0.map(card).join('')}</div></div>`;
  }

  /* ---------- Chuông thông báo (topbar) ----------
     Theo: fe/repo-khcn-core-fe/projects/ui/src/custom/vht-notification/vht-notification-bell.component.html — bảng 559px, tiêu đề "Thông báo",
     "Đánh dấu tất cả đã đọc", mỗi dòng: chấm chưa đọc + nội dung + ngày | giờ; bấm dòng = đánh dấu đã đọc + mở theo ctaPath (cùng phân hệ) / ctaLink (phân hệ khác).
     Hộp thư user_notifications của service dùng chung: thông báo của MỌI phân hệ (GIẢ LẬP P-QT-01). Prototype: thông báo giao việc / nhắc hạn sinh từ việc đang chờ
     của phân hệ đang mở, nội dung dựng từ mẫu In-app đang hoạt động (kênh Web bật); thông báo phân hệ khác là dữ liệu mẫu đã đọc. Số trên chuông giữ = số việc chờ của phân hệ đang mở. */
  const fill = (s, vars) => String(s || '').replace(/\{\{(\w+)\}\}/g, (m, k2) => (vars[k2] != null ? vars[k2] : m));
  const ymd = (dmy) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(dmy || ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : String(dmy || '').slice(0, 10); };
  const dmyOf = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : iso; };
  const isoPlus = (iso, n) => { const d = new Date(String(iso).slice(0, 10) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const plusDays = (iso, n) => dmyOf(isoPlus(iso, n));
  /* Thông báo đã đọc của các phân hệ (dữ liệu mẫu), ngày lùi từ ngày hiện tại của phân hệ đang mở để xếp sau thông báo mới. */
  function seeds(app) {
    const base = app === 'sx' ? D.sxToday : ymd(Flow.dateOf(Flow.state.clock));
    const d = (n) => isoPlus(base, -n), hr = d(3);
    return [
      { key: 'seed:hr-bc', app: 'HRTOOL', content: `PM đã xác nhận bảng công tháng ${hr.slice(5, 7)}/${hr.slice(0, 4)} của nhiệm vụ NV-2026-042. Kính đề nghị Đ/c kiểm tra thông tin tại hệ thống Quản lý nhân công.`, at: `${hr} 16:40`, go: 'ph/he-nhan-cong' },
      { key: 'seed:sx-kh', app: 'SX', content: 'Dự án DA-SX-2026-001 có hạng mục kế hoạch chậm tiến độ so với kế hoạch gốc. Đề nghị Giám đốc dự án cập nhật kế hoạch.', at: `${d(4)} 10:05`, go: 'sx/du-an/DA-SX-2026-001' },
      { key: 'seed:dtms-hd', app: 'DTMS', content: 'Bảo đảm thực hiện hợp đồng HĐ-2026-0052 - Hợp đồng cung cấp dây chuyền lắp ráp bo mạch trạm thu phát sắp hết hiệu lực. Đề nghị yêu cầu nhà thầu gia hạn bảo đảm.', at: `${d(5)} 08:30`, go: 'hop-dong/' + encodeURIComponent('HĐ-2026-0052') },
      { key: 'seed:khcn-td', app: 'KHCN', content: `Nhiệm vụ ĐT.2026.015 - Nghiên cứu, thiết kế anten mảng pha băng X đã tạm dừng từ ngày ${dmyOf(d(6))}.`, at: `${d(6)} 09:12`, go: 'ph/he-khcn' },
    ];
  }
  const webOn = () => (U.ch.find((c) => c.code === 'IN_APP') || {}).on !== false;
  function taskItems(app, pid) {
    const out = [];
    const push = (key, a, ev, vars, go, at) => {
      const t = activeTpl(a, ev, 'IN_APP');
      if (!t || !webOn()) return;
      out.push({ key, app: a, content: fill(t.content || t.subject, vars), at, go });
    };
    if (app === 'sx') {
      if (window.SxFlow) window.SxFlow.tokensFor(pid).forEach(({ c, t }) => {
        const fl = (D.sxFlows || {})[c.flow] || { steps: [] }, st = fl.steps.find((s) => String(s[0]) === String(t.step)) || [];
        push(`SX_TASK_ASSIGNED:${c.code}:${t.id}`, 'SX', 'SX_TASK_ASSIGNED', { maHoSo: c.code, tenQuyTrinh: fl.name || c.flow, maDoiTuong: c.obj, tenBuoc: st[1] || '',
          hanXuLy: plusDays(t.since, (st[3] || {}).nlv || 2) }, `sx/viec/${encodeURIComponent(c.code)}/${t.id}`, String(t.since || '').slice(0, 16));
      });
      if (window.SxCv) window.SxCv.reminders(pid).forEach((x) => {
        const late = x.due < D.sxToday;
        push(`SX_WORK:${x.code}:${late ? 'O' : 'S'}`, 'SX', late ? 'SX_WORK_OVERDUE' : 'SX_WORK_DUE_SOON', { maDoiTuong: x.code, tenDoiTuong: x.title, ngayHetHan: dmyOf(x.due) },
          'sx/cong-viec/' + encodeURIComponent(x.code), `${D.sxToday} 08:00`);
      });
      return out;
    }
    const at = (since) => `${ymd(Flow.dateOf(since))} 08:00`;
    const due = (task, since) => Flow.dateOf(since + Math.max(1, Math.ceil(((Flow.def()[task] || {}).nlv || 0.5) * 2)));
    if (!Flow.inCase()) {
      const ci = Flow.ci();
      Flow.tokensFor(pid).forEach((t) => push(`TASK:${ci.code}:${t.id}`, 'DTMS', 'TASK_ASSIGNED', { maHoSo: ci.code, tenHoSo: ci.title || ci.name || '', tenBuoc: Flow.taskName(t.task), hanXuLy: due(t.task, t.since) },
        'task/' + t.id, at(t.since)));
      if (window.RaSoatKho && window.RaSoatKho.pendingFor(pid)) push(`TASK:${ci.code}:kho`, 'DTMS', 'TASK_ASSIGNED', { maHoSo: ci.code, tenHoSo: ci.title || ci.name || '', tenBuoc: 'Rà soát tồn kho', hanXuLy: due(7, Flow.state.clock) },
        window.RaSoatKho.target().slice(2), at(Flow.state.clock));
    }
    /* T108 L1: nhắc đến đợt thanh toán của phân hệ Hợp đồng (job theo kế hoạch thanh toán). */
    if (window.HopDong && window.HopDong.payReminders) window.HopDong.payReminders(pid).forEach((x) => push(`CONTRACT_PAYMENT_DUE:${x.code}:${x.name}`, 'DTMS', 'CONTRACT_PAYMENT_DUE',
      { maHopDong: x.code, tenDoiTuong: x.title, tenDot: x.name, giaTri: Math.round(x.value * 1e9).toLocaleString('vi-VN') + ' VNĐ' }, 'hop-dong/' + encodeURIComponent(x.code), `${ymd(x.at)} 08:00`));
    /* Hồ sơ con của hợp đồng / KHLCNT: tên, hạn theo quy trình của hồ sơ con (như hdTasks của Việc của tôi). */
    Flow.caseTokens(pid).forEach((t) => {
      const c = Flow.caseOf(t.caseCode) || { vars: {} }, F = D.flows[c.vars.process] || {};
      push(`TASK:${t.caseCode}:${t.id}`, 'DTMS', 'TASK_ASSIGNED', { maHoSo: t.caseCode, tenHoSo: c.name || c.parent || '', tenBuoc: t.name,
        hanXuLy: Flow.dateOf(t.since + Math.max(1, Math.ceil(((F[t.task] || {}).nlv || 0.5) * 2))) }, 'task/' + t.id, at(t.since));
    });
    return out;
  }
  function inbox(app, pid) {
    return taskItems(app, pid).concat(seeds(app).map((x) => Object.assign({ seed: true }, x)))
      .map((x) => Object.assign(x, { read: !!(x.seed ? U.read[x.key] !== false : U.read[x.key]) }))
      .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  }
  let bellEl = null, bellItems = [];
  function bellClose() { if (bellEl) { bellEl.remove(); bellEl = null; } document.querySelectorAll('[data-tb-bell]').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
  function bellOpen(btn) {
    bellClose();
    const pid = Flow.state.persona;
    bellItems = inbox(btn.dataset.tbBell, pid);
    const unread = bellItems.some((x) => !x.read);
    const r = btn.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'tb-noti'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Thông báo');
    el.style.top = (r.bottom + 26) + 'px'; el.style.right = Math.max(16, window.innerWidth - r.right) + 'px';
    el.innerHTML = `<div class="tb-noti-h"><h3>Thông báo</h3>${unread ? `<button type="button" class="tb-noti-all" data-tb-readall>${icon('check')} Đánh dấu tất cả đã đọc</button>` : ''}</div>
      <div class="tb-noti-l">${bellItems.length ? bellItems.map((x, i) => {
        const [d, h] = String(x.at).split(' ');
        return `<button type="button" class="tb-noti-i ${x.read ? '' : 'unread'}" data-tb-item="${i}" title="${esc(x.content)}">${x.read ? '' : '<span class="tb-noti-dot" aria-hidden="true"></span>'}
          <span class="tb-noti-t">${esc(x.content)}</span><span class="tb-noti-time">${esc(d || '')}<span class="sep" aria-hidden="true"></span>${esc(h || '')}</span></button>`;
      }).join('') : '<div class="tb-noti-empty">Không có thông báo nào</div>'}</div>`;
    document.body.appendChild(el);
    bellEl = el;
    btn.setAttribute('aria-expanded', 'true');
  }
  const markRead = (x) => { U.read[x.key] = true; persist(); };
  (function css() {
    if (document.getElementById('tb-css')) return;
    const s = document.createElement('style');
    s.id = 'tb-css';
    /* Số đo theo vht-notification-bell.component.scss. */
    s.textContent = `
.tb-noti { position: fixed; z-index: 1200; width: 559px; max-width: calc(100vw - 32px); background: #fff; border: 1px solid #E2E2E5; border-radius: 16px; box-shadow: 0 12px 32px rgba(16, 24, 40, .14); color: #1A1C1E; overflow: hidden; }
.tb-noti-h { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 24px 24px 20px; }
.tb-noti-h h3 { margin: 0; font-size: 18px; font-weight: 600; line-height: 26px; color: #0F1110; }
.tb-noti-all { display: inline-flex; align-items: center; gap: 8px; padding: 0; border: 0; background: transparent; color: #EE0033; font-size: 14px; font-weight: 600; line-height: 20px; cursor: pointer; }
.tb-noti-all svg { width: 14px; height: 14px; }
.tb-noti-l { max-height: min(600px, calc(100vh - 180px)); overflow-y: auto; border-top: 1px solid #EEEFF1; }
.tb-noti-i { position: relative; display: flex; flex-direction: column; gap: 4px; width: 100%; padding: 16px 24px 20px 48px; border: 0; border-bottom: 1px solid #EEEFF1; background: #fff; text-align: left; font: inherit; cursor: pointer; }
.tb-noti-i:last-child { border-bottom: 0; } .tb-noti-i:hover { background: #F7F7F8; } .tb-noti-i.unread { background: #FFF5F7; }
.tb-noti-dot { position: absolute; left: 20px; top: 19px; width: 14px; height: 14px; border-radius: 50%; background: #FFD6DE; }
.tb-noti-dot::after { content: ''; position: absolute; inset: 4px; border-radius: 50%; background: #EE0033; }
.tb-noti-t { font-size: 14px; font-weight: 500; line-height: 20px; color: #1A1C1E; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.tb-noti-i.unread .tb-noti-t { font-weight: 600; }
.tb-noti-time { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; line-height: 20px; color: #76777A; }
.tb-noti-time .sep { width: 1px; height: 12px; background: #C4C6CA; }
.tb-var { cursor: help; border-bottom: 1px dotted #98A2B3; }
.tb-noti-empty { padding: 32px 24px; text-align: center; font-size: 14px; color: #76777A; }`;
    document.head.appendChild(s);
  }());

  /* ---------- Sự kiện ---------- */
  document.addEventListener('input', (e) => {
    const f = e.target.closest && e.target.closest('[data-tbf]');
    if (f) F.v[f.dataset.tbf] = f.value;
  });
  document.addEventListener('submit', (e) => {
    if (e.target.matches('[data-tb-form]')) { e.preventDefault(); saveTpl(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bellEl) bellClose(); });
  window.addEventListener('hashchange', bellClose);
  document.addEventListener('click', async (e) => {
    const t = e.target;
    const bell = t.closest('[data-tb-bell]');
    if (bell) { e.preventDefault(); e.stopImmediatePropagation(); if (bellEl) bellClose(); else bellOpen(bell); return; }
    if (bellEl) {
      if (t.closest('[data-tb-readall]')) { e.stopImmediatePropagation(); bellItems.forEach(markRead); const b = document.querySelector('[data-tb-bell]'); if (b) bellOpen(b); return; }
      const it = t.closest('[data-tb-item]');
      if (it) {
        e.stopImmediatePropagation();
        const x = bellItems[Number(it.dataset.tbItem)];
        markRead(x); bellClose();
        if (x.go) location.hash = '#/' + x.go;
        return;
      }
      if (!t.closest('.tb-noti')) bellClose();
    }
    if (t.closest('[data-tb-cancel]') || (t.closest('.pg-head .vbtn.back') && /^#\/tb\/mau-thong-bao\/(create|edit)/.test(location.hash))) {
      e.preventDefault(); e.stopImmediatePropagation(); leave(); return;
    }
    const ed = t.closest('[data-tb-edit]');
    if (ed) { e.stopImmediatePropagation(); location.hash = `#/${BASE()}/edit/` + ed.dataset.tbEdit; return; }
    const del = t.closest('[data-tb-del]');
    if (del) {
      e.stopImmediatePropagation();
      const r = tOf(del.dataset.tbDel);
      const ok = await confirm({ sev: 'danger', title: 'Xác nhận xóa', desc: `Bạn có chắc muốn xóa mẫu thông báo ${r.name} - ${r.code} không?`, hl: `${r.name} - ${r.code}`, cancel: 'Hủy', ok: 'Xóa' });
      if (!ok) return;
      U.t = U.t.filter((x) => x.id !== r.id); persist();
      toast('<b>Thành công</b><br>Xóa mẫu thông báo thành công');
      rerender(); return;
    }
    const tg = t.closest('[data-tb-tg]');
    if (tg) {
      e.stopImmediatePropagation();
      const r = tOf(tg.dataset.tbTg), act = r.status !== 'ACTIVE', hl = `${r.name} - ${r.code}`;
      /* BR-TB-01-11: kích hoạt khi (phân hệ, sự kiện, kênh) đã có mẫu Đang hoạt động khác → không cho, nêu mã mẫu đang hoạt động. */
      const other = act ? activeTpl(r.app, r.event, r.channel, r.id) : null;
      if (other) { toast(`<b>Không thể kích hoạt</b><br>Sự kiện ${esc(r.event)} đã có mẫu thông báo đang hoạt động cho kênh ${esc(CH[r.channel])}: ${esc(other.code)}. Vui lòng dừng hoạt động mẫu ${esc(other.code)} trước khi kích hoạt mẫu này.`, 'warn'); return; }
      const ok = await confirm({ sev: act ? 'info' : 'warning', title: act ? 'Kích hoạt' : 'Dừng hoạt động', desc: `Bạn có chắc chắn muốn ${act ? 'kích hoạt' : 'dừng hoạt động'} mẫu thông báo: ${hl} không?`, hl, cancel: 'Không', ok: 'Có' });
      if (!ok) return;
      r.status = act ? 'ACTIVE' : 'INACTIVE'; persist();
      toast(`<b>Thành công</b><br>${act ? 'Kích hoạt' : 'Dừng hoạt động'} mẫu thông báo thành công`);
      rerender(); return;
    }
    const ct = t.closest('[data-ch-tg]');
    if (ct) {
      const s = U.ch.find((x) => x.code === ct.dataset.chTg), c = CH0.find((x) => x.code === s.code), act = !s.on;
      const ok = await confirm({ sev: act ? 'info' : 'warning', title: act ? 'Kích hoạt' : 'Dừng hoạt động', desc: `Bạn có chắc chắn muốn ${act ? 'kích hoạt' : 'dừng hoạt động'} kênh thông báo: ${c.name} không?`, hl: c.name, cancel: 'Không', ok: act ? 'Kích hoạt' : 'Dừng' });
      if (!ok) return;
      s.on = act; persist();
      toast(`<b>Thành công</b><br>${act ? 'Đã bật kênh thông báo thành công.' : 'Đã tắt kênh thông báo thành công.'}`);
      rerender(); return;
    }
  }, true);

  /* Router */
  function route(parts) {
    const [a, b] = parts;
    if (a === 'mau-thong-bao') return b ? tplForm() : tplList();
    return channels();
  }
  function enter(parts) {
    const [a, b, c] = parts;
    if (a === 'mau-thong-bao' && b) enterForm(b === 'create' ? 'CREATE' : b === 'edit' ? 'EDIT' : 'DETAIL', b === 'create' ? null : c || null);
  }
  function reset() { try { localStorage.removeItem(KEY); } catch (e) { /* bỏ qua */ } U = null; load(); }
  /* ---------- Phân hệ Quản lý thông báo (khung riêng, D-42 / AppShells như Người dùng tập trung) ---------- */
  window.AppShells = window.AppShells || {};
  window.AppShells.tb = {
    product: { code: 'QLTB', name: 'Quản lý thông báo dùng chung' }, head: ['bell', 'Quản lý thông báo'], home: 'tb/mau-thong-bao', title: 'Quản lý thông báo',
    menu: [
      { label: 'Mẫu thông báo', icon: 'view_list', path: 'tb/mau-thong-bao', scr: 'SCR-88' },
      { label: 'Kênh thông báo', icon: 'menu_square', path: 'tb/kenh-thong-bao', scr: 'SCR-90' },
    ],
  };
  const redir = (h) => { setTimeout(() => location.replace(h), 0); return '<div class="pg"></div>'; };
  let lastR = null;
  window.addEventListener('hashchange', () => { if (!/^#\/tb\//.test(location.hash)) lastR = null; });
  (window.AppRoutes = window.AppRoutes || []).push(
    { id: 'tb', app: 'tb', match: (r) => r === 'tb' || r.startsWith('tb/'),
      active: (r) => (r.startsWith('tb/kenh-thong-bao') ? 'tb/kenh-thong-bao' : 'tb/mau-thong-bao'),
      render: (r) => {
        if (r === 'tb') return redir('#/tb/mau-thong-bao');
        const parts = r.split('/').slice(1);
        if (r !== lastR) { enter(parts); lastR = r; }
        return route(parts);
      } },
    /* Route cũ trong ĐTMS / Sản xuất → phân hệ mới (giữ phần sau: create, edit/<id>, detail/<id>). */
    { id: 'tb-cu', match: (r) => /^(sx\/)?mau-thong-bao(\/|$)/.test(r) || r === 'kenh-thong-bao',
      render: (r) => redir('#/tb/' + r.replace(/^sx\//, '')) },
  );
  window.ThongBao = { route, enter, reset, events: () => U.ev, templates: () => U.t, inbox, appName };
})();
