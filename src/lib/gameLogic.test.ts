import test from 'node:test';
import assert from 'node:assert/strict';
import { SOC_MISSIONS, getMissionById } from '../data/missions';
import { SOC_CONSTANTS } from '../types/simulator';
import {
  autocompleteInput,
  buildMissionContext,
  calculateBaseScore,
  calculateMissionScore,
  runCommand,
  validateMissionStep,
} from './gameLogic';

test('total XP across 20 missions matches MAX_XP_DISPLAY (9050)', () => {
  assert.equal(SOC_MISSIONS.length, SOC_CONSTANTS.TOTAL_MISSIONS);
  const totalXp = SOC_MISSIONS.reduce((acc, m) => acc + m.rewardXp, 0);
  assert.equal(totalXp, SOC_CONSTANTS.MAX_XP_DISPLAY);
});

test('accuracy bonus strategy and KillChainMission +500 bonus', () => {
  const m01 = getMissionById('M01')!;
  assert.equal(calculateBaseScore(m01), 100);
  assert.equal(calculateMissionScore(m01, 4), 125);
  assert.equal(calculateMissionScore(m01, 5), 100);

  const m20 = getMissionById('M20')!;
  assert.equal(calculateBaseScore(m20), 500 * 5 + 500);
  assert.equal(calculateMissionScore(m20, 3), 3750);
  assert.equal(calculateMissionScore(m20, 6), 3000);
});

test('all 20 missions (M01-M20) are deterministically solvable with real commands and pipes', () => {
  const solutions: Record<string, string[]> = {
    M01: ['cat welcome.txt'],
    M02: ['ls -a', 'cat .secret_config'],
    M03: ['grep FAILED auth.log'],
    M04: ['scan 10.10.1.5'],
    M05: ['cat services/audit.log'],
    M06: ['cat payload.b64 | decode'],
    M07: ['block 45.33.22.11'],
    M08: ['cat /var/log/edr.log'],
    M09: ['block 172.16.9.9'],
    M10: ['block 91.198.174.192'],
    M11: ['cut -d" " -f1 access.log | sort | uniq -c | sort -nr | head -1', 'block 203.0.113.77'],
    M12: ['kill 4412', 'block 198.51.100.42'],
    M13: ['cat secret.hex | hex | decode | rot13', 'block 185.199.108.55'],
    M14: ['sha256 /usr/local/bin/sshd_helper', 'quarantine /usr/local/bin/sshd_helper'],
    M15: ['grep SUCCESS timeline.log', 'submit 14:22:09'],
    M16: ['kill 7781', 'block 194.26.135.88'],
    M17: ['block 104.244.72.15', 'submit users'],
    M18: ['quarantine /etc/cron.d/sys_update', 'block 77.247.181.162'],
    M19: ['block 10.20.30.40', 'block 195.123.220.14'],
    M20: ['cat /opt/agent/c2.b64 | decode', 'block 185.220.102.250', 'kill 9024', 'quarantine /opt/agent/dropper.sh'],
  };

  for (const mission of SOC_MISSIONS) {
    const cmds = solutions[mission.missionId];
    assert.ok(cmds, `Missing solution commands for ${mission.missionId}`);
    const ctx = buildMissionContext(mission, null);
    let solved = false;

    for (const raw of cmds) {
      const { cmd, output } = runCommand(raw, ctx);
      if (mission.missionId === 'M11' && raw.startsWith('cut')) {
        assert.match(output, /203\.0\.113\.77/);
      }
      if (mission.missionId === 'M13' && raw.startsWith('cat')) {
        assert.equal(output, 'C2=185.199.108.55');
      }
      if (mission.missionId === 'M14' && raw.startsWith('sha256')) {
        assert.match(output, /c0269ae23ea6ddaab9fac820f208bbfde8e6221db046f37708027976fd25bd70/);
      }
      if (validateMissionStep(mission, cmd, output, ctx)) {
        solved = true;
      }
    }

    assert.equal(solved, true, `Mission ${mission.missionId} was not solved by expected commands`);
  }
});

test('pipe error handling and autocomplete', () => {
  const m01 = getMissionById('M01')!;
  const ctx = buildMissionContext(m01, null);
  const badPipe = runCommand('ls |', ctx);
  assert.match(badPipe.output, /Boru/);

  assert.equal(autocompleteInput('cat wel', ctx), 'cat welcome.txt');
  assert.equal(autocompleteInput('quar', ctx), 'quarantine ');
});
