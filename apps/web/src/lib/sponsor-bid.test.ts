import assert from "node:assert/strict";
import { test } from "vitest";
import { biddingMonth, bidIssue } from "./sponsor-bid";

const now = new Date(2026, 11, 5);
const prices = { minimumBid: 100, bookingPrice: 300 };
const valid = {
  intent: "bid",
  url: " https://example.com/tools ",
  line: " Preview environments for agent pull requests. ",
  bid: "150",
};

function href(result: ReturnType<typeof bidIssue>): URL {
  assert.ok("href" in result, JSON.stringify(result));
  return new URL(result.href);
}

test("a valid bid becomes a prefilled GitHub issue", () => {
  const issue = href(bidIssue(valid, prices, now));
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
    const result = bidIssue({ ...valid, url }, prices, now);
    assert.ok("errors" in result && result.errors.url, url);
  }
});

test("the line must be 1 to 80 characters", () => {
  for (const line of ["", "   ", "a".repeat(81)]) {
    const result = bidIssue({ ...valid, line }, prices, now);
    assert.ok("errors" in result && result.errors.line);
  }
  assert.ok(
    "href" in bidIssue({ ...valid, line: "a".repeat(80) }, prices, now),
  );
});

test("the bid must be whole dollars from the minimum", () => {
  for (const bid of ["99", "100.5", "abc", "", "2000000"]) {
    const result = bidIssue({ ...valid, bid }, prices, now);
    assert.ok("errors" in result && result.errors.bid, bid);
  }
  assert.ok("href" in bidIssue({ ...valid, bid: "100" }, prices, now));
});

test("missing fields are errors, not crashes", () => {
  const result = bidIssue(
    { intent: null, url: null, line: null, bid: null },
    prices,
    now,
  );
  assert.ok("errors" in result);
  assert.deepEqual(Object.keys(result.errors).sort(), ["bid", "line", "url"]);
});

test("a bid with errors sends back the values it was given", () => {
  const result = bidIssue({ ...valid, url: "http://example.com" }, prices, now);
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
      intent: "bid",
      url: `https://${"a".repeat(500)}.com`,
      line: "a".repeat(500),
      bid: "1".repeat(50),
    },
    prices,
    now,
  );
  assert.ok("errors" in result);
  assert.equal(result.values.url.length, 200);
  assert.equal(result.values.line.length, 80);
  assert.equal(result.values.bid.length, 12);
});

test("a booking takes the fixed price and ignores the bid field", () => {
  for (const bid of ["", "abc", "50", "1000"]) {
    const issue = href(
      bidIssue({ ...valid, intent: "book", bid }, prices, now),
    );
    assert.equal(
      issue.searchParams.get("title"),
      "Sponsor booking: example.com — $300",
    );
    const body = issue.searchParams.get("body") ?? "";
    assert.match(body, /\*\*Booking:\*\* \$300 a month, the fixed price/);
    assert.doesNotMatch(body, /\*\*Bid:\*\*/);
    assert.match(body, /If a bid of \$300 or more is already in, the bid wins/);
  }
});

test("a bid, or a form without an intent, still needs a valid bid", () => {
  for (const intent of ["bid", null, "", "other"]) {
    const result = bidIssue({ ...valid, intent, bid: "" }, prices, now);
    assert.ok("errors" in result && result.errors.bid, String(intent));
  }
});

test("a booking still checks the address and the line", () => {
  const result = bidIssue(
    { ...valid, intent: "book", url: "http://example.com", line: "" },
    prices,
    now,
  );
  assert.ok("errors" in result);
  assert.deepEqual(Object.keys(result.errors).sort(), ["line", "url"]);
});
