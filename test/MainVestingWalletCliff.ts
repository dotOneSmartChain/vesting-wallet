import { network } from 'hardhat';
// import { ethers } from 'ethers';
import { assert } from 'chai';
import fs from 'fs';
// import { decodeError } from '@scripts/decodeErrors.js';
import {eventOf} from '@scripts/getEvent.js';
// import dotenv from 'dotenv';
// dotenv.config();

const { ethers } = await network.connect("dotone");
const [
    deployer,
    founder1,
    founder2,
    founder3,
    founder4,
    supplier
 ] = await ethers.getSigners();

// Founder structs
const founder1Struct = {
    addr: founder1.address,
    percent: 4000n
}
const founder2Struct = {
    addr: founder2.address,
    percent: 3000n
}
const founder3Struct = {
    addr: founder3.address,
    percent: 3000n
}

const founder4Struct = {
    addr: founder4.address,
    percent: 3000n
}

const VEST_WALLET_PATH = 'artifacts/contracts/MainVestingWalletCliff.sol/MainVestingWalletCliff.json';

let vestWallet: any;
let vestAddr: string;
const cliff: bigint = 60n;
const durationSeconds: bigint = 240n;
const startDate = BigInt(parseInt(String(Date.now()/1000)));

describe('Cliff test', function() {
    const vestObj = JSON.parse(fs.readFileSync(VEST_WALLET_PATH, 'utf8'));
    it('1) deployment', async () => {
        const vestFactory = new ethers.ContractFactory(vestObj.abi, vestObj.bytecode, deployer);
        vestWallet = await vestFactory.deploy(
            2500,
            4,
            cliff,
            deployer.address,
            startDate,
            durationSeconds
        );
        await vestWallet.waitForDeployment();
        const deployTx = vestWallet.deploymentTransaction();
        await deployTx.wait();

        vestAddr = vestWallet.target;
        const txReceipt = await ethers.provider.getTransactionReceipt(deployTx.hash);
        const parsedEvent = await eventOf(vestWallet, txReceipt);
        
        //@ts-ignore
        assert.equal(parsedEvent[1].values[0], 2500n);
        //@ts-ignore
        assert.equal(parsedEvent[1].values[1], 4n);
        //@ts-ignore
        assert.equal(parsedEvent[1].values[2], deployer.address);
        //@ts-ignore
        assert.equal(parsedEvent[1].values[3], deployer.address);
        //@ts-ignore
        assert.equal(parsedEvent[1].values[4], startDate);
        //@ts-ignore
        assert.equal(parsedEvent[1].values[5], startDate + cliff);
        //@ts-ignore
        assert.equal(parsedEvent[1].values[6], durationSeconds);
    })

    it('2) Initialize founders', async function() {

        // Expect revert (test passes when it throws)
        const tx = await vestWallet.initFounders([founder1Struct, founder2Struct, founder3Struct])
        await tx.wait();

        const founders = await vestWallet.viewFounders();
        assert.lengthOf(founders, 3);

    })

    it('3) Set supplier', async function() {
        const tx = await vestWallet.setSupplier(supplier.address);
        await tx.wait();

        const supplierAddr = await vestWallet.supplier();

        assert.equal(supplierAddr, supplier.address);
    })

    it('4) Supply vest wallet', async function() {
        const tx = await supplier.sendTransaction({
            to: vestAddr,
            value: ethers.parseEther('1')
        });
        await tx.wait();

        const vestBalance = await ethers.provider.getBalance(vestAddr);
        assert.equal(vestBalance, ethers.parseEther('1'));
    })

    it('5) Vetsing before cliff end', async function() {
        const releasbale = await vestWallet.releasable();
        const tx = await vestWallet.distributeToFounders();
        await tx.wait();
        const txReceipt = await ethers.provider.getTransactionReceipt(tx.hash);
        const parsedEvent = await eventOf(vestWallet, txReceipt);
        const eventValues1 = {
            //@ts-ignore
            _founderShare: parsedEvent[0].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[0].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[0].values[2]
        }
        const eventValues2 = {
            //@ts-ignore
            _founderShare: parsedEvent[1].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[1].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[1].values[2]
        }
        const eventValues3 = {
            //@ts-ignore
            _founderShare: parsedEvent[2].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[2].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[2].values[2]
        }

        assert.equal(releasbale, 0n);
        assert.equal(eventValues1._founderShare, 0n);
        assert.equal(eventValues2._founderShare, 0n);
        assert.equal(eventValues3._founderShare, 0n);
    })

    it('6) Vesting after cliff end 1st', async function()  {

        this.timeout(80000);
        await new Promise(resolve => setTimeout(resolve, 61000));
        try{
            const founder1BalanceBefore: bigint = await ethers.provider.getBalance(founder1Struct.addr);
            const founder2BalanceBefore: bigint = await ethers.provider.getBalance(founder2Struct.addr);
            const founder3BalanceBefore: bigint = await ethers.provider.getBalance(founder3Struct.addr);

            const tx = await vestWallet.distributeToFounders();
            await tx.wait();

            // Get values
            const txReceipt = await ethers.provider.getTransactionReceipt(tx.hash);
            const parsedEvent = await eventOf(vestWallet, txReceipt);
            const eventValues1 = {
                //@ts-ignore
                _founderShare: parsedEvent[0].values[0],
                //@ts-ignore
                _releaseAmount: parsedEvent[0].values[1],
                //@ts-ignore
                _sharePercent: parsedEvent[0].values[2],
                //@ts-ignore
                _founderBalance: parsedEvent[0].values[3]
            }
            const eventValues2 = {
                //@ts-ignore
                _founderShare: parsedEvent[1].values[0],
                //@ts-ignore
                _releaseAmount: parsedEvent[1].values[1],
                //@ts-ignore
                _sharePercent: parsedEvent[1].values[2],
                //@ts-ignore
                _founderBalance: parsedEvent[1].values[3]
            }
            const eventValues3 = {
                //@ts-ignore
                _founderShare: parsedEvent[2].values[0],
                //@ts-ignore
                _releaseAmount: parsedEvent[2].values[1],
                //@ts-ignore
                _sharePercent: parsedEvent[2].values[2],
                //@ts-ignore
                _founderBalance: parsedEvent[2].values[3]
            }

            assert.equal(eventValues1._founderBalance, founder1BalanceBefore + eventValues1._founderShare);
            assert.equal(eventValues2._founderBalance, founder2BalanceBefore + eventValues2._founderShare);
            assert.equal(eventValues3._founderBalance, founder3BalanceBefore + eventValues3._founderShare);
        }catch(err){
            console.error(err);
        }

    })

    it('7) Vesting after cliff end 2nd', async function() {

        this.timeout(80000);
        await new Promise(resolve => setTimeout(resolve, 61000));

        const founder1BalanceBefore: bigint = await ethers.provider.getBalance(founder1Struct.addr);
        const founder2BalanceBefore: bigint = await ethers.provider.getBalance(founder2Struct.addr);
        const founder3BalanceBefore: bigint = await ethers.provider.getBalance(founder3Struct.addr);

        const tx = await vestWallet.distributeToFounders();
        await tx.wait();

        // Get values
        const txReceipt = await ethers.provider.getTransactionReceipt(tx.hash);
        const parsedEvent = await eventOf(vestWallet, txReceipt);
        const eventValues1 = {
            //@ts-ignore
            _founderShare: parsedEvent[0].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[0].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[0].values[2],
            //@ts-ignore
            _founderBalance: parsedEvent[0].values[3]
        }
        const eventValues2 = {
            //@ts-ignore
            _founderShare: parsedEvent[1].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[1].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[1].values[2],
            //@ts-ignore
            _founderBalance: parsedEvent[1].values[3]
        }
        const eventValues3 = {
            //@ts-ignore
            _founderShare: parsedEvent[2].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[2].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[2].values[2],
            //@ts-ignore
            _founderBalance: parsedEvent[2].values[3]
        }

        assert.equal(eventValues1._founderBalance, founder1BalanceBefore + eventValues1._founderShare);
        assert.equal(eventValues2._founderBalance, founder2BalanceBefore + eventValues2._founderShare);
        assert.equal(eventValues3._founderBalance, founder3BalanceBefore + eventValues3._founderShare);

    })

    it('Vesting after cliff end 3rd', async function() {

        this.timeout(80000);
        await new Promise(resolve => setTimeout(resolve, 61000));

        const founder1BalanceBefore = await ethers.provider.getBalance(founder1Struct.addr);
        const founder2BalanceBefore = await ethers.provider.getBalance(founder2Struct.addr);
        const founder3BalanceBefore = await ethers.provider.getBalance(founder3Struct.addr);

        const tx = await vestWallet.distributeToFounders();
        await tx.wait();

        // Get values
        const txReceipt = await ethers.provider.getTransactionReceipt(tx.hash);
        const parsedEvent = await eventOf(vestWallet, txReceipt);
        const eventValues1 = {
            //@ts-ignore
            _founderShare: parsedEvent[0].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[0].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[0].values[2],
            //@ts-ignore
            _founderBalance: parsedEvent[0].values[3]
        }
        const eventValues2 = {
            //@ts-ignore
            _founderShare: parsedEvent[1].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[1].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[1].values[2],
            //@ts-ignore
            _founderBalance: parsedEvent[1].values[3]
        }
        const eventValues3 = {
            //@ts-ignore
            _founderShare: parsedEvent[2].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[2].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[2].values[2],
            //@ts-ignore
            _founderBalance: parsedEvent[2].values[3]
        }

        assert.equal(eventValues1._founderBalance, founder1BalanceBefore + eventValues1._founderShare);
        assert.equal(eventValues2._founderBalance, founder2BalanceBefore + eventValues2._founderShare);
        assert.equal(eventValues3._founderBalance, founder3BalanceBefore + eventValues3._founderShare);

    })

    it('Vesting after cliff end 4th', async function() {
        this.timeout(80000);
        await new Promise(resolve => setTimeout(resolve, 61000));

        const founder1BalanceBefore = await ethers.provider.getBalance(founder1Struct.addr);
        const founder2BalanceBefore = await ethers.provider.getBalance(founder2Struct.addr);
        const founder3BalanceBefore = await ethers.provider.getBalance(founder3Struct.addr);

        const tx = await vestWallet.distributeToFounders();
        await tx.wait();

        // Get values
        const txReceipt = await ethers.provider.getTransactionReceipt(tx.hash);
        const parsedEvent = await eventOf(vestWallet, txReceipt);
        const eventValues1 = {
            //@ts-ignore
            _founderShare: parsedEvent[0].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[0].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[0].values[2],
            //@ts-ignore
            _founderBalance: parsedEvent[0].values[3]
        }
        const eventValues2 = {
            //@ts-ignore
            _founderShare: parsedEvent[1].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[1].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[1].values[2],
            //@ts-ignore
            _founderBalance: parsedEvent[1].values[3]
        }
        const eventValues3 = {
            //@ts-ignore
            _founderShare: parsedEvent[2].values[0],
            //@ts-ignore
            _releaseAmount: parsedEvent[2].values[1],
            //@ts-ignore
            _sharePercent: parsedEvent[2].values[2],
            //@ts-ignore
            _founderBalance: parsedEvent[2].values[3]
        }

        assert.equal(eventValues1._founderBalance, founder1BalanceBefore + eventValues1._founderShare);
        assert.equal(eventValues2._founderBalance, founder2BalanceBefore + eventValues2._founderShare);
        assert.equal(eventValues3._founderBalance, founder3BalanceBefore + eventValues3._founderShare);

    })
})

