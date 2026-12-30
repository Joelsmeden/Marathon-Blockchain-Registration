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

**Open the frontend:** http://localhost:3000 shows the start page. The backend serves the files in `frontend/`, so the website and the API run at the same address.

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

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check the connection to the blockchain and the contract |
| POST | `/api/register` | Register a runner and store a ticket on the blockchain |
| GET | `/api/tickets`, `/api/tickets/:id` | Read tickets from the blockchain |
| DELETE | `/api/registrations` | Delete a registration by email |
| DELETE | `/api/registrations/:id` | Delete a registration by its ID |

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

### POST /api/register

Registers a runner: saves the name and email in the database and creates a ticket on the blockchain.

Request:

```json
{
  "name": "Anna Andersson",
  "email": "anna@example.com"
}
```

Spaces around the values are removed and the email is converted to lower case.

`201 Created`:

```json
{
  "registrationId": 1,
  "ticketId": 1,
  "startWave": 1,
  "startTime": "2027-05-01T07:00:00.000Z",
  "txHash": "0xef891fab3fc7e470098cfb12df36d472ecfcd6b8607815d936e4497e353f9c07"
}
```

`startTime` is in UTC (07:00 UTC is 09:00 in Sweden in May).

Errors:

| Status | When | Body |
|---|---|---|
| `400` | Invalid or missing name or email | `{ "error": "Invalid input", "fields": { "name": "...", "email": "..." } }` (only the fields with problems) |
| `409` | The email is already registered | `{ "error": "This email is already registered" }` |
| `502` | The ticket could not be stored on the blockchain | `{ "error": "The ticket could not be stored on the blockchain. Please try again." }` |

After a `502`, the same email can be used again.

Try it with curl:

```bash
curl -X POST http://localhost:3000/api/register -H "Content-Type: application/json" -d "{\"name\":\"Anna Andersson\",\"email\":\"anna@example.com\"}"
```

### GET /api/tickets

Lists every ticket, read directly from the blockchain. No personal data is included.

`200 OK`:

```json
{
  "count": 1,
  "tickets": [
    {
      "ticketId": 1,
      "registrationRef": "0xa1f900631096d4686856b0ae711fe35fa3423bf969aa6579e2843993f911fd74",
      "recordedBy": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
      "timestamp": "2026-12-25T19:57:11.000Z",
      "startWave": 1,
      "startTime": "2027-05-01T07:00:00.000Z"
    }
  ]
}
```

All times are in UTC.

### GET /api/tickets/:id

Returns one ticket, in the same format as one item in the list above.

| Status | When | Body |
|---|---|---|
| `200` | The ticket exists | The ticket |
| `400` | The ID is not a positive whole number | `{ "error": "Ticket ID must be a positive whole number" }` |
| `404` | No ticket with that ID | `{ "error": "Ticket not found" }` |
| `502` | The blockchain cannot be reached (both endpoints) | `{ "error": "The tickets could not be read from the blockchain. Please try again." }` |

### DELETE /api/registrations

Erases the registration that has the given email. This is what the cancel page uses, since a runner knows their email but not their registration ID. The email is matched regardless of case and surrounding spaces.

Request:

```json
{
  "email": "anna@example.com"
}
```

| Status | When | Body |
|---|---|---|
| `204` | The registration was deleted | No body |
| `400` | The email is missing or invalid | `{ "error": "Invalid input", "fields": { "email": "..." } }` |
| `404` | No registration has that email | `{ "error": "No registration found for this email" }` |

After the erasure, the email can be registered again.

Try it with curl:

```bash
curl -i -X DELETE http://localhost:3000/api/registrations -H "Content-Type: application/json" -d "{\"email\":\"anna@example.com\"}"
```

### DELETE /api/registrations/:id

Erases a registration (GDPR): the name and email are deleted from the database. The ticket stays on the blockchain, but nothing links it to a person anymore. `:id` is the `registrationId` returned by `POST /api/register`, not the ticket ID.

| Status | When | Body |
|---|---|---|
| `204` | The registration was deleted | No body |
| `400` | The ID is not a positive whole number | `{ "error": "Registration ID must be a positive whole number" }` |
| `404` | No registration with that ID, or it was already deleted | `{ "error": "Registration not found" }` |

There is no authentication, so anyone who can reach the API can delete a registration. That's fine for the demo, but a real system would need a login.

Try it with curl:

```bash
curl -i -X DELETE http://localhost:3000/api/registrations/1
```

## Tests

```bash
npm test
```

Runs the tests in `test/` with Node's built-in test runner. They use a temporary database, so they need neither `.env` nor the blockchain, and the real `marathon.db` is not touched.

## Files

```
backend/
├── src/
│   ├── server.js            Starts Express: JSON, CORS, routes, 404 and error handling
│   ├── routes/
│   │   ├── register.js      POST /api/register
│   │   ├── tickets.js       GET /api/tickets, GET /api/tickets/:id
│   │   └── registrations.js DELETE /api/registrations, /api/registrations/:id
│   ├── services/
│   │   ├── blockchain.js    ethers.js: connection, registering and reading tickets
│   │   └── database.js      SQLite: the registrations table, save, read and delete
│   ├── validation.js        Checks and cleans name and email
│   └── contractAbi.json     The contract's ABI, copied from the Hardhat build
├── test/
│   └── registrations.test.js Tests for both DELETE endpoints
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
