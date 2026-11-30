// Kho comment review 27/11/2026 — cụm Khoản đầu tư (huylx4 #123–#159, minhnh57 #99, #102, Nhi #157, #158).
// Các điểm chưa có ở spec cũ: Thêm mới KĐT (bỏ Loại / Hình thức trình ký, Loại biểu mẫu ≠ Loại KĐT, khoảng ngày, Lưu nháp → Bản nháp),
// KĐT Bản nháp không lập được hồ sơ chủ trương, Danh sách / Chi tiết KĐT, Danh sách hồ sơ (Loại KĐT, trạng thái Bản nháp).
import { test, expect } from '@playwright/test';
import { fresh, lastToast } from './helpers.mjs';

test.describe.configure({ timeout: 90_000 });
const go = (page, h) => page.evaluate((x) => { location.hash = x; }, h);
const row = (page, code) => page.locator('.vtable tbody tr', { hasText: code });
const first = async (page, id) => {
  await page.locator(`[data-vsel="${id}"]`).click();
  await page.locator('.vsel-panel .vsel-opt').first().click();
  if (await page.locator('.vsel-panel').count()) await page.keyboard.press('Escape');
};

test('#125–#128, #99, #102: Thêm mới KĐT — bỏ Loại, Hình thức trình ký; Loại biểu mẫu và Mức độ KĐT tách hai ô; Thời gian là khoảng ngày; Tổng mức vốn VNĐ tự tính', async ({ page }) => {
  await fresh(page, '#/kdt/create');
  const lab = (t) => page.locator('main .vfield > .lr label', { hasText: new RegExp(`^${t}$`) });
  await expect(lab('Loại')).toHaveCount(0);
  await expect(lab('Hình thức trình ký')).toHaveCount(0);
  await expect(lab('Loại biểu mẫu (Nhóm KĐT)')).toHaveCount(0);
  await expect(page.locator('#k-tpl')).toHaveCount(0); // Review 28/11 #209: bỏ Loại biểu mẫu ở form KĐT
  await expect(page.locator('#k-form')).toHaveValue(/^Chưa xác định/);
  await expect(lab('Loại biểu mẫu')).toHaveCount(0); // Review 28/11 #209
  // Người dùng 28/11: Đơn giản / Thông thường / Phức tạp = Mức độ KĐT; trường danh mục giữ tên Loại khoản đầu tư (QT-8.6.5).
  await expect(lab('Mức độ KĐT')).toHaveCount(1);
  await expect(lab('Loại khoản đầu tư')).toHaveCount(1);
  await expect(lab('Loại KĐT')).toHaveCount(0);
  await expect(lab('Phân loại KĐT')).toHaveCount(0);
  await expect(lab('Tổng mức vốn dự kiến \\(VNĐ\\)')).toHaveCount(1);
  await expect(page.locator('#k-est')).toBeDisabled();
  // Chọn đề tài → hệ thống bóc tách → Tổng mức vốn dự kiến tự điền; sửa Giá trị dự tính thì cập nhật tại chỗ.
  await first(page, 'k-nv');
  await page.locator('[data-kc-cval]').first().fill('2');
  const sum = await page.evaluate(() => [...document.querySelectorAll('[data-kc-cval]')].reduce((a, i) => a + Number(i.value.replace(/\./g, '').replace(',', '.')), 0));
  await expect(page.locator('#k-est')).toHaveValue(Math.round(sum).toLocaleString('vi-VN'));
  // Khoảng ngày: Ngày kết thúc trước Ngày bắt đầu → báo lỗi.
  await page.locator('#k-title').fill('Đầu tư hệ thống kiểm thử anten mảng pha');
  await page.locator('#k-start').fill('01/03/2027');
  await page.locator('#k-end').fill('01/02/2027');
  await page.locator('#k-save').click();
  await expect(page.locator('.vrange .msg')).toHaveText('Ngày kết thúc phải sau hoặc bằng Ngày bắt đầu.');
  expect(page.errors).toEqual([]);
});

