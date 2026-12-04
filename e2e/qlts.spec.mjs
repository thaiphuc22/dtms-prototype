// @ts-check
// Phân hệ Quản lý tài sản (T102, BBLV QLTS 01/12/2026): mượn trả, lấy hàng trước, nợ hàng NXK, báo cáo công nợ.
import { test, expect } from '@playwright/test';
import { fresh } from './helpers.mjs';

const BA = /SCR-|UC-|DTMS_CN|task 0|Prototype|minh hoạ|GIẢ LẬP/;
// Review 02/12: Nợ hàng theo phiếu NXK → chuỗi PO – ASN – Nhập kho (qlts/po); thêm Việc của tôi, Quản lý kho, Quản lý tồn kho (Phong BA #342, #356).
const ROUTES = ['qlts/muon-tra', 'qlts/lay-truoc', 'qlts/po', 'qlts/hang-hoa', 'qlts/don-vi-tinh', 'qlts/kho', 'qlts/ton-kho', 'qlts/viec-cua-toi', 'qlts/bao-cao/muon-tra', 'qlts/bao-cao/lay-truoc', 'qlts/bao-cao/po'];
const DETAIL_LISTS = ['qlts/muon-tra', 'qlts/lay-truoc', 'qlts/po', 'qlts/kho'];
const ROW_LINK = 'main .vtable tbody tr a.link[data-go^="qlts/"]';

const go = (page, h) => page.evaluate((x) => { location.hash = '#/' + x; }, h);
const as = (page, id) => page.evaluate((p) => Flow.setPersona(p), id);
const pick = async (page, id, text) => {
  await page.locator(`[data-vsel="${id}"]`).click();
  await page.locator('.vsel-panel .vsel-opt', { hasText: text }).first().click();
};
const line = (page, n, f) => page.locator(`[data-ql="${n}:${f}"]`);
const save = (page) => page.locator('form[data-qlts-form] button[type="submit"]').click();
const info = (page) => page.locator('main .ginfo').first();

test('Vào phân hệ từ Danh sách Phân hệ; sidebar riêng; mọi danh sách, báo cáo và chi tiết hiện không lỗi, không chữ BA', async ({ page }) => {
  await fresh(page, '#/phan-he');
  await page.locator('[data-ss="project-goods"]').click();
  await expect(page).toHaveURL(/#\/qlts/);
  await expect(page.locator('.sb-head .t')).toHaveText('Quản lý tài sản');
  await as(page, 'thukho');
  for (const r of ROUTES) {
    await go(page, r);
    await expect(page.locator('main')).not.toBeEmpty();
    expect(await page.locator('main').innerText(), r).not.toMatch(BA);
  }
  for (const r of DETAIL_LISTS) {
    await go(page, r);
    const n = await page.locator(ROW_LINK).count();
    expect(n, r).toBeGreaterThan(0);
    for (let i = 0; i < n; i += 1) {
      await go(page, r);
      await page.locator(ROW_LINK).nth(i).click();
      await expect(page.locator('main .ginfo').first(), `${r} #${i}`).toBeVisible();
      expect(await page.locator('main').innerText()).not.toMatch(BA);
    }
  }
  expect(page.errors).toEqual([]);
});

test('Mượn trả: thiếu trường báo lỗi; lập phiếu → Thủ kho giao đủ → trả thực + xuất kho → tự động đóng', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra');
  await page.locator('main [data-go="qlts/muon-tra/create"]').click();
  await save(page);
  // Review 03/12 #394: Mục đích mượn → Loại mượn
  await expect(page.locator('main')).toContainText('Bạn cần chọn Loại mượn.');
  await expect(page.locator('main')).toContainText('Có dòng hàng hoá thiếu thông tin bắt buộc');
  await pick(page, 'qf-purpose', 'Mượn');
  await page.locator('[data-qf="due"]').fill('31/12/2026');
  await line(page, 0, 'name').fill('Máy phân tích phổ cầm tay');
  await line(page, 0, 'uom').fill('Cái');
  await line(page, 0, 'qty').fill('2');
  await pick(page, 'ql-0-kho', 'Kho thiết bị đo kiểm');
  await page.locator('[data-qlts-add]').click();
  await line(page, 1, 'name').fill('Cáp RF 2m');
  await line(page, 1, 'uom').fill('Sợi');
  await line(page, 1, 'qty').fill('4');
  await pick(page, 'ql-1-kho', 'Kho thiết bị đo kiểm');
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/muon-tra\/MT-000017$/);
  await expect(info(page)).toContainText('Mở');
  await expect(page.locator('[data-qlts-giao]')).toHaveCount(0);
  // Review 02/12 #333, #332: Xuất tờ trình ở hàng nút chính; Xuất Excel danh mục hàng hoá
  await expect(page.locator('main [data-qlts-exp]', { hasText: 'Xuất tờ trình' })).toBeVisible();
  await expect(page.locator('main .vcard [data-qlts-exp]', { hasText: 'Xuất Excel' })).toBeVisible();
  await as(page, 'thukho');
  // #357: lần giao đính kèm được tệp
  await page.locator('[data-qlts-giao]').click();
  await page.locator('.vmodal [data-qlts-att-pick]').click();
  await expect(page.locator('.vmodal')).toContainText('Bien-ban-giao-hang-MT-000017-1.pdf');
  await page.locator('.vmodal [data-qlts-fill]').click();
  await pick(page, 'qlts-dlg-giver', 'Phùng Văn Đạt');
  await page.locator('.vmodal [data-qlts-bbx]').uncheck(); // không xuất biên bản lần này (#492: có tick mới mở biên bản)
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(info(page)).toContainText('Đang giao');
  await expect(info(page)).toContainText('2/2 dòng giao đủ');
  // Dòng 1 trả thực (thử vượt số còn nợ), dòng 2 xuất kho có mã phiếu
  await page.locator('[data-qlts-tra]').click();
  await pick(page, 'qlts-dlg-returner', 'Nguyễn Văn Minh');
  await page.locator('.vmodal [data-qlts-on="2"]').uncheck();
  await page.locator('.vmodal [data-qlts-q="1"]').fill('3');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-qe="1"]')).toContainText('Không vượt 2');
  await page.locator('.vmodal [data-qlts-q="1"]').fill('2');
  await page.locator('.vmodal [data-qlts-bbx]').uncheck();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('1/2 dòng trả đủ');
  await page.locator('[data-qlts-tra]').click();
  await pick(page, 'qlts-dlg-returner', 'Nguyễn Văn Minh');
  // #425: Loại trả theo từng dòng — Lập phiếu xuất kèm mã phiếu
  await pick(page, 'qlts-rk-2', 'Lập phiếu xuất');
  await page.locator('.vmodal [data-qlts-rpxk="2"]').fill('PXK-2026-1301');
  await page.locator('.vmodal [data-qlts-att-pick]').click();
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-bbx]').uncheck();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('Tự động đóng');
  await expect(page.locator('[data-qlts-close]')).toHaveCount(0);
  await page.getByText('Lịch sử giao trả', { exact: true }).click();
  await expect(page.locator('main')).toContainText('PXK-2026-1301');
  await expect(page.locator('main')).toContainText('Bien-ban-nhan-hang-MT-000017-1.pdf');
  expect(page.errors).toEqual([]);
});

