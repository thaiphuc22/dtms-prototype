/* Phân hệ Người dùng tập trung — phần Phân quyền (SRS Phân quyền hệ thống V0.3, DTMS_CN_0352…0359).
   Dữ liệu mẫu: cây đơn vị, phân hệ, vai trò, nhóm quyền, người dùng, dòng phạm vi dữ liệu, đối tượng dữ liệu theo phân hệ (SRS mục 2.5),
   bản ghi để chọn kiểu Theo bản ghi cụ thể. Tên người hư cấu, theo ví dụ trong tiêu chí chấp nhận của SRS.
   Thật: be/sso (users, unit trong vht_category, role, permission_group, user_permission_group, data_scope_line / rule / condition).
   Nạp sau data.js, trước phan-quyen.js. */
(function () {
  const D = window.D;
  const PQ = {};

  /* ---------- Cây đơn vị (unit.parent_id). off = đơn vị ngưng hoạt động: luật có đơn vị này thành Không hiệu lực (BR-PQ-C-14).
     local = đơn vị Local tạo ở màn Quản lý đơn vị (unit.source = LOCAL), nằm chung cây với đơn vị đồng bộ từ SSO (người dùng 30/11, #267). ---------- */
  PQ.units = [
    { id: 'tct', name: 'Tổng công ty Công nghiệp Công nghệ cao Viettel', parent: null },
    { id: 'bgd', name: 'Ban Giám đốc', parent: 'tct' },
    { id: 'kcq', name: 'Khối cơ quan - TCT CNC', parent: 'tct' },
    { id: 'cntt', name: 'Phòng Công nghệ thông tin', parent: 'kcq' },
    { id: 'tckt', name: 'Phòng Tài chính Kế toán', parent: 'kcq' },
    { id: 'pkhcn', name: 'Phòng Khoa học công nghệ', parent: 'kcq' },
    { id: 'k1', name: 'Khối 1', parent: 'tct' },
    { id: 'ttvt', name: 'Trung tâm Vô tuyến', parent: 'k1' },
    { id: 'ttra', name: 'Trung tâm Radar', parent: 'k1' },
    { id: 'ttdl', name: 'Trung tâm Đo lường', parent: 'k1', off: true },
    { id: 'ttms', name: 'Trung tâm Mua sắm', parent: 'tct' },
    { id: 'vnc', name: 'Viện Nghiên cứu điện tử', parent: 'tct' },
  { id: 'lc-hdkh', name: 'Hội đồng Khoa học công nghệ', parent: 'tct', local: true },
  { id: 'lc-tcg', name: 'Tổ chuyên gia phản biện', parent: 'lc-hdkh', local: true },
  { id: 'lc-tdan', name: 'Tổ dự án phòng thí nghiệm siêu cao tần', parent: 'ttra', local: true },
  ];

  /* ---------- Phân hệ (module) ---------- */
  PQ.modules = [
    { id: 'KHCN', name: 'Quản lý khoa học công nghệ' },
    { id: 'DTMS', name: 'ĐTMS' },
    { id: 'HRTOOL', name: 'HRTOOL' },
    { id: 'DMDC', name: 'Danh mục dùng chung' },
    { id: 'QTQT', name: 'Quản lý quy trình' },
    { id: 'IAM', name: 'Người dùng tập trung' },
  ];

  /* ---------- Vai trò theo phân hệ (role.module_id) và thao tác của vai trò (role_permission gom theo nhóm thao tác) ---------- */
  PQ.roles = [
    { id: 'KHCN_TKKH', module: 'KHCN', name: 'Thư ký khoa học', desc: 'Theo dõi hồ sơ, lập biên bản hội đồng', ops: ['Xem', 'Thêm', 'Sửa'] },
    { id: 'KHCN_CNNV', module: 'KHCN', name: 'Chủ nhiệm nhiệm vụ', desc: 'Tạo và cập nhật hồ sơ nhiệm vụ', ops: ['Xem', 'Thêm', 'Sửa'] },
    { id: 'KHCN_CV', module: 'KHCN', name: 'Chuyên viên', desc: 'Rà soát, xử lý hồ sơ', ops: ['Xem', 'Sửa', 'Xóa'] },
    { id: 'KHCN_LDPD', module: 'KHCN', name: 'Lãnh đạo phê duyệt', desc: 'Duyệt nhiệm vụ, hồ sơ', ops: ['Xem', 'Xử lý'] },
    { id: 'KHCN_CGPB', module: 'KHCN', name: 'Chuyên gia phản biện', desc: 'Phản biện hồ sơ được giao', ops: ['Xem', 'Xử lý'] },
    { id: 'DTMS_CQ', module: 'DTMS', name: 'Chuyên quản đơn vị đề xuất', desc: 'Lập, cập nhật đề xuất mua sắm', ops: ['Xem', 'Thêm', 'Sửa'] },
    { id: 'DTMS_CH', module: 'DTMS', name: 'Chỉ huy đơn vị đề xuất', desc: 'Duyệt đề xuất mua sắm của đơn vị', ops: ['Xem', 'Xử lý'] },
    { id: 'DTMS_TTMS', module: 'DTMS', name: 'Chuyên viên Trung tâm Mua sắm', desc: 'Tiếp nhận, thẩm định đề xuất mua sắm', ops: ['Xem', 'Sửa', 'Xử lý'] },
    { id: 'DTMS_CQCM', module: 'DTMS', name: 'Chuyên viên cơ quan chuyên môn', desc: 'Cho ý kiến chuyên môn', ops: ['Xem', 'Xử lý'] },
    { id: 'HR_QLNC', module: 'HRTOOL', name: 'Quản lý nhân công', desc: 'Phân bổ nhân công, duyệt chấm công', ops: ['Xem', 'Thêm', 'Sửa', 'Xóa'] },
    { id: 'HR_NLD', module: 'HRTOOL', name: 'Người lao động', desc: 'Chấm công, xem bảng lương', ops: ['Xem'] },
    { id: 'DMDC_QT', module: 'DMDC', name: 'Quản trị danh mục', desc: 'Thêm, sửa, xóa danh mục dùng chung', ops: ['Xem', 'Thêm', 'Sửa', 'Xóa'] },
    { id: 'DMDC_XEM', module: 'DMDC', name: 'Xem danh mục', desc: 'Tra cứu danh mục dùng chung', ops: ['Xem'] },
    { id: 'QTQT_QT', module: 'QTQT', name: 'Quản trị quy trình', desc: 'Cấu hình quy trình, ma trận hành động', ops: ['Xem', 'Thêm', 'Sửa', 'Xóa'] },
    { id: 'IAM_QTHT', module: 'IAM', name: 'Quản trị hệ thống', desc: 'Quản lý người dùng, nhóm quyền, phạm vi dữ liệu', ops: ['Xem', 'Thêm', 'Sửa', 'Xóa'] },
  ];

  /* ---------- Nhóm chức năng của vai trò (màn Quản lý vai trò: role_permission gom theo tài nguyên) ----------
     GIẢ LẬP: quyền của vai trò trên mỗi nhóm chức năng = thao tác của vai trò (ops); thật: API gán cho vai trò ở be/sso. */
  PQ.resources = {
    KHCN: ['Nhiệm vụ', 'Hồ sơ', 'Hội đồng'], DTMS: ['Đề xuất mua sắm', 'Khoản đầu tư'], HRTOOL: ['Nhiệm vụ', 'Chấm công', 'Bảng lương'],
    DMDC: ['Danh mục dùng chung'], QTQT: ['Quy trình', 'Ma trận hành động'], IAM: ['Người dùng', 'Nhóm quyền', 'Đơn vị'],
  };
  PQ.flowModules = ['KHCN', 'DTMS', 'HRTOOL'];

  /* ---------- Nhóm quyền (permission_group, permission_group_role) ---------- */
  PQ.groups = [
    { code: 'NQ_CNNV', name: 'Nhóm Chủ nhiệm nhiệm vụ', desc: 'Chủ nhiệm các nhiệm vụ khoa học công nghệ.', active: true, roles: ['KHCN_CNNV'], by: 'Đặng Thu Trang', at: '20/11/2026 09:12' },
    { code: 'NQ_TKKH', name: 'Nhóm Thư ký khoa học', desc: 'Thư ký các hội đồng khoa học, theo dõi hồ sơ nhiệm vụ KHCN.', active: true, roles: ['KHCN_TKKH', 'DMDC_XEM'], by: 'Đặng Thu Trang', at: '26/11/2026 14:30' },
    { code: 'NQ_LDDV', name: 'Nhóm Lãnh đạo đơn vị', desc: 'Lãnh đạo đơn vị duyệt nhiệm vụ, đề xuất mua sắm.', active: true, roles: ['KHCN_LDPD', 'DTMS_CH'], by: 'Đặng Thu Trang', at: '18/11/2026 10:05' },
    { code: 'NQ_CVKHCN', name: 'Nhóm Chuyên viên KHCN', desc: 'Chuyên viên Phòng Khoa học công nghệ.', active: true, roles: ['KHCN_CV'], by: 'Đặng Thu Trang', at: '21/11/2026 16:45' },
    { code: 'NQ_QTHT', name: 'Nhóm Quản trị hệ thống', desc: 'Quản trị người dùng, danh mục, quy trình.', active: true, roles: ['IAM_QTHT', 'DMDC_QT', 'QTQT_QT'], by: 'Đặng Thu Trang', at: '10/11/2026 08:30' },
    { code: 'NQ_CGPB', name: 'Nhóm Chuyên gia phản biện', desc: 'Chuyên gia phản biện hồ sơ nhiệm vụ.', active: false, roles: ['KHCN_CGPB'], by: 'Đặng Thu Trang', at: '25/11/2026 11:20' },
    { code: 'NQ_CV', name: 'Nhóm Chuyên viên', desc: 'Nhóm chuyên viên dùng chung trước khi tách theo phân hệ.', active: false, roles: ['KHCN_CV', 'DMDC_XEM'], by: 'Đặng Thu Trang', at: '27/11/2026 15:10' },
    { code: 'NQ_DVDX', name: 'Nhóm Chuyên quản đơn vị đề xuất', desc: 'Chuyên quản lập đề xuất mua sắm của đơn vị.', active: true, roles: ['DTMS_CQ'], by: 'Đặng Thu Trang', at: '19/11/2026 09:40' },
    { code: 'NQ_TTMS', name: 'Nhóm Trung tâm Mua sắm', desc: 'Chuyên viên Trung tâm Mua sắm.', active: true, roles: ['DTMS_TTMS', 'DMDC_XEM'], by: 'Đặng Thu Trang', at: '19/11/2026 09:55' },
    { code: 'NQ_NLD', name: 'Nhóm Người lao động', desc: 'Người lao động chấm công, xem bảng lương của mình.', active: true, roles: ['HR_NLD'], by: 'Đặng Thu Trang', at: '15/11/2026 13:00' },
  ];

  /* ---------- Danh mục chức danh khoa học (users.academic_title_id), chức danh (users.position_id — đồng bộ từ SSO với tài khoản SSO),
     lĩnh vực (users.domain — danh mục Lĩnh vực của Danh mục dùng chung, chọn một như FE IAM), độ mật (data_sensitivity_level — câu hỏi 16: Thường / Mật) ---------- */
  PQ.titles = ['Giáo sư', 'Phó giáo sư', 'Tiến sĩ', 'Thạc sĩ'];
  PQ.positions = ['Giám đốc', 'Phó Giám đốc', 'Trưởng phòng', 'Phó Trưởng phòng', 'Giám đốc trung tâm', 'Nghiên cứu viên', 'Kỹ sư', 'Chuyên viên', 'Chuyên gia'];
  PQ.fields = ['Vô tuyến', 'Radar', 'Điện tử', 'Công nghệ thông tin', 'Đo lường', 'Quản lý khoa học', 'Tài chính'];
  PQ.sens = ['Thường', 'Mật'];
  PQ.genders = ['Nam', 'Nữ'];

  /* ---------- Người dùng (users). type SSO / Local; LDAP hiện như SSO (câu hỏi 3). groups = user_permission_group ---------- */
  const U = (id, name, type, code, unit, groups, o) => Object.assign({ id, name, type, code, unit, groups, email: code.replace(/\d+$/, '') + '@vht.com.vn', phone: '', title: '', position: '', field: '', rank: '', degree: '', gender: '', dob: '', username: '', scopes: [] }, o || {});
  PQ.users = [
    U('u01', 'Nguyễn Văn Hùng', 'SSO', 'hungnv12', 'ttra', ['NQ_CNNV', 'NQ_TKKH'], { phone: '0912345101', title: 'Tiến sĩ' }),
    U('u02', 'Trần Thị Thủy', 'SSO', 'thuytt08', 'cntt', ['NQ_CV', 'NQ_NLD'], { phone: '0912345102', title: 'Thạc sĩ' }),
    U('u03', 'Lê Quang Huy', 'SSO', 'huylq21', 'kcq', ['NQ_TKKH'], { phone: '0912345103', ldap: true }),
    U('u04', 'Phạm Minh Đức', 'SSO', 'ducpm05', 'kcq', [], { phone: '0912345104' }),
    U('u05', 'Ngô Thị Lan', 'Local', 'lannt24', 'cntt', ['NQ_TKKH'], { phone: '0912345105' }),
    U('u06', 'Vũ Đình Khoa', 'Local', 'khoavd21', 'tckt', ['NQ_CVKHCN'], { phone: '0912345106' }),
    U('u07', 'Hoàng Thị Mai', 'SSO', 'maiht20', 'bgd', ['NQ_LDDV'], { phone: '0912345107', title: 'Phó giáo sư' }),
    U('u08', 'Đỗ Thanh Hà', 'SSO', 'hadt22', 'pkhcn', ['NQ_CVKHCN'], { phone: '0912345108' }),
    U('u09', 'Bùi Quốc Tuấn', 'SSO', 'tuanbq23', 'ttvt', ['NQ_CNNV', 'NQ_LDDV'], { phone: '0912345109', title: 'Tiến sĩ' }),
    U('u10', 'Đặng Hữu Phúc', 'SSO', 'phucdh25', 'kcq', ['NQ_TKKH'], { phone: '0912345110' }),
    U('u11', 'Trần Thị Bích', 'SSO', 'bichtt17', 'pkhcn', ['NQ_TKKH', 'NQ_CVKHCN'], { phone: '0912345111' }),
    U('u12', 'Lê Hoàng Dũng', 'Local', 'dunglh18', 'cntt', ['NQ_QTHT'], { phone: '0912345112' }),
    U('u13', 'Phạm Văn Hải', 'SSO', 'haipv23', 'cntt', ['NQ_NLD'], { phone: '0912345113' }),
    U('u14', 'Trịnh Văn Hùng', 'SSO', 'hungtv34', 'cntt', ['NQ_NLD'], { phone: '0912345114' }),
    U('u15', 'Mai Thu Hằng', 'SSO', 'hangmt36', 'cntt', ['NQ_NLD'], { phone: '0912345115' }),
    U('u16', 'Nguyễn Văn An', 'SSO', 'annv16', 'ttra', ['NQ_CNNV'], { phone: '0912345116', title: 'Thạc sĩ' }),
    U('u17', 'Đặng Thu Trang', 'SSO', 'trangdt02', 'cntt', ['NQ_QTHT'], { phone: '0912345117' }),
    U('u18', 'Nguyễn Văn Minh', 'SSO', 'minhnv31', 'ttvt', ['NQ_DVDX'], { phone: '0912345118' }),
    U('u19', 'Phạm Thị Lan', 'SSO', 'lanpt27', 'ttms', ['NQ_TTMS'], { phone: '0912345119' }),
    U('u20', 'Trần Đức Hải', 'SSO', 'haitd29', 'ttvt', ['NQ_LDDV'], { phone: '0912345120' }),
    U('u21', 'Lý Thị Hồng Nhung', 'Local', 'nhunglth40', 'lc-tdan', ['NQ_NLD'], { phone: '0912345121' }),
    U('u22', 'Cao Văn Thịnh', 'SSO', 'thinhcv41', 'vnc', ['NQ_CGPB'], { phone: '0912345122', title: 'Giáo sư' }),
    U('u23', 'Tô Minh Châu', 'SSO', 'chautm42', 'ttdl', [], { phone: '0912345123' }),
    U('u24', 'Kiều Thị Thanh', 'Local', 'thanhkt43', 'lc-tcg', ['NQ_CVKHCN'], { phone: '0912345124' }),
    U('u25', 'Hồ Đức Thắng', 'SSO', 'thanghd44', 'ttra', ['NQ_NLD'], { phone: '0912345125' }),
    U('u26', 'Đinh Quang Vinh', 'SSO', 'vinhdq45', 'ttms', ['NQ_TTMS'], { phone: '0912345126' }),
  ];
  /* Chức danh, lĩnh vực của người dùng mẫu (lĩnh vực chọn một — lấy phần tử đầu). */
  const PF = {
    u01: ['Nghiên cứu viên', ['Radar']], u02: ['Kỹ sư', ['Công nghệ thông tin']], u03: ['Chuyên viên', ['Quản lý khoa học']], u04: ['Chuyên viên', []],
    u05: ['Kỹ sư', ['Công nghệ thông tin']], u06: ['Chuyên viên', ['Tài chính']], u07: ['Phó Giám đốc', ['Vô tuyến', 'Radar']], u08: ['Chuyên viên', ['Quản lý khoa học']],
    u09: ['Giám đốc trung tâm', ['Vô tuyến']], u10: ['Chuyên viên', ['Quản lý khoa học']], u11: ['Phó Trưởng phòng', ['Quản lý khoa học']], u12: ['Kỹ sư', ['Công nghệ thông tin']],
    u13: ['Kỹ sư', ['Công nghệ thông tin']], u14: ['Kỹ sư', ['Công nghệ thông tin']], u15: ['Kỹ sư', ['Công nghệ thông tin']], u16: ['Nghiên cứu viên', ['Radar', 'Điện tử']],
    u17: ['Trưởng phòng', ['Công nghệ thông tin']], u18: ['Chuyên viên', ['Vô tuyến']], u19: ['Chuyên viên', []], u20: ['Phó Giám đốc', ['Vô tuyến']],
    u21: ['Kỹ sư', ['Radar']], u22: ['Chuyên gia', ['Điện tử']], u23: ['Kỹ sư', ['Đo lường']], u24: ['Chuyên gia', ['Quản lý khoa học']], u25: ['Kỹ sư', ['Radar']], u26: ['Chuyên viên', []],
  };
  PQ.users.forEach((u) => { const f = PF[u.id]; if (f) { u.position = f[0]; u.field = f[1][0] || ''; } });
  /* Tài khoản SSO: Học hàm, Học vị đồng bộ từ SSO (chỉ đọc ở màn Chỉnh sửa người dùng SSO). */
  const RD = { u01: ['', 'Tiến sĩ'], u02: ['', 'Thạc sĩ'], u07: ['Phó giáo sư', 'Tiến sĩ'], u09: ['', 'Tiến sĩ'], u11: ['', 'Thạc sĩ'], u16: ['', 'Thạc sĩ'], u20: ['', 'Thạc sĩ'], u22: ['Giáo sư', 'Tiến sĩ'] };
  PQ.users.filter((u) => u.type === 'SSO').forEach((u) => { const r = RD[u.id] || ['', 'Kỹ sư']; u.rank = r[0]; u.degree = r[1]; });
  /* Tài khoản Local (người dùng hệ thống): Tài khoản đăng nhập riêng, Mã nhân viên chỉ gồm số (FE IAM system-user), Giới tính, Ngày sinh. */
  const LC = { u05: ['100524', 'Nữ', '12/03/1990'], u06: ['100621', 'Nam', '05/08/1987'], u12: ['101218', 'Nam', '21/11/1992'], u21: ['102140', 'Nữ', '30/01/1995'], u24: ['102443', 'Nữ', '17/06/1979'] };
  PQ.users.filter((u) => u.type === 'Local').forEach((u) => { const l = LC[u.id]; u.username = u.code; if (l) { u.code = l[0]; u.gender = l[1]; u.dob = l[2]; } });

  /* ---------- Đối tượng dữ liệu theo phân hệ (SRS mục 2.5, data_object.definition) ----------
     rels: quan hệ đơn vị (nhãn trường Đơn vị); self: có "Dữ liệu về chính người dùng"; sens: có Độ mật; docTypes: chọn Loại hồ sơ;
     agg: bảng tổng hợp gom sẵn — chỉ lọc theo Đơn vị (BR-PQ-04-17); kind: loại bản ghi ở kiểu Theo bản ghi cụ thể. */
  PQ.objects = {
    KHCN: [
      { id: 'NV', name: 'Nhiệm vụ', hint: 'Thấy nhiệm vụ và toàn bộ hồ sơ bên trong nhiệm vụ', rels: ['Đơn vị chủ trì'] },
      { id: 'HS', name: 'Loại hồ sơ', hint: 'Chọn loại hồ sơ nào thì thấy toàn bộ dữ liệu của loại hồ sơ đó', rels: ['Đơn vị chủ trì'], docTypes: true },
      { id: 'HD', name: 'Hội đồng', hint: 'Thấy hội đồng xét hồ sơ thuộc đơn vị', rels: ['Đơn vị chủ trì'] },
      { id: 'VB', name: 'Văn bản pháp quy', hint: 'Thấy văn bản do đơn vị xây dựng', rels: ['Đơn vị xây dựng'] },
      { id: 'SP', name: 'Sản phẩm nghiên cứu, sở hữu trí tuệ, công bố', hint: 'Thấy sản phẩm của nhiệm vụ thuộc đơn vị', rels: ['Đơn vị chủ trì'] },
    ],
    DTMS: [
      { id: 'DX', name: 'Đề xuất mua sắm', hint: 'Thấy đề xuất cùng yêu cầu báo giá, rà soát tồn kho của đề xuất', rels: ['Đơn vị đề xuất'], sens: true },
      { id: 'KDT', name: 'Khoản đầu tư', hint: 'Thấy khoản đầu tư và hồ sơ của khoản đầu tư', rels: ['Đơn vị của khoản đầu tư'], sens: true },
      { id: 'DA', name: 'Đề tài / dự án', hint: 'Thấy đề tài / dự án do đơn vị chủ trì', rels: ['Đơn vị chủ trì'], sens: true },
    ],
    HRTOOL: [
      { id: 'HNV', name: 'Nhiệm vụ', hint: 'Thấy nhiệm vụ và phân bổ nhân công của nhiệm vụ', rels: ['Đơn vị chủ trì', 'Đơn vị phân bổ'] },
      { id: 'CC', name: 'Chấm công', hint: 'Thấy bảng chấm công của người lao động thuộc đơn vị', rels: ['Đơn vị của người lao động'], self: true },
      { id: 'BL', name: 'Bảng lương', hint: 'Thấy dòng lương của người lao động thuộc đơn vị', rels: ['Đơn vị của người lao động'], self: true },
      { id: 'BC', name: 'Báo cáo tổng hợp', hint: 'Số liệu CPNC, PBNC, bảng điều khiển tính sẵn theo đơn vị', rels: ['Đơn vị của dòng tổng hợp'], agg: true },
    ],
  };
  /* Danh mục loại hồ sơ của phân hệ Quản lý khoa học công nghệ. */
  PQ.docTypes = ['Chủ trương', 'Xét duyệt', 'Điều chỉnh', 'Dừng', 'Tạm dừng', 'Nghiệm thu', 'Quyết toán'];

  /* ---------- Bản ghi để chọn kiểu Theo bản ghi cụ thể (tìm ở phân hệ sở hữu; quản trị thấy toàn bộ — BR-PQ-02-06) ----------
     kind: nhãn thẻ; parent: bản ghi cha — thấy cả bản ghi con bên trong; sub: dòng phụ. */
  PQ.records = {
    KHCN: [
      { id: 'NV-2026-014', kind: 'Nhiệm vụ', obj: 'NV', name: 'Radar tầm xa', sub: 'Chủ trì: Trung tâm Radar', parent: true },
      { id: 'NV-2026-021', kind: 'Nhiệm vụ', obj: 'NV', name: 'Radar giám sát vùng biển', sub: 'Chủ trì: Khối cơ quan - TCT CNC', parent: true },
      { id: 'NV-2026-030', kind: 'Nhiệm vụ', obj: 'NV', name: 'Radar mảng pha thế hệ mới', sub: 'Chủ trì: Viện Nghiên cứu điện tử', parent: true },
      { id: 'NV-2025-102', kind: 'Nhiệm vụ', obj: 'NV', name: 'Radar cảnh giới', sub: 'Chủ trì: Trung tâm Radar', parent: true },
      { id: 'HS-0231', kind: 'Hồ sơ', obj: 'HS', name: 'Báo cáo nghiệm thu', sub: 'Thuộc NV-2026-014 · Radar tầm xa' },
      { id: 'HS-0232', kind: 'Hồ sơ', obj: 'HS', name: 'Báo cáo giữa kỳ', sub: 'Thuộc NV-2026-014 · Radar tầm xa' },
      { id: 'HS-0244', kind: 'Hồ sơ', obj: 'HS', name: 'Thuyết minh radar mảng pha', sub: 'Thuộc NV-2026-030 · Radar mảng pha thế hệ mới' },
      { id: 'HS-0251', kind: 'Hồ sơ', obj: 'HS', name: 'Xét duyệt nhiệm vụ', sub: 'Thuộc NV-2026-021 · Radar giám sát vùng biển' },
      { id: 'HĐ-2026-007', kind: 'Hội đồng', obj: 'HD', name: 'Hội đồng nghiệm thu nhiệm vụ Radar tầm xa', sub: 'Xét HS-0231' },
      { id: 'VB-2026-003', kind: 'Văn bản pháp quy', obj: 'VB', name: 'Quy chế quản lý nhiệm vụ khoa học công nghệ', sub: 'Xây dựng: Phòng Khoa học công nghệ' },
    ],
    DTMS: [
      { id: 'ĐXMS-2026-0117', kind: 'Đề xuất mua sắm', obj: 'DX', name: 'Mua sắm thiết bị đo kiểm phục vụ phát triển trạm gNodeB thế hệ 2', sub: 'Đơn vị đề xuất: Trung tâm Vô tuyến · Mật', parent: true },
      { id: 'ĐXMS-2026-0120', kind: 'Đề xuất mua sắm', obj: 'DX', name: 'Mua sắm linh kiện module thu phát radar', sub: 'Đơn vị đề xuất: Trung tâm Radar · Mật', parent: true },
      { id: 'ĐXMS-2026-0124', kind: 'Đề xuất mua sắm', obj: 'DX', name: 'Mua sắm máy chủ phục vụ trung tâm dữ liệu', sub: 'Đơn vị đề xuất: Phòng Công nghệ thông tin', parent: true },
      { id: 'ĐXMS-2026-0098', kind: 'Đề xuất mua sắm', obj: 'DX', name: 'Mua sắm thiết bị đo kiểm vô tuyến 2026', sub: 'Đơn vị đề xuất: Trung tâm Vô tuyến', parent: true },
      { id: 'KĐT-2026-005', kind: 'Khoản đầu tư', obj: 'KDT', name: 'Đầu tư phòng thí nghiệm siêu cao tần', sub: 'Đơn vị: Trung tâm Radar', parent: true },
      { id: 'KĐT-2026-011', kind: 'Khoản đầu tư', obj: 'KDT', name: 'Đầu tư hạ tầng trung tâm dữ liệu', sub: 'Đơn vị: Phòng Công nghệ thông tin', parent: true },
      { id: 'DA-2026-019', kind: 'Đề tài / dự án', obj: 'DA', name: 'Dự án phát triển trạm gNodeB thế hệ 2', sub: 'Chủ trì: Trung tâm Vô tuyến' },
    ],
    HRTOOL: [
      { id: 'HR-NV-2026-007', kind: 'Nhiệm vụ', obj: 'HNV', name: 'Phát triển phần mềm điều khiển radar', sub: 'Chủ trì: Trung tâm Radar' },
      { id: 'HR-NV-2026-012', kind: 'Nhiệm vụ', obj: 'HNV', name: 'Nâng cấp hệ thống quản trị khoa học công nghệ', sub: 'Chủ trì: Phòng Công nghệ thông tin' },
      { id: 'BL-2026-10-CNTT', kind: 'Bảng lương', obj: 'BL', name: 'Bảng lương tháng 10/2026', sub: 'Phòng Công nghệ thông tin' },
      { id: 'CC-2026-10-CNTT', kind: 'Chấm công', obj: 'CC', name: 'Bảng chấm công tháng 10/2026', sub: 'Phòng Công nghệ thông tin' },
    ],
  };

  /* ---------- Dòng phạm vi dữ liệu mẫu (data_scope_line + rule + condition) ----------
     kind PV = Theo phạm vi { obj, docTypes, rel, units, who: CREATOR | ALL | DEPT | SELF, people, sens }; BG = Theo bản ghi cụ thể { recs }.
     Dòng chỉ quyết định thấy bản ghi nào; thao tác trên bản ghi theo vai trò trong nhóm quyền (người dùng 30/11, #260, #262). */
  const L = (module, kind, o) => Object.assign({ module, kind }, o);
  const set = (id, lines) => { PQ.users.find((u) => u.id === id).scopes = lines; };
  set('u01', [L('KHCN', 'PV', { obj: 'NV', rel: 'Đơn vị chủ trì', units: ['ttra'], who: 'ALL' }),
    L('KHCN', 'BG', { recs: ['NV-2026-021'] })]);
  set('u02', [L('HRTOOL', 'PV', { obj: 'BL', rel: 'Đơn vị của người lao động', units: [], who: 'SELF' }),
    L('DTMS', 'PV', { obj: 'DX', rel: 'Đơn vị đề xuất', units: ['cntt'], who: 'DEPT', people: ['u12', 'u05', 'u14'], sens: 'Thường' })]);
  set('u05', [L('KHCN', 'BG', { recs: ['HS-0231'] })]);
  set('u06', [L('KHCN', 'PV', { obj: 'HS', docTypes: ['Nghiệm thu'], rel: 'Đơn vị chủ trì', units: ['tckt'], who: 'CREATOR' })]);
  set('u07', [L('KHCN', 'PV', { obj: 'NV', rel: 'Đơn vị chủ trì', units: ['tct'], who: 'ALL' }),
    L('DTMS', 'PV', { obj: 'DX', rel: 'Đơn vị đề xuất', units: ['tct'], who: 'ALL', sens: 'Mật' })]);
  set('u09', [L('KHCN', 'PV', { obj: 'NV', rel: 'Đơn vị chủ trì', units: ['ttvt', 'ttdl'], who: 'ALL' })]);
  set('u18', [L('DTMS', 'PV', { obj: 'DX', rel: 'Đơn vị đề xuất', units: ['ttvt'], who: 'ALL', sens: 'Thường' })]);
  set('u19', [L('DTMS', 'PV', { obj: 'DX', rel: 'Đơn vị đề xuất', units: ['tct'], who: 'ALL', sens: 'Mật' }),
    L('DTMS', 'PV', { obj: 'KDT', rel: 'Đơn vị của khoản đầu tư', units: ['tct'], who: 'ALL', sens: 'Thường' })]);
  set('u13', [L('HRTOOL', 'PV', { obj: 'CC', rel: 'Đơn vị của người lao động', units: [], who: 'SELF' }),
    L('HRTOOL', 'PV', { obj: 'BL', rel: 'Đơn vị của người lao động', units: [], who: 'SELF' })]);
  set('u17', [L('HRTOOL', 'PV', { obj: 'BC', rel: 'Đơn vị của dòng tổng hợp', units: ['tct'] })]);

  D.PQ = PQ;
})();
