# D&D VTT Project Structure Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Root Level Structure](#root-level-structure)
4. [Backend Structure](#backend-structure)
5. [Frontend Structure](#frontend-structure)
6. [Data Flow](#data-flow)
7. [Development Workflow](#development-workflow)
8. [Key Integrations](#key-integrations)
9. [File Naming Conventions](#file-naming-conventions)

---

## Project Overview

The D&D VTT (Virtual Tabletop) is a comprehensive web application for running Dungeons & Dragons games online. It integrates the extensive 5etools dataset to provide access to all D&D 5th Edition content, featuring a real-time collaborative interface with map visualization, token management, dice rolling, initiative tracking, and more.

### Core Features
- **Real-time Multiplayer**: WebSocket-based synchronization for all game actions
- **5etools Integration**: Complete D&D 5e content database (spells, monsters, items)
- **Interactive VTT Canvas**: Token management, fog of war, lighting, drawing tools
- **Campaign Management**: Multi-user campaigns with DM/player roles
- **Content Browser**: Searchable database with advanced filtering
- **Dice Roller**: Animated dice rolling with chat integration
- **Initiative Tracker**: Combat management system

---

## Technology Stack

### Backend
- **Runtime**: Node.js 20+ with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL 15 (relational data storage)
- **Cache**: Redis 7 (session management, real-time state)
- **WebSocket**: Socket.io (real-time communication)
- **Authentication**: JWT with bcrypt password hashing
- **Validation**: Zod schemas
- **Logging**: Winston

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 5
- **State Management**: Zustand
- **Routing**: React Router DOM v6
- **Canvas Rendering**: Konva + React-Konva
- **HTTP Client**: Axios
- **Styling**: Tailwind CSS
- **UI Components**: Custom component library with Lucide icons
- **Form Validation**: React Hook Form with Zod

### DevOps
- **Containerization**: Docker & Docker Compose
- **Development**: tsx (TypeScript execution), nodemon-style watching
- **Testing**: Jest (backend), Vitest (frontend)
- **Linting**: ESLint with TypeScript support

---

## Root Level Structure

### Directory Layout
```
dnd-vtt/
├── 5etools-src/          # 5etools data source (monsters, spells, items)
├── backend/              # Express backend server
├── frontend/             # React frontend application
├── docker-compose.yml    # Production Docker orchestration
├── docker-compose.dev.yml # Development Docker setup
├── package.json          # Workspace root package manager
├── .env.example          # Environment variables template
├── QUICK_START.md        # Quick start guide
└── PROJECT_STRUCTURE.md  # This file
```

### Root Package.json Scripts

Located at [`package.json`](package.json:1)

| Script | Command | Purpose |
|--------|---------|---------|
| `start` / `quick-start` | `node quick-start.js` | Automated setup and launch (checks dependencies, creates .env, starts both servers) |
| `dev` | `concurrently "npm run dev:backend" "npm run dev:frontend"` | Run both backend and frontend in development mode |
| `dev:backend` | `cd backend && npm run dev` | Run backend only with hot reload |
| `dev:frontend` | `cd frontend && npm run dev` | Run frontend only with hot reload |
| `dev:frontend-only` | Same as above | UI testing without backend |
| `build` | Build both projects | Production build for deployment |
| `lint` | Lint both projects | Run ESLint on all TypeScript files |
| `test` | Test both projects | Run all test suites |
| `docker:dev` | `docker-compose -f docker-compose.dev.yml up` | Start development containers |
| `docker:prod` | `docker-compose up -d` | Start production containers |
| `db:migrate` | `cd backend && npm run db:migrate` | Run database migrations |
| `db:seed` | `cd backend && npm run db:seed` | Seed database with test data |
| `import:5etools` | `cd backend && npm run import:5etools` | Import 5etools data into database |

### Configuration Files

**`.env.example`** - Environment variable template
- Database connection strings
- JWT secrets
- CORS origins
- Port configurations
- Redis URL

**`docker-compose.yml`** - Production Docker setup at [`docker-compose.yml`](docker-compose.yml:1)
- PostgreSQL service (port 5432)
- Redis service (port 6379)
- Backend service (port 3000)
- Frontend service (port 80)
- Volume mounts for data persistence

**`docker-compose.dev.yml`** - Development Docker setup
- Hot-reload enabled containers
- Source code mounted as volumes
- Development environment variables

---

## Backend Structure

### Directory Layout
```
backend/
├── src/
│   ├── index.ts              # Application entry point
│   ├── db/
│   │   ├── connection.ts     # PostgreSQL connection pool
│   │   └── schema.sql        # Database schema definition
│   ├── middleware/
│   │   ├── auth.middleware.ts    # JWT authentication
│   │   ├── error-handler.ts      # Global error handling
│   │   └── not-found.ts          # 404 handler
│   ├── models/
│   │   ├── monster.model.ts      # Monster database operations
│   │   ├── spell.model.ts        # Spell database operations
│   │   └── item.model.ts         # Item database operations
│   ├── parsers/
│   │   ├── monster.parser.ts     # 5etools monster JSON parser
│   │   ├── spell.parser.ts       # 5etools spell JSON parser
│   │   └── item.parser.ts        # 5etools item JSON parser
│   ├── routes/
│   │   ├── auth.routes.ts        # Authentication endpoints
│   │   ├── campaign.routes.ts    # Campaign management
│   │   ├── character.routes.ts   # Character management
│   │   ├── content.routes.ts     # 5etools content API
│   │   └── map.routes.ts         # Map and token management
│   ├── scripts/
│   │   ├── import-5etools.ts     # Data import script
│   │   ├── migrate.ts            # Database migrations
│   │   └── seed.ts               # Database seeding
│   ├── socket/
│   │   └── index.ts              # WebSocket event handlers
│   ├── types/
│   │   ├── monster.types.ts      # Monster TypeScript types
│   │   ├── spell.types.ts        # Spell TypeScript types
│   │   └── item.types.ts         # Item TypeScript types
│   └── utils/
│       └── logger.ts             # Winston logger configuration
├── Dockerfile                    # Production container
├── package.json                  # Backend dependencies
└── tsconfig.json                 # TypeScript configuration
```

### Entry Point - [`backend/src/index.ts`](backend/src/index.ts:1)

**Responsibilities:**
- Express app initialization
- Middleware setup (helmet, cors, body parsing)
- Route registration
- Socket.io server creation
- HTTP server startup

**Key Routes:**
- `GET /health` - Health check endpoint
- `/api/auth` - Authentication routes
- `/api/campaigns` - Campaign management
- `/api/characters` - Character management
- `/api/content` - 5etools content API
- `/api/maps` - Map and token management

### Database Layer

**[`backend/src/db/schema.sql`](backend/src/db/schema.sql:1)** - Complete database schema

**Core Tables:**
1. **`users`** - User accounts and authentication
2. **`campaigns`** - Game sessions with DM assignments
3. **`campaign_members`** - User-campaign relationships
4. **`characters`** - Player characters with stats
5. **`maps`** - Battle maps with grid configuration
6. **`tokens`** - Map tokens (position, size, properties)
7. **`initiative_tracker`** - Combat turn order

**Content Tables (5etools data):**
1. **`content_spells`** - All D&D spells with full-text search
2. **`content_monsters`** - All D&D monsters with stats
3. **`content_items`** - All D&D items and equipment

**Key Indexes:**
- Full-text search vectors on all content tables
- Composite indexes for name+source lookups
- JSONB indexes for nested data queries
- Relationship indexes for foreign keys

**[`backend/src/db/connection.ts`](backend/src/db/connection.ts:1)** - PostgreSQL connection pool

### API Routes

**[`backend/src/routes/content.routes.ts`](backend/src/routes/content.routes.ts:1)** - 5etools content API

**Monster Endpoints:**
- `GET /api/content/monsters` - Search monsters with filtering
- `GET /api/content/monsters/:id` - Get monster by ID
- `GET /api/content/monsters/by-name/:name` - Get monster by name
- `GET /api/content/monsters/sources/list` - List all sources
- `GET /api/content/monsters/stats/count` - Get statistics

**Spell Endpoints:**
- `GET /api/content/spells` - Search spells with filtering
- `GET /api/content/spells/:id` - Get spell by ID
- `GET /api/content/spells/by-name/:name` - Get spell by name
- `GET /api/content/spells/by-class/:className` - Filter by class
- `GET /api/content/spells/by-level/:level` - Filter by level
- `GET /api/content/spells/sources/list` - List all sources

**Item Endpoints:**
- `GET /api/content/items` - Search items with filtering
- `GET /api/content/items/:id` - Get item by ID
- `GET /api/content/items/by-name/:name` - Get item by name
- `GET /api/content/items/by-rarity/:rarity` - Filter by rarity
- `GET /api/content/items/by-type/:type` - Filter by type
- `GET /api/content/items/magic/list` - List magic items

**[`backend/src/routes/auth.routes.ts`](backend/src/routes/auth.routes.ts:1)** - Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh JWT token
- `POST /api/auth/logout` - User logout

**[`backend/src/routes/campaign.routes.ts`](backend/src/routes/campaign.routes.ts:1)** - Campaign management
**[`backend/src/routes/character.routes.ts`](backend/src/routes/character.routes.ts:1)** - Character management
**[`backend/src/routes/map.routes.ts`](backend/src/routes/map.routes.ts:1)** - Map and token management

### Data Parsers

**[`backend/src/parsers/monster.parser.ts`](backend/src/parsers/monster.parser.ts:1)** - Monster data parser

**Responsibilities:**
- Parse 5etools bestiary JSON files
- Normalize monster data structures
- Extract searchable text for full-text search
- Validate monster data integrity
- Handle armor class variations
- Process type/size/alignment arrays

**[`backend/src/parsers/spell.parser.ts`](backend/src/parsers/spell.parser.ts:1)** - Spell data parser
**[`backend/src/parsers/item.parser.ts`](backend/src/parsers/item.parser.ts:1)** - Item data parser

### Models

**[`backend/src/models/monster.model.ts`](backend/src/models/monster.model.ts:1)** - Monster database operations

**Methods:**
- `insert(monster)` - Insert monster with validation
- `search(query)` - Advanced search with filters
- `findById(id)` - Get monster by UUID
- `findByNameAndSource(name, source)` - Lookup by name
- `listSources()` - Get all sources
- `count()` - Total monster count

**[`backend/src/models/spell.model.ts`](backend/src/models/spell.model.ts:1)** - Spell database operations
**[`backend/src/models/item.model.ts`](backend/src/models/item.model.ts:1)** - Item database operations

### WebSocket System

**[`backend/src/socket/index.ts`](backend/src/socket/index.ts:1)** - Real-time event handlers

**Events:**
- `join:campaign` - Player joins campaign room
- `leave:campaign` - Player leaves campaign room
- `token:move` - Token position update (broadcast to campaign)
- `token:update` - Token property update (broadcast to campaign)
- `dice:roll` - Dice roll event (public/GM-only visibility)
- `chat:message` - Chat message broadcast
- `disconnect` - Client disconnection

**Room Structure:** `campaign:{campaignId}` - Socket.io rooms per campaign

### Scripts

**[`backend/src/scripts/import-5etools.ts`](backend/src/scripts/import-5etools.ts:1)** - 5etools data import

**Process:**
1. Read JSON files from `/5etools-src/data/`
2. Parse files using dedicated parsers
3. Validate data structures
4. Insert into PostgreSQL with upsert logic
5. Update full-text search vectors
6. Log import statistics

**Usage:** `npm run import:5etools`

### Middleware

**[`backend/src/middleware/auth.middleware.ts`](backend/src/middleware/auth.middleware.ts:1)** - JWT authentication
- Validates JWT tokens from Authorization header
- Attaches user data to request object
- Handles token expiration

**[`backend/src/middleware/error-handler.ts`](backend/src/middleware/error-handler.ts:1)** - Global error handler
- Catches all errors
- Formats error responses
- Logs errors with Winston
- Prevents error stack leaks in production

**[`backend/src/middleware/not-found.ts`](backend/src/middleware/not-found.ts:1)** - 404 handler

### Utilities

**[`backend/src/utils/logger.ts`](backend/src/utils/logger.ts:1)** - Winston logger configuration
- Console transport for development
- File transport for production
- Structured JSON logging
- Error level filtering

---

## Frontend Structure

### Directory Layout
```
frontend/
├── src/
│   ├── main.tsx              # Application entry point
│   ├── App.tsx               # Root component with routing
│   ├── index.css             # Global styles
│   ├── components/
│   │   ├── Game/             # Game-specific components
│   │   │   ├── ChatPanel.tsx
│   │   │   ├── ContentBrowser.tsx
│   │   │   ├── DiceRoller.tsx
│   │   │   ├── InitiativeTracker.tsx
│   │   │   └── index.ts
│   │   ├── UI/               # Reusable UI components
│   │   │   ├── Button.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Panel.tsx
│   │   │   ├── SearchInput.tsx
│   │   │   ├── Tabs.tsx
│   │   │   ├── LoadingSpinner.tsx
│   │   │   └── index.ts
│   │   └── VTT/              # VTT canvas components
│   │       ├── VTTLayout.tsx
│   │       ├── CanvasContainer.tsx
│   │       ├── ToolbarPanel.tsx
│   │       ├── SidebarPanel.tsx
│   │       ├── BottomPanel.tsx
│   │       ├── layers/
│   │       │   ├── BackgroundLayer.tsx
│   │       │   ├── EntityLayer.tsx
│   │       │   ├── UILayer.tsx
│   │       │   └── index.ts
│   │       └── index.ts
│   ├── pages/
│   │   ├── HomePage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── DashboardPage.tsx
│   │   └── GamePage.tsx
│   ├── stores/
│   │   ├── authStore.ts      # Authentication state
│   │   ├── gameStore.ts      # Game session state
│   │   └── uiStore.ts        # UI state management
│   ├── types/
│   │   └── vtt.types.ts      # VTT TypeScript types
│   ├── utils/
│   │   ├── cn.ts             # className utility
│   │   ├── lighting.ts       # Lighting calculations
│   │   └── particles.ts      # Particle effects
│   ├── styles/
│   │   ├── theme.ts          # Theme configuration
│   │   └── animations.css    # CSS animations
│   └── data/
│       ├── sampleMonsters.ts # Sample monster data
│       └── sampleSpells.ts   # Sample spell data
├── public/                   # Static assets
├── index.html               # HTML entry point
├── Dockerfile               # Production container
├── nginx.conf               # Nginx configuration
├── package.json             # Frontend dependencies
├── tsconfig.json            # TypeScript configuration
├── vite.config.ts           # Vite build configuration
├── tailwind.config.js       # Tailwind CSS configuration
└── postcss.config.js        # PostCSS configuration
```

### Entry Point

**[`frontend/src/main.tsx`](frontend/src/main.tsx:1)** - Application bootstrap
- React 18 root rendering
- React Router setup
- Global CSS imports

**[`frontend/src/App.tsx`](frontend/src/App.tsx:1)** - Root component with routing

**Routes:**
- `/` - GamePage (default VTT interface)
- `/home` - HomePage (landing page)
- `/login` - LoginPage (authentication)
- `/dashboard` - DashboardPage (campaign selection)
- `/game/:campaignId` - GamePage (active game session)

### Component Organization

#### VTT Components - [`frontend/src/components/VTT/`](frontend/src/components/VTT/)

**[`VTTLayout.tsx`](frontend/src/components/VTT/VTTLayout.tsx:1)** - Main VTT layout container

**Structure:**
```
┌─────────────────────────────────────┐
│         ToolbarPanel                │
├──────┬─────────────────────┬────────┤
│      │                     │        │
│ Left │   CanvasContainer   │ Right  │
│ Side │                     │ Side   │
│ bar  │   (Map/Tokens)      │ bar    │
│      │                     │        │
│      ├─────────────────────┤        │
│      │   BottomPanel       │        │
└──────┴─────────────────────┴────────┘
```

**Props:**
- `leftSidebarTabs` - Left sidebar content tabs
- `rightSidebarTabs` - Right sidebar content tabs
- `bottomPanelContent` - Bottom panel content
- `canvasChildren` - Canvas layer components
- `backgroundImage` - Map background image URL
- `showGrid` - Grid visibility toggle

**[`CanvasContainer.tsx`](frontend/src/components/VTT/CanvasContainer.tsx:1)** - Konva canvas wrapper
- Pan and zoom controls
- Grid rendering
- Layer management
- Background image loading

**[`ToolbarPanel.tsx`](frontend/src/components/VTT/ToolbarPanel.tsx:1)** - Tool selection bar
- Select tool (default)
- Move/pan tool
- Draw tool
- Measure tool
- Fog of war tool
- Ping tool

**[`SidebarPanel.tsx`](frontend/src/components/VTT/SidebarPanel.tsx:1)** - Collapsible sidebar
- Tab-based content organization
- Left or right positioning
- Resize handles
- Collapse/expand animation

**[`BottomPanel.tsx`](frontend/src/components/VTT/BottomPanel.tsx:1)** - Bottom panel container
- Fixed height
- Resizable
- Contains chat, dice roller, initiative tracker

**Canvas Layers:**
- **[`BackgroundLayer.tsx`](frontend/src/components/VTT/layers/BackgroundLayer.tsx:1)** - Map background and grid
- **[`EntityLayer.tsx`](frontend/src/components/VTT/layers/EntityLayer.tsx:1)** - Tokens, walls, lights
- **[`UILayer.tsx`](frontend/src/components/VTT/layers/UILayer.tsx:1)** - Drawings, measurements, pings

#### Game Components - [`frontend/src/components/Game/`](frontend/src/components/Game/)

**[`ContentBrowser.tsx`](frontend/src/components/Game/ContentBrowser.tsx:1)** - 5etools content browser
- Search functionality
- Filtering by type, source, level, etc.
- Detail view for monsters/spells/items
- Add to map/character features

**[`DiceRoller.tsx`](frontend/src/components/Game/DiceRoller.tsx:1)** - Interactive dice roller
- Multiple dice types (d4, d6, d8, d10, d12, d20, d100)
- Modifiers
- Roll history
- Animated results
- Public/private rolls

**[`ChatPanel.tsx`](frontend/src/components/Game/ChatPanel.tsx:1)** - Chat interface
- Real-time message sync
- Roll results display
- Whisper/private messages
- System notifications
- Character/player identification

**[`InitiativeTracker.tsx`](frontend/src/components/Game/InitiativeTracker.tsx:1)** - Combat tracker
- Turn order management
- HP tracking
- Condition markers
- Add/remove combatants
- Sort by initiative
- Current turn highlighting

#### UI Components - [`frontend/src/components/UI/`](frontend/src/components/UI/)

**Reusable Component Library:**
- **[`Button.tsx`](frontend/src/components/UI/Button.tsx:1)** - Styled button component
- **[`Modal.tsx`](frontend/src/components/UI/Modal.tsx:1)** - Modal dialog
- **[`Panel.tsx`](frontend/src/components/UI/Panel.tsx:1)** - Panel container
- **[`SearchInput.tsx`](frontend/src/components/UI/SearchInput.tsx:1)** - Search input with icon
- **[`Tabs.tsx`](frontend/src/components/UI/Tabs.tsx:1)** - Tab navigation
- **[`LoadingSpinner.tsx`](frontend/src/components/UI/LoadingSpinner.tsx:1)** - Loading indicator

**Design System:**
- Consistent theming via Tailwind
- Dark mode support
- Responsive sizing
- Accessible ARIA labels
- TypeScript props validation

### State Management

**[`frontend/src/stores/gameStore.ts`](frontend/src/stores/gameStore.ts:1)** - Game session state

**State:**
- `campaignId` - Current campaign ID
- `tokens` - Array of map tokens
- `selectedTokenId` - Currently selected token

**Actions:**
- `setCampaignId(id)` - Set active campaign
- `addToken(token)` - Add token to map
- `updateToken(id, updates)` - Update token properties
- `removeToken(id)` - Remove token from map
- `selectToken(id)` - Select token for editing

**[`frontend/src/stores/authStore.ts`](frontend/src/stores/authStore.ts:1)** - Authentication state
- User data
- JWT token
- Login/logout actions

**[`frontend/src/stores/uiStore.ts`](frontend/src/stores/uiStore.ts:1)** - UI state
- Active tool
- Panel visibility
- Theme settings
- Modal state

### TypeScript Types

**[`frontend/src/types/vtt.types.ts`](frontend/src/types/vtt.types.ts:1)** - VTT type definitions

**Core Types:**
- `Token` - Map token with position, size, stats
- `Map` - Map configuration with dimensions, grid
- `Wall` - Line-of-sight blocker
- `LightSource` - Dynamic lighting
- `FogData` - Fog of war state
- `DrawingShape` - User drawings
- `Measurement` - Distance measurement
- `Scene` - Complete scene data
- `Note` - Map notes/pins
- `WeatherEffect` - Weather effects
- `CameraState` - Viewport state
- `UIState` - UI configuration

### Sample Data

**[`frontend/src/data/sampleMonsters.ts`](frontend/src/data/sampleMonsters.ts:1)** - Sample D&D monsters
- Goblin (CR 1/4)
- Red Dragon (CR 17)
- Beholder (CR 13)

**[`frontend/src/data/sampleSpells.ts`](frontend/src/data/sampleSpells.ts:1)** - Sample D&D spells
- Fireball (Level 3)
- Magic Missile (Level 1)
- Cure Wounds (Level 1)
- Shield (Level 1)
- Counterspell (Level 3)

### Styling

**[`frontend/src/styles/theme.ts`](frontend/src/styles/theme.ts:1)** - Theme configuration
- Color palette
- Spacing scale
- Typography
- Dark mode colors

**[`frontend/tailwind.config.js`](frontend/tailwind.config.js:1)** - Tailwind configuration
- Custom colors
- Extended utilities
- Plugin configuration

**[`frontend/src/styles/animations.css`](frontend/src/styles/animations.css:1)** - CSS animations
- Dice roll animations
- Token movement
- Panel transitions
- Loading effects

### Utilities

**[`frontend/src/utils/cn.ts`](frontend/src/utils/cn.ts:1)** - className utility
- Merges Tailwind classes
- Handles conditional classes
- Uses clsx + tailwind-merge

**[`frontend/src/utils/lighting.ts`](frontend/src/utils/lighting.ts:1)** - Lighting calculations
- Ray casting for line-of-sight
- Shadow calculations
- Light radius computations

**[`frontend/src/utils/particles.ts`](frontend/src/utils/particles.ts:1)** - Particle effects
- Spell effects
- Weather particles
- Hit animations

---

## Data Flow

### 5etools Data Import Flow

```
5etools-src/data/          (JSON files)
        ↓
backend/src/scripts/import-5etools.ts
        ↓
backend/src/parsers/*.parser.ts  (Parse & validate)
        ↓
backend/src/models/*.model.ts    (Database operations)
        ↓
PostgreSQL content_* tables      (Stored with search vectors)
```

**Import Process:**
1. Script reads JSON files from `5etools-src/data/`
2. Parser normalizes data structures and extracts searchable text
3. Model validates and inserts with full-text search vectors
4. Database stores raw JSON + indexed fields

### API Request Flow

```
Frontend Component
        ↓
Axios HTTP Request → /api/content/monsters?cr=5
        ↓
backend/src/routes/content.routes.ts  (Route handler)
        ↓
backend/src/middleware/auth.middleware.ts  (Auth check)
        ↓
backend/src/models/monster.model.ts  (Database query)
        ↓
PostgreSQL → Query with indexes
        ↓
JSON Response ← Full monster data with raw_data field
        ↓
Frontend State (Zustand store)
        ↓
React Component Re-render
```

### Real-time Synchronization Flow

```
Player 1 moves token on canvas
        ↓
frontend/stores/gameStore.ts → updateToken()
        ↓
Socket.io emit('token:move', data)
        ↓
WebSocket connection → backend
        ↓
backend/src/socket/index.ts → token:move handler
        ↓
Broadcast to campaign:{campaignId} room
        ↓
All other clients receive 'token:move' event
        ↓
Update their local gameStore
        ↓
Canvas re-renders with new position
```

**Real-time Events:**
- Token movement and updates
- Dice rolls (public/private)
- Chat messages
- Initiative changes
- Map changes
- Fog of war updates

### Authentication Flow

```
User submits login form
        ↓
POST /api/auth/login
        ↓
backend/routes/auth.routes.ts
        ↓
Verify credentials (bcrypt)
        ↓
Generate JWT token
        ↓
Return { token, refreshToken, user }
        ↓
Frontend stores in authStore + localStorage
        ↓
Subsequent requests include Authorization: Bearer <token>
        ↓
auth.middleware.ts validates token
        ↓
Request proceeds with req.user populated
```

---

## Development Workflow

### Adding a New Feature

#### 1. Backend API Endpoint

**Example: Add equipment endpoint**

1. **Create types** in `backend/src/types/equipment.types.ts`
```typescript
export interface Equipment {
  id: string;
  name: string;
  type: string;
  // ... other fields
}
```

2. **Create model** in `backend/src/models/equipment.model.ts`
```typescript
export class EquipmentModel {
  async search(query: EquipmentSearchQuery) { }
  async findById(id: string) { }
}
```

3. **Create routes** in `backend/src/routes/equipment.routes.ts`
```typescript
router.get('/equipment', async (req, res) => {
  const result = await equipmentModel.search(req.query);
  res.json(result);
});
```

4. **Register route** in `backend/src/index.ts`
```typescript
import equipmentRoutes from './routes/equipment.routes';
app.use('/api/equipment', equipmentRoutes);
```

#### 2. Frontend Component

**Example: Add equipment browser component**

1. **Create component** in `frontend/src/components/Game/EquipmentBrowser.tsx`
```typescript
export function EquipmentBrowser() {
  // Component logic
}
```

2. **Create types** if needed in `frontend/src/types/equipment.types.ts`

3. **Add to store** if state management needed in `frontend/src/stores/equipmentStore.ts`

4. **Use in page** - Import and render in appropriate page component

#### 3. Data Parser (for 5etools integration)

**Example: Add background parser**

1. **Create types** in `backend/src/types/background.types.ts`
2. **Create parser** in `backend/src/parsers/background.parser.ts`
3. **Create model** in `backend/src/models/background.model.ts`
4. **Update schema** in `backend/src/db/schema.sql` - Add `content_backgrounds` table
5. **Update import script** in `backend/src/scripts/import-5etools.ts`

### File Naming Conventions

#### Backend Conventions

**Routes:** `{resource}.routes.ts`
- Example: `monster.routes.ts`, `auth.routes.ts`
- Located in `backend/src/routes/`

**Models:** `{resource}.model.ts`
- Example: `monster.model.ts`, `spell.model.ts`
- Located in `backend/src/models/`
- Export class: `{Resource}Model`

**Parsers:** `{resource}.parser.ts`
- Example: `monster.parser.ts`, `item.parser.ts`
- Located in `backend/src/parsers/`
- Export class: `{Resource}Parser`

**Types:** `{resource}.types.ts`
- Example: `monster.types.ts`, `spell.types.ts`
- Located in `backend/src/types/`

**Middleware:** `{purpose}.middleware.ts` or `{purpose}.ts`
- Example: `auth.middleware.ts`, `error-handler.ts`
- Located in `backend/src/middleware/`

#### Frontend Conventions

**Components:** `{ComponentName}.tsx` (PascalCase)
- Example: `DiceRoller.tsx`, `InitiativeTracker.tsx`
- Export: `export function DiceRoller() { }`

**Pages:** `{PageName}Page.tsx`
- Example: `GamePage.tsx`, `DashboardPage.tsx`
- Located in `frontend/src/pages/`

**Stores:** `{purpose}Store.ts`
- Example: `gameStore.ts`, `authStore.ts`
- Located in `frontend/src/stores/`
- Export hook: `export const useGameStore = create<GameState>(...)`

**Types:** `{domain}.types.ts`
- Example: `vtt.types.ts`
- Located in `frontend/src/types/`

**Utils:** `{purpose}.ts`
- Example: `cn.ts`, `lighting.ts`
- Located in `frontend/src/utils/`

**Index Files:** `index.ts`
- Re-export all components in a directory
- Makes imports cleaner: `import { Button, Modal } from '../components/UI'`

### Component Organization Rules

**Component Directory Structure:**
```
ComponentGroup/
├── ComponentA.tsx
├── ComponentB.tsx
├── SubGroup/
│   ├── SubComponent.tsx
│   └── index.ts
└── index.ts
```

**Index file exports all components:**
```typescript
export { ComponentA } from './ComponentA';
export { ComponentB } from './ComponentB';
export * from './SubGroup';
```

### Database Model Patterns

**Standard Model Methods:**
- `insert(entity)` - Insert new entity
- `update(id, updates)` - Update existing entity
- `delete(id)` - Delete entity
- `findById(id)` - Get by UUID
- `findByNameAndSource(name, source)` - Get by unique key
- `search(query)` - Advanced search
- `list()` - List all
- `count()` - Count total

### API Route Patterns

**RESTful Conventions:**
- `GET /api/{resource}` - List/search
- `GET /api/{resource}/:id` - Get by ID
- `POST /api/{resource}` - Create new
- `PUT /api/{resource}/:id` - Update
- `DELETE /api/{resource}/:id` - Delete

**Special Routes:**
- `GET /api/{resource}/by-{field}/:value` - Lookup by field
- `GET /api/{resource}/sources/list` - List sources
- `GET /api/{resource}/stats/count` - Get statistics

---

## Key Integrations

### 5etools Data Integration

**Source Location:** [`5etools-src/`](5etools-src/) directory

**Data Files:**
- `data/bestiary/` - Monster files (bestiary-*.json)
- `data/spells/` - Spell files (spells-*.json)
- `data/items/` - Item files (items-*.json, items-base.json, magicvariants.json)
- `data/classes.json` - Class data
- `data/races.json` - Race data
- `data/backgrounds.json` - Background data

**Integration Points:**
1. **Import Script:** [`backend/src/scripts/import-5etools.ts`](backend/src/scripts/import-5etools.ts:1)
2. **Parsers:** Transform 5etools JSON → TypeScript types
3. **Database:** Store normalized + raw data
4. **API:** Serve content with search/filtering
5. **Frontend:** Display formatted content

### WebSocket Event System

**Server:** [`backend/src/socket/index.ts`](backend/src/socket/index.ts:1)

**Room-based Communication:**
- Players join campaign-specific rooms: `campaign:{campaignId}`
- Events broadcast only to room members
- GM can send events to specific players

**Event Categories:**
1. **Token Events:** Movement, updates, deletion
2. **Dice Events:** Rolls with public/private visibility
3. **Chat Events:** Messages, whispers, system notifications
4. **Combat Events:** Initiative changes, turn progression
5. **Map Events:** Fog of war, lighting changes

**Client Integration:**
```typescript
// Frontend socket.io client
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000');
socket.emit('join:campaign', campaignId);
socket.on('token:move', (data) => {
  gameStore.updateToken(data.tokenId, data.position);
});
```

### Authentication System

**JWT-based Authentication:**
1. User logs in with credentials
2. Server verifies and returns JWT + refresh token
3. Frontend stores tokens in localStorage + Zustand
4. All API requests include `Authorization: Bearer {token}` header
5. Middleware validates token on protected routes
6. Refresh token used to get new access token when expired

**Protected Routes:**
- All `/api/content/*` routes require authentication
- Campaign/character routes check ownership
- WebSocket connections validate JWT on connection

### Database Interaction Patterns

**Connection Pool:** [`backend/src/db/connection.ts`](backend/src/db/connection.ts:1)
- PostgreSQL connection pool with 20 max connections
- Automatic reconnection
- Query timeout handling

**Query Patterns:**
```typescript
// Parameterized queries (prevents SQL injection)
const result = await pool.query(
  'SELECT * FROM content_monsters WHERE name = $1 AND source = $2',
  [name, source]
);

// Full-text search
const result = await pool.query(
  'SELECT * FROM content_spells WHERE search_vector @@ plainto_tsquery($1)',
  [searchQuery]
);

// JSONB queries
const result = await pool.query(
  "SELECT * FROM content_monsters WHERE raw_data->'legendary' = 'true'"
);
```

---

## Summary

This D&D VTT project is a full-stack TypeScript application with:

- **Backend:** Express + PostgreSQL + Redis + Socket.io
- **Frontend:** React + Vite + Zustand + Konva
- **Data:** Complete 5etools dataset integration
- **Real-time:** WebSocket synchronization for multiplayer
- **Architecture:** Modular, type-safe, scalable

**Key Strengths:**
- Full TypeScript throughout
- Comprehensive 5e content database
- Real-time multiplayer support
- Modular component architecture
- Docker deployment ready
- Extensive search and filtering

**Development Entry Points:**
- Backend: [`backend/src/index.ts`](backend/src/index.ts:1)
- Frontend: [`frontend/src/main.tsx`](frontend/src/main.tsx:1)
- Database: [`backend/src/db/schema.sql`](backend/src/db/schema.sql:1)
- VTT Layout: [`frontend/src/components/VTT/VTTLayout.tsx`](frontend/src/components/VTT/VTTLayout.tsx:1)

For quick start: `npm start` from project root.