test('Mượn trả: phiếu quá hạn có cảnh báo, không có nút Đóng phiếu (#490); lấy hàng trước vẫn đóng thủ công, phải chọn lý do', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra/MT-000007');
  await as(page, 'thukho');
  await expect(page.locator('main .hd-alert.error')).toContainText('quá hạn trả');
  await expect(page.locator('[data-qlts-giao], [data-qlts-tra]').first()).toBeVisible();
  await expect(page.locator('[data-qlts-close]')).toHaveCount(0);
  // Q1 D-172: Lấy hàng trước, PO giữ đóng thủ công
  const lt = await page.evaluate(() => Qlts.db().lt.find((x) => !x.closed).code);
  await go(page, 'qlts/lay-truoc/' + lt);
  await page.locator('[data-qlts-close]').click();
  const ok = page.locator('.vmodal .vmodal-acts .vbtn').last();
  await ok.click();
  await expect(page.locator('.vmodal [data-qlts-cr-err]')).toBeVisible();
  await page.locator('.vmodal [data-vsel="qlts-close-r"]').click();
  await page.locator('.vsel-panel .vsel-opt').first().click();
  await ok.click();
  await expect(info(page)).toContainText('Đóng thủ công');
  expect(page.errors).toEqual([]);
});

test('Lấy hàng trước: thứ tự Đề tài → ĐXMS → Hợp đồng; chọn hợp đồng gợi ý lý do; tiến độ chỉ Có / Không đến xuất kho → tự động đóng', async ({ page }) => {
  await fresh(page, '#/qlts/lay-truoc/create');
  // Review 02/12 #360: Đề tài / dự án → ĐXMS → Hợp đồng
  const order = await page.locator('form[data-qlts-form] [data-vsel^="qf-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-vsel')));
  expect(order.filter((x) => ['qf-project', 'qf-dxms', 'qf-hd'].includes(x))).toEqual(['qf-project', 'qf-dxms', 'qf-hd']);
  await pick(page, 'qf-unit', 'Trung tâm Vô tuyến');
  await page.locator('[data-vsel="qf-hd"]').click();
  await page.locator('.vsel-panel .vsel-opt').first().click();
  await expect(page.locator('[data-vsel="qf-reason"]')).toContainText('Đã ký hợp đồng nhưng chưa nhập kho');
  await page.locator('[data-qf="purpose"]').fill('Lắp đặt thử nghiệm trạm gNodeB tại phòng lab');
  await line(page, 0, 'name').fill('Bộ nguồn DC 48V');
  await line(page, 0, 'uom').fill('Bộ');
  await line(page, 0, 'qty').fill('3');
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/lay-truoc\/LT-\d{6}$/);
  await expect(page.locator('main')).toContainText('Hồ sơ mua sắm trên ĐTMS');
  await expect(page.locator('main [data-qlts-exp]', { hasText: 'Xuất tờ trình' })).toBeVisible();
  await as(page, 'thukho');
  await page.locator('[data-qlts-prog]').first().click();
  // #334–#336, #340, #341: không còn "Giữ nguyên"; Tình trạng không có "Chưa có đề xuất mua"
  await expect(page.locator('.vmodal')).not.toContainText('Giữ nguyên');
  await page.locator('.vmodal [data-vsel="qlts-buy"]').click();
  await expect(page.locator('.vsel-panel .vsel-opt', { hasText: 'Chưa có đề xuất mua' })).toHaveCount(0);
  await page.locator('.vsel-panel .vsel-opt', { hasText: 'Đã ký hợp đồng' }).click();
  await page.locator('.vmodal [data-qlts-ynv="in:Y"]').click();
  await page.locator('.vmodal [data-qlts-ynv="kcs:Y"]').click();
  await page.locator('.vmodal [data-qlts-ynv="out:Y"]').click();
  await page.locator('.vmodal [data-qlts-pg-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(info(page)).toContainText('Đóng');
  expect(page.errors).toEqual([]);
});

