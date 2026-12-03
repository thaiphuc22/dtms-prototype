// Kho comment review 01–02/12/2026 — Hợp đồng (Nhi #304–#329) và Thầu (ChauNNM1 #331).
import { test, expect } from '@playwright/test';
import { fresh, lastToast } from './helpers.mjs';

test.describe.configure({ timeout: 90_000 });
const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-2\d\d|P-HD|DX-1\d/;
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const pick = async (page, id, opt) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${opt}"]`).click(); };

test('#304–#315: Danh sách hợp đồng — cột, bỏ lọc Gói thầu/Tờ trình (03/12 #306), Hình thức ký 4 loại, Người thực hiện mặc định', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await expect(page.locator('main .vtable thead th')).toHaveText(['STT', 'Trạng thái', 'Mã hợp đồng', 'Số hợp đồng', 'Ngày ký hợp đồng', 'Tên hợp đồng', 'Đối tác', 'Hình thức hợp đồng',
    'Giá trị HĐ trước thuế (VNĐ)', 'Giá trị HĐ sau thuế (VNĐ)', 'Đồng tiền ký', 'Hình thức ký', 'Đơn vị sử dụng', 'Người thực hiện']); // #308, #310–#314
  // Ngày ký nằm ngay sau Số hợp đồng.
  const r = page.locator('main tbody tr', { hasText: '012/2026/HĐMB-VHT' });
  const sign = await page.evaluate(() => window.HopDong.find('HĐ-2026-0012').sign);
  await expect(r.locator('td').nth(4)).toHaveText(sign);
  await page.locator('[data-tl="hdl:adv"]').click();
  const adv = page.locator('main form.adv');
  for (const l of ['Gói thầu/Tờ trình', 'Nguồn hình thành', 'Ngày ký PAC', 'Gói thầu / ĐXMS']) await expect(adv).not.toContainText(l); // #304, #306, #307; 03/12 #306 bỏ lọc Gói thầu/Tờ trình
  const me = await page.evaluate(() => UI.persona(Flow.state.persona).name);
  await expect(page.locator('[data-vsel="tf-hdl-owner"]')).toContainText(me); // #315
  await page.locator('[data-vsel="tf-hdl-signF"]').click();
  await expect(page.locator('.vsel-panel [data-opt]')).toHaveText(['Ký cứng', 'Ký điện tử', 'Ký MSC', 'Đặc biệt']); // #184, #309
  await page.locator('.vsel-panel [data-opt="Ký cứng"]').click();
  await page.locator('[data-vsel-clear="tf-hdl-owner"]').click();
  await adv.locator('button[type="submit"]').click();
  const signs = await page.locator('main tbody tr td:nth-child(12)').allInnerTexts();
  expect(signs.length).toBeGreaterThan(0);
  expect(new Set(signs)).toEqual(new Set(['Ký cứng']));
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  expect(page.errors).toEqual([]);
});

