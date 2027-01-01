const preferences = document.querySelector("#analytics-preferences");
const counter = document.querySelector("#analytics-counter");

if (counter) {
  fetch("https://admin.tejashreedumasia.me/api/v1/public/visitors", {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
  }).then(async response => {
    if (!response.ok) return;
    const { recognized_browsers: count, window_days: days } = await response.json();
    if (!Number.isSafeInteger(count) || count < 0 || days !== 30) return;
    counter.textContent = count.toLocaleString() +
      (count === 1 ? " recognized browser" : " recognized browsers") + " in the past 30 days";
    counter.hidden = false;
  }).catch(() => {});
}

if (preferences) {

if (preferences && ["https://tejashreedumasia.me", "https://www.tejashreedumasia.me"].includes(location.origin) &&
    !navigator.globalPrivacyControl && navigator.doNotTrack !== "1") {
  preferences.hidden = false;
  const site = preferences.dataset.site;
  const key = "adminport:" + site + ":";
  const status = preferences.querySelector("[role=status]");
  const invitePanel = preferences.querySelector("[data-device-invite]");
  const fragment = new URLSearchParams(location.hash.slice(1));
  const invite = fragment.get("adminport_device");
  const deviceInvite = /^[A-Za-z0-9_-]{43}$/.test(invite || "") ? invite : null;
  if (fragment.has("adminport_device")) history.replaceState(history.state, "", location.pathname + location.search);
  if (deviceInvite) {
    invitePanel.hidden = false;
    preferences.open = true;
    preferences.scrollIntoView({ block: "nearest" });
  }
  let choice;
  let pending;
  try {
    choice = localStorage.getItem(key + "consent");
    pending = localStorage.getItem(key + "withdraw");
  } catch {
    // Private or restricted browsers can disallow local storage.
  }
  let loading;
  function tracker() {
    if (window.AdminPort) return Promise.resolve(window.AdminPort);
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://admin.tejashreedumasia.me/tracker/v1/tracker.js";
      script.dataset.site = site;
      script.dataset.path = "/";
      script.dataset.consent = "managed";
      if (deviceInvite) script.dataset.suspended = "true";
      script.onload = () => resolve(window.AdminPort);
      script.onerror = reject;
      document.head.append(script);
    }).catch(error => {
      loading = null;
      throw error;
    });
    return loading;
  }
  function describe(value) {
    status.textContent = value === "allowed" ? "Analytics allowed." :
      value === "denied" ? "Analytics declined." : "";
    preferences.querySelector('[data-analytics="allow"]').setAttribute("aria-pressed", String(value === "allowed"));
    preferences.querySelector('[data-analytics="deny"]').setAttribute("aria-pressed", String(value === "denied"));
  }
  describe(choice);
  if ((!deviceInvite && choice === "allowed") || pending) tracker().catch(() => {});
  invitePanel.querySelector("[data-register-device]").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const api = await tracker();
      if (!api?.registerDevice || !(await api.registerDevice(deviceInvite))) {
        status.textContent = "This registration link could not be used. Ask the site owner for a new link.";
        return;
      }
      if (choice === "allowed") await api.setConsent(true);
      invitePanel.hidden = true;
      status.textContent = "Browser registered.";
    } catch {
      status.textContent = "Could not register this browser. Try again.";
    } finally {
      button.disabled = false;
    }
  });
  preferences.addEventListener("click", async event => {
    const button = event.target.closest("[data-analytics]");
    if (!button) return;
    const allow = button.dataset.analytics === "allow";
    choice = allow ? "allowed" : "denied";
    try {
      localStorage.setItem(key + "consent", choice);
    } catch {
      // A choice made without storage lasts for the current page.
    }
    describe(choice);
    if (!allow && !loading && !window.AdminPort && !pending) return;
    try {
      const api = await tracker();
      if (choice !== (allow ? "allowed" : "denied")) return;
      if (api && !(await api.setConsent(allow)) && !allow) {
        status.textContent = "Analytics stopped. Withdrawal will retry on your next visit.";
      }
    } catch {
      if (allow && choice === "allowed") status.textContent = "Analytics is unavailable right now.";
    }
  });
}
