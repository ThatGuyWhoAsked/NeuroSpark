import { GoogleGenAI, Chat } from "@google/genai";
import { Message, SkillLevel, ModuleType } from "../types";

// Initialize Gemini Client
// Note: In a production BYOK app, the key might be passed dynamically from a user input context.
// For this environment, we strictly use the process.env.API_KEY as per system instructions.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getSystemInstruction = (skillLevel: SkillLevel, moduleType: ModuleType) => {
  return `
    You are NeuroSpark, an expert AI tutor specializing in ${moduleType}.
    The user's skill level is: ${skillLevel}.

     pedagogical Guidelines:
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

export class GeminiTutor {
  private chat: Chat | null = null;
  private model: string;

  constructor(skillLevel: SkillLevel, moduleType: ModuleType, history: Message[] = []) {
    this.model = this.getModelName(moduleType);
    this.initChat(skillLevel, moduleType, history);
  }

  private getModelName(moduleType: ModuleType): string {
    switch (moduleType) {
      case ModuleType.Coding:
      case ModuleType.Math:
      case ModuleType.Science:
        return 'gemini-3-pro-preview';
      default:
        return 'gemini-2.5-flash';
    }
  }

  private initChat(skillLevel: SkillLevel, moduleType: ModuleType, history: Message[]) {
    // Transform app history to Gemini history format if needed, 
    // but the SDK handles history internally if we keep the instance alive.
    // For a stateless re-init, we would map history. 
    // Here we assume a fresh session or we rely on the client to send context if we weren't using the stateful chat object.
    
    // However, to keep it simple and robust for this demo, we create a new chat instance 
    // and if we had previous history, we would ideally pass it to the 'history' param of create.
    // Since our internal Message type differs slightly, we will just use the system prompt 
    // and let the conversation flow naturally from the first new message, 
    // or arguably, we could rebuild the history.
    
    const formattedHistory = history.map(h => ({
      role: h.role,
      parts: [{ text: h.text }]
    }));

    this.chat = ai.chats.create({
      model: this.model,
      history: formattedHistory,
      config: {
        systemInstruction: getSystemInstruction(skillLevel, moduleType),
        temperature: 0.7,
      },
    });
  }

  async *sendMessageStream(message: string) {
    if (!this.chat) throw new Error("Chat not initialized");

    const result = await this.chat.sendMessageStream({ message });
    
    for await (const chunk of result) {
      yield chunk.text;
    }
  }
}

// Helper to generate a summary or topic title
export const generateTopicTitle = async (firstMessage: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate a very short (3-5 words) title for a lesson starting with: "${firstMessage}". Return only the title.`,
    });
    return response.text || "New Lesson";
  } catch (error) {
    console.error("Title gen failed", error);
    return "New Lesson";
  }
};