test('#316–#329: Thêm mới hợp đồng — khoản mục chi phí theo gói thầu, hạng mục / phân bổ ngay dưới, Thành phần tham gia, file đính kèm', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  await goto(page, '#/hop-dong/create');
  const main = page.locator('main');
  for (const l of ['Mã hợp đồng', 'Đầu mối dự án, đơn vị', 'Đầu mối KCS', 'File CTKT', 'Ghi chú']) await expect(main.locator('form .vfield label', { hasText: l })).toHaveCount(0); // #316, #326–#329
  await page.locator('[data-vsel="hd-srck"]').click();
  await expect(page.locator('.vsel-panel [data-opt]')).toHaveText(['Gói thầu', 'Tờ trình']); // #317
  await page.keyboard.press('Escape');
  // #318: Khoản mục chi phí khoá tới khi chọn gói; danh sách = hạng mục của gói.
  await expect(page.locator('[data-vsel="hd-km"]')).toContainText('Chọn gói thầu trước');
  await page.locator('[data-vsel="hd-pkg"]').click();
  const g = await page.locator('.vsel-panel [data-opt]').first().getAttribute('data-opt');
  await page.locator('.vsel-panel [data-opt]').first().click();
  const items = await page.evaluate((c) => (window.Thau.pkOf(c).items || []).map((r) => r[0]), g);
  await page.locator('[data-vsel="hd-km"]').click();
  expect((await page.locator('.vsel-panel [data-opt]').allInnerTexts()).map((x) => x.split(' — ')[0])).toEqual(items);
  await page.keyboard.press('Escape');
  await page.locator('#hd-save').click();
  await expect(main).toContainText('Bạn cần thêm Khoản mục chi phí vào Hạng mục hợp đồng.'); // 03/12 #389
  await pick(page, 'hd-km', '0');
  await page.keyboard.press('Escape');
  await page.locator('[data-hd-kmadd]').click();
  // #319: Hạng mục nằm trong khối Thông tin chung, ngay sau Khoản mục chi phí, trước Tên hợp đồng; 02/12 #349: bỏ bảng Phân bổ nguồn vốn trên màn tạo.
  const info = main.locator('form section.vcard').first();
  const txt = await info.innerText();
  expect(txt.indexOf('Khoản mục chi phí')).toBeLessThan(txt.indexOf('Hạng mục hợp đồng'));
  expect(txt.indexOf('Hạng mục hợp đồng')).toBeLessThan(txt.indexOf('Tên hợp đồng'));
  expect(txt).not.toContain('Phân bổ nguồn vốn');
  await expect(info).toContainText(items[0]);
  // #325: Thành phần tham gia — mặc định Chuyên viên Phòng Hợp đồng = người tạo; dòng thiếu thì báo lỗi.
  const mem = page.locator('[data-hd-members]');
  await expect(mem).toContainText('Chuyên viên Phòng Hợp đồng');
  const n0 = await mem.locator('tbody tr').count();
  await mem.locator('[data-hd-madd]').click();
  await expect(mem.locator('tbody tr')).toHaveCount(n0 + 1);
  if (await page.locator('[data-vsel="hd-unit"] .ph').count()) { await page.locator('[data-vsel="hd-unit"]').click(); await page.locator('.vsel-panel [data-opt]').first().click(); }
  await page.locator('#hd-save').click();
  await expect(mem).toContainText('Bạn cần chọn Vai trò thực hiện.');
  await mem.locator('tbody tr').last().locator('[data-hd-mdel]').click();
  await expect(mem.locator('tbody tr')).toHaveCount(n0);
  // #321–#324: file đính kèm chỉ còn Thao tác + Tên tài liệu (liên kết tải xuống).
  await page.locator('#hd-file').setInputFiles({ name: 'Du-thao-hop-dong.docx', mimeType: 'application/octet-stream', buffer: Buffer.from('x'.repeat(3000)) });
  const files = page.locator('[data-hd-files]');
  await expect(files.locator('thead th')).toHaveText(['STT', 'Thao tác', 'Tên tài liệu']);
  await expect(files.locator('p.cap')).toHaveCount(0);
  await files.locator('a[data-dl="Du-thao-hop-dong.docx"]').click();
  expect(await lastToast(page)).toContain('Đã tải xuống Du-thao-hop-dong.docx');
  await pick(page, 'hd-tt', '10 / 90'); // 03/12: Điều kiện thanh toán bắt buộc
  expect(await page.locator('main').innerText()).not.toMatch(BA);
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/hop-dong\/H%C4%90-2026-/);
  const h = await page.evaluate((c) => window.HopDong.byPkg(c), g);
  expect(h.items.map((r) => r[0])).toEqual([items[0]]);
  await expect(page.locator('main section.vcard', { has: page.locator('h3', { hasText: 'Thành phần tham gia' }) })).toContainText('Chuyên viên Phòng Hợp đồng');
  expect(page.errors).toEqual([]);
});

test('#331: Cập nhật gói thầu là popup ngang (vht-modal rộng, lưới 4 cột)', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'minh');
  await goto(page, '#/khlcnt/KHLCNT-2026-0016');
  await page.locator('.dx-tabs [data-ttab="goi"]').click();
  await page.locator('[data-pk-edit="GT-2026-0033"]').click();
  const m = page.locator('.vmodal.xl');
  await expect(m.locator('h3')).toHaveText('Cập nhật gói thầu');
  await expect(m.locator('[data-pe-form].grid4')).toBeVisible();
  const box = await m.boundingBox();
  expect(box.width).toBeGreaterThan(box.height);
  await m.locator('#pe-ok').click();
  expect(await lastToast(page)).toContain('Cập nhật gói thầu thành công');
  expect(page.errors).toEqual([]);
});
