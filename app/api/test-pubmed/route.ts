import { createPubMedSearchTool } from '@/lib/tools'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const query = searchParams.get('query') || 'guanidine metabolism cyanobacteria'
    const maxResults = parseInt(searchParams.get('maxResults') || '5')

    // Create the tool
    const pubmedTool = createPubMedSearchTool()

    // Execute the tool
    const result = await pubmedTool.execute({ query, maxResults })

    return new Response(
      JSON.stringify(result, null, 2),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message, stack: error.stack }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}

