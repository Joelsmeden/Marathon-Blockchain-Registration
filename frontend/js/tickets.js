const REQUEST_TIMEOUT_MS = 30000;

const status = document.getElementById('tickets-status');
const content = document.getElementById('tickets-content');
const count = document.getElementById('tickets-count');
const waveSummary = document.getElementById('wave-summary');
const tableBody = document.getElementById('tickets-body');
const refreshButton = document.getElementById('refresh-button');

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeStyle: 'short',
  timeZone: 'Europe/Stockholm',
});

const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Stockholm',
});

function showStatus(text, type) {
  status.textContent = text;
  status.className = `message message-${type}`;
  status.hidden = false;
}

function shortenRef(ref) {
  return `${ref.slice(0, 8)}...${ref.slice(-6)}`;
}

function countRunners(number) {
  return `${number} ${number === 1 ? 'runner' : 'runners'}`;
}

function createCell(text, className) {
  const cell = document.createElement('td');
  cell.textContent = text;
  if (className) {
    cell.className = className;
  }
  return cell;
}

function groupByWave(tickets) {
  const waves = new Map();

  for (const ticket of tickets) {
    const wave = waves.get(ticket.startWave) ?? {
      startWave: ticket.startWave,
      startTime: ticket.startTime,
      runners: 0,
    };
    wave.runners += 1;
    waves.set(ticket.startWave, wave);
  }

  return [...waves.values()];
}

function renderWaves(tickets) {
  const items = groupByWave(tickets).map((wave) => {
    const item = document.createElement('li');
    item.className = 'wave-card';

    const title = document.createElement('span');
    title.className = 'wave-title';
    title.textContent = `Wave ${wave.startWave}`;

    const time = document.createElement('span');
    time.className = 'wave-time';
    time.textContent = timeFormat.format(new Date(wave.startTime));

    const runners = document.createElement('span');
    runners.className = 'wave-runners';
    runners.textContent = countRunners(wave.runners);

    item.append(title, time, runners);
    return item;
  });

  waveSummary.replaceChildren(...items);
}

function renderTable(tickets) {
  const rows = tickets.map((ticket) => {
    const row = document.createElement('tr');

    const refCell = createCell(shortenRef(ticket.registrationRef), 'ticket-ref');
    refCell.title = ticket.registrationRef;

    row.append(
      createCell(`#${ticket.ticketId}`),
      refCell,
      createCell(dateTimeFormat.format(new Date(ticket.timestamp))),
      createCell(`Wave ${ticket.startWave}`),
      createCell(timeFormat.format(new Date(ticket.startTime))),
    );
    return row;
  });

  tableBody.replaceChildren(...rows);
}

async function loadTickets() {
  refreshButton.disabled = true;
  content.hidden = true;
  showStatus('Loading tickets from the blockchain...', 'info');

  try {
    const response = await fetch('/api/tickets', {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok || !Array.isArray(result.tickets)) {
      showStatus(
        result.error || 'The tickets could not be loaded. Please try again.',
        'error',
      );
      return;
    }

    if (result.tickets.length === 0) {
      showStatus('No tickets have been registered yet.', 'info');
      return;
    }

    const tickets = [...result.tickets].sort(
      (a, b) => a.startWave - b.startWave || a.ticketId - b.ticketId,
    );

    count.textContent = `${tickets.length} ${tickets.length === 1 ? 'ticket' : 'tickets'}`;
    renderWaves(tickets);
    renderTable(tickets);
    status.hidden = true;
    content.hidden = false;
  } catch (err) {
    if (err.name === 'TimeoutError') {
      showStatus(
        'The server took too long to answer. Please try again in a moment.',
        'error',
      );
    } else {
      showStatus('Could not reach the server. Please try again later.', 'error');
    }
  } finally {
    refreshButton.disabled = false;
  }
}

refreshButton.addEventListener('click', loadTickets);

loadTickets();
