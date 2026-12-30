# Marathon Blockchain Registration

A small dApp for registering runners for a marathon. A runner fills in a short form, and the resulting ticket is stored on a blockchain together with the runner's start wave and start time. The frontend is deliberately minimal. The focus of the project is the backend and the smart contract.

Degree project, Medieinstitutet, BCU25D.

## How it works

1. The runner opens the start page and chooses the full marathon.
2. The runner fills in the form (name and email) and submits it.
3. The backend validates the input and saves the registration in an SQLite database.
4. The backend sends a transaction to the smart contract with a random registration reference.
5. The contract stores the ticket, assigns a start wave, and emits an event with the ticket ID, wave and start time. These are shown to the runner.
6. The tickets page lists every ticket read directly from the blockchain, grouped by start wave.
7. A runner can cancel the registration with the email address. The name and email are deleted from the database, and the anonymous ticket stays on the blockchain.

## Features

- Registration through a simple form, with validation in both the browser and the backend
- Tickets stored on an EVM blockchain by the `TicketRegistry` smart contract
- Automatic start waves: 500 runners per wave, 15 minutes apart, starting 1 May 2027 at 09:00 Swedish time
- Tickets page that reads all tickets from the blockchain
- Cancellation page that erases the runner's personal data (GDPR)
- Health endpoint that checks the connection to the blockchain and the contract
- Unit tests for the smart contract and the DELETE endpoints

## Tech stack

| Area           | Technology                                     |
| -------------- | ---------------------------------------------- |
| Smart contract | Solidity 0.8.39, Hardhat 3, Hardhat Ignition   |
| Backend        | Node.js, Express 5, ethers.js 6                |
| Database       | SQLite (off-chain)                             |
| Frontend       | HTML, CSS, vanilla JavaScript                  |
| Network        | Local Hardhat network (chain ID 31337)         |
| Tests          | Mocha and Chai (contract), `node:test` (backend) |

## Data and privacy

Name and email are stored only in the off-chain SQLite database, so they can be deleted on request. The blockchain stores only a random registration reference, the ticket ID, the backend wallet's address, a timestamp and the start wave, none of which are derived from personal data. Deleting a registration removes the link between a person and the on-chain ticket.

The project is a demo. Use fake data. It runs on a local test network with no real payments.

Every ticket is signed by the organizer's backend wallet, so a ticket proves that the organizer recorded the registration, not that the runner made it. See [docs/data-model.md](docs/data-model.md) for the full data model, the contract functions, and a discussion of this limitation and its alternatives.

## Project structure

```
Marathon-Blockchain-Registration/
├── contracts/                       Hardhat project
│   ├── contracts/
│   │   └── TicketRegistry.sol       Smart contract
│   ├── test/
│   │   └── TicketRegistry.ts        Unit tests
│   ├── ignition/modules/
│   │   └── TicketRegistry.ts        Deployment module with the wave settings
│   └── hardhat.config.ts
├── backend/                         Express API
│   ├── src/
│   │   ├── server.js                Starts Express and serves the frontend
│   │   ├── routes/
│   │   │   ├── register.js          POST /api/register
│   │   │   ├── tickets.js           GET /api/tickets, /api/tickets/:id
│   │   │   └── registrations.js     DELETE /api/registrations, /api/registrations/:id
│   │   ├── services/
│   │   │   ├── blockchain.js        ethers.js: write to and read from the contract
│   │   │   └── database.js          SQLite: save, read, delete
│   │   ├── validation.js            Checks name and email
│   │   └── contractAbi.json         Copied from the Hardhat build
│   ├── test/
│   │   └── registrations.test.js    Tests for the DELETE endpoints
│   ├── data/                        SQLite file (not committed)
│   └── .env.example
├── frontend/
│   ├── index.html                   Start page
│   ├── register.html                Registration form and ticket
│   ├── tickets.html                 List of saved tickets
│   ├── cancel.html                  Cancel a registration
│   ├── css/style.css
│   └── js/
│       ├── register.js
│       ├── tickets.js
│       └── cancel.js
└── docs/
    ├── data-model.md                Data model and contract functions
    ├── user-manual.md               How to use the website
    └── explanations/                Walk-throughs of the code
```

