import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  const configs: Array<[string, string]> = [
    ["brand_name", "पाटी"],
    ["website_title", "पाटी | Handcrafted Nameplates"],
    ["currency", "INR"],
    ["locale", "en-IN"]
  ];

  for (const [key, value] of configs) {
    await prisma.systemConfig.upsert({
      where: { key },
      update: { value },
      create: { key, value }
    });
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: { name: "पाटी Admin", role: "ADMIN", passwordHash: hashPassword(adminPassword) },
      create: {
        email: adminEmail,
        name: "पाटी Admin",
        role: "ADMIN",
        passwordHash: hashPassword(adminPassword)
      }
    });
    console.log("Configured admin account is ready.");
  } else {
    console.log("Set ADMIN_EMAIL and ADMIN_PASSWORD to configure admin sign-in.");
  }

  const samples = [
    {
      name: "SAMPLE — Classic Teak Nameplate",
      productType: "Door Nameplate",
      sellingPrice: 1499,
      category: "Wooden Nameplates",
      material: "Solid teak wood",
      size: "12 × 6 inches",
      finish: "Hand-polished natural oil",
      productionLeadTime: "5–7 working days",
      description: "Sample listing. Personalise with a family name and house number.",
      image: "/images/sample-teak-nameplate.svg"
    },
    {
      name: "SAMPLE — Brass Lotus Nameplate",
      productType: "Door Nameplate",
      sellingPrice: 2199,
      category: "Metal Nameplates",
      material: "Brushed brass on teak backing",
      size: "14 × 7 inches",
      finish: "Brushed brass with clear coat",
      productionLeadTime: "7–10 working days",
      description: "Sample listing. A warm brass plaque with a simple lotus motif.",
      image: "/images/sample-brass-nameplate.svg"
    },
    {
      name: "SAMPLE — Minimal Acrylic Nameplate",
      productType: "Door Nameplate",
      sellingPrice: 999,
      category: "Acrylic Nameplates",
      material: "UV-printed acrylic",
      size: "10 × 5 inches",
      finish: "Matte ivory with walnut-look lettering",
      productionLeadTime: "3–5 working days",
      description: "Sample listing. A clean contemporary style for apartment doors.",
      image: "/images/sample-acrylic-nameplate.svg"
    },
    {
      name: "SAMPLE — Illuminated Floral Nameplate",
      productType: "Custom Nameplate",
      sellingPrice: 3499,
      category: "Decorative Nameplates",
      material: "Layered acrylic and wood (sample specification)",
      size: "12 × 18 inches",
      finish: "Warm backlit finish with floral detailing",
      productionLeadTime: "7–10 working days",
      description: "Sample listing based on the uploaded photo. Sample price and material; confirm final specifications before ordering.",
      image: "/images/WhatsApp Image 2026-12-24 at 21.04.00.jpeg"
    },
    {
      name: "SAMPLE — Hand-Painted Floral Door Sign",
      productType: "Door Nameplate",
      sellingPrice: 2499,
      category: "Hand-Painted Nameplates",
      material: "Painted wood (sample specification)",
      size: "12 × 8 inches",
      finish: "Dark stain with hand-painted flowers",
      productionLeadTime: "5–7 working days",
      description: "Sample listing based on the uploaded photo. Sample price and material; confirm final specifications before ordering.",
      image: "/images/WhatsApp Image 2026-12-24 at 21.04.00 (1).jpeg"
    },
    {
      name: "SAMPLE — Hanging Floral Nameplate",
      productType: "Hanging Nameplate",
      sellingPrice: 3999,
      category: "Decorative Nameplates",
      material: "Layered wood and acrylic (sample specification)",
      size: "14 × 10 inches",
      finish: "Raised floral details with hanging bracket",
      productionLeadTime: "7–10 working days",
      description: "Sample listing based on the uploaded photo. Sample price and material; confirm final specifications before ordering.",
      image: "/images/WhatsApp Image 2026-12-24 at 21.04.01.jpeg"
    },
    {
      name: "SAMPLE — Textured Marathi Nameplate",
      productType: "Personalised Nameplate",
      sellingPrice: 3299,
      category: "Textured Nameplates",
      material: "Textured panel with wood frame (sample specification)",
      size: "18 × 10 inches",
      finish: "Carved geometric texture with raised lettering",
      productionLeadTime: "7–10 working days",
      description: "Sample listing based on the uploaded photo. Sample price and material; confirm final specifications before ordering.",
      image: "/images/WhatsApp Image 2026-12-24 at 21.04.01 (1).jpeg"
    }
  ];

  for (const sample of samples) {
    const existing = await prisma.product.findFirst({ where: { name: sample.name }, select: { id: true } });
    if (existing) continue;
    const { image, ...product } = sample;
    await prisma.product.create({
      data: {
        ...product,
        status: "published",
        images: { create: [{ url: image, altText: sample.name.replace("SAMPLE — ", "") }] }
      }
    });
  }
  console.log("Sample catalogue products are ready.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
