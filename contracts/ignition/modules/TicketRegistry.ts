import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

export default buildModule('TicketRegistryModule', (m) => {
  const raceStartTime = m.getParameter('raceStartTime', 1_809_154_800n);
  const runnersPerWave = m.getParameter('runnersPerWave', 500n);
  const minutesBetweenWaves = m.getParameter('minutesBetweenWaves', 15n);

  const registry = m.contract('TicketRegistry', [
    raceStartTime,
    runnersPerWave,
    minutesBetweenWaves,
  ]);

  return { registry };
});
