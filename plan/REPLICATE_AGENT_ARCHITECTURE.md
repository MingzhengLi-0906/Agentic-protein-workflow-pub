# Replicating Agent Architecture for Another Domain

## Overview

This document provides a comprehensive guide for replicating the Lawless agent architecture to create a specialized AI agent for another domain (e.g., medical, finance, education, real estate, etc.).

## Core Architecture Components

### 1. **Domain Type System** (Replaces Case Types)

**Location**: `lib/domain-types/index.ts`

**Purpose**: Define domain-specific categories and their associated skills

**Structure**:
```typescript
export type DomainType = {
  id: string                    // e.g., 'medical-diagnosis', 'tax-preparation'
  name: string                  // Display name
  description: string           // What this domain type does
  category: string              // Domain category
  associatedSkills: string[]    // Skills to load for this type
  workflowTemplate?: Workflow   // Optional workflow steps
}

export const DOMAIN_TYPES: DomainType[] = [
  {
    id: 'medical-diagnosis',
    name: 'Medical Diagnosis Assistant',
    description: 'Assists with medical diagnosis and treatment planning',
    category: 'healthcare',
    associatedSkills: ['medical-skill'],
    workflowTemplate: {
      steps: [
        { id: 'gather-symptoms', ... },
        { id: 'analyze-history', ... },
        { id: 'generate-report', ... }
      ]
    }
  }
]
```

### 2. **Skills System**

**Location**: `lib/skills/index.ts` + `skills/` directory

**Purpose**: Domain-specific knowledge and tools

**Structure**:
```
skills/
├── medical-skill/
│   ├── SKILL.md              # Main documentation
│   ├── templates/             # Document templates
│   ├── forms/                 # PDF forms
│   └── references/           # Reference materials
└── tax-skill/
    ├── SKILL.md
    └── ...
```

**Registration** (`lib/skills/index.ts`):
```typescript
export const SKILLS: SkillConfig[] = [
  {
    id: 'medical-skill',
    name: 'Medical Diagnosis Assistant',
    description: 'Assists with medical diagnosis',
    category: 'healthcare',
  },
  {
    id: 'tax-skill',
    name: 'Tax Preparation Assistant',
    description: 'Helps with tax preparation',
    category: 'finance',
  }
]
```

### 3. **Skill Storage** (Supabase Integration)

**Location**: `lib/services/skill-storage.ts`

**Purpose**: Download skills from Supabase Storage at runtime (Vercel-compatible)

**Key Functions**:
- `downloadSkillFromStorage(skillFolder, targetDir)` - Downloads skill from Supabase
- Works with `/tmp` directory for serverless compatibility

**Storage Structure**:
```
Supabase Storage Bucket: skill-templates/
├── medical-skill/
│   ├── SKILL.md
│   └── ...
└── tax-skill/
    └── ...
```

### 4. **Domain Tools** (AI Tools for Domain Operations)

**Location**: `lib/tools/domain-tools.ts`

**Purpose**: Create AI-callable tools specific to your domain

**Example**:
```typescript
export function createSelectDomainTypeTool(chatId: string, userId: string) {
  return tool({
    description: 'Select a domain type for this session',
    parameters: z.object({
      domainTypeId: z.string().describe('Domain type ID')
    }),
    execute: async ({ domainTypeId }) => {
      // Store domain type selection
      await setChatDomainType(chatId, domainTypeId)
      
      // Initialize domain-specific skills
      await initializeDomainSkills(userId, chatId, domainTypeId)
      
      return { success: true, domainTypeId }
    }
  })
}

export function createDomainSpecificTool(userId: string, chatId: string) {
  return tool({
    description: 'Perform domain-specific operation',
    parameters: z.object({
      // Domain-specific parameters
    }),
    execute: async ({ ... }) => {
      // Domain-specific logic
    }
  })
}
```

### 5. **Chat API Integration**

**Location**: `app/api/chat/route.ts`

**Purpose**: Main chat endpoint that integrates domain tools

**Key Integration Points**:
```typescript
// 1. Build domain-specific tools
const effectiveTools = {
  ...baseTools,
  selectDomainType: createSelectDomainTypeTool(chatId, userId),
  domainSpecificTool: createDomainSpecificTool(userId, chatId),
  // ... other domain tools
}

// 2. Load domain-specific skills if domain type is selected
const domainType = await getChatDomainType(chatId)
if (domainType) {
  const skills = getSkillsForDomainType(domainType)
  // Skills are already downloaded via initializeDomainSkills
}

// 3. Stream response with domain tools
const result = streamText({
  model: effectiveModel,
  system: effectiveSystemPrompt,
  messages: processedMessages,
  tools: effectiveTools,  // Includes domain tools
  // ...
})
```

