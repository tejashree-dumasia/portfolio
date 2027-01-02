import test from "node:test";
import assert from "node:assert/strict";
import { startAggregate } from "../src/scripts/aggregate.js";

const site = "123e4567-e89b-42d3-a456-426614174000";
const token = "0123456789abcdef01234567";

function fixture({ privacy = false, optedOut = false } = {}) {
  const requests = [];
  const changes = new Map();
  const clicks = new Map();
  const input = { addEventListener: (name, listener) => changes.set(name, listener) };
  const status = {};
  const controls = {
    querySelector: selector => selector === "input" ? input : status,
    ownerDocument: { addEventListener: (name, listener) => clicks.set(name, listener) },
  };
  const browser = {
    location: {
      origin: "https://tejashreedumasia.me",
      href: "https://tejashreedumasia.me/?ap_campaign=" + token,
    },
    navigator: { globalPrivacyControl: privacy },
    history: { state: null, replaceState(_state, _title, url) { this.url = url; } },
    localStorage: {
      getItem: () => optedOut ? "true" : null,
      setItem() {},
      removeItem() {},
    },
    fetch: async (url, options) => requests.push({ url, options, payload: JSON.parse(options.body) }),
  };
  return { controls, browser, input, clicks, changes, requests };
}

test("counts a campaign page load without credentials or a visitor identity", () => {
  const { browser, controls, requests } = fixture();
  startAggregate(browser, site, controls);
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0].payload, { kind: "pageview", campaign: token });
  assert.equal(requests[0].options.credentials, "omit");
  assert.equal(browser.history.url.searchParams.has("ap_campaign"), false);
});

test("respects privacy signals and a saved opt-out", () => {
  for (const options of [{ privacy: true }, { optedOut: true }]) {
    const { browser, controls, requests, input } = fixture(options);
    startAggregate(browser, site, controls);
    assert.equal(input.checked, true);
    assert.equal(requests.length, 0);
  }
});

test("counts a named action, then stops immediately after opt-out", () => {
  const { browser, controls, requests, input, clicks, changes } = fixture();
  startAggregate(browser, site, controls);
  const click = { isTrusted: true, target: { closest: () => ({ dataset: { aggregateEvent: "project-open-draftly" } }) } };
  clicks.get("click")(click);
  assert.deepEqual(requests[1].payload, { kind: "click", label: "project-open-draftly" });
  input.checked = true;
  changes.get("change")();
  clicks.get("click")(click);
  assert.equal(requests.length, 2);
});
