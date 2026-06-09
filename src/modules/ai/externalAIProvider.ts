import type { AIProvider, GenerateMessageRequest, RawGeneratedMessage } from "./ai.types";

export class ExternalAIProvider implements AIProvider {
  async generateMessage(_request: GenerateMessageRequest): Promise<RawGeneratedMessage> {
    // TODO: Add OpenAI/Gemini/Claude integration here after the template-first MVP is stable.
    throw new Error("External AI provider is not implemented. Use AI_PROVIDER=template.");
  }
}

