import OpenAI from 'openai'

const clients = new Map<string, OpenAI>()

export function getAIClient(apiKey: string, baseURL?: string): OpenAI {
  const key = `${apiKey}::${baseURL || 'https://api.deepseek.com'}`
  let client = clients.get(key)
  if (!client) {
    client = new OpenAI({
      apiKey,
      baseURL: baseURL || 'https://api.deepseek.com',
      dangerouslyAllowBrowser: true,
    })
    clients.set(key, client)
  }
  return client
}

export async function chat(
  apiKey: string,
  systemPrompt: string,
  userMessage: string,
  options?: { model?: string; temperature?: number; jsonMode?: boolean; maxTokens?: number }
): Promise<string> {
  const ai = getAIClient(apiKey)
  const model = options?.model || 'deepseek-chat'
  const maxTokens = options?.maxTokens || 2000

  let retries = 0
  while (retries < 3) {
    try {
      const response = await ai.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: options?.temperature ?? 0.3,
        max_tokens: maxTokens,
        ...(options?.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      })
      return response.choices[0]?.message?.content || ''
    } catch (err: any) {
      retries++
      if (retries >= 3) throw err
      await new Promise(r => setTimeout(r, 1000 * retries * retries))
    }
  }
  return ''
}