### 6. **Database Schema**

**Location**: `sql/` directory

**Required Tables**:
```sql
-- Add domain_type column to chats table
ALTER TABLE chats ADD COLUMN domain_type VARCHAR(100);

-- Create index for performance
CREATE INDEX idx_chats_domain_type ON chats(domain_type);
```

**Service Layer** (`lib/services/domain-type-service.ts`):
```typescript
export async function getChatDomainType(chatId: string): Promise<string | null> {
  // Query chats table for domain_type
}

export async function setChatDomainType(chatId: string, domainTypeId: string): Promise<void> {
  // Update chats table with domain_type
}
```

## Step-by-Step Implementation Guide

### Phase 1: Setup Domain Types

1. **Create Domain Types Registry**
   ```bash
   # Create file: lib/domain-types/index.ts
   ```
   - Define your domain types (e.g., medical, finance, education)
   - Map each type to associated skills
   - Add workflow templates if needed

2. **Update Database Schema**
   ```bash
   # Create migration: sql/add_domain_type_column.sql
   ```
   - Add `domain_type` column to `chats` table
   - Create service functions to get/set domain type

### Phase 2: Create Domain Skills

1. **Create Skill Folders**
   ```bash
   mkdir -p skills/medical-skill
   mkdir -p skills/tax-skill
   ```

2. **Add Skill Documentation**
   ```bash
   # Create skills/medical-skill/SKILL.md
   # Document what the skill does, how to use it, examples
   ```

3. **Register Skills**
   ```typescript
   // In lib/skills/index.ts
   export const SKILLS: SkillConfig[] = [
     {
       id: 'medical-skill',
       name: 'Medical Assistant',
       description: '...',
       category: 'healthcare',
     }
   ]
   ```

4. **Upload to Supabase Storage**
   ```bash
   # Run upload script
   node scripts/upload-skills-to-supabase.mjs
   ```

### Phase 3: Build Domain Tools

1. **Create Domain Tools File**
   ```bash
   # Create: lib/tools/domain-tools.ts
   ```

2. **Implement Core Tools**:
   - `listDomainType` - List available domain types
   - `selectDomainType` - Select domain type for chat
   - Domain-specific tools (e.g., `analyzeMedicalRecord`, `calculateTax`)

3. **Register Tools**
   ```typescript
   // In lib/tools/index.ts
   export const tools = {
     // ... existing tools
     ...createDomainTools(chatId, userId)
   }
   ```

### Phase 4: Integrate with Chat API

1. **Update Chat Route**
   ```typescript
   // In app/api/chat/route.ts
   
   // Add domain tools
   const effectiveTools = {
     ...tools,
     ...createDomainTools(chatId, userId)
   }
   
   // Load domain skills if domain type selected
   const domainType = await getChatDomainType(chatId)
   if (domainType) {
     // Skills are loaded via selectDomainType tool
   }
   ```

2. **Update System Prompt** (optional)
   ```typescript
   // Add domain-specific instructions to system prompt
   const domainPrompt = domainType 
     ? `You are a specialized ${domainType} assistant...`
     : ''
   ```

### Phase 5: Frontend Integration

1. **Create Domain Type Selector Component**
   ```tsx
   // app/components/domain/domain-type-selector.tsx
   export function DomainTypeSelector() {
     // UI to select domain type
   }
   ```

2. **Update Chat Interface**
   ```tsx
   // Show domain type selector in chat UI
   // Display active domain type
   // Show domain-specific actions
   ```

## Key Patterns and Practices

### 1. **Serverless-Compatible Storage**

**Pattern**: Store skills in Supabase Storage, download to `/tmp` at runtime

**Why**: Vercel serverless functions don't have persistent file system

**Implementation**:
```typescript
// Download from Supabase Storage
await downloadSkillFromStorage('medical-skill', '/tmp/skills/medical-skill')
```

### 2. **Dynamic Skill Loading**

**Pattern**: Load skills only when domain type is selected

**Why**: Reduces memory usage and startup time

**Implementation**:
```typescript
// When domain type selected
await initializeDomainSkills(userId, chatId, domainTypeId)
// Skills downloaded to /tmp/lawless-canvas/{userId}/{chatId}/skills/
```

### 3. **Tool-Based Architecture**

**Pattern**: All domain operations are AI-callable tools

**Why**: Enables AI to autonomously use domain capabilities

