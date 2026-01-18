import { tool } from 'ai'
import { z } from 'zod'

// NCBI API configuration
// Both should be set in .env file
const NCBI_EMAIL = process.env.NCBI_EMAIL
if (!NCBI_EMAIL) {
  throw new Error('NCBI_EMAIL must be set in .env file. NCBI requires an email for API usage.')
}
const NCBI_API_KEY = process.env.NCBI_API_KEY

export function createPubMedSearchTool() {
  return tool({
    description: 'Search PubMed for scientific literature. Use this to find papers related to gene functions, metabolic pathways, or specific research topics.',
    parameters: z.object({
      query: z.string().describe('PubMed search query (e.g., "guanidine metabolism cyanobacteria" or "sll1077 Synechocystis")'),
      maxResults: z.number().optional().default(10).describe('Maximum number of results to return (default: 10, max: 50)')
    }),
    execute: async ({ query, maxResults = 10 }) => {
      try {
        const retmax = Math.min(maxResults, 50)
        
        // Step 1: ESearch - search PubMed
        const searchUrl = new URL('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi')
        searchUrl.searchParams.set('db', 'pubmed')
        searchUrl.searchParams.set('term', query)
        searchUrl.searchParams.set('retmax', retmax.toString())
        searchUrl.searchParams.set('retmode', 'json')
        searchUrl.searchParams.set('email', NCBI_EMAIL)
        if (NCBI_API_KEY) {
          searchUrl.searchParams.set('api_key', NCBI_API_KEY)
        }

        const searchResponse = await fetch(searchUrl.toString())
        const searchData = await searchResponse.json()
        
        const idList = searchData.esearchresult?.idlist || []
        const count = parseInt(searchData.esearchresult?.count || '0')

        if (count === 0 || idList.length === 0) {
          return {
            success: true,
            count: 0,
            message: `No PubMed results found for query: "${query}"`,
            results: []
          }
        }

        // Step 2: ESummary - get document summaries
        const summaryUrl = new URL('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi')
        summaryUrl.searchParams.set('db', 'pubmed')
        summaryUrl.searchParams.set('id', idList.join(','))
        summaryUrl.searchParams.set('retmode', 'json')
        summaryUrl.searchParams.set('email', NCBI_EMAIL)
        if (NCBI_API_KEY) {
          summaryUrl.searchParams.set('api_key', NCBI_API_KEY)
        }

        const summaryResponse = await fetch(summaryUrl.toString())
        const summaryData = await summaryResponse.json()

        const results = Object.values(summaryData.result || {})
          .filter((doc: any) => doc.uid) // Filter out metadata
          .map((doc: any) => ({
            pmid: doc.uid || doc.Id,
            title: (doc.title || '').trim(),
            journal: doc.fulljournalname || doc.source || '',
            pubDate: doc.pubdate || '',
            authors: doc.authors?.map((a: any) => a.name) || [],
            abstract: doc.abstract || '',
            doi: doc.elocationid || '',
          }))

        return {
          success: true,
          count: results.length,
          totalFound: count,
          query: query,
          results: results
        }
      } catch (error: any) {
        return {
          success: false,
          message: `PubMed search error: ${error.message}`,
          results: []
        }
      }
    }
  })
}

