// Executable spec for adblock-health.sim.mjs. NOT product code and never counted as coverage:
// it only proves the scenarios are satisfiable and that the sim itself is not broken.
// Dev 1 may copy it as a starting point.
const UBO = "uBlock0@raymondhill.net";
export function createAdblockHealth({ addons, prefs }) {
  return {
    async check() {
      const out = { state: "ok", repaired: [], updateStale: false, message: "" };
      if (prefs.getBool("aki.adblock.opt-out")) return { ...out, state: "off-by-choice", message: "Ad blocking is off because you turned it off." };
      try {
        let a = await addons.get(UBO);
        if (!a) { a = await addons.install("resource://aki/uBlock0.xpi"); out.repaired.push("installed"); }
        if (a.userDisabled) { await addons.enable(UBO); out.repaired.push("enabled"); }
        if (!a.privateAllowed) { await addons.allowPrivate(UBO); out.repaired.push("private"); }
        if (out.repaired.length) out.state = "repaired";
      } catch {
        return { ...out, state: "unavailable", message: "Ad blocking could not be started. Open Add-ons to turn uBlock Origin on." };
      }
      try { await addons.update(UBO); } catch { out.updateStale = true; }
      return out;
    },
  };
}
