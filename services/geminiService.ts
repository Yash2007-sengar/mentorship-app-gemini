import { GoogleGenAI, Type } from "@google/genai";
import { User, Message } from "../types";

// Initialize Gemini
// Note: For Veo and Live features, we recreate the instance locally to ensure fresh keys if needed, 
// but for general use we can keep a static instance or create new ones per request.

interface MatchingResult {
  mentorId: string;
  score: number;
  reason: string;
}

export const findSmartMatches = async (student: User, mentors: User[]): Promise<MatchingResult[]> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `
      Act as a senior engineering mentorship coordinator.
      
      Student Profile:
      Name: ${student.name}
      Bio: ${student.bio}
      Desired Skills: ${student.desiredSkills.join(', ')}

      Available Mentors:
      ${JSON.stringify(mentors.map(m => ({
        id: m.id,
        name: m.name,
        bio: m.bio,
        expertSkills: m.expertSkills
      })))}

      Analyze the compatibility between the Student and each Mentor.
      Rank the mentors from best fit to worst fit.
      Return a JSON array of objects with properties: mentorId, score (0-100), and reason (a short explanation of the match quality).
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              mentorId: { type: Type.STRING },
              score: { type: Type.NUMBER },
              reason: { type: Type.STRING },
            },
            required: ["mentorId", "score", "reason"],
          },
        },
      },
    });

    const jsonText = response.text;
    if (!jsonText) return [];

    return JSON.parse(jsonText) as MatchingResult[];

  } catch (error) {
    console.error("Error matching mentors:", error);
    // Fallback if AI fails (e.g. key issues)
    return mentors.map(m => ({
      mentorId: m.id,
      score: 50,
      reason: "Automated fallback match due to service unavailability."
    }));
  }
};

/**
 * Generates a contextual reply for the chat
 */
export const generateMentorReply = async (
  history: Message[],
  lastUserMessage: string,
  mentor: User,
  student: User
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const systemPrompt = `
    You are ${mentor.name}, a ${mentor.role}.
    Your bio: "${mentor.bio}".
    You are mentoring ${student.name} (Bio: ${student.bio}).
    
    The user just sent you a message. Reply to them.
    - Be helpful, encouraging, and professional.
    - Keep it concise (under 50 words).
    - If they ask for technical help, give a high-level tip.
    - Match your expertise: ${mentor.expertSkills.join(', ')}.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: lastUserMessage,
      config: {
        systemInstruction: systemPrompt,
      },
    });

    return response.text || "I'm looking into that for you!";
  } catch (error) {
    console.error("Chat reply failed", error);
    return "That sounds interesting! Let's discuss more in our next session.";
  }
};

/**
 * Chat with AI Assistant (Gemini 3 Pro)
 */
export const askAiAssistant = async (prompt: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      systemInstruction: "You are a helpful and intelligent career coach and technical assistant.",
    }
  });

  return response.text || "I couldn't generate a response.";
};

/**
 * Search with Grounding (Gemini 3 Flash + Google Search)
 */
export interface SearchResult {
  text: string;
  sources: Array<{ title: string; uri: string }>;
}

export const askAiWithGrounding = async (prompt: string): Promise<SearchResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const text = response.text || "";
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  
  // Extract URLs from grounding metadata
  const sources = groundingChunks
    .map((chunk: any) => chunk.web ? { title: chunk.web.title, uri: chunk.web.uri } : null)
    .filter((source: any) => source !== null);

  return { text, sources };
};

/**
 * Generate Video using Veo (Gemini Video Generation)
 */
export const generateVeoVideo = async (
  imageBase64: string,
  mimeType: string,
  prompt: string,
  aspectRatio: string
): Promise<string> => {
  // Always create new instance to get fresh API key if updated via UI
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt || undefined, // prompt is optional when image is provided
    image: {
      imageBytes: imageBase64,
      mimeType: mimeType,
    },
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: aspectRatio as '16:9' | '9:16',
    }
  });

  // Poll for completion
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({operation: operation});
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) {
    throw new Error("Video generation completed but no video URI found.");
  }

  // Fetch the video content using the API key to generate a local Blob URL for playback
  // This is safer than exposing the API key in the DOM src attribute
  const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
  if (!response.ok) {
    throw new Error(`Failed to download video: ${response.statusText}`);
  }
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

/**
 * Edit Image using Gemini 2.5 Flash Image
 */
export const editImageWithGemini = async (
  imageBase64: string,
  mimeType: string,
  prompt: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            data: imageBase64,
            mimeType: mimeType,
          },
        },
        {
          text: prompt,
        },
      ],
    },
  });

  // Iterate to find image part
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
  }

  throw new Error("No image generated in response.");
};