## Getting started

Everything runs locally: a Hardhat node is the blockchain, and the backend serves both the API and the website.

### Prerequisites

- Node.js 22 or later (developed with Node.js 24)
- npm

### 1. Install dependencies

```bash
cd contracts && npm install
cd ../backend && npm install
```

### 2. Test the smart contract

```bash
cd contracts
npx hardhat test
```

### 3. Start a local blockchain

In a first terminal, from `contracts/`:

```bash
npx hardhat node
```

Keep it running. It prints 20 test accounts with their private keys.

### 4. Deploy the contract

In a second terminal, from `contracts/`:

```bash
npx hardhat ignition deploy ignition/modules/TicketRegistry.ts --network localhost
```

The first deployment on a fresh node is always at `0x5FbDB2315678afecb367f032d93F642f64180aa3`.

### 5. Configure the backend

From `backend/`, copy the template:

```bash
cp .env.example .env
```

Fill in `.env`:

- `PRIVATE_KEY`: the private key of Account #0 from step 3. Account #0 deploys the contract, so it is the owner and the only account allowed to register tickets.
- `CONTRACT_ADDRESS`: the address from step 4.

The other values in the template already match the local Hardhat node.

### 6. Start the backend

In a third terminal, from `backend/`:

```bash
npm start
```

Open http://localhost:3000/api/health to check the connection. It should show `"status": "ok"` and `"walletIsOwner": true`.

### 7. Open the website

Go to http://localhost:3000. The backend serves the files in `frontend/`, so the website and the API run at the same address. How to use the website is described in the [user manual](docs/user-manual.md).

### Run the backend tests

```bash
cd backend
npm test
```

The tests use a temporary database, so they need neither `.env` nor a running blockchain.

## API

| Method | Endpoint                 | Description                                            |
| ------ | ------------------------ | ------------------------------------------------------ |
| GET    | `/api/health`            | Check the connection to the blockchain and the contract |
| POST   | `/api/register`          | Register a runner and store a ticket on the blockchain |
| GET    | `/api/tickets`           | List all tickets from the blockchain                   |
| GET    | `/api/tickets/:id`       | Get one ticket                                         |
| DELETE | `/api/registrations`     | Delete a registration by email (used by the cancel page) |
| DELETE | `/api/registrations/:id` | Delete a registration by its ID                        |

Request and response formats are in [backend/README.md](backend/README.md).

## Important notes

- The local Hardhat network keeps everything in memory. After restarting `npx hardhat node`, deploy the contract again with `--reset` added to the command, check `CONTRACT_ADDRESS`, restart the backend, and delete `backend/data/marathon.db` so the database does not point to tickets that no longer exist.
- If the contract changes, copy the new ABI to `backend/src/contractAbi.json`. The command is in [backend/README.md](backend/README.md).
- The Hardhat test accounts have publicly known private keys. Never use them on a real network, and never commit `.env`.
- There is no login, so anyone who can reach the API can register or delete registrations. A real system would need authentication.
- Deploying to a public testnet such as Sepolia is possible with the `sepolia` network in `hardhat.config.ts`, but this project runs locally.

## Documentation

- [User manual](docs/user-manual.md): how to register, view tickets and cancel
- [Data model](docs/data-model.md): the ticket and registration data and the contract functions
- [Backend README](backend/README.md): environment variables and the full API reference
- [Contracts README](contracts/README.md): the smart contract, tests and deployment
- [Code explanations](docs/explanations/): walk-throughs of the smart contract, tests, backend and frontend

## Project planning

The project was planned as three two-week sprints, tracked as issues on a GitHub Projects board:

1. Smart contract: data model, contract, unit tests
2. Backend and frontend: Express API, SQLite, registration form
3. Integration, testing and delivery: tickets page, DELETE, end-to-end testing, documentation

## Author

Joel Schmitterlöw
