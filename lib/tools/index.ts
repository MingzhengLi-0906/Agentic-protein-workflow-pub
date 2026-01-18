import { createPubMedSearchTool } from './pubmed-tools'
import { createSaveAnnotationTool, createListAnnotationsTool } from './gene-tools'
import { createSelectDomainTypeTool, createListDomainTypesTool } from './domain-tools'

// Re-export individual tool creators for direct use
export { createPubMedSearchTool } from './pubmed-tools'
export { createSaveAnnotationTool, createListAnnotationsTool } from './gene-tools'
export { createSelectDomainTypeTool, createListDomainTypesTool } from './domain-tools'

export function createTools(chatId: string, userId: string) {
  return {
    selectDomainType: createSelectDomainTypeTool(chatId, userId),
    listDomainTypes: createListDomainTypesTool(),
    pubmedSearch: createPubMedSearchTool(),
    saveAnnotation: createSaveAnnotationTool(chatId),
    listAnnotations: createListAnnotationsTool(chatId)
  }
}

