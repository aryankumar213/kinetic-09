import bcrypt from "bcryptjs";
import { count } from "drizzle-orm";
import type { KineticDb } from "./index";
import {
  users,
  drops,
  products,
  productVariants,
  promoCodes,
  reviews,
  orders,
  orderItems,
} from "./schema";

export async function seedDatabase(db: KineticDb): Promise<void> {
  const existingProducts = await db.select({ value: count() }).from(products);
  if ((existingProducts[0]?.value ?? 0) > 0) {
    return;
  }

  const now = new Date();
  const dropEnds = new Date(now.getTime() + 1000 * 60 * 60 * 42); // 42h live countdown
  const nextDropStarts = new Date(now.getTime() + 1000 * 60 * 60 * 96); // 4 days upcoming

  const buyerHash = await bcrypt.hash("KineticBuyer09!", 10);
  const adminHash = await bcrypt.hash("KineticAdmin09!", 10);

  await db
    .insert(users)
    .values([
      {
        id: "usr-demo-buyer",
        email: "buyer@kinetic09.studio",
        name: "Marcus Vance",
        passwordHash: buyerHash,
        role: "buyer",
      },
      {
        id: "usr-demo-admin",
        email: "admin@kinetic09.studio",
        name: "Sora Takahashi",
        passwordHash: adminHash,
        role: "admin",
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(drops)
    .values([
      {
        id: "drop-09",
        code: "DROP // 09",
        title: "CARBON VELOCITY",
        subtitle:
          "Engineered footwear & storm-sealed outerwear built for nocturnal urban transit.",
        status: "live",
        startsAt: new Date(now.getTime() - 1000 * 60 * 60 * 6),
        endsAt: dropEnds,
        heroImage: "/images/hero-drop.jpg",
      },
      {
        id: "drop-10",
        code: "DROP // 10",
        title: "ORBITAL ARCHIVE",
        subtitle: "Zero-gravity Dyneema shells & carbon plate trail prototypes.",
        status: "upcoming",
        startsAt: nextDropStarts,
        endsAt: null,
        heroImage: "/images/sneaker-monolith-03.svg",
      },
    ])
    .onConflictDoNothing();

  const productSeed = [
    {
      id: "prod-apex-01",
      slug: "k09-apex-carbon-runner",
      sku: "KN09-FTW-001",
      name: "K-09 APEX CARBON RUNNER",
      tagline: "Dual-density Pebax propulsion with exposed carbon chassis.",
      description:
        "Built around a full-length forked carbon fiber plate and nitrogen-infused midsole, the K-09 Apex pairs brutalist industrial geometry with featherweight marathon responsiveness. Finished in matte obsidian mesh with electric volt energy pods.",
      category: "FOOTWEAR",
      dropId: "drop-09",
      priceCents: 28500,
      compareAtCents: 32000,
      colorway: "Obsidian / Volt-09",
      material: "Ballistic Ripstop + Carbon Plate",
      badge: "LIMITED DROP",
      images: JSON.stringify(["/images/sneaker-apex-01.jpg"]),
      specs: JSON.stringify({
        Weight: "242g (US 9)",
        Midsole: "Dual-Density Nitrogen Pebax",
        Plate: "Full-Length Forged Carbon",
        Outsole: "High-Abrasion Continental Rubber",
      }),
      featured: true,
      variants: [
        { id: "var-apex-8", size: "US 8", stock: 6 },
        { id: "var-apex-9", size: "US 9", stock: 4 },
        { id: "var-apex-10", size: "US 10", stock: 9 },
        { id: "var-apex-11", size: "US 11", stock: 2 },
        { id: "var-apex-12", size: "US 12", stock: 0 },
      ],
    },
    {
      id: "prod-shell-04",
      slug: "aero-shell-goretex-parka",
      sku: "KN09-OUT-004",
      name: "AERO-SHELL GORE-TEX PARKA",
      tagline: "3-layer waterproof storm membrane with magnetic Fidlock harness.",
      description:
        "Seam-taped 3L Gore-Tex Pro construction engineered for torrential downpours without sacrificing breathability. Features articulated elbows, laser-cut underarm vents, internal sling carry straps, and matte storm hardware.",
      category: "OUTERWEAR",
      dropId: "drop-09",
      priceCents: 46000,
      compareAtCents: null,
      colorway: "Matte Pitch Black",
      material: "3L GORE-TEX Pro 80D Nylon",
      badge: "GORE-TEX",
      images: JSON.stringify(["/images/jacket-shell-04.jpg"]),
      specs: JSON.stringify({
        Waterproofness: "28,000mm Hydrostatic Head",
        Seams: "13mm Micro-Taped",
        Hardware: "Fidlock V-Buckle + YKK AquaGuard",
        Fit: "Relaxed Technical Cut",
      }),
      featured: true,
      variants: [
        { id: "var-shell-s", size: "S", stock: 5 },
        { id: "var-shell-m", size: "M", stock: 7 },
        { id: "var-shell-l", size: "L", stock: 3 },
        { id: "var-shell-xl", size: "XL", stock: 4 },
      ],
    },
    {
      id: "prod-hoodie-05",
      slug: "heavyweight-boxy-hoodie-09",
      sku: "KN09-APP-005",
      name: "09 HEAVYWEIGHT BOXY HOODIE",
      tagline: "520gsm enzyme-washed French terry with dropped architectural shoulder.",
      description:
        "Cut from custom-milled 520gsm heavyweight organic cotton terry and finished with an enzyme mineral wash for depth. Double-lined structured hood, hidden side-seam zip pocket, and tonal reverse-lock stitching.",
      category: "APPAREL",
      dropId: "drop-09",
      priceCents: 18500,
      compareAtCents: null,
      colorway: "Mineral Charcoal",
      material: "520gsm Organic French Terry",
      badge: "SELLING FAST",
      images: JSON.stringify(["/images/hoodie-heavy-05.jpg"]),
      specs: JSON.stringify({
        FabricWeight: "520 GSM",
        Finish: "Enzyme Mineral Wash",
        Hood: "Double-Layer Structured",
        Fit: "Cropped Boxy Silhouette",
      }),
      featured: true,
      variants: [
        { id: "var-hoodie-s", size: "S", stock: 8 },
        { id: "var-hoodie-m", size: "M", stock: 3 },
        { id: "var-hoodie-l", size: "L", stock: 11 },
        { id: "var-hoodie-xl", size: "XL", stock: 6 },
      ],
    },
    {
      id: "prod-cargo-06",
      slug: "proto-cargo-articulated-pant",
      sku: "KN09-APP-006",
      name: "PROTO-CARGO ARTICULATED PANT",
      tagline: "4-way stretch Schoeller dryskin with 8 ergonomic utility pockets.",
      description:
        "Patterned with 14 anatomical knee darts for unrestricted movement. Constructed from water-repellent Japanese technical twill with expandable gusseted cargo bays and a quick-release magnetic cobra belt.",
      category: "APPAREL",
      dropId: "drop-09",
      priceCents: 24000,
      compareAtCents: 27500,
      colorway: "Carbon Black",
      material: "Schoeller 4-Way Stretch Twill",
      badge: "ARCHIVAL CUT",
      images: JSON.stringify(["/images/cargo-tech-06.jpg"]),
      specs: JSON.stringify({
        Pockets: "8 Modular Compartments",
        Waist: "Integrated Magnetic Cobra Belt",
        DWR: "PFC-Free Water Repellent",
        Cuff: "Drawcord Toggle Taper",
      }),
      featured: true,
      variants: [
        { id: "var-cargo-28", size: "28", stock: 4 },
        { id: "var-cargo-30", size: "30", stock: 7 },
        { id: "var-cargo-32", size: "32", stock: 5 },
        { id: "var-cargo-34", size: "34", stock: 2 },
      ],
    },
    {
      id: "prod-bag-07",
      slug: "vector-dyneema-crossbody",
      sku: "KN09-ACC-007",
      name: "VECTOR DYNEEMA CROSSBODY",
      tagline: "Ultralight 5.0oz Dyneema composite sling with anodized hardware.",
      description:
        "Fifteen times stronger than steel by weight. The Vector Sling organizes everyday carry gear in a weatherproof 6L shell, anchored by a CNC-machined anodized orange alloy carabiner and padded quick-adjust strap.",
      category: "ACCESSORIES",
      dropId: "drop-09",
      priceCents: 14500,
      compareAtCents: null,
      colorway: "Dyneema Black / Signal Orange",
      material: "Dyneema Composite + Ballistic 1680D",
      badge: "EDC ESSENTIAL",
      images: JSON.stringify(["/images/bag-sling-07.jpg"]),
      specs: JSON.stringify({
        Capacity: "6.0 Liters",
        Shell: "DCF 5.0oz Waterproof Laminate",
        Hardware: "Anodized 7075 Aluminum",
        Weight: "310g",
      }),
      featured: false,
      variants: [{ id: "var-bag-os", size: "ONE SIZE", stock: 12 }],
    },
    {
      id: "prod-vapor-02",
      slug: "vortex-hitop-prototype",
      sku: "KN09-FTW-002",
      name: "VORTEX HI-TOP PROTOTYPE",
      tagline: "Architectural bone-leather collar with crimson tension lock.",
      description:
        "Numbered prototype release fusing Italian tumbled calfskin with ballistic nylon collar lockdown. Features an asymmetrical ankle stabilization strap and sculpted dual-density cupsole.",
      category: "FOOTWEAR",
      dropId: "drop-09",
      priceCents: 31000,
      compareAtCents: null,
      colorway: "Bone / Titanium / Crimson",
      material: "Full-Grain Calfskin + Nylon Ripstop",
      badge: "PROTOTYPE",
      images: JSON.stringify(["/images/sneaker-vapor-02.svg"]),
      specs: JSON.stringify({
        Edition: "Numbered / 500 Pairs",
        Closure: "Speed-Lace + Velcro Collar Lock",
        Insole: "Ortholite Cork-Infused",
        Origin: "Portugese Atelier",
      }),
      featured: false,
      variants: [
        { id: "var-vapor-8", size: "US 8", stock: 3 },
        { id: "var-vapor-9", size: "US 9", stock: 5 },
        { id: "var-vapor-10", size: "US 10", stock: 2 },
        { id: "var-vapor-11", size: "US 11", stock: 0 },
      ],
    },
    {
      id: "prod-monolith-03",
      slug: "monolith-gtx-trail",
      sku: "KN09-FTW-003",
      name: "MONOLITH GTX TRAIL",
      tagline: "All-terrain Gore-Tex membrane with Vibram Megagrip lug sole.",
      description:
        "Built for wet concrete and alpine scree alike. A reflective 3M silver TPU cage wraps a waterproof Gore-Tex bootie, anchored to a deep-lugged Vibram Megagrip platform with quick-toggle Kevlar lacing.",
      category: "FOOTWEAR",
      dropId: "drop-09",
      priceCents: 26500,
      compareAtCents: 29500,
      colorway: "Slate / 3M Silver / Volt",
      material: "GORE-TEX Membrane + Vibram Megagrip",
      badge: "ALL-WEATHER",
      images: JSON.stringify(["/images/sneaker-monolith-03.svg"]),
      specs: JSON.stringify({
        Traction: "Vibram Megagrip 5mm Lugs",
        Lacing: "Kevlar Speed-Toggle",
        Visibility: "360-Degree 3M Reflective",
        Waterproofing: "GORE-TEX Invisible Fit",
      }),
      featured: false,
      variants: [
        { id: "var-mono-8", size: "US 8", stock: 7 },
        { id: "var-mono-9", size: "US 9", stock: 6 },
        { id: "var-mono-10", size: "US 10", stock: 4 },
        { id: "var-mono-11", size: "US 11", stock: 5 },
      ],
    },
  ];

  for (const item of productSeed) {
    const { variants, ...productRow } = item;
    await db.insert(products).values(productRow).onConflictDoNothing();
    for (const v of variants) {
      await db
        .insert(productVariants)
        .values({
          id: v.id,
          productId: productRow.id,
          size: v.size,
          stock: v.stock,
          reserved: 0,
        })
        .onConflictDoNothing();
    }
  }

  await db
    .insert(promoCodes)
    .values([
      {
        id: "promo-kinetic15",
        code: "KINETIC15",
        discountType: "percent",
        discountValue: 15,
        minOrderCents: 10000,
        active: true,
      },
      {
        id: "promo-drop09",
        code: "DROP09",
        discountType: "fixed",
        discountValue: 3000,
        minOrderCents: 20000,
        active: true,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(reviews)
    .values([
      {
        id: "rev-1",
        productId: "prod-apex-01",
        userId: "usr-demo-buyer",
        authorName: "Marcus V.",
        rating: 5,
        fitFeedback: "True to Size",
        comment:
          "The carbon plate snap feels unreal on pavement and the matte obsidian finish looks even sharper in person.",
        verified: true,
      },
      {
        id: "rev-2",
        productId: "prod-apex-01",
        userId: null,
        authorName: "Elena K.",
        rating: 5,
        fitFeedback: "True to Size",
        comment:
          "Zero heel slip, breathable ripstop upper, and the volt accents pop under streetlights.",
        verified: true,
      },
      {
        id: "rev-3",
        productId: "prod-shell-04",
        userId: "usr-demo-buyer",
        authorName: "Marcus V.",
        rating: 5,
        fitFeedback: "Oversized",
        comment:
          "Wore this through heavy Seattle rain for 45 minutes—water literally beads right off. Internal sling strap is clutch indoors.",
        verified: true,
      },
      {
        id: "rev-4",
        productId: "prod-hoodie-05",
        userId: null,
        authorName: "Devon R.",
        rating: 5,
        fitFeedback: "Oversized",
        comment:
          "520gsm terry has insane drape. Easily beats hoodies twice this price.",
        verified: true,
      },
    ])
    .onConflictDoNothing();

  // Seed one realistic historical order for the Demo Buyer so Orders page is populated immediately
  await db
    .insert(orders)
    .values({
      id: "ord-seed-001",
      orderNumber: "KN09-4092",
      userId: "usr-demo-buyer",
      email: "buyer@kinetic09.studio",
      customerName: "Marcus Vance",
      shippingAddress: JSON.stringify({
        line1: "742 Mercer St, Apt 4B",
        city: "Seattle",
        state: "WA",
        postalCode: "98109",
        country: "US",
      }),
      subtotalCents: 28500,
      discountCents: 0,
      shippingCents: 0,
      taxCents: 2280,
      totalCents: 30780,
      promoCode: null,
      status: "shipped",
      paymentProvider: "stripe",
      stripeSessionId: "cs_test_seed_kn09_4092",
      stripePaymentIntentId: "pi_test_seed_kn09_4092",
      trackingNumber: "1Z999AA10123456784",
    })
    .onConflictDoNothing();

  await db
    .insert(orderItems)
    .values({
      id: "oi-seed-001",
      orderId: "ord-seed-001",
      productId: "prod-apex-01",
      variantId: "var-apex-9",
      productName: "K-09 APEX CARBON RUNNER",
      productImage: "/images/sneaker-apex-01.jpg",
      size: "US 9",
      quantity: 1,
      unitPriceCents: 28500,
    })
    .onConflictDoNothing();
}
