(() => {
  const openBtn = document.getElementById("open-dialog-btn");
  const dialog = document.getElementById("record-dialog");
  const cancelBtn = document.getElementById("cancel-dialog-btn");
  const form = document.getElementById("record-form");
  const statusRegion = document.getElementById("status-region");

  if (openBtn && dialog && typeof dialog.showModal === "function") {
    openBtn.addEventListener("click", () => {
      dialog.showModal();
    });

    cancelBtn?.addEventListener("click", () => {
      dialog.close("cancel");
      openBtn.focus();
    });

    dialog.addEventListener("close", () => {
      openBtn.focus();
    });
  }

  form?.addEventListener("submit", (event) => {
    if (!form.checkValidity()) {
      event.preventDefault();
      form.reportValidity();
      statusRegion.textContent = "Validation failed. Check required fields.";
      return;
    }
    event.preventDefault();
    statusRegion.textContent = "Record validated locally and queued.";
  });
})();