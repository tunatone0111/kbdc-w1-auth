import { NextResponse } from "next/server";
import jwt from 'jsonwebtoken';
import { getDb } from "../../db";
import { Address } from "viem";

export async function GET(request: Request) {
    const authorization = request.headers.get('Authorization');
    if (!authorization) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const token = authorization.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { address: Address };

    const db = await getDb();
    const user = db.data.users.find((user) => user.address === decoded.address);
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    return NextResponse.json({ address: user.address, createdAt: user.createdAt });
}