test('Lấy hàng trước: hộp thoại tiến độ có bảng danh mục hàng hoá, tick để cập nhật một dòng', async ({ page }) => {
  await fresh(page, '#/qlts/lay-truoc/LT-000006');
  await as(page, 'thukho');
  await page.locator('[data-qlts-prog]').click();
  // #339: bảng Danh mục hàng hoá có ô chọn; mặc định chọn mọi dòng chưa xuất kho (2 dòng)
  await expect(page.locator('.vmodal [data-qlts-pon]')).toHaveCount(2);
  await page.locator('.vmodal [data-qlts-pon="1"]').uncheck();
  await expect(page.locator('.vmodal')).toContainText('Đang chọn 1/2');
  await page.locator('.vmodal [data-qlts-ynv="kcs:Y"]').click();
  await page.locator('.vmodal [data-qlts-pg-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await page.getByText('Lịch sử cập nhật', { exact: true }).click();
  await expect(page.locator('main .vcard:has(h3:text-is("Lịch sử cập nhật")) .vtable tbody tr').first()).toContainText('Ắc quy lithium');
  expect(page.errors).toEqual([]);
});

test('Đơn hàng PO: lập từ hợp đồng ĐTMS → ghi nhận giao hàng (ASN) → nhập kho có hàng không đạt → còn nợ; tồn kho cộng', async ({ page }) => {
  await fresh(page, '#/qlts/po');
  await as(page, 'thukho');
  await page.locator('main [data-go="qlts/po/create"]').click();
  await save(page);
  await expect(page.locator('main')).toContainText('Bạn cần chọn Hợp đồng.');
  await pick(page, 'qf-hd', 'HĐ-2026-0016');
  // Dòng hàng điền từ danh mục hàng của hợp đồng
  await expect(line(page, 0, 'name')).toHaveValue('Module quang QSFP-DD 400G');
  await expect(line(page, 1, 'qty')).toHaveValue('100');
  await line(page, 0, 'mcode').fill('PK-QG-0400');
  await line(page, 1, 'mcode').fill('PK-QG-0005');
  await pick(page, 'qf-kho', 'Kho tổng VHT');
  await page.locator('[data-qf="due"]').fill('31/12/2026');
  await page.locator('[data-qf="sap"]').fill('4500018412');
  await save(page);
  await expect(page.locator('main')).toContainText('Số PO SAP 4500018412 đã tồn tại.');
  await page.locator('[data-qf="sap"]').fill('4500018520');
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/po\/PO-000011$/);
  await expect(info(page)).toContainText('Chờ giao hàng');
  // ASN: thiếu số phiếu giao hàng bị chặn
  await page.locator('[data-qlts-asn]').click();
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-xfe="dn"]')).toBeVisible();
  await page.locator('.vmodal [data-qlts-xf="dn"]').fill('PGH-2612-0301');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(info(page)).toContainText('Đang giao hàng');
  await expect(page.locator('main')).toContainText('PGH-2612-0301');
  // Nhập kho: dòng 1 có 2 không đạt (phải có lý do)
  await page.locator('[data-qlts-gr]').click();
  await page.locator('.vmodal [data-qlts-gr-no]').fill('PNK-2026-0960');
  await page.locator('.vmodal [data-qlts-gr-fill]').click();
  await page.locator('.vmodal [data-qlts-gr-q="1"]').fill('30');
  await page.locator('.vmodal [data-qlts-gr-r="1"]').fill('2');
  await page.locator('.vmodal [data-qlts-gr-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-gr-e="1"]')).toContainText('Nhập lý do không đạt');
  await page.locator('.vmodal [data-qlts-gr-w="1"]').fill('Hàng hỏng, lỗi ngoại quan');
  await page.locator('.vmodal [data-qlts-gr-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('PNK-2026-0960');
  await page.getByText('Danh mục hàng hoá', { exact: true }).click();
  await expect(info(page)).toContainText('1 dòng');
  await expect(page.locator('main .vtable tbody tr').first()).toContainText('Đã nhập một phần');
  // Tồn kho: mã hàng mới có tồn sổ sách 30
  await go(page, 'qlts/ton-kho');
  await page.locator('#qton-kw').fill('PK-QG-0400');
  await page.locator('#qton-kw').press('Enter');
  const row = page.locator('main .vtable tbody tr', { hasText: 'PK-QG-0400' });
  await expect(row).toContainText('30');
  await row.locator('a.link').click();
  await expect(page.locator('main')).toContainText('PNK-2026-0960');
  expect(page.errors).toEqual([]);
});

