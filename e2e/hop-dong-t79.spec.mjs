// T79 (D-131): phần còn lại so với hệ thống cũ — PAC / FAC, Hóa đơn, Xuất nhập khẩu, Mã tài sản, lọc Phân loại / Nguồn hình thành,
// hợp đồng từ tờ trình / ĐXMS (theo đề xuất DX-17), các trường / cột nhóm 3.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const tab = async (page, code, t) => { await page.evaluate(([c, x]) => { window.HopDong.openTab(c, x); window.App.render(); }, [code, t]); await expect(page.locator('main .vcard').first()).toBeVisible(); };
const pick = async (page, id, opt) => { await page.locator(`[data-vsel="${id}"]`).click(); await page.locator(`.vsel-panel [data-opt="${opt}"]`).click(); };

test('SCR-84: cột Số hợp đồng / Đồng tiền ký; lọc Phân loại gộp thỏa thuận khung, đơn hàng; bỏ lọc Nguồn hình thành, ngày PAC (01/12 #304, #307)', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  const head = page.locator('main thead');
  await expect(head).toContainText('Số hợp đồng');
  await expect(head).toContainText('Đồng tiền ký');
  await expect(page.locator('main tbody')).toContainText('012/2026/HĐMB-VHT');
  await page.locator('[data-tl="hdl:adv"]').click();
  await expect(page.locator('main form.adv')).not.toContainText('Ngày ký PAC');
  await expect(page.locator('main form.adv')).not.toContainText('Nguồn hình thành');
  await expect(page.locator('main form.adv')).toContainText('Ngày ký FAC'); // Review 28/11 #190
  await pick(page, 'tf-hdl-kind', 'TTK');
  await page.locator('main form.adv button[type="submit"]').click();
  await expect(page.locator('main tbody')).toContainText('TTK-2026-0003');
  await expect(page.locator('main tbody')).not.toContainText('HĐ-2026-0012');
  await page.locator('main tbody a.link', { hasText: 'TTK-2026-0003' }).click();
  await expect(page).toHaveURL(/#\/hop-dong\/TTK-2026-0003/); // T108 sau L6: khung cũ là HĐ Khung
  expect(page.errors).toEqual([]);
});

test('SCR-86: PAC / FAC, người phụ trách, Loại chi phí, ID / Mô tả, Hóa đơn, XNK, Mã tài sản, Tài liệu', async ({ page }) => {
  await fresh(page, '#/hop-dong');
  const code = 'HĐ-2026-0012';
  await tab(page, code, 'info');
  const m = page.locator('main');
  // 03/12 #392, #398: Loại chi phí ở bảng Hạng mục hợp đồng (bỏ khối Phân bổ nguồn vốn).
  for (const t of ['Người chuyển tiền', 'Đầu mối dự án, đơn vị', 'Đầu mối KCS', 'Loại chi phí']) await expect(m).toContainText(t);
  await expect(m).not.toContainText('Phân bổ nguồn vốn');
  // 02/12 #378, #379: bỏ Mức nghiệm thu áp dụng, File CTKT khỏi Thông tin chung.
  for (const t of ['Mức nghiệm thu áp dụng', 'File CTKT']) await expect(m.locator('.ginfo').first()).not.toContainText(t);
  await tab(page, code, 'hm');
  await expect(m.locator('thead').first()).toContainText('ID hàng hoá'); // 03/12 #416: cột theo tab Hàng hoá theo PL HĐ hệ thống cũ
  await expect(m.locator('thead').first()).toContainText('Mô tả');
  await expect(m).toContainText('64 cổng 400G QSFP-DD');
  await tab(page, code, 'td');
  for (const t of ['HOC — Biên bản bàn giao', 'PAC — Biên bản kiểm tra kỹ thuật sơ bộ', 'FAC — Biên bản nghiệm thu kỹ thuật cuối cùng', 'Thời hạn theo hợp đồng', '15 ngày kể từ HOC']) await expect(m).toContainText(t);
  await tab(page, code, 'bg');
  for (const t of ['Loại nghiệm thu', 'PAC / TAM', 'Xuất nhập khẩu', 'Số tờ khai hải quan', 'Tỉ giá của tờ khai hải quan']) await expect(m).toContainText(t);
  // Lọc Hàng hóa đã nhận theo từ khóa (04/12 #503: tab riêng)
  await tab(page, code, 'nh');
  for (const t of ['Mã tài sản (SAP)', 'Chưa ghi tăng']) await expect(m).toContainText(t);
  await m.locator('[data-hd-rf-kw]').fill('Spirent-khong-co');
  await m.locator('[data-hd-rf-kw]').press('Enter');
  await m.locator('[data-hd-rf-kw]').blur();
  await expect(m).not.toContainText('N9KC93642601001');
  await tab(page, code, 'pay');
  await expect(m.locator('.vcard', { hasText: 'Phòng Hợp đồng cung cấp ở bước 5' })).toContainText('HĐGTGT-2026-0109B');
  await tab(page, code, 'doc');
  for (const t of ['Ngày sao CC/CT', 'Ghi chú', 'Chứng nhận xuất xứ (CO)', 'Bản sao chứng thực']) await expect(m).toContainText(t); // #518 (10/12): bỏ Xuất Excel tab Tài liệu
  // Hợp đồng dịch vụ: nghiệm thu dịch vụ, không XNK, không PAC
  await tab(page, 'HĐ-2025-0152', 'td');
  await expect(m).toContainText('Biên bản nghiệm thu dịch vụ');
  await tab(page, 'HĐ-2025-0152', 'bg');
  await expect(m).not.toContainText('Số tờ khai hải quan');
  expect(page.errors).toEqual([]);
});

