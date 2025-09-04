import OpenAI from "openai";
import type { Application } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

export interface ApplicationRecommendation {
  recommendedStatus: "New" | "Waitlisted" | "Successful" | "Unsuccessful";
  confidence: number; // 0-1 scale
  reasoning: string;
  riskFactors: string[];
  positiveFactors: string[];
  additionalQuestions: string[];
}

export class RecommendationService {
  async analyzeApplication(
    application: Application,
    schoolContext?: {
      capacity: number;
      currentEnrollment: number;
      ageGroupRequirements?: string;
      specialPrograms?: string[];
    }
  ): Promise<ApplicationRecommendation> {
    if (!openai) {
      return {
        recommendedStatus: "New",
        confidence: 0.5,
        reasoning: "AI analysis not available. Manual review required.",
        riskFactors: [],
        positiveFactors: [],
        additionalQuestions: ["Please review application manually as AI assistance is not configured."]
      };
    }

    try {
      const prompt = this.buildAnalysisPrompt(application, schoolContext);
      
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are an expert educational admissions consultant with 20+ years of experience in early childhood education and school admissions. 
            
            Your role is to analyze student applications and provide data-driven recommendations to help school staff make informed admission decisions. 
            
            You should consider:
            - Child development stages and readiness indicators
            - School capacity and fit
            - Family engagement potential
            - Risk factors that might need attention
            - Positive indicators for success
            
            Always provide balanced, fair, and non-discriminatory analysis focused on educational fit and child development readiness.
            
            Respond with JSON in this exact format:
            {
              "recommendedStatus": "New|Waitlisted|Successful|Unsuccessful",
              "confidence": 0.0-1.0,
              "reasoning": "Clear explanation of recommendation",
              "riskFactors": ["factor1", "factor2"],
              "positiveFactors": ["factor1", "factor2"], 
              "additionalQuestions": ["question1", "question2"]
            }`
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3, // Lower temperature for more consistent recommendations
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      
      // Validate and ensure proper structure
      return {
        recommendedStatus: this.validateStatus(result.recommendedStatus),
        confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
        reasoning: result.reasoning || "Unable to generate detailed reasoning",
        riskFactors: Array.isArray(result.riskFactors) ? result.riskFactors : [],
        positiveFactors: Array.isArray(result.positiveFactors) ? result.positiveFactors : [],
        additionalQuestions: Array.isArray(result.additionalQuestions) ? result.additionalQuestions : []
      };
    } catch (error) {
      console.error('Recommendation analysis error:', error);
      
      // Fallback recommendation
      return {
        recommendedStatus: "New",
        confidence: 0.3,
        reasoning: "Unable to complete automated analysis. Manual review recommended.",
        riskFactors: ["Automated analysis unavailable"],
        positiveFactors: [],
        additionalQuestions: ["Requires manual assessment"]
      };
    }
  }

  private buildAnalysisPrompt(
    application: Application, 
    schoolContext?: {
      capacity: number;
      currentEnrollment: number;
      ageGroupRequirements?: string;
      specialPrograms?: string[];
    }
  ): string {
    const age = this.calculateAge(application.birthdate);
    const applicationAge = this.calculateDaysSinceApplication(application.dateOfApplication || new Date());
    
    return `
    Please analyze this school application and provide an admission recommendation:

    APPLICANT INFORMATION:
    - Name: ${application.firstName} ${application.lastName}
    - Age: ${age} years old
    - Gender: ${application.gender}
    - Birth Date: ${application.birthdate}
    - Proposed Start Date: ${application.proposedStartDate}

    PARENT/FAMILY INFORMATION:
    - Parent Email: ${application.parentEmail}
    - Parent Phone: ${application.parentPhone || "Not provided"}
    
    APPLICATION TIMELINE:
    - Application submitted: ${applicationAge} days ago
    - Current status: ${application.status}
    - Staff comments: ${application.comments || "None"}

    SCHOOL CONTEXT:
    ${schoolContext ? `
    - Current capacity: ${schoolContext.capacity} students
    - Current enrollment: ${schoolContext.currentEnrollment} students
    - Available spots: ${schoolContext.capacity - schoolContext.currentEnrollment}
    - Age group requirements: ${schoolContext.ageGroupRequirements || "Standard early childhood"}
    - Special programs: ${schoolContext.specialPrograms?.join(", ") || "None specified"}
    ` : "School context not provided"}

    Please provide your recommendation considering:
    1. Child's developmental readiness for the proposed start date
    2. Age appropriateness for the program
    3. Application completeness and family engagement
    4. School capacity and fit
    5. Any red flags or exceptional positive indicators
    6. Timeline considerations (application age, start date proximity)

    Focus on educational factors and child development readiness rather than demographic characteristics.
    `;
  }

  private calculateAge(birthdate: string): number {
    const birth = new Date(birthdate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age;
  }

  private calculateDaysSinceApplication(dateOfApplication: string | Date): number {
    const applicationDate = typeof dateOfApplication === 'string' ? new Date(dateOfApplication) : dateOfApplication;
    const today = new Date();
    const timeDiff = today.getTime() - applicationDate.getTime();
    return Math.floor(timeDiff / (1000 * 3600 * 24));
  }

  private validateStatus(status: string): "New" | "Waitlisted" | "Successful" | "Unsuccessful" {
    const validStatuses = ["New", "Waitlisted", "Successful", "Unsuccessful"];
    return validStatuses.includes(status) ? status as any : "New";
  }

  async batchAnalyzeApplications(
    applications: Application[],
    schoolContext?: {
      capacity: number;
      currentEnrollment: number;
      ageGroupRequirements?: string;
      specialPrograms?: string[];
    }
  ): Promise<Map<string, ApplicationRecommendation>> {
    const recommendations = new Map<string, ApplicationRecommendation>();
    
    // Process applications in batches to avoid rate limits
    const batchSize = 5;
    for (let i = 0; i < applications.length; i += batchSize) {
      const batch = applications.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async (app) => {
        const recommendation = await this.analyzeApplication(app, schoolContext);
        recommendations.set(app.id, recommendation);
      });
      
      await Promise.all(batchPromises);
      
      // Small delay between batches to respect rate limits
      if (i + batchSize < applications.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    return recommendations;
  }
}

export const recommendationService = new RecommendationService();