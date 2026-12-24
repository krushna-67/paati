import { mountSharedChrome, escapeHtml } from "./storefront.js";

mountSharedChrome("contact");

const form = document.getElementById("contact-form");
const feedback = document.getElementById("contact-feedback");
const submitBtn = document.getElementById("contact-submit-btn");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  feedback.innerHTML = "";
  submitBtn.disabled = true;

  const payload = {
    name: document.getElementById("contact-name").value,
    email: document.getElementById("contact-email").value,
    phone: document.getElementById("contact-phone").value,
    subject: document.getElementById("contact-subject").value,
    message: document.getElementById("contact-message").value
  };

  try {
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not submit enquiry.");

    feedback.innerHTML = `
      <div class="status-banner status-success">
        ${escapeHtml(data.message)}
      </div>
    `;
    form.reset();
  } catch (err) {
    feedback.innerHTML = `
      <div class="status-banner status-error">
        ${escapeHtml(err.message)}
      </div>
    `;
  } finally {
    submitBtn.disabled = false;
  }
});
