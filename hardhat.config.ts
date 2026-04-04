import hardhatToolboxMochaEthersPlugin from "@nomicfoundation/hardhat-toolbox-mocha-ethers";
import { configVariable, defineConfig, task } from "hardhat/config";
import { ArgumentType } from "hardhat/types/arguments";

  const errorDecodeLog = task('error', 'Decodes custom error data')
    .addOption({
      name: 'data',
      description: 'Error data',
      type: ArgumentType.STRING,
      defaultValue: '0x'
    })
    .setAction(() => import('./tasks/errors.js'))
    .build();


export default defineConfig({
  tasks: [errorDecodeLog],
  plugins: [hardhatToolboxMochaEthersPlugin],
  solidity: {
    profiles: {
      default: {
        version: "0.8.28",
        settings: {
          optimizer: {
            enabled: true,
            runs: 200,
          },
          viaIR: true,
        },
      },
      production: {
        version: "0.8.28",
        settings: {
          optimizer: {
            enabled: true,
            runs: 200,
          },
          viaIR: true,
        },
      },
    },
  },
  networks: {
    hardhatMainnet: {
      type: "edr-simulated",
      chainType: "l1",
    },
    hardhatOp: {
      type: "edr-simulated",
      chainType: "op",
    },
    sepolia: {
      type: "http",
      chainType: "l1",
      url: configVariable("SEPOLIA_RPC_URL"),
      accounts: [configVariable("SEPOLIA_PRIVATE_KEY")],
    },
    dotone: {
      type: "http",
      chainType: "l1",
      url: "https://rpc.dotone.network",
      accounts: [
        "554f0a4cf2e9def3c6307d26232fc1f402499348c6dc91184d449901744a2ed3",
        "504143bb02d4f4030d9b31ca9410750daaca24cecdf851da3e0e642a24afc1a3",
        "2297c3e95852bd8f94822430dcce7117a9e5bdef002a1251e3f95f98c9f314cd",
        "f95e522209ec15257944e3a2130320f2efa59d0aa9325e36bedeb1455f75e3d8",
        "392b560d5f5c54039afcc6726f5b175e8ec7234e2ad6cca4d31b058543c9ce7d",
        "2fb3b51abf7f0136390af0e829c16824f3c16e0bd03c98ceb72b0f7de0dd126f"
      ]
    }
  },
});
