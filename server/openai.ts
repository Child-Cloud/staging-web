import OpenAI from "openai";

// The newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const DEFAULT_MODEL = "gpt-5";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface ObservationContext {
  studentName: string;
  frameworkArea?: string;
  frameworkElg?: string;
  developmentIndicators: string[];
  progressStatus?: string;
  mood?: string;
  tags: string[];
  category: string;
}

export async function generateObservationNote(context: ObservationContext): Promise<string> {
  try {
    const prompt = createObservationPrompt(context);

    const response = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [
        {
          role: "system",
          content: "You are an experienced early years educator who writes professional, warm, and developmentally appropriate observation notes for children's learning journals. Your observations should be positive, specific, and educationally valuable."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_completion_tokens: 300,
    });

    const content = response.choices[0].message.content?.trim();
    console.log('🎯 OpenAI Response Content:', content);
    return content || "Unable to generate observation note. Please write your own observation.";

  } catch (error) {
    console.error("Error generating observation note:", error);
    return "Unable to generate observation note. Please write your own observation.";
  }
}

function createObservationPrompt(context: ObservationContext): string {
  let prompt = `Write a professional observation note for ${context.studentName} based on the following information:

Category: ${context.category}`;

  if (context.frameworkArea) {
    prompt += `\nEYFS Area: ${context.frameworkArea}`;
  }

  if (context.frameworkElg) {
    prompt += `\nEarly Learning Goal: ${context.frameworkElg}`;
  }

  if (context.developmentIndicators.length > 0) {
    prompt += `\nDevelopment Indicators Observed:`;
    context.developmentIndicators.forEach(indicator => {
      prompt += `\n- ${indicator}`;
    });
  }

  if (context.progressStatus) {
    prompt += `\nProgress Level: ${context.progressStatus}`;
  }

  if (context.mood) {
    prompt += `\nChild's Mood: ${context.mood}`;
  }

  if (context.tags.length > 0) {
    prompt += `\nObservation Tags: ${context.tags.join(', ')}`;
  }

  prompt += `\n\nWrite a warm, professional observation note (2-3 sentences) that:
1. Describes what you observed the child doing
2. Connects it to their learning and development
3. Uses positive, strengths-based language
4. Is specific and meaningful for parents and other educators

Write in present tense as if you just observed this. Do not use the child's name in the observation text.`;

  return prompt;
}