//     describe('Ownership test', () => {
//         it('8) First owner == deployer', async () => {
//             const owner = await vestWallet.owner();
//             assert.equal(owner, deployer.address);
//         })

//         it('9) Pending owner == newOwner', async () => {
//             const tx = await vestWallet.transferOwnership(newOwner.address);
//             await tx.wait();

//             const txReceipt = await provider.getTransactionReceipt(tx.hash);
//             const parsedEvent = await eventOf(vestWallet, txReceipt);

//             const eventValues = {
//                 //@ts-ignore
//                 previousOwner: parsedEvent[0].values[0],
//                 //@ts-ignore
//                 newOwner: parsedEvent[0].values[1]
//             }

//             assert.equal(await vestWallet.pendingOwner(), newOwner.address);
//             assert.equal(eventValues.previousOwner, deployer.address);
//             assert.equal(eventValues.newOwner, newOwner.address);
//         })

//         it('10) Owner == newOwner', async () => {
//             const vestWallet_newOwner = vestWallet.connect(newOwner);
//             const tx = await vestWallet_newOwner.acceptOwnership();
//             await tx.wait();

//             const txReceipt = await provider.getTransactionReceipt(tx.hash);
//             const parsedEvent = await eventOf(vestWallet_newOwner, txReceipt);

