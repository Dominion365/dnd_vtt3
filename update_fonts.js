const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'components', 'PlayerCharacterSheet', 'PCSheet.css');
let css = fs.readFileSync(cssPath, 'utf8');

const baseReplacement = `/* Small - smaller than the compacted defaults */
.pc-sheet-font-small {
  font-size: 12px;
}

.pc-sheet-font-small .pc-sheet-name {
  font-size: 16px;
}

.pc-sheet-font-small .pc-ability-total {
  font-size: 20px;
}

.pc-sheet-font-small .pc-ability-modifier {
  font-size: 12px;
}

.pc-sheet-font-small .pc-sidebar-stat-value {
  font-size: 16px;
}

.pc-sheet-font-small .pc-sidebar-ac-number,
.pc-sheet-font-small .pc-sidebar-initiative-number {
  font-size: 16px;
}

.pc-sheet-font-small .pc-sidebar-hp-current {
  font-size: 16px;
}

.pc-sheet-font-small .pc-tabs-container .pc-tab-button,
.pc-sheet-font-small .pc-tabs-container .pc-tab-label {
  font-size: 11px;
}

.pc-sheet-font-small .pc-ability-name {
  font-size: 8px;
}

/* Medium - explicit sizes between small and large */
.pc-sheet-font-medium {
  font-size: 12px;
}

.pc-sheet-font-medium .pc-sheet-name {
  font-size: 16px;
}

.pc-sheet-font-medium .pc-ability-total {
  font-size: 20px;
}

.pc-sheet-font-medium .pc-ability-modifier {
  font-size: 12px;
}

.pc-sheet-font-medium .pc-sidebar-stat-value {
  font-size: 16px;
}

.pc-sheet-font-medium .pc-sidebar-ac-number,
.pc-sheet-font-medium .pc-sidebar-initiative-number {
  font-size: 16px;
}

.pc-sheet-font-medium .pc-sidebar-hp-current {
  font-size: 16px;
}

.pc-sheet-font-medium .pc-tabs-container .pc-tab-button,
.pc-sheet-font-medium .pc-tabs-container .pc-tab-label {
  font-size: 10px;
}

.pc-sheet-font-medium .pc-ability-name {
  font-size: 8px;
}

.pc-sheet-font-medium .pc-details-tab,
.pc-sheet-font-medium .pc-inventory-tab,
.pc-sheet-font-medium .pc-spells-tab,
.pc-sheet-font-medium .features-tab,
.pc-sheet-font-medium .pc-biography-tab {
  font-size: 12px !important;
}`;

const startMarker = '/* Small - smaller than the compacted defaults */';
const endMarker = '/* Large - larger than the compacted defaults */';
const startIndex = css.indexOf(startMarker);
const endIndex = css.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
  css = css.substring(0, startIndex) + baseReplacement + '\n\n' + css.substring(endIndex);
}

const restStartMarker = '/* Ensure base font sizes are set on tab containers */';
const restStart = css.indexOf(restStartMarker);

let topCss = css.substring(0, restStart);
let bottomCss = css.substring(restStart);

// Remove .pc-sheet-font-small rules
bottomCss = bottomCss.replace(/\.pc-sheet-font-small[^{]+\{\s*font-size:[^}]+\}\s*/g, '');

const largeBlockRegex = /\.pc-sheet-font-large([^{]+)\{\s*font-size:\s*(\d+)px([^}]*?)\s*\}/g;

let processedBottom = '';
let lastIndex = 0;
let match;

while ((match = largeBlockRegex.exec(bottomCss)) !== null) {
  const selectorsSuffix = match[1];
  const size = parseInt(match[2], 10);
  const suffix = match[3] || '';

  // Here is the fix: Prepend the first .pc-sheet-font-medium which was consumed, and then replace the rest inside match[1]
  const mediumSelectors = '.pc-sheet-font-medium' + selectorsSuffix.replace(/\.pc-sheet-font-large/g, '.pc-sheet-font-medium');
  const mediumSize = size - 2;
  const mediumBlock = `${mediumSelectors} {\n  font-size: ${mediumSize}px${suffix};\n}\n\n`;

  processedBottom += bottomCss.substring(lastIndex, match.index) + mediumBlock + match[0];
  lastIndex = largeBlockRegex.lastIndex;
}
processedBottom += bottomCss.substring(lastIndex);

css = topCss + processedBottom;

fs.writeFileSync(cssPath, css);
console.log('Finished updating fonts');
