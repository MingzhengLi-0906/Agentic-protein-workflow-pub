# Build Plan: Gene Re-annotation AI Agent
## Vercel AI SDK V6 + Next.js + Supabase

**Focus**: ONE Domain (Gene Re-annotation), ONE Task (Update gene annotations for guanidine metabolism)

---

## 🎯 What We're Building

Based on your architecture plans, we're building:

**Domain**: Gene Re-annotation for Cyanobacteria (Synechocystis sp. PCC 6803)
**Primary Task**: Update legacy gene annotations using literature mining
**Example**: Update `sll1077` from "Agmatinase (SpeB)" → "Guanidinase (GdmH)"

---

## 📦 Tech Stack

- **Frontend**: Next.js 14+ (App Router)
- **AI SDK**: Vercel AI SDK V6 (`ai` package)
- **LLM**: Anthropic Claude Sonnet 3.5
- **Database**: Supabase (PostgreSQL)
- **Storage**: Supabase Storage (for skills)
- **Deployment**: Vercel
- **Validation**: Zod

---

## 🏗️ Project Structure

```
gene-annotation-agent/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts           # Main chat API endpoint
│   ├── page.tsx                   # Chat UI
│   └── layout.tsx
├── lib/
│   ├── domain-types/
│   │   └── index.ts               # Domain registry
│   ├── skills/
│   │   └── index.ts               # Skill registry
│   ├── tools/
│   │   ├── index.ts               # Tool registry
│   │   ├── domain-tools.ts        # Domain selection tools
│   │   ├── pubmed-tools.ts        # PubMed search
│   │   └── gene-tools.ts          # Gene annotation tools
│   └── services/
│       ├── supabase.ts            # Supabase client
│       ├── domain-service.ts      # Domain operations
│       └── skill-storage.ts       # Skill download/upload
├── skills/
│   └── gene-annotation-skill/
│       ├── SKILL.md               # Skill documentation
│       └── templates/
│           └── annotation-report.md
└── scripts/
    └── upload-skills.mjs          # Upload skills to Supabase
```

---

## 📋 Phase 1: Project Setup

### 1.1 Create Next.js Project

```bash
npx create-next-app@latest gene-annotation-agent --typescript --app --tailwind
cd gene-annotation-agent
```

### 1.2 Install Dependencies

```bash
# Core AI SDK
npm install ai @ai-sdk/anthropic zod

# Supabase
npm install @supabase/supabase-js

# Optional: UI components
npm install @radix-ui/react-icons lucide-react
```

### 1.3 Environment Variables

Create `.env.local`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# AI Provider
ANTHROPIC_API_KEY=your_anthropic_key

