import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY!;
const ai = new GoogleGenAI({ apiKey });

export async function scrapeUrlToMarkdown(url: string): Promise<{ title: string; markdown: string }> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Scrape the content from ${url} and convert it into a clean, well-structured Markdown document. Include the title of the page at the top.`,
    config: {
      tools: [{ urlContext: {} }, { googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          markdown: { type: Type.STRING },
        },
        required: ["title", "markdown"],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned no content. This might be due to safety filters or a connection issue.");
  }

  try {
    // Clean potential markdown code blocks if the model didn't follow responseMimeType perfectly
    const cleanJson = text.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
    return JSON.parse(cleanJson);
  } catch (e) {
    console.error("Failed to parse Gemini response:", text);
    throw new Error("Failed to parse the scraped content. Please try again.");
  }
}

export async function customizeMarkdown(markdown: string, instruction: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Here is a Markdown document:\n\n${markdown}\n\nInstruction: ${instruction}\n\nPlease apply the instruction to the Markdown document and return the updated Markdown.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
    },
  });

  return response.text || "No content returned.";
}

export async function fastSummary(markdown: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite-preview",
    contents: `Summarize this Markdown content in 3 bullet points:\n\n${markdown}`,
  });

  return response.text || "No summary available.";
}