test('SCR-85: tạo hợp đồng từ tờ trình (theo đề xuất DX-17) — kiểm lỗi, khoản mục chi phí, phân bổ, chi tiết, hiện ở Danh sách', async ({ page }) => {
  await fresh(page, '#/hop-dong/create');
  await goto(page, '#/hop-dong/create');
  await expect(page.locator('main')).toContainText('Người chuyển tiền');
  await pick(page, 'hd-srck', 'TTR');
  await expect(page.locator('[data-vsel="hd-dx"]')).toBeVisible();
  await page.locator('#hd-save').click();
  await expect(page.locator('main')).toContainText('Bạn cần chọn Tờ trình.');
  // Nguồn: ĐXMS đã phê duyệt có phần công việc không áp dụng LCNT trong KHLCNT (Điều 23 khoản 2 điểm e).
  await page.locator('[data-vsel="hd-dx"]').click();
  const opt = page.locator('.vsel-panel [data-opt]').first();
  const dx = await opt.getAttribute('data-opt');
  expect(dx).toMatch(/^ĐXMS-/);
  await opt.click();
  await expect(page.locator('main input[title*="phần không áp dụng LCNT"]')).toHaveCount(1);
  await page.locator('#hd-save').click();
  await expect(page.locator('main')).toContainText('Bạn cần thêm Khoản mục chi phí vào Hạng mục hợp đồng.');
  await pick(page, 'hd-km', '0'); // 01/12 #318: khoản mục = dòng của tờ trình (phần không áp dụng LCNT)
  await page.keyboard.press('Escape');
  await page.locator('[data-hd-kmadd]').click(); // 03/12 #389
  await page.locator('[data-vsel="hd-ncc"]').click();
  await page.locator('.vsel-panel [data-opt]').first().click();
  await pick(page, 'hd-type', 'TRON_GOI');
  await page.locator('#hd-val').fill('999.999.000.000.000'); // Review 28/11 #195, #196: phân hệ Hợp đồng theo VNĐ
  await page.locator('#hd-save').click();
  await expect(page.locator('main')).toContainText('vượt giá trị được phép');
  await page.locator('#hd-val').fill('500.000.000');
  await expect(page.locator('#hd-pre')).toHaveValue(/^454\.545\.45/); // 02/12 #354: trước thuế = sau thuế / 1,1
  await pick(page, 'hd-tt', '100'); // 03/12: Điều kiện thanh toán bắt buộc
  await page.locator('#hd-save').click();
  await expect(page).toHaveURL(/#\/hop-dong\/H%C4%90-2026-/);
  const code = decodeURIComponent(page.url().split('#/hop-dong/')[1]);
  await expect(page.locator('main')).toContainText('Số tờ trình'); // 02/12 #370, #386: nguồn xem ở bảng Hạng mục hợp đồng
  await expect(page.locator('main')).toContainText(dx);
  await expect(page.locator('main')).toContainText('Không qua LCNT');
  await goto(page, '#/hop-dong'); // 03/12 #306: bỏ lọc Gói thầu/Tờ trình; Người thực hiện mặc định = người tạo (#315)
  await expect(page.locator('main tbody tr', { hasText: code })).toContainText('Dự thảo') // 04/12 #501: 5 trạng thái;
  expect(page.errors).toEqual([]);
});
