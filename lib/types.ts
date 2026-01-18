// TypeScript types for the chat application

export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt?: Date
}

export interface ChatRequest {
  messages: Message[]
}

export interface ChatResponse {
  message: string
  error?: string
}