# NCBI (for PubMed)
NCBI_EMAIL=your_email@example.com
NCBI_API_KEY=your_ncbi_api_key
```

---

## 📋 Phase 2: Supabase Setup

### 2.1 Database Schema

Run in Supabase SQL Editor:

```sql
-- Users table (or use Supabase Auth)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Chats table
CREATE TABLE chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(500),
  domain_type VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Messages table
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID REFERENCES chats(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL,
  content TEXT,
  tool_invocations JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Gene annotations table (domain-specific)
CREATE TABLE gene_annotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID REFERENCES chats(id) ON DELETE CASCADE,
  gene_name VARCHAR(100) NOT NULL,
  organism VARCHAR(255),
  old_annotation TEXT,
  new_annotation TEXT,
  confidence_score DECIMAL(3,2),
  source_papers JSONB,
  evidence JSONB,
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_chats_user_id ON chats(user_id);
CREATE INDEX idx_chats_domain_type ON chats(domain_type);
CREATE INDEX idx_messages_chat_id ON messages(chat_id);
CREATE INDEX idx_gene_annotations_chat_id ON gene_annotations(chat_id);
```

### 2.2 Storage Bucket

1. Go to Supabase Storage
2. Create bucket: `skill-templates`
3. Set public access: **No** (use authenticated access)

---

## 📋 Phase 3: Domain Types & Skills

### 3.1 Domain Type Registry

**File**: `lib/domain-types/index.ts`

```typescript
export type DomainType = {
  id: string
  name: string
  description: string
  category: string
  associatedSkills: string[]
}

export const DOMAIN_TYPES: DomainType[] = [
  {
    id: 'gene-reannotation',
    name: 'Gene Re-annotation Assistant',
    description: 'Updates legacy gene annotations for cyanobacteria using literature mining and comparative genomics',
    category: 'genomics',
    associatedSkills: ['gene-annotation-skill']
  }
]

export function getDomainTypeById(id: string): DomainType | undefined {
  return DOMAIN_TYPES.find(dt => dt.id === id)
}

export function getSkillsForDomainType(domainTypeId: string): string[] {
  return getDomainTypeById(domainTypeId)?.associatedSkills ?? []
}
```

### 3.2 Skills Registry

**File**: `lib/skills/index.ts`

```typescript
export type SkillConfig = {
  id: string
  name: string
  description: string
  category: string
}

export const SKILLS: SkillConfig[] = [
  {
    id: 'gene-annotation-skill',
    name: 'Gene Annotation Specialist',
    description: 'Expert in gene function annotation, literature mining, and comparative genomics for cyanobacteria',
    category: 'genomics'
  }
]
```

### 3.3 Skill Documentation

**File**: `skills/gene-annotation-skill/SKILL.md`

```markdown
# Gene Annotation Specialist

You are an expert in cyanobacteria genomics, specifically for Synechocystis sp. PCC 6803.

## Your Expertise

- Gene function annotation
- Literature mining (PubMed)
- Comparative genomics
- Metabolic pathway analysis
- Identifying annotation errors

## Workflow

### 1. Gene Identification
When user mentions a gene (e.g., "sll1077"):
- Note the locus ID
- Ask for organism if not specified (default: Synechocystis PCC 6803)

### 2. Literature Search
Use `pubmedSearch` tool with:
- Gene name + function keywords
- Gene name + organism
- Look for recent papers (last 5 years preferred)

### 3. Evidence Analysis
Compare findings:
- Old annotation vs. new evidence
- Number of supporting papers
- Experimental validation vs. computational prediction
- Conservation across organisms

### 4. Confidence Scoring
- **0.9-1.0**: Strong experimental evidence, 3+ papers
- **0.7-0.9**: Good evidence, 2 papers, some experimental
- **0.5-0.7**: Moderate evidence, conflicting data
- **<0.5**: Weak evidence, needs more research

### 5. Save Annotation
Use `saveAnnotation` tool with complete data

## Example Case

**Gene**: sll1077
**Organism**: Synechocystis sp. PCC 6803
**Old**: Agmatinase (SpeB)
**New**: Guanidinase (guanidine amidinohydrolase)
**Confidence**: 0.91

**Evidence**:
- Experimental validation in cyanobacteria
- Conserved in Bacillus, Streptococcus
- Catalyzes guanidine → urea + ammonia
- Part of guanidine metabolism pathway

**Papers**: PMID:12345678, PMID:87654321

## Best Practices

1. Always cite ≥2 papers
2. Prioritize experimental > computational
3. Note conflicting evidence
4. Be conservative in confidence scores
5. Explain rationale clearly
```

---

## 📋 Phase 4: Tools Implementation

### 4.1 PubMed Search Tool

**File**: `lib/tools/pubmed-tools.ts`

```typescript
import { tool } from 'ai'
import { z } from 'zod'

export function createPubMedSearchTool() {
  return tool({
    description: 'Search PubMed for scientific literature about genes and proteins. Returns paper titles, authors, and PMIDs.',
    parameters: z.object({
      query: z.string().describe('Search query (e.g., "sll1077 guanidine metabolism")'),
      maxResults: z.number().optional().default(10).describe('Max results (default 10)')
    }),
    execute: async ({ query, maxResults }) => {
      try {
        // ESearch: Get PMIDs
        const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(query)}&retmax=${maxResults}&retmode=json`

        const searchRes = await fetch(searchUrl)
        const searchData = await searchRes.json()

        const pmids = searchData.esearchresult?.idlist || []

        if (pmids.length === 0) {
          return { success: false, message: 'No papers found', papers: [] }
        }

        // ESummary: Get paper details
        const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${pmids.join(',')}&retmode=json`

        const summaryRes = await fetch(summaryUrl)
        const summaryData = await summaryRes.json()

        const papers = pmids.map((pmid: string) => {
          const doc = summaryData.result?.[pmid]
          return {
            pmid,
            title: doc?.title || '',
            authors: doc?.authors?.slice(0, 3).map((a: any) => a.name).join(', ') || '',
            journal: doc?.fulljournalname || doc?.source || '',
            year: doc?.pubdate?.split(' ')[0] || ''
          }
        })

        return { success: true, count: papers.length, papers }
      } catch (error) {
        return { success: false, message: `Error: ${error}`, papers: [] }
      }
    }
  })
}
```

### 4.2 Gene Annotation Tools

**File**: `lib/tools/gene-tools.ts`

```typescript
import { tool } from 'ai'
import { z } from 'zod'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export function createSaveAnnotationTool(chatId: string) {
  return tool({
    description: 'Save a gene annotation proposal to the database with evidence and confidence score',
    parameters: z.object({
      gene_name: z.string().describe('Gene locus ID (e.g., sll1077)'),
      organism: z.string().describe('Organism name'),
      old_annotation: z.string().describe('Current/legacy annotation'),
      new_annotation: z.string().describe('Proposed new annotation'),
      confidence_score: z.number().min(0).max(1).describe('Confidence 0-1'),
      source_papers: z.array(z.string()).describe('Array of PMIDs'),
      evidence: z.object({
        experimental: z.boolean().describe('Has experimental validation?'),
        conserved_in: z.array(z.string()).optional().describe('Organisms with homologs'),
        notes: z.string().optional()
      }),
      report: z.string().describe('Detailed summary')
    }),
    execute: async (params) => {
      try {
        const { data, error } = await supabase
          .from('gene_annotations')
          .insert({
            chat_id: chatId,
            ...params
          })
          .select()
          .single()

        if (error) throw error

        return {
          success: true,
          message: 'Annotation saved successfully',
          id: data.id
        }
      } catch (error) {
        return { success: false, message: `Error: ${error}` }
      }
    }
  })
}