test('Đơn hàng PO: nhập đủ theo ASN → Đã nhập đủ; đóng PO quá hạn phải chọn lý do; đường dẫn Nợ hàng NXK cũ chuyển sang PO', async ({ page }) => {
  await fresh(page, '#/qlts/po/PO-000007');
  await as(page, 'thukho');
  await page.locator('[data-qlts-gr]').click();
  await page.locator('.vmodal [data-qlts-gr-no]').fill('PNK-2026-0961');
  await page.locator('.vmodal [data-qlts-gr-fill]').click();
  await page.locator('.vmodal [data-qlts-gr-ok]').click();
  await expect(page.locator('[data-qlts-gr]')).toHaveCount(0);
  await expect(info(page)).toContainText('Đang giao hàng');
  await go(page, 'qlts/po/PO-000005');
  await expect(page.locator('main .hd-alert.error')).toContainText('quá hạn giao hàng');
  await page.locator('[data-qlts-close]').click();
  const ok = page.locator('.vmodal .vmodal-acts .vbtn').last();
  await ok.click();
  await expect(page.locator('.vmodal [data-qlts-cr-err]')).toBeVisible();
  await page.locator('.vmodal [data-vsel="qlts-close-r"]').click();
  await page.locator('.vsel-panel .vsel-opt').first().click();
  await ok.click();
  await expect(info(page)).toContainText('Đóng thủ công');
  await go(page, 'qlts/no-hang');
  await expect(page).toHaveURL(/#\/qlts\/po$/);
  expect(page.errors).toEqual([]);
});

test('Quản lý kho: thêm kho (trùng mã bị chặn), sửa tên, ngừng kho còn phiếu bị chặn, xoá kho chưa dùng', async ({ page }) => {
  await fresh(page, '#/qlts/kho');
  await as(page, 'khoch');
  await page.locator('main [data-go="qlts/kho/create"]').click();
  await page.locator('[data-qf="code"]').fill('KHO-HL-01');
  await page.locator('[data-qf="name"]').fill('Kho thành phẩm — Hòa Lạc');
  await pick(page, 'qf-type', 'Kho thành phẩm');
  await page.locator('[data-qf="addr"]').fill('Khu Công nghệ cao Hòa Lạc');
  await save(page);
  await expect(page.locator('main')).toContainText('Mã kho KHO-HL-01 đã tồn tại.');
  await page.locator('[data-qf="code"]').fill('KHO-HL-03');
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/kho\/KHO-HL-03$/);
  await page.locator('main [data-go="qlts/kho/KHO-HL-03/edit"]').click();
  await page.locator('[data-qf="name"]').fill('Kho thành phẩm sản xuất — Hòa Lạc');
  await save(page);
  await expect(info(page)).toContainText('Kho thành phẩm sản xuất — Hòa Lạc');
  // Kho mới chọn được ở Mã Sloc của dòng hàng phiếu mượn (review 03/12 #410)
  await go(page, 'qlts/muon-tra/create');
  await page.locator('[data-vsel="ql-0-kho"]').click();
  await expect(page.locator('.vsel-panel .vsel-opt', { hasText: 'Kho thành phẩm sản xuất' })).toHaveCount(1);
  await page.keyboard.press('Escape');
  // Ngừng kho còn phiếu mượn chưa đóng bị chặn
  await go(page, 'qlts/kho/KHO-HL-02/edit');
  await pick(page, 'qf-active', 'Ngừng hoạt động');
  await save(page);
  await expect(page.locator('main')).toContainText('chưa ngừng hoạt động được');
  // Xoá: kho đã dùng báo không xoá được; kho mới xoá được
  await go(page, 'qlts/kho');
  await page.locator('main .vtable tbody tr', { hasText: 'KHO-HL-01' }).locator('[data-qlts-khodel]').click();
  await expect(page.locator('.vtoast, .toast').last()).toContainText('không xoá được');
  const r = page.locator('main .vtable tbody tr', { hasText: 'KHO-HL-03' });
  await r.locator('[data-qlts-khodel]').click();
  await page.locator('.vmodal button', { hasText: 'Xóa' }).click();
  await expect(r).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('Việc của tôi: Thủ kho thấy việc nhập kho theo ASN và đôn đốc; mở việc tới đúng phiếu', async ({ page }) => {
  await fresh(page, '#/qlts/viec-cua-toi');
  await as(page, 'thukho');
  // 02/12: nhiều việc hơn một trang — tìm theo mã ASN; Đôn đốc tìm ở danh sách đầy đủ (trang 1 có thể không chứa)
  const kw = async (t) => { await page.locator('#qviec-kw').fill(t); await page.locator('#qviec-kw').press('Enter'); };
  await kw('Đôn đốc nhà cung cấp');
  await expect(page.locator('main .vtable tbody')).toContainText('Đôn đốc nhà cung cấp giao bù');
  await kw('Đôn đốc trả hàng');
  await expect(page.locator('main .vtable tbody')).toContainText('Đôn đốc trả hàng quá hạn');
  await kw('ASN-000011');
  const r = page.locator('main .vtable tbody tr', { hasText: 'Nhập kho theo thông báo giao hàng ASN-000011' });
  await expect(r).toHaveCount(1);
  await r.locator('a.link').click();
  await expect(page).toHaveURL(/#\/qlts\/po\/PO-000007$/);
  expect(page.errors).toEqual([]);
});

test('Báo cáo công nợ: mặc định chỉ dòng còn nợ; bỏ tích hiện thêm dòng đã tất toán', async ({ page }) => {
  for (const [r, key] of [['qlts/bao-cao/muon-tra', 'mt'], ['qlts/bao-cao/lay-truoc', 'lt'], ['qlts/bao-cao/po', 'po']]) {
    await fresh(page, '#/' + r);
    await as(page, 'thukho');
    // Đếm theo "Tổng số bản ghi" (bảng phân trang 10 dòng / trang)
    const total = async () => Number(((await page.locator('main').innerText()).match(/Tổng số bản ghi:\s*(\d+)/) || [])[1] || 0);
    const a = await total();
    expect(a, r).toBeGreaterThan(0);
    await page.locator(`[data-qlts-only="${key}"]`).uncheck();
    await expect.poll(total, { message: r }).toBeGreaterThan(a);
  }
  expect(page.errors).toEqual([]);
});

test('Review 02/12 #387 + đặt tên menu: menu "Nợ hàng theo phiếu NXK"; không còn cột / trường Mã PO, số đơn hàng là Số PO SAP; dữ liệu mẫu nhiều, tồn kho không âm', async ({ page }) => {
  await fresh(page, '#/qlts/po');
  await as(page, 'thukho');
  await expect(page.locator('.sidebar, nav, aside').first()).toContainText('Nợ hàng theo phiếu NXK');
  await expect(page.locator('main .vtable thead')).not.toContainText('Mã PO');
  await expect(page.locator('main .vtable thead')).toContainText('Số PO SAP');
  await page.locator(ROW_LINK).first().click();
  await expect(info(page)).not.toContainText('Mã PO');
  await go(page, 'qlts/po/create');
  await expect(page.locator('form[data-qlts-form]')).not.toContainText('Mã PO');
  const n = await page.evaluate(() => { const d = Qlts.db(); return { mt: d.mt.length, lt: d.lt.length, po: d.po.length, kho: d.kho.length, neg: Qlts.stockRows().filter((r) => r.book < 0 || r.atKho < 0).map((r) => r.kho + ' ' + r.mcode) }; });
  expect(n.mt).toBeGreaterThanOrEqual(15);
  expect(n.lt).toBeGreaterThanOrEqual(10);
  expect(n.po).toBeGreaterThanOrEqual(10);
  expect(n.neg).toEqual([]);
  expect(page.errors).toEqual([]);
});

test('Review 03/12 danh sách mượn trả: 3 tab trạng thái (mặc định Mở), Tổng số lượng / Tổng tiền thay Số dòng, bỏ Tiến độ giao / trả, dòng quá hạn tô đỏ (#393, #399–#403)', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra');
  await as(page, 'thukho');
  const tabs = page.locator('[data-qlts-mttab]');
  await expect(tabs).toHaveCount(3);
  expect(await tabs.allInnerTexts()).toEqual([expect.stringMatching(/^Mở \(\d+\)$/), expect.stringMatching(/^Đang giao \(\d+\)$/), expect.stringMatching(/^Đóng \(\d+\)$/)]);
  await expect(page.locator('[data-qlts-mttab="OPEN"]')).toHaveClass(/on/);
  const head = page.locator('main .vtable thead');
  await expect(head).toContainText('Tổng số lượng');
  await expect(head).toContainText('Tổng tiền (VNĐ)');
  await expect(head).toContainText('Người nhận quản lý tài sản');
  await expect(head).toContainText('Loại mượn');
  for (const h of ['Số dòng hàng hoá', 'Tiến độ giao', 'Tiến độ trả', 'Mục đích']) await expect(head).not.toContainText(h);
  for (const b of await page.locator('main .vtable tbody td:nth-child(3) .badge, main .vtable tbody td:nth-child(3) span').allInnerTexts()) expect(b).not.toMatch(/Đang giao|Đóng/);
  await page.locator('[data-qlts-mttab="GIAO"]').click();
  const over = page.locator('main .vtable tbody tr', { hasText: 'MT-000007' });
  await expect(over).toHaveCount(1);
  await expect(over.locator('.qlts-over-row')).toHaveCount(1);
  expect(await over.locator('td').nth(3).evaluate((td) => getComputedStyle(td).backgroundColor)).toBe('rgb(254, 243, 242)');
  // MT-000007: 3 dòng 2 + 6 + 20 = 28; tổng tiền = 2 × 1.450.000.000 + 6 × 2.400.000 + 20 × 950.000
  await expect(over).toContainText('28');
  await expect(over).toContainText('2.933.400.000');
  expect(page.errors).toEqual([]);
});

test('Review 03/12 thêm phiếu mượn: Người nhận, Loại mượn, Trích yếu; Mã Sloc + tồn tại kho + đơn giá + đề tài dự án theo dòng; tìm mã hàng tự điền (#394–#414)', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra/create');
  const form = page.locator('form[data-qlts-form="mt"]');
  for (const t of ['Người nhận quản lý tài sản', 'Loại mượn', 'Trích yếu nội dung mượn', 'Mã Sloc', 'Tồn tại kho', 'Đơn giá (VNĐ)', 'Thành tiền (VNĐ)', 'Đề tài dự án']) await expect(form).toContainText(t);
  for (const t of ['Mục đích mượn', 'Đơn vị yêu cầu', 'Nguồn gốc hàng']) await expect(form).not.toContainText(t);
  await expect(page.locator('[data-vsel="qf-kho"], [data-vsel="qf-project"], [data-vsel="qf-unit"]')).toHaveCount(0);
  await pick(page, 'qf-receiver', 'Phan Thị Ngọc');
  await expect(form.locator('.vfield', { hasText: 'Đơn vị' }).first().locator('input')).toHaveValue('Trung tâm Vô tuyến');
  await pick(page, 'qf-purpose', 'Mượn KCS');
  await page.locator('[data-qf="due"]').fill('31/12/2026');
  await page.locator('[data-qf="note"]').fill('Mượn máy phân tích phổ đo mẫu RRU');
  // #412: gõ mã hàng trong danh mục → điền tên, ĐVT, đơn giá; mã chỉ còn ở một kho → điền Mã Sloc; #414 tồn tại kho
  await expect(page.locator('datalist#qlts-items option[value="TB-DO-0207"]')).toHaveCount(1);
  await line(page, 0, 'mcode').fill('TB-DO-0207');
  await line(page, 0, 'mcode').press('Tab');
  await expect(line(page, 0, 'name')).toHaveValue('Máy phân tích phổ Keysight N9020B');
  await expect(line(page, 0, 'price')).toHaveValue('1450000000');
  await expect(page.locator('[data-vsel="ql-0-kho"]')).toContainText('Kho thiết bị đo kiểm');
  await expect(page.locator('[data-qlc="0:stock"]')).toHaveText('2');
  await line(page, 0, 'qty').fill('1');
  await expect(page.locator('[data-qlc="0:amt"]')).toHaveText('1.450.000.000');
  // #411: Đề tài dự án chọn nhiều
  await page.locator('[data-vsel="ql-0-proj"]').click();
  await page.locator('.vsel-panel .vsel-opt').nth(0).click();
  await page.locator('.vsel-panel .vsel-opt').nth(1).click();
  await page.keyboard.press('Escape');
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/muon-tra\/MT-000017$/);
  await expect(info(page)).toContainText('Phan Thị Ngọc');
  await expect(info(page)).toContainText('Mượn KCS');
  await expect(info(page)).toContainText('1.450.000.000');
  await expect(info(page)).toContainText('Mượn máy phân tích phổ đo mẫu RRU');
  const row = page.locator('main .vtable tbody tr').first();
  await expect(row).toContainText('1100-HL02');
  expect(await row.locator('a.link[data-go^="de-tai/"]').count()).toBe(2);
  expect(page.errors).toEqual([]);
});

