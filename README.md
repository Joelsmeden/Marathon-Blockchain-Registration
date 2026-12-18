# Marathon Blockchain Registration

A small dApp for registering runners for a marathon. A runner fills in a short form, and the resulting ticket is stored on a blockchain. The frontend is deliberately minimal (one button leading to one form). The focus of the project is the backend and the smart contract.

Degree project, Medieinstitutet, BCU25D.

## How it works

1. The runner opens the start page and clicks the register button.
2. The runner fills in the form (name and email) and submits.
3. The backend validates the input and saves the registration in an SQLite database.
4. The backend sends a transaction to the smart contract with a random registration reference.
5. The contract stores the ticket and returns a ticket ID, which is shown to the runner.
6. A tickets page lists the tickets saved on the blockchain.

## Features

- Register for the marathon through a simple form
- Tickets stored on an EVM blockchain (local Hardhat network and a public testnet)
- Tickets page that reads saved tickets from the blockchain
- Endpoint for deleting a registration (GDPR erasure of name and email)

## Tech stack

| Area                 | Technology                                                         |
| -------------------- | ------------------------------------------------------------------ |
| Smart contract       | Solidity, Hardhat                                                  |
| Backend              | Node.js, Express, ethers.js                                        |
| Database             | SQLite (off-chain)                                                 |
| Frontend             | HTML, CSS, vanilla JavaScript                                      |
| Network              | Local Hardhat network, public EVM testnet [Sepolia / Polygon Amoy] |
| Wallet (development) | MetaMask                                                           |

## Data and privacy

Name and email are stored only in the off-chain SQLite database, so they can be deleted on request. The blockchain stores only a random registration reference, the ticket ID and a timestamp, none of which are derived from personal data. Deleting a registration removes the link between a person and the on-chain ticket.

The project is a demo. Use fake data, and note that it runs on a testnet with no real payments.

Every ticket is signed by the organizer's backend wallet, so a ticket proves that the organizer recorded the registration, not that the runner made it. See [docs/data-model.md](docs/data-model.md) for the full data model, the contract functions, and a discussion of this limitation and its alternatives.

## Project structure

```
Marathon-Blockchain-Registration/
├── contracts/                     Hardhat project
│   ├── contracts/
│   │   └── TicketRegistry.sol     Smart contract
│   ├── test/
│   │   └── TicketRegistry.test.js Unit tests
│   ├── scripts/
│   │   └── deploy.js              Deploy script
│   └── hardhat.config.js
├── backend/                       Express API
│   ├── src/
│   │   ├── server.js              Starts Express
│   │   ├── routes/
│   │   │   ├── register.js        POST /api/register
│   │   │   ├── tickets.js         GET /api/tickets, /api/tickets/:id
│   │   │   └── registrations.js   DELETE /api/registrations/:id
│   │   ├── services/
│   │   │   ├── blockchain.js      ethers.js: write to and read from the contract
│   │   │   └── database.js        SQLite: save, read, delete
│   │   ├── validation.js          Checks name and email
│   │   └── contractAbi.json       Copied from the Hardhat build
│   ├── data/                      SQLite file (not committed)
│   └── .env.example
└── frontend/
    ├── index.html                 Start page with the register button
    ├── register.html              Form and confirmation
    ├── tickets.html               List of saved tickets
    ├── css/style.css
    └── js/
        ├── register.js            Sends the form to the backend
        └── tickets.js             Fetches and shows tickets
```

Empty folders contain a `.gitkeep` file so that Git tracks them until real files are added.

## Getting started

### Prerequisites

- Node.js [version]
- npm
- MetaMask (optional, for inspecting accounts and transactions)

### 1. Install dependencies

```bash
cd contracts && npm install
cd ../backend && npm install
```

### 2. Run and test the smart contract

```bash
cd contracts
npx hardhat compile
npx hardhat test
```

### 3. Start a local blockchain and deploy

In one terminal:

```bash
cd contracts
npx hardhat node
```

In another terminal:

```bash
cd contracts
npx hardhat run scripts/deploy.js --network localhost
```

Note the contract address printed by the deploy script.

To deploy to a public testnet instead, add the network settings to `hardhat.config.js` and run the same command with `--network [network name]`.

### 4. Configure the backend

Copy `backend/.env.example` to `backend/.env` and fill in the values:

```
RPC_URL=
CHAIN_ID=
PRIVATE_KEY=
CONTRACT_ADDRESS=
PORT=
```

For the local Hardhat network, the RPC URL is `http://127.0.0.1:8545` and the chain ID is `31337`.

Copy the contract ABI from `contracts/artifacts/` into `backend/src/contractAbi.json`.

Never commit your `.env` file or share your private key.

### 5. Start the backend

```bash
cd backend
npm start
```

### 6. Open the frontend

Open `frontend/index.html` in your browser [or describe how it is served].

## API

| Method | Endpoint                 | Description                                            |
| ------ | ------------------------ | ------------------------------------------------------ |
| POST   | `/api/register`          | Register a runner and store a ticket on the blockchain |
| GET    | `/api/tickets`           | List all tickets from the blockchain                   |
| GET    | `/api/tickets/:id`       | Get one ticket                                         |
| DELETE | `/api/registrations/:id` | Delete a registration from the database                |

## Important notes

- The local Hardhat network resets every time it is restarted. After a restart, redeploy the contract and update `CONTRACT_ADDRESS` (and the ABI if the contract changed).
- The Hardhat built-in accounts have publicly known private keys. Never use them on a real network.
- The backend wallet needs test funds to send transactions.

## Project planning

The project is planned as three two-week sprints, tracked on a GitHub Projects board. See the project plan for details.

## Author

Joel Schmitterlöw