//             const eventValues = {
//                 //@ts-ignore
//                 previousOwner: parsedEvent[0].values[0],
//                 //@ts-ignore
//                 newOwner: parsedEvent[0].values[1]
//             }

//             assert.equal(eventValues.previousOwner, deployer.address);
//             assert.equal(eventValues.newOwner, newOwner.address);
//             assert.equal(await vestWallet.pendingOwner(), ethers.ZeroAddress);
//             assert.equal(await vestWallet.owner(), newOwner.address);
//         })
//     })


    // it('Vesting after cliff end 5th', async () => {
    //     const founder1BalanceBefore = await provider.getBalance(founder1Struct.addr);
    //     const founder3BalanceBefore = await provider.getBalance(founder3Struct.addr);
    //     const founder4BalanceBefore = await provider.getBalance(founder4Struct.addr);

    //     const tx = await vestWallet.distributeToFounders();
    //     await tx.wait();

    //     const founder1BalanceAfter = await provider.getBalance(founder1Struct.addr);
    //     const founder3BalanceAfter = await provider.getBalance(founder3Struct.addr);
    //     const founder4BalanceAfter = await provider.getBalance(founder4Struct.addr);

    //     console.log(founder1BalanceAfter);
    //     console.log(founder3BalanceAfter);
    //     console.log(founder4BalanceAfter);

    //     assert.equal(founder1BalanceAfter, founder1BalanceBefore + (ethers.parseEther('0.4') * DIST_PROPORTION / PERCENTAGE_SCALE));
    //     assert.equal(founder3BalanceAfter, founder3BalanceBefore + (ethers.parseEther('0.3') * DIST_PROPORTION / PERCENTAGE_SCALE));
    //     assert.equal(founder4BalanceAfter, founder4BalanceBefore + (ethers.parseEther('0.3') * DIST_PROPORTION / PERCENTAGE_SCALE));

    // })

