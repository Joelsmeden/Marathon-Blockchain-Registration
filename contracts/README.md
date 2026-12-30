# Contracts

Hardhat 3 project with the `TicketRegistry` smart contract. The contract stores marathon tickets and assigns each runner a start wave. It holds no personal data: each ticket is linked to a registration only through a random reference that the backend keeps in its database.

## The contract

`contracts/TicketRegistry.sol`

| Function | Who can call it | What it does |
|---|---|---|
| `registerTicket(registrationRef)` | Only the owner (the backend wallet) | Creates a ticket, assigns the start wave and emits `TicketRegistered` |
| `getTicket(ticketId)` | Anyone | Returns one ticket. Reverts with `TicketNotFound` if it does not exist. |
| `getTicketCount()` | Anyone | Returns the number of tickets. IDs run from 1 to this number. |

Start waves are assigned in registration order: `startWave = (ticketId - 1) / runnersPerWave + 1`. The wave settings are set when the contract is deployed and can never be changed.

Custom errors: `NotOwner`, `EmptyReference`, `ReferenceAlreadyRegistered`, `TicketNotFound`, `InvalidWaveSettings`.

The full data model is in [docs/data-model.md](../docs/data-model.md).

## Install and test

```bash
npm install
npx hardhat test
```

The tests in `test/TicketRegistry.ts` cover deployment, registering tickets, every custom error, the wave boundaries and reading tickets.

## Deploy locally

Start a local node and keep it running:

```bash
npx hardhat node
```

In a second terminal, deploy:

```bash
npx hardhat ignition deploy ignition/modules/TicketRegistry.ts --network localhost
```

The deployer, Account #0 of the node, becomes the owner. The first deployment on a fresh node is at `0x5FbDB2315678afecb367f032d93F642f64180aa3`.

The local node keeps everything in memory. After restarting it, deploy again with `--reset` added, because Ignition otherwise reuses its record of the old deployment.

## Wave settings

The deployment module `ignition/modules/TicketRegistry.ts` has these default parameters:

| Parameter | Default | Meaning |
|---|---|---|
| `raceStartTime` | `1809154800` | 1 May 2027, 09:00 Swedish time (Unix time in seconds) |
| `runnersPerWave` | `500` | Tickets per wave |
| `minutesBetweenWaves` | `15` | Minutes between wave starts |

## After changing the contract

Copy the new ABI to the backend, as described in [backend/README.md](../backend/README.md#updating-the-abi), then redeploy and update `CONTRACT_ADDRESS` in `backend/.env`.

## Testnet

`hardhat.config.ts` includes a `sepolia` network that reads `SEPOLIA_RPC_URL` and `SEPOLIA_PRIVATE_KEY` from Hardhat's configuration variables. The project runs locally, so it has not been deployed there.
