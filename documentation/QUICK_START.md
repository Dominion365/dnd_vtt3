# 🎲 D&D VTT Quick Start Guide

Get the VTT application running in minutes!

## Prerequisites

- Node.js 20+ and npm 10+
- Git (to clone the repository)

## Quick Launch (Fastest Way)

```bash
npm start
```

That's it! This single command will:
1. Check and install dependencies if needed
2. Set up environment variables
3. Start both frontend and backend servers

**Access the application:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000

## Alternative: Frontend Only (UI Testing)

If you just want to see the VTT interface without backend:

```bash
npm run dev:frontend-only
```

Then visit http://localhost:5173

The frontend includes sample D&D data:
- Sample monsters (Goblin, Red Dragon, Beholder)
- Sample spells (Fireball, Magic Missile, Cure Wounds, Shield, Counterspell)
- Mock game state for testing UI components

## What You'll See

### VTT Interface Features
- **Main Canvas**: Interactive game board with grid
- **Sidebar Panel**: Content browser for monsters, spells, items
- **Bottom Panel**: Chat, dice roller, initiative tracker
- **Toolbar**: Map tools, token controls, lighting effects

### Sample Content
The application comes with sample D&D content pre-loaded:
- **Monsters**: Challenge ratings from 1/4 to 17
- **Spells**: Levels 1-3 with full descriptions
- **UI Components**: All panels and controls functional

## Testing the Application

### 1. View the VTT Layout
Navigate to http://localhost:5173 to see the main interface

### 2. Test the Dice Roller
- Click on the dice roller in the bottom panel
- Roll various dice types (d20, d10, d6, etc.)
- See animated results

### 3. Browse Content
- Open the sidebar panel
- Browse through sample monsters
- View spell descriptions
- Search and filter content

### 4. Test UI Components
- Drag panels to resize
- Toggle panel visibility
- Test dark theme
- Try keyboard shortcuts

## Troubleshooting

### Port Already in Use
If port 5173 or 3000 is already in use:

**Frontend (5173):**
```bash
cd frontend
npm run dev -- --port 5174
```

**Backend (3000):**
Edit `.env` and change `PORT=3000` to another port

### Dependencies Installation Issues
If automatic installation fails:

```bash
# Install manually
npm install
cd frontend && npm install
cd ../backend && npm install
```

### Missing .env File
The quick-start script creates this automatically, but if needed:
```bash
cp .env.example .env
```

### Clear Port 5173
**Windows:**
```bash
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

**Mac/Linux:**
```bash
lsof -ti:5173 | xargs kill -9
```

## Development Modes

### Full Development (Backend + Frontend)
```bash
npm run dev
```

### Backend Only
```bash
npm run dev:backend
```

### Frontend Only
```bash
npm run dev:frontend
```

### Quick Start (Automated)
```bash
npm start
# or
npm run quick-start
```

## Project Structure

```
dnd-vtt/
├── frontend/          # React + Vite frontend
│   ├── src/
│   │   ├── components/   # UI components
│   │   ├── data/         # Sample data files
│   │   ├── pages/        # Route pages
│   │   └── stores/       # Zustand state
├── backend/           # Express backend
│   └── src/
│       ├── routes/       # API routes
│       └── socket/       # WebSocket handlers
└── quick-start.js     # Automated setup script
```

## Next Steps

### Add More Content
- Edit `frontend/src/data/sampleMonsters.ts`
- Edit `frontend/src/data/sampleSpells.ts`
- Add new sample data files

### Customize Theme
- Edit `frontend/src/styles/theme.ts`
- Modify Tailwind config in `frontend/tailwind.config.js`

### Enable Full Backend
1. Set up PostgreSQL database
2. Update `.env` with database credentials
3. Run migrations: `npm run db:migrate`
4. Import 5etools data: `npm run import:5etools`

## Performance Tips

- **Initial load**: First startup may take 2-3 minutes for dependency installation
- **Hot reload**: Changes auto-reload in <1 second
- **Build time**: Production build takes ~30 seconds

## Getting Help

- Check console for errors (F12 in browser)
- Backend logs show in terminal
- Frontend errors show in browser console

## Features Demo Checklist

✅ VTT interface loads and displays
✅ Panels are visible and interactive
✅ Dice roller works with animations
✅ Content browser shows sample data
✅ Theme and styling look correct
✅ Canvas/grid displays properly
✅ No console errors

## Common URLs

- Main VTT: http://localhost:5173
- API Health: http://localhost:3000/health
- API Docs: http://localhost:3000/api-docs (if configured)

---

**Ready to play!** 🎲 Start with `npm start` and begin your D&D adventure!