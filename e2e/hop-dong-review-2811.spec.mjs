// Kho comment review 28/11/2026 — Hợp đồng (Nhi #183–#202): Danh sách hợp đồng (nhãn, cột, VNĐ, lọc Gói thầu / ĐXMS), Thêm mới (Lưu nháp, file đính kèm).
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

test.describe.configure({ timeout: 90_000 });
const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-2\d\d|P-HD|DX-1\d/;
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const pick = async (page, id, opt) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${opt}"]`).click(); };

test('#183–#200: Danh sách hợp đồng — Phân loại HĐ thường / PO / Khung, Đối tác, Gói thầu / ĐXMS, giá trị trước / sau thuế VNĐ, bỏ Hiệu lực', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  const ths = await page.locator('main .vtable thead th').allInnerTexts();
  for (const h of ['Đối tác', 'Giá trị HĐ trước thuế (VNĐ)', 'Giá trị HĐ sau thuế (VNĐ)', 'Ngày ký hợp đồng']) expect(ths).toContain(h); // 01/12 #311–#314 bỏ cột Gói thầu / ĐXMS, thanh toán
  for (const h of ['Nhà thầu', 'Gói thầu', 'Hiệu lực', 'Giá trị (tỷ đồng)']) expect(ths).not.toContain(h);
  expect(ths.indexOf('Giá trị HĐ trước thuế (VNĐ)')).toBeLessThan(ths.indexOf('Giá trị HĐ sau thuế (VNĐ)'));
  // Giá trị sau thuế = giá trị hợp đồng (đã gồm VAT) theo VNĐ.
  const h0 = await page.evaluate(() => window.HopDong.find('HĐ-2026-0012'));
  const r = page.locator('main tbody tr', { hasText: 'HĐ-2026-0012' });
  await expect(r).toContainText(Math.round(h0.value * 1e9).toLocaleString('vi-VN'));
  await page.locator('[data-tl="hdl:adv"]').click();
  const adv = page.locator('main form.adv');
  for (const l of ['Gói thầu/Tờ trình', 'Đối tác', 'Ngày ký hợp đồng', 'Ngày ký FAC']) await expect(adv).toContainText(l);
  await expect(adv).not.toContainText('Ngày ký FAC / nghiệm thu');
  await page.locator('[data-vsel="tf-hdl-kind"]').click();
  await expect(page.locator('.vsel-panel [data-opt]')).toHaveText(['HĐ thường', 'HĐ PO', 'HĐ Khung']);
  await page.keyboard.press('Escape');
  // #187: tìm theo mã ĐXMS đã phê duyệt (nguồn của KHLCNT có gói thầu của hợp đồng).
  const [hc, dx] = await page.evaluate(() => { for (const h of window.HopDong.all()) { const g = h.pkg && window.Thau.pkOf(h.pkg), k = g && window.Thau.khAll().find((x) => x.code === g.kh); if (k && k.src[0] === 'DXMS') return [h.code, k.src[1]]; } return []; });
  expect(dx).toMatch(/^ĐXMS-/);
  await page.locator('[data-vsel-clear="tf-hdl-owner"]').click(); // 01/12 #315: Người thực hiện mặc định là người đăng nhập
  await page.locator('[data-tf="hdl:pkg"]').fill(dx);
  await page.locator('main form.adv button[type="submit"]').click();
  await expect(page.locator('main tbody')).toContainText(hc);
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('#201, #202: Thêm mới hợp đồng — Danh sách file đính kèm; Lưu nháp → dòng Bản nháp, mở lại, Lưu thành hợp đồng có tài liệu', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create');
  await expect(page.locator('[data-hd-files] h3')).toHaveText('Danh sách file đính kèm');
  await page.locator('#hd-file').setInputFiles({ name: 'Du-thao-hop-dong.docx', mimeType: 'application/octet-stream', buffer: Buffer.from('x'.repeat(3000)) });
  await expect(page.locator('[data-hd-files] tbody')).toContainText('Du-thao-hop-dong.docx');
  // Lưu nháp chỉ cần Tên hợp đồng.
  await page.locator('#hd-draft').click();
  await expect(page.locator('main')).toContainText('Bạn cần nhập Tên hợp đồng.');
  await page.locator('#hd-title').fill('Hợp đồng mua sắm máy đo phổ cầm tay');
  await page.locator('#hd-draft').click();
  await expect(page).toHaveURL(/#\/hop-dong$/);
  const row = page.locator('main tbody tr', { hasText: 'Hợp đồng mua sắm máy đo phổ cầm tay' });
  await expect(row.locator('.vbadge').first()).toHaveText('Bản nháp');
  // Mở lại bản nháp: giữ tên, tệp; Lưu đủ trường → hợp đồng mới, bản nháp mất.
  await row.locator('td').nth(4).click();
  await expect(page).toHaveURL(/#\/hop-dong\/nhap\//);
  await expect(page.locator('#hd-title')).toHaveValue('Hợp đồng mua sắm máy đo phổ cầm tay');
  await expect(page.locator('[data-hd-files] tbody')).toContainText('Du-thao-hop-dong.docx');
  await page.locator('[data-vsel="hd-pkg"]').click();
  await page.locator('.vsel-panel [data-opt]').first().click();
  await pick(page, 'hd-km', '0'); // 01/12 #318: Khoản mục chi phí bắt buộc
  await page.keyboard.press('Escape');
  await page.locator('[data-hd-kmadd]').click(); // 03/12 #389: Thêm mới vào Hạng mục hợp đồng
  await page.locator('#hd-title').fill('Hợp đồng mua sắm máy đo phổ cầm tay');
  if (await page.locator('[data-vsel="hd-unit"] .ph').count()) { await page.locator('[data-vsel="hd-unit"]').click(); await page.locator('.vsel-panel [data-opt]').first().click(); }
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/hop-dong\/H%C4%90-2026-/);
  await page.locator('.dx-tabs [data-ttab="doc"]').click();
  await expect(page.locator('main')).toContainText('Du-thao-hop-dong.docx');
  await goto(page, '#/hop-dong');
  await expect(page.locator('main tbody tr', { hasText: 'Bản nháp' })).toHaveCount(0);
  expect(page.errors).toEqual([]);
});
