(() => {
  const colors = { violet: "#191721", plain: "#131618", daylight: "#f7f7f1", ocean: "#0c1725", forest: "#0c201a", photo: "#0c201a" };
  const aliases = { dusk: "ocean", moss: "forest" };
  try {
    const device = JSON.parse(localStorage.getItem("mob:device-preferences") || "{}");
    const guest = JSON.parse(localStorage.getItem("mob:guest") || "{}").settings || {};
    const choice = localStorage.getItem("mob:last-palette") || device.theme || guest.theme || "plain";
    const theme = aliases[choice] || choice;
    if (!Object.hasOwn(colors, theme)) return;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = colors[theme];
  } catch {
    // The page can still use its default theme if local storage is unavailable.
  }
})();