export function createListAnnotationsTool(chatId: string) {
  return tool({
    description: 'List all gene annotations saved in this chat session',
    parameters: z.object({}),
    execute: async () => {
      try {
        const { data, error } = await supabase
          .from('gene_annotations')
          .select('*')
          .eq('chat_id', chatId)
          .order('created_at', { ascending: false })

        if (error) throw error

        return { success: true, count: data.length, annotations: data }
      } catch (error) {
        return { success: false, message: `Error: ${error}`, annotations: [] }
      }
    }
  })
}
```

### 4.3 Domain Selection Tools

**File**: `lib/tools/domain-tools.ts`

```typescript
import { tool } from 'ai'
import { z } from 'zod'
import { DOMAIN_TYPES } from '@/lib/domain-types'
import { createClient } from '@supabase/supabase-js'
import { downloadSkillFromStorage } from '@/lib/services/skill-storage'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export function createSelectDomainTypeTool(chatId: string, userId: string) {
  return tool({
    description: 'Select a domain type for this chat session. This will load the appropriate skills and tools.',
    parameters: z.object({
      domainTypeId: z.string().describe('Domain type ID (e.g., "gene-reannotation")')
    }),
    execute: async ({ domainTypeId }) => {
      try {
        // Update chat
        const { error } = await supabase
          .from('chats')
          .update({ domain_type: domainTypeId })
          .eq('id', chatId)

        if (error) throw error

        // Download skills
        const domainType = DOMAIN_TYPES.find(dt => dt.id === domainTypeId)
        if (!domainType) {
          return { success: false, message: 'Domain type not found' }
        }

        const skillsDir = `/tmp/gene-agent/${userId}/${chatId}/skills`

        for (const skillId of domainType.associatedSkills) {
          await downloadSkillFromStorage(skillId, `${skillsDir}/${skillId}`)
        }

        return {
          success: true,
          message: `Domain '${domainType.name}' selected`,
          skills_loaded: domainType.associatedSkills
        }
      } catch (error) {
        return { success: false, message: `Error: ${error}` }
      }
    }
  })
}
```

### 4.4 Tool Registry

**File**: `lib/tools/index.ts`

```typescript
import { createPubMedSearchTool } from './pubmed-tools'
import { createSaveAnnotationTool, createListAnnotationsTool } from './gene-tools'
import { createSelectDomainTypeTool } from './domain-tools'

