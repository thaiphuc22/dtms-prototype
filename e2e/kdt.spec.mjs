// T11 B1 — PH09 Khoản đầu tư (plan docs/dtms/prototype-KDT-chuan-bi.md v0.3): KĐT là đối tượng cha (D-12).
// SCR-54 danh sách #/kdt, SCR-55 thêm mới / chỉnh sửa (không start quy trình), SCR-56 chi tiết, Thêm mới hồ sơ KĐT (khuôn SCR-25, D-7),
// trích luồng MS13 (BPMN_FLOWS.MS13, bản 12/10 từ T18) và engine luồng theo quy trình (D.flows).
import { test, expect } from '@playwright/test';
import { fresh, lastToast } from './helpers.mjs';

const BA = /SCR-\d|UC-\d|task \d|Prototype|minh hoạ|giả lập|WBS|D-\d|P-\d/i;
const mainText = (page) => page.evaluate(() => {
  const m = document.querySelector('main').cloneNode(true);
  m.querySelectorAll('.info-i').forEach((x) => x.remove());
  return m.innerText;
});
const row = (page, code) => page.locator('.vtable tbody tr', { hasText: code });
const pick = async (page, id, text) => {
  await page.locator(`[data-vsel="${id}"]`).click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: text }).first().click();
  // T45: Đề tài / dự án (k-nv) là chọn nhiều — danh sách giữ mở sau khi chọn, Escape để đóng.
  if (await page.locator('.vsel-panel').count()) await page.keyboard.press('Escape');
};

