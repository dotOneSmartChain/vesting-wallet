import { decodeError } from '@scripts/decodeErrors.js';
import { HardhatRuntimeEnvironment } from 'hardhat/types/hre';

export default async function(taskArgs: {data: string}, hre: HardhatRuntimeEnvironment) {
    console.log(decodeError(taskArgs.data));
}