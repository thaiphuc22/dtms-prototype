/* Quản trị quy trình (D-2): Quy trình BPMN, Ma trận hành động, Giám sát tiến trình.
   Tài liệu chuẩn bị docs/dtms/prototype-PH02-quy-trinh-chuan-bi.md. B1 SCR-48; B2 SCR-41, 42; SCR-43…47 ở B3–B4. */
(function () {
  const D = window.D, Flow = window.Flow, S = window.Screens;
  const { esc, icon, infoBtn, vSelect, pager, norm, badge, toast, vTreeTable, vAccordion } = window.UI;
  const rerender = () => window.App.render();

  /* T24 Q3: quyền theo mã như source (QT00/01/02/03/05, GS00); D.perms thay cho danh sách vai (P-41, P-118). */
  const can = (code) => D.can(Flow.state.persona, code);
  const noAccess = (title) => `<div class="pg">${title}<div class="vcard pad24"><p class="ov-empty">Bạn chưa được cấp quyền truy cập chức năng này</p></div></div>`;

  /* ---------- Dữ liệu quy trình (§3.1) ----------
     Mỗi quy trình (processDefinitionId) có các phiên bản deploy (processDefinitionKey). page = trang ĐTMS.drawio vẽ sơ đồ.
     T29 B1 (D-54, thay P-37 chốt 2026-09-28): MS01 một quy trình trên trang MS01 v1.1; MS01.01 / .02 / .03 là luồng con. at = ngày deploy: hồ sơ chạy phiên bản mới nhất đã deploy tại ngày tạo hồ sơ. */
  const WF_STATUS = { ACTIVE: ['Hoạt động', 'success'], DELETED: ['Dừng hoạt động', 'warning'] }; // WORKFLOW_STATUS_LABEL_MAP / VARIANT_MAP
  const WORKFLOWS = [
    /* T29 B1 (D-54, thay P-37): một quy trình MS01; MS01.01 / .02 / .03 là luồng con (biến hồ sơ), không phải process definition riêng. */
    { code: 'MS01', id: 'DTMS_MS01', name: D.mainProc.name, versions: [
      { key: '2251799813690112', version: 2, modeler: 'v1.1', deploy: 2, status: 'ACTIVE', page: 'MS01 v1.1', at: '01/07/2026' },
      { key: '2251799813685377', version: 1, modeler: 'v1.0', deploy: 1, status: 'DELETED', page: 'MS01', at: '02/03/2026' }],
      history: [
        { version: 'v1.1', at: '2026-06-30T10:15', current: true, desc: 'Trang MS01 v1.1, 61 bước: một quy trình, luồng con MS01.01 / .02 / .03 theo cổng "Giá trị?" sau bước 10 (Tổng giá trị, ngưỡng phân luồng) và bước 48 (có / không báo cáo TGĐ Tập đoàn).' },
        { version: 'v1.0', at: '2026-03-02T09:40', desc: 'Bản đầu theo quy trình TO-BE MS01.01, 58 bước.' }] },
    { code: 'MS02', id: 'DTMS_MS02', name: 'Điều chỉnh đề xuất mua sắm', versions: [
      { key: '2251799813690540', version: 1, modeler: 'v1.1', deploy: 1, status: 'ACTIVE', page: 'MS02 ver1.1', at: '15/07/2026' }],
      history: [{ version: 'v1.1', at: '2026-07-15T14:05', current: true, desc: 'Điều chỉnh ĐXMS theo cùng khung MS01 v1.1.' }] },
    { code: 'MS13', id: 'DTMS_MS13', name: 'Chủ trương khoản đầu tư', versions: [
      { key: '2251799813691208', version: 1, modeler: 'v1.0', deploy: 1, status: 'ACTIVE', page: 'MS13', at: '04/08/2026' }],
      history: [{ version: 'v1.0', at: '2026-08-04T08:30', current: true, desc: 'Quy trình TO-BE lập, thẩm định, phê duyệt chủ trương khoản đầu tư.' }] },
    { code: 'MS14', id: 'DTMS_MS14', name: 'Dự án đầu tư', versions: [
      { key: '2251799813691536', version: 1, modeler: 'v1.0', deploy: 1, status: 'ACTIVE', page: 'MS14', at: '04/08/2026' }],
      history: [{ version: 'v1.0', at: '2026-08-04T08:45', current: true, desc: 'Quy trình TO-BE lập, thẩm định, phê duyệt dự án đầu tư.' }] },
    /* T67 T1 (D-118): MS18 / MS19 TO-BE — trang MS18, MS19 của ĐTMS.drawio 16/11 (BPMN-DTMS-1611). Ngày deploy GIẢ LẬP 01/10/2026 (mốc dữ liệu mẫu Thầu / Hợp đồng). */
    { code: 'MS18', id: 'DTMS_MS18', name: 'Lập và phê duyệt kế hoạch lựa chọn nhà thầu', versions: [
      { key: '2251799813692410', version: 1, modeler: 'v1.0', deploy: 1, status: 'ACTIVE', page: 'MS18', at: '01/10/2026' }],
      history: [{ version: 'v1.0', at: '2026-10-01T08:00', current: true, desc: 'Quy trình TO-BE 23 bước: tuyến VHT (kiểm tra BM02) và tuyến Tập đoàn (thẩm định, ý kiến Ban ĐTXD, Phiếu trình GQCV), trình ký VOffice / ký cứng, công khai KHLCNT, mở gói cho tổ chức LCNT.' }] },
    { code: 'MS19', id: 'DTMS_MS19', name: 'Tổ chức lựa chọn nhà thầu', versions: [
      { key: '2251799813692482', version: 1, modeler: 'v1.0', deploy: 1, status: 'ACTIVE', page: 'MS19', at: '01/10/2026' }],
      history: [{ version: 'v1.0', at: '2026-10-01T08:15', current: true, desc: 'Quy trình TO-BE 24 bước cho từng gói thầu: quy trình con theo 10 hình thức lựa chọn nhà thầu, thẩm định và phê duyệt KQLCNT, công khai, chuyển sang ký hợp đồng.' }] },
  ];
  /* 08/12/2026 — Quản trị quy trình dùng chung (thiết kế docs/quy-trinh-chung/thiet-ke-service-quy-trinh.md của cds-vht): mỗi quy trình thuộc một phân hệ
     (app = mã phân hệ, tenant Camunda của phân hệ). Quy trình ĐTMS ở trên; quy trình KHCN là dữ liệu mẫu theo 21 mã md_business_code của be/workflow
     (RD08 tách RD08.01–03 theo P-QT-07), mỗi mã một quy trình (P-QT-06). Chưa có sơ đồ trong prototype (page rỗng). */
  WORKFLOWS.forEach((w) => { w.app = 'DTMS'; });
  const KHCN_AT = '15/10/2026';
  [['RD01.01', 'Xét duyệt chủ trương cấp Cơ sở'], ['RD01.02', 'Xét duyệt chủ trương cấp Tập đoàn'], ['RD02.01', 'Xét duyệt nhiệm vụ KHCN cấp Cơ sở'],
    ['RD02.02', 'Xét duyệt nhiệm vụ KHCN cấp Tập đoàn'], ['RD04.01', 'Điều chỉnh chủ nhiệm đề tài qua cơ quan KHCN cấp Cơ sở'],
    ['RD04.02', 'Điều chỉnh nội dung, dự toán không tăng tổng dự toán cấp Cơ sở'], ['RD04.03', 'Điều chỉnh mục tiêu, tăng dự toán không vượt chủ trương cấp Cơ sở'],
    ['RD04.04', 'Xét tạm dừng nhiệm vụ KHCN cấp Cơ sở'], ['RD04.05', 'Xét dừng nhiệm vụ KHCN cấp Cơ sở'], ['RD04.06', 'Điều chỉnh chủ nhiệm đề tài qua cơ quan KHCN cấp Tập đoàn'],
    ['RD04.07', 'Điều chỉnh nội dung, dự toán không tăng tổng dự toán cấp Tập đoàn'], ['RD04.08', 'Điều chỉnh mục tiêu, tăng dự toán không vượt chủ trương cấp Tập đoàn'],
    ['RD04.09', 'Xét tạm dừng nhiệm vụ KHCN cấp Tập đoàn'], ['RD04.10', 'Xét dừng nhiệm vụ KHCN cấp Tập đoàn'], ['RD05.01', 'Nghiệm thu nhiệm vụ KHCN cấp Cơ sở'],
    ['RD05.02', 'Nghiệm thu nhiệm vụ KHCN cấp Tập đoàn'], ['RD06.01', 'Quyết toán nhiệm vụ KHCN cấp Cơ sở'], ['RD06.02', 'Quyết toán nhiệm vụ KHCN cấp Tập đoàn'],
    ['RD07', 'Quản lý danh mục dịch vụ, sản phẩm nghiên cứu'], ['RD08.01', 'Xây dựng công nghệ lõi'], ['RD08.02', 'Thẩm định đề xuất công bố bài báo khoa học'],
    ['RD08.03', 'Đăng ký tài sản trí tuệ (sáng chế)'], ['RD09', 'Quản lý, tổng hợp thông tin']].forEach(([code, name], i) => {
    const key = String(2251799813700000 + i * 64);
    WORKFLOWS.push({ code, id: 'khcn-' + code.toLowerCase().replace('.', '-'), name, app: 'KHCN',
      versions: [{ key, version: 1, modeler: 'v1.0', deploy: 1, status: 'ACTIVE', page: '', at: KHCN_AT }],
      history: [{ version: 'v1.0', at: '2026-10-15T09:00', current: true, desc: 'Bản đầu triển khai trên tenant khcn.' }] });
  });
  /* RD02.02 có phiên bản 2 (20/11) — nghiệp vụ RD02.02 ghim phiên bản 1 để minh hoạ "Ghim phiên bản" (SCR-QT-02). Quy trình thí điểm RD02.01 cho Khối 1. */
  const rd0202 = WORKFLOWS.find((w) => w.code === 'RD02.02');
  rd0202.versions.unshift({ key: '2251799813700960', version: 2, modeler: 'v1.1', deploy: 2, status: 'ACTIVE', page: '', at: '20/11/2026' });
  rd0202.history.forEach((h) => { h.current = false; });
  rd0202.history.unshift({ version: 'v1.1', at: '2026-11-20T15:30', current: true, desc: 'Thêm bước lấy ý kiến chuyên gia độc lập trước Hội đồng.' });
  WORKFLOWS.push({ code: 'RD02.01-TD', id: 'khcn-rd02-01-thi-diem', name: 'Xét duyệt nhiệm vụ KHCN cấp Cơ sở — thí điểm hồ sơ điện tử', app: 'KHCN',
    versions: [{ key: '2251799813701024', version: 1, modeler: 'v1.0', deploy: 1, status: 'ACTIVE', page: '', at: '01/12/2026' }],
    history: [{ version: 'v1.0', at: '2026-12-01T08:00', current: true, desc: 'Thí điểm: bỏ bước nộp bản cứng, Hội đồng chấm trên hệ thống.' }] });
  const APP_NAME = (c) => (D.qtApps[c] || {}).name || c;
  const appOpts = () => Object.keys(D.qtApps).filter((c) => WORKFLOWS.some((w) => w.app === c)).map((c) => ({ value: c, label: APP_NAME(c) }));
  /* T24 Q2: Đồng bộ từ Camunda (SRS-QTQT 3.1.1.5, P-117). Thay đổi mẫu đang chờ trên Camunda — áp một lần: phiên bản mới (MS13 chạy song song với bản cũ),
     MS14 v1 bị xoá trên Camunda → Dừng hoạt động, MS01 phiên bản mới (bản chuẩn 12/10) — luật đã đủ, không sinh thêm. */
  const WF_SEED = JSON.stringify(WORKFLOWS);
  const PENDING = [
    { code: 'MS13', add: { key: '2251799813692104', version: 2, modeler: 'v1.1', deploy: 2, status: 'ACTIVE', page: 'MS13', at: '30/10/2026' },
      at: '2026-10-30T08:10', desc: 'Cập nhật theo bản vẽ quy trình mới; hồ sơ đang chạy giữ phiên bản đã khởi tạo.' },
    { code: 'MS14', add: { key: '2251799813692236', version: 2, modeler: 'v1.1', deploy: 2, status: 'ACTIVE', page: 'MS14', at: '30/10/2026' }, stop: [1],
      at: '2026-10-30T08:20', desc: 'Thay phiên bản 1, phiên bản 1 đã xoá trên Camunda.' },
    { code: 'MS01', add: { key: '2251799813692318', version: 3, modeler: 'v1.2', deploy: 3, status: 'ACTIVE', page: 'MS01 v1.1', at: '30/10/2026' }, rules: true,
      at: '2026-10-30T08:30', desc: 'Cập nhật theo BPMN chuẩn bản 12/10; sinh luật hành động còn thiếu (nếu có).' },
  ];
  const SYNC = { mode: 'ok', done: false };
  function applySync() {
    if (SYNC.done) return;
    SYNC.done = true;
    PENDING.forEach((p) => {
      const w = WORKFLOWS.find((x) => x.code === p.code);
      w.versions.unshift(Object.assign({}, p.add));
      (p.stop || []).forEach((n) => { w.versions.find((v) => v.version === n).status = 'DELETED'; });
      w.history.forEach((h) => { h.current = false; });
      w.history.unshift({ version: p.add.modeler, at: p.at, current: true, desc: p.desc });
      if (p.rules) window.MaTran.fillMissing(p.code);
    });
  }
  function runSync() {
    /* SRS 3.1.1.5: mỗi quy trình một phiên; yêu cầu thủ công bị từ chối, không tạo phiên mới. */
    if (SYNC.mode === 'busy') { toast('<b>Thông báo</b><br>Đang có phiên đồng bộ đang chạy, vui lòng thử lại sau.', 'warn'); return; }
    /* handleSyncFromCamunda: khoá nút khi đang gọi, xong thì toast và tải lại danh sách. */
    L.syncing = true; rerender();
    setTimeout(() => {
      L.syncing = false;
      if (SYNC.mode === 'fail') toast('<b>Đồng bộ thất bại</b><br>Vui lòng thử lại.', 'warn');
      else { applySync(); L.open.clear(); toast('<b>Thành công</b><br>Đã đồng bộ danh sách quy trình từ Camunda.'); }
      rerender();
    }, 800);
  }
  function resetSync() { WORKFLOWS.splice(0, WORKFLOWS.length, ...JSON.parse(WF_SEED)); SYNC.done = false; SYNC.mode = 'ok'; }
  const syncDemo = () => [['ok', 'Bình thường'], ['busy', 'Đang có phiên'], ['fail', 'Lỗi Camunda']]
    .map(([k, label]) => `<button class="btn sm ${SYNC.mode === k ? 'primary' : 'secondary'}" data-wf-mode="${k}">${label}</button>`).join('');
  document.addEventListener('click', (e) => {
    if (e.target.closest('#rs')) resetSync();
  }, true);

  /* SL hồ sơ đang xử lý: đếm từ Giám sát tiến trình (hồ sơ Đang chạy / Quá hạn theo quy trình + phiên bản); quy trình chưa dựng = 0. */
  function processingCount(w, v) {
    return allRows().filter((r) => r.proc === w.code && r.version === v.version && (r.status === 'Đang chạy' || r.status === 'Quá hạn')).length;
  }
  const findVersion = (key) => {
    for (const w of WORKFLOWS) for (const v of w.versions) if (v.key === key) return { w, v };
    return null;
  };

  /* ---------- SCR-41 Danh sách quy trình ---------- */
  /* Tìm kiếm nâng cao (Backlog QLQT, T16 B1): f = tiêu chí đã áp, d = đang nhập; mode 'kw' (ô tìm + lọc Trạng thái) hoặc 'adv', như Giám sát tiến trình. */
  const emptyWf = () => ({ code: '', id: '', name: '', app: null, st: null, from: '', to: '', busy: null });
  const L = { kw: '', st: null, app: null, page: 1, size: 10, psOpen: false, open: new Set(), syncing: false, adv: false, mode: 'kw', f: emptyWf(), d: emptyWf() };
  const dkey = (s) => { const [d, m, y] = String(s || '').split('/'); return y ? `${y}${m}${d}` : ''; };

  function listRows() {
    const kw = norm(L.kw), f = L.f, adv = L.mode === 'adv';
    const st = adv ? f.st : L.st, app = adv ? f.app : L.app;
    /* Phiên bản khớp: trạng thái + khoảng ngày deploy (nâng cao). */
    const verOk = (w, v) => (!st || v.status === st) && (!adv || ((!f.from || dkey(v.at) >= dkey(f.from)) && (!f.to || dkey(v.at) <= dkey(f.to))
      && (!f.busy || (processingCount(w, v) > 0) === (f.busy === 'YES'))));
    const wfOk = (w) => (adv
      ? (!f.code || norm(w.code).includes(norm(f.code))) && (!f.id || norm(w.id).includes(norm(f.id))) && (!f.name || norm(w.name).includes(norm(f.name)))
      : !kw || norm(`${w.code} ${w.id} ${w.name}`).includes(kw));
    return WORKFLOWS.filter((w) => (!app || w.app === app) && wfOk(w) && w.versions.some((v) => verOk(w, v)))
      .map((w) => {
        const vers = w.versions.filter((v) => verOk(w, v));
        const latest = w.versions.reduce((a, b) => (b.version > a.version ? b : a));
        return { key: w.id, w, version: latest.version, count: w.versions.reduce((s, v) => s + processingCount(w, v), 0), hasChildren: vers.length > 0,
          children: vers.map((v) => ({ key: v.key, w, v, isVersion: true, version: v.version, count: processingCount(w, v) })) };
      });
  }

  function list() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/workflow-management/workflow-management.component.html
    //       + workflow-management.facade.ts, shared/constants/workflow.constants.ts; @khcn-core/ui vht-tree-table
    const info = {
      scr: 'SCR-41', name: 'Danh sách quy trình', uc: 'UC-02-01 · UR-WF-01',
      notes: [
        '<b>Phân hệ Quản trị quy trình dùng chung</b> (08/12, người dùng chọn "chuyển hẳn"): thẻ riêng ở Danh sách Phân hệ; nhóm menu Quản lý quy trình của ĐTMS bỏ, route cũ chuyển sang #/qt/…. Danh sách gồm quy trình của mọi phân hệ đã đăng ký (cột / lọc <b>Phân hệ</b> = phân hệ sở hữu, tenant Camunda của phân hệ). Thật: một bảng quy trình duy nhất thay hai bản camunda_bpmn_diagrams của be/workflow và be/dtms (bản fork); API thêm subsystemCode. Thiết kế service Quản trị quy trình dùng chung (docs/quy-trinh-chung/thiet-ke-service-quy-trinh.md của cds-vht, 08/12/2026).',
        'Quy trình KHCN là dữ liệu mẫu theo 21 mã nghiệp vụ của be/workflow (RD08 tách RD08.01–03, P-QT-07); sơ đồ chưa có trong bản xem thử. RD02.02 có phiên bản 2 (20/11) nhưng hồ sơ vẫn chạy phiên bản 1 vì nghiệp vụ ghim phiên bản (xem Danh mục nghiệp vụ).',
        'Không có Thêm mới: quy trình vào hệ thống qua "Đồng bộ từ Camunda" (deploy từ Web Modeler). Nút đồng bộ chỉ hiện khi có quyền QT03.',
        'Đồng bộ (SRS 3.1.1.5, P-117 GIẢ LẬP): lần đầu áp thay đổi mẫu đang chờ trên Camunda — MS13 thêm phiên bản 2 (bản 1 vẫn Hoạt động, hồ sơ đang chạy giữ bản đã khởi tạo); MS14 thêm phiên bản 2, phiên bản 1 đã xoá trên Camunda chuyển Dừng hoạt động; MS01 thêm phiên bản 3 (bản chuẩn 12/10) và sinh luật hành động còn thiếu nếu có — dữ liệu mẫu đã đủ luật, xoá một luật ở Ma trận hành động để thấy luật được sinh lại (xem Đối soát BPMN). Lần sau không còn thay đổi. Danh sách tải lại, các dòng thu gọn. Thông báo giữ câu chữ FE, không có số lượng vì API trả void; số bản ghi thêm / dừng / luật sinh mới ghi ở log phía BE.',
        'Nút demo nổi › Đồng bộ từ Camunda chọn ca: Đang có phiên (báo ngay, không khoá nút, không đổi dữ liệu); Lỗi Camunda (báo Đồng bộ thất bại, giữ nguyên dữ liệu, không ghi một phần). Đồng bộ realtime theo sự kiện deploy không có thao tác trên màn.',
        'Quyền (T24 Q3, P-118): QT00 / QT01 vào danh sách; QT02 mới có liên kết Mã quy trình (không có thì hiện chữ); QT03 mới có nút đồng bộ. Tài khoản Người dùng quản trị quy trình không có QT03.',
        'Bảng cây như source: dòng cha = quy trình (Mã quy trình "-", không có badge), bấm ▾ mở dòng con = từng phiên bản deploy; Mã quy trình ở dòng con là liên kết mở Chi tiết quy trình. Tìm kiếm / lọc Trạng thái thu gọn lại mọi dòng.',
        '<b>T29 B1 (D-54, thay P-37):</b> MS01 Phê duyệt đề xuất mua sắm là một quy trình (một process definition); MS01.01 / .02 / .03 là luồng con — biến của hồ sơ do cổng sau bước 10 và bước 48 đặt, không phải lựa chọn khi tạo hồ sơ.',
        'SL hồ sơ đang xử lý đếm từ hồ sơ đang chạy của từng quy trình (cùng số với Giám sát tiến trình: Đang chạy + Quá hạn); hồ sơ MS01 tạo trước 01/07/2026 chạy phiên bản 1 (đã dừng hoạt động nhưng vẫn xử lý nốt). MS02 đếm hồ sơ Điều chỉnh ĐXMS; MS13, MS14 chưa có hồ sơ.',
        'Dữ liệu: 4 quy trình theo các trang BPMN — MS01 (phiên bản 2: MS01 v1.1, phiên bản 1: MS01), MS02 ver1.1, MS13, MS14. Mã Camunda = BPMN process id.',
        'Tìm kiếm nâng cao (Backlog, T16 B1 — source chưa có): Mã quy trình, Mã Camunda, Tên quy trình, Trạng thái, Ngày deploy từ / đến, Có hồ sơ đang xử lý. Mở panel thì ẩn ô tìm và ô Trạng thái như các màn danh sách khác (B5); dòng con chỉ còn phiên bản khớp điều kiện. BE: thêm tham số lọc cho API danh sách quy trình.',
        'Quy trình bị xoá trên Camunda (Backlog Tích hợp › "Đánh dấu quy trình đã bị xóa từ Camunda"): Camunda chỉ có Hoạt động / Xoá, app ghi trạng thái DELETED và hiện <b>Dừng hoạt động</b> — đúng WORKFLOW_STATUS_LABEL_MAP của source (MS01 phiên bản 1). Không thêm trạng thái mới.',
      ],
      q: ['P-117', 'P-118'], src: 'workflow-management/workflow-management.component (repo-khcn-dtms-fe cùng cấu trúc) · /workflow-management',
    };
    const title = `<div class="pg-head"><div class="l"><h1 class="pg-title lg">Danh sách quy trình${infoBtn(info)}</h1></div>
      ${can('QT03') ? `<div class="r"><button type="button" class="vbtn primary" data-wf="sync" ${L.syncing ? 'disabled' : ''}>Đồng bộ từ Camunda</button></div>` : ''}</div>`;
    if (!can('QT00') && !can('QT01')) return noAccess(title);
    const rows = listRows();
    const pages = Math.max(1, Math.ceil(rows.length / L.size));
    if (L.page > pages) L.page = pages;
    const from = (L.page - 1) * L.size;
    const dash = '<span class="dash">-</span>';
    const columns = [
      { h: 'Mã quy trình', w: 220, toggler: true, cell: (r) => (!r.isVersion ? '-' : can('QT02') ? `<a class="link" href="#/qt/quy-trinh/${r.v.key}" data-go="qt/quy-trinh/${r.v.key}">${esc(r.w.code)}</a>` : esc(r.w.code)) },
      { h: 'Phân hệ', w: 190, cell: (r) => `<span class="clamp">${esc(APP_NAME(r.w.app))}</span>` },
      { h: 'Mã Camunda', w: 160, cell: (r) => `<span class="clamp">${esc(r.w.id)}</span>` },
      { h: 'Tên quy trình', min: 200, cell: (r) => `<span class="clamp">${esc(r.w.name)}</span>` },
      { h: 'Trạng thái', w: 180, align: 'c', cell: (r) => (r.isVersion ? badge(...WF_STATUS[r.v.status]) : dash) },
      { h: 'Phiên bản', w: 90, cell: (r) => `<span class="clamp">${r.version || '-'}</span>` },
      { h: 'SL hồ sơ đang xử lý', w: 150, cell: (r) => String(r.count || 0) },
    ];
    return `<div class="pg">
      ${title}
      <div class="vcard pad24">
        <div class="pg-head"><h2 class="blk-t"><span class="bar"></span>Danh sách quy trình</h2><div class="r">
          ${L.adv ? '' : `<div style="width:220px">${vSelect({ id: 'wf-app', value: L.app, clear: true, searchable: false, placeholder: 'Phân hệ',
            options: appOpts(),
            onChange: (v) => { L.app = v; L.mode = 'kw'; L.page = 1; L.open.clear(); rerender(); } })}</div>
          <div style="width:220px">${vSelect({ id: 'wf-st', value: L.st, clear: true, placeholder: 'Trạng thái',
            options: Object.entries(WF_STATUS).map(([value, [label]]) => ({ value, label })),
            onChange: (v) => { L.st = v; L.mode = 'kw'; L.page = 1; L.open.clear(); rerender(); } })}</div>
          <label class="vsearch" style="width:264px">${icon('search')}<input id="wf-kw" maxlength="255" placeholder="Tìm kiếm theo mã, tên quy trình" value="${esc(L.kw)}"></label>`}
          <button type="button" class="vbtn ${L.adv ? 'active' : 'secondary'}" data-wf="adv">${L.adv ? 'Ẩn tìm kiếm nâng cao' : 'Tìm kiếm nâng cao'}</button></div></div>
        ${L.adv ? wfAdvPanel() : ''}
        ${vTreeTable({ id: 'wf', columns, rows: rows.slice(from, from + L.size), from, expanded: L.open, click: true, maxH: 'calc(100vh - 380px)',
          onToggle: (k) => { if (L.open.has(k)) L.open.delete(k); else L.open.add(k); rerender(); } })}
        ${pager({ id: 'wf', total: rows.length, page: L.page, size: L.size, open: L.psOpen })}
      </div></div>`;
  }

  function wfAdvPanel() {
    const d = L.d;
    const txt = (k, label, ph) => `<div class="vfield"><div class="lr"><label>${label}</label></div><input class="vctl" data-wff="${k}" maxlength="255" placeholder="${ph}" value="${esc(d[k])}"></div>`;
    const sel = (k, label, ph, options) => `<div class="vfield"><div class="lr"><label>${label}</label></div>${vSelect({ id: 'wfa-' + k, value: d[k], clear: true, placeholder: ph, options,
      onChange: (v) => { d[k] = v; rerender(); } })}</div>`;
    return `<form class="adv" data-wfadv>
      <div class="grid3">
        ${txt('code', 'Mã quy trình', 'Nhập mã quy trình')}${txt('id', 'Mã Camunda', 'Nhập mã Camunda')}${txt('name', 'Tên quy trình', 'Nhập tên quy trình')}
        ${sel('app', 'Phân hệ', 'Tất cả phân hệ', appOpts())}
        ${sel('st', 'Trạng thái', 'Tất cả trạng thái', Object.entries(WF_STATUS).map(([value, [label]]) => ({ value, label })))}
        ${window.UI.vDateRange({ label: 'Ngày deploy', from: ['data-wff="from"', d.from], to: ['data-wff="to"', d.to] })}
        ${sel('busy', 'Có hồ sơ đang xử lý', 'Tất cả', [{ value: 'YES', label: 'Có' }, { value: 'NO', label: 'Không' }])}
      </div>
      <div class="acts"><button type="button" class="vbtn secondary" data-wf="adv-reset">Làm mới</button><button type="submit" class="vbtn primary">Tìm kiếm</button></div></form>`;
  }

  /* ---------- SCR-42 Chi tiết quy trình ---------- */
  const DT = { key: null, sel: null, closed: new Set() };
  /* T10 B4: bước của MS01 — mã biểu mẫu trong ô Biểu mẫu là link mở Thiết kế biểu mẫu (E-Form Phê duyệt ĐXMS). */
  const EFORM_PROCS = ['MS01'];
  const TYPE_GROUPS = (el, code) => {
    const f = (label, value, html) => ({ label, value: value || '-', html });
    /* Phân công (T24 Q4, SRS 3.1.1.2): Người cụ thể = Assignment/Assignee, Cần vai trò = Candidate users. Dữ liệu mẫu: bước đầu giao người lập hồ sơ, còn lại theo vai của bước. */
    const task = el.id.replace(/^Activity_/, ''), def = code === 'MS14' ? null : (D.flows[D.familyOf(code)] || {})[task];
    const assignee = Number(task) === 1 ? '=initiator' : '', need = def && def.who ? window.MaTran.roleLabels(def.who).join(', ') : '';
    const base = [{ key: 'common', label: 'Chung', fields: [f('Tên', el.name), f('ID', el.id)] },
      { key: 'documentation', label: 'Tài liệu mô tả', fields: [f('Mô tả', el.doc)] }];
    /* T67 T1: subprocess MS19 (callActivity) — trình tự theo hình thức LCNT, sơ đồ con chưa có (GIẢ LẬP, P-77): chỉ Chung + Tài liệu mô tả. */
    if (el.type === 'callActivity') return base;
    if (el.type === 'serviceTask') return base.concat([{ key: 'integration', label: 'Tích hợp', fields: [f('Job type (Worker xử lý)', el.job),
      f('Mô tả Job Type', 'Worker backend nhận job theo type này — chọn từ danh mục để tránh gõ sai.')] }]);
    return base.concat([
      { key: 'assignment', label: 'Phân công', fields: [f('Nhóm phụ trách', el.actor), f('Người cụ thể', assignee), f('Cần vai trò', need)] },
      { key: 'form', label: 'Biểu mẫu phần tử', fields: [f('Biểu mẫu', el.form, el.form && EFORM_PROCS.includes(code) ? window.EForm.linkRefs(el.form) : null)] }]);
  };
  const pad2 = (n) => String(n).padStart(2, '0');
  function elementOf(page, id, code) {
    const n = window.BPMN_DIAGRAMS[page].nodes.find((x) => x.el && x.el.id === id);
    if (!n) return null;
    const el = Object.assign({}, n.el);
    /* Job type mẫu cho Service Task: <mã quy trình>.<id phần tử>. */
    if (el.type === 'serviceTask') el.job = `dtms.${code.toLowerCase()}.${id.replace(/^Activity_/, 'task-')}`;
    return el;
  }

  function detail(key) {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/workflow-management/workflow-detail/workflow-detail.component.html
    //       + workflow-detail.facade.ts (elementDetailGroups), components/bpmn-viewer (toolbar, SELECTED_MARKER)
    const info = {
      scr: 'SCR-42', name: 'Chi tiết quy trình', uc: 'UC-02-01 · UR-WF-01, UR-WF-03',
      notes: [
        'Bố cục lấy nguyên từ workflow-detail: trái 5/7 = Thông tin quy trình (3 cột) + Sơ đồ quy trình (500px); phải 2/7 = Lịch sử phiên bản (vht-timeline, chấm đỏ = phiên bản hiện hành). Trạng thái hiện chữ, không badge.',
        'Bấm một phần tử trên sơ đồ (task, cổng, sự kiện) → viền đỏ và panel bên phải sơ đồ: tiêu đề = loại phần tử (userTask, serviceTask, exclusiveGateway…) + tên; các nhóm Chung / Tài liệu mô tả / Phân công / Biểu mẫu phần tử, riêng Service Task thay Phân công + Biểu mẫu bằng Tích hợp. Nút × đóng panel.',
        'Nội dung phần tử lấy từ nhãn task trong ĐTMS.drawio: Tác nhân → Nhóm phụ trách (không có thì lấy tên lane), Thực hiện → Mô tả, Biểu mẫu → Biểu mẫu. ID phần tử (Activity_11…) và Job type là dữ liệu mẫu; bản thật đọc từ XML đã deploy.',
        'Sơ đồ vẽ lại bằng SVG thay bpmn-js: toolbar Phóng to / Thu nhỏ như source (nhân 1,25 mỗi lần thay vì cộng 0,1 vì sơ đồ rộng ~28.000px) và Bản đồ thu nhỏ (SRS 3.1.1.2, source diagram-js-minimap: đóng khi mở màn, góc dưới trái, 200×112, khung đỏ là vùng đang xem, bấm để nhảy tới); mở ở chế độ vừa khung (fit-viewport).',
        'Phân công (T24 Q4): Người cụ thể = Assignee, Cần vai trò = Candidate users của BPMN; dữ liệu mẫu suy từ vai của bước, MS14 chưa có mô tả bước nên hiện "-". Service Task có thêm Mô tả Job Type theo SRS 3.1.1.2 (source hiện chỉ có Job type).',
        'Quyền (T24 Q3, P-118): QT02 vào màn này; QT05 mới có khối Lịch sử phiên bản (không có thì để trống cột phải như source).',
        'Lịch sử phiên bản là các phiên bản Web Modeler (type MODELER) của quy trình, không phải lịch sử deploy.',
        'Biểu mẫu phần tử (MS01): mã BM-xx / Checklist xx có trong Quản lý E-Form là liên kết mở Thiết kế biểu mẫu; quay lại về màn này. Biểu mẫu đang Dừng hoạt động mở ở chế độ chỉ xem. MS02, MS13, MS14 chưa có biểu mẫu E-Form tương ứng (P-43, P-44) nên chỉ hiện chữ.',
      ],
      q: ['P-44', 'P-118'], src: 'workflow-management/workflow-detail (repo-khcn-dtms-fe cùng cấu trúc) · /workflow-management/:id?processDefinitionId=',
    };
    const head = `<div class="pg-head"><div class="l"><button class="vbtn back" data-go="qt/quy-trinh" aria-label="Quay lại">${icon('back')}</button>
      <h1 class="pg-title lg">Chi tiết quy trình${infoBtn(info)}</h1></div></div>`;
    if (!can('QT02')) return noAccess(head);
    const found = findVersion(key);
    if (!found) return `<div class="pg">${head}<div class="vcard pad24"><div class="empty-t">Không tìm thấy quy trình.</div></div></div>`;
    const { w, v } = found;
    if (DT.key !== key) { DT.key = key; DT.sel = null; DT.closed = new Set(); }
    const el = DT.sel && v.page ? elementOf(v.page, DT.sel, w.code) : null;
    const kv = (k, val) => `<div><div class="k">${k}</div><div class="v clamp">${esc(val == null || val === '' ? '-' : val)}</div></div>`;
    const dt = (s) => { const d = new Date(s); return [`${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`, `${pad2(d.getHours())}:${pad2(d.getMinutes())}`]; };
    const panel = el ? `<aside class="wf-el">
        <div class="wf-el-h"><div class="min0"><div class="t clamp">${esc(el.type || '-')}</div><div class="s clamp">${esc(el.name || '-')}</div></div>
          <button type="button" class="wf-el-x" data-wf="close-el" aria-label="Đóng">${icon('x')}</button></div>
        ${vAccordion({ id: 'wf-el', closed: DT.closed, onToggle: (k) => { if (DT.closed.has(k)) DT.closed.delete(k); else DT.closed.add(k); rerender(); },
          items: TYPE_GROUPS(el, w.code).map((g) => ({ key: g.key, label: g.label,
            body: g.fields.map((f) => `<div class="wf-f"><div class="k">${esc(f.label)}</div><div class="v clamp">${f.html || esc(f.value)}</div></div>`).join('') })) })}
      </aside>` : '';
    return `<div class="pg">
      ${head}
      <div class="tgrid">
        <div class="tmain">
          <section class="vcard pad24 gen"><h3>Thông tin quy trình</h3><div class="ginfo c3">
            ${kv('Phân hệ', APP_NAME(w.app))}${kv('Mã quy trình', w.code)}${kv('Mã Camunda', w.id)}${kv('Tên quy trình', w.name)}${kv('Phiên bản', v.modeler)}
            ${kv('Phiên bản Deploy', v.deploy)}${kv('Trạng thái', WF_STATUS[v.status][0])}${kv('Số hồ sơ đang xử lý', processingCount(w, v))}</div></section>
          <div class="wf-dg ${el ? 'sel' : ''}">
            <section class="vcard pad24 gen"><h3>Sơ đồ quy trình</h3>
              ${v.page ? window.BpmnView.html('wf/' + key, [], 500, { page: v.page, toolbar: true, select: true, selected: DT.sel })
                : '<div class="empty-t" data-wf-nodiagram>Sơ đồ quy trình của phân hệ này chưa có trong bản xem thử.</div>'}</section>
            ${panel}
          </div>
        </div>
        ${can('QT05') ? `<section class="vcard pad24 trail gen"><h3>Lịch sử phiên bản</h3>
          ${w.history.length ? `<ul class="vtl wf-vh">${w.history.map((h) => { const [d, t] = dt(h.at); return `<li><span class="mk ${h.current ? 'on' : ''}"></span><div class="wf-vh-c">
            <div class="top"><span class="vn">${esc(h.version)}</span><span class="when">${d}<i></i>${t}</span></div>
            <div class="nm clamp">${esc(w.name)}</div>${h.desc ? `<div class="ds clamp">Mô tả phiên bản: ${esc(h.desc)}</div>` : ''}</div></li>`; }).join('')}</ul>`
            : '<div class="empty-t">Chưa có phiên bản nào.</div>'}</section>` : ''}
      </div></div>`;
  }

  document.addEventListener('bpmn-element', (e) => {
    if (!String(e.detail.key).startsWith('wf/')) return;
    DT.sel = e.detail.id; rerender();
  });
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-pager="wf"]')) {
      const b = t.closest('[data-pg]'), s = t.closest('[data-ps]');
      if (b) L.page = Number(b.dataset.pg);
      else if (s) { L.size = Number(s.dataset.ps); L.page = 1; L.psOpen = false; } else if (t.closest('[data-ps-open]')) L.psOpen = !L.psOpen;
      else return;
      rerender(); return;
    }
    if (L.psOpen && !t.closest('[data-pager]')) { L.psOpen = false; rerender(); }
    const m = t.closest('[data-wf-mode]');
    if (m) { SYNC.mode = m.dataset.wfMode; rerender(); return; }
    const b = t.closest('[data-wf]');
    if (!b) return;
    if (b.dataset.wf === 'close-el') { DT.sel = null; rerender(); return; }
    if (b.dataset.wf === 'adv') { L.adv = !L.adv; rerender(); return; }
    if (b.dataset.wf === 'adv-reset') { L.d = emptyWf(); L.f = emptyWf(); L.mode = 'adv'; L.page = 1; L.open.clear(); rerender(); return; }
    if (b.dataset.wf === 'sync' && !L.syncing) runSync();
  });
  document.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-wfadv]')) return;
    e.preventDefault();
    L.f = Object.assign({}, L.d, { code: L.d.code.trim(), id: L.d.id.trim(), name: L.d.name.trim() }); L.mode = 'adv'; L.page = 1; L.open.clear(); rerender();
  });
  document.addEventListener('input', (e) => {
    const f = e.target.closest && e.target.closest('[data-wff]');
    if (f) L.d[f.dataset.wff] = f.value;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.id !== 'wf-kw') return;
    L.kw = e.target.value.trim(); L.mode = 'kw'; L.page = 1; L.open.clear(); rerender();
    const k = document.getElementById('wf-kw');
    if (k) { k.focus(); k.setSelectionRange(k.value.length, k.value.length); }
  });

  /* ---------- SCR-48 Giám sát tiến trình (chỉ xem, D-3) ---------- */
  /* Trạng thái = chuỗi BE trả về, màu theo PROCESS_MONITORING_STATUS_VARIANT_MAP. */
  const STATUS = { 'Đang chạy': 'info', 'Hoàn thành': 'success', 'Quá hạn': 'warning', 'Đã hủy': 'error' };
  /* Ô lọc Trạng thái lấy từ GET /process-instances/statuses — BE bỏ "Đã hủy" khỏi danh sách này. */
  const FILTER_STATUS = ['Đang chạy', 'Hoàn thành', 'Quá hạn'];
  /* Quy trình của hồ sơ = quy trình chọn khi tạo (c.flow); phiên bản = bản mới nhất đã deploy tại ngày tạo hồ sơ (chưa có thì bản đầu). */
  /* T29 B1: hồ sơ Phê duyệt (c.flow = luồng con MS01.0x) thuộc quy trình MS01. */
  const procCode = (flow) => (/^MS01\.0[1-3]$/.test(flow || '') ? 'MS01' : flow);
  const wfOf = (code) => WORKFLOWS.find((w) => w.code === procCode(code));
  function versionAt(w, created) {
    const on = w.versions.filter((v) => parseDate(v.at) <= parseDate(created));
    return on.length ? Math.max(...on.map((v) => v.version)) : Math.min(...w.versions.map((v) => v.version));
  }
  const parseDate = (s) => { const [d, m, y] = s.split('/').map(Number); return new Date(y, m - 1, d); };
  /* Mã Camunda (process instance key) 16 chữ số, cố định theo mã hồ sơ. */
  const camundaKey = (code) => '2251799813' + String(685000 + Number(code.replace(/\D/g, '').slice(-4)) * 37).padStart(6, '0');

  /* Hồ sơ KĐT (B5): instance MS13 (cả khi chưa xác định nhóm, D-7) hoặc MS14 (hồ sơ mới sau chuyển luồng). */
  function kdtRows() {
    const clock = Flow.state.clock;
    return Flow.kdtCases().map((c) => {
      let status = { done: 'Hoàn thành', moved: 'Đã hủy', stopped: 'Đã hủy' }[c.st] || 'Đang chạy';
      let step = '';
      if (c.st === 'processing') {
        const live = c.live && c.code === Flow.state.code;
        const names = live ? [...new Set(Flow.state.tokens.map((t) => Flow.taskName(t.sub || t.task)))] : window.Kdt.stepName(c).split(', ').filter(Boolean);
        step = names.length ? names[0] + (names.length > 1 ? ` (+${names.length - 1})` : '') : '';
        if (live ? Flow.state.tokens.some((t) => S.dueOf(t.task, t.since) < clock) : c.late) status = 'Quá hạn';
      }
      const proc = c.flow === 'MS14' ? 'MS14' : 'MS13', w = wfOf(proc);
      return { app: 'DTMS', status, key: camundaKey(c.code), code: c.code, href: 'ho-so-kdt/' + encodeURIComponent(c.code), step, proc, name: w.name,
        version: versionAt(w, c.created), created: c.created, updated: c.updated };
    });
  }

  /* 08/12 — Quản trị quy trình dùng chung: instance của phân hệ khác (KHCN) là dữ liệu mẫu; hồ sơ KHCN mở ở app KHCN nên mã hồ sơ không là liên kết.
     RD02.02 chạy phiên bản 1 kể cả sau khi deploy v2 (20/11) vì nghiệp vụ RD02.02 ghim phiên bản 1 (SCR-QT-02). */
  const KHCN_RUNS = [['HS-KHCN-2026-0041', 'RD02.02', 1, 'Đang chạy', 'Hội đồng KHCN cấp Tập đoàn chấm điểm', '20/10/2026', '05/12/2026'],
    ['HS-KHCN-2026-0057', 'RD02.02', 1, 'Đang chạy', 'Thư ký tổng hợp hồ sơ trình Hội đồng', '25/11/2026', '06/12/2026'],
    ['HS-KHCN-2026-0063', 'RD02.01-TD', 1, 'Đang chạy', 'Hội đồng chấm trên hệ thống', '02/12/2026', '07/12/2026'],
    ['HS-KHCN-2026-0049', 'RD05.01', 1, 'Quá hạn', 'Thư ký Hội đồng lập biên bản nghiệm thu', '03/11/2026', '20/11/2026'],
    ['HS-KHCN-2026-0012', 'RD04.02', 1, 'Hoàn thành', '', '16/10/2026', '28/11/2026']];
  const khcnRows = () => KHCN_RUNS.map(([code, proc, version, status, step, created, updated]) => {
    const w = WORKFLOWS.find((x) => x.code === proc);
    return { app: 'KHCN', status, key: camundaKey(code), code, href: null, step, proc, name: w.name, version, created, updated };
  });
  /* Mọi phân hệ (màn Giám sát của khung qt). monitorRows() giữ nghĩa cũ — chỉ hồ sơ ĐTMS — cho báo cáo ĐTMS, đếm hồ sơ… */
  const monitorRows = () => allRows().filter((r) => r.app === 'DTMS');
  function allRows() {
    const clock = Flow.state.clock;
    return S.allCases().map((c) => {
      let status = { done: 'Hoàn thành', moved: 'Đã hủy', stopped: 'Đã hủy' }[c.st] || 'Đang chạy';
      let step = '';
      if (c.st === 'processing') {
        if (c.live) {
          const names = [...new Set(Flow.state.tokens.map((t) => Flow.taskName(t.task)))];
          step = names.length ? names[0] + (names.length > 1 ? ` (+${names.length - 1})` : '') : '';
          if (Flow.state.tokens.some((t) => S.dueOf(t.task, t.since) < clock)) status = 'Quá hạn';
        } else {
          step = c.step;
          if (c.late) status = 'Quá hạn';
        }
      }
      const w = wfOf(c.flow);
      return { app: 'DTMS', status, key: camundaKey(c.code), code: c.code, href: S.caseHref(c), step, proc: procCode(c.flow), name: w ? w.name : c.flow,
        version: w ? versionAt(w, c.created) : 1, created: c.created, updated: c.updated };
    }).concat(kdtRows(), khcnRows()).sort((a, b) => parseDate(b.created) - parseDate(a.created));
  }

  const emptyFilter = () => ({ key: '', code: '', proc: '', st: null, app: null });
  /* kw: ô tìm kiếm nhanh; f: tiêu chí nâng cao đã áp; d: đang nhập. Hai kiểu tìm độc lập, chỉ một hiện (process-monitoring). */
  const G = { kw: '', app: null, mode: 'kw', adv: false, f: emptyFilter(), d: emptyFilter(), page: 1, size: 10, psOpen: false };
  const keyInvalid = (v) => !/^\d*$/.test(v);

  function filtered() {
    const f = G.f;
    return allRows().filter((r) => (G.mode === 'kw'
      ? (!G.app || r.app === G.app) && (!G.kw || norm(r.key + ' ' + r.code).includes(norm(G.kw)))
      : (!f.app || r.app === f.app) && (!f.key || r.key.includes(f.key)) && (!f.code || norm(r.code).includes(norm(f.code)))
        && (!f.proc || norm(`${r.name} ${r.proc}`).includes(norm(f.proc))) && (!f.st || r.status === f.st)));
  }

  function advPanel() {
    const d = G.d;
    const bad = keyInvalid(d.key);
    const txt = (k, label, ph, err) => `<div class="vfield ${err ? 'invalid' : ''}" data-gfield="${k}"><div class="lr"><label>${label}</label></div>
      <input class="vctl" data-gf="${k}" maxlength="255" placeholder="${ph}" value="${esc(d[k])}"><p class="msg" ${err ? '' : 'hidden'}>Chỉ nhập số</p></div>`;
    return `<form class="adv" data-gadv>
      <div class="grid3">
        <div class="vfield"><div class="lr"><label>Phân hệ</label></div>${vSelect({ id: 'g-app', value: d.app, clear: true, searchable: false, placeholder: 'Tất cả phân hệ',
          options: appOpts(), onChange: (v) => { d.app = v; rerender(); } })}</div>
        ${txt('key', 'Mã Camunda', 'Nhập mã Camunda', bad)}${txt('code', 'Mã hồ sơ', 'Nhập mã hồ sơ')}${txt('proc', 'Quy trình', 'Nhập mã quy trình, tên quy trình')}
        <div class="vfield"><div class="lr"><label>Trạng thái</label></div>${vSelect({ id: 'g-st', value: d.st, clear: true, placeholder: 'Tất cả trạng thái',
          options: FILTER_STATUS.map((v) => ({ value: v, label: v })), onChange: (v) => { d.st = v; rerender(); } })}</div>
      </div>
      <div class="acts"><button type="button" class="vbtn secondary" data-g="reset">Làm mới</button><button type="submit" class="vbtn primary">Tìm kiếm</button></div></form>`;
  }

  function monitor() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/process-monitoring/process-monitoring.component.html
    //       + shared/constants/process-monitoring-columns.constants.ts, process-monitoring.constants.ts
    const info = {
      scr: 'SCR-48', name: 'Giám sát tiến trình', uc: 'UC-02-03 · UR-WF-05, UR-WF-12',
      notes: [
        '<b>Dùng chung mọi phân hệ</b> (08/12): cột / lọc Phân hệ. Instance KHCN là dữ liệu mẫu; mã hồ sơ KHCN không là liên kết vì hồ sơ mở ở app KHCN (thật: ctaLink theo domain của phân hệ). Service chung đọc instance từ Camunda theo tenant của từng phân hệ, không đọc CSDL hồ sơ; mã hồ sơ lấy từ businessKey của instance. Thiết kế service Quản trị quy trình dùng chung (docs/quy-trinh-chung/thiet-ke-service-quy-trinh.md của cds-vht, 08/12/2026).',
        'Màn chỉ xem (D-3): không có nút trên hàng tiêu đề, không có cột Thao tác, bấm dòng không mở gì. Chỉ <b>Mã hồ sơ</b> là liên kết, mở Chi tiết hồ sơ (SCR-20); nút quay lại của Chi tiết hồ sơ về lại đúng trang và bộ lọc đang xem (khác source: profile-detail luôn về Danh sách hồ sơ).',
        'Mỗi dòng là một process instance của một hồ sơ ĐXMS hoặc hồ sơ KĐT: hồ sơ đang chạy luồng, hồ sơ đã chuyển quy trình / chuyển luồng và hồ sơ mẫu. Mã Camunda là process instance key (dữ liệu mẫu).',
        'Hồ sơ KĐT: quy trình là MS13 (instance start khi Lưu hồ sơ, cả khi nhóm KĐT chưa xác định — D-7), hồ sơ mới sau chuyển luồng là MS14; mã hồ sơ mở Chi tiết hồ sơ KĐT. T45 (D-103): mỗi KĐT có thể có hai dòng — hồ sơ phê duyệt chủ trương (HS-2026-xxxx, bước 1–48 hoặc gộp 1–38 + 61–62) và hồ sơ phê duyệt KĐT (HS-2026-xxxx-2, MS13 từ bước 49 hoặc MS14 khi Tổng mức vốn KĐT ra MS14); màn không có cột Loại hồ sơ như source, phân biệt qua mã hồ sơ. Việc trong quy trình con 41 / 49 hiện tên bước quy trình con. Hồ sơ MS13 chuyển luồng hiện Đã hủy như hồ sơ ĐXMS chuyển quy trình (P-38).',
        'Trạng thái: Đang chạy; Quá hạn khi bước hiện tại quá hạn xử lý; Hoàn thành khi đã phê duyệt; Đã hủy khi hồ sơ kết thúc do Dừng xử lý (P-38; không còn Chuyển quy trình 10b — D-54). Ô lọc Trạng thái không có "Đã hủy" như source (BE loại khỏi danh sách trạng thái lọc).',
        'Quy trình: hồ sơ Phê duyệt ĐXMS thuộc quy trình MS01 (luồng con .01 / .02 / .03 là biến hồ sơ — D-54), dòng phụ là mã quy trình và phiên bản. Hồ sơ MS01 tạo trước 01/07/2026 chạy v1.0 (58 task), sau đó v2.0 (61 task, trang MS01 v1.1).',
        'Bước hiện tại: nhiều nhánh song song thì hiện bước đầu và (+N).',
        'Chưa có trong source nên không dựng (UR-WF-05): chi tiết instance, danh sách User/Service Task, incident, biến input/output, Retry (P-40).',
        'Quyền xem (P-41, T24 Q3): mã GS00 — Quản trị hệ thống, Người dùng quản trị quy trình, Chuyên viên TTMS; vai khác thấy thông báo chưa được cấp quyền. Source ẩn mục menu theo quyền GS00; prototype giữ menu để đổi vai demo.',
      ],
      q: D.screenQ['SCR-48'], src: 'process-monitoring/process-monitoring.component · /process-monitoring',
    };
    const title = `<div class="pg-head"><div class="l"><h1 class="pg-title lg">Giám sát tiến trình${infoBtn(info)}</h1></div></div>`;
    if (!can('GS00')) {
      return `<div class="pg">${title}<div class="vcard pad24"><p class="ov-empty">Bạn chưa được cấp quyền truy cập chức năng này</p></div></div>`;
    }
    const rows = filtered();
    const pages = Math.max(1, Math.ceil(rows.length / G.size));
    if (G.page > pages) G.page = pages;
    const from = (G.page - 1) * G.size;
    const cols = [['Trạng thái', 140, 'c'], ['Phân hệ', 170], ['Mã Camunda', 160], ['Mã hồ sơ', 150], ['Quy trình', 220, '', true], ['Bước hiện tại', 180, '', true],
      ['Ngày tạo', 120], ['Ngày cập nhật', 120]];
    const dash = '<span class="dash">-</span>';
    const body = rows.slice(from, from + G.size).map((r, i) => `<tr data-code="${esc(r.code)}">
        <td class="ord">${from + i + 1}</td><td class="c">${badge(r.status, STATUS[r.status])}</td><td>${esc(APP_NAME(r.app))}</td><td class="num">${esc(r.key)}</td>
        <td>${r.href ? `<a class="link" href="#/${r.href}" data-go="${r.href}">${esc(r.code)}</a>` : esc(r.code)}</td>
        <td><div class="proc-cell"><div class="n" title="${esc(r.name)}">${esc(r.name)}</div><div class="s">${esc(r.proc)} - v${r.version}.0</div></div></td>
        <td>${r.step ? `<span class="clamp">${esc(r.step)}</span>` : dash}</td><td class="num">${esc(r.created)}</td><td class="num">${esc(r.updated)}</td></tr>`).join('');
    return `<div class="pg">
      ${title}
      <div class="vcard pad24">
        <div class="pg-head"><span></span><div class="r">
          ${G.adv ? '' : `<div style="width:220px">${vSelect({ id: 'gs-app', value: G.app, clear: true, searchable: false, placeholder: 'Phân hệ', options: appOpts(),
            onChange: (v) => { G.app = v; G.mode = 'kw'; G.page = 1; rerender(); } })}</div>`}
          ${G.adv ? '' : `<label class="vsearch" style="width:320px">${icon('search')}<input id="gs-kw" maxlength="255" placeholder="Tìm kiếm theo mã Camunda, mã hồ sơ" value="${esc(G.kw)}"></label>`}
          <button class="vbtn ${G.adv ? 'active' : 'secondary'}" data-g="adv">${G.adv ? 'Ẩn tìm kiếm nâng cao' : 'Tìm kiếm nâng cao'}</button></div></div>
        ${G.adv ? advPanel() : ''}
        <div class="vtable-vp"><table class="vtable gs-table"><thead><tr><th class="ord">STT</th>${cols.map(([h, w, a, min]) => `<th class="${a || ''}" style="${min ? '' : `width:${w}px;`}min-width:${w}px">${h}</th>`).join('')}</tr></thead>
          <tbody>${body || `<tr><td class="vtable-empty" colspan="${cols.length + 1}"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</td></tr>`}</tbody></table></div>
        ${pager({ id: 'gs', total: rows.length, page: G.page, size: G.size, open: G.psOpen })}
      </div></div>`;
  }

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-pager="gs"]')) {
      const b = t.closest('[data-pg]'), s = t.closest('[data-ps]');
      if (b) G.page = Number(b.dataset.pg);
      else if (s) { G.size = Number(s.dataset.ps); G.page = 1; G.psOpen = false; } else if (t.closest('[data-ps-open]')) G.psOpen = !G.psOpen;
      else return;
      rerender(); return;
    }
    if (G.psOpen) { G.psOpen = false; rerender(); }
    const g = t.closest('[data-g]');
    if (!g) return;
    /* Bật/tắt panel không xoá giá trị đã nhập, không tải lại danh sách (handleAdvancedSearchToggle). */
    if (g.dataset.g === 'adv') G.adv = !G.adv;
    if (g.dataset.g === 'reset') { G.d = emptyFilter(); G.f = emptyFilter(); G.mode = 'adv'; G.page = 1; }
    rerender();
  });
  document.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-gadv]')) return;
    e.preventDefault();
    if (keyInvalid(G.d.key)) return;
    G.f = Object.assign({}, G.d); G.mode = 'adv'; G.page = 1; rerender();
  });
  document.addEventListener('input', (e) => {
    const f = e.target.closest('[data-gf]');
    if (!f) return;
    G.d[f.dataset.gf] = f.value;
    if (f.dataset.gf === 'key') {
      const box = document.querySelector('[data-gfield="key"]');
      const bad = keyInvalid(f.value);
      box.classList.toggle('invalid', bad);
      box.querySelector('.msg').hidden = !bad;
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.id !== 'gs-kw') return;
    G.kw = e.target.value.trim(); G.mode = 'kw'; G.page = 1; rerender();
    const k = document.getElementById('gs-kw');
    if (k) { k.focus(); k.setSelectionRange(k.value.length, k.value.length); }
  });

  window.QuyTrinh = { monitor, monitorRows, list, detail, WORKFLOWS, camundaKey, syncDemo, resetSync };
})();
