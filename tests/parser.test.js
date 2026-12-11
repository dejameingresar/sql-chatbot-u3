const assert = require("assert");
const { handle } = require("../lib/chat");

function test(name, fn) {
  try {
    fn();
    console.log("ok - " + name);
  } catch (error) {
    console.error("FAIL - " + name + ": " + error.message);
    process.exitCode = 1;
  }
}

test("lista laptops", () => {
  const r = handle({ reset: true });
  assert.ok(r.answer.includes("reiniciada"));
  const out = handle({ message: "muéstrame los laptops" });
  assert.strictEqual(out.intent, "select");
  assert.strictEqual(out.rows.length, 4);
  assert.ok(out.rows.every((x) => x.categoria === "laptops"));
});

test("filtra stock menor a 10", () => {
  const out = handle({ message: "productos con stock menor a 10" });
  assert.strictEqual(out.intent, "select");
  assert.ok(out.rows.length > 0);
  assert.ok(out.rows.every((x) => x.stock < 10));
});

test("cuenta productos", () => {
  const out = handle({ message: "cuántos productos hay" });
  assert.strictEqual(out.intent, "count");
  assert.strictEqual(out.rows[0].n, 14);
});

test("agrega producto", () => {
  const out = handle({ message: "agrega producto Teclado HyperX categoria perifericos precio 79 stock 15" });
  assert.strictEqual(out.intent, "insert");
  assert.strictEqual(out.rows[0].nombre, "Teclado HyperX");
  assert.strictEqual(out.rows[0].stock, 15);
  const count = handle({ message: "cuántos productos hay" });
  assert.strictEqual(count.rows[0].n, 15);
});

test("actualiza stock", () => {
  const out = handle({ message: "actualiza el stock de ThinkPad E14 a 20" });
  assert.strictEqual(out.intent, "update");
  assert.strictEqual(out.rows[0].stock, 20);
});

test("elimina producto", () => {
  const out = handle({ message: "elimina el producto JBL Charge 5" });
  assert.strictEqual(out.intent, "delete");
  const list = handle({ message: "muéstrame los audio" });
  assert.ok(!list.rows.some((x) => x.nombre.includes("JBL")));
});

test("agregado y promedio", () => {
  const total = handle({ message: "stock total" });
  assert.strictEqual(total.intent, "agg");
  assert.ok(total.rows[0].suma > 0);
  const avg = handle({ message: "precio promedio" });
  assert.ok(avg.rows[0].prom > 0);
});

test("top 3 más caros", () => {
  const out = handle({ message: "top 3 más caros" });
  assert.strictEqual(out.rows.length, 3);
  assert.ok(out.rows[0].precio >= out.rows[1].precio);
});
