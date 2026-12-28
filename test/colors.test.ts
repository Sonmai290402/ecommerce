import { test } from "node:test";
import assert from "node:assert/strict";
import { parseHex } from "../src/lib/color";
test("T27 · Xem trước mã HEX đã dán", () => {
  assert.equal(parseHex(" #fAc "), "#FFAACC");
  assert.equal(parseHex("00aacc"), "#00AACC");
  for (const value of ["", "#12", "GGGGGG", "12345678"])
    assert.equal(parseHex(value), null);
});
