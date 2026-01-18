# Quick Start: Replicating Agent Architecture

## 🎯 Quick Reference Checklist

### Step 1: Define Your Domain (30 min)

- [ ] **Create domain types registry** (`lib/domain-types/index.ts`)
  ```typescript
  export const DOMAIN_TYPES: DomainType[] = [
    {
      id: 'your-domain-type',
      name: 'Your Domain Name',
      description: 'What it does',
      category: 'your-category',
      associatedSkills: ['your-skill'],
    }
  ]
  ```

- [ ] **Create database migration** (`sql/add_domain_type_column.sql`)
  ```sql
  ALTER TABLE chats ADD COLUMN domain_type VARCHAR(100);
  CREATE INDEX idx_chats_domain_type ON chats(domain_type);
  ```

- [ ] **Create service layer** (`lib/services/domain-type-service.ts`)
  - `getChatDomainType(chatId)`
  - `setChatDomainType(chatId, domainTypeId)`

### Step 2: Create Skills (1-2 hours)

- [ ] **Create skill folder** (`skills/your-skill/`)
  ```
  skills/your-skill/
  ├── SKILL.md          # Main documentation
  ├── templates/        # Document templates
  └── forms/            # PDF forms (if needed)
  ```

- [ ] **Register skill** (`lib/skills/index.ts`)
  ```typescript
  {
    id: 'your-skill',
    name: 'Your Skill Name',
    description: 'Description',
    category: 'your-category',
  }
  ```

- [ ] **Upload to Supabase**
  ```bash
  node scripts/upload-skills-to-supabase.mjs
  ```

### Step 3: Build Domain Tools (2-3 hours)

- [ ] **Create tools file** (`lib/tools/domain-tools.ts`)
  ```typescript
  export function createSelectDomainTypeTool(chatId, userId) {
    return tool({
      description: 'Select domain type',
      parameters: z.object({
        domainTypeId: z.string()
      }),
      execute: async ({ domainTypeId }) => {
        await setChatDomainType(chatId, domainTypeId)
        await initializeDomainSkills(userId, chatId, domainTypeId)
        return { success: true }
      }
    })
  }
  ```

- [ ] **Register tools** (`lib/tools/index.ts`)
  ```typescript
  export const tools = {
    ...existingTools,
    selectDomainType: createSelectDomainTypeTool(chatId, userId),
    // ... your domain tools
  }
  ```

### Step 4: Integrate with Chat API (1 hour)

- [ ] **Update chat route** (`app/api/chat/route.ts`)
  ```typescript
  const effectiveTools = {
    ...tools,
    selectDomainType: createSelectDomainTypeTool(chatId, userId),
    // ... domain tools
  }
  ```

### Step 5: Test (1 hour)

- [ ] Test domain type selection
- [ ] Test skill downloading
- [ ] Test domain tools
- [ ] Test end-to-end flow

## 📋 File Checklist

### Required Files to Create/Modify

```
✅ lib/domain-types/index.ts              # NEW
✅ lib/services/domain-type-service.ts    # NEW
✅ lib/tools/domain-tools.ts              # NEW
✅ skills/your-skill/SKILL.md            # NEW
✅ sql/add_domain_type_column.sql         # NEW

📝 lib/skills/index.ts                    # MODIFY (add skill)
📝 lib/tools/index.ts                     # MODIFY (register tools)
📝 app/api/chat/route.ts                  # MODIFY (add domain tools)
```

## 🔄 Architecture Flow

```
User selects domain type
    ↓
AI calls selectDomainType tool
    ↓
Tool stores domain_type in database
    ↓
Tool calls initializeDomainSkills()
    ↓
Skills downloaded from Supabase Storage to /tmp
    ↓
AI can now use domain tools and read skill files
    ↓
AI performs domain-specific operations
```

## 🛠️ Key Functions to Implement

### 1. Domain Type Service
```typescript
// lib/services/domain-type-service.ts
export async function getChatDomainType(chatId: string)
export async function setChatDomainType(chatId: string, domainTypeId: string)
export async function getDomainTypeSkillsForChat(chatId: string)
```

### 2. Skill Initialization
```typescript
// lib/services/skill-initialization.ts (already exists, just call it)
await initializeCaseSkills(userId, chatId, domainTypeId)
// Rename to initializeDomainSkills if you prefer
```

### 3. Domain Tools
```typescript
// lib/tools/domain-tools.ts
export function createListDomainTypeTool()
export function createSelectDomainTypeTool(chatId, userId)
export function createYourDomainTool(userId, chatId)
```

## 📦 Dependencies

All dependencies are already in the project:
- ✅ Vercel AI SDK (`ai` package)
- ✅ Supabase client
- ✅ File system operations (`fs/promises`)
- ✅ Zod for validation

## 🚀 Deployment Steps

1. **Run database migration**
   ```sql
   -- Execute sql/add_domain_type_column.sql
   ```

2. **Upload skills to Supabase**
   ```bash
   node scripts/upload-skills-to-supabase.mjs
   ```

3. **Deploy to Vercel**
   ```bash
   vercel deploy
   ```

4. **Set environment variables** (if not already set)
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   SUPABASE_SERVICE_ROLE=...
   ```

## 🎨 Example: Finance Tax Agent

### Domain Type
```typescript
{
  id: 'tax-preparation',
  name: 'Tax Preparation Assistant',
  category: 'finance',
  associatedSkills: ['tax-skill']
}
```

### Skill Structure
```
skills/tax-skill/
├── SKILL.md
│   # Tax Preparation Assistant
│   # Helps users prepare tax returns
│   # ...
├── templates/
│   └── tax-form-template.md
└── references/
    └── tax-codes-2024.md
```

### Tools
```typescript
createCalculateTaxTool(userId, chatId)
createGenerateTaxFormTool(userId, chatId)
createTaxReportTool(userId, chatId)
```

## ⚡ Quick Test

```typescript
// In chat, user says:
"I need help with tax preparation"

// AI should:
1. Call listDomainType tool (show available types)
2. Call selectDomainType('tax-preparation')
3. Skills download automatically
4. AI can now use tax tools
```

## 📚 Next Steps After Setup

1. **Enhance Skills**: Add more documentation, templates, examples
2. **Add More Tools**: Create additional domain-specific operations
3. **Improve UI**: Add domain type selector component
4. **Add Workflows**: Define structured workflows for complex tasks
5. **Test & Iterate**: Test with real users, gather feedback

## 🆘 Common Issues

**Skills not downloading?**
- Check Supabase Storage bucket exists
- Verify environment variables are set
- Check bucket permissions

**Tools not available?**
- Ensure tools are registered in `lib/tools/index.ts`
- Check tools are added to `effectiveTools` in chat route

**Domain type not saving?**
- Verify database migration ran
- Check service functions are correct
- Verify Supabase connection

## 💡 Pro Tips

1. **Start Simple**: Begin with one domain type and one skill
2. **Test Locally**: Test skill downloads before deploying
3. **Use Existing Patterns**: Follow the NIW/TRO skill examples
4. **Document Everything**: Write clear SKILL.md files
5. **Iterate**: Add more features after basic flow works