test('Review 03/12 + 04/12 giao / trả: người, vị trí, chất lượng, loại trả từng dòng; tick → Xác nhận → mở biên bản sửa được → Xuất (#420–#426, #491–#494)', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra/MT-000014');
  await as(page, 'thukho');
  await page.locator('[data-qlts-giao]').click();
  await page.locator('.vmodal [data-qlts-fill]').click();
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-ppe="giver"]')).toBeVisible();
  await pick(page, 'qlts-dlg-giver', 'Phùng Văn Đạt');
  await page.locator('.vmodal [data-qlts-xf="place"]').fill('Phòng lab tầng 6, Tòa nhà R&D');
  await page.locator('.vmodal [data-qlts-rt="1"]').fill('Mới 100%, đủ phụ kiện');
  await expect(page.locator('.vmodal [data-qlts-bbx]')).toBeChecked();
  await page.locator('.vmodal [data-qlts-ok]').click();
  // #492, #493: lưu giao rồi mở ngay biên bản bàn giao — sửa nội dung trước khi xuất
  const bb = page.locator('.vmodal:has([data-qlts-bbbox])');
  await expect(bb).toContainText('Biên bản bàn giao tài sản');
  await expect(bb.locator('[data-qbb="place"]')).toHaveValue('Phòng lab tầng 6, Tòa nhà R&D');
  await expect(bb.locator('[data-qbb="aName"]')).toHaveValue('Phùng Văn Đạt');
  await expect(bb.locator('[data-qbbr$=":cond"]').first()).toHaveValue('Mới 100%, đủ phụ kiện');
  await bb.locator('[data-qbb="no"]').fill('');
  await bb.locator('[data-qlts-bb-ok]').click();
  await expect(bb.locator('[data-qbbe="no"]')).toContainText('Bạn cần nhập Số biên bản.');
  await bb.locator('[data-qbb="no"]').fill('BBBG-01/2026/QLTS');
  await bb.locator('[data-qbbr$=":note"]').first().fill('Kèm 2 đầu dò');
  await bb.locator('[data-qbb="concl"]').fill('Hai bên thống nhất bàn giao.');
  await bb.locator('[data-qlts-bb-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(page.locator('.vtoast, .toast').last()).toContainText('Bien-ban-ban-giao-MT-000014-');
  await expect(info(page)).toContainText('Đang giao');
  await page.getByText('Hồ sơ', { exact: true }).click();
  await expect(page.locator('main')).toContainText('Bien-ban-ban-giao-MT-000014-');
  // Xuất lại ở Thao tác khác: mở nội dung đã sửa lần trước
  await page.locator('[data-qlts-more]').click();
  await page.locator('[data-qlts-bb^="GIAO:"]').click();
  await expect(bb.locator('[data-qbb="no"]')).toHaveValue('BBBG-01/2026/QLTS');
  await expect(bb.locator('[data-qbbr$=":note"]').first()).toHaveValue('Kèm 2 đầu dò');
  await bb.locator('[data-close]').first().click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await page.getByText('Lịch sử giao trả', { exact: true }).click();
  const hist = page.locator('main .vcard:has(h3:text-is("Lịch sử giao trả"))');
  await expect(hist).toContainText('Phòng lab tầng 6, Tòa nhà R&D');
  await expect(hist).toContainText('Mới 100%, đủ phụ kiện');
  await expect(hist).toContainText('Phùng Văn Đạt');
  // Trả: Lập phiếu xuất thiếu mã phiếu bị chặn
  await page.locator('[data-qlts-tra]').click();
  await pick(page, 'qlts-dlg-returner', 'Nguyễn Văn Minh');
  await page.locator('.vmodal [data-qlts-fill]').click();
  await pick(page, 'qlts-rk-2', 'Lập phiếu xuất');
  await page.locator('.vmodal [data-qlts-rt="1"]').fill('Trầy vỏ máy');
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-rpe="2"]')).toBeVisible();
  await page.locator('.vmodal [data-qlts-rpxk="2"]').fill('PXK-2026-1320');
  await page.locator('.vmodal [data-qlts-ok]').click();
  // #491, #494: biên bản trả hàng mở sau Xác nhận; Hủy thì không xuất, việc trả vẫn đã lưu
  await expect(bb).toContainText('Biên bản trả hàng');
  await expect(bb.locator('[data-qbbr$=":cond"]').first()).toHaveValue('Trầy vỏ máy');
  await bb.locator('[data-close]').first().click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  await expect(info(page)).toContainText('Tự động đóng');
  await expect(hist).toContainText('Trả hàng vật lý');
  await expect(hist).toContainText('Lập phiếu xuất');
  await expect(hist).toContainText('PXK-2026-1320');
  await expect(hist).toContainText('Trầy vỏ máy');
  // Biên bản theo ngày ở Thao tác khác
  await page.locator('[data-qlts-more]').click();
  await page.locator('[data-qlts-bb^="TRA:"]').click();
  await expect(bb).toContainText('Biên bản trả hàng');
  await expect(bb.locator('[data-vsel="qlts-bb-date"]')).toBeVisible();
  await expect(bb.locator('.vtable tbody tr')).toHaveCount(2);
  await expect(bb).toContainText('PXK-2026-1320');
  await bb.locator('[data-qlts-bb-ok]').click();
  await expect(page.locator('.vtoast, .toast').last()).toContainText('Bien-ban-tra-hang-MT-000014-');
  expect(page.errors).toEqual([]);
});

