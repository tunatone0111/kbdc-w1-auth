import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getDb } from "../../db";
import { Address } from "viem";

export async function POST(request: Request) {
    const { address } = await request.json();
    const nonce = randomUUID();
    const expiresAt = Date.now() + 1000 * 60 * 5; // 5 minutes
    const db = await getDb();
    db.data.nonces[address as Address] = { nonce, expiresAt };
    await db.write();
    return NextResponse.json({ nonce, expiresAt });
}