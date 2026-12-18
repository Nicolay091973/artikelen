const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function appContext() {
  const html = fs.readFileSync(path.join(__dirname, "..", "bestellen.html"), "utf8");
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1].split("// INIT")[0];
  const context = vm.createContext({ document: { addEventListener() {} } });
  vm.runInContext(script, context);
  vm.runInContext("renderProducts = () => {}; persistCart = () => {};", context);
  return context;
}

test("verschillende artikelen met hetzelfde nummer blijven afzonderlijk in de winkelwagen", () => {
  const context = appContext();
  vm.runInContext(`
    state.products = normalizeProducts([
      { Productnummer: "P21502", Naam: "Stickers A", Cat: "Etiketten" },
      { Productnummer: "P21502", Naam: "Stickers B", Cat: "Etiketten" }
    ]);
    setQty(cartKeyForProduct(state.products[0]), 2);
    setQty(cartKeyForProduct(state.products[1]), 1);
    setItemNote(cartKeyForProduct(state.products[1]), "apart");
  `, context);
  const result = JSON.parse(vm.runInContext(
    "JSON.stringify(Object.values(state.cart).map(it => [it.product.productnummer, it.product.naam, it.aantal, it.opmerking]))",
    context
  ));
  assert.deepEqual(result, [
    ["P21502", "Stickers A", 2, ""],
    ["P21502", "Stickers B", 1, "apart"]
  ]);
});

test("een bestaande winkelwagenregel blijft gekoppeld aan het juiste dubbele artikel", () => {
  const context = appContext();
  vm.runInContext(`
    state.products = normalizeProducts([
      { Productnummer: "P21502", Naam: "Stickers A", Cat: "Etiketten" },
      { Productnummer: "P21502", Naam: "Stickers B", Cat: "Etiketten" }
    ]);
    state.cart = { P21502: { product: { productnummer: "P21502", naam: "Stickers B" }, aantal: 3, opmerking: "" } };
  `, context);
  assert.equal(vm.runInContext("cartKeyForProduct(state.products[1])", context), "P21502");
  assert.notEqual(vm.runInContext("cartKeyForProduct(state.products[0])", context), "P21502");
});
