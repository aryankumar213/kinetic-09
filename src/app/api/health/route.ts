import { NextResponse } from "next/server";
import { getDb, isPostgresUrlConfigured } from "@/db";
import { getRazorpayKeyMode, isRazorpayConfigured } from "@/lib/razorpay";
import { isStripeConfigured } from "@/lib/stripe";

export async function GET() {
  try {
    await getDb();
    return NextResponse.json({
      ok: true,
      brand: "KINETIC // 09",
      database: isPostgresUrlConfigured() ? "postgresql" : "pglite-embedded",
      gateways: {
        razorpay: isRazorpayConfigured() ? "live" : "sandbox",
        razorpayKeyMode: getRazorpayKeyMode(),
        gpay: isRazorpayConfigured() ? "razorpay-upi" : "sandbox-upi",
        stripe: isStripeConfigured() ? "live" : "sandbox",
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Health check error:", error);
    return NextResponse.json(
      { ok: false, error: "Database initialization failed" },
      { status: 500 }
    );
  }
}
