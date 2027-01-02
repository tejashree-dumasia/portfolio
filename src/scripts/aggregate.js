const service = "https://admin.tejashreedumasia.me";
const siteID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const campaignCode = /^[a-f0-9]{24}$/;
const interaction = /^[a-z][a-z0-9-]{0,63}$/;
const origins = new Set(["https://tejashreedumasia.me", "https://www.tejashreedumasia.me"]);
const optOutKey = "portfolio-aggregate-opt-out";

export function startAggregate(browser, site, controls) {
  if (!controls || !siteID.test(site) || !origins.has(browser.location.origin)) return;
  const toggle = controls.querySelector("input");
  const status = controls.querySelector("[role=status]");
  const privacySignal = browser.navigator.globalPrivacyControl || browser.navigator.doNotTrack === "1";
  let optedOut = false;
  try { optedOut = browser.localStorage.getItem(optOutKey) === "true"; } catch {}
  toggle.checked = Boolean(privacySignal || optedOut);
  toggle.disabled = Boolean(privacySignal);
  if (privacySignal) status.textContent = "Your browser’s privacy preference is active.";
  controls.hidden = false;
  toggle.addEventListener("change", () => {
    optedOut = toggle.checked;
    try {
      if (optedOut) browser.localStorage.setItem(optOutKey, "true");
      else browser.localStorage.removeItem(optOutKey);
      status.textContent = optedOut ? "Analytics paused on this browser." : "Aggregate analytics enabled.";
    } catch {
      status.textContent = "Your preference applies to this page. This browser couldn’t save it.";
    }
  });

  const page = new URL(browser.location.href);
  const value = page.searchParams.get("ap_campaign");
  if (value !== null) {
    page.searchParams.delete("ap_campaign");
    browser.history.replaceState(browser.history.state, "", page);
  }
  const endpoint = service + "/api/v2/count?" + new URLSearchParams({ site });
  function send(payload) {
    if (optedOut || privacySignal) return;
    void browser.fetch(endpoint, {
      method: "POST",
      credentials: "omit",
      keepalive: true,
      redirect: "error",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  }
  send(campaignCode.test(value || "") ? { kind: "pageview", campaign: value } : { kind: "pageview" });
  controls.ownerDocument.addEventListener("click", event => {
    if (!event.isTrusted) return;
    const label = event.target?.closest?.("[data-aggregate-event]")?.dataset.aggregateEvent;
    if (label && interaction.test(label)) send({ kind: "click", label });
  });
}
