import { tool } from 'ai'
import { z } from 'zod'
import { DOMAIN_TYPES, getDomainTypeById } from '@/lib/domain-types'

export function createSelectDomainTypeTool(chatId: string, userId: string) {
  return tool({
    description: 'Select a domain type for this chat session. This will load the appropriate skills and tools for gene re-annotation work.',
    parameters: z.object({
      domainTypeId: z.string().describe('Domain type ID (e.g., "gene-reannotation")')
    }),
    execute: async ({ domainTypeId }) => {
      try {
        const domainType = getDomainTypeById(domainTypeId)
        
        if (!domainType) {
          return {
            success: false,
            message: `Domain type "${domainTypeId}" not found. Available types: ${DOMAIN_TYPES.map(dt => dt.id).join(', ')}`
          }
        }

        // TODO: Update chat in Supabase when database is configured
        // For now, just return success
        console.log(`Domain type selected: ${domainTypeId} for chat ${chatId}`)

        return {
          success: true,
          message: `Domain '${domainType.name}' selected successfully`,
          domainType: {
            id: domainType.id,
            name: domainType.name,
            description: domainType.description
          },
          skillsLoaded: domainType.associatedSkills
        }
      } catch (error: any) {
        return {
          success: false,
          message: `Error selecting domain type: ${error.message}`
        }
      }
    }
  })
}

export function createListDomainTypesTool() {
  return tool({
    description: 'List all available domain types that can be selected for this chat session',
    parameters: z.object({}),
    execute: async () => {
      return {
        success: true,
        domainTypes: DOMAIN_TYPES.map(dt => ({
          id: dt.id,
          name: dt.name,
          description: dt.description,
          category: dt.category
        }))
      }
    }
  })
}

