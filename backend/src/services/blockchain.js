import { randomBytes } from 'node:crypto';
import {
  Contract,
  JsonRpcProvider,
  NonceManager,
  Wallet,
  toBeHex,
} from 'ethers';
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
  cacheTimeout: -1,
});
const wallet = new Wallet(process.env.PRIVATE_KEY, provider);
const signer = new NonceManager(wallet);
const contract = new Contract(contractAddress, abi, signer);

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

function toIsoDate(unixSeconds) {
  return new Date(Number(unixSeconds) * 1000).toISOString();
}

function toTicket(ticket) {
  return {
    ticketId: Number(ticket.ticketId),
    registrationRef: toBeHex(ticket.registrationRef, 32),
    recordedBy: ticket.recordedBy,
    timestamp: toIsoDate(ticket.timestamp),
    startWave: Number(ticket.startWave),
    startTime: toIsoDate(ticket.startTime),
  };
}

export function createRegistrationRef() {
  return BigInt('0x' + randomBytes(32).toString('hex'));
}

export async function registerTicket(registrationRef) {
  let receipt;

  try {
    const tx = await contract.registerTicket(registrationRef);
    receipt = await tx.wait();
  } catch (err) {
    signer.reset();
    throw err;
  }

  const event = receipt.logs
    .map((log) => contract.interface.parseLog(log))
    .find((parsed) => parsed?.name === 'TicketRegistered');

  if (!event) {
    throw new Error('TicketRegistered event not found in the transaction');
  }

  return {
    ticketId: Number(event.args.ticketId),
    startWave: Number(event.args.startWave),
    startTime: toIsoDate(event.args.startTime),
    txHash: receipt.hash,
  };
}

export async function getTicket(ticketId) {
  try {
    const ticket = await contract.getTicket(ticketId);
    return toTicket(ticket);
  } catch (err) {
    if (err.revert?.name === 'TicketNotFound') {
      return null;
    }
    throw err;
  }
}

export async function getAllTickets() {
  const count = Number(await contract.getTicketCount());
  const ids = Array.from({ length: count }, (_, index) => index + 1);
  const tickets = await Promise.all(ids.map((id) => contract.getTicket(id)));

  return tickets.map(toTicket);
}

export { contract, provider, wallet };
