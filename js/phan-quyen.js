/* Phân hệ Người dùng tập trung — Phân quyền, theo SRS Phân quyền hệ thống V0.3 (docs/SRS/43-srs-phan-quyen).
   Màn: Quản lý người dùng (DTMS_CN_0352), Chỉnh sửa người dùng (0353 nhóm quyền, 0354 / 0355 / 0356 phạm vi dữ liệu),
   Danh sách nhóm quyền + Thêm mới (0357), Chỉnh sửa nhóm quyền (0358 vai trò theo phân hệ, 0359 gán người dùng).
   Theo: fe/repo-khcn-iam-fe/src/app/features/identification/users/sso-user (list, edit), permission-management/role-management (list, form);
         mockup khách 26/11/2026 (docs/SRS/43-srs-phan-quyen/anh). Khung phân hệ riêng: window.AppShells.iam (app.js vẽ topbar, sidebar).
   Lưu localStorage riêng; [Lưu] ở đầu trang mới ghi (BR-PQ-02-02, BR-PQ-C-15). Chỉ vai Quản trị hệ thống / toàn quyền vào được (BR-PQ-C-18). */
(function () {
  const D = window.D, Flow = window.Flow, PQ = D.PQ;
  const { esc, icon, vModal, toast, vSelect, badge, pager, norm, infoBtn } = window.UI;
  const rerender = () => window.App && window.App.render();
  const dash = '<span class="dash">-</span>';
  const clone = (x) => JSON.parse(JSON.stringify(x));

  /* ---------- Khung phân hệ (sidebar theo mockup: Tổng quan, Người dùng, Quản lý đơn vị, Quản lý vai trò và nhóm quyền) ---------- */
  window.AppShells = window.AppShells || {};
  window.AppShells.iam = {
    product: { code: 'QTKHCN', name: 'Quản trị KHCN' }, head: ['phan_he_iam', 'Người dùng tập trung'], home: 'iam/nguoi-dung', title: 'Người dùng tập trung',
    menu: [
      { label: 'Tổng quan', icon: 'tong_quan', path: 'iam/tong-quan' },
      { label: 'Người dùng', icon: 'vai_tro_thuc_hien', open: true, children: [{ label: 'Quản lý người dùng', path: 'iam/nguoi-dung' }] },
      { label: 'Quản lý đơn vị', icon: 'view_flow', path: 'iam/don-vi' },
      { label: 'Quản lý vai trò và nhóm quyền', icon: 'phan_he_iam', open: true, children: [
        { label: 'Quản lý vai trò', path: 'iam/vai-tro' }, { label: 'Quản lý nhóm quyền', path: 'iam/nhom-quyen' }] },
    ],
  };

  /* ---------- Lưu trữ ---------- */
  const STORE = 'dtms-proto-phan-quyen';
  let DB = null;
  function db() {
    if (DB) return DB;
    try { DB = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { DB = null; }
    if (!DB || !Array.isArray(DB.users) || !Array.isArray(DB.groups)) DB = { users: clone(PQ.users), groups: clone(PQ.groups) };
    /* Vai trò lưu cùng kho (Thêm mới / Chỉnh sửa / Xóa ở màn Quản lý vai trò); quyền theo nhóm chức năng dựng từ thao tác mẫu. */
    if (!Array.isArray(DB.roles)) DB.roles = clone(PQ.roles).map((r) => Object.assign(r, { perms: Object.fromEntries((PQ.resources[r.module] || []).map((res) => [res, r.ops.slice()])) }));
    return DB;
  }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(db())); } catch (e) { /* bỏ qua */ } };
  function reset() { DB = null; cur = null; try { localStorage.removeItem(STORE); } catch (e) { /* bỏ qua */ } }

  /* ---------- Tra cứu ---------- */
  const unit = (id) => PQ.units.find((u) => u.id === id) || { id, name: id };
  const kids = (id) => PQ.units.filter((u) => u.parent === id);
  const desc = (id) => kids(id).reduce((a, k) => a.concat(k.id, desc(k.id)), []);
  const ancestors = (id) => { const out = []; let u = unit(id); while (u && u.parent) { out.push(u.parent); u = unit(u.parent); } return out; };
  const role = (id) => db().roles.find((r) => r.id === id);
  const modName = (id) => (PQ.modules.find((m) => m.id === id) || {}).name || id;
  const group = (code) => db().groups.find((g) => g.code === code);
  const user = (id) => db().users.find((u) => u.id === id);
  const objOf = (mod, id) => (PQ.objects[mod] || []).find((o) => o.id === id);
  const recOf = (mod, id) => (PQ.records[mod] || []).find((r) => r.id === id);
  const membersOf = (code) => db().users.filter((u) => u.groups.includes(code));
  const isAdmin = () => ['qt', 'admin'].includes(Flow.state.persona);
  const byName = (a, b) => a.name.localeCompare(b.name, 'vi');
  const COLORS = ['#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EF4444', '#14B8A6', '#F97316', '#6366F1'];
  function ava(u, sm) {
    const w = u.name.trim().split(/\s+/); const ch = (w[w.length - 1] || '?')[0].toUpperCase();
    const c = COLORS[[...u.id].reduce((a, x) => a + x.charCodeAt(0), 0) % COLORS.length];
    return `<span class="pq-ava ${sm ? 'sm' : ''}" style="background:${c}">${esc(ch)}</span>`;
  }
  const typeTag = (u) => `<span class="pq-type ${u.type === 'Local' ? 'local' : 'sso'}">${u.type}</span>`;
  /* Đơn vị Local (tạo ở Quản lý đơn vị) nằm chung cây với đơn vị SSO, gắn nhãn Local (người dùng 30/11, #267). */
  const unitTag = (u) => (u.local ? ' <span class="pq-type local">Local</span>' : '');
  const unitLabel = (u) => `${u.name}${u.local ? ' (Local)' : ''}`;
  /* Ô chọn Đơn vị dạng cây (vht-tree-select của FE IAM): lùi đầu dòng theo cấp. */
  const unitTreeOpts = (keep) => { const out = []; const walk = (id, lv) => PQ.units.filter((x) => x.parent === id && (!x.off || x.id === keep)).forEach((x) => { out.push({ value: x.id, label: `${'\u2003'.repeat(lv)}${unitLabel(x)}`, short: unitLabel(x) }); walk(x.id, lv + 1); }); walk(null, 0); return out; };
  /* Avatar lớn của màn Chỉnh sửa người dùng (FE IAM: tròn 120px, nền hồng nhạt, chữ đỏ — chữ cái đầu của tên). */
  const bigAva = (u) => { const w = u.name.trim().split(/\s+/); return `<div class="pq-ava-lg">${esc(((w[0] || '')[0] || '') + ((w[w.length - 1] || '')[0] || '')).toUpperCase()}</div>`; };
  /* Chỉ nhóm quyền còn hoạt động hiện trên thông tin người dùng; nhóm đã xóa / ngưng hoạt động ẩn đi (người dùng 30/11, #259). */
  const liveGroups = (codes) => codes.filter((c) => (group(c) || {}).active);
  const CHK = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none"><path d="m3.5 8.2 3 3 6-6.4" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const MINUS = '<svg viewBox="0 0 16 16" width="12" height="12"><path d="M4 8h8" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
  const cb = (st, attrs, dis) => `<span class="pq-cb ${st === true ? 'on' : st === 'part' ? 'part' : ''} ${dis ? 'dis' : ''}" role="checkbox" aria-checked="${st === 'part' ? 'mixed' : !!st}" tabindex="0" ${attrs || ''}>${st === true ? CHK : st === 'part' ? MINUS : ''}</span>`;
  const head = (o) => window.Screens.head(o);

  /* ---------- Trạng thái màn (khởi tạo lại khi đổi route) ---------- */
  let cur = null;
  const UL = { units: [], open: new Set(['tct', 'kcq', 'k1']), kw: '', tab: 'ALL', page: 1, size: 20, psOpen: false, view: 'table' };
  const GL = { kw: '', page: 1, size: 10, psOpen: false };
  let UE = null, GE = null;

  /* ---------- Trạng thái dòng phạm vi (BR-PQ-C-14): luật có đơn vị ngưng hoạt động → Không hiệu lực ---------- */
  /* Dòng Theo phạm vi: items = các đối tượng đã chọn, mỗi đối tượng có quan hệ đơn vị, đơn vị, loại hồ sơ, mức nhạy riêng. Dữ liệu cũ một đối tượng → items. */
  const normLine = (l) => (l.kind !== 'PV' || l.items ? l : Object.assign({}, l, { items: [{ obj: l.obj, rel: l.rel, units: l.units || [], docTypes: l.docTypes || [], sens: l.sens || null }] }));
  const lineOk = (l) => !(l.kind === 'PV' && normLine(l).items.some((i) => (i.units || []).some((id) => unit(id).off)));
  const WHO = { CREATOR: ['Dữ liệu do chính người dùng tạo', 'Chỉ bản ghi do người dùng này tạo'], ALL: ['Dữ liệu của tất cả người dùng', 'Bản ghi do mọi người dùng tạo'],
    DEPT: ['Dữ liệu của người dùng thuộc phòng ban', 'Bản ghi do người dùng cùng phòng ban, trong cùng đơn vị tạo'],
    SELF: ['Dữ liệu về chính người dùng', 'Bản ghi mà người đang được cấu hình là người được nói tới, ví dụ dòng lương, bảng chấm công của chính mình. Không lọc theo đơn vị: chuyển đơn vị vẫn thấy dữ liệu của mình'] };

  /* =====================================================================================
     DTMS_CN_0352 Quản lý người dùng
     ===================================================================================== */
  function treeNode(u, level) {
    const ch = kids(u.id), open = UL.open.has(u.id);
    const on = UL.units.includes(u.id), part = !on && desc(u.id).some((x) => UL.units.includes(x));
    return `<li><div class="pq-tn" style="padding-left:${level * 20}px">
        ${ch.length ? `<button type="button" class="pq-tg ${open ? 'open' : ''}" data-pq-tg="${u.id}" aria-label="${open ? 'Thu gọn' : 'Mở rộng'}">${icon('chev')}</button>` : '<span class="pq-tg-sp"></span>'}
        ${cb(on ? true : part ? 'part' : false, `data-pq-unit="${u.id}"`)}<span class="pq-tn-l" data-pq-unit-l="${u.id}">${esc(u.name)}${unitTag(u)}</span></div>
      ${ch.length && open ? `<ul>${ch.map((k) => treeNode(k, level + 1)).join('')}</ul>` : ''}</li>`;
  }
  function userRows(withTab) {
    const k = norm(UL.kw.trim());
    return db().users.filter((u) => (!UL.units.length || UL.units.includes(u.unit))
      && (!k || [u.email, u.name, u.phone].some((x) => norm(x).includes(k)))
      && (!withTab || UL.tab === 'ALL' || u.type === UL.tab)).sort(byName);
  }
  function groupTags(u) {
    const gs = liveGroups(u.groups).map(group);
    return gs.length ? `<div class="pq-tags">${gs.map((g) => `<span class="pq-gtag">${esc(g.name)}</span>`).join('')}</div>` : dash;
  }
  const fieldsTxt = (u) => (u.field ? esc(u.field) : dash);
  const txt = (v) => (v ? esc(v) : dash);
  /* Thao tác trên dòng: tài khoản SSO chỉ Chỉnh sửa (đồng bộ từ SSO, không xóa ở đây); tài khoản Local có Chỉnh sửa và Xóa (người dùng 30/11, #264). */
  const userActs = (u) => `<div class="acts"><button type="button" class="vbtn icon ghost" data-go="iam/nguoi-dung/${u.id}" aria-label="Chỉnh sửa" title="Chỉnh sửa">${icon('edit')}</button>${u.type === 'Local'
    ? `<button type="button" class="vbtn icon ghost" data-pq-u-del="${u.id}" aria-label="Xóa" title="Xóa">${icon('del')}</button>` : ''}</div>`;
  function userList() {
    const all = userRows(false), list = userRows(true);
    const pages = Math.max(1, Math.ceil(list.length / UL.size));
    if (UL.page > pages) UL.page = pages;
    const from = (UL.page - 1) * UL.size, rows = list.slice(from, from + UL.size);
    const n = { ALL: all.length, SSO: all.filter((u) => u.type === 'SSO').length, Local: all.filter((u) => u.type === 'Local').length };
    const tab = (k, l) => `<button type="button" class="pq-tab ${UL.tab === k ? 'on' : ''}" data-pq-tab="${k}">${l}<span class="n">${n[k]}</span></button>`;
    const info = {
      scr: 'SCR-PQ-01', name: 'Quản lý người dùng', uc: 'SRS Phân quyền hệ thống V0.3 · DTMS_CN_0352 (UC-NGD-01)',
      notes: [
        'Một bảng gồm tài khoản SSO và Local (BR-PQ-01-01); tài khoản LDAP hiện như SSO — Lê Quang Huy (câu hỏi 3). Cây đơn vị, từ khóa, tab Loại tài khoản kết hợp AND, đổi điều kiện về trang 1 (BR-PQ-01-02).',
        'Tick một đơn vị = đơn vị đó và mọi đơn vị con (BR-PQ-01-03); nút cha hiện dấu − khi chỉ một phần nút con được chọn. Từ khóa tìm trong email, họ và tên, số điện thoại (BR-PQ-01-04). Sắp theo Họ và tên tăng dần (câu hỏi 9). Cỡ trang mặc định 20.',
        'Cột Nhóm quyền hiện <b>tên nhóm quyền</b> (mockup hiện tên vai trò); nhóm đã xóa, ngưng hoạt động <b>không hiện</b> (rà soát 30/11) — liên kết người dùng ↔ nhóm vẫn giữ, bật lại nhóm thì hiện lại. Bút chì hoặc Mã nhân viên mở màn Chỉnh sửa người dùng.',
        'Cột (rà soát 30/11): Số điện thoại cạnh Email; Chức danh cạnh Đơn vị (tài khoản SSO đồng bộ từ SSO); Chức danh khoa học, Lĩnh vực sau Nhóm quyền. Lĩnh vực lấy danh mục Lĩnh vực của Danh mục dùng chung, mỗi người một lĩnh vực (như FE IAM).',
        'Thao tác: tài khoản <b>Local</b> có Chỉnh sửa và Xóa; tài khoản SSO chỉ Chỉnh sửa (vòng đời tài khoản do SSO quản lý). Xóa người dùng Local hỏi xác nhận, gỡ luôn nhóm quyền và phạm vi dữ liệu của người đó.',
        'Cây đơn vị gồm đơn vị đồng bộ từ SSO và đơn vị <b>Local</b> (tạo ở Quản lý đơn vị, gắn nhãn Local) — ví dụ Hội đồng Khoa học công nghệ, Tổ dự án phòng thí nghiệm siêu cao tần dưới Trung tâm Radar. Đơn vị Local cũng chọn được ở trường Đơn vị của người dùng và ở phạm vi dữ liệu.',
        'Bỏ nút Tìm kiếm nâng cao: source <code>sso-user-list</code> đang tắt nút này, SRS để điều kiện ngoài phạm vi. [+ Thêm mới] mở trang Đang phát triển (Thêm người dùng Local ngoài phạm vi SRS).',
        'Dữ liệu mẫu 26 người (số trên tab tính từ dữ liệu mẫu, không phải 1000 / 812 / 188 của AC-0352-01). Vai không phải Quản trị hệ thống mở màn thấy trang không có quyền (AC-0352-06) — đổi vai ở menu avatar.',
      ],
      src: 'repo-khcn-iam-fe identification/users/sso-user/pages/list · /identification/sso-user',
    };
    const table = `<div class="vtable-vp"><table class="vtable pq-ut"><thead><tr><th class="ord">STT</th><th class="c" style="width:90px">Thao tác</th><th style="min-width:190px">Họ và tên</th>
        <th class="c" style="width:110px">Loại tài khoản</th><th style="width:130px">Mã nhân viên</th><th style="min-width:200px">Email</th><th style="min-width:130px">Số điện thoại</th>
        <th style="min-width:190px">Đơn vị</th><th style="min-width:150px">Chức danh</th><th style="min-width:220px">Nhóm quyền</th><th style="min-width:140px">Chức danh khoa học</th><th style="min-width:170px">Lĩnh vực</th></tr></thead>
      <tbody>${rows.map((u, i) => `<tr><td class="ord">${from + i + 1}</td>
        <td class="c">${userActs(u)}</td>
        <td><span class="pq-who">${ava(u)}<span>${esc(u.name)}</span></span></td><td class="c">${typeTag(u)}</td>
        <td><a class="link-red" data-go="iam/nguoi-dung/${u.id}">${esc(u.code)}</a></td><td>${esc(u.email)}</td><td>${txt(u.phone)}</td>
        <td>${esc(unit(u.unit).name)}</td><td>${txt(u.position)}</td><td>${groupTags(u)}</td><td>${txt(u.title)}</td><td>${fieldsTxt(u)}</td></tr>`).join('')
        || `<tr><td class="vtable-empty" colspan="12"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</td></tr>`}</tbody></table></div>`;
    const grid = rows.length ? `<div class="pq-grid">${rows.map((u) => `<article class="pq-card"><div class="t">${ava(u)}<div><b>${esc(u.name)}</b><span>${esc(u.email)}</span></div>
        ${userActs(u)}</div>
        <div class="kv"><span>Mã nhân viên</span><a class="link-red" data-go="iam/nguoi-dung/${u.id}">${esc(u.code)}</a><span>Loại tài khoản</span>${typeTag(u)}<span>Số điện thoại</span><b>${txt(u.phone)}</b>
          <span>Đơn vị</span><b>${esc(unit(u.unit).name)}</b><span>Chức danh</span><b>${txt(u.position)}</b><span>Lĩnh vực</span><b>${fieldsTxt(u)}</b></div>${groupTags(u)}</article>`).join('')}</div>`
      : `<div class="vtable-empty"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</div>`;
    return `<div class="pg" data-pq-ul>${head({ title: 'Quản lý người dùng', info })}
      <div class="pq-ul">
        <section class="vcard pq-tree-c"><h2>Cây đơn vị</h2><ul class="pq-tree">${PQ.units.filter((u) => !u.parent).map((u) => treeNode(u, 0)).join('')}</ul></section>
        <section class="vcard">
          <div class="vcard-h"><h2>Danh sách người dùng</h2><div class="pq-tools">
            <label class="vsearch" style="width:340px">${icon('search')}<input id="pq-kw" maxlength="255" placeholder="Tìm kiếm theo email, họ và tên, số điện thoại" value="${esc(UL.kw)}"></label>
            <button type="button" class="vbtn primary" data-go="iam/nguoi-dung/them-moi">${icon('add')} Thêm mới</button>
            <span class="pq-view"><button type="button" class="${UL.view === 'grid' ? 'on' : ''}" data-pq-view="grid" aria-label="Dạng lưới" title="Dạng lưới">${icon('view_grid')}</button>
              <button type="button" class="${UL.view === 'table' ? 'on' : ''}" data-pq-view="table" aria-label="Dạng bảng" title="Dạng bảng">${icon('view_list')}</button></span></div></div>
          <div class="pq-tabs"><span class="l">Loại tài khoản:</span>${tab('ALL', 'Tất cả')}${tab('SSO', 'SSO')}${tab('Local', 'Local')}</div>
          ${UL.view === 'grid' ? grid : table}
          ${pager({ id: 'pq-ul', total: list.length, page: UL.page, size: UL.size, open: UL.psOpen })}
        </section></div></div>`;
  }
  async function deleteUser(id) {
    const u = user(id);
    if (!u || u.type !== 'Local') return;
    /* Câu theo FE IAM (SYSTEM_USER.DELETE_DIALOG): "{Họ và tên} - {Tài khoản}". */
    const hl = `${u.name} - ${u.username || u.code}`;
    const ok = await window.Catalog.confirm({ sev: 'danger', title: 'Bạn chắc chắn muốn xoá không?', desc: `Bạn có chắc chắn muốn xóa người dùng: ${hl} không? Hành động này không thể hoàn tác`, hl, cancel: 'Hủy', ok: 'Xoá' });
    if (!ok) return;
    db().users = db().users.filter((x) => x.id !== id);
    db().users.forEach((x) => (x.scopes || []).forEach((l) => { if (l.people) l.people = l.people.filter((p) => p !== id); }));
    save();
    toast('Xóa người dùng thành công', 'ok');
    rerender();
  }
  function toggleUnit(id) {
    const on = UL.units.includes(id), set = new Set(UL.units);
    if (on) { [id, ...desc(id), ...ancestors(id)].forEach((x) => set.delete(x)); } else { [id, ...desc(id)].forEach((x) => set.add(x)); }
    UL.units = [...set]; UL.page = 1;
  }

  /* =====================================================================================
     DTMS_CN_0353…0356 Chỉnh sửa người dùng
     ===================================================================================== */
  function initUE(id) {
    const u = user(id);
    if (!u) return null;
    return { id, f: { name: u.name, code: u.code, username: u.username || '', unit: u.unit, email: u.email, phone: u.phone || '', gender: u.gender || null, dob: u.dob || '',
      position: u.position || null, title: u.title || null, field: u.field || null }, groups: u.groups.slice(), scopes: clone(u.scopes || []), errs: {}, dirty: false };
  }
  function summaryRows(codes) {
    const out = [];
    codes.map(group).filter((g) => g && g.active).forEach((g) => {
      const mods = [...new Set(g.roles.map((r) => (role(r) || {}).module))].filter(Boolean);
      mods.forEach((m) => {
        const rs = g.roles.map(role).filter((r) => r && r.module === m);
        const ops = [...new Set(rs.flatMap((r) => r.ops))];
        out.push({ m, g, rs, ops });
      });
    });
    return out.sort((a, b) => PQ.modules.findIndex((x) => x.id === a.m) - PQ.modules.findIndex((x) => x.id === b.m));
  }
  /* Thẻ thao tác của vai trò ở màn Chỉnh sửa nhóm quyền: rê chuột thấy nhóm chức năng có thao tác đó (người dùng 30/11, đề xuất 2). */
  const roleOpTags = (r) => `<div class="pq-tags">${r.ops.map((o) => {
    const res = Object.entries(r.perms || {}).filter(([, l]) => l.includes(o)).map(([k]) => k);
    return `<span class="pq-op" data-pq-op-tip title="${esc(`${o}: ${res.join(', ') || '-'}`)}">${esc(o)}</span>`;
  }).join('')}</div>`;
  const opTags = (ops) => `<div class="pq-tags">${ops.map((o) => `<span class="pq-op">${esc(o)}</span>`).join('')}</div>`;
  function lineCells(l) {
    if (l.kind === 'BG') {
      const recs = l.recs.map((r) => recOf(l.module, r) || { id: r, kind: 'Bản ghi' });
      return { units: '<span class="faint">Không áp dụng</span>', obj: `<div class="pq-tags">${recs.map((r) => `<span class="pq-chip-s">${esc(r.kind)} · ${esc(r.id)}</span>`).join('')}</div>`, who: '<span class="faint">Không áp dụng</span>' };
    }
    const its = normLine(l).items.map((i) => ({ i, o: objOf(l.module, i.obj) || { name: i.obj, rels: [] } })), many = its.length > 1;
    const uRow = ({ i, o }) => (!i.units.length ? `<div>${many ? `<span class="faint">${esc(o.name)}:</span> ` : ''}<span class="faint">Không áp dụng</span></div>`
      : `<div><span class="faint">${many ? `${esc(o.name)} · ` : ''}${esc(i.rel || (o.rels || [])[0] || 'Đơn vị')}:</span> ${i.units.map((id) => `<b class="${unit(id).off ? 'off' : ''}">${esc(unit(id).name)}${unit(id).off ? ' (Ngưng hoạt động)' : ''}</b>`).join(', ')}</div>`);
    const units = its.every(({ i }) => !i.units.length) ? '<span class="faint">Không áp dụng</span>'
      : `<div class="pq-cellu">${its.map(uRow).join('')}<span class="pq-sub-tag">Gồm các đơn vị con</span></div>`;
    const objTxt = its.map(({ i, o }) => `<div class="pq-cello"><b>${esc(o.name)}</b>${o.id === 'NV' ? '<div class="faint">Thấy toàn bộ hồ sơ trong nhiệm vụ</div>' : ''}${(i.docTypes || []).length ? `<div class="faint">${esc(i.docTypes.join(', '))}</div>` : ''}${i.sens ? `<div class="faint">Độ mật: ${esc(i.sens)}</div>` : ''}</div>`).join('');
    let who = its.every(({ o }) => o.agg) ? '<span class="faint">Không áp dụng</span>' : esc((WHO[l.who] || ['-'])[0]);
    if (l.who === 'DEPT') {
      const ps = (l.people || []).map(user).filter(Boolean);
      who = `${esc(WHO.DEPT[0])}<div class="faint">${esc(ps.slice(0, 2).map((p) => p.name).join(', '))}${ps.length > 2 ? ` <span class="link-red">Xem thêm ${ps.length - 2} người dùng</span>` : ''}</div>`;
    }
    return { units, obj: objTxt, who };
  }
  function userEdit(id) {
    if (!UE || UE.id !== id) UE = initUE(id);
    if (!UE) return `<div class="pg">${head({ title: 'Chỉnh sửa người dùng', back: 'iam/nguoi-dung' })}<div class="vcard"><div class="vtable-empty"><img src="assets/empty-table.svg" alt="">Không tìm thấy người dùng</div></div></div>`;
    const u = user(id), F = UE.f, E = UE.errs;
    const fld = (k, label, ctl, req, span) => `<div class="vfield ${E[k] ? 'invalid' : ''} ${span || ''}"><div class="lr"><label>${label}</label>${req ? '<span class="req">*</span>' : ''}</div>${ctl}${E[k] ? `<p class="msg">${esc(E[k])}</p>` : ''}</div>`;
    const inp = (k, max) => `<input class="vctl" data-pq-f="${k}" maxlength="${max}" value="${esc(F[k] || '')}" ${E[k] ? 'aria-invalid="true"' : ''}>`;
    const gOpts = db().groups.filter((g) => g.active).map((g) => ({ value: g.code, label: g.name }));
    /* Nhóm đã gán mà bị ngưng hoạt động: ẩn khỏi ô chọn nhưng giữ liên kết khi lưu (#259). Nhóm đã xóa: bỏ. */
    const hiddenG = UE.groups.filter((c) => group(c) && !group(c).active);
    const sum = summaryRows(UE.groups);
    const info = {
      scr: 'SCR-PQ-02', name: 'Chỉnh sửa người dùng', uc: 'SRS Phân quyền hệ thống V0.3 · DTMS_CN_0353, 0354, 0355, 0356 (UC-NGD-03…07)',
      notes: [
        'Ba khối: Thông tin người dùng, Phân quyền theo nhóm quyền, Phân quyền dữ liệu. [Lưu] ở đầu trang ghi cả ba khối một lần (BR-PQ-02-02); hộp thoại phạm vi chỉ thêm / sửa dòng trên trang. [Hủy] khi còn thay đổi chưa lưu hỏi xác nhận rời trang. Chưa có mockup toàn màn (câu hỏi 8) — bố cục theo SRS 3.1.2.1.2.',
        '<b>Thông tin người dùng theo FE IAM hiện hành</b> (rà soát 30/11): tài khoản <b>SSO</b> — tiêu đề "Chỉnh sửa người dùng SSO"; Họ và tên, Mã nhân viên, Email, Số điện thoại, Đơn vị, Chức danh, Học hàm, Học vị đồng bộ từ SSO nên chỉ đọc; chỉ sửa Chức danh khoa học, Lĩnh vực. Tài khoản <b>Local</b> — tiêu đề "Chỉnh sửa người dùng hệ thống", khối Thông tin chung: Mã nhân viên (chỉ số, tối đa 15), Tài khoản (tối đa 50), Họ và tên (tối đa 150), Email, Số điện thoại (10 số), Giới tính, Ngày sinh (không lớn hơn hôm nay), Đơn vị (cây, gồm đơn vị Local), Chức danh, Chức danh khoa học, Lĩnh vực; mật khẩu không sửa ở đây (Đổi mật khẩu ở màn chi tiết).',
        '<b>Khác FE IAM</b>: FE hiện có khối "Phân quyền theo chức danh" (vai trò theo chức danh, chỉ đọc). SRS Phân quyền V0.3 thay bằng <b>Phân quyền theo nhóm quyền</b> — không gán quyền qua chức danh (BR-PQ-C-03); Chức danh giữ là thông tin người dùng.',
        '<b>Nhóm quyền</b>: chỉ chọn mới nhóm đang hoạt động. Nhóm đã gán mà sau đó bị xóa / ngưng hoạt động <b>ẩn khỏi ô chọn và bảng tóm tắt</b>, không cấp quyền (rà soát 30/11 — thay cho thẻ "(Ngưng hoạt động)" của BR-PQ-02-01); liên kết vẫn giữ khi lưu, bật lại nhóm thì người dùng có lại quyền. Trần Thị Thủy đang có Nhóm Chuyên viên ngưng hoạt động.',
        '<b>Hai tầng, rà soát 30/11</b>: Phân quyền theo nhóm quyền quyết định người dùng <b>làm được thao tác gì</b> (Xem, Thêm, Sửa, Xóa, Xử lý theo vai trò); Phân quyền dữ liệu chỉ quyết định <b>thấy bản ghi nào</b>. Không còn "Thao tác được phép" trên dòng phạm vi. Thao tác thực hiện được trên một bản ghi = bản ghi thấy được (khớp ít nhất một dòng) AND vai trò có quyền đó (BR-PQ-C-01) AND luật nghiệp vụ của bản ghi cho phép (trạng thái, bước quy trình — kiểm ở bộ xử lý hành động).',
        '<b>Xử lý</b> một bước quy trình không cấp qua phạm vi: người được giao việc / xử lý bước luôn thấy và xử lý đúng bản ghi đó (ngoại lệ tự động BR-PQ-C-10). Tạo bản ghi con trong bản ghi cha (hồ sơ trong nhiệm vụ) cần thấy bản ghi cha và vai trò có quyền Thêm.',
        'Hệ quả cần khách xác nhận (Q-PQ-02): không còn cấu hình "đơn vị A được sửa, đơn vị B chỉ xem" cho cùng một người — người có vai trò Sửa thì sửa được mọi bản ghi thấy được, trong giới hạn luật nghiệp vụ. Dữ liệu cũ: cột thao tác của dòng phạm vi bỏ khi chuyển đổi.',
        '<b>Phân quyền dữ liệu</b>: trong một dòng các trường kết hợp AND, giữa các dòng OR; mặc định từ chối. Dòng có đơn vị ngưng hoạt động hiện "Không hiệu lực" (BR-PQ-C-14) — xem Bùi Quốc Tuấn (Trung tâm Đo lường).',
        '<b>Đối tượng quản lý chọn nhiều</b> (người dùng 30/11, mockup là radio): mỗi đối tượng được tick có Đơn vị theo quan hệ, Loại hồ sơ, Độ mật riêng ngay bên dưới; Người dùng dùng chung cho dòng (BR-PQ-02-04).',
        '<b>Hộp thoại phạm vi</b> (rà soát 30/11): Đơn vị chọn trên cây (gồm đơn vị Local) — chọn cha thì con "đã gồm"; <b>Dữ liệu về chính người dùng</b> không lọc theo đơn vị, ẩn trường Đơn vị (câu hỏi 21); <b>Loại hồ sơ</b>: Chủ trương, Xét duyệt, Điều chỉnh, Dừng, Tạm dừng, Nghiệm thu, Quyết toán; <b>Độ mật</b> (thay Mức nhạy tối đa) hai giá trị Thường, Mật. Người dùng chưa có vai trò nào của phân hệ thì khóa [Lưu] kèm cảnh báo — phạm vi không có tác dụng khi chưa có quyền chức năng (AC-0354-14).',
        'Họ và tên tài khoản SSO: chỉ đọc theo FE IAM (câu hỏi 5 của SRS). Không có ủy quyền — khách không vận hành (30/11).',
        'Thật: be/sso <code>users</code>, <code>user_permission_group</code>, <code>data_scope_line</code> / <code>data_scope_rule</code> / <code>data_scope_rule_unit</code> / <code>data_scope_condition</code>; lưu xong tăng số phiên bản phạm vi, phát sự kiện <code>iam.data-scope.changed</code>.',
      ],
      src: 'repo-khcn-iam-fe identification/users/sso-user/pages/edit (/identification/users/sso/edit/:id), system-user/pages/create (/identification/users/system/edit/:id)',
    };
    /* Khối thông tin theo FE IAM: SSO chỉ đọc trừ Chức danh khoa học, Lĩnh vực; Local (người dùng hệ thống) sửa được đủ. */
    const ro = (label, v, req) => `<div class="vfield"><div class="lr"><label>${label}</label>${req ? '<span class="req">*</span>' : ''}</div><input class="vctl" value="${esc(v || '')}" disabled></div>`;
    const sel = (k, label, opts, ph, req, o) => fld(k, label, vSelect(Object.assign({ id: `pq-ue-${k}`, value: F[k], clear: !req, searchable: true, invalid: !!E[k], placeholder: ph,
      options: opts.map((t) => (typeof t === 'string' ? { value: t, label: t } : t)), onChange: (v) => { F[k] = v; UE.dirty = true; delete E[k]; rerender(); } }, o || {})), req);
    const tail2 = `${sel('title', 'Chức danh khoa học', PQ.titles, 'Chọn chức danh')}${sel('field', 'Lĩnh vực', PQ.fields, 'Chọn lĩnh vực')}`;
    const infoSec = u.type === 'SSO'
      ? `<section class="vcard"><h2>Thông tin người dùng</h2><div class="pq-uinfo">${bigAva(u)}<div class="grid3">
        ${ro('Họ và tên', u.name)}${ro('Mã nhân viên', u.code)}${ro('Email', u.email)}${ro('Số điện thoại', u.phone)}${ro('Đơn vị', unit(u.unit).name)}
        ${sel('position', 'Chức danh', PQ.positions, 'Chọn chức danh', true, { disabled: true })}${ro('Học hàm', u.rank)}${ro('Học vị', u.degree)}${tail2}</div></div>
        <p class="pq-note">Thông tin đồng bộ từ hệ thống SSO. Chỉ sửa được Chức danh khoa học và Lĩnh vực.</p></section>`
      : `<section class="vcard"><h2>Thông tin chung</h2><div class="pq-uinfo">${bigAva(u)}<div class="grid3">
        ${fld('code', 'Mã nhân viên', inp('code', 15), true)}${fld('username', 'Tài khoản', inp('username', 50), true)}${fld('name', 'Họ và tên', inp('name', 150), true)}
        ${fld('email', 'Email', inp('email', 255), true)}${fld('phone', 'Số điện thoại', inp('phone', 10), true)}${sel('gender', 'Giới tính', PQ.genders, 'Chọn giới tính', false, { searchable: false })}
        ${fld('dob', 'Ngày sinh', window.UI.vDate('data-pq-f="dob"', F.dob, { invalid: !!E.dob }))}
        ${sel('unit', 'Đơn vị', unitTreeOpts(F.unit), 'Chọn đơn vị', true)}${sel('position', 'Chức danh', PQ.positions, 'Chọn chức danh', true)}${tail2}</div></div></section>`;
    const scRows = UE.scopes.map((l, i) => {
      const c = lineCells(l);
      return `<tr><td class="ord">${i + 1}</td><td class="c"><div class="acts"><button type="button" class="vbtn icon ghost" data-pq-line-edit="${i}" aria-label="Sửa" title="Sửa">${icon('edit')}</button>
          <button type="button" class="vbtn icon ghost" data-pq-line-del="${i}" aria-label="Xóa" title="Xóa">${icon('del')}</button></div></td>
        <td>${esc(modName(l.module))}</td><td>${l.kind === 'BG' ? 'Theo bản ghi cụ thể' : 'Theo phạm vi'}</td><td>${c.units}</td><td>${c.obj}</td><td>${c.who}</td>
        <td class="c">${lineOk(l) ? badge('Hiệu lực', 'success') : badge('Không hiệu lực', 'default')}</td></tr>`;
    }).join('');
    return `<div class="pg" data-pq-ue>
      ${head({ title: u.type === 'SSO' ? 'Chỉnh sửa người dùng SSO' : 'Chỉnh sửa người dùng hệ thống', info, right: '<button type="button" class="vbtn secondary" data-pq-ue-cancel>Hủy</button><button type="button" class="vbtn primary" data-pq-ue-save>Lưu</button>' })}
      ${infoSec}
      <section class="vcard"><h2>Phân quyền theo nhóm quyền</h2>
        ${fld('groups', 'Nhóm quyền', vSelect({ id: 'pq-ue-groups', multi: true, searchable: true, value: liveGroups(UE.groups), placeholder: 'Chọn nhóm quyền', options: gOpts, onChange: (v) => { UE.groups = v.concat(hiddenG); UE.dirty = true; rerender(); } }), false, 'pq-w')}
        <p class="pq-note">Quyền chức năng lấy từ các nhóm quyền đã gán: người dùng được làm thao tác gì (xem, thêm, sửa, xóa…) trong từng phân hệ.</p>
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th style="width:220px">Phân hệ</th><th style="width:240px">Nhóm quyền</th><th>Vai trò</th><th style="width:280px">Thao tác được phép</th></tr></thead>
          <tbody>${sum.map((s, i) => `<tr><td class="ord">${i + 1}</td><td>${esc(modName(s.m))}</td><td>${esc(s.g.name)}</td><td>${esc(s.rs.map((r) => r.name).join(', '))}</td><td>${opTags(s.ops)}</td></tr>`).join('')
            || '<tr><td class="vtable-empty" colspan="5"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</td></tr>'}</tbody></table></div></section>
      <section class="vcard"><div class="vcard-h"><h2>Phân quyền dữ liệu</h2><button type="button" class="vbtn red" data-pq-line-add>${icon('add')} Thêm phạm vi dữ liệu</button></div>
        <p class="pq-note">Quyết định người dùng thấy bản ghi nào; thao tác trên bản ghi thấy được (sửa, xóa, xử lý…) theo nhóm quyền ở khối trên. Các trường trong một dòng kết hợp theo điều kiện AND, các dòng kết hợp theo điều kiện OR. Mặc định từ chối: chưa cấu hình thì không thấy dữ liệu.</p>
        <div class="vtable-vp"><table class="vtable pq-st"><thead><tr><th class="ord">STT</th><th class="c" style="width:90px">Thao tác</th><th style="width:150px">Phân hệ</th><th style="width:140px">Kiểu phân quyền</th>
          <th style="min-width:240px">Đơn vị (gồm đơn vị con)</th><th style="min-width:200px">Đối tượng quản lý</th><th style="min-width:200px">Người dùng</th><th class="c" style="width:140px">Trạng thái</th></tr></thead>
          <tbody>${scRows || '<tr><td class="vtable-empty" colspan="8"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</td></tr>'}</tbody></table></div></section>
    </div>`;
  }
  function saveUE() {
    const F = UE.f, E = {}, u0 = user(UE.id);
    if (u0.type !== 'SSO') {
      /* Người dùng hệ thống (Local): kiểm như FE IAM system-user (system-user-form-validators). */
      ['name', 'code', 'username', 'email', 'phone', 'dob'].forEach((k) => { F[k] = String(F[k] || '').trim(); });
      if (!F.code) E.code = 'Bạn cần nhập Mã nhân viên';
      else if (!/^\d+$/.test(F.code)) E.code = 'Mã nhân viên chỉ được nhập số.';
      else if (db().users.some((x) => x.id !== UE.id && norm(x.code) === norm(F.code))) E.code = 'Mã nhân viên đã tồn tại.';
      if (!F.username) E.username = 'Bạn cần nhập Tài khoản';
      else if (!/^[A-Za-z0-9._-]+$/.test(F.username)) E.username = 'Tài khoản chỉ được chứa chữ cái không dấu, chữ số, dấu chấm, gạch dưới, gạch ngang.';
      else if (db().users.some((x) => x.id !== UE.id && norm(x.username || '') === norm(F.username))) E.username = 'Tài khoản đã tồn tại.';
      if (!F.name) E.name = 'Bạn cần nhập Họ và tên';
      else if (!/^[\p{L} ]+$/u.test(F.name)) E.name = 'Họ và Tên chỉ được chứa chữ cái và khoảng trắng.';
      if (!F.email) E.email = 'Bạn cần nhập Email';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(F.email)) E.email = 'Email không đúng định dạng.';
      if (!F.phone) E.phone = 'Bạn cần nhập Số điện thoại';
      else if (!/^0[35789]\d{8}$/.test(F.phone)) E.phone = 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 03, 05, 07, 08 hoặc 09.';
      if (F.dob) {
        const m = F.dob.match(/^(\d{2})\/(\d{2})\/(\d{4})$/), d = m && new Date(+m[3], +m[2] - 1, +m[1]);
        if (!m || d.getMonth() !== +m[2] - 1) E.dob = 'Ngày sinh không đúng định dạng dd/mm/yyyy.';
        else if (d > new Date()) E.dob = 'Ngày sinh không được lớn hơn ngày hiện tại.';
      }
      if (!F.unit) E.unit = 'Bạn cần chọn Đơn vị';
      if (!F.position) E.position = 'Bạn cần chọn Chức danh';
    }
    UE.errs = E;
    if (Object.keys(E).length) { rerender(); return; }
    const u = user(UE.id);
    Object.assign(u, { title: F.title || '', field: F.field || '' });
    if (u.type !== 'SSO') Object.assign(u, { name: F.name, code: F.code, username: F.username, unit: F.unit, email: F.email, phone: F.phone, gender: F.gender || '', dob: F.dob, position: F.position || '' });
    u.groups = UE.groups.filter((c) => group(c)); u.scopes = clone(UE.scopes);
    save(); UE.dirty = false;
    toast('Cập nhật người dùng thành công', 'ok');
    rerender();
  }
  async function leave(dirty, to) {
    if (dirty) {
      const ok = await window.Catalog.confirm({ sev: 'warning', title: 'Rời trang?', desc: 'Dữ liệu chưa được lưu sẽ bị mất. Bạn có chắc muốn rời trang?', hl: '', cancel: 'Ở lại', ok: 'Rời trang' });
      if (!ok) return;
    }
    UE = null; GE = null; location.hash = '#/' + to;
  }

  /* ---------- Hộp thoại Thêm / Sửa phạm vi dữ liệu (DTMS_CN_0354, 0355, 0356) ----------
     Người dùng 30/11: Đối tượng quản lý chọn nhiều (checkbox); đối tượng được tick hiện ngay bên dưới phần riêng của nó —
     Quan hệ đơn vị, Đơn vị theo quan hệ (chủ trì / xây dựng / đề xuất…), Loại hồ sơ, Độ mật. Người dùng chung cho dòng.
     Rà soát 30/11 (#260, #262): dòng phạm vi không có Thao tác được phép — chỉ quyết định thấy bản ghi nào; thao tác theo vai trò. */
  const MODS = () => PQ.modules.filter((m) => (PQ.objects[m.id] || []).length);
  let DLG = null, dlgM = null;
  const itemOf = (id) => DLG.items.find((i) => i.obj === id);
  const selObjs = () => DLG.items.map((i) => objOf(DLG.module, i.obj)).filter(Boolean);
  const dlgUnits = () => DLG.items.flatMap((i) => i.units);
  const selfOk = () => { const na = selObjs().filter((o) => !o.agg); return na.length > 0 && na.every((o) => o.self); };
  function openLine(idx) {
    const l = idx == null ? null : normLine(clone(UE.scopes[idx]));
    DLG = Object.assign({ module: MODS()[0].id, kind: 'PV', items: [], who: null, people: [], recs: [] }, l || {},
      { idx, recKw: '', pKw: '', pMore: false, errs: {}, uPanel: null, uClosed: new Set() });
    dlgM = vModal({ title: idx == null ? 'Thêm phạm vi dữ liệu' : 'Sửa phạm vi dữ liệu', body: '<div data-pq-dlg></div>', size: 'md' });
    dlgM.el.querySelector('.vmodal').classList.add('pq-dlg');
    drawDlg();
    dlgM.el.addEventListener('click', onDlgClick);
    dlgM.el.addEventListener('input', onDlgInput);
  }
  const unitsUnder = (ids) => { const s = new Set(); ids.forEach((id) => [id, ...desc(id)].forEach((x) => s.add(x))); return s; };
  function dlgHtml() {
    const E = DLG.errs, os = selObjs(), nonAgg = os.filter((o) => !o.agg);
    const fld = (k, label, ctl, req, extra) => `<div class="vfield ${E[k] ? 'invalid' : ''}" data-pq-dk="${k}"><div class="lr"><label>${label}</label>${req ? '<span class="req">*</span>' : ''}</div>${ctl}${E[k] ? `<p class="msg">${esc(E[k])}</p>` : extra ? `<p class="msg hint">${extra}</p>` : ''}</div>`;
    const kindCard = (k, t, s) => `<button type="button" class="pq-kc ${DLG.kind === k ? 'on' : ''}" data-pq-kind="${k}"><span class="rb"></span><span><b>${t}</b><span>${s}</span></span></button>`;
    let body = '';
    if (DLG.kind === 'PV') {
      /* Phần riêng của từng đối tượng đã tick. */
      const cfg = (x, it) => {
        let h = '';
        if (x.rels.length > 1) h += fld(`rel:${x.id}`, 'Quan hệ đơn vị', `<div class="vradio h">${x.rels.map((r) => `<button type="button" class="vradio-opt ${it.rel === r ? 'on' : ''}" data-pq-rel="${x.id}|${esc(r)}"><span class="rb"></span>${esc(r)}</button>`).join('')}</div>`, true);
        /* Câu hỏi 21: Dữ liệu về chính người dùng không lọc theo đơn vị — ẩn Đơn vị của đối tượng có quan hệ này. */
        if (!(DLG.who === 'SELF' && x.self)) h += fld(`units:${x.id}`, esc(it.rel), unitPicker(it, E[`units:${x.id}`]), true,
          `Bắt buộc chọn ít nhất 1 đơn vị, gồm cả các đơn vị con. Lọc ${esc(x.name.toLowerCase())} theo ${esc(it.rel.toLowerCase())}. Mặc định đơn vị của người dùng.`);
        if (x.docTypes) h += fld(`dt:${x.id}`, 'Loại hồ sơ', vSelect({ id: `pq-d-dt-${x.id}`, multi: true, value: it.docTypes, placeholder: 'Chọn loại hồ sơ', invalid: !!E[`dt:${x.id}`],
          options: PQ.docTypes.map((t) => ({ value: t, label: t })), onChange: (v) => { it.docTypes = v; delete DLG.errs[`dt:${x.id}`]; drawDlg(); } }), true);
        if (x.sens) h += fld(`sens:${x.id}`, 'Độ mật', vSelect({ id: `pq-d-sens-${x.id}`, value: it.sens || 'Thường', options: PQ.sens.map((s) => ({ value: s, label: s })), onChange: (v) => { it.sens = v; drawDlg(); } }), true,
          'Thường: chỉ thấy bản ghi độ mật Thường. Mật: thấy cả bản ghi Thường và Mật. Người tạo bản ghi luôn thấy bản ghi của mình.');
        if (x.agg) h += '<div class="pq-info">Báo cáo tổng hợp tính sẵn theo đơn vị nên chỉ lọc theo đơn vị; không dùng trường Người dùng.</div>';
        return h ? `<div class="pq-objcfg">${h}</div>` : '';
      };
      const objList = `<div class="pq-objs">${(PQ.objects[DLG.module] || []).map((x) => { const it = itemOf(x.id);
        return `<div class="pq-obj ${it ? 'on' : ''}"><label class="pq-opt" data-pq-obj="${x.id}">${cb(!!it)}<span>${esc(x.name)}</span></label><div class="hint">${esc(x.hint)}</div>${it ? cfg(x, it) : ''}</div>`; }).join('')}</div>`;
      body += fld('obj', 'Đối tượng quản lý', objList, true, 'Chọn một hoặc nhiều đối tượng; đối tượng được chọn khai báo đơn vị riêng ngay bên dưới.');
      if (!os.length || nonAgg.length) {
        const whoKeys = ['CREATOR', 'ALL', 'DEPT'].concat(selfOk() ? ['SELF'] : []);
        body += fld('who', 'Người dùng', vSelect({ id: 'pq-d-who', value: DLG.who, invalid: !!E.who, placeholder: 'Chọn dữ liệu người dùng', options: whoKeys.map((k) => ({ value: k, label: WHO[k][0] })),
          onChange: (v) => { DLG.who = v; delete DLG.errs.who; drawDlg(); } }), true,
        (DLG.who ? esc(WHO[DLG.who][1]) : '') + (nonAgg.length && nonAgg.length < os.length ? ' Không áp cho Báo cáo tổng hợp.' : ''));
        if (DLG.who === 'DEPT') body += peoplePanel();
      }
      body += '<p class="pq-foot">Bản ghi khớp dòng khi thuộc một đối tượng đã chọn và thỏa Đơn vị của đối tượng đó, Người dùng (điều kiện AND); các dòng kết hợp theo điều kiện OR.</p>';
    } else {
      const k = norm(DLG.recKw.trim());
      const found = (PQ.records[DLG.module] || []).filter((r) => !k || norm(`${r.id} ${r.name} ${r.sub}`).includes(k));
      body += fld('recs', 'Bản ghi', `<label class="vsearch ${E.recs ? 'bad' : ''}">${icon('search')}<input id="pq-rec-kw" maxlength="255" placeholder="Tìm theo mã hoặc tên bản ghi" value="${esc(DLG.recKw)}"></label>
        <div class="pq-list">${found.map((r) => `<div class="pq-rec ${DLG.recs.includes(r.id) ? 'on' : ''}" data-pq-rec="${esc(r.id)}">${cb(DLG.recs.includes(r.id))}<div><div><span class="pq-kind">${esc(r.kind)}</span> <b>${esc(r.id)}</b> · ${esc(r.name)}</div><div class="faint">${esc(r.sub)}</div></div></div>`).join('')
          || '<div class="pq-empty">Không tìm thấy bản ghi phù hợp.</div>'}</div>`, true);
      body += `<div class="pq-picked"><b>Đã chọn (${DLG.recs.length})</b><div class="pq-tags">${DLG.recs.map((r) => `<span class="pq-chip">${esc((recOf(DLG.module, r) || {}).kind || '')} · ${esc(r)}<button type="button" data-pq-rec-x="${esc(r)}" aria-label="Bỏ chọn">${icon('x')}</button></span>`).join('')}</div></div>`;
      body += '<div class="pq-info">Chọn bản ghi cha (ví dụ nhiệm vụ) thì thấy toàn bộ bản ghi bên trong. Chọn bản ghi con (ví dụ hồ sơ) thì thấy toàn bộ dữ liệu của bản ghi đó.<br>Dòng theo bản ghi cụ thể không dùng trường Đơn vị và Người dùng.</div>';
    }
    return `${fld('module', 'Phân hệ', vSelect({ id: 'pq-d-mod', value: DLG.module, options: MODS().map((m) => ({ value: m.id, label: m.name })), onChange: (v) => {
      if (v === DLG.module) return;
      Object.assign(DLG, { module: v, items: [], who: null, people: [], recs: [], errs: {}, uPanel: null }); drawDlg(); } }), true)}
      <div class="vfield"><div class="lr"><label>Kiểu phân quyền dữ liệu</label><span class="req">*</span></div><div class="pq-kcs">${kindCard('PV', 'Theo phạm vi', 'Lọc theo Đơn vị, Đối tượng, Người dùng')}${kindCard('BG', 'Theo bản ghi cụ thể', 'Chọn từng bản ghi')}</div></div>
      ${body}
      ${funcNote()}
      <div class="vmodal-acts"><button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-pq-dlg-save ${funcState().none ? 'disabled' : ''}>Lưu</button></div>`;
  }
  /* Thành phần 22: Multi-select cây đơn vị của từng đối tượng. Chọn đơn vị cha thì đơn vị con hiện "đã gồm", không chọn riêng; chọn cha bỏ các con đã chọn trước. */
  function unitPicker(it, err) {
    const sel = it.units, impl = (id) => ancestors(id).some((a) => sel.includes(a)), key = (id) => `${it.obj}|${id}`;
    const node = (u, lv) => {
      const ch = kids(u.id).filter((k) => !k.off || sel.includes(k.id)), open = !DLG.uClosed.has(key(u.id)), inc = impl(u.id), on = sel.includes(u.id) || inc;
      return `<li><div class="pq-tn" style="padding-left:${lv * 20}px">
          ${ch.length ? `<button type="button" class="pq-tg ${open ? 'open' : ''}" data-pq-dtg="${key(u.id)}" aria-label="${open ? 'Thu gọn' : 'Mở rộng'}">${icon('chev')}</button>` : '<span class="pq-tg-sp"></span>'}
          ${cb(on ? true : desc(u.id).some((x) => sel.includes(x)) ? 'part' : false, inc ? '' : `data-pq-du="${key(u.id)}"`, inc)}
          <span class="pq-tn-l ${inc ? 'faint' : ''}" ${inc ? '' : `data-pq-du="${key(u.id)}"`}>${esc(u.name)}${u.off ? ' (Ngưng hoạt động)' : ''}${inc ? ' · đã gồm' : ''}</span>${unitTag(u)}</div>
        ${ch.length && open ? `<ul>${ch.map((k) => node(k, lv + 1)).join('')}</ul>` : ''}</li>`;
    };
    const open = DLG.uPanel === it.obj;
    return `<div class="pq-up ${err ? 'invalid' : ''}">
      <div class="pq-up-h" data-pq-up-tg="${it.obj}"><div class="pq-tags">${sel.map((id) => `<span class="pq-chip">${esc(unit(id).name)}${unit(id).off ? ' (Ngưng hoạt động)' : ''}<button type="button" data-pq-du-x="${key(id)}" aria-label="Bỏ chọn">${icon('x')}</button></span>`).join('')
        || '<span class="faint">Chọn đơn vị</span>'}</div><span class="pq-up-c ${open ? 'open' : ''}">${icon('chev')}</span></div>
      ${open ? `<ul class="pq-tree pq-up-t">${PQ.units.filter((u) => !u.parent).map((u) => node(u, 0)).join('')}</ul>` : ''}</div>`;
  }
  function setUnits(it, v) {
    it.units = v;
    const s = unitsUnder(dlgUnits()); DLG.people = DLG.people.filter((p) => s.has((user(p) || {}).unit));
    delete DLG.errs[`units:${it.obj}`];
  }
  /* BR-PQ-C-01 (hai tầng): quyền chức năng của người dùng trong phân hệ đang chọn, theo nhóm quyền đang chọn trên trang (nhóm đang hoạt động).
     none: chưa có vai trò nào của phân hệ → phạm vi không có tác dụng, khóa [Lưu] kèm cảnh báo (AC-0354-14). */
  const FOPS = ['Xem', 'Thêm', 'Sửa', 'Xóa', 'Xử lý'];
  function funcState() {
    const rs = UE.groups.map(group).filter((g) => g && g.active).flatMap((g) => g.roles).map(role).filter((r) => r && r.module === DLG.module);
    const have = new Set(rs.flatMap((r) => r.ops));
    return { none: !rs.length, ops: FOPS.filter((x) => have.has(x)) };
  }
  /* Thay khối Thao tác được phép (rà soát 30/11): chỉ báo thao tác người dùng làm được trên bản ghi thấy được, lấy từ vai trò — không chọn ở đây. */
  function funcNote() {
    const fs = funcState(), who = esc(UE.f.name || 'Người dùng'), mod = esc(modName(DLG.module));
    if (fs.none) {
      return `<div class="pq-warn" data-pq-fwarn><b>Chưa có quyền chức năng</b><br>${who} chưa có vai trò nào của phân hệ ${mod}, nên phạm vi dữ liệu của phân hệ này chưa có tác dụng.
        Hãy gán cho người dùng nhóm quyền có vai trò của phân hệ ${mod} ở khối <b>Phân quyền theo nhóm quyền</b>, rồi thêm phạm vi dữ liệu.</div>`;
    }
    return `<div class="pq-info" data-pq-fnote>Phạm vi chỉ quyết định ${who} thấy bản ghi nào. Trên bản ghi thấy được, ${who} làm được thao tác theo vai trò trong nhóm quyền của phân hệ ${mod}: <b>${esc(fs.ops.join(', '))}</b>.</div>`;
  }
  function peoplePanel() {
    const E = DLG.errs, s = unitsUnder(dlgUnits()), k = norm(DLG.pKw.trim());
    const pool = db().users.filter((u) => s.has(u.unit)).sort(byName);
    const shown = pool.filter((u) => !k || norm(`${u.name} ${u.code} ${u.email}`).includes(k));
    const vis = DLG.pMore ? shown : shown.slice(0, 5);
    const nOn = pool.filter((u) => DLG.people.includes(u.id)).length;
    const all = shown.length && shown.every((u) => DLG.people.includes(u.id)) ? true : shown.some((u) => DLG.people.includes(u.id)) ? 'part' : false;
    return `<div class="pq-pp ${E.people ? 'invalid' : ''}"><div class="vfield"><div class="lr"><label>Người dùng</label><span class="req">*</span></div>
      <label class="vsearch">${icon('search')}<input id="pq-p-kw" maxlength="255" placeholder="Tìm theo họ tên, mã nhân viên, email" value="${esc(DLG.pKw)}"></label></div>
      <div class="pq-list"><div class="pq-pall" data-pq-pall>${cb(all)}<span>Chọn tất cả (${shown.length})</span><span class="r">Đã chọn ${nOn}/${pool.length}</span></div>
        ${vis.map((u) => `<div class="pq-prow ${DLG.people.includes(u.id) ? 'on' : ''}" data-pq-p="${u.id}">${cb(DLG.people.includes(u.id))}${ava(u, true)}<div class="m"><b>${esc(u.name)}</b><span>${esc(u.code)} · ${esc(unit(u.unit).name)}</span></div>${typeTag(u)}</div>`).join('')
          || '<div class="pq-empty">Không có dữ liệu</div>'}
        ${!DLG.pMore && shown.length > 5 ? `<button type="button" class="pq-more" data-pq-pmore>Xem thêm ${shown.length - 5} người dùng</button>` : ''}</div>
      <div class="pq-tags">${DLG.people.map((p) => `<span class="pq-chip">${esc((user(p) || {}).name || p)}<button type="button" data-pq-p-x="${p}" aria-label="Bỏ chọn">${icon('x')}</button></span>`).join('')}</div>
      <p class="msg ${E.people ? 'err' : 'hint'}">${E.people ? esc(E.people) : 'Bắt buộc chọn ít nhất 1 người dùng. Người dùng đang cấu hình chỉ thấy dữ liệu do những người được chọn tạo. Danh sách lấy theo đơn vị đã chọn của các đối tượng, gồm cả người dùng SSO và Local.'}</p></div>`;
  }
  function drawDlg() {
    if (!dlgM || !dlgM.el.isConnected) return;
    const host = dlgM.el.querySelector('.vmodal-b');
    const keep = host.scrollTop, a = document.activeElement, fid = a && a.id, pos = a && a.selectionStart;
    host.innerHTML = dlgHtml();
    host.scrollTop = keep;
    if (fid) { const el = host.querySelector('#' + fid); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) { /* bỏ qua */ } } }
  }
  function onDlgInput(e) {
    if (e.target.id === 'pq-rec-kw') { DLG.recKw = e.target.value; drawDlg(); }
    if (e.target.id === 'pq-p-kw') { DLG.pKw = e.target.value; DLG.pMore = false; drawDlg(); }
  }
  const split = (v) => { const i = v.indexOf('|'); return [v.slice(0, i), v.slice(i + 1)]; };
  function onDlgClick(e) {
    const t = e.target;
    const kd = t.closest('[data-pq-kind]');
    if (kd) {
      if (DLG.kind !== kd.dataset.pqKind) { DLG.kind = kd.dataset.pqKind; DLG.errs = {}; }
      drawDlg(); return;
    }
    const ob = t.closest('[data-pq-obj]');
    if (ob) {
      e.preventDefault();
      const o = objOf(DLG.module, ob.dataset.pqObj), it = itemOf(o.id);
      if (it) DLG.items = DLG.items.filter((i) => i !== it);
      else {
        DLG.items.push({ obj: o.id, rel: o.rels[0], units: [UE.f.unit], docTypes: [], sens: o.sens ? 'Thường' : null });
        const order = (PQ.objects[DLG.module] || []).map((x) => x.id); DLG.items.sort((a, b) => order.indexOf(a.obj) - order.indexOf(b.obj));
      }
      if (DLG.who === 'SELF' && !selfOk()) DLG.who = null;
      if (DLG.items.length && !selObjs().some((x) => !x.agg)) { DLG.who = null; DLG.people = []; }
      const s = unitsUnder(dlgUnits()); DLG.people = DLG.people.filter((p) => s.has((user(p) || {}).unit));
      if (DLG.uPanel === o.id && !itemOf(o.id)) DLG.uPanel = null;
      delete DLG.errs.obj; drawDlg(); return;
    }
    const rl = t.closest('[data-pq-rel]'); if (rl) { const [id, r] = split(rl.dataset.pqRel); itemOf(id).rel = r; drawDlg(); return; }
    const dux = t.closest('[data-pq-du-x]'); if (dux) { const [id, u] = split(dux.dataset.pqDuX), it = itemOf(id); setUnits(it, it.units.filter((x) => x !== u)); drawDlg(); return; }
    const dtg = t.closest('[data-pq-dtg]'); if (dtg) { const k = dtg.dataset.pqDtg; if (DLG.uClosed.has(k)) DLG.uClosed.delete(k); else DLG.uClosed.add(k); drawDlg(); return; }
    const du = t.closest('[data-pq-du]');
    if (du) {
      const [id, u] = split(du.dataset.pqDu), it = itemOf(id);
      setUnits(it, it.units.includes(u) ? it.units.filter((x) => x !== u) : it.units.filter((x) => !desc(u).includes(x)).concat(u));
      drawDlg(); return;
    }
    const ut = t.closest('[data-pq-up-tg]'); if (ut) { DLG.uPanel = DLG.uPanel === ut.dataset.pqUpTg ? null : ut.dataset.pqUpTg; drawDlg(); return; }
    const rc = t.closest('[data-pq-rec]');
    if (rc) { const id = rc.dataset.pqRec; DLG.recs = DLG.recs.includes(id) ? DLG.recs.filter((x) => x !== id) : DLG.recs.concat(id); delete DLG.errs.recs; drawDlg(); return; }
    const rx = t.closest('[data-pq-rec-x]'); if (rx) { DLG.recs = DLG.recs.filter((x) => x !== rx.dataset.pqRecX); drawDlg(); return; }
    const pr = t.closest('[data-pq-p]');
    if (pr) { const id = pr.dataset.pqP; DLG.people = DLG.people.includes(id) ? DLG.people.filter((x) => x !== id) : DLG.people.concat(id); delete DLG.errs.people; drawDlg(); return; }
    const px = t.closest('[data-pq-p-x]'); if (px) { DLG.people = DLG.people.filter((x) => x !== px.dataset.pqPX); drawDlg(); return; }
    if (t.closest('[data-pq-pmore]')) { DLG.pMore = true; drawDlg(); return; }
    if (t.closest('[data-pq-pall]')) {
      const s = unitsUnder(dlgUnits()), k = norm(DLG.pKw.trim());
      const shown = db().users.filter((u) => s.has(u.unit) && (!k || norm(`${u.name} ${u.code} ${u.email}`).includes(k))).map((u) => u.id);
      const allOn = shown.every((id) => DLG.people.includes(id));
      DLG.people = allOn ? DLG.people.filter((id) => !shown.includes(id)) : [...new Set(DLG.people.concat(shown))];
      delete DLG.errs.people; drawDlg(); return;
    }
    if (t.closest('[data-pq-dlg-save]')) saveLine();
  }
  function saveLine() {
    if (funcState().none) return;
    const E = {}, os = selObjs(), nonAgg = os.filter((o) => !o.agg);
    if (DLG.kind === 'PV') {
      if (!DLG.items.length) E.obj = 'Bạn cần chọn Đối tượng quản lý';
      DLG.items.forEach((it) => {
        const o = objOf(DLG.module, it.obj);
        if (!(DLG.who === 'SELF' && o.self) && !it.units.length) E[`units:${o.id}`] = `Bạn cần chọn ${it.rel}`;
        if (o.docTypes && !it.docTypes.length) E[`dt:${o.id}`] = 'Bạn cần chọn Loại hồ sơ';
      });
      if (nonAgg.length && !DLG.who) E.who = 'Bạn cần chọn Người dùng';
      if (DLG.who === 'DEPT' && !DLG.people.length) E.people = 'Bắt buộc chọn ít nhất 1 người dùng.';
    } else if (!DLG.recs.length) E.recs = 'Bạn cần chọn Bản ghi';
    DLG.errs = E;
    if (Object.keys(E).length) { drawDlg(); return; }
    const line = DLG.kind === 'BG' ? { module: DLG.module, kind: 'BG', recs: DLG.recs.slice() }
      : { module: DLG.module, kind: 'PV',
        items: DLG.items.map((it) => { const o = objOf(DLG.module, it.obj);
          return { obj: it.obj, rel: it.rel, units: DLG.who === 'SELF' && o.self ? [] : it.units.slice(), ...(o.docTypes ? { docTypes: it.docTypes.slice() } : {}), ...(o.sens ? { sens: it.sens || 'Thường' } : {}) }; }),
        ...(nonAgg.length ? { who: DLG.who } : {}), ...(DLG.who === 'DEPT' ? { people: DLG.people.slice() } : {}) };
    if (DLG.idx == null) UE.scopes.push(line); else UE.scopes[DLG.idx] = line;
    UE.dirty = true;
    dlgM.close(); DLG = null;
    rerender();
  }

  /* =====================================================================================
     DTMS_CN_0357 Danh sách nhóm quyền, Thêm mới nhóm quyền
     ===================================================================================== */
  function groupList() {
    const k = norm(GL.kw.trim());
    const list = db().groups.filter((g) => !k || norm(g.code + ' ' + g.name).includes(k));
    const pages = Math.max(1, Math.ceil(list.length / GL.size));
    if (GL.page > pages) GL.page = pages;
    const from = (GL.page - 1) * GL.size;
    const info = {
      scr: 'SCR-PQ-03', name: 'Quản lý nhóm quyền', uc: 'SRS Phân quyền hệ thống V0.3 · DTMS_CN_0357 (UC-NGD-08)',
      notes: [
        'Nhóm quyền là tập vai trò của nhiều phân hệ, <b>không gắn đơn vị</b> (bỏ trường Đơn vị). Mã tối đa 50 ký tự, duy nhất, không sửa sau khi tạo; Tên tối đa 255; Mô tả tối đa 1.000 (BR-PQ-03-01).',
        'Thêm mới tạo nhóm chưa có vai trò rồi mở màn Chỉnh sửa nhóm quyền để chọn vai trò theo phân hệ. Cột Vai trò hiện vai trò đầu và "+n", rê chuột thấy đủ.',
        'Bỏ nút Tìm kiếm nâng cao (SRS để điều kiện ngoài phạm vi). Số người dùng tính từ dữ liệu mẫu (khác số 36 / 12 / 9… của AC-0357-01).',
      ],
      src: 'repo-khcn-iam-fe permission-management/role-management · /permission-management',
    };
    const roleCell = (g) => { const rs = g.roles.map(role).filter(Boolean); return rs.length ? `<span title="${esc(rs.map((r) => r.name).join(', '))}">${esc(rs[0].name)}${rs.length > 1 ? ` <span class="pq-more-n">+${rs.length - 1}</span>` : ''}</span>` : dash; };
    return `<div class="pg" data-pq-gl>${head({ title: 'Quản lý nhóm quyền', info, right: `<button type="button" class="vbtn primary" data-pq-g-add>${icon('add')} Thêm mới nhóm quyền</button>` })}
      <section class="vcard"><div class="vcard-h"><h2>Danh sách nhóm quyền</h2>
        <label class="vsearch" style="width:300px">${icon('search')}<input id="pq-gkw" maxlength="255" placeholder="Tìm kiếm theo Mã, Tên nhóm quyền" value="${esc(GL.kw)}"></label></div>
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th class="c" style="width:80px">Thao tác</th><th style="width:120px">Mã nhóm quyền</th><th style="min-width:180px">Tên nhóm quyền</th>
          <th style="min-width:170px">Vai trò</th><th class="c" style="width:90px">Số người dùng</th><th style="width:130px">Người cập nhật</th><th class="c" style="width:120px">Thời gian cập nhật</th><th class="c" style="width:150px">Trạng thái</th></tr></thead>
          <tbody>${list.slice(from, from + GL.size).map((g, i) => `<tr><td class="ord">${from + i + 1}</td>
            <td class="c"><button type="button" class="vbtn icon ghost" data-go="iam/nhom-quyen/${encodeURIComponent(g.code)}" aria-label="Chỉnh sửa" title="Chỉnh sửa">${icon('edit')}</button></td>
            <td>${esc(g.code)}</td><td>${esc(g.name)}</td><td>${roleCell(g)}</td><td class="c">${membersOf(g.code).length}</td><td>${esc(g.by || '')}</td><td class="c">${esc(g.at || '')}</td>
            <td class="c">${g.active ? badge('Hoạt động', 'success') : badge('Ngưng hoạt động', 'default')}</td></tr>`).join('')
            || '<tr><td class="vtable-empty" colspan="9"><img src="assets/empty-table.svg" alt="">Không có dữ liệu</td></tr>'}</tbody></table></div>
        ${pager({ id: 'pq-gl', total: list.length, page: GL.page, size: GL.size, open: GL.psOpen })}</section></div>`;
  }
  function addGroup() {
    const m = vModal({ title: 'Thêm mới nhóm quyền', size: 'md',
      body: `<div class="vfield" data-ag="code"><div class="lr"><label>Mã nhóm quyền</label><span class="req">*</span></div><input class="vctl" id="ag-code" maxlength="50" placeholder="Ví dụ: NQ_TKKH"><p class="msg" hidden></p></div>
        <div class="vfield" data-ag="name"><div class="lr"><label>Tên nhóm quyền</label><span class="req">*</span></div><input class="vctl" id="ag-name" maxlength="255" placeholder="Nhập tên nhóm quyền"><p class="msg" hidden></p></div>
        <div class="vfield"><div class="lr"><label>Mô tả</label></div><textarea class="vctl ta" id="ag-desc" maxlength="1000" placeholder="Nhập mô tả"></textarea></div>
        <div class="pq-sw"><button type="button" class="vswitch on" role="switch" aria-checked="true" id="ag-act"><span></span></button><label for="ag-act">Hoạt động</label></div>
        <div class="pq-info">Nhóm quyền không gắn với đơn vị. Sau khi lưu, chọn vai trò theo từng phân hệ tại Phân quyền theo nhóm quyền.</div>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" id="ag-save">Lưu</button>' });
    const q = (s) => m.el.querySelector(s);
    q('#ag-act').onclick = (e) => { const b = e.currentTarget; b.classList.toggle('on'); b.setAttribute('aria-checked', b.classList.contains('on')); };
    q('#ag-save').onclick = () => {
      const code = q('#ag-code').value.trim(), name = q('#ag-name').value.trim();
      const err = (k, msg) => { const w = q(`[data-ag="${k}"]`); w.classList.toggle('invalid', !!msg); const p = w.querySelector('.msg'); p.hidden = !msg; p.textContent = msg || ''; w.querySelector('input').setAttribute('aria-invalid', !!msg); };
      const ec = !code ? 'Bạn cần nhập Mã nhóm quyền' : db().groups.some((g) => norm(g.code) === norm(code)) ? 'Mã nhóm quyền đã tồn tại.' : '';
      const en = !name ? 'Bạn cần nhập Tên nhóm quyền' : '';
      err('code', ec); err('name', en);
      if (ec || en) return;
      const p = window.UI.persona(Flow.state.persona) || {};
      db().groups.push({ code, name, desc: q('#ag-desc').value.trim(), active: q('#ag-act').classList.contains('on'), roles: [], by: p.name || '', at: nowAt() });
      save(); m.close();
      toast('Thêm mới thành công', 'ok');
      location.hash = '#/iam/nhom-quyen/' + encodeURIComponent(code);
    };
  }
  const nowAt = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; };

  /* =====================================================================================
     DTMS_CN_0358 Chỉnh sửa nhóm quyền, DTMS_CN_0359 Gán người dùng vào nhóm quyền
     ===================================================================================== */
  function initGE(code) {
    const g = group(code);
    if (!g) return null;
    return { code, name: g.name, desc: g.desc || '', active: g.active, roles: g.roles.slice(), members: membersOf(code).map((u) => u.id), tab: PQ.modules[0].id, errs: {}, dirty: false };
  }
  function groupEdit(code) {
    if (!GE || GE.code !== code) GE = initGE(code);
    if (!GE) return `<div class="pg">${head({ title: 'Chỉnh sửa nhóm quyền', back: 'iam/nhom-quyen' })}<div class="vcard"><div class="vtable-empty"><img src="assets/empty-table.svg" alt="">Không tìm thấy nhóm quyền</div></div></div>`;
    const E = GE.errs;
    const cnt = (m) => GE.roles.filter((r) => (role(r) || {}).module === m).length;
    const roles = db().roles.filter((r) => r.module === GE.tab);
    const mem = GE.members.map(user).filter(Boolean).sort(byName);
    const info = {
      scr: 'SCR-PQ-04', name: 'Chỉnh sửa nhóm quyền', uc: 'SRS Phân quyền hệ thống V0.3 · DTMS_CN_0358, DTMS_CN_0359',
      notes: [
        'Tab mỗi phân hệ kèm số vai trò đã chọn; bảng chỉ có vai trò của phân hệ đang chọn (BR-PQ-03-02). Một nhóm có vai trò của nhiều phân hệ.',
        'Trạng thái gạt trên form, chỉ ghi khi bấm [Lưu] (ngoại lệ so với Thiết kế dùng chung mục 3.1.7 — gạt là ghi ngay). Ngưng hoạt động: người trong nhóm mất quyền chức năng của nhóm, dòng gán giữ nguyên (BR-PQ-03-04).',
        'Gán người dùng ở đây và gán nhóm ở màn Chỉnh sửa người dùng ghi cùng một dữ liệu (BR-PQ-03-03). Người đã thuộc nhóm không hiện trong hộp chọn. Nút thùng rác bỏ người khỏi nhóm (BA bổ sung — mockup không có, câu hỏi 13).',
        'Lưu: quyền chức năng của mọi người trong nhóm đổi ngay ở lần gọi sau (xóa bộ nhớ đệm quyền), ghi nhật ký (BR-PQ-03-05).',
      ],
      src: 'repo-khcn-iam-fe permission-management/role-management/pages/form · /permission-management/edit/:id',
    };
    return `<div class="pg" data-pq-ge>
      ${head({ title: GE.name || 'Chỉnh sửa nhóm quyền', info, right: '<button type="button" class="vbtn secondary" data-pq-ge-cancel>Hủy</button><button type="button" class="vbtn primary" data-pq-ge-save>Lưu</button>' })}
      <section class="vcard"><h2>Thông tin nhóm quyền</h2><div class="grid3">
        <div class="vfield"><div class="lr"><label>Mã nhóm quyền</label><span class="req">*</span></div><input class="vctl" value="${esc(GE.code)}" disabled></div>
        <div class="vfield ${E.name ? 'invalid' : ''}"><div class="lr"><label>Tên nhóm quyền</label><span class="req">*</span></div><input class="vctl" data-pq-ge-f="name" maxlength="255" value="${esc(GE.name)}" ${E.name ? 'aria-invalid="true"' : ''}>${E.name ? `<p class="msg">${esc(E.name)}</p>` : ''}</div>
        <div class="vfield"><div class="lr"><label>Trạng thái</label></div><div class="pq-sw"><button type="button" class="vswitch ${GE.active ? 'on' : ''}" role="switch" aria-checked="${GE.active}" data-pq-ge-act id="pq-ge-act"><span></span></button><label for="pq-ge-act">Hoạt động</label></div></div>
        <div class="vfield span3"><div class="lr"><label>Mô tả</label></div><textarea class="vctl ta" data-pq-ge-f="desc" maxlength="1000">${esc(GE.desc)}</textarea></div></div></section>
      <section class="vcard"><div><h2 class="pq-h2">Phân quyền theo nhóm quyền</h2><p class="pq-note">Chọn vai trò của từng phân hệ cho nhóm quyền. Người dùng được gán nhóm quyền này có quyền chức năng của mọi vai trò đã chọn.</p></div>
        <nav class="pq-mtabs">${PQ.modules.map((m) => `<button type="button" class="pq-tab ${GE.tab === m.id ? 'on' : ''}" data-pq-mtab="${m.id}">${esc(m.name)}<span class="n">${cnt(m.id)}</span></button>`).join('')}</nav>
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="c" style="width:70px">Chọn</th><th style="width:260px">Vai trò</th><th>Mô tả</th><th style="width:300px">Thao tác của vai trò</th></tr></thead>
          <tbody>${roles.map((r) => `<tr class="${GE.roles.includes(r.id) ? 'pq-sel' : ''}"><td class="c">${cb(GE.roles.includes(r.id), `data-pq-role="${r.id}"`)}</td><td>${esc(r.name)}</td><td>${esc(r.desc)}</td><td>${roleOpTags(r)}</td></tr>`).join('')
            || '<tr><td class="vtable-empty" colspan="4"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</td></tr>'}</tbody></table></div></section>
      <section class="vcard"><div class="vcard-h"><h2>Người dùng thuộc nhóm quyền (${mem.length})</h2><button type="button" class="vbtn red" data-pq-assign>${icon('add')} Gán người dùng</button></div>
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th>Họ và tên</th><th class="c" style="width:140px">Loại tài khoản</th><th style="width:160px">Mã nhân viên</th><th>Đơn vị</th><th class="c" style="width:90px">Thao tác</th></tr></thead>
          <tbody>${mem.map((u, i) => `<tr><td class="ord">${i + 1}</td><td><span class="pq-who">${ava(u, true)}<span>${esc(u.name)}</span></span></td><td class="c">${typeTag(u)}</td><td>${esc(u.code)}</td><td>${esc(unit(u.unit).name)}</td>
            <td class="c"><button type="button" class="vbtn icon ghost" data-pq-unassign="${u.id}" aria-label="Bỏ khỏi nhóm" title="Bỏ khỏi nhóm">${icon('del')}</button></td></tr>`).join('')
            || '<tr><td class="vtable-empty" colspan="6"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</td></tr>'}</tbody></table></div></section>
    </div>`;
  }
  function assignDlg() {
    const st = { kw: '', sel: [] };
    const m = vModal({ title: 'Gán người dùng', size: 'md', body: '<div data-pq-as></div>' });
    const host = m.el.querySelector('.vmodal-b');
    const draw = () => {
      const k = norm(st.kw.trim());
      const pool = db().users.filter((u) => !GE.members.includes(u.id) && (!k || norm(`${u.name} ${u.code} ${u.email}`).includes(k))).sort(byName);
      const a = document.activeElement && document.activeElement.id === 'pq-as-kw';
      host.innerHTML = `<label class="vsearch">${icon('search')}<input id="pq-as-kw" maxlength="255" placeholder="Tìm theo họ tên, mã nhân viên, email" value="${esc(st.kw)}"></label>
        <div class="pq-list tall">${pool.map((u) => `<div class="pq-prow ${st.sel.includes(u.id) ? 'on' : ''}" data-pq-as="${u.id}">${cb(st.sel.includes(u.id))}${ava(u, true)}<div class="m"><b>${esc(u.name)}</b><span>${esc(u.code)} · ${esc(unit(u.unit).name)}</span></div>${typeTag(u)}</div>`).join('')
          || '<div class="pq-empty">Không có dữ liệu</div>'}</div>
        <p class="pq-note">Đã chọn ${st.sel.length} người dùng.</p>
        <div class="vmodal-acts"><button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" id="pq-as-ok" ${st.sel.length ? '' : 'disabled'}>Xác nhận</button></div>`;
      if (a) { const el = host.querySelector('#pq-as-kw'); el.focus(); el.setSelectionRange(st.kw.length, st.kw.length); }
    };
    draw();
    m.el.addEventListener('input', (e) => { if (e.target.id === 'pq-as-kw') { st.kw = e.target.value; draw(); } });
    m.el.addEventListener('click', (e) => {
      const r = e.target.closest('[data-pq-as]');
      if (r) { const id = r.dataset.pqAs; st.sel = st.sel.includes(id) ? st.sel.filter((x) => x !== id) : st.sel.concat(id); draw(); return; }
      if (e.target.closest('#pq-as-ok')) { GE.members = GE.members.concat(st.sel); GE.dirty = true; m.close(); rerender(); }
    });
  }
  function saveGE() {
    GE.name = GE.name.trim();
    GE.errs = GE.name ? {} : { name: 'Bạn cần nhập Tên nhóm quyền' };
    if (GE.errs.name) { rerender(); return; }
    const g = group(GE.code), p = window.UI.persona(Flow.state.persona) || {};
    Object.assign(g, { name: GE.name, desc: GE.desc.trim(), active: GE.active, roles: GE.roles.slice(), by: p.name || g.by, at: nowAt() });
    db().users.forEach((u) => {
      const inG = GE.members.includes(u.id), had = u.groups.includes(GE.code);
      if (inG && !had) u.groups.push(GE.code);
      if (!inG && had) u.groups = u.groups.filter((c) => c !== GE.code);
    });
    save(); GE.dirty = false;
    toast('Cập nhật thành công', 'ok');
    rerender();
  }

  /* =====================================================================================
     Quản lý vai trò — màn hiện hành (SRS Phân quyền chỉ dùng lại, mục 1.2): danh sách + panel chi tiết, Thêm mới / Chỉnh sửa, Xóa
     ===================================================================================== */
  const permList = (m) => ['Xem', 'Thêm', 'Sửa', 'Xóa'].concat(PQ.flowModules.includes(m) ? ['Xử lý'] : []);
  const opsFromPerms = (m, perms) => permList(m).filter((p) => Object.values(perms || {}).some((l) => l.includes(p)));
  const RL = { kw: '', adv: false, f: { code: '', name: '', module: null }, d: { code: '', name: '', module: null }, page: 1, size: 10, psOpen: false, sel: null };
  let RF = null;
  function roleRows() {
    const k = norm(RL.kw.trim()), f = RL.f;
    return db().roles.filter((r) => (RL.adv
      ? (!f.code || norm(r.id).includes(norm(f.code))) && (!f.name || norm(r.name).includes(norm(f.name))) && (!f.module || r.module === f.module)
      : !k || norm(`${r.id} ${r.name}`).includes(k)));
  }
  function roleDetail(r) {
    const gs = db().groups.filter((g) => g.roles.includes(r.id));
    return `<aside class="vcard pq-rd"><div class="pq-rd-h"><div><h2>${esc(r.id)}</h2><p>${esc(r.name)}</p><p>${esc(modName(r.module))}</p></div>
        <button type="button" class="vmodal-x" data-pq-rl-close aria-label="Đóng">${icon('x')}</button></div>
      <div class="pq-rd-b"><h3>Phân quyền người dùng</h3>
        ${(PQ.resources[r.module] || []).map((res) => `<section class="pq-rd-g"><header>${esc(res)}</header><div class="pq-rd-p">${permList(r.module).map((p) => {
    const ok = ((r.perms || {})[res] || []).includes(p);
    return `<div class="${ok ? 'ok' : 'no'}"><span>${ok ? '&#10003;' : '&#10005;'}</span>${esc(p)}</div>`;
  }).join('')}</div></section>`).join('')}
        <h3>Thuộc nhóm quyền (${gs.length})</h3>
        ${gs.length ? `<div class="pq-rd-gl">${gs.map((g) => `<div><a class="link-red" data-go="iam/nhom-quyen/${encodeURIComponent(g.code)}">${esc(g.name)}</a>
          <span class="faint">${membersOf(g.code).length} người dùng</span>${g.active ? '' : badge('Ngưng hoạt động', 'default')}</div>`).join('')}</div>`
    : '<div class="vtable-empty"><img src="assets/empty-table.svg" alt="">Chưa có dữ liệu</div>'}</div>
      <footer class="pq-rd-f"><button type="button" class="vbtn red" data-pq-rl-del>${icon('del')} Xóa</button><button type="button" class="vbtn primary" data-go="iam/vai-tro/${encodeURIComponent(r.id)}">Chỉnh sửa</button></footer></aside>`;
  }
  function roleList() {
    const list = roleRows(), pages = Math.max(1, Math.ceil(list.length / RL.size));
    if (RL.page > pages) RL.page = pages;
    const from = (RL.page - 1) * RL.size, sel = RL.sel && role(RL.sel);
    const info = {
      scr: 'SCR-PQ-05', name: 'Danh sách vai trò', uc: 'SRS Phân quyền hệ thống V0.3 · mục 1.2 (dùng lại màn Quản lý vai trò hiện hành), BR-PQ-C-02, BR-PQ-03-02',
      notes: [
        'Màn hiện hành của phân hệ Người dùng tập trung, dựng đủ thao tác như source: [Thêm mới] mở trang Thêm mới vai trò; bấm Mã vai trò mở panel chi tiết; chân panel [Xóa] (hỏi xác nhận) và [Chỉnh sửa]. SRS Phân quyền không mô tả lại màn này.',
        'Chuỗi quyền chức năng: <b>vai trò</b> (thuộc đúng một phân hệ, BR-PQ-C-02) → <b>nhóm quyền</b> chọn vai trò của nhiều phân hệ → <b>người dùng</b> được gán nhóm. Khối <b>Thuộc nhóm quyền</b> trong panel là phần thêm của prototype (source không có).',
        '❓ P-PQ-01 (Xóa): source không chặn xóa vai trò đang thuộc nhóm quyền. GIẢ LẬP: chặn và báo tên nhóm, để người dùng trong nhóm không mất quyền chức năng mà không biết. Cần chốt với khách / dev.',
        'GIẢ LẬP: nhóm chức năng của từng phân hệ và quyền trong nhóm là danh sách tĩnh; thật: danh sách quyền (API) theo phân hệ ở be/sso, lưu <code>role_permission</code>.',
        'Trên màn hiện hành, tập quyền trong một vai trò cũng gọi là "nhóm quyền" — khác Nhóm quyền của SRS Phân quyền (câu hỏi 4); prototype gọi là nhóm chức năng.',
      ],
      src: 'repo-khcn-iam-fe permission-management/role-management · /permission-management',
    };
    const fld = (k, label, ctl) => `<div class="vfield"><div class="lr"><label>${label}</label></div>${ctl}</div>`;
    return `<div class="pg" data-pq-rl>${head({ title: 'Danh sách vai trò', info, right: `<button type="button" class="vbtn primary" data-go="iam/vai-tro/them-moi">${icon('add')} Thêm mới</button>` })}
      <div class="pq-rl ${sel ? 'open' : ''}"><section class="vcard">
        <div class="pq-rl-tools">${RL.adv ? '' : `<label class="vsearch" style="width:300px">${icon('search')}<input id="pq-rkw" maxlength="255" placeholder="Tìm kiếm theo Mã vai trò, tên vai trò" value="${esc(RL.kw)}"></label>`}
          <button type="button" class="vbtn sm ${RL.adv ? 'active' : 'secondary'}" data-pq-rl-adv>${RL.adv ? 'Ẩn tìm kiếm nâng cao' : 'Tìm kiếm nâng cao'}</button></div>
        ${RL.adv ? `<form class="adv" data-pq-rl-form><div class="grid3">
            ${fld('code', 'Mã vai trò', `<input class="vctl" data-pq-rl-d="code" maxlength="255" placeholder="Nhập mã vai trò" value="${esc(RL.d.code)}">`)}
            ${fld('name', 'Tên vai trò', `<input class="vctl" data-pq-rl-d="name" maxlength="255" placeholder="Nhập tên vai trò" value="${esc(RL.d.name)}">`)}
            ${fld('module', 'Phân hệ', vSelect({ id: 'pq-rl-mod', value: RL.d.module, clear: true, placeholder: 'Chọn phân hệ', options: PQ.modules.map((m) => ({ value: m.id, label: m.name })), onChange: (v) => { RL.d.module = v; } }))}</div>
          <div class="acts"><button type="button" class="vbtn secondary" data-pq-rl-reset>Làm mới</button><button type="submit" class="vbtn primary">Tìm kiếm</button></div></form>` : ''}
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th style="width:150px">Mã vai trò</th><th>Tên vai trò</th><th>Phân hệ</th><th>Người cập nhật</th></tr></thead>
          <tbody>${list.slice(from, from + RL.size).map((r, i) => `<tr class="${RL.sel === r.id ? 'pq-sel' : ''}"><td class="ord">${from + i + 1}</td>
            <td><a class="link-red" data-pq-rl-sel="${esc(r.id)}">${esc(r.id)}</a></td><td>${esc(r.name)}</td><td>${esc(modName(r.module))}</td><td>${esc(r.by || 'Đặng Thu Trang')}</td></tr>`).join('')
            || '<tr><td class="vtable-empty" colspan="5"><img src="assets/empty-table.svg" alt="">Không có dữ liệu</td></tr>'}</tbody></table></div>
        ${pager({ id: 'pq-rl', total: list.length, page: RL.page, size: RL.size, open: RL.psOpen })}</section>
        ${sel ? roleDetail(sel) : ''}</div></div>`;
  }
  async function deleteRole(r) {
    const gs = db().groups.filter((g) => g.roles.includes(r.id));
    if (gs.length) { toast(`Vai trò đang thuộc nhóm quyền ${esc(gs.map((g) => g.name).join(', '))}. Bỏ vai trò khỏi các nhóm quyền trước khi xóa.`, 'warn'); return; }
    const hl = `${r.name} - ${r.id}`;
    const ok = await window.Catalog.confirm({ sev: 'danger', title: 'Bạn chắc chắn muốn xoá không?', desc: `Bạn có chắc chắn muốn xóa vai trò: ${hl} không?`, hl, cancel: 'Hủy', ok: 'Xoá' });
    if (!ok) return;
    db().roles = db().roles.filter((x) => x.id !== r.id);
    save(); RL.sel = null;
    toast('Xóa vai trò thành công', 'ok');
    rerender();
  }

  /* ---------- Thêm mới / Chỉnh sửa vai trò (role-management-form) ---------- */
  function initRF(id) {
    if (!id) return { id: null, code: '', name: '', module: null, perms: {}, errs: {}, dirty: false };
    const r = role(id);
    return r ? { id, code: r.id, name: r.name, module: r.module, perms: clone(r.perms || {}), errs: {}, dirty: false } : null;
  }
  function roleForm(id) {
    if (!RF || RF.id !== id) RF = initRF(id);
    if (!RF) return `<div class="pg">${head({ title: 'Chỉnh sửa vai trò', back: 'iam/vai-tro' })}<div class="vcard"><div class="vtable-empty"><img src="assets/empty-table.svg" alt="">Không tìm thấy vai trò</div></div></div>`;
    const E = RF.errs;
    const fld = (k, label, ctl) => `<div class="vfield ${E[k] ? 'invalid' : ''}"><div class="lr"><label>${label}</label><span class="req">*</span></div>${ctl}${E[k] ? `<p class="msg">${esc(E[k])}</p>` : ''}</div>`;
    const groups = RF.module ? (PQ.resources[RF.module] || []).map((res) => {
      const on = RF.perms[res] || [], all = permList(RF.module).every((p) => on.includes(p));
      return `<section class="pq-rf-g"><header><h3>${esc(res)}</h3><span class="pq-sw"><button type="button" class="vswitch ${all ? 'on' : ''}" role="switch" aria-checked="${all}" data-pq-rf-all="${esc(res)}"><span></span></button><span>Toàn quyền</span></span></header>
        <div class="pq-rf-p">${permList(RF.module).map((p) => `<label class="pq-opt" data-pq-rf-p="${esc(res)}|${p}">${cb(on.includes(p))}<span>${p}</span></label>`).join('')}</div></section>`;
    }).join('') : '';
    const info = {
      scr: 'SCR-PQ-06', name: RF.id ? 'Chỉnh sửa vai trò' : 'Thêm mới vai trò', uc: 'Màn Quản lý vai trò hiện hành (SRS Phân quyền mục 1.2)',
      notes: [
        'Theo source: Mã vai trò tự viết hoa, chỉ chữ, số, "-", "_", tối đa 50; Tên tối đa 255; Phân hệ bắt buộc. Chọn phân hệ mới hiện khối Phân quyền người dùng; đổi phân hệ thì bỏ quyền đã chọn. Mỗi nhóm chức năng có công tắc Toàn quyền.',
        'Lưu vai trò đang thuộc nhóm quyền: quyền chức năng của người dùng trong các nhóm đó đổi ngay ở lần gọi sau (BR-PQ-03-05).',
        'GIẢ LẬP: nhóm chức năng và quyền là danh sách tĩnh theo phân hệ; thật: danh sách API theo phân hệ ở be/sso.',
      ],
      src: 'repo-khcn-iam-fe permission-management/role-management/pages/form · /permission-management/create, /edit/:id',
    };
    return `<div class="pg" data-pq-rf>
      ${head({ title: RF.id ? 'Chỉnh sửa vai trò' : 'Thêm mới vai trò', info, right: '<button type="button" class="vbtn secondary" data-pq-rf-cancel>Hủy</button><button type="button" class="vbtn primary" data-pq-rf-save>Lưu</button>' })}
      <section class="vcard"><h2>Thông tin vai trò</h2><div class="grid3">
        ${fld('code', 'Mã vai trò', `<input class="vctl" data-pq-rf-f="code" maxlength="50" placeholder="Nhập mã vai trò" value="${esc(RF.code)}" ${E.code ? 'aria-invalid="true"' : ''}>`)}
        ${fld('name', 'Tên vai trò', `<input class="vctl" data-pq-rf-f="name" maxlength="255" placeholder="Nhập tên vai trò" value="${esc(RF.name)}" ${E.name ? 'aria-invalid="true"' : ''}>`)}
        ${fld('module', 'Phân hệ', vSelect({ id: 'pq-rf-mod', value: RF.module, invalid: !!E.module, placeholder: 'Chọn phân hệ', options: PQ.modules.map((m) => ({ value: m.id, label: m.name })),
    onChange: (v) => { if (v !== RF.module) { RF.module = v; RF.perms = {}; RF.dirty = true; delete RF.errs.module; } rerender(); } }))}</div>
        <div class="pq-rf-s"><h2>Phân quyền người dùng</h2><p class="pq-note">Phân chia quyền hạn truy cập theo từng phân hệ</p>
          ${RF.module ? `<div class="pq-rf-gs">${groups}</div>` : '<p class="pq-note faint">Bạn cần chọn phân hệ để hiển thị danh sách phân quyền.</p>'}</div></section></div>`;
  }
  function saveRF() {
    const E = {};
    RF.code = RF.code.trim(); RF.name = RF.name.trim();
    if (!RF.code) E.code = 'Bạn cần nhập Mã vai trò';
    else if (db().roles.some((r) => r.id !== RF.id && r.id === RF.code)) E.code = 'Mã vai trò đã tồn tại.';
    if (!RF.name) E.name = 'Bạn cần nhập Tên vai trò';
    if (!RF.module) E.module = 'Bạn cần chọn Phân hệ';
    RF.errs = E;
    if (Object.keys(E).length) { rerender(); return; }
    const p = window.UI.persona(Flow.state.persona) || {};
    const data = { id: RF.code, name: RF.name, module: RF.module, perms: clone(RF.perms), ops: opsFromPerms(RF.module, RF.perms), by: p.name || '' };
    if (RF.id) {
      const r = role(RF.id);
      if (RF.code !== RF.id) db().groups.forEach((g) => { g.roles = g.roles.map((x) => (x === RF.id ? RF.code : x)); });
      Object.assign(r, data);
    } else db().roles.push(Object.assign({ desc: '' }, data));
    save();
    toast(RF.id ? 'Cập nhật vai trò thành công' : 'Tạo vai trò thành công', 'ok');
    RL.sel = RF.code; RF = null;
    location.hash = '#/iam/vai-tro';
  }
  async function leaveRF() {
    if (RF && RF.dirty) {
      const ok = await window.Catalog.confirm({ sev: 'warning', title: 'Bạn có chắc muốn rời khỏi màn hình này?', desc: 'Các thay đổi bạn vừa thực hiện sẽ không được lưu lại.', hl: '', cancel: 'Tiếp tục chỉnh sửa', ok: 'Đóng' });
      if (!ok) return;
    }
    RF = null; location.hash = '#/iam/vai-tro';
  }

  /* ---------- Trang không có quyền, trang đang phát triển ---------- */
  function denied() {
    // Theo: fe/repo-khcn-iam-fe/src/app/components/access-denied (ERROR.ACCESS_DENIED.*)
    return `<div class="pg"><div class="pq-denied">${icon('lock')}<h2>Oops! Có gì đó không đúng</h2><p>Bạn không được phép truy cập vào nội dung này</p></div></div>`;
  }
  const SOON = { 'iam/tong-quan': 'Tổng quan', 'iam/don-vi': 'Quản lý đơn vị', 'iam/nguoi-dung/them-moi': 'Thêm mới người dùng' };
  const soon = (r) => window.Screens.phanHe({ label: SOON[r], ph: 'Người dùng tập trung', product: { name: 'Người dùng tập trung' },
    notes: ['Ngoài phạm vi SRS Phân quyền hệ thống V0.3 — màn hiện có của phân hệ Người dùng tập trung giữ như tài liệu Quản lý người dùng hiện hành.'] }, null);

  /* ---------- Route ---------- */
  function render(r) {
    if (r !== cur) {
      const [, a, b] = r.split('/');
      if (!(a === 'nguoi-dung' && b && UE && UE.id === b)) UE = null;
      if (!(a === 'nhom-quyen' && b && GE && GE.code === decodeURIComponent(b))) GE = null;
      if (!(a === 'vai-tro' && b && RF && (RF.id || 'them-moi') === decodeURIComponent(b))) RF = null;
      cur = r;
    }
    if (SOON[r]) return soon(r);
    if (!isAdmin()) return denied();
    const [, a, b] = r.split('/');
    if (a === 'nhom-quyen') return b ? groupEdit(decodeURIComponent(b)) : groupList();
    if (a === 'vai-tro') return b === 'them-moi' ? roleForm(null) : b ? roleForm(decodeURIComponent(b)) : roleList();
    if (a === 'nguoi-dung' && b) return userEdit(b);
    return userList();
  }
  (window.AppRoutes = window.AppRoutes || []).push({
    id: 'iam', app: 'iam', match: (r) => r === 'iam' || r.startsWith('iam/'),
    active: (r) => (r.startsWith('iam/vai-tro') ? 'iam/vai-tro' : r.startsWith('iam/nguoi-dung') ? 'iam/nguoi-dung' : r.startsWith('iam/nhom-quyen') ? 'iam/nhom-quyen' : r === 'iam' ? 'iam/nguoi-dung' : r),
    render,
  });

  /* ---------- Sự kiện ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('.overlay')) return;
    /* Quản lý người dùng */
    if (t.closest('[data-pq-ul]')) {
      const tg = t.closest('[data-pq-tg]'); if (tg) { const id = tg.dataset.pqTg; if (UL.open.has(id)) UL.open.delete(id); else UL.open.add(id); rerender(); return; }
      const un = t.closest('[data-pq-unit], [data-pq-unit-l]'); if (un) { toggleUnit(un.dataset.pqUnit || un.dataset.pqUnitL); rerender(); return; }
      const tb = t.closest('[data-pq-tab]'); if (tb) { UL.tab = tb.dataset.pqTab; UL.page = 1; rerender(); return; }
      const vw = t.closest('[data-pq-view]'); if (vw) { UL.view = vw.dataset.pqView; rerender(); return; }
      const ud = t.closest('[data-pq-u-del]'); if (ud) { deleteUser(ud.dataset.pqUDel); return; }
      if (t.closest('[data-pager="pq-ul"]')) {
        const b = t.closest('[data-pg]'), s = t.closest('[data-ps]');
        if (b) UL.page = Number(b.dataset.pg); else if (s) { UL.size = Number(s.dataset.ps); UL.page = 1; UL.psOpen = false; } else if (t.closest('[data-ps-open]')) UL.psOpen = !UL.psOpen; else return;
        rerender(); return;
      }
    }
    /* Chỉnh sửa người dùng */
    if (t.closest('[data-pq-ue]') && UE) {
      if (t.closest('[data-pq-ue-cancel]')) { leave(UE.dirty, 'iam/nguoi-dung'); return; }
      if (t.closest('[data-pq-ue-save]')) { saveUE(); return; }
      if (t.closest('[data-pq-line-add]')) { openLine(null); return; }
      const le = t.closest('[data-pq-line-edit]'); if (le) { openLine(Number(le.dataset.pqLineEdit)); return; }
      const ld = t.closest('[data-pq-line-del]');
      if (ld) {
        const i = Number(ld.dataset.pqLineDel);
        window.Catalog.confirm({ sev: 'danger', title: 'Bạn chắc chắn muốn xoá không?', desc: 'Bạn có chắc muốn xóa dòng phạm vi dữ liệu này?', hl: '', cancel: 'Hủy', ok: 'Xoá' })
          .then((ok) => { if (ok && UE) { UE.scopes.splice(i, 1); UE.dirty = true; rerender(); } });
        return;
      }
    }
    /* Danh sách vai trò */
    if (t.closest('[data-pq-rl]')) {
      const sl = t.closest('[data-pq-rl-sel]'); if (sl) { RL.sel = RL.sel === sl.dataset.pqRlSel ? null : sl.dataset.pqRlSel; rerender(); return; }
      if (t.closest('[data-pq-rl-close]')) { RL.sel = null; rerender(); return; }
      if (t.closest('[data-pq-rl-del]')) { const r = role(RL.sel); if (r) deleteRole(r); return; }
      if (t.closest('[data-pq-rl-adv]')) { RL.adv = !RL.adv; RL.d = clone(RL.f); RL.page = 1; rerender(); return; }
      if (t.closest('[data-pq-rl-reset]')) { RL.d = { code: '', name: '', module: null }; RL.f = clone(RL.d); RL.page = 1; rerender(); return; }
      if (t.closest('[data-pager="pq-rl"]')) {
        const b = t.closest('[data-pg]'), s = t.closest('[data-ps]');
        if (b) RL.page = Number(b.dataset.pg); else if (s) { RL.size = Number(s.dataset.ps); RL.page = 1; RL.psOpen = false; } else if (t.closest('[data-ps-open]')) RL.psOpen = !RL.psOpen; else return;
        rerender(); return;
      }
    }
    /* Thêm mới / Chỉnh sửa vai trò */
    if (t.closest('[data-pq-rf]') && RF) {
      if (t.closest('[data-pq-rf-cancel]')) { leaveRF(); return; }
      if (t.closest('[data-pq-rf-save]')) { saveRF(); return; }
      const al = t.closest('[data-pq-rf-all]');
      if (al) { const res = al.dataset.pqRfAll, all = permList(RF.module).every((p) => (RF.perms[res] || []).includes(p)); RF.perms[res] = all ? [] : permList(RF.module).slice(); RF.dirty = true; rerender(); return; }
      const pp = t.closest('[data-pq-rf-p]');
      if (pp) { e.preventDefault(); const [res, p] = pp.dataset.pqRfP.split('|'), on = RF.perms[res] || []; RF.perms[res] = on.includes(p) ? on.filter((x) => x !== p) : on.concat(p); RF.dirty = true; rerender(); return; }
    }
    /* Danh sách nhóm quyền */
    if (t.closest('[data-pq-gl]')) {
      if (t.closest('[data-pq-g-add]')) { addGroup(); return; }
      if (t.closest('[data-pager="pq-gl"]')) {
        const b = t.closest('[data-pg]'), s = t.closest('[data-ps]');
        if (b) GL.page = Number(b.dataset.pg); else if (s) { GL.size = Number(s.dataset.ps); GL.page = 1; GL.psOpen = false; } else if (t.closest('[data-ps-open]')) GL.psOpen = !GL.psOpen; else return;
        rerender(); return;
      }
    }
    /* Chỉnh sửa nhóm quyền */
    if (t.closest('[data-pq-ge]') && GE) {
      if (t.closest('[data-pq-ge-cancel]')) { leave(GE.dirty, 'iam/nhom-quyen'); return; }
      if (t.closest('[data-pq-ge-save]')) { saveGE(); return; }
      if (t.closest('[data-pq-ge-act]')) { GE.active = !GE.active; GE.dirty = true; rerender(); return; }
      const mt = t.closest('[data-pq-mtab]'); if (mt) { GE.tab = mt.dataset.pqMtab; rerender(); return; }
      const ro = t.closest('[data-pq-role]'); if (ro) { const id = ro.dataset.pqRole; GE.roles = GE.roles.includes(id) ? GE.roles.filter((x) => x !== id) : GE.roles.concat(id); GE.dirty = true; rerender(); return; }
      if (t.closest('[data-pq-assign]')) { assignDlg(); return; }
      const ua = t.closest('[data-pq-unassign]');
      if (ua) {
        const u = user(ua.dataset.pqUnassign);
        window.Catalog.confirm({ sev: 'danger', title: 'Bạn chắc chắn muốn bỏ người dùng khỏi nhóm?', desc: `Bỏ ${u.name} khỏi nhóm quyền ${GE.name}?`, hl: u.name, cancel: 'Hủy', ok: 'Đồng ý' })
          .then((ok) => { if (ok && GE) { GE.members = GE.members.filter((x) => x !== u.id); GE.dirty = true; rerender(); } });
      }
    }
  });
  /* Ô nhập: ghi vào nháp, không vẽ lại (giữ con trỏ); Enter ở ô tìm kiếm thì lọc (BR-TKC-05-01). */
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.pqF && UE) { UE.f[t.dataset.pqF] = t.value; UE.dirty = true; return; }
    if (t.dataset.pqGeF && GE) { GE[t.dataset.pqGeF] = t.value; GE.dirty = true; }
    if (t.dataset.pqRlD) RL.d[t.dataset.pqRlD] = t.value;
    if (t.dataset.pqRfF && RF) {
      if (t.dataset.pqRfF === 'code') { const v = t.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''); if (v !== t.value) { const c = Math.min(t.selectionStart, v.length); t.value = v; t.setSelectionRange(c, c); } }
      RF[t.dataset.pqRfF] = t.value; RF.dirty = true;
    }
  });
  document.addEventListener('submit', (e) => {
    if (!e.target.closest('[data-pq-rl-form]')) return;
    e.preventDefault(); RL.f = clone(RL.d); RL.page = 1; RL.sel = null; rerender();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'pq-kw') { UL.kw = e.target.value; UL.page = 1; rerender(); }
    if (e.target.id === 'pq-gkw') { GL.kw = e.target.value; GL.page = 1; rerender(); }
    if (e.target.id === 'pq-rkw') { RL.kw = e.target.value; RL.page = 1; RL.sel = null; rerender(); }
  });
  /* Bấm phím cách / Enter trên ô chọn tự vẽ (pq-cb) như bấm chuột. */
  document.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && e.target.classList && e.target.classList.contains('pq-cb')) { e.preventDefault(); e.target.click(); }
  });

  /* ---------- CSS riêng của phân hệ (số đo theo mockup 26/11 và vht-* của @khcn-core/ui) ---------- */
  const css = document.createElement('style');
  css.id = 'pq-css';
  css.textContent = `
.pq-ul { display: grid; grid-template-columns: minmax(260px, 1fr) 3fr; gap: 20px; align-items: start; }
.pq-tree-c h2 { margin: 0; } .pq-tree, .pq-tree ul { list-style: none; margin: 0; padding: 0; }
.pq-tn { display: flex; align-items: center; gap: 6px; min-height: 36px; }
.pq-tg { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; padding: 0; border: 0; background: none; color: #5D5E61; cursor: pointer; transform: rotate(-90deg); transition: transform .15s; }
.pq-tg.open { transform: none; } .pq-tg svg { width: 14px; height: 14px; } .pq-tg-sp { width: 20px; }
.pq-tn-l { padding: 6px 0; font-size: 14px; line-height: 20px; color: #1A1C1E; cursor: pointer; }
.pq-cb { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; flex-shrink: 0; border: 1px solid #CFD4DC; border-radius: 4px; background: #fff; cursor: pointer; }
.pq-cb.on, .pq-cb.part { border-color: #EE0033; background: #EE0033; } .pq-cb.dis { opacity: .55; cursor: not-allowed; }
.pq-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.pq-view { display: inline-flex; gap: 4px; } .pq-view button { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border: 0; border-radius: 10px; background: transparent; color: #5D5E61; cursor: pointer; }
.pq-view button.on { background: #EE0033; color: #fff; } .pq-view svg { width: 20px; height: 20px; }
.pq-tabs, .pq-mtabs { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 4px; border-radius: 12px; background: #F2F3F5; align-self: flex-start; }
.pq-tabs .l { padding: 0 8px 0 4px; font-size: 14px; color: #45474A; }
.pq-tab { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 12px; border: 0; border-radius: 10px; background: transparent; font: inherit; font-size: 14px; color: #45474A; cursor: pointer; }
.pq-tab .n { min-width: 22px; padding: 0 6px; border-radius: 6px; background: #E4E5E8; font-size: 12px; line-height: 20px; text-align: center; }
.pq-tab.on { background: #fff; color: #EE0033; font-weight: 500; box-shadow: 0 1px 3px rgba(16,24,40,.1); } .pq-tab.on .n { background: #FDE7EB; color: #EE0033; }
.pq-who { display: inline-flex; align-items: center; gap: 10px; }
.pq-ava { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; flex-shrink: 0; border-radius: 99px; color: #fff; font-size: 13px; font-weight: 600; }
.pq-ava.sm { width: 28px; height: 28px; font-size: 12px; }
.pq-type { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 6px; font-size: 12px; font-weight: 500; }
.pq-type.sso { background: #EEF4FF; color: #1D4ED8; } .pq-type.local { background: #FEF3E2; color: #B45309; }
.pq-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.pq-gtag, .pq-op, .pq-chip-s { display: inline-flex; align-items: center; height: 24px; padding: 0 8px; border-radius: 6px; background: #F2F3F5; color: #1A1C1E; font-size: 12px; white-space: nowrap; }
.pq-op[data-pq-op-tip] { cursor: help; }
.pq-gtag.off { color: #909094; text-decoration: line-through; }
.pq-chip { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 6px 0 10px; border: 1px solid #DCDEE0; border-radius: 8px; background: #fff; font-size: 13px; }
.pq-chip button { display: inline-flex; width: 16px; height: 16px; padding: 0; border: 0; background: none; color: #5D5E61; cursor: pointer; } .pq-chip svg { width: 12px; height: 12px; }
.pq-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
.pq-card { display: flex; flex-direction: column; gap: 12px; padding: 16px; border: 1px solid #E2E2E5; border-radius: 12px; }
.pq-card .t { display: flex; align-items: center; gap: 10px; } .pq-card .t > div { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.pq-card .t span { font-size: 12px; color: #76777A; overflow: hidden; text-overflow: ellipsis; }
.pq-card .kv { display: grid; grid-template-columns: 110px 1fr; gap: 6px 8px; font-size: 13px; } .pq-card .kv > span { color: #76777A; }
.pq-note { margin: 0; font-size: 14px; line-height: 20px; color: #5D5E61; } .pq-h2 { margin: 0 0 4px; font-size: 16px; font-weight: 600; }
.pq-ro { display: flex; align-items: center; gap: 8px; height: 36px; } .pq-w { max-width: 760px; }
.pq-uinfo { display: flex; gap: 16px; align-items: flex-start; margin-top: 12px; } .pq-uinfo > .grid3 { flex: 1; min-width: 0; }
.pq-ava-lg { flex-shrink: 0; width: 120px; height: 120px; border-radius: 999px; background: #FFE5EA; color: #EE0033; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 600; }
.pq-cellu b { font-weight: 500; } .pq-cellu b.off { color: #909094; }
.pq-sub-tag { display: inline-flex; margin-top: 4px; padding: 0 6px; border-radius: 6px; background: #EEF4FF; color: #1D4ED8; font-size: 12px; line-height: 20px; }
.pq-st td { vertical-align: top; padding-top: 12px; padding-bottom: 12px; }
.pq-sw { display: flex; align-items: center; gap: 10px; height: 36px; } .pq-sw label { font-size: 14px; color: #1A1C1E; }
.pq-info { padding: 12px 16px; border: 1px solid #BFD4FE; border-radius: 12px; background: #EFF5FF; color: #1E40AF; font-size: 14px; line-height: 21px; }
.pq-denied { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 420px; color: #5E5E5E; text-align: center; }
.pq-denied svg { width: 56px; height: 56px; color: #C6C6C9; } .pq-denied h2 { margin: 8px 0 0; font-size: 20px; color: #2D3036; } .pq-denied p { margin: 0; font-size: 18px; }
.pq-more-n { display: inline-flex; padding: 0 6px; border-radius: 6px; background: #F2F3F5; font-size: 12px; }
tr.pq-sel td { background: #FFF1F3; }
.vmodal.pq-dlg { width: min(640px, 100%); }
.pq-kcs { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.pq-kc { display: flex; align-items: flex-start; gap: 10px; padding: 12px 14px; border: 1px solid #D1D3D8; border-radius: 12px; background: #fff; font: inherit; text-align: left; cursor: pointer; }
.pq-kc > span:last-child { display: flex; flex-direction: column; gap: 2px; } .pq-kc b { font-size: 15px; font-weight: 600; color: #1A1C1E; } .pq-kc span span { font-size: 13px; color: #76777A; }
.pq-kc .rb { box-sizing: border-box; width: 18px; height: 18px; margin-top: 2px; flex-shrink: 0; border: 1px solid #CFD4DC; border-radius: 99px; display: inline-flex; align-items: center; justify-content: center; }
.pq-kc.on { border-color: #EE0033; background: #FFF1F3; } .pq-kc.on .rb { border-color: #EE0033; } .pq-kc.on .rb::after { content: ''; width: 9px; height: 9px; border-radius: 99px; background: #EE0033; }
button.vradio-opt { padding: 0; border: 0; background: none; font: inherit; text-align: left; }
.pq-objs { display: flex; flex-direction: column; gap: 10px; } .pq-obj .hint { margin: 2px 0 0 24px; font-size: 13px; color: #76777A; } .pq-obj .pq-dt { margin: 8px 0 0 24px; }
.pq-dt .msg.err, .pq-pp .msg.err { color: #EE0033; } .pq-pp .msg { margin: 0; font-size: 12px; line-height: 18px; color: #5D5E61; }
.pq-up { border: 1px solid #C6C6C9; border-radius: 12px; background: #fff; } .pq-up.invalid { border-color: #EE0033; }
.pq-up-h { display: flex; align-items: center; gap: 8px; min-height: 36px; padding: 4px 8px; cursor: pointer; } .pq-up-h .pq-tags { flex: 1; }
.pq-up-c { display: inline-flex; color: #5D5E61; transition: transform .15s; } .pq-up-c.open { transform: rotate(180deg); } .pq-up-c svg { width: 16px; height: 16px; }
.pq-up-t { max-height: 260px; overflow: auto; padding: 4px 8px 8px; border-top: 1px solid #E2E2E5; }
.pq-opt.dis { color: #A0A1A5; cursor: not-allowed; } .pq-opt.warn > span:last-child { color: #B45309; font-weight: 600; }
.pq-ops-off .pq-warn { margin-bottom: 10px; } .pq-warn + .msg, .pq-ops + .pq-warn { margin-top: 8px; }
.pq-warn { padding: 10px 14px; border: 1px solid #FCD34D; border-radius: 12px; background: #FFFBEB; color: #92400E; font-size: 13px; line-height: 20px; }
.pq-objcfg { display: flex; flex-direction: column; gap: 12px; margin: 8px 0 4px 26px; padding: 12px; border-left: 2px solid #FDB4C0; border-radius: 0 10px 10px 0; background: #FFF8F9; }
.pq-obj .pq-opt { font-weight: 500; } .pq-cello + .pq-cello { margin-top: 6px; } .pq-cellu > div + div { margin-top: 4px; }
.pq-ops { display: flex; flex-wrap: wrap; gap: 8px 20px; }
.pq-opt { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; cursor: pointer; } .pq-opt.lock { cursor: not-allowed; }
.pq-foot { margin: 0; font-size: 13px; color: #76777A; }
.pq-pp { display: flex; flex-direction: column; gap: 10px; padding: 12px; border: 1px solid #E2E2E5; border-radius: 12px; background: #FAFAFB; }
.pq-list { display: flex; flex-direction: column; max-height: 300px; overflow: auto; border: 1px solid #E2E2E5; border-radius: 10px; background: #fff; } .pq-list.tall { max-height: 380px; }
.pq-pall { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: #F2F3F5; font-size: 14px; cursor: pointer; } .pq-pall .r { margin-left: auto; color: #EE0033; font-weight: 500; }
.pq-prow, .pq-rec { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-top: 1px solid #F0F1F2; cursor: pointer; }
.pq-prow.on, .pq-rec.on { background: #FFF1F3; } .pq-prow .m { flex: 1; min-width: 0; display: flex; flex-direction: column; } .pq-prow .m span { font-size: 12px; color: #76777A; }
.pq-rec { align-items: flex-start; } .pq-rec .faint { font-size: 12px; }
.pq-kind { display: inline-flex; padding: 0 6px; border-radius: 6px; background: #F2F3F5; font-size: 12px; line-height: 20px; color: #45474A; }
.pq-more { padding: 10px; border: 0; border-top: 1px solid #F0F1F2; background: #fff; color: #EE0033; font: inherit; font-weight: 500; cursor: pointer; }
.pq-empty { padding: 16px; text-align: center; color: #76777A; font-size: 14px; }
.pq-picked { display: flex; flex-direction: column; gap: 8px; font-size: 14px; }
.vsearch.bad { border-color: #EE0033; }
.pq-rl { display: grid; grid-template-columns: 1fr; gap: 12px; align-items: start; } .pq-rl.open { grid-template-columns: 3fr 2fr; }
.pq-rl-tools { display: flex; justify-content: flex-end; gap: 12px; }
.pq-rd { padding: 0; gap: 0; } .pq-rd-h { display: flex; justify-content: space-between; gap: 12px; padding: 16px; border-bottom: 1px solid #E6E8EC; }
.pq-rd-h h2 { margin: 0; font-size: 16px; font-weight: 600; color: #22262F; } .pq-rd-h p { margin: 4px 0 0; font-size: 12px; color: #4B5563; }
.pq-rd-b { display: flex; flex-direction: column; gap: 12px; padding: 16px; } .pq-rd-b h3 { margin: 4px 0 0; font-size: 14px; font-weight: 600; color: #22262F; }
.pq-rd-g { overflow: hidden; border: 1px solid #E1E4EA; border-radius: 12px; } .pq-rd-g header { padding: 8px 16px; background: #F5F5F8; font-size: 14px; font-weight: 600; color: #22262F; }
.pq-rd-p { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; padding: 16px; font-size: 14px; color: #303541; }
.pq-rd-p div { display: flex; align-items: center; gap: 8px; } .pq-rd-p .ok span { color: #008A4B; } .pq-rd-p .no span { color: #FF3045; }
.pq-rd-f { display: flex; justify-content: space-between; padding: 12px 16px; border-top: 1px solid #E6E8EC; }
.pq-rf-s { display: flex; flex-direction: column; gap: 4px; padding: 16px; border-radius: 12px; background: #FCFCFD; } .pq-rf-s h2 { margin: 0; font-size: 16px; font-weight: 600; }
.pq-rf-gs { display: flex; flex-direction: column; gap: 16px; margin-top: 12px; }
.pq-rf-g { overflow: hidden; border: 1px solid #E1E4EA; border-radius: 12px; background: #fff; }
.pq-rf-g header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 16px; } .pq-rf-g h3 { margin: 0; font-size: 14px; font-weight: 600; color: #22262F; }
.pq-rf-g .pq-sw { height: auto; font-size: 14px; color: #344054; }
.pq-rf-p { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px 24px; padding: 16px; background: #F4F4F7; }
.pq-rd-gl { display: flex; flex-direction: column; gap: 8px; } .pq-rd-gl > div { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 14px; }
@media (max-width: 1100px) { .pq-ul { grid-template-columns: 1fr; } }
`;
  document.head.appendChild(css);

  window.PhanQuyen = { reset, db };
})();
