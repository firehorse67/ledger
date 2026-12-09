// Regression tests for the extraction and learning rules in index.html.
// Run with: node --test tests/*.test.mjs   (no dependencies)
// All names, numbers and ABNs are invented.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const code = html.slice(html.indexOf("/* ---------- detection ---------- */"), html.indexOf("/* ---------- results UI ---------- */"));
const mem = new Map();
const ctx = vm.createContext({
  state: {}, $: () => null, toast() {},
  localStorage: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }
});
vm.runInContext(code + ";globalThis.api={detectType,extractFields,applyLearned,learnFromEdits,forgetSupplier,nameOf}", ctx);
const { api, state } = ctx;

const text = (...lines) => lines.join("\n");
const field = (fields, key) => fields.find(f => f.key === key) ?? {};
const receipt = (...lines) => {
  const f = api.extractFields("receipt", text(...lines));
  return key => field(f, key).val;
};
/* extract, apply learned rules, then make the given corrections and "export" */
function open(t, edits = {}) {
  const fields = api.extractFields("receipt", t), origName = api.nameOf(fields);
  const { n, from } = api.applyLearned("receipt", t, fields);
  fields.forEach(f => { f.orig = f.val; });
  state.result = { type: "receipt", plainText: t, origName, learnedCount: n, learnedFrom: from };
  state.fields = fields;
  const before = Object.fromEntries(fields.map(f => [f.key, f.val]));
  for (const [key, val] of Object.entries(edits)) {
    const f = fields.find(x => x.key === key);
    if (f) f.val = val; else fields.push({ key, val });
  }
  if (Object.keys(edits).length) api.learnFromEdits();
  return before;
}
beforeEach(() => mem.clear());

const ORDER = text("Page 1 of 1", "Order & Contract Confirmation",
  "Bullion Corporation Contact: Jo Citizen ABN: Order no: SO001234567",
  "ABN: 98765432109 Tel: 0400 000 000 Order date: 24/11/2026",
  "Item Name Quantity Unit Price Total Excl GST GST Total Incl GST",
  "Gold Coin In Card 1.00000 EA 168.180 168.18 0.00 168.18",
  "Shipping charge 1.00000 EA 35.000 35.00 0.00 35.00",
  "Total 0.00 203.18", "Deposit paid : 203.18 AUD", "Balance due* : 0.00 AUD",
  "*If you have purchased using credit card or Paypal, please disregard.",
  "savings, debit or transaction account. More info: example.com",
  "Registered to BPAY Pty Ltd ABN 69 079 137 518");

test("totals", () => {
  const total = (...l) => receipt("Corner Store", "Receipt", ...l)("total");
  assert.equal(total("TOTAL 22.00", "Cash paid 50.00", "Change 28.00"), "22.00");
  assert.equal(total("Total 22.00 Cash 50.00 Change 28.00"), "22.00");
  assert.equal(total("TOTAL 22.00", "Total paid 50.00", "Change 28.00"), "22.00");
  assert.equal(total("Sub total 30.00", "Discount 8.00", "Total 22.00"), "22.00");
  assert.equal(total("SUB-TOTAL 30.00", "Discount 8.00", "Total 22.00"), "22.00");
  assert.equal(total("Subtotal 30.00", "Total savings 8.00", "Total 22.00"), "22.00");
  assert.equal(total("Total 30.00", "Voucher 8.00", "Total 22.00"), "22.00");
  assert.equal(total("Total ex GST 200.00 GST 20.00", "Total inc GST 220.00"), "220.00");
  assert.equal(total("Total (incl GST) $1,234.50"), "1234.50");
  assert.equal(total("Total for 3 items: $22"), "22.00");
  assert.equal(total("Total $220.00", "Amount paid $100.00", "Balance due $120.00"), "220.00");
  assert.equal(total("Amount paid $220.00", "Amount due $0.00"), "220.00");
  assert.equal(total("Total items 3", "EFTPOS 22.00"), "22.00");
});

test("gst", () => {
  const gst = (...l) => receipt("Corner Store", ...l)("gst");
  assert.equal(gst("GST (10%) 2.00", "Total 22.00"), "2.00");
  assert.equal(gst("GST 10% $20.00", "Total $220.00"), "20.00");
  assert.equal(gst("GST @ 10.00% 2.00", "Total 22.00"), "2.00");
  assert.equal(gst("Total $22", "GST $2"), "2.00");
  assert.equal(gst("Price ex GST 20.00", "GST 2.00", "Total 22.00"), "2.00");
  assert.equal(gst("Total incl GST 22.00"), "");
  assert.equal(gst("GST free 1.00", "Total 22.00"), "");
});

