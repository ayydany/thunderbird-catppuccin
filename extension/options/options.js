"use strict";

const field = document.getElementById("domains");
const status = document.getElementById("status");

function show(text, isError = false) {
  status.textContent = text;
  status.classList.toggle("error", isError);
  field.setAttribute("aria-invalid", isError);
}

document.querySelector("form").addEventListener("submit", async event => {
  event.preventDefault();
  const values = field.value.split(/[\s,]+/).filter(Boolean);
  try {
    const { domains, invalid } = await browser.addyHeader.setDomains(values);
    if (invalid) {
      show(`Not saved. Not a valid domain: ${invalid.join(", ")}`, true);
      return;
    }
    field.value = domains.join("\n");
    show("Saved. Reopen a message to see the change.");
  } catch (error) {
    console.error(error);
    show("Couldn't save the domains.", true);
  }
});

field.addEventListener("input", () => show(""));

browser.addyHeader.getDomains().then(domains => {
  field.value = domains.join("\n");
});
