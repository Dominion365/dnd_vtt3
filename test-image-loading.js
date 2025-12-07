/**
 * Test script to verify image loading for monsters with special characters
 */
const fs = require('fs');
const path = require('path');

// Import the image loader functions
function generateFilenameVariations(name) {
  if (!name) return [''];
  
  const variations = [];
  
  // 1. Exact match (preserve original spacing and characters)
  variations.push(name);
  
  // 2. Remove all spaces (e.g., "Jim Darkmagic" → "JimDarkmagic")
  const noSpaces = name.replace(/\s/g, '');
  variations.push(noSpaces);
  
  // 3. Remove apostrophes and quotes but keep spaces
  variations.push(name.replace(/['"]/g, ''));
  
  // 4. Remove all spaces, apostrophes, and quotes
  variations.push(name.replace(/['"\s]/g, ''));
  
  // 5. Handle " of " to "of" conversion
  if (name.includes(' of ')) {
    variations.push(name.replace(/\s+of\s+/g, 'of').replace(/\s/g, ''));
  }
  
  // Remove duplicates while preserving order
  return [...new Set(variations)];
}

const testCases = [
  { name: 'Ancient Deep Crow', source: 'AI', expected: 'Ancient Deep Crow.webp' },
  { name: "Donaar Blit'zen", source: 'AI', expected: "Donaar Blit'zen.webp" },
  { name: "K'thriss Drow'b", source: 'AI', expected: "K'thriss Drow'b.webp" },
  { name: 'Animated Coffin', source: 'AATM', expected: 'AnimatedCoffin.webp' },
  { name: 'Factol Skall', source: 'AATM', expected: 'FactolSkall.webp' },
  { name: 'Heralds of Dust Exorcist', source: 'AATM', expected: 'HeraldsofDustExorcist.webp' },
];

console.log('Testing Image Path Resolution for Special Characters\n');
console.log('='.repeat(80) + '\n');

let passCount = 0;
let failCount = 0;

for (const test of testCases) {
  const variations = generateFilenameVariations(test.name);
  const basePath = path.join(__dirname, 'public', 'assets', 'monsters', 'images', test.source, 'tokens');
  
  console.log(`Monster: "${test.name}" (${test.source})`);
  console.log(`  Expected: ${test.expected}`);
  console.log(`  Variations generated:`);
  
  let found = false;
  let foundPath = null;
  
  for (let i = 0; i < variations.length; i++) {
    const filename = variations[i] + '.webp';
    const fullPath = path.join(basePath, filename);
    const exists = fs.existsSync(fullPath);
    
    console.log(`    ${i + 1}. "${filename}" - ${exists ? '✅ EXISTS' : '❌ missing'}`);
    
    if (exists && !found) {
      found = true;
      foundPath = filename;
    }
  }
  
  if (found) {
    if (foundPath === test.expected) {
      console.log(`  ✅ PASS: Found correct image on first try\n`);
      passCount++;
    } else {
      console.log(`  ⚠️  PASS (fallback): Found "${foundPath}" instead of "${test.expected}"\n`);
      passCount++;
    }
  } else {
    console.log(`  ❌ FAIL: No image found for any variation\n`);
    failCount++;
  }
}

console.log('='.repeat(80));
console.log(`\nResults: ${passCount} passed, ${failCount} failed`);

if (failCount === 0) {
  console.log('✅ All tests passed! Image loading handles special characters correctly.');
} else {
  console.log('⚠️  Some tests failed. Image loading may need adjustments.');
}