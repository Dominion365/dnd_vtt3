const fs = require('fs');
const path = require('path');

const shadersDir = path.join(__dirname, '../src/components/GLSL_Windows_Low-end/shaders');
const outputDir = path.join(__dirname, '../src/modules/Anime4K');
const outputFile = path.join(outputDir, 'shaders.js');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const files = fs.readdirSync(shadersDir);
const shaderMap = {};

files.forEach(file => {
  if (file.endsWith('.glsl')) {
    const content = fs.readFileSync(path.join(shadersDir, file), 'utf8');
    shaderMap[file] = content;
  }
});

const jsContent = `// Auto-generated file. Do not edit.
export const Anime4KShaders = ${JSON.stringify(shaderMap, null, 2)};
`;

fs.writeFileSync(outputFile, jsContent);
console.log(`Bundled ${Object.keys(shaderMap).length} shaders into ${outputFile}`);
