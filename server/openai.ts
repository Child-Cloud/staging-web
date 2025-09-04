import OpenAI from "openai";

// Using gpt-4o for better reliability with observation note generation
const DEFAULT_MODEL = "gpt-4o";

const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null;

interface ObservationContext {
  studentName: string;
  studentFirstName?: string;
  studentGender?: string;
  frameworkArea?: string;
  frameworkElg?: string;
  developmentIndicators: string[];
  progressStatus?: string;
  mood?: string;
  tags: string[];
  category: string;
}

export async function generateObservationNote(context: ObservationContext): Promise<string> {
  if (!openai) {
    return "Unable to generate observation note. Please write your own observation.";
  }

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
      max_tokens: 300,
      temperature: 0.7,
    });

    const content = response.choices[0].message.content?.trim();
    console.log('🎯 OpenAI Response Content:', content);
    return content || "Unable to generate observation note. Please write your own observation.";

  } catch (error) {
    console.error("Error generating observation note:", error);
    return "Unable to generate observation note. Please write your own observation.";
  }
}

// Helper function to get appropriate pronouns based on gender
function getPronouns(gender?: string) {
  const lowerGender = gender?.toLowerCase();
  
  if (lowerGender === 'male' || lowerGender === 'boy') {
    return { subjective: 'he', objective: 'him', possessive: 'his', reflexive: 'himself' };
  } else if (lowerGender === 'female' || lowerGender === 'girl') {
    return { subjective: 'she', objective: 'her', possessive: 'her', reflexive: 'herself' };
  } else {
    // Default to they/them pronouns for inclusive language
    return { subjective: 'they', objective: 'them', possessive: 'their', reflexive: 'themselves' };
  }
}

function createObservationPrompt(context: ObservationContext): string {
  // Get the student's first name for personalization
  const firstName = context.studentFirstName || context.studentName.split(' ')[0];
  const pronouns = getPronouns(context.studentGender);

  let prompt = `Write a professional observation note for ${context.studentName} based on the following information:

Category: ${context.category}
Student First Name: ${firstName}
Student Gender: ${context.studentGender || 'not specified'}`;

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

IMPORTANT PERSONALIZATION REQUIREMENTS:
- Always use the student's first name "${firstName}" instead of "the child" or "a child"
- Use the correct pronouns: ${pronouns.subjective}/${pronouns.objective}/${pronouns.possessive}/${pronouns.reflexive}
- Write in past tense as if you just observed this activity
- Make the observation feel personal and specific to ${firstName}

Example format: "Today, during [activity], ${firstName} [action]. This [type of play/learning] is a wonderful opportunity for ${firstName} to [development]. By engaging in this activity, ${firstName} is [learning outcome]."`;

  return prompt;
}