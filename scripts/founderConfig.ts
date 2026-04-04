/*============================= IMPORTS ===========================*/
// import { network } from "hardhat";
import fs from 'fs';
import { eventOf } from "./getEvent.js";
import { Addressable, ethers } from 'ethers';
import type { 
    FounderStruct
} from './types.js';

/*============================ PRIMITIVES =========================*/
// const { ethers } = await network.connect();
// const [owner, founder1, founder2, founder3] = await ethers.getSigners();

const provider: ethers.JsonRpcProvider = new ethers.JsonRpcProvider('http://127.0.0.1:8545');
const owner: ethers.Wallet = new ethers.Wallet(
    '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
    provider
);
const founder1: ethers.Wallet = new ethers.Wallet(
    '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
    provider
);
const founder2: ethers.Wallet = new ethers.Wallet(
    '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
    provider
);
const founder3: ethers.Wallet = new ethers.Wallet(
    '0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6',
    provider
);

/*============================ FILES ============================*/
const cliffAddr: `0x${string}` | Addressable = JSON.parse(fs.readFileSync(
    './files/cliff.json',
    'utf8'
)).address;
const cliffAbi: any = JSON.parse(fs.readFileSync(
    'artifacts/contracts/Cliff.sol/Cliff.json',
    'utf8'
)).abi;

/*========================== VARIABLES ============================*/
const founder1Struct: FounderStruct = {
    addr: founder1.address as `0x${string}`,
    percent: 4000
}
const founder2Struct: FounderStruct = {
    addr: founder2.address as `0x${string}`,
    percent: 6000
}

/*========================== CONTRACT INSTANTIATE ======================*/
const cliff: ethers.Contract = new ethers.Contract(cliffAddr, cliffAbi, owner);

/*========================== STEP 1: INIT FOUNDERS =============================*/
console.info(`=== Step 1: Initialize Founders ===`);
const initTx: any = await cliff.updateFounders([founder1Struct, founder2Struct]);
await initTx.wait();
console.log(`Founders initialized: ${initTx.hash}`);
console.info(`=== Checking founder init ... ===`);
const founders: any = await cliff.viewFounders();
console.info(`Registered founders:`);
console.log(founders);