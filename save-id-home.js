"use strict";

(() => {
  const menu = document.getElementById("save-id");
  const summary = menu.querySelector("summary");
  function openFromLink() {
    if (location.hash === "#save-id") menu.open = true;
  }
  openFromLink();
  window.addEventListener("hashchange", openFromLink);
  document.addEventListener("click", event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  menu.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    summary.focus();
  });

  const form = document.getElementById("save-id-form");
  const input = document.getElementById("next-save-id");
  const current = document.getElementById("current-save-id");
  const status = document.getElementById("save-id-status");
  const issue = document.getElementById("issue-save-id");
  const copy = document.getElementById("copy-save-id");
  const submit = form.querySelector('[type="submit"]');

  function render() {
    const id = PicoSave.current();
    const valid = PicoSave.validId(id);
    current.textContent = valid ? id : "未設定";
    copy.hidden = !valid;
    issue.hidden = Boolean(id);
  }

  function canSwitch(id) {
    if (!id) return true;
    const keys = [
      "pico.save.v1.bit-reboot-survivors." + id,
      "pico.cache.v1.realm-diver." + id,
      "pico.cache.v1." + id + ".orbit-break"
    ];
    return keys.every(key => {
      const state = JSON.parse(localStorage.getItem(key) || "null");
      return !state?.dirty;
    });
  }

  async function run(action) {
    issue.disabled = submit.disabled = true;
    status.textContent = "サーバーに接続中…";
    try { status.textContent = await action(); }
    catch (error) {
      status.textContent = error.status === 404 ? "IDが存在しないか、一度も保存されていません。" :
        error.status === "pending" ? "未送信のセーブがあります。ゲームで再同期してから切り替えてください。" :
        "サーバーに接続できません。現在のセーブIDを保持しました。";
    } finally {
      render();
      issue.disabled = submit.disabled = false;
    }
  }

  async function identify(force) {
    const id = await PicoSave.identify(force);
    return id ? "" : "既存IDを入力するか、新規発行を試してください。";
  }

  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(PicoSave.current());
      status.textContent = "セーブIDをコピーしました。";
    } catch { status.textContent = "画面に表示されたIDを控えてください。"; }
  });
  issue.addEventListener("click", () => void run(() => identify(true)));
  form.addEventListener("submit", event => {
    event.preventDefault();
    const next = input.value.trim();
    const old = PicoSave.current();
    if (!PicoSave.validId(next)) { status.textContent = "半角数字12桁で入力してください。"; return; }
    if (next === old) { status.textContent = "現在のIDと同じです。"; return; }
    if (!confirm("同期先を切り替えます。データは合成されません。現在のIDは控えましたか？")) return;
    void run(async () => {
      await PicoSave.change(old, next, () => canSwitch(old));
      input.value = "";
      return "同期先を切り替えました。";
    });
  });
  window.addEventListener("storage", event => { if (event.key === PicoSave.idKey) render(); });
  render();
  if (!PicoSave.current()) void run(() => identify(false));
})();
