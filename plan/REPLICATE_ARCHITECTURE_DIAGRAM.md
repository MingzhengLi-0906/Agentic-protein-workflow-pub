# Agent Architecture Diagram

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                 │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Chat Interface                                          │   │
│  │  - Domain Type Selector                                  │   │
│  │  - Message Input                                         │   │
│  │  - Tool Results Display                                  │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP POST /api/chat
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    CHAT API ROUTE                               │
│                  (app/api/chat/route.ts)                        │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐   │
│  │  1. Validate Request                                    │   │
│  │  2. Get Domain Type (if selected)                      │   │
│  │  3. Build Tools (including domain tools)               │   │
│  │  4. Stream Response via Vercel AI SDK                 │   │
│  └────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Uses
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    VERCEL AI SDK                                │
│                    (streamText)                                 │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐   │
│  │  - Multi-provider support (Anthropic, OpenAI, etc.)    │   │
│  │  - Tool calling                                        │   │
│  │  - Streaming responses                                 │   │
│  └────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Calls
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DOMAIN TOOLS                                 │
│              (lib/tools/domain-tools.ts)                        │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │
│  │ selectDomain │  │ listDomain   │  │ domain       │        │
│  │ Type         │  │ Types        │  │ Specific     │        │
│  └──────────────┘  └──────────────┘  └──────────────┘        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Uses
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DOMAIN SERVICES                              │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐   │
│  │  Domain Type Service                                    │   │
│  │  - getChatDomainType(chatId)                           │   │
│  │  - setChatDomainType(chatId, domainTypeId)             │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐   │
│  │  Skill Initialization Service                          │   │
│  │  - initializeDomainSkills(userId, chatId, domainType)  │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐   │
│  │  Skill Storage Service                                  │   │
│  │  - downloadSkillFromStorage(skillFolder, targetDir)    │   │
│  └────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Downloads from
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  SUPABASE STORAGE                               │
│                                                                 │
│  Bucket: skill-templates/                                       │
│  ├── medical-skill/                                             │
│  │   ├── SKILL.md                                              │
│  │   ├── templates/                                            │
│  │   └── forms/                                                 │
│  ├── tax-skill/                                                 │
│  │   └── ...                                                    │
│  └── your-skill/                                                │
│      └── ...                                                    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Stores to
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  VERCEL /tmp DIRECTORY                          │
│                  (Runtime Storage)                              │
│                                                                 │
│  /tmp/lawless-canvas/                                          │
│  └── {userId}/                                                  │
│      └── {chatId}/                                              │
│          └── skills/                                             │
│              ├── medical-skill/                                 │
│              │   └── (downloaded files)                        │
│              └── tax-skill/                                     │
│                  └── (downloaded files)                        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Reads via
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  FILE OPERATION TOOLS                           │
│              (lib/tools/file-operations.ts)                     │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │
│  │ viewFile     │  │ writeFile    │  │ readFile     │        │
│  └──────────────┘  └──────────────┘  └──────────────┘        │
│                                                                 │
│  AI can read skill documentation and templates                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Queries
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SUPABASE DATABASE                           │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐   │
│  │  chats table                                            │   │
│  │  - id                                                   │   │
│  │  - user_id                                             │   │
│  │  - domain_type  ← NEW COLUMN                           │   │
│  │  - title                                                │   │
│  │  - created_at                                          │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐   │
│  │  messages table                                        │   │
│  │  - id                                                   │   │
│  │  - chat_id                                             │   │
│  │  - role                                                │   │
│  │  - content                                             │   │
│  │  - parts (JSONB with tool calls)                       │   │
│  └────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow: Domain Type Selection

```
┌──────────┐
│   User   │
│  "I need │
│  medical │
│  help"   │
└────┬─────┘
     │
     ▼
┌─────────────────────────────────────┐
│  Chat API receives message          │
│  - chatId: "chat_123"               │
│  - userId: "user_456"               │
│  - messages: [...]                  │
└────┬────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────┐
│  AI processes message                │
│  - Recognizes medical intent        │
│  - Calls listDomainType tool        │
└────┬────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────┐
│  AI calls selectDomainType tool     │
│  - domainTypeId: "medical-diagnosis"│
└────┬────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────┐
│  Tool executes:                     │
│  1. setChatDomainType(chatId, type) │
│     → Updates chats.domain_type     │
│  2. initializeDomainSkills(...)     │
│     → Downloads skills from         │
│        Supabase Storage             │
└────┬────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────┐
│  Skills downloaded to:              │
│  /tmp/lawless-canvas/               │
│    user_456/chat_123/skills/        │
│      medical-skill/                 │
│        ├── SKILL.md                 │
│        ├── templates/               │
│        └── forms/                   │
└────┬────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────┐
│  AI can now:                        │
│  - Read skill files                 │
│  - Use domain-specific tools        │
│  - Generate domain outputs          │
└─────────────────────────────────────┘
```

## Component Relationships

