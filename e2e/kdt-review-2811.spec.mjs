// Kho comment review 28/11/2026 — KĐT (huylx4 #189, #203–#225).
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 90_000 });
const go = (page, h) => page.evaluate((x) => { location.hash = x; }, h);
const enc = encodeURIComponent;

test('#203: Sửa / Xoá theo trạng thái KĐT; #210 Cấp phê duyệt; #207, #208 bỏ Loại, Tổng mức vốn hiệu lực', async ({ page }) => {
  await fresh(page, '#/kdt');
  const st = await page.evaluate(() => Object.fromEntries(Flow.kdtAll().map((x) => [x.code, Kdt.stOf(x)])));
  for (const [code, s] of Object.entries(st).slice(0, 10)) {
    const r = page.locator('main tbody tr', { has: page.locator(`[data-code="${code}"], a.link`, { hasText: code }) }).first();
    if (!(await r.count())) continue;
    await expect(r.locator('[aria-label="Sửa"]')).toHaveCount(['DRAFT', 'NEW', 'CT_STOP'].includes(s) ? 1 : 0);
    await expect(r.locator('[aria-label="Xoá"]')).toHaveCount(['DRAFT', 'NEW'].includes(s) ? 1 : 0);
  }
  await go(page, '#/kdt/' + enc('KĐT-2026-0039'));
  const gi = page.locator('main section.gen');
  await expect(gi).toContainText('Cấp phê duyệt');
  await expect(gi).not.toContainText('Tổng mức vốn hiệu lực');
  await expect(page.locator('.pg-head [data-go$="/edit"]')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('#211, #212: Danh sách hồ sơ chủ trương bỏ lọc Khối đơn vị, cột Nhánh hồ sơ; #213–#216 Thêm mới hồ sơ chủ trương', async ({ page }) => {
  await fresh(page, '#/ho-so-ct-kdt');
  expect(await page.locator('main .vtable thead th').allInnerTexts()).not.toContain('Nhánh hồ sơ');
  await page.locator('[data-hk="adv"]').click();
  await expect(page.locator('main form.adv')).not.toContainText('Khối đơn vị');
  await go(page, '#/ho-so-ct-kdt/create');
  await expect(page.locator('main label', { hasText: /^Lĩnh vực$/ })).toHaveCount(1);
  await expect(page.locator('main label', { hasText: 'Lĩnh vực đầu tư' })).toHaveCount(0);
  // #214, #215 (chỉ xem — theo KĐT đã chọn) thay bởi T113 B1b (D-175): không còn Chỉnh sửa KĐT nên hồ sơ chủ trương nhập Lĩnh vực, Tính chất tài sản.
  await expect(page.locator('[data-vsel="kc-field"]')).not.toHaveClass(/(^|\s)dis(\s|$)/);
  await expect(page.locator('[data-vsel="kc-nature"]')).not.toHaveClass(/(^|\s)dis(\s|$)/);
  await page.locator('[data-vsel="kc-tscd"]').click();
  await page.locator('.vsel-panel [data-opt="Có"]').click();
  await expect(page.locator('[data-vsel="kc-tscd"]')).toContainText('Có');
  expect(page.errors).toEqual([]);
});

test('#217–#225: Chi tiết hồ sơ KĐT có tab như Chi tiết KĐT; Thông tin chung bỏ Nhánh hồ sơ, Mã KĐT, Phạm vi; Người tạo, Tổng mức vốn dự kiến, Lĩnh vực, Tính chất tài sản, Hình thành TSCĐ', async ({ page }) => {
  await fresh(page, '#/ho-so-kdt/HS-2026-0039');
  const tabs = await page.locator('main .dx-tabs .tab').allInnerTexts();
  for (const t of ['Thông tin chung', 'Tiến trình', 'Căn cứ & hạng mục', 'Rà soát tồn kho', 'Yêu cầu báo giá', 'Phân loại & định danh', 'Tài liệu & văn bản', 'Thành phần tham gia']) expect(tabs).toContain(t);
  const gi = page.locator('main section.gen').first();
  for (const t of ['Nhánh hồ sơ', 'Mã KĐT', 'Phạm vi', 'Người phụ trách', 'Tổng mức vốn thực tế']) await expect(gi).not.toContainText(t);
  for (const t of ['Loại hồ sơChủ trương KĐT', 'Người tạo', 'Tổng mức vốn dự kiến', 'Lĩnh vực', 'Tính chất tài sản', 'Hình thành TSCĐ']) await expect(gi).toContainText(t);
  await page.locator('[data-dtab="phan-loai"]').click();
  await expect(page.locator('main section.vcard', { has: page.locator('h3', { hasText: 'Kết quả phân loại' }) })).not.toContainText('Nhánh hồ sơ');
  // Người dùng 28/11: Quy trình + Lịch sử hồ sơ ở tab Tiến trình (như Chi tiết ĐXMS); Thông tin chung không còn hai khối này.
  await page.locator('[data-dtab="info"]').click();
  await expect(page.locator('main')).not.toContainText('Lịch sử hồ sơ');
  await page.locator('[data-dtab="tien-trinh"]').click();
  await expect(page.locator('main')).toContainText('Lịch sử hồ sơ');
  await expect(page.locator('main section.vcard h3', { hasText: 'Quy trình' })).toHaveCount(1);
  // Xem BPMN → Xem quy trình quay về tab Tiến trình.
  await page.locator('.pg-head .r .vbtn', { hasText: 'Xem BPMN' }).click();
  await page.locator('.pg-head .r .vbtn', { hasText: 'Xem quy trình' }).click();
  await expect(page.locator('main .dx-tabs .tab.on')).toHaveText('Tiến trình');
  await page.locator('[data-dtab="info"]').click();
  await expect(page.locator('main .dx-tabs .tab.on')).toHaveText('Thông tin chung');
  expect(page.errors).toEqual([]);
});

test('#226: Chi tiết hồ sơ phê duyệt KĐT có tab Thông tin chung, Tài liệu & văn bản, Thành phần tham gia', async ({ page }) => {
  await fresh(page, '#/ho-so-kdt/HS-2026-0039-2');
  await expect(page.locator('main .dx-tabs .tab')).toHaveText(['Thông tin chung', 'Tiến trình', 'Tài liệu & văn bản', 'Thành phần tham gia']);
  await page.locator('[data-dtab="tai-lieu"]').click();
  await expect(page.locator('main')).toContainText('Danh sách tài liệu');
  await page.locator('[data-dtab="thanh-phan"]').click();
  await page.locator('[data-dtab="info"]').click();
  await expect(page.locator('main section.gen').first()).toContainText('Loại hồ sơPhê duyệt KĐT');
  expect(page.errors).toEqual([]);
});
