"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message })
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) throw new Error(data.error || "Unable to submit enquiry.");
      setFeedback({ type: "success", text: data.message || "Enquiry received." });
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Unable to submit enquiry."
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {feedback && (
        <div
          role="status"
          className={`rounded-md border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-[#b7dfc8] bg-[#e4f2ea] text-success"
              : "border-[#f0b8b3] bg-[#fbe8e6] text-danger"
          }`}
        >
          {feedback.text}
        </div>
      )}
      <div>
        <label htmlFor="contact-name" className="mb-1 block text-xs font-semibold text-charcoal-soft">
          Full Name *
        </label>
        <Input id="contact-name" required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <label htmlFor="contact-email" className="mb-1 block text-xs font-semibold text-charcoal-soft">
          Email Address *
        </label>
        <Input id="contact-email" type="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label htmlFor="contact-phone" className="mb-1 block text-xs font-semibold text-charcoal-soft">
          Phone / WhatsApp (optional)
        </label>
        <Input id="contact-phone" type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div>
        <label htmlFor="contact-subject" className="mb-1 block text-xs font-semibold text-charcoal-soft">
          Subject (optional)
        </label>
        <Input id="contact-subject" maxLength={140} value={subject} onChange={(e) => setSubject(e.target.value)} />
      </div>
      <div>
        <label htmlFor="contact-message" className="mb-1 block text-xs font-semibold text-charcoal-soft">
          Message *
        </label>
        <Textarea
          id="contact-message"
          rows={5}
          required
          minLength={10}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your preferred material, size, and script…"
        />
      </div>
      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? "Sending…" : "Send Enquiry"}
      </Button>
    </form>
  );
}