```
┌─────────────────────────────────────────────────────────────┐
│                    DOMAIN TYPE SYSTEM                        │
│                                                              │
│  lib/domain-types/index.ts                                   │
│  ├── DOMAIN_TYPES[]                                          │
│  ├── getDomainTypeById()                                     │
│  └── getSkillsForDomainType()                                │
│                                                              │
│  Maps: domain type → skills                                  │
└─────────────────────────────────────────────────────────────┘
                    │
                    │ References
                    ▼
┌─────────────────────────────────────────────────────────────┐
│                      SKILLS SYSTEM                           │
│                                                              │
│  lib/skills/index.ts                                         │
│  ├── SKILLS[]                                                │
│  └── getSkill()                                              │
│                                                              │
│  skills/                                                     │
│  ├── medical-skill/                                         │
│  └── tax-skill/                                             │
│                                                              │
│  Supabase Storage: skill-templates/                         │
└─────────────────────────────────────────────────────────────┘
                    │
                    │ Downloads
                    ▼
┌─────────────────────────────────────────────────────────────┐
│                    TOOLS SYSTEM                              │
│                                                              │
│  lib/tools/domain-tools.ts                                   │
│  ├── createSelectDomainTypeTool()                           │
│  ├── createListDomainTypeTool()                             │
│  └── createDomainSpecificTool()                             │
│                                                              │
│  Registered in: lib/tools/index.ts                          │
│  Used in: app/api/chat/route.ts                             │
└─────────────────────────────────────────────────────────────┘
                    │
                    │ Calls
                    ▼
┌─────────────────────────────────────────────────────────────┐
│                    SERVICES LAYER                            │
│                                                              │
│  lib/services/                                                │
│  ├── domain-type-service.ts                                  │
│  │   ├── getChatDomainType()                                │
│  │   └── setChatDomainType()                                │
│  ├── skill-initialization.ts                                │
│  │   └── initializeDomainSkills()                           │
│  └── skill-storage.ts                                        │
│      └── downloadSkillFromStorage()                          │
└─────────────────────────────────────────────────────────────┘
```

## Skill Loading Process

```
┌─────────────────────────────────────────────────────────────┐
│  Step 1: User selects domain type                          │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  AI calls: selectDomainType('medical-diagnosis')     │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 2: Tool stores domain type                           │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  UPDATE chats                                        │  │
│  │  SET domain_type = 'medical-diagnosis'               │  │
│  │  WHERE id = 'chat_123'                               │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                    │
                    ▼
┌────────────────────────────────────────────────────────────┐
│  Step 3: Get associated skills                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  getSkillsForDomainType('medical-diagnosis')          │ │
│  │  → Returns: ['medical-skill']                        │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 4: Download from Supabase Storage                     │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  downloadSkillFromStorage(                            │  │
│  │    'medical-skill',                                   │  │
│  │    '/tmp/.../skills/medical-skill'                   │  │
│  │  )                                                    │  │
│  │                                                       │  │
│  │  Downloads all files from:                            │  │
│  │  skill-templates/medical-skill/                       │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 5: Files available locally                          │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  /tmp/lawless-canvas/user_456/chat_123/skills/       │  │
│  │    medical-skill/                                    │  │
│  │      ├── SKILL.md                                     │  │
│  │      ├── templates/diagnosis-report.md               │  │
│  │      └── forms/patient-intake.pdf                    │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│  Step 6: AI can access files                               │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  AI calls: viewFile('skills/medical-skill/SKILL.md') │  │
│  │  → Reads documentation                               │  │
│  │                                                       │  │
│  │  AI calls: writeFile('outputs/report.md', content)   │  │
│  │  → Generates domain output                           │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Key Design Patterns

### 1. **Separation of Concerns**
```
Domain Types  →  Define what domains exist
Skills        →  Provide domain knowledge
Tools         →  Enable domain operations
Services      →  Handle data operations
```

### 2. **Serverless Compatibility**
```
Supabase Storage  →  Persistent storage (skills)
/tmp directory    →  Runtime storage (downloaded files)
No local files   →  Everything downloaded at runtime
```

### 3. **Dynamic Loading**
```
Domain Type Selected  →  Skills Loaded  →  Tools Available
```

### 4. **Tool-Based Architecture**
```
AI → Tools → Services → Database/Storage
```

## Environment Setup

```
┌─────────────────────────────────────────────────────────────┐
│                    ENVIRONMENT VARIABLES                     │
│                                                              │
│  NEXT_PUBLIC_SUPABASE_URL=...                               │
│  SUPABASE_SERVICE_ROLE=...                                   │
│  ANTHROPIC_API_KEY=... (optional)                           │
│  OPENAI_API_KEY=... (optional)                              │
└─────────────────────────────────────────────────────────────┘
                    │
                    │ Used by
                    ▼
┌─────────────────────────────────────────────────────────────┐
│                    SERVICES                                  │
│                                                              │
│  Skill Storage Service                                       │
│  - Downloads from Supabase Storage                           │
│                                                              │
│  Domain Type Service                                         │
│  - Queries Supabase Database                                 │
└─────────────────────────────────────────────────────────────┘
```

