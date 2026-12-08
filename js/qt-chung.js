/* Phân hệ Quản trị quy trình dùng chung toàn VHT (khung qt) — 08/12/2026, người dùng chọn "chuyển hẳn" như Quản lý thông báo.
   Thiết kế: docs/quy-trinh-chung/thiet-ke-service-quy-trinh.md (cds-vht). Màn cũ dời vào khung: SCR-41/42 Quy trình, SCR-43…47 Ma trận hành động,
   SCR-48 Giám sát tiến trình (quy-trinh.js, ma-tran.js). Màn mới: SCR-QT-01/02 Danh mục nghiệp vụ, SCR-QT-03 Thử chọn quy trình, SCR-QT-04 Phân hệ đăng ký.
   Route #/qt/…; route cũ #/quy-trinh, #/ma-tran, #/giam-sat-tien-trinh chuyển sang đây. Dữ liệu mẫu: D.qtApps, D.qtSeed (data-quan-tri.js). */
(function () {
  const D = window.D, S = window.Screens, Flow = window.Flow;
  const { esc, icon, vSelect, badge, toast, vModal } = window.UI;
  const rerender = () => window.App.render();
  const head = (o) => S.head(o);
  const K = () => window.Thau.kit;
  const can = (code) => D.can(Flow.state.persona, code);
  const DESIGN = 'Thiết kế service Quản trị quy trình dùng chung (docs/quy-trinh-chung/thiet-ke-service-quy-trinh.md của cds-vht, 08/12/2026)';
  /* Ngày của dữ liệu mẫu — mặc định cho Ngày gọi ở Thử chọn quy trình và ngày ghi lịch sử. */
  const TODAY = '08/12/2026';
  const APP = (c) => (D.qtApps[c] || {}).name || c;
  const WF = () => window.QuyTrinh.WORKFLOWS;
  const dk = (s) => { const [d, m, y] = String(s || '').split(/[/ ]/); return y ? `${y}${m}${d}` : ''; };
  const ST = { ACTIVE: ['Đang sử dụng', 'success'], INACTIVE: ['Ngừng sử dụng', 'default'] };
  const TYPES = { enum: 'Danh mục', number: 'Số', text: 'Chữ' };
  const deep = (x) => JSON.parse(JSON.stringify(x));
  const me = () => (window.UI.persona(Flow.state.persona) || {}).name || 'Người dùng';

  /* ---------- Trạng thái ---------- */
  let B = [], LOGS = [], seq = 0;
  function load() {
    B = deep(D.qtSeed.businesses).map((b, i) => Object.assign(b, { id: String(i + 1),
      history: [{ at: b.updated, by: 'Quản trị hệ thống', text: 'Khai báo nghiệp vụ và quy tắc chọn quy trình.' }] }));
    seq = B.length;
    LOGS = D.qtSeed.calls.map(([at, app, code, ctx, caller]) => logOf(resolve(app, code, ctx, at.slice(0, 10)), { at, app, code, ctx, caller }));
  }
  const bOf = (id) => B.find((b) => b.id === id);
  const bByCode = (app, code) => B.find((b) => b.app === app && b.code === code);

  /* ---------- Điều kiện FEEL (tập con: so sánh, and / or / not, ngoặc, chuỗi, số, true / false) ----------
     Thật: service tính bằng thư viện FEEL của Camunda (feel-scala); khi lưu kiểm cú pháp và chỉ cho dùng biến đã khai. */
  function tokens(src) {
    const out = [], re = /\s*(?:("(?:[^"\\]|\\.)*")|(\d+(?:\.\d+)?)|(<=|>=|!=|=|<|>|\(|\))|([A-Za-z_][A-Za-z0-9_]*))/y;
    let i = 0;
    const s = String(src || '');
    while (i < s.length) {
      if (/^\s*$/.test(s.slice(i))) break;
      re.lastIndex = i;
      const m = re.exec(s);
      if (!m) throw new Error(`Không đọc được biểu thức ở vị trí ${i + 1}`);
      i = re.lastIndex;
      if (m[1]) out.push({ t: 'str', v: JSON.parse(m[1]) });
      else if (m[2]) out.push({ t: 'num', v: Number(m[2]) });
      else if (m[3]) out.push({ t: 'op', v: m[3] });
      else if (['and', 'or', 'not'].includes(m[4])) out.push({ t: 'kw', v: m[4] });
      else if (m[4] === 'true' || m[4] === 'false') out.push({ t: 'bool', v: m[4] === 'true' });
      else out.push({ t: 'id', v: m[4] });
    }
    return out;
  }
  /* Phân tích thành cây; trả { ast, vars } hoặc ném lỗi. */
  function parse(src) {
    const t = tokens(src);
    let p = 0;
    const vars = new Set(), lits = [];
    const peek = () => t[p], eat = () => t[p++];
    const need = (ok, msg) => { if (!ok) throw new Error(msg); };
    function primary() {
      const x = eat();
      need(x, 'Biểu thức chưa hoàn chỉnh');
      if (x.t === 'op' && x.v === '(') { const e = orE(); const c = eat(); need(c && c.v === ')', 'Thiếu dấu ")"'); return e; }
      if (x.t === 'kw' && x.v === 'not') { const c = eat(); need(c && c.v === '(', 'Sau "not" cần "("'); const e = orE(); const d = eat(); need(d && d.v === ')', 'Thiếu dấu ")"'); return { k: 'not', e }; }
      if (x.t === 'id') { vars.add(x.v); return { k: 'var', v: x.v }; }
      if (x.t === 'str' || x.t === 'num' || x.t === 'bool') return { k: 'lit', v: x.v };
      throw new Error(`Không hiểu "${x.v}"`);
    }
    function cmp() {
      const a = primary(), o = peek();
      if (o && o.t === 'op' && ['=', '!=', '<', '<=', '>', '>='].includes(o.v)) {
        eat();
        const b = primary();
        if (a.k === 'var' && b.k === 'lit') lits.push([a.v, b.v]);
        return { k: 'cmp', o: o.v, a, b };
      }
      return a;
    }
    function andE() { let e = cmp(); while (peek() && peek().v === 'and') { eat(); e = { k: 'and', a: e, b: cmp() }; } return e; }
    function orE() { let e = andE(); while (peek() && peek().v === 'or') { eat(); e = { k: 'or', a: e, b: andE() }; } return e; }
    const ast = orE();
    need(p === t.length, `Thừa "${(t[p] || {}).v}"`);
    return { ast, vars: [...vars], lits };
  }
  function evalAst(n, ctx) {
    switch (n.k) {
      case 'lit': return n.v;
      case 'var': return ctx[n.v];
      case 'not': return !evalAst(n.e, ctx);
      case 'and': return !!evalAst(n.a, ctx) && !!evalAst(n.b, ctx);
      case 'or': return !!evalAst(n.a, ctx) || !!evalAst(n.b, ctx);
      default: {
        const a = evalAst(n.a, ctx), b = evalAst(n.b, ctx);
        return { '=': a === b, '!=': a !== b, '<': a < b, '<=': a <= b, '>': a > b, '>=': a >= b }[n.o];
      }
    }
  }
  /* Kiểm điều kiện khi lưu: cú pháp, biến đã khai, giá trị so sánh có trong danh mục của biến. Trả câu lỗi hoặc ''. */
  function checkCond(cond, ctx) {
    if (!cond.trim()) return '';
    let r;
    try { r = parse(cond); } catch (e) { return e.message; }
    const bad = r.vars.filter((v) => !ctx.some((c) => c.name === v));
    if (bad.length) return `Biến ${bad.join(', ')} chưa khai trong Biến ngữ cảnh`;
    for (const [v, lit] of r.lits) {
      const c = ctx.find((x) => x.name === v);
      if (c.type === 'enum' && !c.values.some(([code]) => code === lit)) return `Giá trị "${lit}" không có trong danh mục của biến ${v}`;
      if (c.type === 'number' && typeof lit !== 'number') return `Biến ${v} là số, không so với chữ`;
    }
    return '';
  }

  /* ---------- Bộ chọn quy trình (API POST /resolve — thiết kế §6) ---------- */
  const ERR = {
    BUSINESS_NOT_AVAILABLE: ['409', 'Nghiệp vụ không tồn tại hoặc đã ngừng sử dụng'],
    CONTEXT_INVALID: ['400', 'Biến ngữ cảnh thiếu hoặc sai giá trị'],
    NO_RULE: ['409', 'Không có quy tắc nào áp dụng được'],
    PROCESS_NOT_DEPLOYED: ['409', 'Quy trình của quy tắc chưa deploy, đã dừng hoạt động hoặc khác tenant của phân hệ'],
  };
  const versionFor = (w, pin, at) => {
    if (!w) return null;
    if (pin) return w.versions.find((v) => v.version === Number(pin) && v.status === 'ACTIVE') || null;
    const on = w.versions.filter((v) => v.status === 'ACTIVE' && dk(v.at) <= dk(at));
    return on.length ? on.reduce((a, b) => (b.version > a.version ? b : a)) : null;
  };
  function resolve(app, code, ctx, at) {
    const b = bByCode(app, code);
    const fail = (c, detail, trace) => ({ ok: false, err: c, detail, trace: trace || [], b });
    if (!b || b.status !== 'ACTIVE') return fail('BUSINESS_NOT_AVAILABLE', b ? `Nghiệp vụ ${code} đang Ngừng sử dụng.` : `Phân hệ ${app} không có nghiệp vụ ${code}.`);
    for (const c of b.ctx) {
      const v = ctx[c.name];
      if (v === undefined || v === null || v === '') return fail('CONTEXT_INVALID', `Thiếu biến ${c.name} (${c.label}).`);
      if (c.type === 'enum' && !c.values.some(([x]) => x === v)) return fail('CONTEXT_INVALID', `Biến ${c.name} = "${v}" không có trong danh mục.`);
    }
    const ordered = b.rules.map((r, i) => Object.assign({ i }, r)).sort((x, y) => (x.cond ? 0 : 1) - (y.cond ? 0 : 1) || x.prio - y.prio);
    const trace = [];
    let hit = null;
    for (const r of ordered) {
      let res;
      if (hit) res = 'Không xét';
      else if (!r.on) res = 'Ngừng dùng';
      else if (dk(r.from) > dk(at)) res = 'Chưa hiệu lực';
      else if (!r.cond) res = 'Khớp (mặc định)';
      else res = evalAst(parse(r.cond).ast, ctx) ? 'Khớp' : 'Không khớp';
      if (!hit && /^Khớp/.test(res)) hit = r;
      trace.push({ r, res });
    }
    if (!hit) return fail('NO_RULE', 'Không quy tắc nào khớp và không có quy tắc mặc định đang dùng.', trace);
    const w = WF().find((x) => x.code === hit.proc && x.app === app);
    const v = versionFor(w, hit.pin, at);
    if (!v) return fail('PROCESS_NOT_DEPLOYED', `Quy trình ${hit.proc}${hit.pin ? ' phiên bản ' + hit.pin : ''} không dùng được tại ngày ${at}.`, trace);
    return { ok: true, b, rule: hit, w, v, trace, tenant: D.qtApps[app].tenant };
  }
  function logOf(res, o) {
    return Object.assign({ ok: res.ok, err: res.err, proc: res.ok ? res.w.code : (res.rule || {}).proc || '', version: res.ok ? res.v.version : null,
      ruleText: res.ok ? (res.rule.cond || 'Mặc định') : '' }, o);
  }

  /* ---------- SCR-QT-01 Danh mục nghiệp vụ ---------- */
  const procLabel = (code, app) => { const w = WF().find((x) => x.code === code && x.app === app); return w ? `${w.code} - ${w.name}` : code; };
  const defaultRule = (b) => b.rules.find((r) => !r.cond && r.on) || b.rules.find((r) => !r.cond);
  function list() {
    // Theo: fe/repo-khcn-bpmn-fe/src/app/features/business-management/business-management-list (danh sách + lọc Phân hệ, Trạng thái, từ khoá) — bố cục kit danh sách chung
    const k = K();
    return k.listPage({
      id: 'qtb', title: 'Danh mục nghiệp vụ', ph: 'Tìm kiếm theo mã, tên nghiệp vụ',
      right: can('QT02') ? `<button class="vbtn primary" data-go="qt/nghiep-vu/create">${icon('add')} Thêm mới</button>` : '',
      rows: () => B, kwText: (b) => `${b.code} ${b.name}`,
      empty: () => ({ app: null, code: '', name: '', proc: '', st: null }),
      match: (b, f) => (!f.app || b.app === f.app) && k.has(f.code, b.code) && k.has(f.name, b.name) && (!f.st || b.status === f.st)
        && (!f.proc || b.rules.some((r) => k.has(f.proc, procLabel(r.proc, b.app)))),
      adv: (txt, sel) => `${sel('app', 'Phân hệ', { searchable: false, placeholder: 'Tất cả', options: Object.keys(D.qtApps).map((c) => ({ value: c, label: APP(c) })) })}
        ${txt('code', 'Mã nghiệp vụ')}${txt('name', 'Tên nghiệp vụ')}${txt('proc', 'Quy trình')}
        ${sel('st', 'Trạng thái', { searchable: false, placeholder: 'Tất cả', options: Object.entries(ST).map(([value, [label]]) => ({ value, label })) })}`,
      cols: [['Thao tác', 80, 'c'], ['Phân hệ', 190], ['Mã nghiệp vụ', 130], ['Tên nghiệp vụ', 320], ['Nghiệp vụ gốc', 130], ['Quy trình mặc định', 300], ['Số quy tắc', 100, 'c'],
        ['Hồ sơ đã dùng', 120, 'c'], ['Trạng thái', 140, 'c'], ['Cập nhật', 110]],
      href: (b) => 'qt/nghiep-vu/' + b.id,
      cell: (b) => { const d = defaultRule(b);
        return `<td class="c">${can('QT02') ? `<button type="button" class="cat-ic" data-go="qt/nghiep-vu/${b.id}/edit" aria-label="Chỉnh sửa">${icon('edit')}</button>` : '-'}</td>
        <td>${k.clamp(APP(b.app))}</td><td>${esc(b.code)}</td><td>${k.clamp(b.name)}</td><td>${b.parent ? esc(b.parent) : k.dash}</td>
        <td>${d ? k.clamp(procLabel(d.proc, b.app) + (d.pin ? ` (ghim v${d.pin})` : '')) : '<span class="faint">Chưa có quy tắc mặc định</span>'}</td>
        <td class="c">${b.rules.length}</td><td class="c">${b.used}</td><td class="c">${badge(...ST[b.status])}</td><td class="num">${esc(b.updated)}</td>`; },
      info: {
        scr: 'SCR-QT-01', name: 'Danh mục nghiệp vụ', uc: 'Thiết kế service Quản trị quy trình §3, §5; thay màn Quản lý nghiệp vụ của KHCN (repo-khcn-bpmn-fe business-management)',
        q: ['P-QT-04', 'P-QT-05', 'P-QT-06', 'P-QT-07'],
        notes: [
          `<b>Nghiệp vụ là định danh ổn định mà code phân hệ gọi đích danh</b>: resolve(phân hệ, mã nghiệp vụ, ngữ cảnh) → quy trình. Khoá (phân hệ, mã nghiệp vụ) duy nhất; cùng mã ở hai phân hệ là hai nghiệp vụ. ${DESIGN}.`,
          'Thay hai cơ chế đang có: KHCN tra wf_business theo cột cố định (cấp nhiệm vụ, loại hồ sơ, loại điều chỉnh) — mã nghiệp vụ chỉ là nhãn, lệch được với các cột (dev 08/12: 6/7 dòng lệch); ĐTMS cố định trong cấu hình be/dtms (proposal.process-id = dtms-ms01, adjust-process-id = dtms-ms02, investment.policy-process-id, approval-process-id).',
          'Danh mục do quản trị tự thêm / sửa / ngừng trên màn — không còn seed Liquibase (md_business_code). Nghiệp vụ đã có hồ sơ dùng (Hồ sơ đã dùng > 0) không xóa được, chỉ Ngừng sử dụng.',
          '<b>Quy trình mặc định</b> = quy trình của quy tắc không điều kiện. Cột Số quy tắc &gt; 1 khi nghiệp vụ có điều kiện khởi chạy (ví dụ RD02.01 thí điểm cho Khối 1).',
          'KHCN: mỗi mã RD một nghiệp vụ (P-QT-06), RD08 tách 3 mã (P-QT-07). ĐTMS: MS01, MS02 (gốc MS01), KĐT, KHLCNT, LCNT; Điều chỉnh chủ trương KĐT (T113) đang Ngừng sử dụng chờ BPMN.',
          'Cột / lọc Phân hệ: GIẢ LẬP P-QT-05 người có quyền thấy mọi phân hệ. Quyền: GIẢ LẬP P-QT-04 (QT00 / QT01 xem, QT02 thêm / sửa).',
        ],
        src: 'Màn mới (source chưa có) — khuôn business-management-list của repo-khcn-bpmn-fe; API GET /api/v1/businesses?subsystem=',
      },
    });
  }

  /* ---------- SCR-QT-02 Chi tiết / Thêm mới / Chỉnh sửa nghiệp vụ ---------- */
  const F = { mode: 'view', id: null, v: null, err: {}, snap: '' };
  const blank = () => ({ app: 'DTMS', code: '', name: '', parent: '', desc: '', calledBy: '', status: 'ACTIVE', ctx: [], rules: [{ prio: 99, cond: '', proc: '', pin: null, from: TODAY, on: true }], used: 0 });
  function enterForm(mode, id) {
    const b = id ? bOf(id) : null;
    F.mode = mode; F.id = id || null; F.err = {};
    F.v = mode === 'create' ? blank() : b ? deep(b) : null;
    F.snap = JSON.stringify(F.v);
  }
  const infoDetail = (title) => ({
    scr: 'SCR-QT-02', name: title, uc: 'Thiết kế service Quản trị quy trình §5 (qt_business, qt_business_rule), §6, §7', q: ['P-QT-08', 'P-QT-09', 'P-QT-04'],
    notes: [
      '<b>Biến ngữ cảnh</b>: giá trị phân hệ gửi kèm khi gọi chọn quy trình — chỉ dùng biến có sẵn lúc tạo hồ sơ và không đổi trong lúc chạy (ví dụ Khối chủ trì). Service chung không đọc CSDL nghiệp vụ. Biến Danh mục khai giá trị cho phép; gửi giá trị ngoài danh mục → lỗi 400, không đoán.',
      '<b>Quy tắc chọn quy trình</b>: xét theo Ưu tiên (nhỏ trước), bỏ quy tắc Ngừng dùng / chưa tới Hiệu lực từ, lấy quy tắc đầu tiên có Điều kiện đúng; không có thì lấy quy tắc <b>mặc định</b> (điều kiện để trống). Điều kiện viết bằng FEEL như cổng BPMN (ví dụ <code>khoi = "KHOI_1"</code>, <code>giaTri &gt;= 160 and loai != "A"</code>).',
      '<b>Không đưa lên đây</b> điều kiện chỉ biết khi hồ sơ đang chạy hoặc đổi được giữa chừng (giá trị sau điều chỉnh MS02, nhóm KĐT do DMN bước 13): đó là cổng / DMN trong BPMN (thiết kế N2).',
      '<b>Phiên bản</b>: Mới nhất = phiên bản mới nhất đã deploy tại ngày gọi; Ghim = đúng phiên bản chọn (ví dụ RD02.02 giữ v1 khi v2 chờ rà soát). Hồ sơ đang chạy giữ phiên bản đã khởi tạo; đổi quy tắc chỉ áp cho hồ sơ tạo sau.',
      'Lưu kiểm: Mã duy nhất trong phân hệ; nghiệp vụ Đang sử dụng phải có đúng một quy tắc mặc định đang dùng; điều kiện đúng cú pháp, chỉ dùng biến đã khai, giá trị so sánh có trong danh mục; quy trình cùng phân hệ. Một quy trình được dùng cho nhiều nghiệp vụ (GIẢ LẬP P-QT-08 — chỉ nhắc khi lưu). Đổi Phân hệ / Mã sau khi tạo không được (code phân hệ gọi theo mã).',
      'Mọi thay đổi ghi <b>Lịch sử thay đổi</b>, không cần duyệt (GIẢ LẬP P-QT-09). Ngừng sử dụng: phân hệ gọi sẽ nhận lỗi 409 — dùng khi nghiệp vụ chưa sẵn sàng (Điều chỉnh chủ trương KĐT).',
    ],
    src: 'Màn mới — khuôn business-dialog của business-management (bpmn-fe) mở rộng thành trang; API GET/PUT /api/v1/businesses/{id}, POST /businesses/{id}/status',
  });
  function detail(id) {
    const b = bOf(id);
    const title = 'Chi tiết nghiệp vụ';
    if (!b) return `<div class="pg">${head({ title, back: 'qt/nghiep-vu', lg: true })}${K().emptyCard('Thông tin chung', 'Không tìm thấy nghiệp vụ')}</div>`;
    const k = K();
    const btns = can('QT02') ? `<button type="button" class="vbtn secondary" data-go="qt/thu-chon/${b.id}">Thử chọn quy trình</button>
      ${b.status === 'ACTIVE' ? '<button type="button" class="vbtn secondary" data-qt="stop">Ngừng sử dụng</button>' : '<button type="button" class="vbtn secondary" data-qt="resume">Sử dụng lại</button>'}
      ${b.used === 0 && b.status === 'INACTIVE' ? '<button type="button" class="vbtn secondary" data-qt="del">Xóa</button>' : ''}
      <button type="button" class="vbtn primary" data-go="qt/nghiep-vu/${b.id}/edit">Chỉnh sửa</button>` : '';
    const parent = b.parent ? bByCode(b.app, b.parent) : null;
    const others = (proc) => B.filter((x) => x !== b && x.app === b.app && x.rules.some((r) => r.proc === proc)).map((x) => x.code);
    return `<div class="pg" data-qt-detail="${b.id}">
      ${head({ title, back: 'qt/nghiep-vu', lg: true, info: infoDetail(title), right: btns })}
      <section class="vcard pad24"><h3>Thông tin chung</h3><div class="ginfo c3">
        ${k.kv('Phân hệ', esc(APP(b.app)))}${k.kv('Mã nghiệp vụ', esc(b.code))}${k.kv('Trạng thái', badge(...ST[b.status]))}
        ${k.kv('Tên nghiệp vụ', esc(b.name), 'span2')}${k.kv('Nghiệp vụ gốc', parent ? `<a class="link" data-go="qt/nghiep-vu/${parent.id}">${esc(parent.code)} - ${esc(parent.name)}</a>` : '-')}
        ${k.kv('Chức năng gọi', esc(b.calledBy || 'Chưa có chức năng gọi'), 'span2')}${k.kv('Hồ sơ đã dùng', String(b.used))}
        ${k.kv('Mô tả', esc(b.desc || '-'), 'span3')}</div></section>
      ${k.card('Biến ngữ cảnh', b.ctx.length ? k.table([['Tên biến', 160], ['Nhãn', 200], ['Kiểu', 110], ['Giá trị cho phép', 420]], b.ctx,
        (c) => `<td><code>${esc(c.name)}</code></td><td>${esc(c.label)}</td><td>${TYPES[c.type]}</td><td>${c.type === 'enum' ? c.values.map(([x, l]) => `<code>${esc(x)}</code> ${esc(l)}`).join(' · ') : '-'}</td>`)
        : '<div class="empty-t">Nghiệp vụ không cần biến ngữ cảnh — mọi hồ sơ dùng quy tắc mặc định.</div>')}
      ${k.card('Quy tắc chọn quy trình', k.table([['Ưu tiên', 80, 'c'], ['Điều kiện', 260], ['Quy trình', 340], ['Phiên bản', 150], ['Hiệu lực từ', 120], ['Trạng thái', 130, 'c'], ['Dùng chung với', 160]],
        b.rules.slice().sort((x, y) => (x.cond ? 0 : 1) - (y.cond ? 0 : 1) || x.prio - y.prio),
        (r) => `<td class="c">${r.cond ? r.prio : '-'}</td><td>${r.cond ? `<code>${esc(r.cond)}</code>` : '<i>Mặc định</i>'}</td><td>${k.clamp(procLabel(r.proc, b.app))}</td>
          <td>${r.pin ? `Ghim v${r.pin}` : `Mới nhất${(() => { const v = versionFor(WF().find((w) => w.code === r.proc && w.app === b.app), null, TODAY); return v ? ` (v${v.version})` : ''; })()}`}</td>
          <td class="num">${esc(r.from)}</td><td class="c">${r.on ? badge('Đang dùng', 'success') : badge('Ngừng dùng', 'default')}</td><td>${others(r.proc).join(', ') || '-'}</td>`))}
      ${k.card('Lịch sử thay đổi', k.table([['Thời điểm', 140], ['Người sửa', 200], ['Nội dung', 600]], b.history.slice().reverse(),
        (h) => `<td class="num">${esc(h.at)}</td><td>${esc(h.by)}</td><td>${esc(h.text)}</td>`))}
    </div>`;
  }
  function form() {
    const v = F.v, err = F.err, k = K(), create = F.mode === 'create';
    const title = create ? 'Thêm mới nghiệp vụ' : 'Chỉnh sửa nghiệp vụ';
    if (!v) return `<div class="pg">${head({ title, back: 'qt/nghiep-vu', lg: true })}${k.emptyCard('Thông tin chung', 'Không tìm thấy nghiệp vụ')}</div>`;
    if (!can('QT02')) return `<div class="pg">${head({ title, back: 'qt/nghiep-vu', lg: true })}<div class="vcard pad24"><p class="ov-empty">Bạn chưa được cấp quyền truy cập chức năng này</p></div></div>`;
    const inp = (path, ph, max, extra) => { const val = path.split('.').reduce((o, x) => o[x], v);
      return `<input class="vctl" data-qtf="${path}" maxlength="${max}" placeholder="${ph}" value="${esc(val == null ? '' : val)}" ${err[path] ? 'aria-invalid="true"' : ''} ${extra || ''}>`; };
    const ro = (val) => `<input class="vctl" value="${esc(val)}" disabled>`;
    const procs = WF().filter((w) => w.app === v.app);
    const ctxRows = v.ctx.map((c, i) => `<tr><td class="ord">${i + 1}</td><td>${inp(`ctx.${i}.name`, 'vd khoi', 40)}${err[`ctx.${i}.name`] ? `<p class="msg" role="alert">${esc(err[`ctx.${i}.name`])}</p>` : ''}</td>
        <td>${inp(`ctx.${i}.label`, 'Nhãn hiển thị', 100)}</td>
        <td>${vSelect({ id: `qt-ctx-${i}-type`, value: c.type, searchable: false, options: Object.entries(TYPES).map(([value, label]) => ({ value, label })), onChange: (x) => { c.type = x; rerender(); } })}</td>
        <td>${c.type === 'enum' ? `<input class="vctl" data-qtvals="${i}" placeholder="MA_1:Nhãn 1; MA_2:Nhãn 2" value="${esc(c.values.map(([a, b]) => `${a}:${b}`).join('; '))}">` : '<span class="faint">Không cần</span>'}</td>
        <td class="c"><button type="button" class="cat-ic del" data-qt="del-ctx:${i}" aria-label="Xóa biến">${icon('del')}</button></td></tr>`).join('');
    const ruleRows = v.rules.map((r, i) => { const w = procs.find((x) => x.code === r.proc);
      return `<tr data-qt-rule="${i}"><td class="ord">${i + 1}</td>
        <td>${r.cond ? inp(`rules.${i}.prio`, '1', 3, 'inputmode="numeric" style="width:70px"') : '<span class="faint">Cuối</span>'}</td>
        <td>${inp(`rules.${i}.cond`, 'Để trống = mặc định', 500)}${err[`rules.${i}.cond`] ? `<p class="msg" role="alert">${esc(err[`rules.${i}.cond`])}</p>` : ''}</td>
        <td>${vSelect({ id: `qt-r-${i}-proc`, value: r.proc || null, searchable: true, placeholder: 'Chọn quy trình', invalid: !!err[`rules.${i}.proc`], panelWidth: 420,
          options: procs.map((x) => ({ value: x.code, label: `${x.code} - ${x.name}` })), onChange: (x) => { r.proc = x; r.pin = null; rerender(); } })}
          ${err[`rules.${i}.proc`] ? `<p class="msg" role="alert">${esc(err[`rules.${i}.proc`])}</p>` : ''}</td>
        <td>${vSelect({ id: `qt-r-${i}-pin`, value: r.pin ? String(r.pin) : 'LATEST', searchable: false, disabled: !w,
          options: [{ value: 'LATEST', label: 'Mới nhất' }].concat((w ? w.versions : []).filter((x) => x.status === 'ACTIVE').map((x) => ({ value: String(x.version), label: `Ghim v${x.version} (deploy ${x.at})` }))),
          onChange: (x) => { r.pin = x === 'LATEST' ? null : Number(x); rerender(); } })}</td>
        <td>${inp(`rules.${i}.from`, 'dd/mm/yyyy', 10, 'style="width:120px"')}${err[`rules.${i}.from`] ? `<p class="msg" role="alert">${esc(err[`rules.${i}.from`])}</p>` : ''}</td>
        <td class="c"><button type="button" class="vswitch ${r.on ? 'on' : ''}" role="switch" aria-checked="${r.on}" aria-label="Đang dùng" data-qt="tg-rule:${i}"><span></span></button></td>
        <td class="c"><button type="button" class="cat-ic del" data-qt="del-rule:${i}" aria-label="Xóa quy tắc">${icon('del')}</button></td></tr>`; }).join('');
    const parents = B.filter((x) => x.app === v.app && x.code !== v.code);
    return `<form class="pg" data-qt-form>
      ${head({ title, back: create ? 'qt/nghiep-vu' : 'qt/nghiep-vu/' + F.id, lg: true, info: infoDetail(title),
        right: '<button type="button" class="vbtn secondary grey" data-qt="cancel">Hủy</button><button type="submit" class="vbtn primary" id="qt-save">Lưu</button>' })}
      <section class="vcard pad24"><h3>Thông tin chung</h3>
        <div class="tb-grid2">
          ${k.field('Phân hệ', create ? vSelect({ id: 'qt-app', value: v.app, searchable: false, options: Object.keys(D.qtApps).filter((c) => D.qtApps[c].status === 'ACTIVE').map((c) => ({ value: c, label: APP(c) })),
            onChange: (x) => { if (x === v.app) return; v.app = x; v.parent = ''; v.rules.forEach((r) => { r.proc = ''; r.pin = null; }); rerender(); } }) : ro(APP(v.app)), { req: true })}
          ${k.field('Mã nghiệp vụ', create ? inp('code', 'Nhập mã nghiệp vụ', 50, 'style="text-transform:uppercase"') : ro(v.code), { req: true, err: err.code })}
          ${k.field('Tên nghiệp vụ', inp('name', 'Nhập tên nghiệp vụ', 500), { req: true, err: err.name })}
          ${k.field('Nghiệp vụ gốc', vSelect({ id: 'qt-parent', value: v.parent || null, clear: true, searchable: true, placeholder: 'Không có', panelWidth: 420,
            options: parents.map((x) => ({ value: x.code, label: `${x.code} - ${x.name}` })), onChange: (x) => { v.parent = x || ''; rerender(); } }))}
          ${k.field('Chức năng gọi', inp('calledBy', 'Chức năng của phân hệ gọi nghiệp vụ này', 255))}
        </div>
        ${k.field('Mô tả', `<textarea class="vctl ta" data-qtf="desc" rows="3" maxlength="1000" placeholder="Nhập mô tả">${esc(v.desc)}</textarea>`)}</section>
      <section class="vcard pad24"><div class="vcard-h"><h3>Biến ngữ cảnh</h3><button type="button" class="vbtn secondary" data-qt="add-ctx">${icon('add')} Thêm biến</button></div>
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th style="width:180px">Tên biến</th><th style="width:200px">Nhãn</th><th style="width:150px">Kiểu</th><th style="min-width:320px">Giá trị cho phép</th><th class="c" style="width:70px">Xóa</th></tr></thead>
          <tbody>${ctxRows || '<tr><td class="vtable-empty" colspan="6">Không có biến — mọi hồ sơ dùng quy tắc mặc định.</td></tr>'}</tbody></table></div></section>
      <section class="vcard pad24"><div class="vcard-h"><h3>Quy tắc chọn quy trình</h3><button type="button" class="vbtn secondary" data-qt="add-rule">${icon('add')} Thêm quy tắc</button></div>
        ${err.rules ? `<p class="msg" role="alert" data-qt-err="rules">${esc(err.rules)}</p>` : ''}
        <div class="vtable-vp"><table class="vtable"><thead><tr><th class="ord">STT</th><th style="width:90px">Ưu tiên</th><th style="min-width:240px">Điều kiện (FEEL)</th><th style="width:300px">Quy trình</th><th style="width:220px">Phiên bản</th><th style="width:140px">Hiệu lực từ</th><th class="c" style="width:90px">Đang dùng</th><th class="c" style="width:60px">Xóa</th></tr></thead>
          <tbody>${ruleRows || '<tr><td class="vtable-empty" colspan="8">Chưa có quy tắc.</td></tr>'}</tbody></table></div></section>
    </form>`;
  }
  const DATE = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/20\d\d$/;
  function save() {
    const v = F.v, err = F.err = {}, create = F.mode === 'create';
    v.code = String(v.code || '').trim().toUpperCase();
    v.name = String(v.name || '').trim();
    if (create) {
      if (!v.code) err.code = 'Bạn cần nhập Mã nghiệp vụ';
      else if (!/^[A-Z0-9][A-Z0-9._-]*$/.test(v.code)) err.code = 'Mã chỉ gồm chữ in hoa, số, dấu chấm, gạch dưới, gạch ngang';
      else if (bByCode(v.app, v.code)) err.code = 'Mã nghiệp vụ đã tồn tại trong phân hệ';
    }
    if (!v.name) err.name = 'Bạn cần nhập Tên nghiệp vụ';
    const names = new Set();
    v.ctx.forEach((c, i) => {
      c.name = String(c.name || '').trim();
      if (!/^[a-z][A-Za-z0-9_]*$/.test(c.name)) err[`ctx.${i}.name`] = 'Tên biến bắt đầu bằng chữ thường, chỉ gồm chữ, số, _';
      else if (names.has(c.name)) err[`ctx.${i}.name`] = 'Tên biến bị trùng';
      names.add(c.name);
    });
    v.rules.forEach((r, i) => {
      r.cond = String(r.cond || '').trim(); r.prio = Number(r.prio) || 99; r.from = String(r.from || '').trim();
      if (!r.proc) err[`rules.${i}.proc`] = 'Bạn cần chọn Quy trình';
      if (!DATE.test(r.from)) err[`rules.${i}.from`] = 'Ngày theo dạng dd/mm/yyyy';
      const c = checkCond(r.cond, v.ctx);
      if (c) err[`rules.${i}.cond`] = c;
    });
    const defs = v.rules.filter((r) => !r.cond && r.on);
    if (v.status === 'ACTIVE' && defs.length !== 1) err.rules = defs.length ? 'Chỉ được một quy tắc mặc định (điều kiện để trống) đang dùng' : 'Nghiệp vụ đang sử dụng cần đúng một quy tắc mặc định (điều kiện để trống) đang dùng';
    if (Object.keys(err).length) { rerender(); toast('Vui lòng kiểm tra lại thông tin.', 'error'); return; }
    const shared = v.rules.map((r) => [r.proc, B.filter((x) => x.app === v.app && x.code !== v.code && x.rules.some((y) => y.proc === r.proc)).map((x) => x.code)]).filter(([, l]) => l.length);
    const at = `${TODAY} ${new Date().toTimeString().slice(0, 5)}`;
    if (create) {
      const b = Object.assign(deep(v), { id: String(++seq), updated: TODAY, history: [{ at, by: me(), text: 'Tạo nghiệp vụ.' }] });
      B.unshift(b); F.id = b.id;
    } else {
      const b = bOf(F.id), old = JSON.stringify({ name: b.name, parent: b.parent, desc: b.desc, calledBy: b.calledBy }), oldR = JSON.stringify(b.rules), oldC = JSON.stringify(b.ctx);
      const parts = [];
      if (old !== JSON.stringify({ name: v.name, parent: v.parent, desc: v.desc, calledBy: v.calledBy })) parts.push('thông tin chung');
      if (oldC !== JSON.stringify(v.ctx)) parts.push('biến ngữ cảnh');
      if (oldR !== JSON.stringify(v.rules)) parts.push('quy tắc chọn quy trình');
      Object.assign(b, deep({ name: v.name, parent: v.parent, desc: v.desc, calledBy: v.calledBy, ctx: v.ctx, rules: v.rules }), { updated: TODAY });
      b.history.push({ at, by: me(), text: parts.length ? `Sửa ${parts.join(', ')}. Áp dụng cho hồ sơ tạo sau thời điểm lưu.` : 'Lưu, không thay đổi.' });
    }
    F.snap = JSON.stringify(F.v);
    toast(`<b>Thành công</b><br>${create ? 'Thêm mới' : 'Cập nhật'} nghiệp vụ thành công${shared.length ? `<br>Quy trình ${shared.map(([p, l]) => `${p} cũng dùng cho ${l.join(', ')}`).join('; ')}` : ''}`, 'success');
    location.hash = '#/qt/nghiep-vu/' + F.id;
  }
  function setStatus(b, st) {
    if (st === 'ACTIVE' && b.rules.filter((r) => !r.cond && r.on).length !== 1) { toast('Nghiệp vụ cần đúng một quy tắc mặc định đang dùng trước khi sử dụng lại.', 'error'); return; }
    const m = vModal({ title: st === 'ACTIVE' ? 'Sử dụng lại nghiệp vụ' : 'Ngừng sử dụng nghiệp vụ',
      body: `<p>${st === 'ACTIVE' ? 'Sử dụng lại' : 'Ngừng sử dụng'} nghiệp vụ <b>${esc(b.code)} - ${esc(b.name)}</b>?${st === 'INACTIVE' ? '<br>Phân hệ gọi chọn quy trình cho nghiệp vụ này sẽ nhận lỗi; hồ sơ đang chạy không bị ảnh hưởng.' : ''}</p>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qt-ok>Xác nhận</button>' });
    m.el.querySelector('[data-qt-ok]').addEventListener('click', () => {
      b.status = st; b.updated = TODAY;
      b.history.push({ at: `${TODAY} ${new Date().toTimeString().slice(0, 5)}`, by: me(), text: st === 'ACTIVE' ? 'Sử dụng lại nghiệp vụ.' : 'Ngừng sử dụng nghiệp vụ.' });
      m.close(); toast('<b>Thành công</b><br>Cập nhật trạng thái thành công', 'success'); rerender();
    });
  }
  function delBusiness(b) {
    const m = vModal({ title: 'Xóa nghiệp vụ', body: `<p>Xóa nghiệp vụ <b>${esc(b.code)} - ${esc(b.name)}</b>? Nghiệp vụ chưa có hồ sơ nào dùng.</p>`,
      actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qt-ok>Xóa</button>' });
    m.el.querySelector('[data-qt-ok]').addEventListener('click', () => { B = B.filter((x) => x !== b); m.close(); toast('<b>Thành công</b><br>Xóa nghiệp vụ thành công', 'success'); location.hash = '#/qt/nghiep-vu'; });
  }

  /* ---------- SCR-QT-03 Thử chọn quy trình + Nhật ký ---------- */
  const T = { app: 'KHCN', code: 'RD02.01', ctx: { khoi: 'KHOI_1' }, at: TODAY, res: null, req: null, logApp: null };
  function enterTry(id) {
    const b = id ? bOf(id) : null;
    if (b) { T.app = b.app; T.code = b.code; T.ctx = {}; T.res = null; }
  }
  function runTry() {
    const b = bByCode(T.app, T.code);
    const ctx = {};
    (b ? b.ctx : []).forEach((c) => { const x = T.ctx[c.name]; if (x !== undefined && x !== '') ctx[c.name] = c.type === 'number' ? Number(x) : x; });
    T.req = { subsystem: T.app, business: T.code, context: ctx };
    T.res = resolve(T.app, T.code, ctx, T.at);
    LOGS.unshift(logOf(T.res, { at: `${T.at} ${new Date().toTimeString().slice(0, 5)}`, app: T.app, code: T.code, ctx, caller: `Thử trên màn — ${me()}` }));
    rerender();
  }
  const ctxText = (c) => Object.keys(c).length ? Object.entries(c).map(([a, b]) => `${a} = ${JSON.stringify(b)}`).join(', ') : '-';
  function tryPage() {
    const k = K(), b = bByCode(T.app, T.code), r = T.res;
    const info = {
      scr: 'SCR-QT-03', name: 'Thử chọn quy trình', uc: 'Thiết kế service Quản trị quy trình §6 (POST /api/v1/resolve), §5 qt_resolve_log, §12 rủi ro điều kiện sai', q: ['P-QT-03'],
      notes: [
        '<b>Minh hoạ API chọn quy trình</b> mà phân hệ gọi khi tạo hồ sơ: gửi phân hệ, mã nghiệp vụ, biến ngữ cảnh → nhận bpmnProcessId, phiên bản, processDefinitionKey, tenant. Phân hệ tự khởi chạy instance bằng client Camunda của mình (GIẢ LẬP P-QT-03).',
        'Trình tự: nghiệp vụ phải Đang sử dụng (không → 409); biến khai báo phải đủ và đúng danh mục (không → 400); xét quy tắc theo ưu tiên, bỏ quy tắc ngừng dùng / chưa tới ngày hiệu lực; quy tắc mặc định xét cuối; quy trình phải đang hoạt động, đã deploy tại ngày gọi (không → 409).',
        '<b>Ngày gọi</b> để thử quy tắc có hiệu lực tương lai (ví dụ RD02.01 thí điểm Khối 1 từ 01/12/2026: chọn ngày 30/11/2026 sẽ ra quy trình hiện hành).',
        '<b>Nhật ký chọn quy trình</b> ghi mọi lần gọi (của phân hệ và lần thử trên màn) — đối soát hồ sơ chạy quy trình nào, theo quy tắc nào. Thật: bảng qt_resolve_log; hồ sơ lưu thêm mã nghiệp vụ, quy tắc, phiên bản lúc tạo.',
        'Dùng trước khi bật một quy tắc mới để tránh điều kiện sai làm hỏng việc tạo hồ sơ của cả nghiệp vụ.',
      ],
      src: 'Màn mới (source chưa có) — API POST /api/v1/resolve, GET /api/v1/resolve-logs',
    };
    const appOpts = Object.keys(D.qtApps).filter((c) => B.some((x) => x.app === c)).map((c) => ({ value: c, label: APP(c) }));
    const ctxFields = (b ? b.ctx : []).map((c) => k.field(`${c.label} (${c.name})`, c.type === 'enum'
      ? vSelect({ id: `qt-try-${c.name}`, value: T.ctx[c.name] || null, clear: true, searchable: false, placeholder: 'Không gửi', options: c.values.map(([x, l]) => ({ value: x, label: `${x} - ${l}` })),
        onChange: (x) => { T.ctx[c.name] = x || ''; rerender(); } })
      : `<input class="vctl" data-qtt="${c.name}" value="${esc(T.ctx[c.name] || '')}" placeholder="Không gửi">`)).join('');
    const out = !r ? '<div class="empty-t">Chọn nghiệp vụ, nhập ngữ cảnh rồi bấm Chọn quy trình.</div>' : `
      <div class="qt-res" data-qt-result="${r.ok ? 'OK' : r.err}">${r.ok ? badge('Đã chọn quy trình', 'success') : badge(`${ERR[r.err][0]} ${r.err}`, 'error')}
        <span class="cap">${esc(r.ok ? `Theo quy tắc ${r.rule.cond ? `"${r.rule.cond}"` : 'mặc định'}${r.rule.pin ? `, ghim phiên bản ${r.rule.pin}` : ''}.` : `${ERR[r.err][1]}. ${r.detail}`)}</span></div>
      ${r.ok ? `<div class="ginfo c3">${k.kv('Quy trình', esc(`${r.w.code} - ${r.w.name}`), 'span2')}${k.kv('Tenant Camunda', esc(r.tenant))}
        ${k.kv('bpmnProcessId', `<code>${esc(r.w.id)}</code>`)}${k.kv('Phiên bản', `v${r.v.version} (deploy ${esc(r.v.at)})`)}${k.kv('processDefinitionKey', `<code>${esc(r.v.key)}</code>`)}</div>` : ''}
      ${r.trace.length ? k.table([['Ưu tiên', 80, 'c'], ['Điều kiện', 260], ['Quy trình', 200], ['Hiệu lực từ', 120], ['Kết quả xét', 160]], r.trace,
        ({ r: x, res }) => `<td class="c">${x.cond ? x.prio : '-'}</td><td>${x.cond ? `<code>${esc(x.cond)}</code>` : '<i>Mặc định</i>'}</td><td>${esc(x.proc)}${x.pin ? ` (v${x.pin})` : ''}</td>
          <td class="num">${esc(x.from)}</td><td>${/^Khớp/.test(res) && r.ok && r.rule === x ? badge(res, 'success') : esc(res)}</td>`) : ''}
      <div class="qt-api"><div><div class="tb-k">Yêu cầu</div><pre>POST /api/v1/resolve\n${esc(JSON.stringify(T.req, null, 2))}</pre></div>
        <div><div class="tb-k">Phản hồi</div><pre>${esc(r.ok ? JSON.stringify({ bpmnProcessId: r.w.id, processDefinitionKey: r.v.key, version: r.v.version, tenantId: r.tenant, business: r.b.code }, null, 2)
          : JSON.stringify({ status: Number(ERR[r.err][0]), errorCode: r.err, message: r.detail }, null, 2))}</pre></div></div>`;
    const logs = LOGS.filter((l) => !T.logApp || l.app === T.logApp);
    return `<div class="pg">
      ${head({ title: 'Thử chọn quy trình', info })}
      <section class="vcard pad24"><h3>Yêu cầu</h3>
        <div class="tb-grid2">
          ${k.field('Phân hệ', vSelect({ id: 'qt-try-app', value: T.app, searchable: false, options: appOpts, onChange: (x) => { T.app = x; T.code = ''; T.ctx = {}; T.res = null; rerender(); } }), { req: true })}
          ${k.field('Nghiệp vụ', vSelect({ id: 'qt-try-code', value: T.code || null, searchable: true, placeholder: 'Chọn nghiệp vụ', panelWidth: 460,
            options: B.filter((x) => x.app === T.app).map((x) => ({ value: x.code, label: `${x.code} - ${x.name}${x.status === 'INACTIVE' ? ' (ngừng sử dụng)' : ''}` })),
            onChange: (x) => { T.code = x; T.ctx = {}; T.res = null; rerender(); } }), { req: true })}
          ${ctxFields}
          ${k.field('Ngày gọi', `<input class="vctl" data-qtt-at value="${esc(T.at)}" maxlength="10" placeholder="dd/mm/yyyy">`)}
        </div>
        <div class="acts" style="margin-top:12px"><button type="button" class="vbtn primary" data-qt="try" ${T.code ? '' : 'disabled'}>Chọn quy trình</button>
          ${b ? `<button type="button" class="vbtn secondary" data-go="qt/nghiep-vu/${b.id}">Xem nghiệp vụ</button>` : ''}</div></section>
      ${k.card('Kết quả', out)}
      <section class="vcard pad24"><div class="vcard-h"><h3>Nhật ký chọn quy trình</h3><div style="width:240px">${vSelect({ id: 'qt-log-app', value: T.logApp, clear: true, searchable: false, placeholder: 'Tất cả phân hệ',
        options: Object.keys(D.qtApps).filter((c) => LOGS.some((l) => l.app === c)).map((c) => ({ value: c, label: APP(c) })), onChange: (x) => { T.logApp = x; rerender(); } })}</div></div>
        ${k.table([['Thời điểm', 140], ['Phân hệ', 180], ['Nghiệp vụ', 110], ['Ngữ cảnh', 200], ['Kết quả', 230], ['Quy trình', 150], ['Quy tắc', 180], ['Bên gọi', 220]], logs,
          (l) => `<td class="num">${esc(l.at)}</td><td>${esc(APP(l.app))}</td><td>${esc(l.code)}</td><td>${esc(ctxText(l.ctx))}</td>
            <td>${l.ok ? badge('Đã chọn', 'success') : badge(`${ERR[l.err][0]} ${l.err}`, 'error')}</td><td>${l.ok ? esc(`${l.proc} v${l.version}`) : '-'}</td>
            <td>${l.ok ? (l.ruleText === 'Mặc định' ? '<i>Mặc định</i>' : `<code>${esc(l.ruleText)}</code>`) : '-'}</td><td>${esc(l.caller)}</td>`)}</section>
    </div>`;
  }

  /* ---------- SCR-QT-04 Phân hệ đăng ký ---------- */
  function subsystems() {
    const k = K();
    const info = {
      scr: 'SCR-QT-04', name: 'Phân hệ đăng ký', uc: 'Thiết kế service Quản trị quy trình §4, §5 (qt_subsystem), §9 bảo mật', q: ['P-QT-03', 'P-QT-04'],
      notes: [
        'Phân hệ dùng service chung: <b>mã phân hệ</b> (subsystemCode — khoá của nghiệp vụ, quy trình, nhật ký), <b>tenant Camunda</b> (quy trình của phân hệ deploy và chạy trên tenant này; phân hệ ≠ tenant — thiết kế N4), <b>client gọi API</b> (client credentials Keycloak của service phân hệ — chỉ được hỏi nghiệp vụ của chính phân hệ).',
        'Hiện trạng: be/workflow đồng bộ tenant theo biến CAMUNDA_SYNC_TENANTS (dev: khcn, &lt;default&gt;), be/dtms cố định tenant dtms; be/globalusertask nhận job user task của &lt;default&gt; và dtms rồi rẽ theo tenant.',
        'Phân hệ Ngừng sử dụng: mọi lời gọi chọn quy trình của phân hệ bị từ chối; quy trình, nghiệp vụ giữ nguyên. Quản lý tài sản, Quản lý nhân công chưa có quy trình nên để Ngừng sử dụng.',
        'Sửa cần quyền QT03 (GIẢ LẬP P-QT-04). Thêm phân hệ mới = thêm một dòng (mã, tên, tenant, client) — không sửa code service.',
      ],
      src: 'Màn mới (source chưa có) — API GET/PUT /api/v1/subsystems',
    };
    const rows = Object.entries(D.qtApps).map(([code, a]) => Object.assign({ code }, a));
    return `<div class="pg">
      ${head({ title: 'Phân hệ đăng ký', info })}
      ${k.card('Danh sách phân hệ', k.table([['Thao tác', 80, 'c'], ['Mã phân hệ', 120], ['Tên phân hệ', 240], ['Tenant Camunda', 150], ['Client gọi API', 190], ['Số nghiệp vụ', 110, 'c'], ['Số quy trình', 110, 'c'], ['Trạng thái', 140, 'c'], ['Đăng ký từ', 110]], rows,
        (a) => `<td class="c">${can('QT03') ? `<button type="button" class="cat-ic" data-qt="edit-app:${a.code}" aria-label="Chỉnh sửa">${icon('edit')}</button>` : '-'}</td>
          <td><code>${esc(a.code)}</code></td><td>${esc(a.name)}</td><td>${a.tenant ? `<code>${esc(a.tenant)}</code>` : k.dash}</td><td>${a.client ? `<code>${esc(a.client)}</code>` : k.dash}</td>
          <td class="c">${B.filter((x) => x.app === a.code).length}</td><td class="c">${WF().filter((w) => w.app === a.code).length}</td><td class="c">${badge(...ST[a.status])}</td><td class="num">${esc(a.since || '-')}</td>`))}
    </div>`;
  }
  function editApp(code) {
    const a = D.qtApps[code];
    const m = vModal({ title: `Chỉnh sửa phân hệ ${code}`, size: 'md', body: `<div class="stack">
        <div class="vfield"><div class="lr"><label>Tên phân hệ</label></div><input class="vctl" value="${esc(a.name)}" disabled></div>
        <div class="vfield"><div class="lr"><label>Tenant Camunda</label><span class="req">*</span></div><input class="vctl" data-qta="tenant" maxlength="50" value="${esc(a.tenant)}"></div>
        <div class="vfield"><div class="lr"><label>Client gọi API</label><span class="req">*</span></div><input class="vctl" data-qta="client" maxlength="100" value="${esc(a.client)}"></div>
        <label class="check"><input type="checkbox" data-qta="on" ${a.status === 'ACTIVE' ? 'checked' : ''}> Đang sử dụng</label>
        <p class="msg" data-qta-err hidden></p></div>`,
    actions: '<button type="button" class="vbtn secondary" data-close>Hủy</button><button type="button" class="vbtn primary" data-qt-ok>Lưu</button>' });
    m.el.querySelector('[data-qt-ok]').addEventListener('click', () => {
      const val = (x) => m.el.querySelector(`[data-qta="${x}"]`);
      const tenant = val('tenant').value.trim(), client = val('client').value.trim(), on = val('on').checked;
      const e = m.el.querySelector('[data-qta-err]');
      if (on && (!tenant || !client)) { e.hidden = false; e.textContent = 'Phân hệ đang sử dụng cần Tenant Camunda và Client gọi API'; return; }
      if (tenant && Object.entries(D.qtApps).some(([c, x]) => c !== code && x.tenant === tenant)) { e.hidden = false; e.textContent = 'Tenant đã gán cho phân hệ khác'; return; }
      Object.assign(a, { tenant, client, status: on ? 'ACTIVE' : 'INACTIVE', since: on && !a.since ? TODAY : a.since });
      m.close(); toast('<b>Thành công</b><br>Cập nhật phân hệ thành công', 'success'); rerender();
    });
  }

  /* ---------- Sự kiện ---------- */
  const setPath = (o, path, val) => { const p = path.split('.'); const last = p.pop(); p.reduce((x, y) => x[y], o)[last] = val; };
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!t.closest) return;
    if (t.dataset.qtf && F.v) { setPath(F.v, t.dataset.qtf, t.value); return; }
    if (t.dataset.qtvals !== undefined && F.v) {
      F.v.ctx[Number(t.dataset.qtvals)].values = t.value.split(';').map((x) => x.trim()).filter(Boolean).map((x) => { const [a, ...b] = x.split(':'); return [a.trim(), (b.join(':') || a).trim()]; });
      return;
    }
    if (t.dataset.qtt) { T.ctx[t.dataset.qtt] = t.value; return; }
    if (t.hasAttribute('data-qtt-at')) T.at = t.value.trim();
  });
  document.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-qt-form]')) return;
    e.preventDefault(); save();
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-qt]');
    if (!b) return;
    const [act, arg] = b.dataset.qt.split(':');
    const cur = F.v;
    if (act === 'add-ctx') { cur.ctx.push({ name: '', label: '', type: 'enum', values: [] }); rerender(); return; }
    if (act === 'del-ctx') { cur.ctx.splice(Number(arg), 1); rerender(); return; }
    if (act === 'add-rule') { cur.rules.unshift({ prio: Math.max(0, ...cur.rules.filter((r) => r.cond).map((r) => Number(r.prio) || 0)) + 1, cond: '', proc: '', pin: null, from: TODAY, on: true }); rerender(); return; }
    if (act === 'del-rule') { cur.rules.splice(Number(arg), 1); rerender(); return; }
    if (act === 'tg-rule') { const r = cur.rules[Number(arg)]; r.on = !r.on; rerender(); return; }
    if (act === 'cancel') { location.hash = F.mode === 'create' ? '#/qt/nghiep-vu' : '#/qt/nghiep-vu/' + F.id; return; }
    const det = document.querySelector('[data-qt-detail]');
    const bd = det ? bOf(det.dataset.qtDetail) : null;
    if (act === 'stop' && bd) setStatus(bd, 'INACTIVE');
    if (act === 'resume' && bd) setStatus(bd, 'ACTIVE');
    if (act === 'del' && bd) delBusiness(bd);
    if (act === 'try') runTry();
    if (act === 'edit-app') editApp(arg);
  });
  document.addEventListener('click', (e) => { if (e.target.closest('#rs')) load(); }, true);

  /* ---------- Khung phân hệ + route ---------- */
  window.AppShells = window.AppShells || {};
  window.AppShells.qt = {
    product: { code: 'QTQT', name: 'Quản trị quy trình dùng chung' }, head: ['phan_he_quy_trinh', 'Quản trị quy trình'], home: 'qt/quy-trinh', title: 'Quản trị quy trình',
    menu: [
      { label: 'Quản lý quy trình', icon: 'view_flow', path: 'qt/quy-trinh', scr: 'SCR-41' },
      { label: 'Danh mục nghiệp vụ', icon: 'view_list', path: 'qt/nghiep-vu', scr: 'SCR-QT-01' },
      { label: 'Thử chọn quy trình', icon: 'search', path: 'qt/thu-chon', scr: 'SCR-QT-03' },
      { label: 'Ma trận hành động', icon: 'menu_square', path: 'qt/ma-tran', scr: 'SCR-43' },
      { label: 'Giám sát tiến trình', icon: 'tong_quan', path: 'qt/giam-sat-tien-trinh', scr: 'SCR-48' },
      { label: 'Phân hệ đăng ký', icon: 'phan_he_iam', path: 'qt/phan-he', scr: 'SCR-QT-04' },
    ],
  };
  const redir = (h) => { setTimeout(() => location.replace(h), 0); return '<div class="pg"></div>'; };
  let lastR = null;
  function route(r) {
    const [, a, b, c] = r.split('/');
    if (r !== lastR) {
      lastR = r;
      if (a === 'nghiep-vu' && b === 'create') enterForm('create');
      else if (a === 'nghiep-vu' && b && c === 'edit') enterForm('edit', b);
      else if (a === 'thu-chon') enterTry(b);
    }
    if (!a) return redir('#/qt/quy-trinh');
    if (a === 'quy-trinh') return b ? window.QuyTrinh.detail(b) : window.QuyTrinh.list();
    if (a === 'ma-tran' && !b) return redir('#/qt/ma-tran/display-rule');
    if (a === 'ma-tran') return window.MaTran.route(r.split('/').slice(2));
    if (a === 'giam-sat-tien-trinh') return window.QuyTrinh.monitor();
    if (a === 'nghiep-vu') return !b ? list() : b === 'create' || c === 'edit' ? form() : detail(b);
    if (a === 'thu-chon') return tryPage();
    if (a === 'phan-he') return subsystems();
    return redir('#/qt/quy-trinh');
  }
  window.addEventListener('hashchange', () => { if (!/^#\/qt\//.test(location.hash)) lastR = null; });
  (window.AppRoutes = window.AppRoutes || []).push(
    { id: 'qt', app: 'qt', match: (r) => r === 'qt' || r.startsWith('qt/'),
      active: (r) => { const a = r.split('/')[1] || 'quy-trinh'; return 'qt/' + a; },
      render: route },
    /* Route cũ trong ĐTMS → phân hệ mới (giữ phần sau: mã phiên bản, tab ma trận…). */
    { id: 'qt-cu', match: (r) => /^(quy-trinh|ma-tran|giam-sat-tien-trinh)(\/|$)/.test(r), render: (r) => redir('#/qt/' + r) },
  );
  if (!document.getElementById('qt-css')) {
    const s = document.createElement('style');
    s.id = 'qt-css';
    s.textContent = `
.qt-res { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.qt-api { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 16px; }
.qt-api pre { margin: 0; padding: 12px; background: #F6F7F9; border: 1px solid #E2E2E5; border-radius: 8px; font-size: 12px; line-height: 18px; white-space: pre-wrap; word-break: break-all; }
@media (max-width: 760px) { .qt-api { grid-template-columns: 1fr; } }`;
    document.head.appendChild(s);
  }
  load();
  window.QtChung = { resolve, parse, checkCond, businesses: () => B, logs: () => LOGS, reset: load };
})();