export function createTools(chatId: string, userId: string) {
  return {
    selectDomainType: createSelectDomainTypeTool(chatId, userId),
    pubmedSearch: createPubMedSearchTool(),
    saveAnnotation: createSaveAnnotationTool(chatId),
    listAnnotations: createListAnnotationsTool(chatId)
  }
}
```

---

## 📋 Phase 5: Skill Storage Service

**File**: `lib/services/skill-storage.ts`

```typescript
import { createClient } from '@supabase/supabase-js'
import { promises as fs } from 'fs'
import path from 'path'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function downloadSkillFromStorage(
  skillId: string,
  targetDir: string
): Promise<void> {
  await fs.mkdir(targetDir, { recursive: true })

  const { data: files, error } = await supabase
    .storage
    .from('skill-templates')
    .list(skillId, { limit: 100 })

  if (error) throw error

  for (const file of files || []) {
    if (file.name === '.emptyFolderPlaceholder') continue

    const filePath = `${skillId}/${file.name}`
    const { data, error: downloadError } = await supabase
      .storage
      .from('skill-templates')
      .download(filePath)

    if (downloadError) {
      console.error(`Error downloading ${filePath}:`, downloadError)
      continue
    }

    const buffer = await data.arrayBuffer()
    await fs.writeFile(path.join(targetDir, file.name), Buffer.from(buffer))
  }

  console.log(`✓ Skill '${skillId}' downloaded`)
}
```

---

## 📋 Phase 6: Chat API

**File**: `app/api/chat/route.ts`

```typescript
import { streamText } from 'ai'
import { anthropic } from '@ai-sdk/anthropic'
import { createClient } from '@supabase/supabase-js'
import { createTools } from '@/lib/tools'
import { readFile } from 'fs/promises'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: Request) {
  try {
    const { messages, chatId, userId } = await req.json()

    // Get or create chat
    let chat = await getOrCreateChat(chatId, userId)

    // Load skill documentation if domain selected
    let skillContent = ''
    if (chat.domain_type === 'gene-reannotation') {
      try {
        const skillPath = `/tmp/gene-agent/${userId}/${chat.id}/skills/gene-annotation-skill/SKILL.md`
        skillContent = await readFile(skillPath, 'utf-8')
      } catch (error) {
        console.warn('Skill not loaded yet:', error)
      }
    }

    // Build system prompt
    const systemPrompt = `You are an expert AI assistant for genomics research.

${skillContent ? `\n${skillContent}\n` : ''}

When the user asks about gene annotation:
1. Use selectDomainType tool to select 'gene-reannotation' domain
2. Use pubmedSearch to find recent papers
3. Analyze evidence and propose new annotation
4. Use saveAnnotation to save your findings

Be scientific, cite sources, and be conservative in confidence scores.`

    // Create tools
    const tools = createTools(chat.id, userId)

    // Stream response
    const result = streamText({
      model: anthropic('claude-3-5-sonnet-20241022'),
      system: systemPrompt,
      messages,
      tools,
      maxSteps: 10,
      temperature: 0.7
    })

    return result.toDataStreamResponse()
  } catch (error) {
    console.error('Chat error:', error)
    return new Response(JSON.stringify({ error: 'Internal error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

async function getOrCreateChat(chatId: string | undefined, userId: string) {
  if (chatId) {
    const { data } = await supabase
      .from('chats')
      .select('*')
      .eq('id', chatId)
      .single()

    if (data) return data
  }

  const { data } = await supabase
    .from('chats')
    .insert({ user_id: userId, title: 'New Gene Annotation' })
    .select()
    .single()

  return data
}
```

---

## 📋 Phase 7: Frontend

**File**: `app/page.tsx`

```typescript
'use client'

import { useChat } from 'ai/react'

export default function ChatPage() {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: '/api/chat',
    body: {
      userId: 'demo-user',  // Replace with real auth
      chatId: undefined
    }
  })

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto">
      <header className="p-4 border-b">
        <h1 className="text-2xl font-bold">Gene Re-annotation Assistant</h1>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map(m => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-lg p-4 ${
              m.role === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-100'
            }`}>
              {m.content}

              {m.toolInvocations?.map((tool, i) => (
                <div key={i} className="mt-2 p-2 bg-black/10 rounded text-sm">
                  <div className="font-mono">🔧 {tool.toolName}</div>
                  {tool.state === 'result' && (
                    <pre className="mt-1 text-xs overflow-auto">
                      {JSON.stringify(tool.result, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={handleInputChange}
            placeholder="Ask about gene annotations (e.g., 'Analyze gene sll1077')..."
            className="flex-1 px-4 py-2 border rounded-lg"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {isLoading ? '...' : 'Send'}
          </button>
        </div>
      </form>
    </div>
  )
}
```

---

## 📋 Phase 8: Upload Skills Script

**File**: `scripts/upload-skills.mjs`

```javascript
import { createClient } from '@supabase/supabase-js'
import { promises as fs } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function uploadSkill(skillId) {
  const skillDir = path.join(__dirname, '..', 'skills', skillId)
  console.log(`\nUploading ${skillId}...`)

  const files = await fs.readdir(skillDir, { recursive: true })

  for (const file of files) {
    const filePath = path.join(skillDir, file)
    const stat = await fs.stat(filePath)

    if (stat.isFile()) {
      const fileBuffer = await fs.readFile(filePath)
      const storagePath = `${skillId}/${file}`

      const { error } = await supabase.storage
        .from('skill-templates')
        .upload(storagePath, fileBuffer, { upsert: true })

      if (error) {
        console.error(`  ✗ ${file}:`, error.message)
      } else {
        console.log(`  ✓ ${file}`)
      }
    }
  }
}

await uploadSkill('gene-annotation-skill')
console.log('\n✓ Done')
```

---

## 🚀 Deployment Steps

### 1. Local Testing

```bash
# 1. Run Supabase migrations (in Supabase SQL Editor)

# 2. Create skills folder
mkdir -p skills/gene-annotation-skill
# Add SKILL.md file

# 3. Upload skills
node scripts/upload-skills.mjs

# 4. Start dev server
npm run dev

# 5. Test conversation:
# User: "I need help with gene annotation"
# AI: [selects domain type]
# User: "Analyze gene sll1077 from Synechocystis"
# AI: [searches PubMed, analyzes, saves annotation]
```

### 2. Deploy to Vercel

```bash
git init
git add .
git commit -m "Gene annotation agent"
git push origin main

vercel deploy --prod
```

Set environment variables in Vercel dashboard.

---

## ✅ Success Criteria

You'll have:
- ✅ ONE domain (gene re-annotation)
- ✅ ONE task (update annotations using PubMed)
- ✅ Custom skills (gene annotation specialist)
- ✅ Custom tools (PubMed search, save annotation)
- ✅ Vercel AI SDK V6 implementation
- ✅ Supabase integration
- ✅ Working chat interface

---

## 🎯 Example Workflow

```
User: I need help updating gene annotations for Synechocystis

AI: I'll help you with gene re-annotation! Let me set up the domain.
    [calls selectDomainType('gene-reannotation')]

    Which gene would you like to analyze?

User: Gene sll1077, currently annotated as agmatinase

AI: [calls pubmedSearch('sll1077 guanidine metabolism')]

    Found 8 papers about sll1077. Based on recent evidence:

    - PMID:12345678: "Guanidinase activity in Synechocystis..."
    - PMID:87654321: "Functional characterization of sll1077..."

    [calls saveAnnotation({
      gene_name: 'sll1077',
      old_annotation: 'Agmatinase (SpeB)',
      new_annotation: 'Guanidinase (guanidine amidinohydrolase)',
      confidence_score: 0.91,
      ...
    })]

    ✓ Annotation saved! Strong evidence supports reclassifying
      sll1077 as a guanidinase based on experimental validation.
```

---

## 🔑 Key Points

1. **No LangGraph/LangChain** - Pure Vercel AI SDK V6
2. **Streaming responses** - Better UX
3. **Tool-based architecture** - AI calls tools autonomously
4. **Serverless-compatible** - Skills downloaded to `/tmp`
5. **Single domain focus** - Gene re-annotation only
6. **Database persistence** - All annotations saved to Supabase

Start with Phase 1 and build incrementally!
