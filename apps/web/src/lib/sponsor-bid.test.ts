import assert from "node:assert/strict";
import { test } from "vitest";
import { biddingMonth, bidIssue } from "./sponsor-bid";

const now = new Date(2026, 11, 5);
const valid = {
  url: " https://example.com/tools ",
  line: " Preview environments for agent pull requests. ",
  bid: "150",
};

function href(result: ReturnType<typeof bidIssue>): URL {
  assert.ok("href" in result, JSON.stringify(result));
  return new URL(result.href);
}

test("a valid bid becomes a prefilled GitHub issue", () => {
  const issue = href(bidIssue(valid, 100, now));
  assert.equal(
    issue.origin + issue.pathname,
    "https://github.com/tartinerlabs/skills/issues/new",
  );
  assert.equal(
    issue.searchParams.get("title"),
    "Sponsor bid: example.com — $150",
  );
  const body = issue.searchParams.get("body") ?? "";
  assert.match(body, /\*\*Month:\*\* January 2027/);
  assert.match(body, /\*\*Product URL:\*\* https:\/\/example\.com\/tools\n/);
  assert.match(
    body,
    /\*\*Line:\*\* Preview environments for agent pull requests\.\n/,
  );
  assert.match(body, /\*\*Bid:\*\* \$150 a month/);
});

test("bids close on the 25th for the month after", () => {
  assert.equal(biddingMonth(new Date(2026, 11, 25)), "January 2027");
  assert.equal(biddingMonth(new Date(2026, 11, 26)), "February 2027");
});

test("the address must be https and at most 200 characters", () => {
  for (const url of [
    "http://example.com",
    "javascript:alert(1)",
    "example.com",
    "",
    `https://example.com/${"a".repeat(200)}`,
  ]) {
    const result = bidIssue({ ...valid, url }, 100, now);
    assert.ok("errors" in result && result.errors.url, url);
  }
});

test("the line must be 1 to 80 characters", () => {
  for (const line of ["", "   ", "a".repeat(81)]) {
    const result = bidIssue({ ...valid, line }, 100, now);
    assert.ok("errors" in result && result.errors.line);
  }
  assert.ok("href" in bidIssue({ ...valid, line: "a".repeat(80) }, 100, now));
});

test("the bid must be whole dollars from the minimum", () => {
  for (const bid of ["99", "100.5", "abc", "", "2000000"]) {
    const result = bidIssue({ ...valid, bid }, 100, now);
    assert.ok("errors" in result && result.errors.bid, bid);
  }
  assert.ok("href" in bidIssue({ ...valid, bid: "100" }, 100, now));
});

test("missing fields are errors, not crashes", () => {
  const result = bidIssue({ url: null, line: null, bid: null }, 100, now);
  assert.ok("errors" in result);
  assert.deepEqual(Object.keys(result.errors).sort(), ["bid", "line", "url"]);
});

test("a bid with errors sends back the values it was given", () => {
  const result = bidIssue({ ...valid, url: "http://example.com" }, 100, now);
  assert.ok("errors" in result);
  assert.deepEqual(result.values, {
    url: "http://example.com",
    line: "Preview environments for agent pull requests.",
    bid: "150",
  });
});

test("the values sent back are no longer than the fields allow", () => {
  const result = bidIssue(
    {
      url: `https://${"a".repeat(500)}.com`,
      line: "a".repeat(500),
      bid: "1".repeat(50),
    },
    100,
    now,
  );
  assert.ok("errors" in result);
  assert.equal(result.values.url.length, 200);
  assert.equal(result.values.line.length, 80);
  assert.equal(result.values.bid.length, 12);
});