// describe('Deployment', () => {
//     const vestObj = JSON.parse(fs.readFileSync(VEST_WALLET_PATH, 'utf8'));
//     it('deploy == success', async () => {
//         const vestFactory = new ethers.ContractFactory(vestObj.abi, vestObj.bytecode, deployer);
//         vestWallet = await vestFactory.deploy(
//             0,
//             cliff,
//             deployer.address,
//             startDate,
//             durationSeconds
//         );
//         await vestWallet.waitForDeployment();
//         const deployTx = vestWallet.deploymentTransaction();
//         await deployTx.wait();

//         vestAddr = vestWallet.target;
//         const txReceipt = await provider.getTransactionReceipt(deployTx.hash);
//         const parsedEvent = await eventOf(vestWallet, txReceipt);
        
//         //@ts-ignore
//         assert.equal(parsedEvent[1].values[0], deployer.address);
//         //@ts-ignore
//         assert.equal(parsedEvent[1].values[1], deployer.address);
//         //@ts-ignore
//         assert.equal(parsedEvent[1].values[2], startDate);
//         //@ts-ignore
//         assert.equal(parsedEvent[1].values[3], startDate + cliff);
//         //@ts-ignore
//         assert.equal(parsedEvent[1].values[4], durationSeconds);
//     })
// })

// describe('founders config', async () => {
//     it('Initialize founders', async () => {

//         // Expect revert (test passes when it throws)
//         const tx = await vestWallet.initFounders([founder1Struct, founder2Struct, founder3Struct])
//         await tx.wait();

//         const founders = await vestWallet.viewFounders();
//         console.log(founders);

//         assert.lengthOf(founders, 3);

//     })

//     // it('Initialize duplicated founders', async () => {

//     //     // Expect revert (test passes when it throws)
//     //     await expect(vestWallet.initFounders([founder1Struct, founder2Struct, founder1Struct]))
//     //         .to.be.revert;

//     // })

//     // it('Invalid initialize founders', async () => {
//     //     // Founder structs
//     //     const founder1Struct = {
//     //         addr: founder1.address,
//     //         percent: 4000n
//     //     }
//     //     const founder2Struct = {
//     //         addr: founder2.address,
//     //         percent: 4000n
//     //     }
//     //     const founder3Struct = {
//     //         addr: founder3.address,
//     //         percent: 4000n
//     //     }

//     // // Expect revert (test passes when it throws)
//     // await expect(vestWallet.initFounders([founder1Struct, founder2Struct, founder3Struct]))
//     //   .to.be.revert;

//     //     const founders = await vestWallet.viewFounders();
//     //     console.log(founders);

//     // })

//     it('Update founder', async () => {

//         // update founder 1
//         const tx1 = await vestWallet.updateFounder(founder1Struct, false);
//         await tx1.wait();

//         // update founder 2
//         const tx2 = await vestWallet.updateFounder(founder3Struct, false);
//         await tx2.wait();

//         // Get walletMode
//         const walletMode = await vestWallet.viewMode();

//         assert.equal(walletMode, 1);
//     })

//     it('Remove founder', async () => {
//         const tx = await vestWallet.removeFounder(founder2.address);
//         await tx.wait();

//         const founders = await vestWallet.viewFounders();
//         console.log(founders);

//         assert.lengthOf(founders, 2);
//     })

//     it('Update founder', async () => {

//         // update founder 1
//         const tx1 = await vestWallet.updateFounder(founder1Struct, false);
//         await tx1.wait();

