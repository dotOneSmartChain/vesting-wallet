/*======================== IMPORTS ========================*/
import { network } from 'hardhat';
import fs from 'fs';
import type { CliffMetadata } from './types.js'

/*======================== PRIMITIVES =====================*/
const { ethers }: any = await network.connect();
const [owner]: any = await ethers.getSigners();

/*======================== DEPLOY ========================*/
console.info(`=== Deploying ... ===`);
const deployTx: any = await ethers.deployContract('Cliff', [60, owner.address, 1773042099600, 60]);
await deployTx.waitForDeployment();
console.log(`Cliff deployed at: ${deployTx.target}`);
const cliffObj: CliffMetadata = {
        address: deployTx.target as `0x${string}`
    }
console.info(`=== Checking Deployment ... ===`);
console.log(`Checking owner: ${owner.address == await deployTx.owner()}`);
console.info(`=== Storing Cliff Address ===`);
fs.writeFileSync('./files/cliff.json', JSON.stringify(cliffObj, null, 2));
console.info(`Cliff address stored`);