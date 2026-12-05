import assert from "node:assert/strict";
import { test } from "vitest";
import { parseSponsor, sponsorMinimumBid } from "./sponsor";

const valid = {
  name: "Example",
  url: "https://example.com/",
  line: "Tools for teams that ship.",
};

test("a valid sponsor parses", () => {
  assert.deepEqual(parseSponsor(valid), valid);
  assert.deepEqual(
    parseSponsor({ ...valid, logo: "https://example.com/logo.svg" }),
    { ...valid, logo: "https://example.com/logo.svg" },
  );
});

test("text and addresses are trimmed", () => {
  assert.deepEqual(
    parseSponsor({
      name: "  Example ",
      url: " https://example.com/ ",
      line: "\tTools for teams that ship.\n",
      logo: " https://example.com/logo.svg ",
    }),
    { ...valid, logo: "https://example.com/logo.svg" },
  );
});

test("extra fields are ignored", () => {
  assert.deepEqual(
    parseSponsor({ ...valid, bid: 500, rotate: true, html: "<b>hi</b>" }),
    valid,
  );
});

test("anything that is not a plain object gives no sponsor", () => {
  for (const value of [null, undefined, "Example", 42, true, [valid], []]) {
    assert.equal(parseSponsor(value), null, String(value));
  }
});

test("missing or empty fields give no sponsor", () => {
  for (const key of ["name", "url", "line"] as const) {
    const { [key]: _, ...rest } = valid;
    assert.equal(parseSponsor(rest), null, `without ${key}`);
    assert.equal(parseSponsor({ ...valid, [key]: "" }), null, `empty ${key}`);
    assert.equal(
      parseSponsor({ ...valid, [key]: "   " }),
      null,
      `blank ${key}`,
    );
    assert.equal(parseSponsor({ ...valid, [key]: 1 }), null, `number ${key}`);
  }
});

test("text over the limits gives no sponsor", () => {
  assert.ok(parseSponsor({ ...valid, name: "a".repeat(40) }));
  assert.equal(parseSponsor({ ...valid, name: "a".repeat(41) }), null);
  assert.ok(parseSponsor({ ...valid, line: "a".repeat(80) }));
  assert.equal(parseSponsor({ ...valid, line: "a".repeat(81) }), null);
  // Trimming happens before the length check.
  assert.ok(parseSponsor({ ...valid, name: ` ${"a".repeat(40)} ` }));
});

test("only absolute https addresses are accepted", () => {
  for (const url of [
    "http://example.com/",
    "javascript:alert(1)",
    "data:text/html,hi",
    "ftp://example.com/",
    "//example.com/",
    "/sponsor",
    "example.com",
    "not a url",
  ]) {
    assert.equal(parseSponsor({ ...valid, url }), null, url);
    assert.equal(parseSponsor({ ...valid, logo: url }), null, `logo ${url}`);
  }
  assert.equal(parseSponsor({ ...valid, logo: 1 }), null);
  assert.equal(parseSponsor({ ...valid, logo: null }), null);
});

test("the minimum bid is in whole US dollars", () => {
  assert.ok(Number.isInteger(sponsorMinimumBid));
  assert.ok(sponsorMinimumBid > 0);
});