test('Review 03/12 #415: Quản lý tồn kho có Đơn giá, Giá trị tồn và tổng giá trị tồn', async ({ page }) => {
  await fresh(page, '#/qlts/ton-kho');
  await as(page, 'thukho');
  await expect(page.locator('main .vtable thead')).toContainText('Đơn giá (VNĐ)');
  await expect(page.locator('main .vtable thead')).toContainText('Giá trị tồn (VNĐ)');
  await expect(page.locator('main [data-qlts-kpi]')).toContainText('Tổng giá trị tồn (VNĐ)');
  await page.locator('#qton-kw').fill('CCDC-HAN-014');
  await page.locator('#qton-kw').press('Enter');
  const row = page.locator('main .vtable tbody tr', { hasText: 'CCDC-HAN-014' });
  await expect(row).toContainText('6.800.000');
  await expect(row).toContainText('27.200.000');
  expect(page.errors).toEqual([]);
});

test('Review 04/12 #487–#489: danh sách phiếu mượn không còn cột Kho, Đề tài dự án (lọc nâng cao vẫn có); chi tiết không còn ô Kho', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra');
  await as(page, 'qlts');
  const ths = page.locator('main .vtable thead th');
  await expect(ths.filter({ hasText: /^Loại mượn$/ })).toHaveCount(1);
  await expect(ths.filter({ hasText: /^Kho$/ })).toHaveCount(0);
  await expect(ths.filter({ hasText: /^Đề tài dự án$/ })).toHaveCount(0);
  await page.locator('main [data-tl="qmt:adv"]').click();
  await expect(page.locator('main .adv')).toContainText('Kho');
  await expect(page.locator('main .adv')).toContainText('Đề tài dự án');
  const mt = await page.evaluate(() => Qlts.db().mt.find((x) => x.lines.some((l) => l.kho)).code);
  await go(page, 'qlts/muon-tra/' + mt);
  await expect(page.locator('main .ginfo').first()).toBeVisible();
  await expect(info(page).locator('.lbl, dt, .k', { hasText: /^Kho$/ })).toHaveCount(0);
  const khos = await page.evaluate((c) => [...new Set(Qlts.db().mt.find((x) => x.code === c).lines.map((l) => l.kho))], mt);
  for (const k of khos) await expect(info(page)).not.toContainText(k);
  await expect(page.locator('main .vcard:has(h3:text-is("Danh mục hàng hoá"))')).toContainText(khos[0]);
  expect(page.errors).toEqual([]);
});

