/**
 * Test file for healthDisplay.js utility
 */

import { getHealthState, formatMonsterHp, getHealthColor, canSeeExactMonsterHp } from './healthDisplay';

describe('healthDisplay utility', () => {
  describe('getHealthState', () => {
    test('returns correct states for various HP percentages', () => {
      expect(getHealthState(100, 100)).toBe('Full Health');
      expect(getHealthState(90, 100)).toBe('Healthy');
      expect(getHealthState(75, 100)).toBe('Healthy');
      expect(getHealthState(74, 100)).toBe('Wounded');
      expect(getHealthState(60, 100)).toBe('Wounded');
      expect(getHealthState(50, 100)).toBe('Wounded');
      expect(getHealthState(49, 100)).toBe('Heavily Wounded');
      expect(getHealthState(30, 100)).toBe('Heavily Wounded');
      expect(getHealthState(25, 100)).toBe('Heavily Wounded');
      expect(getHealthState(24, 100)).toBe('Near Death');
      expect(getHealthState(10, 100)).toBe('Near Death');
      expect(getHealthState(1, 100)).toBe('Near Death');
      expect(getHealthState(0, 100)).toBe('Dead');
    });
  });

  describe('formatMonsterHp', () => {
    test('shows exact numbers for gamemaster', () => {
      const result = formatMonsterHp(45, 100, 'gamemaster');
      expect(result.display).toBe('45/100');
      expect(result.showExact).toBe(true);
      expect(result.percentage).toBe(45);
      expect(result.state).toBe('Heavily Wounded');
    });

    test('shows state only for players', () => {
      const result = formatMonsterHp(45, 100, 'player');
      expect(result.display).toBe('Heavily Wounded');
      expect(result.showExact).toBe(false);
      expect(result.percentage).toBe(45);
      expect(result.state).toBe('Heavily Wounded');
    });

    test('shows state only for other roles', () => {
      const result = formatMonsterHp(45, 100, 'spectator');
      expect(result.display).toBe('Heavily Wounded');
      expect(result.showExact).toBe(false);
    });

    test('handles edge cases', () => {
      const dead = formatMonsterHp(0, 100, 'player');
      expect(dead.display).toBe('Dead');

      const full = formatMonsterHp(100, 100, 'player');
      expect(full.display).toBe('Full Health');

      const nearDeath = formatMonsterHp(1, 100, 'player');
      expect(nearDeath.display).toBe('Near Death');
    });
  });

  describe('getHealthColor', () => {
    test('returns correct colors for health states', () => {
      expect(getHealthColor('Dead')).toBe('#666666');
      expect(getHealthColor('Full Health')).toBe('#00ff00');
      expect(getHealthColor('Healthy')).toBe('#44ff44');
      expect(getHealthColor('Wounded')).toBe('#ffff00');
      expect(getHealthColor('Heavily Wounded')).toBe('#ff8800');
      expect(getHealthColor('Near Death')).toBe('#ff4400');
      expect(getHealthColor('Critical')).toBe('#ff0000');
      expect(getHealthColor('Unknown')).toBe('#ffffff'); // Fallback
    });
  });

  describe('canSeeExactMonsterHp', () => {
    test('returns true only for gamemaster', () => {
      expect(canSeeExactMonsterHp('gamemaster')).toBe(true);
      expect(canSeeExactMonsterHp('player')).toBe(false);
      expect(canSeeExactMonsterHp('spectator')).toBe(false);
      expect(canSeeExactMonsterHp('admin')).toBe(false);
      expect(canSeeExactMonsterHp(null)).toBe(false);
      expect(canSeeExactMonsterHp(undefined)).toBe(false);
    });
  });
});
