import { UUID } from 'crypto';
import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import { resolve } from 'path';
import { Address } from 'viem';

type Db = {
    users: {
        address: string;
        createdAt: number;
    }[];
    nonces: Record<Address, {
        nonce: UUID;
        expiresAt: number;
    }>;
}

let dbInstance: Low<Db> | null = null;

export async function getDb() {
    if (!dbInstance) {
        const adapter = new JSONFile<Db>(resolve(process.cwd(), 'db.json'));
        dbInstance = new Low<Db>(adapter, { users: [], nonces: {} });
        await dbInstance.read();
    }
    return dbInstance;
}