test('#147, #146: Lưu nháp KĐT → Bản nháp, không lập được hồ sơ chủ trương; Lưu đủ trường → Chưa khởi tạo', async ({ page }) => {
  await fresh(page, '#/kdt/create');
  await page.locator('#k-draft').click();
  await expect(page.locator('.vfield.invalid .msg')).toHaveText(['Bạn cần nhập Tên KĐT.']);
  await page.locator('#k-title').fill('Đầu tư phòng đo tương thích điện từ (nháp)');
  await page.locator('#k-start').fill('01/01/2027');
  await page.locator('#k-end').fill('31/12/2027');
  await page.locator('#k-draft').click();
  await expect(page).toHaveURL(/#\/kdt$/);
  expect(await lastToast(page)).toContain('Lưu nháp khoản đầu tư thành công');
  const code = await page.evaluate(() => Flow.kdtAll()[0].code);
  await expect(row(page, code).locator('.vbadge')).toHaveText('Bản nháp');
  expect(await page.evaluate((c) => [Flow.findKdt(c).period, Flow.findKdt(c).draft], code)).toEqual(['01/01/2027 – 31/12/2027', true]);
  // Bản nháp không có trong ô Khoản đầu tư của Thêm mới hồ sơ chủ trương.
  await go(page, '#/ho-so-ct-kdt/create');
  await page.locator('[data-vsel="kc-kdt"]').click();
  await expect(page.locator(`.vsel-panel [data-opt="${code}"]`)).toHaveCount(0);
  await page.keyboard.press('Escape');
  // Chỉnh sửa nháp: còn nút Lưu nháp; Lưu đủ trường → Chưa khởi tạo.
  await go(page, '#/kdt/' + encodeURIComponent(code) + '/edit');
  await expect(page.locator('#k-draft')).toHaveCount(1);
  await expect(page.locator('#k-start')).toHaveValue('01/01/2027');
  await first(page, 'k-nv');
  await first(page, 'k-unit');
  await first(page, 'k-field');
  if (!(await page.locator('[data-vsel="k-type"].dis').count())) await first(page, 'k-type'); // #206: tự điền khi suy được từ đề tài
  await first(page, 'k-nature');
  await page.locator('#k-save').click();
  await expect(page).toHaveURL(/#\/kdt$/);
  await expect(row(page, code).locator('.vbadge')).toHaveText('Chưa khởi tạo');
  await go(page, '#/kdt/' + encodeURIComponent(code) + '/edit');
  await expect(page.locator('#k-draft')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('#123, #145: Danh sách KĐT mở hồ sơ từ cột Hồ sơ chủ trương / phê duyệt; Chi tiết KĐT ghi trạng thái mới, Mức độ KĐT, Loại khoản đầu tư', async ({ page }) => {
  await fresh(page, '#/kdt');
  const r = row(page, 'KĐT-2026-0039');
  await expect(r.locator('td').nth(8).locator('a')).toHaveText('HS-2026-0039');
  await expect(r.locator('td').nth(8).locator('[data-hs-st]')).toHaveText('Hoàn thành'); // [30/11 #247] trạng thái dòng 2
  await expect(r.locator('td').nth(9).locator('[data-hs-st]')).toHaveText('Đang xử lý'); // [30/11 #248]
  await r.locator('td').nth(9).locator('a').click();
  await expect(page).toHaveURL(/#\/ho-so-kdt\/HS-2026-0039-2$/);
  await go(page, '#/kdt/' + encodeURIComponent('KĐT-2026-0012'));
  const gi = page.locator('.ginfo').first();
  await expect(gi).toContainText('Trạng tháiHoàn thành phê duyệt');
  await expect(gi).toContainText('Mức độ KĐTĐơn giản');
  await expect(gi).toContainText('Loại khoản đầu tư');
  await expect(gi).not.toContainText('Loại KĐT');
  await expect(gi).not.toContainText('Nhóm KĐT');
  expect(page.errors).toEqual([]);
});

test('#142, #145: Danh sách hồ sơ chủ trương — cột Mức độ KĐT; hồ sơ Lưu nháp là Bản nháp, Gửi thì Đang xử lý', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt');
  const ths = await page.locator('main .vtable thead th').allTextContents();
  expect(ths).toContain('Mức độ KĐT');
  expect(ths).not.toContain('Nhóm KĐT');
  await go(page, '#/ho-so-ct-kdt/create');
  await page.locator('[data-vsel="kc-kdt"]').click();
  await page.locator('.vsel-panel [data-opt="KĐT-2026-0033"]').click();
  await page.locator('#kc-draft').click();
  await expect(page).toHaveURL(/#\/task\//);
  await go(page, '#/ho-so-ct-kdt');
  await expect(row(page, 'HS-2026-0033').locator('.vbadge')).toHaveText('Bản nháp');
  await go(page, '#/kdt');
  await expect(row(page, 'KĐT-2026-0033').locator('.vbadge')).toHaveText('Đang thực hiện chủ trương');
  expect(page.errors).toEqual([]);
});

test('Nhi #166, #174, #182: Mã phê duyệt KĐT ở Danh sách hồ sơ phê duyệt (cột, bộ lọc) và Tài liệu phê duyệt KĐT; bỏ bộ lọc Luồng khác chủ trương', async ({ page }) => {
  await fresh(page, '#/ho-so-pd-kdt');
  await page.locator('[data-hk="adv"]').click();
  await expect(page.locator('.adv label', { hasText: /^Mã phê duyệt KĐT$/ })).toHaveCount(1);
  await expect(page.locator('[data-vsel="hkf-lech"]')).toHaveCount(0);
  await go(page, '#/tai-lieu-pd-kdt');
  await expect(page.locator('main .vtable thead th', { hasText: /^Mã phê duyệt KĐT$/ })).toHaveCount(1);
  await go(page, '#/tai-lieu-ct-kdt');
  await expect(page.locator('main .vtable thead th', { hasText: /^Mã hồ sơ$/ })).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test('#123: cột Hồ sơ chủ trương khi không có hồ sơ hiệu lực — hồ sơ gần nhất kèm trạng thái; nhiều hồ sơ thì +n và danh sách khi di chuột', async ({ page }) => {
  await fresh(page, '#/kdt');
  await page.locator('[data-pager="kdt"] .pgn[data-pg="2"]').click();
  // 0021: một hồ sơ chủ trương đã dừng (không hiệu lực).
  const c21 = row(page, 'KĐT-2026-0021').locator('td').nth(8);
  // [30/11 #247, #248] trạng thái hồ sơ ở dòng 2 của ô (trước: "HS-2026-0021 (Dừng xử lý)" trên một dòng).
  await expect(c21.locator('a')).toHaveText('HS-2026-0021');
  await expect(c21.locator('[data-hs-st]')).toHaveText('Dừng xử lý');
  // 0018: hồ sơ MS13 đã chuyển quy trình + hồ sơ mới đang xử lý → hồ sơ hiệu lực, +1, danh sách khi di chuột.
  const c18 = row(page, 'KĐT-2026-0018').locator('td').nth(8);
  await expect(c18.locator('span[title]').first()).toHaveText('HS-2026-0019 +1');
  await expect(c18.locator('[data-hs-st]')).toHaveText('Đang xử lý');
  await expect(c18.locator('span[title]').first()).toHaveAttribute('title', 'Các hồ sơ: HS-2026-0019 (Đang xử lý); HS-2026-0018 (Đã chuyển quy trình)');
  // Chưa có hồ sơ phê duyệt → "-".
  await expect(row(page, 'KĐT-2026-0021').locator('td').nth(9)).toHaveText('-');
  expect(page.errors).toEqual([]);
});
