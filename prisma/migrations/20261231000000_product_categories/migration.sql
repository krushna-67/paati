CREATE TABLE "product_categories" (
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_categories_pkey" PRIMARY KEY ("name")
);

INSERT INTO "product_categories" ("name") VALUES
    ('Planter nameplate'),
    ('Chafa nameplate'),
    ('Family nameplate'),
    ('Hand painted nameplate');

UPDATE "products" SET "category" = 'Family nameplate' WHERE "name" = 'SAMPLE — Classic Teak Nameplate';
UPDATE "products" SET "category" = 'Chafa nameplate' WHERE "name" = 'SAMPLE — Brass Lotus Nameplate';
UPDATE "products" SET "category" = 'Planter nameplate' WHERE "name" = 'SAMPLE — Minimal Acrylic Nameplate';
UPDATE "products" SET "category" = 'Chafa nameplate' WHERE "name" = 'SAMPLE — Illuminated Floral Nameplate';
UPDATE "products" SET "category" = 'Hand painted nameplate' WHERE "name" = 'SAMPLE — Hand-Painted Floral Door Sign';
UPDATE "products" SET "category" = 'Chafa nameplate' WHERE "name" = 'SAMPLE — Hanging Floral Nameplate';
UPDATE "products" SET "category" = 'Family nameplate' WHERE "name" = 'SAMPLE — Textured Marathi Nameplate';
