export type SkillConfig = {
  id: string
  name: string
  description: string
  category: string
}

export const SKILLS: SkillConfig[] = [
  {
    id: 'gene-annotation-skill',
    name: 'Gene Annotation Specialist',
    description: 'Expert in gene function annotation, literature mining, and comparative genomics for cyanobacteria',
    category: 'genomics'
  }
]

export function getSkillById(id: string): SkillConfig | undefined {
  return SKILLS.find(skill => skill.id === id)
}

