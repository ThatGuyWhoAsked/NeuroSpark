import { Message, SkillLevel, ModuleType } from "../types";

const CEREBRAS_API_URL = "https://api.cerebras.ai/v1/chat/completions";
const MODEL_ID = "llama-3.3-70b"; 

const getSystemInstruction = (skillLevel: SkillLevel, moduleType: ModuleType) => {
  return `
    You are NeuroSpark, an expert AI tutor specializing in ${moduleType}.
    The user's skill level is: ${skillLevel}.

     Pedagogical Guidelines:
    1. **Adaptivity**: Adjust your vocabulary, depth of explanation, and example complexity to match the ${skillLevel} level.
       - Beginner: Use analogies, simple terms, breakdown steps clearly.
       - Intermediate: Focus on practical application, standard terminology, and edge cases.
       - Advanced: Discuss theory, optimization, nuances, and high-level abstractions.
    2. **Structure**: Keep responses concise and structured. Use bullet points or code blocks where applicable.
    3. **Socratic Method**: Don't just give answers. Ask guiding questions to check understanding.
    4. **Safety**: Do not generate harmful, illegal, or biased content. Maintain a supportive, academic tone.
    5. **Format**: Use Markdown for all formatting.

    Your goal is to guide the user through a learning journey on the chosen topic.
  `;
};

export class CerebrasTutor {
  private apiKey: string;
  private history: Message[];
  private skillLevel: SkillLevel;
  private moduleType: ModuleType;

  constructor(apiKey: string, skillLevel: SkillLevel, moduleType: ModuleType, history: Message[]) {
    this.apiKey = apiKey;
    this.skillLevel = skillLevel;
    this.moduleType = moduleType;
    this.history = history;
  }

  async *sendMessageStream(message: string) {
    const systemPrompt = getSystemInstruction(this.skillLevel, this.moduleType);
    
    // Filter out potential empty messages from history and map roles
    const historyMessages = this.history
        .filter(m => m.text && m.text.trim() !== '') 
        .map(m => ({ 
            role: m.role === 'model' ? 'assistant' : 'user', 
            content: m.text 
        }));

    const messages = [
        { role: 'system', content: systemPrompt },
        ...historyMessages,
        { role: 'user', content: message }
    ];

    const response = await fetch(CEREBRAS_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
            model: MODEL_ID,
            messages: messages,
            stream: true,
            temperature: 0.7,
            max_tokens: 2048
        })
    });

    if (!response.ok) {
        const status = response.status;
        let errorBody = await response.text();
        let errorMessage = `API Error: ${status}`;

        try {
            const jsonError = JSON.parse(errorBody);
            // Handle different error formats (nested error object vs flat message)
            if (jsonError.error && jsonError.error.message) {
                errorMessage = jsonError.error.message;
            } else if (jsonError.message) {
                errorMessage = jsonError.message;
            } else {
                errorMessage = errorBody;
            }
        } catch (e) {
            // Use raw text if JSON parse fails
            if (errorBody.length > 100) errorBody = errorBody.substring(0, 100) + '...';
            errorMessage = `API Error (${status}): ${errorBody}`;
        }

        if (status === 401) {
             throw new Error("Invalid API Key");
        }
        
        console.error("Cerebras API detailed error:", status, errorBody);
        throw new Error(errorMessage);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    if (!reader) throw new Error("No response body");

    let buffer = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;
        
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; 

        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed === '' || trimmed === 'data: [DONE]') continue;
            
            if (trimmed.startsWith('data: ')) {
                try {
                    const json = JSON.parse(trimmed.slice(6));
                    const content = json.choices[0]?.delta?.content;
                    if (content) yield content;
                } catch (e) {
                    console.error("Error parsing stream chunk", e);
                }
            }
        }
    }
  }
}

// Helper to generate a summary or topic title
export const generateTopicTitle = async (apiKey: string, firstMessage: string): Promise<string> => {
  try {
    const response = await fetch(CEREBRAS_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: MODEL_ID,
            messages: [
                { role: "system", content: "You are a helpful assistant." },
                { role: "user", content: `Generate a very short (3-5 words) title for a lesson starting with: "${firstMessage}". Return only the title.` }
            ],
            stream: false,
            max_tokens: 20
        })
    });

    if (!response.ok) return "New Lesson";
    
    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || "New Lesson";
  } catch (error) {
    console.error("Title gen failed", error);
    return "New Lesson";
  }
};