import { expect } from 'chai';
import { network } from 'hardhat';

const { ethers, networkHelpers } = await network.create();

const RACE_START_TIME = 1_800_000_000n;
const RUNNERS_PER_WAVE = 2n;
const MINUTES_BETWEEN_WAVES = 15n;
const SECONDS_BETWEEN_WAVES = MINUTES_BETWEEN_WAVES * 60n;

const REF_1 = 1001n;
const REF_2 = 1002n;
const REF_3 = 1003n;

describe('TicketRegistry', function () {
  async function deployFixture() {
    const [owner, otherAccount] = await ethers.getSigners();

    const registry = await ethers.deployContract('TicketRegistry', [
      RACE_START_TIME,
      RUNNERS_PER_WAVE,
      MINUTES_BETWEEN_WAVES,
    ]);

    return { registry, owner, otherAccount };
  }

  describe('Deployment', function () {
    it('sets the deployer as owner and starts with 0 tickets', async function () {
      const { registry, owner } = await networkHelpers.loadFixture(
        deployFixture,
      );

      expect(await registry.owner()).to.equal(owner.address);
      expect(await registry.getTicketCount()).to.equal(0n);
    });

    it('stores the wave settings passed to the constructor', async function () {
      const { registry } = await networkHelpers.loadFixture(deployFixture);

      expect(await registry.raceStartTime()).to.equal(RACE_START_TIME);
      expect(await registry.runnersPerWave()).to.equal(RUNNERS_PER_WAVE);
      expect(await registry.minutesBetweenWaves()).to.equal(
        MINUTES_BETWEEN_WAVES,
      );
    });

    it('reverts with InvalidWaveSettings when runnersPerWave is 0', async function () {
      const factory = await ethers.getContractFactory('TicketRegistry');

      await expect(
        factory.deploy(RACE_START_TIME, 0n, MINUTES_BETWEEN_WAVES),
      ).to.be.revertedWithCustomError(factory, 'InvalidWaveSettings');
    });
  });

  describe('registerTicket', function () {
    it('emits TicketRegistered with the correct arguments', async function () {
      const { registry, owner } = await networkHelpers.loadFixture(
        deployFixture,
      );

      const tx = await registry.registerTicket(REF_1);
      const timestamp = BigInt(await networkHelpers.time.latest());

      await expect(tx)
        .to.emit(registry, 'TicketRegistered')
        .withArgs(1n, REF_1, owner.address, timestamp, 1n, RACE_START_TIME);
    });

    it('gives increasing IDs and updates the ticket count', async function () {
      const { registry } = await networkHelpers.loadFixture(deployFixture);

      await registry.registerTicket(REF_1);
      await registry.registerTicket(REF_2);
      await registry.registerTicket(REF_3);

      expect((await registry.getTicket(1n)).registrationRef).to.equal(REF_1);
      expect((await registry.getTicket(2n)).registrationRef).to.equal(REF_2);
      expect((await registry.getTicket(3n)).registrationRef).to.equal(REF_3);
      expect(await registry.getTicketCount()).to.equal(3n);
    });

    it('reverts with EmptyReference when the reference is 0', async function () {
      const { registry } = await networkHelpers.loadFixture(deployFixture);

      await expect(registry.registerTicket(0n)).to.be.revertedWithCustomError(
        registry,
        'EmptyReference',
      );
    });

    it('reverts with ReferenceAlreadyRegistered when a reference is used twice', async function () {
      const { registry } = await networkHelpers.loadFixture(deployFixture);

      await registry.registerTicket(REF_1);

      await expect(registry.registerTicket(REF_1))
        .to.be.revertedWithCustomError(registry, 'ReferenceAlreadyRegistered')
        .withArgs(REF_1);
    });

    it('reverts with NotOwner when another account calls it', async function () {
      const { registry, otherAccount } = await networkHelpers.loadFixture(
        deployFixture,
      );

      await expect(
        registry.connect(otherAccount).registerTicket(REF_1),
      ).to.be.revertedWithCustomError(registry, 'NotOwner');
    });
  });

  describe('Start waves', function () {
    it('switches wave exactly at the boundary', async function () {
      const { registry } = await networkHelpers.loadFixture(deployFixture);

      for (let i = 1n; i <= 6n; i++) {
        await registry.registerTicket(1000n + i);
      }

      const expectedWaves = [1n, 1n, 2n, 2n, 3n, 3n];
      for (let i = 0; i < expectedWaves.length; i++) {
        const ticket = await registry.getTicket(BigInt(i + 1));
        const wave = expectedWaves[i];

        expect(ticket.startWave).to.equal(wave);
        expect(ticket.startTime).to.equal(
          RACE_START_TIME + (wave - 1n) * SECONDS_BETWEEN_WAVES,
        );
      }
    });
  });

  describe('getTicket and getTicketCount', function () {
    it('returns all fields of a ticket', async function () {
      const { registry, owner } = await networkHelpers.loadFixture(
        deployFixture,
      );

      await registry.registerTicket(REF_1);
      const timestamp = BigInt(await networkHelpers.time.latest());
      const ticket = await registry.getTicket(1n);

      expect(ticket.ticketId).to.equal(1n);
      expect(ticket.registrationRef).to.equal(REF_1);
      expect(ticket.recordedBy).to.equal(owner.address);
      expect(ticket.timestamp).to.equal(timestamp);
      expect(ticket.startWave).to.equal(1n);
      expect(ticket.startTime).to.equal(RACE_START_TIME);
    });

    it('reverts with TicketNotFound for ID 0', async function () {
      const { registry } = await networkHelpers.loadFixture(deployFixture);

      await registry.registerTicket(REF_1);

      await expect(registry.getTicket(0n))
        .to.be.revertedWithCustomError(registry, 'TicketNotFound')
        .withArgs(0n);
    });

    it('reverts with TicketNotFound for an ID that does not exist', async function () {
      const { registry } = await networkHelpers.loadFixture(deployFixture);

      await registry.registerTicket(REF_1);

      await expect(registry.getTicket(2n))
        .to.be.revertedWithCustomError(registry, 'TicketNotFound')
        .withArgs(2n);
    });
  });
});
