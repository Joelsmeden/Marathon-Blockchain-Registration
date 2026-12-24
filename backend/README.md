# Backend

Express API for the marathon registration dApp. It connects to the `TicketRegistry` smart contract through ethers.js, signs transactions with the organizer's wallet and stores registrations in SQLite.

## Run it locally

You need three terminals.

**1. Start a local blockchain** (from `contracts/`):

```bash
npx hardhat node
```

Keep it running. It prints 20 test accounts with their private keys.

**2. Deploy the contract** (from `contracts/`, in a second terminal):

```bash
npx hardhat ignition deploy ignition/modules/TicketRegistry.ts --network localhost
```

Note the address it prints. After restarting `npx hardhat node`, the blockchain is empty again, so deploy again with `--reset` added to the command.

**3. Configure and start the backend** (from `backend/`):

```bash
npm install
cp .env.example .env
```

Fill in `.env`:
- `PRIVATE_KEY`: the private key of **Account #0** from step 1. Account #0 deploys the contract, so it is the contract's owner and the only account allowed to register tickets.
- `CONTRACT_ADDRESS`: the address from step 2. The first deployment from Account #0 on a fresh node is always `0x5FbDB2315678afecb367f032d93F642f64180aa3`.

Then:

```bash
npm run dev
```

`npm run dev` restarts the server when a file is saved. Use `npm start` to run it without restarting.

**Check that it works:** open http://localhost:3000/api/health. It should show the block number, the ticket count and `"walletIsOwner": true`.

## Environment variables

| Variable | Description | Local Hardhat value |
|---|---|---|
| `RPC_URL` | The blockchain node to connect to | `http://127.0.0.1:8545` |
| `CHAIN_ID` | The network's chain ID | `31337` |
| `PRIVATE_KEY` | The organizer's wallet, which signs every transaction | Account #0 from `npx hardhat node` |
| `CONTRACT_ADDRESS` | The deployed `TicketRegistry` contract | Printed by the deploy command |
| `PORT` | The port the server listens on | `3000` |
| `DB_PATH` | Optional. Where the SQLite file is stored | Default: `backend/data/marathon.db` |

`.env` is git-ignored. Never commit it or share a private key that controls real funds. The Hardhat test accounts' keys are publicly known.

## API

| Method | Endpoint | Status |
|---|---|---|
| GET | `/api/health` | Done (task 2.1) |
| POST | `/api/register` | Task 2.3 |
| GET | `/api/tickets`, `/api/tickets/:id` | Task 2.4 |
| DELETE | `/api/registrations/:id` | Task 3.3 |

### GET /api/health

Checks that the server is running and that it can reach the blockchain and the contract.

`200 OK`:

```json
{
  "status": "ok",
  "blockchain": {
    "chainId": 31337,
    "blockNumber": 1,
    "contractAddress": "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    "ticketCount": 0,
    "walletIsOwner": true
  }
}
```

- `walletIsOwner: false` means `PRIVATE_KEY` is not the account that deployed the contract, so registrations will fail with `NotOwner`.

`503 Service Unavailable`, when the node is not running or there is no contract at `CONTRACT_ADDRESS`:

```json
{
  "status": "error",
  "error": "The blockchain or the contract cannot be reached"
}
```

The server log shows the underlying reason.

## Files

```
backend/
├── src/
│   ├── server.js            Starts Express: JSON, CORS, routes, 404 and error handling
│   ├── services/
│   │   ├── blockchain.js    ethers.js connection to the contract
│   │   └── database.js      SQLite: the registrations table, save and read
│   └── contractAbi.json     The contract's ABI, copied from the Hardhat build
├── data/                    marathon.db is created here on first start (git-ignored)
├── .env.example             Template for .env
└── package.json
```

### Updating the ABI

`contractAbi.json` tells ethers.js which functions, events and errors the contract has. If `TicketRegistry.sol` changes, rebuild the contract and copy the new ABI (from the repo root):

```bash
cd contracts && npx hardhat build && cd ..
node -e "const fs=require('fs');const a=JSON.parse(fs.readFileSync('contracts/artifacts/contracts/TicketRegistry.sol/TicketRegistry.json','utf8'));fs.writeFileSync('backend/src/contractAbi.json',JSON.stringify(a.abi,null,2)+'\n')"
```

Then redeploy the contract and update `CONTRACT_ADDRESS`.

### Resetting the database

Stop the server and delete `backend/data/marathon.db`. A new, empty database is created the next time the server starts. Do this after restarting the local Hardhat node, so the database does not point to tickets that no longer exist.

## More

How each file works, and a summary of each backend task, is in [docs/explanations/backend.md](../docs/explanations/backend.md).
