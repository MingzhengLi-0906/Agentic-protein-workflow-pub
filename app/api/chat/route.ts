import { streamText } from 'ai'
import { openai } from '@ai-sdk/openai'
import { readFile } from 'fs/promises'
import { join } from 'path'
import { createTools } from '@/lib/tools'

// Allow streaming responses up to 30 seconds
export const maxDuration = 30

export async function POST(req: Request) {
  try {
    // Ensure OPENAI_API_KEY is set in .env file
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'OPENAI_API_KEY is not configured. Please set it in your .env file.' }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    }

    const { messages, chatId, userId } = await req.json()

    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: 'Invalid request: messages array is required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    }

    // Default values if not provided
    const currentChatId = chatId || 'default-chat'
    const currentUserId = userId || 'default-user'

    // Load skill documentation if available
    let skillContent = ''
    try {
      const skillPath = join(process.cwd(), 'lib', 'skills', 'gene-annotation-skill', 'SKILL.md')
      skillContent = await readFile(skillPath, 'utf-8')
    } catch (error) {
      console.warn('Skill documentation not found, continuing without it:', error)
    }

    // Build system prompt with skill content
    const systemPrompt = `You are an expert AI assistant specialized in genomics and bioinformatics research.
You help researchers with gene annotation, literature analysis, and data interpretation.
Be professional, accurate, and cite sources when possible.

${skillContent ? `\n## Your Specialized Knowledge\n\n${skillContent}\n` : ''}

## Available Tools

You have access to the following tools:
- \`selectDomainType\`: Select the gene-reannotation domain for this session
- \`listDomainTypes\`: List available domain types
- \`pubmedSearch\`: Search PubMed for scientific literature
- \`saveAnnotation\`: Save gene annotation updates
- \`listAnnotations\`: List saved annotations

When helping with gene annotation:
1. Use \`pubmedSearch\` to find relevant literature
2. Analyze the evidence from papers
3. Use \`saveAnnotation\` to save your findings with proper confidence scores
4. Always cite sources using PMIDs`

    // Create tools
    const tools = createTools(currentChatId, currentUserId)

    // Create streaming response with tools
    const result = await streamText({
      model: openai('gpt-4o') as any, // Type assertion to fix V1/V2 compatibility
      system: systemPrompt,
      messages,
      tools,
      maxSteps: 10,
      temperature: 0.7,
      maxTokens: 2000,
    })

    // Use toDataStreamResponse for tools support
    return result.toDataStreamResponse()
  } catch (error: any) {
    console.error('Chat API error:', error)
    const errorMessage = error?.message || 'Failed to process chat request'
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}
