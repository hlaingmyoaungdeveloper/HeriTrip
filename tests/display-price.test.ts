import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MMK_PER_USD,
  displayExchangeRate,
  mmkToDisplayUsd,
  usd,
} from "../lib/display-price";

test("display currency conversion never changes the MMK source value", () => {
  const price = 42_000;

  assert.equal(displayExchangeRate(undefined), DEFAULT_MMK_PER_USD);
  assert.equal(displayExchangeRate("0"), DEFAULT_MMK_PER_USD);
  assert.equal(displayExchangeRate("2100"), 2100);
  assert.equal(mmkToDisplayUsd(price), 10);
  assert.equal(price, 42_000);
  assert.equal(usd(10), "$10.00");
});
