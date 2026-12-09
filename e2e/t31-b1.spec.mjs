// T31 B1 — K1 tìm kiếm nâng cao, K2 cột / Xuất Excel cho Danh sách KĐT (SCR-54) và Danh sách hồ sơ KĐT (SCR-75),
// theo IA-DXMS dòng 10–12, 19–21 (plan docs/dtms/prototype-T31-kdt-ia-chuan-bi.md §3; D-67). Giả lập P-190, P-191, P-192.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const pick = async (page, id, value) => {
  await page.locator(`[data-vsel="${id}"]`).evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.locator(`[data-vsel="${id}"]`).click();
  await page.locator(`.vsel-panel [data-opt="${value}"]`).click();
};
const rowCodes = (page) => page.locator('main .vtable tbody tr').evaluateAll((rs) => rs.map((r) => r.dataset.code).filter(Boolean));
const submit = (page) => page.locator('.adv button[type="submit"]').click({ force: true });
const dk = (s) => s.split('/').reverse().join('');

test('K1, K2: Danh sách KĐT — Khối → Đơn vị, Trạng thái, Ngày tạo; cột mới; Xuất Excel', async ({ page }) => {
  await fresh(page, '#/kdt');
  const ths = await page.locator('main .vtable thead th').allTextContents();
  expect(ths).toEqual(expect.arrayContaining(['Người tạo', 'Ngày tạo']));
  expect(ths).not.toContain('Ngày gửi thẩm định'); // Review 28/11 #189

  const dl = page.waitForEvent('download');
  await page.locator('[data-kl="export"]').click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe('danh-sach-khoan-dau-tu.csv');

  await page.locator('[data-kl="adv"]').click();
  // Review 28/11 #204: bỏ lọc Khối đơn vị; Đơn vị đề xuất chọn thẳng.
  await expect(page.locator('[data-vsel="kf-block"]')).toHaveCount(0);
  await pick(page, 'kf-unit', 'Nhà máy sản xuất thử nghiệm');
  await submit(page);
  const k3 = await rowCodes(page);
  expect(k3).toContain('KĐT-2026-0028'); // T113 B1b: KĐT-2026-0033 chưa có hồ sơ đã gửi nên không hiện
  const units = await page.evaluate((cs) => cs.map((c) => D.blockOf(Flow.findKdt(c).unit)), k3);
  expect(new Set(units)).toEqual(new Set(['Khối 3']));

  await page.locator('[data-kl="reset"]').click();
  // Review 27/11 #150: bỏ bộ lọc Nhóm trạng thái; lọc theo Trạng thái (8 giá trị, #147).
  await expect(page.locator('[data-vsel="kf-stGroup"]')).toHaveCount(0);
  await pick(page, 'kf-stage', 'PD_RUN');
  await page.keyboard.press('Escape');
  await submit(page);
  const pd = await rowCodes(page);
  expect(pd.length).toBeGreaterThan(0);
  const sts = await page.evaluate((cs) => cs.map((c) => Kdt.stOf(Flow.findKdt(c))), pd);
  for (const s of sts) expect(s).toBe('PD_RUN');

  await page.locator('[data-kl="reset"]').click();
  await page.locator('[data-kf="from"]').fill('15/09/2026');
  await submit(page);
  const late = await rowCodes(page);
  expect(late).toContain('KĐT-2026-0030');
  expect(late).not.toContain('KĐT-2026-0029');
  const created = await page.evaluate((cs) => cs.map((c) => Flow.findKdt(c).created), late);
  for (const c of created) expect(dk(c) >= '20260915').toBe(true);
  expect(page.errors).toEqual([]);
});

test('K1, K2: Danh sách hồ sơ KĐT — Số / Ngày tờ trình, lọc Trạng thái (review 27/11 bỏ lọc CQCM / thẩm định); Xuất Excel', async ({ page }) => {
  // T45 §1.7: #/ho-so-kdt chuyển sang Danh sách hồ sơ chủ trương KĐT (cột Phạm vi trước Tên hồ sơ → Số tờ trình ở cột 13).
  await fresh(page, '#/ho-so-kdt');
  await expect(page).toHaveURL(/#\/ho-so-ct-kdt$/);
  await expect(page.locator('.pg-title')).toHaveText('Danh sách hồ sơ chủ trương KĐT');
  // T58: thêm hồ sơ mẫu → xem 50 bản ghi/trang để HS-2026-0027, 0030 cùng trang đầu.
  await page.locator('[data-ps-open]').first().click();
  await page.locator('[data-ps="50"]').first().click();
  // Review 27/11 #172, #173 (người dùng chốt): bỏ cột Số tờ trình, Ngày tờ trình.
  const hs = await page.locator('main .vtable thead th').allTextContents();
  expect(hs).not.toContain('Số tờ trình');
  expect(hs).not.toContain('Ngày tờ trình');

  // Review 27/11 #151–#155: bỏ bộ lọc Nhánh hồ sơ, Người thẩm định, Trạng thái với người thẩm định, Ngày thẩm định, Ngày tờ trình; #142 Trạng thái 4 giá trị.
  const reviewing = async () => {
    await page.locator('[data-hk="adv"]').click();
    for (const id of ['hkf-branch', 'hkf-cqcm', 'hkf-rvSt']) await expect(page.locator(`[data-vsel="${id}"]`)).toHaveCount(0);
    await expect(page.locator('[data-hkf="rvFrom"], [data-hkf="ttFrom"]')).toHaveCount(0);
    await expect(page.locator('.adv label', { hasText: /^Mức độ KĐT$/ })).toHaveCount(1);
    await pick(page, 'hkf-st', 'processing');
    await page.keyboard.press('Escape'); // T56: form ngắn hơn (khoảng ngày gộp) — đóng panel chọn nhiều trước khi bấm Tìm kiếm
    await submit(page);
    const open = await rowCodes(page);
    const st = await page.evaluate((cs) => cs.map((c) => Kdt.caseStKey(Flow.kdtCases().find((x) => x.code === c))), open);
    for (const k of st) expect(k).toBe('processing');
    return open;
  };
  expect(await reviewing()).toContain('HS-2026-0024');
  // Hồ sơ phê duyệt KĐT đang thẩm định (vòng BM-03): HS-2026-0027-2; Số tờ trình theo mã hồ sơ.
  await page.evaluate(() => { location.hash = '#/ho-so-pd-kdt'; });
  await expect(page.locator('.pg-title')).toHaveText('Danh sách hồ sơ phê duyệt KĐT');
  expect(await reviewing()).toContain('HS-2026-0027-2');
  const dl2 = page.waitForEvent('download');
  await page.locator('[data-hk="export"]').click();
  expect((await dl2).suggestedFilename()).toBe('danh-sach-ho-so-phe-duyet-kdt.csv');
  // Quay lại danh sách chủ trương: bộ lọc nâng cao của từng danh sách giữ riêng (vẫn mở).
  await page.evaluate(() => { location.hash = '#/ho-so-ct-kdt'; });

  await page.locator('[data-hk="reset"]').click();
  await pick(page, 'hkf-st', 'done');
  await page.keyboard.press('Escape');
  await submit(page);
  const done = await rowCodes(page);
  expect(done).not.toContain('HS-2026-0030');
  expect(done).toContain('HS-2026-0015');

  const dl = page.waitForEvent('download');
  await page.locator('[data-hk="export"]').click();
  expect((await dl).suggestedFilename()).toBe('danh-sach-ho-so-chu-truong-kdt.csv');
  expect(page.errors).toEqual([]);
});
