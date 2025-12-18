import { NextResponse } from "next/server";
import { Address, verifyMessage } from 'viem'
import { getDb } from "../../db";
import jwt from 'jsonwebtoken';
import { UUID } from "crypto";

export async function POST(request: Request) {
    const { message: rawMessage, address, signature } = await request.json();

    const message = Buffer.from(rawMessage.slice(2), 'hex').toString('utf8');

    const isValid = await verifyMessage({
        address,
        message,
        signature,
    });

    if (!isValid) {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const db = await getDb();

    try {
        const nonce = db.data.nonces[address as Address]?.nonce;
        const parsedMessage = JSON.parse(message) as { nonce: UUID; expiresAt: number };
        if (!nonce) throw new Error('Invalid nonce');
        if (nonce !== parsedMessage.nonce) throw new Error('Invalid nonce');
        if (parsedMessage.expiresAt < Date.now()) throw new Error('Expired nonce');

        delete db.data.nonces[address as Address];
        await db.write();
    } catch {
        return NextResponse.json({ error: 'Invalid nonce' }, { status: 400 });
    }

    const user = db.data.users.find((user) => user.address === address);

    if (!user) {
        db.data.users.push({ address, createdAt: Date.now() });
    }

    const token = jwt.sign({ address }, process.env.JWT_SECRET as string, { expiresIn: '10m' });

    return NextResponse.json({ success: true, token });
}