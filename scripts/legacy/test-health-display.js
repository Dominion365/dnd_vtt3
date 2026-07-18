// Simple test script for healthDisplay utility
const { getHealthState, formatMonsterHp, getHealthColor, canSeeExactMonsterHp } = require('./src/utils/healthDisplay.js');

console.log('=== Testing healthDisplay utility ===\n');

// Test getHealthState
console.log('Testing getHealthState:');
const testCases = [
  [100, 100, 'Full Health'],
  [90, 100, 'Healthy'],
  [74, 100, 'Wounded'],
  [49, 100, 'Heavily Wounded'],
  [24, 100, 'Near Death'],
  [0, 100, 'Dead']
];

testCases.forEach(([current, max, expected]) => {
  const result = getHealthState(current, max);
  const status = result === expected ? '✓' : '✗';
  console.log(`  ${status} ${current}/${max} -> ${result} (expected: ${expected})`);
});

// Test formatMonsterHp
console.log('\nTesting formatMonsterHp:');
const gmResult = formatMonsterHp(45, 100, 'gamemaster');
console.log(`  GM: ${gmResult.display} (showExact: ${gmResult.showExact})`);

const playerResult = formatMonsterHp(45, 100, 'player');
console.log(`  Player: ${playerResult.display} (showExact: ${playerResult.showExact})`);

// Test getHealthColor
console.log('\nTesting getHealthColor:');
const colors = ['Dead', 'Full Health', 'Healthy', 'Wounded', 'Heavily Wounded', 'Near Death', 'Critical'];
colors.forEach(state => {
  const color = getHealthColor(state);
  console.log(`  ${state}: ${color}`);
});

// Test canSeeExactMonsterHp
console.log('\nTesting canSeeExactMonsterHp:');
const roles = ['gamemaster', 'player', 'spectator', 'admin', null, undefined];
roles.forEach(role => {
  const canSee = canSeeExactMonsterHp(role);
  console.log(`  ${role || 'null'}: ${canSee}`);
});

console.log('\n=== All tests completed ===');
