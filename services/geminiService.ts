import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const enhanceText = async (text: string): Promise<string> => {
  if (!apiKey) {
    throw new Error("API Key não configurada.");
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Melhore o seguinte texto para torná-lo mais claro, corrigido gramaticalmente e bem estruturado, mantendo o idioma original (Português). Retorne APENAS o texto melhorado, sem explicações adicionais:\n\n${text}`,
    });

    return response.text?.trim() || text;
  } catch (error) {
    console.error("Erro ao chamar Gemini:", error);
    throw error;
  }
};

export const generateTitle = async (content: string): Promise<string> => {
  if (!apiKey) return "Nova Nota";
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Gere um título curto e conciso (máximo 5 palavras) para a seguinte nota. Retorne APENAS o título:\n\n${content}`,
    });
    return response.text?.trim().replace(/^["']|["']$/g, '') || "Nova Nota";
  } catch (error) {
    return "Nova Nota";
  }
}