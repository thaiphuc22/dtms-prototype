// T108 L1 — MS24 theo trả lời BA 03/12 (INDEX C20 c): Đơn vị đề xuất mua sắm lập hồ sơ thanh toán sau khi được nhắc đến đợt; đợt cuối cần biên bản thanh lý đã ký;
// kho comment 03/12 Nhi #479 (Bổ sung đợt thanh toán), #450 (Thông tin SAP ở tab Thông tin chung).
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const HD = 'HĐ-2026-0052', HREF = '#/hop-dong/' + encodeURIComponent(HD);
const BA = /SCR-|UC-|task \d|Prototype|minh hoạ|GIẢ LẬP|P-1\d\d|P-HD|ngoài BPMN|\[Q\d|\*\*\*\*/;
const as = (page, id) => page.evaluate((x) => Flow.setPersona(x), id);
const goto = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);
const tab = (page, t) => page.locator(`.dx-tabs [data-ttab="${t}"]`).click();
const planRow = (page, name) => page.locator('.vcard', { hasText: 'Kế hoạch thanh toán' }).locator('.vtable tbody tr').filter({ has: page.locator('td', { hasText: new RegExp('^' + name + '$') }) });
/* Hợp đồng đã ký, tới MS23.03 đi hết; tlPlan = phương án ký của biên bản (RIENG: thanh lý chạy tiếp; KHONG: không thanh lý). */
async function toAccepted(page, legs) {
  await page.evaluate((lg) => { const b = D.demoSets.find((d) => d.key === 'MS23.03').branches[5]; Flow.jumpTo(b.task, b.who, b.vars, b.process, b.dxms, b.ui, b.settle, { legs: lg }); }, legs);
}

test('Đơn vị đề xuất lập hồ sơ thanh toán; kế hoạch có cột Nhắc đến đợt; chuông nhắc đến đợt', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  await page.locator('#demo').click();
  await page.locator('[data-demo-set="MS24"]').click();
  await expect(page).toHaveURL(/#\/hop-dong\//);
  const main = page.locator('.main');
  await expect(planRow(page, 'Tạm ứng')).toContainText('Đã nhắc');
  await expect(planRow(page, 'Thanh toán đợt 1')).toContainText('Chưa đến đợt');
  await expect(planRow(page, 'Thanh toán đợt 2')).toContainText('Biên bản thanh lý đã ký');
  await expect(main).toContainText('hệ thống gửi email và thông báo nhắc Đơn vị đề xuất mua sắm');
  // Phòng Hợp đồng không lập; Đơn vị sử dụng (đơn vị đề xuất) lập
  await as(page, 'phd');
  await expect(page.locator('[data-hd-pay]')).toHaveCount(0);
  await as(page, 'dvsd');
  await expect(page.locator('[data-hd-pay]')).toHaveCount(1);
  expect(await main.innerText()).not.toMatch(BA);
  // Chuông: thông báo nhắc đến đợt Tạm ứng
  await page.locator('[data-tb-bell]').click();
  await expect(page.locator('.tb-noti-l')).toContainText(`Hợp đồng ${HD} đã đến đợt Tạm ứng`);
  await page.keyboard.press('Escape');
  // Lập hồ sơ: bước 1 giao Đơn vị sử dụng, dòng kế hoạch thành Đã lập hồ sơ
  await page.locator('[data-hd-pay]').click();
  await page.locator('.vmodal #pay-ok').click();
  await expect(page).toHaveURL(/#\/task\/HSTT-2026-0052-01:k/);
  expect(await page.evaluate(() => Flow.caseTokens('dvsd').some((t) => t.caseCode === 'HSTT-2026-0052-01' && String(t.task) === '1'))).toBe(true);
  await goto(page, HREF);
  await tab(page, 'pay');
  await expect(planRow(page, 'Tạm ứng')).toContainText('Đã lập hồ sơ');
  expect(page.errors).toEqual([]);
});

test('Đợt cuối chờ biên bản thanh lý đã ký; ký xong thì mở, được nhắc và lập được khi hợp đồng Đã thanh lý', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  await toAccepted(page, [['MS23.03', 'END', { tnPhuongAn: 'RIENG' }]]);
  await as(page, 'dvsd');
  await page.evaluate((hd) => HopDong.openTab(hd, 'pay'), HD);
  await expect(planRow(page, 'Thanh toán đợt 2')).toContainText('Chờ biên bản thanh lý');
  await expect(page.locator('.main')).toContainText('Thanh toán đợt 2: mở khi biên bản thanh lý hợp đồng đã ký');
  const opts = async () => { await page.locator('[data-hd-pay]').click(); await page.locator('[data-vsel="pay-dot"]').click();
    const n = await page.locator('.vsel-panel [data-opt]', { hasText: 'Thanh toán đợt 2' }).count(); await page.locator('.vsel-panel [data-opt]').first().click();
    await page.locator('.vmodal [data-close]').first().click(); return n; };
  expect(await opts()).toBe(0);
  // Biên bản thanh lý đã ký → đợt 2 mở, được nhắc
  await toAccepted(page, [['MS23.03', 'END', { tnPhuongAn: 'RIENG' }], ['MS23.04', 'END']]);
  await as(page, 'dvsd');
  await page.evaluate((hd) => HopDong.openTab(hd, 'pay'), HD);
  await expect(planRow(page, 'Thanh toán đợt 2')).toContainText('Đã nhắc');
  expect(await opts()).toBe(1);
  expect(page.errors).toEqual([]);
});

