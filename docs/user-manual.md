# User manual

How to use the Marathon 2027 registration website. The website runs at http://localhost:3000 once the project is started (see the [README](../README.md)).

This is a demo running on a test network. Use fake names and email addresses.

## Register for the marathon

1. On the start page, click **Full marathon**. The half marathon is not open yet ("Coming 2028").
2. On the registration page, **Full marathon** is already selected.
3. Fill in the form:
   - **Name**: 2 to 100 characters.
   - **Email**: a valid address, for example `name@example.com`. Each email can only be registered once.
4. Click **Register**.

While the ticket is being saved on the blockchain, the button shows "Registering..." and a message asks you to wait. This takes a few seconds.

When it is done, your ticket is shown:

| Field | Meaning |
|---|---|
| Ticket ID | Your ticket number |
| Start wave | Your start group. Each wave has 500 runners. |
| Start time | When your wave starts, in Swedish time. The first wave starts at 09:00 on 1 May 2027, and each new wave starts 15 minutes later. |
| Transaction | The ID of the blockchain transaction that stored your ticket |

Waves are assigned in registration order, so the earlier you register, the earlier you start.

### If something goes wrong

| Message | What to do |
|---|---|
| A red message under a field | Correct the field and submit again. |
| "This email is already registered" | The email already has a ticket. Use another email, or cancel the old registration first. |
| "The ticket could not be stored on the blockchain" | The blockchain could not be reached. Try again. Your email is not locked. |
| "Could not reach the server" or "The server took too long to answer" | The backend is not running or is slow. Try again in a moment. |

## View the tickets

Click **Tickets** in the menu. The page reads every ticket directly from the blockchain and shows:

- how many runners are in each start wave and when the wave starts
- a table of all tickets with ticket ID, registration reference, registration time, start wave and start time

No names or emails are shown. The registration reference is a random number that links a ticket to a registration without revealing who it belongs to. Click **Refresh** to load the list again.

## Cancel a registration

1. Click **Cancel registration** in the menu.
2. Enter the email you registered with.
3. Click **Delete my registration**.

"Your registration has been deleted" means your name and email are erased from the database. The email can then be used to register again.

The ticket itself stays on the blockchain, because data on a blockchain cannot be deleted. It no longer contains or links to any personal data, so it cannot be traced back to you. It is still shown on the tickets page.

If no registration has that email, the page says "No registration found for this email".
