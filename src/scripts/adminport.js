const origin = "https://admin.tejashreedumasia.me";
const sites = new Set(["https://tejashreedumasia.me", "https://www.tejashreedumasia.me"]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Only a verified installation can enable this integration. Never derive
// the service URL, site or traffic classification from visitor input.
export async function connect(counter, browser) {
  const site = counter.dataset.site;
  if (!uuid.test(site) || !sites.has(browser.location.origin)) return;

  const { navigator, document } = browser;
  if (!navigator.globalPrivacyControl && navigator.doNotTrack !== "1") {
    // The v1 tracker owns the consent UI, collection and withdrawal lifecycle.
    // It must refuse collection until the visitor explicitly opts in.
    const tracker = document.createElement("script");
    tracker.async = true;
    tracker.crossOrigin = "anonymous";
    tracker.referrerPolicy = "no-referrer";
    tracker.dataset.site = site;
    tracker.dataset.consent = "required";
    tracker.src = origin + "/tracker/v1/tracker.js";
    document.head.append(tracker);
  }

  // Reading the anonymous aggregate must never count as a visit.
  try {
    const response = await browser.fetch(
      origin + "/api/v1/public/sites/" + site + "/recognized-browsers",
      {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        signal: AbortSignal.timeout(3000),
      },
    );
    if (!response.ok) return;
    const data = await response.json();
    if (
      data.site_id !== site ||
      data.traffic_class !== "external" ||
      data.window_days !== 30 ||
      data.complete !== true ||
      !Number.isSafeInteger(data.count) ||
      data.count < 0
    ) return;

    const label = data.count === 1 ? "recognized browser" : "recognized browsers";
    counter.textContent = data.count.toLocaleString("en") + " " + label + " in the last 30 days";
    counter.hidden = false;
  } catch {
    // An unavailable or suppressed count is unknown. Keep the footer intact.
  }
}
