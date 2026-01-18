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

