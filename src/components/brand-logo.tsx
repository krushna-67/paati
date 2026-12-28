import Image from "next/image";
import { BRAND_NAME } from "@/lib/config";

export function BrandLogo({ className = "" }: { className?: string }) {
  return <Image src="/images/paati-logo.jpg" alt={BRAND_NAME} width={640} height={400} className={`block object-contain ${className}`} />;
}
