/* Star Math — back up / restore saved charts (2026-08-03).

   Charts live in localStorage on one device. Anything that clears this origin
   takes them with it, and the Cache Storage mirror is no help because it sits
   in the same storage bucket and dies in the same sweep. A file the user
   actually holds is the only real defence — and the share sheet matters more
   than the download here, because a file sitting in Downloads still dies with
   the phone.

   Data layer is people.js (SMPeople.exportAll / importAll). This is UI only. */
(function () {
  "use strict";
  var outBtn = document.getElementById("backupBtn"),
    inBtn = document.getElementById("restoreBtn"),
    file = document.getElementById("restoreFile");
  if (!outBtn || !inBtn || !file) return;

  function say(msg) {
    var p = window.SMPeople;
    if (p && p.toast) p.toast(msg); else alert(msg);
  }
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  function stamp() {
    var d = new Date(), p2 = function (v) { return (v < 10 ? "0" : "") + v; };
    return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  }

  function doExport() {
    var p = window.SMPeople; if (!p) return;
    var data = p.exportAll();
    if (!data.people.length) { say("Nothing to back up yet. Save a chart first."); return; }
    var name = "star-math-charts-" + stamp() + ".json";
    var json = JSON.stringify(data, null, 2);
    var blob = new Blob([json], { type: "application/json" });
    var ok = "Backed up " + plural(data.people.length, "chart") + ". Keep that file somewhere off this phone.";

    /* share sheet first (Drive, mail-to-self, Files): the point is to get the
       backup OFF the device. Only claim success when the share resolves —
       cancelling used to be indistinguishable from saving. */
    var f = null;
    try { f = new File([blob], name, { type: "application/json" }); } catch (e) {}
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f], title: "Star Math charts" }).then(function () {
        say(ok); window.smTrack && smTrack("backup_share");
      }).catch(function () {});
      return;
    }
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    say(ok); window.smTrack && smTrack("backup_download");
  }

  function doRestore(ev) {
    var f = ev.target.files && ev.target.files[0];
    ev.target.value = "";                      /* re-picking the SAME file must still fire change */
    if (!f) return;
    if (f.size > 512 * 1024) { say("That file is too big to be a Star Math backup."); return; }
    var r = new FileReader();
    r.onerror = function () { say("Couldn't read that file."); };
    r.onload = function () {
      var data = null;
      try { data = JSON.parse(String(r.result)); } catch (e) {}
      var p = window.SMPeople;
      var res = (data && p) ? p.importAll(data) : null;
      if (!res) {
        say("That doesn't look like a Star Math backup.");
        window.smTrack && smTrack("restore_bad");
        return;
      }
      var bits = [res.added ? "Restored " + plural(res.added, "chart") + "." : "Nothing new to restore."];
      if (res.duplicate) bits.push(plural(res.duplicate, "chart") + " already saved.");
      if (res.overflow) bits.push(plural(res.overflow, "chart") + " didn't fit, your list is full.");
      if (res.invalid) bits.push(plural(res.invalid, "entry") + " couldn't be read.");
      if (res.meRestored) bits.push("Your own chart is marked again.");
      say(bits.join(" "));
      window.smTrack && smTrack(res.added ? "restore_ok" : "restore_empty");
    };
    r.readAsText(f);
  }

  outBtn.addEventListener("click", doExport);
  inBtn.addEventListener("click", function () { file.click(); });
  file.addEventListener("change", doRestore);
})();
