import test from "node:test";
import assert from "node:assert/strict";
import { connect } from "../src/scripts/adminport.js";

const site = "e1d67c08-2894-476f-b478-39cdf2c15052";
const report = {
  site_id: site, traffic_class: "external", window_days: 30, complete: true, count: 1234,
};

function setup(data = report) {
  const scripts = [];
  const requests = [];
  const counter = { dataset: { site }, hidden: true };
  const browser = {
    location: { origin: "https://tejashreedumasia.me" },
    navigator: {},
    document: {
      createElement: () => ({ dataset: {} }),
      head: { append: (script) => scripts.push(script) },
    },
    fetch: async (url, options) => {
      requests.push({ url, options });
      return { ok: true, json: async () => data };
    },
  };
  return { browser, counter, scripts, requests };
}

test("no requests without a valid configuration or on a preview host", async () => {
  for (const value of [undefined, "", "../admin", site]) {
    const { browser, counter, scripts, requests } = setup();
    counter.dataset.site = value;
    if (value === site) browser.location.origin = "https://preview.invalid";
    await connect(counter, browser);
    assert.equal(scripts.length + requests.length, 0);
    assert.equal(counter.hidden, true);
  }
});

test("requests a consent-gated tracker and only a public aggregate", async () => {
  const { browser, counter, scripts, requests } = setup();
  await connect(counter, browser);
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, "https://admin.tejashreedumasia.me/tracker/v1/tracker.js");
  assert.deepEqual(scripts[0].dataset, { site, consent: "required" });
  assert.equal(scripts[0].referrerPolicy, "no-referrer");
  assert.equal(scripts[0].crossOrigin, "anonymous");
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url,
    "https://admin.tejashreedumasia.me/api/v1/public/sites/" + site + "/recognized-browsers");
  assert.equal(requests[0].options.credentials, "omit");
  assert.equal(requests[0].options.referrerPolicy, "no-referrer");
  assert.equal(requests[0].options.redirect, "error");
  assert.ok(requests[0].options.signal instanceof AbortSignal);
  assert.equal(counter.hidden, false);
  assert.equal(counter.textContent, "1,234 recognized browsers in the last 30 days");
});

test("privacy signals prevent loading the tracker", async () => {
  for (const signal of [{ globalPrivacyControl: true }, { doNotTrack: "1" }]) {
    const { browser, counter, scripts } = setup({ ...report, count: 1 });
    browser.navigator = signal;
    await connect(counter, browser);
    assert.equal(scripts.length, 0);
    assert.equal(counter.textContent, "1 recognized browser in the last 30 days");
  }
});

test("hide mismatched, incomplete or malformed reports", async () => {
  for (const change of [
    { site_id: "other" }, { traffic_class: "all" }, { window_days: 7 },
    { complete: false }, { count: -1 }, { count: 0.5 }, { count: null },
    { count: Number.MAX_SAFE_INTEGER + 1 }, { count: "<img>" },
  ]) {
    const { browser, counter } = setup({ ...report, ...change });
    await connect(counter, browser);
    assert.equal(counter.hidden, true);
    assert.equal(counter.textContent, undefined);
  }
});

test("outages and non-JSON responses leave the count hidden", async () => {
  for (const fetch of [
    async () => { throw new Error("offline"); },
    async () => ({ ok: false, json: async () => report }),
    async () => ({ ok: true, json: async () => JSON.parse("invalid") }),
  ]) {
    const { browser, counter } = setup();
    browser.fetch = fetch;
    await connect(counter, browser);
    assert.equal(counter.hidden, true);
  }
});
