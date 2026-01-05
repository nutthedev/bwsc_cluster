import { db } from "../storage/database.js";
import { bigIntToHex } from "./packs.js";

export async function getAccount(address) {
    const path = 'state/account/' + address;
    const account = await db.get(path);
    const genesis = { balance: bigIntToHex(0n), nonce: 0, title: '', context: '' }
    const has = account && Object.keys(account).length;
    if (!has) { await db.set(path, genesis); }
    return has ? account : genesis;
}