test('Review 04/12 #485: số lượng yêu cầu vượt tồn tại kho bị chặn khi Lưu; Thủ kho giao cũng không vượt tồn', async ({ page }) => {
  await fresh(page, '#/qlts/muon-tra/create');
  await pick(page, 'qf-purpose', 'Mượn');
  await page.locator('[data-qf="due"]').fill('31/12/2026');
  // TB-DO-0207 tại Kho thiết bị đo kiểm còn tồn tại kho (số lấy từ Quản lý tồn kho)
  const st = await page.evaluate(() => Qlts.stockRows().find((r) => r.mcode === 'TB-DO-0207' && r.kho === 'Kho thiết bị đo kiểm — Hòa Lạc').atKho);
  expect(st).toBeGreaterThan(0);
  await line(page, 0, 'mcode').fill('TB-DO-0207');
  await line(page, 0, 'mcode').dispatchEvent('change');
  await expect(line(page, 0, 'name')).toHaveValue('Máy phân tích phổ Keysight N9020B');
  await pick(page, 'ql-0-kho', 'Kho thiết bị đo kiểm');
  await line(page, 0, 'qty').fill(String(st + 1));
  await save(page);
  await expect(page.locator('main')).toContainText('Số lượng yêu cầu không được vượt tồn tại kho');
  await expect(page.locator('[data-qlts-lm="0:qty"]')).toContainText(`còn ${st}`);
  await expect(line(page, 0, 'qty')).toHaveAttribute('aria-invalid', 'true');
  await expect(page).toHaveURL(/create$/);
  // Hai dòng cùng mã + Sloc: so tổng
  await line(page, 0, 'qty').fill(String(st));
  await page.locator('[data-qlts-add]').click();
  await line(page, 1, 'mcode').fill('TB-DO-0207');
  await line(page, 1, 'mcode').dispatchEvent('change');
  await pick(page, 'ql-1-kho', 'Kho thiết bị đo kiểm');
  await line(page, 1, 'qty').fill('1');
  await save(page);
  await expect(page.locator('[data-qlts-lm="1:qty"]')).toContainText('Tổng yêu cầu');
  await page.locator('[data-qlts-rm="1"]').click();
  await save(page);
  await expect(page).toHaveURL(/#\/qlts\/muon-tra\/MT-000017$/);
  // Q4 (D-172): tồn giảm sau khi lập phiếu (sửa số dư) → giao bị chặn
  const code = 'MT-000017';
  await page.evaluate(() => { const d = Qlts.db(); d.ton0.find((t) => t.mcode === 'TB-DO-0207' && t.kho === 'Kho thiết bị đo kiểm — Hòa Lạc').qty -= 1; });
  await as(page, 'thukho');
  await go(page, 'qlts/muon-tra/' + code);
  await page.locator('[data-qlts-giao]').click();
  await pick(page, 'qlts-dlg-giver', 'Phùng Văn Đạt');
  await page.locator('.vmodal [data-qlts-q="1"]').fill(String(st));
  await page.locator('.vmodal [data-qlts-ok]').click();
  await expect(page.locator('.vmodal [data-qlts-qe="1"]')).toContainText(`Vượt tồn tại kho (còn ${st - 1})`);
  await page.locator('.vmodal [data-qlts-fill]').click();
  await expect(page.locator('.vmodal [data-qlts-q="1"]')).toHaveValue(String(st - 1));
  expect(page.errors).toEqual([]);
});

test('Review 04/12 #495: nhóm menu Danh mục dùng chung (hàng hóa, đơn vị tính, kho, tồn kho) — thêm / sửa / xoá; hàng mới chọn được ở phiếu mượn; sửa số dư đổi tồn', async ({ page }) => {
  await fresh(page, '#/qlts/hang-hoa');
  await as(page, 'thukho');
  const nav = page.locator('.sb-nav');
  await expect(nav).toContainText('Danh mục dùng chung');
  for (const p of ['qlts/hang-hoa', 'qlts/don-vi-tinh', 'qlts/kho', 'qlts/ton-kho']) await expect(nav.locator(`[data-go="${p}"]`)).toHaveCount(1);
  await expect(nav.locator('[data-go="qlts/kho"]')).toContainText('Quản lý kho');
  // Đơn vị tính: thêm mới, trùng tên bị chặn, xoá được khi chưa dùng, đã dùng thì không
  await go(page, 'qlts/don-vi-tinh');
  await page.locator('[data-qlts-uadd]').click();
  await page.locator('.vmodal [data-qc="code"]').fill('cuon');
  await page.locator('.vmodal [data-qc="name"]').fill('Bộ');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toContainText('Tên đơn vị tính đã tồn tại.');
  await page.locator('.vmodal [data-qc="name"]').fill('Cuộn');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('main .vtable')).toContainText('CUON');
  await page.locator('[data-qlts-udel="BO"]').click();
  await expect(page.locator('.vtoast, .toast').last()).toContainText('không xoá được');
  // Hàng hoá: thêm mới với ĐVT vừa tạo, trùng mã bị chặn
  await go(page, 'qlts/hang-hoa');
  await page.locator('[data-qlts-hadd]').click();
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toContainText('Bạn cần nhập Mã hàng.');
  await page.locator('.vmodal [data-qc="code"]').fill('TB-DO-0207');
  await page.locator('.vmodal [data-qc="name"]').fill('Cáp đồng trục RG-58');
  await pick(page, 'qcat-uom', 'Cuộn');
  await pick(page, 'qcat-group', 'Vật tư linh kiện');
  await page.locator('.vmodal [data-qc="price"]').fill('1200000');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toContainText('Mã hàng TB-DO-0207 đã tồn tại.');
  await page.locator('.vmodal [data-qc="code"]').fill('vt-cap-058');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  expect(await page.evaluate(() => Qlts.db().hang.find((h) => h.code === 'VT-CAP-058'))).toMatchObject({ uom: 'Cuộn', group: 'Vật tư linh kiện', price: 1200000, active: true });
  // Tồn kho: thêm số dư cho hàng mới, sửa số dư → tồn thực tế đổi; xoá số dư chưa phát sinh
  await go(page, 'qlts/ton-kho');
  await page.locator('[data-qlts-tadd]').click();
  await pick(page, 'qcat-kho', 'Kho vật tư linh kiện');
  await pick(page, 'qcat-mcode', 'VT-CAP-058');
  await page.locator('.vmodal [data-qc="qty"]').fill('30');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('.vmodal')).toHaveCount(0);
  const key = 'Kho vật tư linh kiện — Láng Hòa Lạc|VT-CAP-058';
  expect(await page.evaluate((k) => Qlts.stockRows().find((r) => `${r.kho}|${r.mcode}` === k).atKho, key)).toBe(30);
  await go(page, 'qlts/ton-kho/' + encodeURIComponent(key));
  await page.locator(`main [data-qlts-tedit]`).click();
  await page.locator('.vmodal [data-qc="qty"]').fill('25');
  await page.locator('.vmodal [data-qcat-ok]').click();
  await expect(page.locator('main .ginfo').first()).toContainText('25');
  // Phiếu mượn: mã hàng mới có trong danh sách tìm, chọn thì tự điền đơn vị tính, đơn giá
  await go(page, 'qlts/muon-tra/create');
  await line(page, 0, 'mcode').fill('VT-CAP-058');
  await line(page, 0, 'mcode').dispatchEvent('change');
  await expect(line(page, 0, 'uom')).toHaveValue('Cuộn');
  await expect(line(page, 0, 'price')).toHaveValue('1200000');
  // Xoá số dư chưa phát sinh
  await go(page, 'qlts/ton-kho/' + encodeURIComponent(key));
  await page.locator('main [data-qlts-tdel]').click();
  await page.locator('.vmodal button', { hasText: 'Xóa' }).click();
  await expect(page).toHaveURL(/#\/qlts\/ton-kho$/);
  // Số dư đã có phát sinh thì không xoá được
  await go(page, 'qlts/ton-kho/' + encodeURIComponent('Kho thiết bị đo kiểm — Hòa Lạc|TB-DO-0207'));
  await page.locator('main [data-qlts-tdel]').click();
  await expect(page.locator('.vtoast, .toast').last()).toContainText('không xoá được số dư');
  expect(page.errors).toEqual([]);
});
