#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🎲 D&D VTT Quick Start Setup\n');

// Check if .env exists
if (!fs.existsSync('.env')) {
  console.log('❌ .env file not found! Creating from .env.example...');
  if (fs.existsSync('.env.example')) {
    fs.copyFileSync('.env.example', '.env');
    console.log('✅ Created .env file\n');
  } else {
    console.log('⚠️  No .env.example found, please create .env manually\n');
  }
} else {
  console.log('✅ .env file exists\n');
}

// Install dependencies if needed
console.log('📦 Checking dependencies...');
const needsInstall = !fs.existsSync('node_modules') || 
                     !fs.existsSync('frontend/node_modules') || 
                     !fs.existsSync('backend/node_modules');

if (needsInstall) {
  console.log('Installing dependencies (this may take a few minutes)...');
  try {
    execSync('npm install', { stdio: 'inherit' });
    console.log('✅ Dependencies installed\n');
  } catch (error) {
    console.error('❌ Failed to install dependencies:', error.message);
    process.exit(1);
  }
} else {
  console.log('✅ Dependencies already installed\n');
}

console.log('🚀 Starting development servers...\n');
console.log('Frontend will be available at: http://localhost:5173');
console.log('Backend will be available at: http://localhost:3000\n');
console.log('Press Ctrl+C to stop the servers\n');

// Start both servers
try {
  execSync('npm run dev', { stdio: 'inherit' });
} catch (error) {
  if (error.signal === 'SIGINT') {
    console.log('\n\n👋 Servers stopped');
    process.exit(0);
  }
  console.error('❌ Error starting servers:', error.message);
  process.exit(1);
}