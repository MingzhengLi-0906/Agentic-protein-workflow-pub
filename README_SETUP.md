# Gene Annotation Chat - Setup Guide

A simple OpenAI-style chat interface powered by Vercel AI SDK V6 and Next.js.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Set Up Environment Variables

Create a `.env.local` file in the project root:

```bash
# Copy the example file
copy .env.local.example .env.local
```

Edit `.env.local` and add your Anthropic API key:

```env
ANTHROPIC_API_KEY=your_actual_api_key_here
```

You can get an Anthropic API key from: https://console.anthropic.com/

### 3. Run Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
Agentic-protein-workflow/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts          # Backend: Chat API with streaming
│   ├── page.tsx                  # Main chat page
│   ├── layout.tsx                # Root layout
│   └── globals.css               # Global styles
│
├── components/
│   └── chat/
│       ├── ChatInterface.tsx     # Main chat component
│       ├── MessageList.tsx       # Display messages
│       └── MessageInput.tsx      # Input form
│
├── lib/
│   └── types.ts                  # TypeScript types
│
├── plan/
│   ├── BUILD_PLAN.md             # Full build plan
│   └── IMPLEMENTATION.md         # Implementation tracker
│
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.js
└── .env.local                    # Your API keys (create this)
```

## 🛠️ Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **AI SDK**: Vercel AI SDK V6 (`ai` package)
- **LLM**: Anthropic Claude 3.5 Sonnet
- **Styling**: Tailwind CSS with dark mode support

## ✨ Features

- ✅ Streaming chat responses (real-time)
- ✅ OpenAI-style chat interface
- ✅ Dark mode support
- ✅ Responsive design
- ✅ Loading states
- ✅ Error handling
- ✅ Auto-scroll to latest message
- ✅ Keyboard shortcuts (Enter to send, Shift+Enter for new line)

## 🎯 How It Works

### Backend (`app/api/chat/route.ts`)

The chat API endpoint uses Vercel AI SDK's `streamText` function:

```typescript
import { streamText } from 'ai'
import { anthropic } from '@ai-sdk/anthropic'

export async function POST(req: Request) {
  const { messages } = await req.json()

  const result = streamText({
    model: anthropic('claude-3-5-sonnet-20241022'),
    messages,
    temperature: 0.7,
  })

  return result.toDataStreamResponse()
}
```

### Frontend (`components/chat/ChatInterface.tsx`)

Uses the `useChat` hook from Vercel AI SDK:

```typescript
import { useChat } from 'ai/react'

const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
  api: '/api/chat'
})
```

This automatically handles:
- Sending messages to the API
- Receiving streaming responses
- Managing message state
- Loading states

## 🧪 Testing

Once the dev server is running, try these prompts:

1. **Gene Questions**:
   - "What is gene sll1077?"
   - "Explain guanidine metabolism in cyanobacteria"

2. **General Questions**:
   - "How do I annotate a gene?"
   - "What is comparative genomics?"

3. **Test Streaming**:
   - Ask for a long explanation to see streaming in action

## 📝 Development Commands

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Lint code
pnpm lint
```

## 🔧 Troubleshooting

### Port Already in Use

If port 3000 is already in use, you can specify a different port:

```bash
PORT=3001 pnpm dev
```

### API Key Issues

Make sure your `.env.local` file exists and has the correct format:

```env
ANTHROPIC_API_KEY=sk-ant-...
```

Restart the dev server after adding/changing environment variables.

### Streaming Not Working

Ensure you're using a modern browser that supports streaming responses:
- Chrome/Edge 80+
- Firefox 75+
- Safari 13.1+

## 🚀 Next Steps (Not Implemented Yet)

These features are planned but not yet implemented:

- [ ] Supabase integration for message persistence
- [ ] User authentication
- [ ] Chat history sidebar
- [ ] Skills system
- [ ] Custom tools (PubMed search, gene annotation, etc.)
- [ ] Domain type selection
- [ ] Export chat functionality
- [ ] Markdown rendering in messages
- [ ] Code syntax highlighting

See `plan/BUILD_PLAN.md` for the full roadmap.

## 📚 Resources

- [Vercel AI SDK Documentation](https://sdk.vercel.ai/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Anthropic API Documentation](https://docs.anthropic.com/)

## 🐛 Known Issues

None yet! This is a fresh implementation.

## 📄 License

MIT