**Implementation**:
```typescript
// AI can call tools like:
// - selectDomainType('medical-diagnosis')
// - analyzeMedicalRecord({ patientId: '...' })
// - generateMedicalReport({ findings: [...] })
```

### 4. **Workflow Templates**

**Pattern**: Define structured workflows for each domain type

**Why**: Guides AI through complex multi-step processes

**Implementation**:
```typescript
domainType.workflowTemplate = {
  steps: [
    { id: 'step-1', content: '...', status: 'pending' },
    { id: 'step-2', content: '...', status: 'pending' }
  ]
}
```

### 5. **File Operations Integration**

**Pattern**: Use file operation tools to read/write domain files

**Why**: AI can access skill documentation and templates

**Implementation**:
```typescript
// AI can read skill files
viewFile('skills/medical-skill/SKILL.md')
writeFile('outputs/diagnosis-report.md', content)
```

## File Structure Template

```
your-domain-agent/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts          # Main chat endpoint
│   └── components/
│       └── domain/                # Domain-specific UI components
├── lib/
│   ├── domain-types/
│   │   └── index.ts              # Domain type registry
│   ├── skills/
│   │   └── index.ts              # Skill registry
│   ├── tools/
│   │   └── domain-tools.ts      # Domain-specific AI tools
│   └── services/
│       ├── domain-type-service.ts    # Database operations
│       ├── skill-storage.ts          # Supabase storage integration
│       └── skill-initialization.ts   # Skill loading logic
├── skills/
│   ├── medical-skill/
│   │   ├── SKILL.md
│   │   ├── templates/
│   │   └── forms/
│   └── tax-skill/
│       └── ...
├── sql/
│   └── add_domain_type_column.sql    # Database migration
└── scripts/
    └── upload-skills-to-supabase.mjs  # Skill upload script
```

## Domain-Specific Customization Points

### 1. **Domain Types** (`lib/domain-types/index.ts`)
- Define your domain categories
- Map to skills
- Add workflow templates

### 2. **Skills** (`skills/` directory)
- Domain knowledge documentation
- Templates and forms
- Reference materials

### 3. **Tools** (`lib/tools/domain-tools.ts`)
- Domain-specific operations
- Data processing functions
- Report generation

### 4. **System Prompts** (`lib/config.ts`)
- Domain-specific instructions
- Safety guidelines
- Output formatting

### 5. **UI Components** (`app/components/domain/`)
- Domain type selector
- Domain-specific forms
- Result displays

## Example: Medical Diagnosis Agent

### Domain Types
```typescript
{
  id: 'medical-diagnosis',
  name: 'Medical Diagnosis Assistant',
  category: 'healthcare',
  associatedSkills: ['medical-skill'],
  workflowTemplate: {
    steps: [
      { id: 'gather-symptoms', content: 'Collect patient symptoms' },
      { id: 'analyze-history', content: 'Review medical history' },
      { id: 'generate-report', content: 'Create diagnosis report' }
    ]
  }
}
```

### Skills
```
skills/medical-skill/
├── SKILL.md                    # Medical diagnosis guidelines
├── templates/
│   └── diagnosis-report.md     # Report template
└── references/
    └── icd-10-codes.md         # ICD-10 reference
```

### Tools
```typescript
createAnalyzeSymptomsTool(userId, chatId)
createGenerateDiagnosisTool(userId, chatId)
createMedicalReportTool(userId, chatId)
```

## Testing Checklist

- [ ] Domain types can be listed via AI tool
- [ ] Domain type can be selected and stored in database
- [ ] Skills download from Supabase Storage correctly
- [ ] Domain tools are available in chat
- [ ] AI can use domain tools autonomously
- [ ] Workflow templates load correctly
- [ ] File operations work with skill files
- [ ] Frontend displays domain type selector
- [ ] Domain-specific UI components render

## Deployment Considerations

1. **Supabase Storage**: Ensure `skill-templates` bucket exists
2. **Environment Variables**: Set Supabase credentials
3. **Vercel Configuration**: Ensure `/tmp` directory is writable
4. **Database Migrations**: Run domain type column migration
5. **Skill Upload**: Upload skills to Supabase before deployment

## Next Steps

1. Choose your domain (medical, finance, education, etc.)
2. Define domain types and their workflows
3. Create skill documentation and templates
4. Build domain-specific tools
5. Integrate with chat API
6. Test end-to-end flow
7. Deploy to production

## Resources

- **Vercel AI SDK**: https://sdk.vercel.ai/docs
- **Supabase Storage**: https://supabase.com/docs/guides/storage
- **Anthropic Skills API**: https://docs.anthropic.com/en/api/skills

