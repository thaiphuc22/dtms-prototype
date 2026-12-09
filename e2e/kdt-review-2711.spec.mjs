// Kho comment review 27/11/2026 — cụm Khoản đầu tư (huylx4 #123–#159, minhnh57 #99, #102, Nhi #157, #158).
// Các điểm chưa có ở spec cũ: (T113 B1b — trên màn Thêm mới hồ sơ chủ trương, bỏ SCR-55) bỏ Loại / Hình thức trình ký, khoảng ngày, Lưu nháp → KĐT chưa sinh, Danh sách / Chi tiết KĐT, Danh sách hồ sơ (Loại KĐT, trạng thái Bản nháp).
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

// T113 B1b (D-175): Thêm mới / Chỉnh sửa KĐT (SCR-55) bỏ — các điểm của form KĐT kiểm trên màn Thêm mới hồ sơ chủ trương (nơi nhập các trường này).
test('#125–#128, #99, #102: Thêm mới hồ sơ chủ trương — bỏ Loại, Hình thức trình ký, Loại biểu mẫu; Thời gian là khoảng ngày; Tổng mức vốn VNĐ tự tính', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt/create');
  const lab = (t) => page.locator('main .vfield > .lr label', { hasText: new RegExp(`^${t}$`) });
  await expect(lab('Loại')).toHaveCount(0);
  await expect(lab('Hình thức trình ký')).toHaveCount(0);
  await expect(lab('Loại biểu mẫu')).toHaveCount(0); // Review 28/11 #209
  // Người dùng 28/11: trường danh mục giữ tên Loại khoản đầu tư (QT-8.6.5).
  await expect(lab('Loại khoản đầu tư')).toHaveCount(1);
  await expect(lab('Loại KĐT')).toHaveCount(0);
  await expect(lab('Phân loại KĐT')).toHaveCount(0);
  await expect(lab('Tổng mức vốn dự kiến \\(VNĐ\\)')).toHaveCount(1);
  await expect(page.locator('#kc-xest')).toBeDisabled();
  // Chọn đề tài → hệ thống bóc tách → Tổng mức vốn dự kiến tự điền; sửa Giá trị dự tính thì cập nhật tại chỗ.
  await first(page, 'kc-nv');
  await page.locator('[data-kc-cval]').first().fill('2');
  const sum = await page.evaluate(() => [...document.querySelectorAll('[data-kc-cval]')].reduce((a, i) => a + Number(i.value.replace(/\./g, '').replace(',', '.')), 0));
  await expect(page.locator('#kc-xest')).toHaveValue(Math.round(sum).toLocaleString('vi-VN'));
  // Khoảng ngày: Ngày kết thúc trước Ngày bắt đầu → báo lỗi.
  await page.locator('#kc-name').fill('Đầu tư hệ thống kiểm thử anten mảng pha');
  await page.locator('#kc-kdtname').fill('Đầu tư hệ thống kiểm thử anten mảng pha'); // #594: Tên khoản đầu tư bắt buộc
  await page.locator('#kc-start').fill('01/03/2027');
  await page.locator('#kc-end').fill('01/02/2027');
  await page.locator('#kc-save').click();
  await expect(page.locator('.vrange .msg')).toHaveText('Ngày kết thúc phải sau hoặc bằng Ngày bắt đầu.');
  expect(page.errors).toEqual([]);
});

