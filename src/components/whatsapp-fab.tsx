import { MessageCircle, Phone } from "lucide-react";
import { createWhatsAppHref } from "@/lib/whatsapp";

export function WhatsAppFab({ phone }: { phone: string }) {
  const href = createWhatsAppHref(phone, "Hi! I would like to enquire about a nameplate.");
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Send us a direct enquiry on WhatsApp"
      title="Enquire on WhatsApp"
      className="fixed bottom-4 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#168b43] sm:bottom-6 sm:right-6 sm:h-14 sm:w-14"
    >
      <MessageCircle className="h-7 w-7" strokeWidth={2.2} aria-hidden="true" />
      <Phone className="absolute h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
    </a>
  );
}
