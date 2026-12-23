import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CAMPAIGN_HOSTS,
  CAMPAIGN_MARKERS,
  CAMPAIGN_REPOS,
  LURE_SCRIPTS,
  SOURCES,
} from '../../src/checks/code/leaderboardcoup.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const decode = (hex: string) => Buffer.from(hex, 'hex').toString('utf8');

describe('LeaderboardCoup data', () => {
  it('stores every entry as whole, even-length hex', () => {
    for (const hex of [
      ...CAMPAIGN_MARKERS.map((m) => m.hex),
      ...CAMPAIGN_HOSTS,
      ...CAMPAIGN_REPOS,
    ]) {
      expect(hex).toMatch(/^(?:[0-9a-f]{2})+$/);
      expect(Buffer.from(decode(hex), 'utf8').toString('hex')).toBe(hex);
    }
  });

  it('links every marker to one of the listed sources', () => {
    const sources = Object.values(SOURCES);
    for (const marker of CAMPAIGN_MARKERS) expect(sources).toContain(marker.source);
  });

  it('has no duplicate markers', () => {
    const values = CAMPAIGN_MARKERS.map((m) => m.hex);
    expect(new Set(values).size).toBe(values.length);
  });

  it('keeps hosts as lower-case surge.sh names and repos as lower-case owner/repo', () => {
    for (const host of CAMPAIGN_HOSTS.map(decode)) {
      expect(host).toBe(host.toLowerCase());
      expect(host.endsWith('.surge.sh')).toBe(true);
    }
    for (const repo of CAMPAIGN_REPOS.map(decode)) {
      expect(repo).toMatch(/^[a-z0-9-]+\/[a-z0-9._-]+$/);
    }
  });

  it('marks every campaign host as a marker too', () => {
    const hosts = CAMPAIGN_MARKERS.filter((m) => m.kind === 'campaign host').map((m) => m.hex);
    expect(hosts).toEqual([...CAMPAIGN_HOSTS]);
  });

  it('names the lure scripts in lower case', () => {
    for (const script of LURE_SCRIPTS) expect(script).toBe(script.toLowerCase());
  });

  it('keeps every value out of its own source, so devsweep never flags itself', async () => {
    const source = await readFile(path.join(REPO, 'src/checks/code/leaderboardcoup.ts'), 'utf8');
    for (const hex of [...CAMPAIGN_MARKERS.map((m) => m.hex), ...CAMPAIGN_REPOS]) {
      expect(source).not.toContain(decode(hex));
    }
  });
});