test("an unlabelled date must be a real date", () => {
  assert.equal(receipt("Corner Store", "Total 22.00 Cash 50.00")("date"), "");
  assert.equal(receipt("Corner Store", "Ph 04 12 3456", "24/11/2026 14:32")("date"), "24/11/2026");
  assert.equal(receipt("Corner Store", "24 Nov 2026")("date"), "24 Nov 2026");
});

test("order confirmation with customer box and column totals", () => {
  const f = receipt(ORDER);
  assert.equal(f("merchant"), "Bullion Corporation");
  assert.equal(f("abn"), "98 765 432 109");
  assert.equal(f("date"), "24/11/2026");
  assert.equal(f("total"), "203.18");
  assert.equal(f("payment"), "");
});

test("customer details are not the supplier's", () => {
  for (const t of [
    text("Bill to Jo Citizen ABN 11 111 111 111", "Alpha Books ABN 22 222 222 222"),
    text("Alpha Books", "ABN 22 222 222 222", "Bill to:", "Jo Citizen", "ABN 11 111 111 111")
  ]) {
    const f = receipt(t);
    assert.equal(f("merchant"), "Alpha Books");
    assert.equal(f("abn"), "22 222 222 222");
  }
});

test("document type", () => {
  assert.equal(api.detectType(text("Smith Plumbing", "ABN 12 345 678 901", "Tax Invoice", "GST $20.00", "Total $220.00")), "receipt");
  assert.equal(api.detectType(text("Corner Store", "Subtotal 20.00", "EFTPOS 22.00", "Energy drink 4.00")), "receipt");
  assert.equal(api.detectType(text("Tax invoice", "Water usage 42 kilolitres", "Average daily use 400 litres",
    "Pay by cash, card or EFTPOS at any post office and keep your receipt", "GST 0.00", "Thank you")), "utility");
  assert.equal(api.detectType(text("Meeting notes", "Agenda item one: garden roster")), "document");
});

test("learned fields come back for the same supplier, and can be forgotten", () => {
  open(ORDER, { gst: "0.00", order_no: "SO001234567" });
  const next = ORDER.replace("SO001234567", "SO009999999");
  const again = open(next);
  assert.equal(again.gst, "0.00");
  assert.equal(again.order_no, "SO009999999");
  api.forgetSupplier();
  assert.equal(open(next).order_no, undefined);
});

test("rules saved by earlier versions (no @names) still apply", () => {
  mem.set("ledger.learned.v1", JSON.stringify({ "abn:98765432109": { receipt: { gst: { kind: "money", label: "Total", skip: 0 } } } }));
  assert.equal(open(ORDER).gst, "0.00");
});

test("suppliers misread the same way don't share rules", () => {
  open(text("Your purchase", "Shop: Alpha Books", "Total 10.00"), { merchant: "Alpha Books" });
  assert.equal(open(text("Your purchase", "Shop: Beta Tools", "Total 15.00")).merchant, "Your purchase");
  assert.equal(open(text("Your purchase", "Shop: Alpha Books", "Total 12.00")).merchant, "Alpha Books");
  // an entry an earlier version filed under the misread name is ignored
  mem.set("ledger.learned.v1", JSON.stringify({ "name:receipt:your purchase": { receipt: { merchant: { value: "Alpha Books" } } } }));
  assert.equal(open(text("Your purchase", "Shop: Beta Tools", "Total 15.00")).merchant, "Your purchase");
});

test("an ABN shared by two confidently named suppliers doesn't share rules", () => {
  // the customer's ABN printed with no label to identify it
  open(text("ABN 11 111 111 111", "Alpha Pty Ltd", "Total 10.00"), { merchant: "Alpha Books" });
  assert.equal(open(text("ABN 11 111 111 111", "Beta Pty Ltd", "Total 15.00")).merchant, "Beta Pty Ltd");
  assert.equal(open(text("ABN 11 111 111 111", "Alpha Pty Ltd", "Total 12.00")).merchant, "Alpha Books");
});
