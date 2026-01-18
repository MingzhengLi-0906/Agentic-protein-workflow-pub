import { tool } from 'ai'
import { z } from 'zod'

// Note: Supabase integration will be added when database is set up
// For now, this is a simplified version that works without database

export function createSaveAnnotationTool(chatId: string) {
  return tool({
    description: 'Save a gene annotation update to the database. Use this after analyzing literature and determining a new annotation.',
    parameters: z.object({
      geneName: z.string().describe('Gene name or locus ID (e.g., "sll1077")'),
      organism: z.string().optional().describe('Organism name (e.g., "Synechocystis sp. PCC 6803")'),
      oldAnnotation: z.string().describe('Current/old annotation text'),
      newAnnotation: z.string().describe('Proposed new annotation text'),
      confidenceScore: z.number().min(0).max(1).optional().describe('Confidence score from 0 to 1'),
      sourcePapers: z.array(z.string()).optional().describe('Array of PubMed IDs (PMIDs) supporting the new annotation'),
      evidence: z.string().optional().describe('Summary of evidence supporting the annotation change')
    }),
    execute: async ({ geneName, organism, oldAnnotation, newAnnotation, confidenceScore, sourcePapers, evidence }) => {
      try {
        // TODO: Save to Supabase when database is configured
        // For now, return success message
        const annotation = {
          id: `temp-${Date.now()}`,
          chatId,
          geneName,
          organism: organism || 'Synechocystis sp. PCC 6803',
          oldAnnotation,
          newAnnotation,
          confidenceScore: confidenceScore || 0.8,
          sourcePapers: sourcePapers || [],
          evidence: evidence || '',
          status: 'pending',
          createdAt: new Date().toISOString()
        }

        console.log('Gene annotation saved:', annotation)

        return {
          success: true,
          message: `Annotation saved for ${geneName}`,
          annotation: {
            geneName,
            oldAnnotation,
            newAnnotation,
            confidenceScore: annotation.confidenceScore
          }
        }
      } catch (error: any) {
        return {
          success: false,
          message: `Error saving annotation: ${error.message}`
        }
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
        // TODO: Query Supabase when database is configured
        // For now, return empty list
        return {
          success: true,
          count: 0,
          message: 'No annotations saved yet. Use saveAnnotation tool to save gene annotation updates.',
          annotations: []
        }
      } catch (error: any) {
        return {
          success: false,
          message: `Error listing annotations: ${error.message}`,
          annotations: []
        }
      }
    }
  })
}

