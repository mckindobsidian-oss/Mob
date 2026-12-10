chrome.storage.local.get("theme").then(({ theme }) => {
  document.documentElement.dataset.theme = theme || "plain";
});

const setupLine = document.querySelector("#setup-status");
if (setupLine) {
  chrome.runtime.sendMessage({ type: "status" }).then(status => {
    setupLine.textContent = status?.linked ? (status.tracking ? "Linked · active-tab tracking enabled" : "Linked · enable tracking in Mob Flow") : "Not linked yet · follow the steps below";
  }).catch(() => { setupLine.textContent = "Open Mob to finish setup."; });
}

const snoozeBtn = document.querySelector("#snooze-pass");
const snoozeStatus = document.querySelector("#snooze-status");
if (snoozeBtn) {
  let countdown = 0;
  snoozeBtn.addEventListener("click", () => {
    if (countdown) return;
    let remaining = 5;
    snoozeBtn.disabled = true;
    snoozeBtn.textContent = `Take a breath (${remaining}s)…`;
    countdown = setInterval(() => {
      remaining--;
      if (remaining > 0) { snoozeBtn.textContent = `Take a breath (${remaining}s)…`; return; }
      clearInterval(countdown);
      countdown = 0;
      chrome.runtime.sendMessage({ type: "snooze", minutes: 5 }).then(res => {
        snoozeBtn.disabled = false;
        snoozeBtn.textContent = "5-minute pass active";
        if (snoozeStatus) snoozeStatus.textContent = res?.ok ? "Paused for 5 minutes. You can return to the previous tab or close this page." : "Unable to pause blocking.";
      }).catch(() => {
        snoozeBtn.disabled = false;
        snoozeBtn.textContent = "Pause blocking for 5 min";
      });
    }, 1000);
  });
}
