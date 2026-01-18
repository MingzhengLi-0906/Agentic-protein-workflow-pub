# 🚀 Quick Start Guide

## What We Built

A simple, clean OpenAI-style chat interface using:
- **Vercel AI SDK V6** for streaming responses
- **Next.js 14** with App Router
- **Anthropic Claude 3.5 Sonnet** as the LLM
- **Tailwind CSS** for styling

## Setup (3 minutes)

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Add Your API Key

Create `.env.local` in the project root:

```env
ANTHROPIC_API_KEY=your_key_here
```

Get your API key from: https://console.anthropic.com/

### 3. Run

```bash
pnpm dev
```

Open **http://localhost:3000**

That's it! 🎉

## Project Structure

```
📁 Project Root
├── 📁 app/
│   ├── 📁 api/chat/
│   │   └── route.ts          ← Backend API (streaming)
│   ├── page.tsx              ← Main page
│   ├── layout.tsx            ← Root layout
│   └── globals.css           ← Styles
│
├── 📁 components/chat/
│   ├── ChatInterface.tsx     ← Main chat component
│   ├── MessageList.tsx       ← Display messages
│   └── MessageInput.tsx      ← Input form
│
├── 📁 lib/
│   └── types.ts              ← TypeScript types
│
├── 📁 plan/
│   ├── BUILD_PLAN.md         ← Full feature plan
│   └── IMPLEMENTATION.md     ← Progress tracker
│
├── package.json
├── tsconfig.json
├── next.config.js
└── .env.local                ← Your API key (create this!)
```

## Key Files

### Backend: `app/api/chat/route.ts`
Handles streaming chat responses using Vercel AI SDK.

### Frontend: `components/chat/ChatInterface.tsx`
Main chat UI using the `useChat` hook from Vercel AI SDK.

### Config: `.env.local`
Your Anthropic API key (not committed to git).

## What's NOT Implemented Yet

These are planned for later phases:
- ❌ Supabase database
- ❌ Message persistence
- ❌ Skills system
- ❌ Custom tools (PubMed, gene annotation)
- ❌ User authentication
- ❌ Chat history

We're starting simple and adding features incrementally!

## Testing

Try these prompts:
- "What is gene annotation?"
- "Explain guanidine metabolism"
- "How does CRISPR work?"

## Next Steps

1. **Test the basic chat** - Make sure streaming works
2. **Add Supabase** - For message persistence
3. **Add tools** - PubMed search, gene annotation
4. **Add skills** - Domain-specific knowledge

See `plan/BUILD_PLAN.md` for the complete roadmap.

## Troubleshooting

**Port already in use?**
```bash
PORT=3001 pnpm dev
```

**API key not working?**
- Make sure `.env.local` exists in project root
- Restart the dev server after adding the key

**Streaming not working?**
- Use a modern browser (Chrome, Firefox, Safari)
- Check browser console for errors

## Documentation

- 📖 **Full Setup**: See `README_SETUP.md`
- 📋 **Build Plan**: See `plan/BUILD_PLAN.md`
- 📊 **Progress**: See `plan/IMPLEMENTATION.md`

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, React, TypeScript |
| Styling | Tailwind CSS |
| AI SDK | Vercel AI SDK V6 |
| LLM | Anthropic Claude 3.5 Sonnet |
| Deployment | Vercel (not set up yet) |

## File Count

- **Config files**: 6 (package.json, tsconfig.json, etc.)
- **Backend files**: 1 (API route)
- **Frontend files**: 6 (page, layout, components)
- **Total**: ~13 core files

Simple and focused! 🎯
