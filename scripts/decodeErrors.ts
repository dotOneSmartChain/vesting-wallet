/*===================== IMPORTS ====================*/
import fs from 'fs';
import { ErrorDescription, ethers } from 'ethers';

/*==================== LOADING =====================*/
const errors = JSON.parse(fs.readFileSync('scripts/error.json', 'utf8'));

/*============== GENERATE INTERFACE ================*/
const abi = errors.abi;
const iface = new ethers.Interface(abi);

export function decodeError(hexData: string): ErrorDescription | null {
    return iface.parseError(hexData);
}

//