test('#479 Bổ sung đợt thanh toán: Phòng Hợp đồng thêm đợt có căn cứ, kiểm tổng tỷ lệ, ghi Lịch sử tác động', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'dvsd');
  await goto(page, '#/hop-dong/' + encodeURIComponent('HĐ-2025-0187'));
  await tab(page, 'pay');
  await expect(page.locator('[data-hd-payadd]')).toHaveCount(0);
  await as(page, 'phd');
  await page.locator('[data-hd-payadd]').click();
  const dlg = page.locator('.vmodal');
  await dlg.locator('#pa-ok').click();
  await expect(dlg).toContainText('Bạn cần nhập Tên đợt thanh toán.');
  await expect(dlg).toContainText('Bạn cần nhập Điều kiện thanh toán.');
  await dlg.locator('#pa-n').fill('Thanh toán bổ sung');
  await dlg.locator('#pa-c').fill('Sau khi ký Phụ lục 02 bổ sung hạng mục');
  await dlg.locator('#pa-r').fill('150');
  await dlg.locator('#pa-ok').click();
  await expect(dlg).toContainText('không quá 100');
  // Kế hoạch đã đủ 100%: đợt ngoài kế hoạch cần căn cứ phụ lục đã ký
  await dlg.locator('#pa-r').fill('5');
  await dlg.locator('#pa-ok').click();
  await expect(dlg).toContainText('cần căn cứ Phụ lục hợp đồng đã ký');
  await dlg.locator('[data-vsel="pa-b"]').click();
  await page.locator('.vsel-panel [data-opt]', { hasText: 'Phụ lục hợp đồng đã ký' }).click();
  await dlg.locator('#pa-ok').click();
  await expect(page.locator('.toast').last()).toContainText('Bổ sung đợt thanh toán thành công');
  await expect(planRow(page, 'Thanh toán bổ sung')).toContainText('Sau khi ký Phụ lục 02');
  await tab(page, 'info');
  await page.locator('[data-hd-log]').click();
  await expect(page.locator('.vmodal')).toContainText('Bổ sung đợt thanh toán Thanh toán bổ sung');
  expect(page.errors).toEqual([]);
});

test('#450 Thông tin SAP ở tab Thông tin chung, không còn ở tab Thanh toán', async ({ page }) => {
  await fresh(page, '#/viec-cua-toi');
  await as(page, 'phd');
  await goto(page, '#/hop-dong/' + encodeURIComponent('HĐ-2026-0012'));
  const main = page.locator('.main');
  await tab(page, 'info');
  const sap = page.locator('.vcard', { hasText: 'Thông tin SAP' });
  for (const f of ['Số hợp đồng trên SAP', 'Số PO trên SAP', 'Số hóa đơn', 'Số bảng tổng hợp thanh toán']) await expect(sap).toContainText(f);
  await tab(page, 'pay');
  await expect(main).not.toContainText('Thông tin SAP');
  expect(page.errors).toEqual([]);
});