test('D-9: menu Khoản đầu tư mở #/kdt; route cũ #/ph/kdt chuyển hướng', async ({ page }) => {
  await fresh(page, '#/ph/kdt');
  await expect(page).toHaveURL(/#\/kdt$/);
  await expect(page.locator('.pg-title')).toHaveText('Danh sách khoản đầu tư');
  await expect(page.locator('.sb-nav [data-go="kdt"]')).toHaveClass(/active/);
  expect(page.errors).toEqual([]);
});

test('SCR-54: cột, trạng thái suy từ hồ sơ, nhóm KĐT, phân trang, Xoá chỉ khi chưa có hồ sơ', async ({ page }) => {
  await fresh(page, '#/kdt');
  // Review 27/11 (#123, #124, #145, #148, #149): Người tạo sau Đơn vị đề xuất; thêm Hồ sơ chủ trương / phê duyệt; Nhóm KĐT → Loại KĐT; bỏ cột Loại KĐT (danh mục).
  await expect(page.locator('.vtable th')).toHaveText(['STT', 'Thao tác', 'Trạng thái', 'Mã KĐT', 'Tên KĐT', 'Đề tài / dự án', 'Đơn vị đề xuất', 'Người tạo', 'Hồ sơ chủ trương', 'Hồ sơ phê duyệt', 'Mức độ KĐT', 'Tổng mức vốn (VNĐ)', 'Ngày tạo', 'Ngày cập nhật']);
  await expect(page.locator('.vtable tbody tr')).toHaveCount(10);
  await expect(page.locator('[data-pager="kdt"] .tot')).toHaveText('Tổng số bản ghi: 21'); // T58: thêm KĐT-2026-0034…0040
  // Review 27/11 #147: trạng thái theo giai đoạn hồ sơ.
  await expect(row(page, 'KĐT-2026-0033').locator('.vbadge')).toHaveText('Chưa khởi tạo');
  // [30/11 người dùng: giá trị bảng thống nhất với bộ lọc] Mức độ KĐT chưa xác định hiện "Chưa xác định" như bộ lọc / Excel (trước, T56 Q9: "-").
  await expect(row(page, 'KĐT-2026-0033').locator('td').nth(10)).toHaveText('Chưa xác định');
  await expect(row(page, 'KĐT-2026-0033').locator('[data-del-kdt]')).toHaveCount(1);
  await expect(row(page, 'KĐT-2026-0031').locator('.vbadge')).toHaveText('Đang thực hiện chủ trương');
  await expect(row(page, 'KĐT-2026-0031')).toContainText('Đơn giản'); // T56 Q7
  await expect(row(page, 'KĐT-2026-0031')).toContainText('HS-2026-0031');
  await expect(row(page, 'KĐT-2026-0031').locator('[data-del-kdt]')).toHaveCount(0);
  await expect(row(page, 'KĐT-2026-0039').locator('.vbadge')).toHaveText('Đang thực hiện phê duyệt');
  await expect(row(page, 'KĐT-2026-0039').locator('td').nth(9).locator('a')).toHaveText('HS-2026-0039-2'); // [30/11 #248] trạng thái ở dòng 2 của ô
  // Trang 2: chờ phân loại, chuyển MS14 (hồ sơ mới đang xử lý); trang 3: đã phê duyệt (tổng mức vốn = của hồ sơ Hoàn thành).
  await page.locator('[data-pager="kdt"] .pgn[data-pg="2"]').click();
  await expect(row(page, 'KĐT-2026-0029').locator('.vbadge')).toHaveText('Đang thực hiện chủ trương');
  await expect(row(page, 'KĐT-2026-0018').locator('.vbadge')).toHaveText('Đang thực hiện chủ trương');
  await expect(row(page, 'KĐT-2026-0023').locator('.vbadge')).toHaveText('Hoàn thành chủ trương');
  await expect(row(page, 'KĐT-2026-0021').locator('.vbadge')).toHaveText('Dừng xử lý chủ trương');
  await page.locator('[data-pager="kdt"] .pgn[data-pg="3"]').click();
  await expect(page.locator('.vtable tbody tr')).toHaveCount(1);
  await expect(row(page, 'KĐT-2026-0012').locator('.vbadge')).toHaveText('Hoàn thành phê duyệt');
  await expect(row(page, 'KĐT-2026-0012')).toContainText('138.500.000.000');
  await page.locator('[data-pager="kdt"] .pgn[data-pg="2"]').click();
  await expect(row(page, 'KĐT-2026-0018')).toContainText('Thông thường'); // T56 Q7
  expect(await mainText(page)).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('SCR-54: tìm kiếm Enter và tìm kiếm nâng cao (Nhóm KĐT, Trạng thái)', async ({ page }) => {
  await fresh(page, '#/kdt');
  await page.locator('#kdt-kw').fill('smt');
  await page.locator('#kdt-kw').press('Enter');
  await expect(page.locator('.vtable tbody tr')).toHaveCount(2);
  await page.locator('[data-kl="adv"]').click();
  await expect(page.locator('#kdt-kw')).toHaveCount(0);
  await pick(page, 'kf-group', 'Chưa xác định');
  await page.locator('[data-kdt-adv] button[type="submit"]').click();
  // 0033, 0040 (chưa có hồ sơ), 0030 (bước 8), 0029 (bước 11–12) chưa qua bước 12.
  await expect(page.locator('.vtable tbody tr')).toHaveCount(4);
  await page.locator('[data-kl="reset"]').click();
  // Review 27/11 #147: Hoàn thành phê duyệt = 0012 (hồ sơ KĐT) + 0015 (gộp BM00).
  await pick(page, 'kf-stage', /^Hoàn thành phê duyệt$/);
  await page.locator('[data-kdt-adv] button[type="submit"]').click();
  await expect(page.locator('.vtable tbody tr')).toHaveCount(2);
  // #148, #150: không còn bộ lọc Loại KĐT (danh mục), Nhóm trạng thái; #149 Nhóm KĐT đổi tên Loại KĐT.
  await expect(page.locator('[data-kdt-adv] label', { hasText: /^Nhóm trạng thái$|^Nhóm KĐT$/ })).toHaveCount(0);
  await expect(page.locator('[data-vsel="kf-type"]')).toHaveCount(0);
  await expect(page.locator('[data-kdt-adv] label', { hasText: /^Mức độ KĐT$/ })).toHaveCount(1); // người dùng 28/11
  expect(page.errors).toEqual([]);
});

test('SCR-55: Thêm mới — bắt buộc, không có trường Quy trình, Lưu không start quy trình, mã KĐT-2026-0032', async ({ page }) => {
  await fresh(page, '#/kdt');
  await page.locator('.pg-head [data-go="kdt/create"]').click();
  await expect(page).toHaveURL(/#\/kdt\/create$/);
  await expect(page.locator('.pg-title')).toHaveText('Thêm mới khoản đầu tư');
  await expect(page.locator('main label', { hasText: /^Quy trình$/ })).toHaveCount(0);
  await page.locator('#k-save').click();
  await expect(page.locator('.vfield.invalid .msg')).toHaveText(['Bạn cần chọn Đề tài / dự án.', 'Bạn cần nhập Tên KĐT.', 'Bạn cần chọn Lĩnh vực.', 'Bạn cần chọn Tính chất tài sản.']); // [30/11 #206] Loại khoản đầu tư khoá, hệ thống điền theo đề tài
  await expect(page.locator('[data-vsel="k-type"]')).toHaveClass(/dis/);
  await page.locator('#k-title').fill('Đầu tư hệ thống đo kiểm OTA tích hợp phục vụ nhiệm vụ KHCN 5G-A');
  // D-45: chọn nhiệm vụ / đề tài → Lĩnh vực mặc định theo nhiệm vụ
  await pick(page, 'k-nv', 'DT-KHCN-2027-002');
  await expect(page.locator('[data-vsel="k-field"]')).toContainText('Viễn thông - CNTT');
  await expect(page.locator('[data-vsel="k-type"]')).toContainText('Khoa học công nghệ'); // #206 (Q-KDT-06): tự điền theo Loại đề tài KHCN
  await pick(page, 'k-nature', 'Cần tích hợp');
  // Review 27/11 #126, #128: Tổng mức vốn dự kiến hệ thống tự điền = Σ Giá trị dự tính (VNĐ), không nhập tay.
  await expect(page.locator('#k-est')).toBeDisabled();
  const sum = await page.evaluate(() => [...document.querySelectorAll('[data-kc-cval]')].reduce((a, i) => a + Number(i.value.replace(/\./g, '').replace(',', '.')), 0));
  expect(sum).toBeGreaterThan(0);
  await expect(page.locator('#k-est')).toHaveValue(Math.round(sum).toLocaleString('vi-VN'));
  await page.locator('#k-save').click();
  await expect(page).toHaveURL(/#\/kdt$/);
  expect(await lastToast(page)).toContain('Thêm mới khoản đầu tư thành công');
  await expect(page.locator('.vtable tbody tr').first()).toContainText('KĐT-2026-0032');
  await expect(page.locator('.vtable tbody tr').first().locator('.vbadge')).toHaveText('Chưa khởi tạo');
  expect(await page.evaluate(() => Flow.findKdt('KĐT-2026-0032').est)).toBeCloseTo(sum / 1e9, 6); // lưu tỷ đồng, ô hiện VNĐ
  await expect(page.locator('.vtable tbody tr').first()).toContainText('DT-KHCN-2027-002 — Đề tài phát triển trạm 5G-Advanced năm 2027');
  expect(await page.evaluate(() => Flow.state.status)).toBe('new');
  // Lưu trên trình duyệt; xoá được khi chưa có hồ sơ.
  await page.reload();
  await row(page, 'KĐT-2026-0032').locator('[data-del-kdt]').click();
  await page.locator('.vconfirm #cf-ok').click();
  expect(await lastToast(page)).toContain('Xóa khoản đầu tư thành công');
  await expect(row(page, 'KĐT-2026-0032')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('SCR-56 / SCR-55 sửa: chi tiết, 3 yếu tố phân luồng khoá khi đã có hồ sơ, danh sách hồ sơ và tài liệu', async ({ page }) => {
  await fresh(page, '#/kdt');
  await page.locator('[data-pager="kdt"] .pgn[data-pg="3"]').click();
  await row(page, 'KĐT-2026-0012').locator('td').nth(4).click();
  await expect(page).toHaveURL(/#\/kdt\/K%C4%90T-2026-0012$/);
  await expect(page.locator('.pg-title')).toHaveText('Xem chi tiết khoản đầu tư');
  await expect(page.locator('.ginfo')).toContainText('Mức độ KĐTĐơn giản'); // T56 Q7; người dùng 28/11: Nhóm KĐT → Mức độ KĐT
  await expect(page.locator('.ginfo')).toContainText('BM01→BM03');
  // Review 28/11 #207, #208, #210: bỏ Loại, Tổng mức vốn hiệu lực; thêm Cấp phê duyệt.
  await expect(page.locator('.ginfo')).toContainText('Cấp phê duyệt');
  await expect(page.locator('.ginfo')).not.toContainText('Tổng mức vốn hiệu lực');
  // T45 (D-103): hồ sơ chủ trương + hồ sơ phê duyệt KĐT.
  await expect(page.locator('[data-kdt-profiles] tbody tr')).toHaveCount(2);
  await expect(page.locator('[data-kdt-profiles] tbody')).toContainText('Chủ trương KĐT');
  await expect(page.locator('[data-kdt-profiles] tbody')).toContainText('HS-2026-0012-2');
  await expect(page.locator('[data-kdt-profiles] .vcard-h [data-go$="/tao-ho-so"]')).toHaveCount(0);
  await page.locator('[data-dtab="tai-lieu"]').click(); // 12/11: văn bản ở tab Tài liệu & văn bản
  await expect(page.locator('main')).toContainText('BM-18 Quyết định phê duyệt KĐT');
  await page.locator('[data-dtab="info"]').click();
  // Review 28/11 #203: KĐT Hoàn thành phê duyệt không sửa được; KĐT Dừng xử lý chủ trương sửa được, 3 yếu tố khoá vì đã có hồ sơ.
  await expect(page.locator('.pg-head [data-go$="/edit"]')).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#/kdt/' + encodeURIComponent('KĐT-2026-0021'); });
  await page.locator('.pg-head [data-go$="/edit"]').click();
  await expect(page.locator('.pg-title')).toHaveText('Chỉnh sửa khoản đầu tư');
  await expect(page.locator('[data-vsel="k-field"]')).toHaveClass(/(^|\s)dis(\s|$)/);
  // KĐT chuyển MS14: hai hồ sơ, hồ sơ MS13 đã chuyển luồng.
  await page.evaluate(() => { location.hash = '#/kdt/' + encodeURIComponent('KĐT-2026-0018'); });
  await expect(page.locator('[data-kdt-profiles] tbody tr')).toHaveCount(2);
  await expect(page.locator('[data-kdt-profiles]')).toContainText('Kết thúc — đã chuyển quy trình'); // review 27/11 #177
  await expect(page.locator('[data-kdt-profiles]')).toContainText('Thông thường'); // T56 Q7
  expect(await mainText(page)).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('Tạo hồ sơ KĐT (khuôn SCR-25): ô KĐT, Quy trình khoá; Lưu start MS13, mở bước 01; KĐT đang có hồ sơ thì chặn', async ({ page }) => {
  await fresh(page, '#/kdt/' + encodeURIComponent('KĐT-2026-0033') + '/edit');
  await page.locator('[data-kdt-profiles] .vcard-h [data-go$="/tao-ho-so"]').click();
  await expect(page.locator('.pg-title')).toHaveText('Thêm mới hồ sơ chủ trương KĐT');
  await expect(page.locator('#kc-name')).toHaveValue('Mở rộng dây chuyền SMT cho nhà máy sản xuất thử nghiệm');
  await expect(page.locator('#kc-proc')).toBeDisabled();
  await expect(page.locator('#kc-proc')).toHaveValue(/MS13 · MS14 · MS15/);
  await expect(page.locator('[data-vsel="kc-kdt"]')).toContainText('KĐT-2026-0033');
  await page.locator('#kc-draft').click();
  // Lưu nháp (khuôn SCR-96) = start quy trình MS13, việc bước 01 của người tạo còn mở — mở lại màn Lập hồ sơ chủ trương KĐT.
  await expect(page).toHaveURL(/#\/task\//);
  await expect(page.locator('.pg-title')).toHaveText('Lập hồ sơ chủ trương KĐT');
  await expect(page.locator('[data-vsel="kc-kdt"]')).toContainText('KĐT-2026-0033');
  await page.evaluate(() => { location.hash = '#/kdt/' + encodeURIComponent('KĐT-2026-0033') + '/edit'; });
  const r = page.locator('[data-kdt-profiles] tbody tr');
  await expect(r).toHaveCount(1);
  await expect(r).toContainText('HS-2026-0033');
  await expect(r).toContainText('Chưa xác định nhóm');
  await expect(r).toContainText('Chọn căn cứ và nội dung KĐT');
  await expect(r.locator('.vbadge')).toHaveText('Bản nháp'); // review 27/11 #142: Lưu nháp, việc bước 01 chưa Gửi
  // Review 28/11 #203: KĐT đang thực hiện chủ trương không sửa được — /edit mở Chi tiết, không có Chỉnh sửa.
  await expect(page.locator('.pg-title')).toHaveText('Xem chi tiết khoản đầu tư');
  await expect(page.locator('.pg-head [data-go$="/edit"]')).toHaveCount(0);
  // Đã có hồ sơ đang xử lý → không tạo thêm.
  await page.evaluate(() => { location.hash = '#/kdt/' + encodeURIComponent('KĐT-2026-0033') + '/tao-ho-so'; });
  await page.locator('#kc-draft').click();
  await expect(page.locator('.vfield.invalid .msg')).toHaveText('Khoản đầu tư đang có hồ sơ đang xử lý.');
  await page.evaluate(() => { location.hash = '#/kdt'; });
  await expect(row(page, 'KĐT-2026-0033').locator('.vbadge')).toHaveText('Đang thực hiện chủ trương');
  expect(page.errors).toEqual([]);
});

test('T18 B1: trích MS13 bản 12/10 — 78 bước, 36 cổng, 9 sự kiện, 152 mũi tên; thẩm quyền, cổng phân luồng, gộp, vòng, khối ký chung đúng vị trí', async ({ page }) => {
  await fresh(page, '#/kdt');
  const f = await page.evaluate(() => {
    const x = window.BPMN_FLOWS.MS13;
    const gw = (name) => Object.keys(x.gateways).find((k) => x.gateways[k].name.startsWith(name));
    const out = (k) => x.edges.filter((e) => e[0] === k).map((e) => [e[1], e[2]]);
    return { page: x.page, tasks: Object.keys(x.tasks).length, gws: Object.keys(x.gateways).length, evs: Object.keys(x.events).length, edges: x.edges.length,
      t13: [x.tasks['13'].name, x.tasks['13'].type], and: Object.keys(x.gateways).filter((k) => x.gateways[k].kind === 'and').length,
      ms13: out(gw('Tổng mức vốn thực tế thuộc MS13')), gop: out(gw('Đủ 03 điều kiện lập hồ sơ gộp')), vong: out(gw('Hồ sơ đã thống nhất thuộc vòng nào')),
      after13: out('13'), sign: out(gw('Hồ sơ Mật')), starts: Object.keys(x.events).filter((k) => x.events[k].kind === 'start'),
      fam: [D.familyOf('MS01.03'), D.familyOf('MS13'), D.familyOf(null)], diagram: !!(window.BPMN_DIAGRAMS || {}).MS13 };
  });
  expect(f.page).toBe('MS13');
  expect([f.tasks, f.gws, f.evs, f.edges]).toEqual([78, 36, 9, 152]);
  expect(f.t13).toEqual(['Xác định thẩm quyền phê duyệt', 'service']);
  expect(f.and).toBe(2);
  expect(f.after13.length).toBe(1);
  expect(f.ms13.map((e) => e[1]).sort()).toEqual(['Không thuộc MS13', 'Thuộc MS13']);
  expect(f.gop.map((e) => e[0]).sort()).toEqual(['18', '39']);
  expect(f.vong.map((e) => e[0]).sort()).toEqual(['46', '55', 'G30']);
  expect(f.sign.map((e) => e[0]).sort()).toEqual(['75', '77']);
  expect(f.starts.sort()).toEqual(['S', 'S2']);
  expect(f.fam).toEqual(['MS01', 'MS13', 'MS01']);
  expect(f.diagram).toBe(true);
  expect(page.errors).toEqual([]);
});