test('#147 → T113 B1b (Q10): Lưu nháp hồ sơ chủ trương chỉ cần Tên hồ sơ; KĐT chưa sinh — không ở Danh sách KĐT tới khi Gửi', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt/create');
  await page.locator('#kc-draft').click();
  await expect(page.locator('.vfield.invalid .msg')).toHaveText(['Bạn cần nhập Tên hồ sơ.', 'Bạn cần nhập Tên khoản đầu tư.']); // #594
  await page.locator('#kc-name').fill('Đầu tư phòng đo tương thích điện từ (nháp)');
  await page.locator('#kc-kdtname').fill('Đầu tư phòng đo tương thích điện từ (nháp)'); // #594: Tên khoản đầu tư bắt buộc
  await page.locator('#kc-start').fill('01/01/2027');
  await page.locator('#kc-end').fill('31/12/2027');
  await page.locator('#kc-draft').click();
  await expect(page).toHaveURL(/#\/task\//);
  const code = await page.evaluate(() => Flow.kdtAll()[0].code);
  expect(await page.evaluate((c) => [Flow.findKdt(c).period, Kdt.shown(Flow.findKdt(c))], code)).toEqual(['01/01/2027 – 31/12/2027', false]);
  await go(page, '#/kdt');
  await expect(row(page, code)).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('#123, #145: Danh sách KĐT mở hồ sơ từ cột Hồ sơ chủ trương / phê duyệt; Chi tiết KĐT ghi trạng thái mới, Mức độ KĐT, Loại khoản đầu tư', async ({ page }) => {
  await fresh(page, '#/kdt');
  const r = row(page, 'KĐT-2026-0039'); // T113 B1b: bỏ cột Thao tác — cột Hồ sơ chủ trương / phê duyệt là ô 7, 8
  await expect(r.locator('td').nth(7).locator('a')).toHaveText('HS-2026-0039');
  await expect(r.locator('td').nth(7).locator('[data-hs-st]')).toHaveText('Hoàn thành'); // [30/11 #247] trạng thái dòng 2
  await expect(r.locator('td').nth(8).locator('[data-hs-st]')).toHaveText('Đang xử lý'); // [30/11 #248]
  await r.locator('td').nth(8).locator('a').click();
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
  // T113 B1b: hồ sơ chủ trương mới không chọn KĐT; Lưu nháp → Bản nháp, Gửi → Đang xử lý, KĐT sinh (Đang thực hiện chủ trương).
  await go(page, '#/ho-so-ct-kdt/create');
  await page.locator('#kc-name').fill('Đầu tư hệ thống đo kiểm OTA tích hợp');
  await page.locator('#kc-kdtname').fill('Đầu tư hệ thống đo kiểm OTA tích hợp'); // #594: Tên khoản đầu tư bắt buộc
  await first(page, 'kc-nv');
  await first(page, 'kc-field');
  await first(page, 'kc-nature');
  await page.locator('#kc-draft').click();
  await expect(page).toHaveURL(/#\/task\//);
  const task = page.url();
  await go(page, '#/ho-so-ct-kdt');
  await expect(row(page, 'HS-2026-0032').locator('.vbadge')).toHaveText('Bản nháp');
  await page.goto(task);
  await page.locator('#kc-save').click();
  expect(await lastToast(page)).toContain('Gửi thành công');
  await go(page, '#/ho-so-ct-kdt');
  await expect(row(page, 'HS-2026-0032').locator('.vbadge')).toHaveText('Đang xử lý');
  await go(page, '#/kdt');
  await expect(row(page, 'KĐT-2026-0032').locator('.vbadge')).toHaveText('Đang thực hiện chủ trương');
  expect(page.errors).toEqual([]);
});

test('Nhi #166, #174, #182 + huylx4 #361 (09/12): Mã HS phê duyệt ở Danh sách hồ sơ phê duyệt (cột, bộ lọc) và Tài liệu phê duyệt KĐT; bỏ bộ lọc Luồng khác chủ trương', async ({ page }) => {
  await fresh(page, '#/ho-so-pd-kdt');
  await page.locator('[data-hk="adv"]').click();
  await expect(page.locator('.adv label', { hasText: /^Mã HS phê duyệt$/ })).toHaveCount(1);
  await expect(page.locator('[data-vsel="hkf-lech"]')).toHaveCount(0);
  await go(page, '#/tai-lieu-pd-kdt');
  await expect(page.locator('main .vtable thead th', { hasText: /^Mã HS phê duyệt$/ })).toHaveCount(1);
  await go(page, '#/tai-lieu-ct-kdt');
  await expect(page.locator('main .vtable thead th', { hasText: /^Mã hồ sơ$/ })).toHaveCount(1);
  expect(page.errors).toEqual([]);
});

test('#123: cột Hồ sơ chủ trương khi không có hồ sơ hiệu lực — hồ sơ gần nhất kèm trạng thái; nhiều hồ sơ thì +n và danh sách khi di chuột', async ({ page }) => {
  await fresh(page, '#/kdt');
  await page.locator('[data-pager="kdt"] .pgn[data-pg="2"]').click();
  // 0021: một hồ sơ chủ trương đã dừng (không hiệu lực).
  const c21 = row(page, 'KĐT-2026-0021').locator('td').nth(7);
  // [30/11 #247, #248] trạng thái hồ sơ ở dòng 2 của ô (trước: "HS-2026-0021 (Dừng xử lý)" trên một dòng).
  await expect(c21.locator('a')).toHaveText('HS-2026-0021');
  await expect(c21.locator('[data-hs-st]')).toHaveText('Dừng xử lý');
  // 0018: hồ sơ MS13 đã chuyển quy trình + hồ sơ mới đang xử lý → hồ sơ hiệu lực, +1, danh sách khi di chuột.
  const c18 = row(page, 'KĐT-2026-0018').locator('td').nth(7);
  await expect(c18.locator('span[title]').first()).toHaveText('HS-2026-0019 +1');
  await expect(c18.locator('[data-hs-st]')).toHaveText('Đang xử lý');
  await expect(c18.locator('span[title]').first()).toHaveAttribute('title', 'Các hồ sơ: HS-2026-0019 (Đang xử lý); HS-2026-0018 (Dừng xử lý)');
  // Chưa có hồ sơ phê duyệt → "-".
  await expect(row(page, 'KĐT-2026-0021').locator('td').nth(8)).toHaveText('-');
  expect(page.errors).toEqual([]);
});