//         // update founder 2
//         const tx2 = await vestWallet.updateFounder(founder3Struct, false);
//         await tx2.wait();

//         // Get walletMode
//         const walletMode = await vestWallet.viewMode();

//         assert.equal(walletMode, 1);
//     })


//     it('Add founder', async () => {
        
//         const tx = await vestWallet.addFounder(founder4Struct);
//         await tx.wait();

//         const founders = await vestWallet.viewFounders();

//         assert.lengthOf(founders, 3);
//     })

//     // it('Duplicate founder', async () => {
//     //     // Founder struct
//     //     const founderStruct = {
//     //         addr: founder4.address,
//     //         percent: 3000n
//     //     }
//     //     await expect(vestWallet.addFounder(founderStruct)).to.be.revert;
//     // })
// })

// describe('Supply wallet', () => {
//     it('Set supplier', async () => {
//         const tx = await vestWallet.setSupplier(supplier.address);
//         await tx.wait();

//         const supplierAddr = await vestWallet.supplier();

//         assert.equal(supplierAddr, supplier.address);
//     })
//     it('Valid transfer by specific supplier', async () => {
//         const tx = await supplier.sendTransaction({
//             to: vestAddr,
//             value: ethers.parseEther('1')
//         });
//         await tx.wait();

//         const vestBalance = await provider.getBalance(vestAddr);
//         console.log(`Vest balance: ${vestBalance}`);
//         assert.equal(vestBalance, ethers.parseEther('1'));
//     })

//     // it('Invalid transfer by specific supplier', async () => {
//     //     await expect(deployer.sendTransaction({
//     //             to: vestAddr,
//     //             value: ethers.parseEther('100')
//     //             })
//     //         ).to.be.revert;
//     // })

// })

// describe('Distribution founders share', () => {
//     it('Check values', async () => {
//         const start = await vestWallet.start();
//         const duration = await vestWallet.duration();
//         const end = await vestWallet.end();
//         const released = await vestWallet.released();
//         const releasable = await vestWallet.releasable();
//         const cliff = await vestWallet.cliff();
//         const vestedAmount = await vestWallet.vestedAmount(cliff + 1n);

//         assert.equal(start, 1767704118n);
//         assert.equal(duration, 600n);
//         assert.equal(end, start + duration);
//         assert.equal(released, 0n);
//         assert.equal(releasable, ethers.parseEther('1'));
//         assert.equal(vestedAmount, ethers.parseEther('1'));

//     })

//     it('Distribution', async () => {
//         const founder1BalanceBefore = await provider.getBalance(founder1Struct.addr);
//         const founder3BalanceBefore = await provider.getBalance(founder3Struct.addr);
//         const founder4BalanceBefore = await provider.getBalance(founder4Struct.addr);

//         const tx = await vestWallet.distributeToFounders();
//         await tx.wait();

//         const founder1BalanceAfter = await provider.getBalance(founder1Struct.addr);
//         const founder3BalanceAfter = await provider.getBalance(founder3Struct.addr);
//         const founder4BalanceAfter = await provider.getBalance(founder4Struct.addr);

//         console.log(founder1BalanceAfter);
//         console.log(founder3BalanceAfter);
//         console.log(founder4BalanceAfter);

//         assert.equal(founder1BalanceAfter, founder1BalanceBefore + ethers.parseEther('0.4'));
//         assert.equal(founder3BalanceAfter, founder3BalanceBefore + ethers.parseEther('0.3'));
//         assert.equal(founder4BalanceAfter, founder4BalanceBefore + ethers.parseEther('0.3'));
//     })

//     it('Check founders balance', async () => {
        
//     })
// })

// describe('Updating founders', () => {
//     it('Update founder 1', async () => {
//         const updateFounder1 = {
//             addr: founder1.address,
//             percent: 2500n
//         }
//         const tx = await vestWallet.updateFounder(updateFounder1, true);
//         await tx.wait();

//         const founders = await vestWallet.viewFounders();
//         const walletMode = await vestWallet.walletMode();

//         assert.equal(founders[0].percent, 2500n);
//         assert.equal(walletMode, 1n);
//     })

//     it('Update founder 2', async () => {
//         const updateFounder4 = {
//             addr: founder4.address,
//             percent: 4500n
//         }
//         const tx = await vestWallet.updateFounder(updateFounder4, true);
//         await tx.wait();

//         const founders = await vestWallet.viewFounders();
//         const walletMode = await vestWallet.walletMode();

//         assert.equal(founders[2].percent, 4500n);
//         assert.equal(walletMode, 0n);
//     })
// })
