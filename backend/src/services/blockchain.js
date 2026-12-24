import { Contract, JsonRpcProvider, Wallet } from 'ethers';
import abi from '../contractAbi.json' with { type: 'json' };

const REQUIRED_VARIABLES = [
  'RPC_URL',
  'CHAIN_ID',
  'PRIVATE_KEY',
  'CONTRACT_ADDRESS',
];

const missing = REQUIRED_VARIABLES.filter((name) => !process.env[name]);

if (missing.length > 0) {
  throw new Error(
    `Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`,
  );
}

const chainId = Number(process.env.CHAIN_ID);
const contractAddress = process.env.CONTRACT_ADDRESS;

const provider = new JsonRpcProvider(process.env.RPC_URL, chainId, {
  staticNetwork: true,
});
const wallet = new Wallet(process.env.PRIVATE_KEY, provider);
const contract = new Contract(contractAddress, abi, wallet);

export async function getStatus() {
  const [blockNumber, ticketCount, owner] = await Promise.all([
    provider.getBlockNumber(),
    contract.getTicketCount(),
    contract.owner(),
  ]);

  return {
    chainId,
    blockNumber,
    contractAddress,
    ticketCount: Number(ticketCount),
    walletIsOwner: owner.toLowerCase() === wallet.address.toLowerCase(),
  };
}

export { contract, provider, wallet };
