import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { setSessionCookie } from "@/lib/auth";

const loginSchema = z.union([
  z.object({
    demoRole: z.enum(["buyer", "admin"]),
  }),
  z.object({
    email: z.string().email(),
    password: z.string().min(6),
  }),
]);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide valid credentials." },
        { status: 400 }
      );
    }

    const db = await getDb();

    if ("demoRole" in parsed.data) {
      const targetEmail =
        parsed.data.demoRole === "admin"
          ? "admin@kinetic09.studio"
          : "buyer@kinetic09.studio";
      const rows = await db
        .select()
        .from(users)
        .where(eq(users.email, targetEmail));
      const user = rows[0];
      if (!user) {
        return NextResponse.json(
          { error: "Demo account not found." },
          { status: 404 }
        );
      }

      const payload = {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role === "admin" ? ("admin" as const) : ("buyer" as const),
      };
      await setSessionCookie(payload);
      return NextResponse.json({ user: payload });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const rows = await db.select().from(users).where(eq(users.email, email));
    const user = rows[0];
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const payload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role === "admin" ? ("admin" as const) : ("buyer" as const),
    };
    await setSessionCookie(payload);
    return NextResponse.json({ user: payload });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Authentication error." },
      { status: 500 }
    );
  }
}
