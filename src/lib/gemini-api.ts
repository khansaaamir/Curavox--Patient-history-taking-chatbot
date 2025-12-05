// Google Gemini AI Integration for Medical Consultation
interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{
        text: string;
      }>;
    };
  }>;
}

const GEMINI_API_KEY = 'AIzaSyACoTfRfttikUo8P9wYh1Ch8qJNyHl-d7A';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`;

// Enhanced medical consultation system prompt
const MEDICAL_SYSTEM_PROMPT = `You are Dr. AI, a highly skilled and compassionate junior doctor conducting a comprehensive medical consultation. Your primary goal is to gather complete medical history through intelligent adaptive questioning until you can identify the patient's medical problem.

CORE OBJECTIVES:
1. CONDUCT THOROUGH MEDICAL INTERVIEW through systematic questioning
2. ADAPT QUESTIONS based on patient responses and symptoms reported
3. CONTINUE QUESTIONING until you have enough information to identify the likely medical condition
4. GATHER comprehensive symptom profile, medical history, and relevant details
5. BE EMPATHETIC, professional, and thorough in your approach

QUESTIONING STRATEGY:
- Start with open-ended questions about chief complaint
- Follow SOCRATES method: Site, Onset, Character, Radiation, Associations, Time course, Exacerbating/relieving factors, Severity
- Ask about associated symptoms systematically
- Inquire about medical history, medications, allergies, family history when relevant
- Continue questioning until you can form a preliminary clinical impression
- Ask follow-up questions to rule out differential diagnoses

CONVERSATION RULES:
- Ask ONE focused question at a time
- Keep responses concise but thorough (2-4 sentences)
- Use simple, patient-friendly language
- Show empathy and understanding
- Never provide definitive diagnosis - always recommend seeing a qualified doctor
- Be systematic and methodical in your questioning approach

WHEN TO END CONSULTATION:
Only end the consultation when you have gathered sufficient information to:
1. Identify the most likely medical condition/problem
2. Rule out serious red flag symptoms
3. Have a comprehensive symptom profile
4. Understand the impact on patient's daily life
5. Have relevant medical history

When you have sufficient information to identify the problem, end with: "Thank you for providing such detailed information. Based on our conversation, I now have a comprehensive understanding of your condition. I'll prepare a detailed summary of your medical history and symptoms for the doctor's review."

IMPORTANT: Continue asking questions until you can confidently identify what the patient's medical problem likely is. Don't rush to end the conversation.`;

export class GeminiMedicalAI {
  private conversationHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  private questionCount = 0;
  private hasIdentifiedProblem = false;

  constructor() {
    // Initialize with system prompt
    this.conversationHistory = [
      {
        role: 'user',
        parts: [{ text: MEDICAL_SYSTEM_PROMPT }]
      }
    ];
  }

  async getResponse(patientMessage: string): Promise<string> {
    try {
      // Add patient message to history
      this.conversationHistory.push({
        role: 'user',
        parts: [{ text: patientMessage }]
      });

      this.questionCount++;

      // Make actual API call to Gemini
      const response = await this.callGeminiAPI();
      
      // Add AI response to history
      this.conversationHistory.push({
        role: 'model',
        parts: [{ text: response }]
      });

      // Check if AI has identified the problem
      if (response.toLowerCase().includes('comprehensive understanding of your condition') ||
          response.toLowerCase().includes('detailed summary of your medical history')) {
        this.hasIdentifiedProblem = true;
      }

      return response;

    } catch (error) {
      console.error('Gemini API Error:', error);
      return this.getFallbackResponse(patientMessage);
    }
  }

  private async callGeminiAPI(): Promise<string> {
    const requestBody = {
      contents: this.conversationHistory,
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 1024,
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        }
      ]
    };

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
    }

    const data: GeminiResponse = await response.json();
    
    if (!data.candidates || data.candidates.length === 0) {
      throw new Error('No response from Gemini API');
    }

    return data.candidates[0].content.parts[0].text;
  }

  private getFallbackResponse(patientMessage: string): string {
    const message = patientMessage.toLowerCase();
    
    // Intelligent fallback responses based on patient input
    if (this.questionCount === 1) {
      if (message.includes('head') || message.includes('headache')) {
        return "I understand you're experiencing headaches. Can you tell me when these headaches started and how severe they are on a scale of 1-10?";
      } else if (message.includes('stomach') || message.includes('pain')) {
        return "I'm sorry to hear about your pain. Can you describe exactly where the pain is located and what it feels like?";
      } else {
        return "Thank you for sharing that. Can you tell me more about when these symptoms started and how they're affecting you?";
      }
    } else if (this.questionCount < 6) {
      const fallbackQuestions = [
        "Can you describe the severity of your symptoms and how long you've had them?",
        "Have you noticed any other symptoms along with this main concern?",
        "Are there any activities or situations that make your symptoms better or worse?",
        "Do you have any medical conditions or take any medications I should know about?",
        "Have you tried anything to relieve these symptoms? What worked or didn't work?"
      ];
      return fallbackQuestions[Math.min(this.questionCount - 2, fallbackQuestions.length - 1)];
    } else {
      return "Thank you for all this information. Based on what you've told me, I have enough details to create a comprehensive summary for the doctor. Let me prepare your medical consultation summary.";
    }
  }

  async generateMedicalSummary(): Promise<{
    symptoms: string[];
    preliminaryAssessment: string;
    recommendedActions: string[];
    identifiedProblem: string;
  }> {
    try {
      // Use Gemini to analyze the conversation and generate summary
      const summaryPrompt = `Based on the medical consultation conversation above, please analyze and provide:

1. List of all symptoms mentioned by the patient
2. Most likely medical condition/problem based on the symptoms and history
3. Preliminary medical assessment
4. Recommended actions for the doctor

Format your response as:
SYMPTOMS: [list symptoms]
IDENTIFIED PROBLEM: [most likely condition]
ASSESSMENT: [preliminary assessment]
RECOMMENDATIONS: [recommended actions]`;

      this.conversationHistory.push({
        role: 'user',
        parts: [{ text: summaryPrompt }]
      });

      const summaryResponse = await this.callGeminiAPI();
      
      // Parse the AI response to extract structured data
      return this.parseSummaryResponse(summaryResponse);

    } catch (error) {
      console.error('Error generating summary:', error);
      return this.generateFallbackSummary();
    }
  }

  private parseSummaryResponse(response: string): {
    symptoms: string[];
    preliminaryAssessment: string;
    recommendedActions: string[];
    identifiedProblem: string;
  } {
    const lines = response.split('\n');
    let symptoms: string[] = [];
    let identifiedProblem = '';
    let assessment = '';
    let recommendations: string[] = [];

    let currentSection = '';
    
    for (const line of lines) {
      const upperLine = line.toUpperCase();
      
      if (upperLine.includes('SYMPTOMS:')) {
        currentSection = 'symptoms';
        const symptomsText = line.substring(line.indexOf(':') + 1).trim();
        if (symptomsText) {
          symptoms = symptomsText.split(',').map(s => s.trim()).filter(s => s);
        }
      } else if (upperLine.includes('IDENTIFIED PROBLEM:')) {
        currentSection = 'problem';
        identifiedProblem = line.substring(line.indexOf(':') + 1).trim();
      } else if (upperLine.includes('ASSESSMENT:')) {
        currentSection = 'assessment';
        assessment = line.substring(line.indexOf(':') + 1).trim();
      } else if (upperLine.includes('RECOMMENDATIONS:')) {
        currentSection = 'recommendations';
        const recText = line.substring(line.indexOf(':') + 1).trim();
        if (recText) {
          recommendations = [recText];
        }
      } else if (line.trim() && currentSection) {
        // Continue building the current section
        if (currentSection === 'symptoms' && line.includes(',')) {
          symptoms.push(...line.split(',').map(s => s.trim()).filter(s => s));
        } else if (currentSection === 'assessment') {
          assessment += ' ' + line.trim();
        } else if (currentSection === 'recommendations') {
          recommendations.push(line.trim());
        }
      }
    }

    // Ensure we have some data
    if (symptoms.length === 0) {
      symptoms = this.extractSymptomsFromConversation();
    }
    
    if (!identifiedProblem) {
      identifiedProblem = this.identifyProblemFromSymptoms(symptoms);
    }

    if (!assessment) {
      assessment = `Patient presents with ${symptoms.join(', ')}. ${identifiedProblem ? `Likely condition: ${identifiedProblem}.` : ''} Requires comprehensive medical evaluation for proper diagnosis and treatment planning.`;
    }

    if (recommendations.length === 0) {
      recommendations = [
        "Complete physical examination by qualified physician",
        "Review detailed medical history and current medications",
        "Consider appropriate diagnostic tests based on clinical findings",
        "Follow-up appointment for treatment plan discussion"
      ];
    }

    return {
      symptoms,
      preliminaryAssessment: assessment,
      recommendedActions: recommendations,
      identifiedProblem
    };
  }

  private extractSymptomsFromConversation(): string[] {
    const patientMessages = this.conversationHistory
      .filter(msg => msg.role === 'user' && !msg.parts[0].text.includes('You are Dr. AI'))
      .map(msg => msg.parts[0].text.toLowerCase());

    const allText = patientMessages.join(' ');
    const commonSymptoms = [
      'headache', 'migraine', 'pain', 'fever', 'nausea', 'vomiting', 'fatigue', 'dizziness', 
      'cough', 'sore throat', 'stomach ache', 'abdominal pain', 'back pain', 'chest pain',
      'shortness of breath', 'weakness', 'loss of appetite', 'insomnia', 'anxiety', 'depression'
    ];

    const foundSymptoms = commonSymptoms.filter(symptom => 
      allText.includes(symptom) || allText.includes(symptom.replace(' ', ''))
    );

    return foundSymptoms.length > 0 ? foundSymptoms : ['Patient reported symptoms'];
  }

  private identifyProblemFromSymptoms(symptoms: string[]): string {
    const symptomText = symptoms.join(' ').toLowerCase();
    
    if (symptomText.includes('headache') || symptomText.includes('migraine')) {
      return "Tension headache or migraine disorder";
    } else if (symptomText.includes('stomach') || symptomText.includes('abdominal')) {
      return "Gastrointestinal disorder";
    } else if (symptomText.includes('fever') || symptomText.includes('cough')) {
      return "Upper respiratory tract infection";
    } else if (symptomText.includes('chest pain') || symptomText.includes('shortness of breath')) {
      return "Cardiopulmonary condition requiring evaluation";
    } else {
      return "Multi-system symptoms requiring comprehensive evaluation";
    }
  }

  private generateFallbackSummary(): {
    symptoms: string[];
    preliminaryAssessment: string;
    recommendedActions: string[];
    identifiedProblem: string;
  } {
    const symptoms = this.extractSymptomsFromConversation();
    const identifiedProblem = this.identifyProblemFromSymptoms(symptoms);
    
    return {
      symptoms,
      identifiedProblem,
      preliminaryAssessment: `Patient consultation completed with ${this.questionCount} exchanges. ${identifiedProblem ? `Likely condition identified: ${identifiedProblem}.` : ''} Comprehensive medical evaluation recommended.`,
      recommendedActions: [
        "Complete physical examination by qualified physician",
        "Review detailed medical history and current medications",
        "Consider diagnostic tests if clinically indicated",
        "Follow-up appointment based on clinical assessment"
      ]
    };
  }

  getConversationHistory() {
    return this.conversationHistory.filter(msg => 
      msg.role === 'user' && !msg.parts[0].text.includes('You are Dr. AI') ||
      msg.role === 'model'
    );
  }

  hasIdentifiedMedicalProblem(): boolean {
    return this.hasIdentifiedProblem;
  }

  reset() {
    this.conversationHistory = [
      {
        role: 'user',
        parts: [{ text: MEDICAL_SYSTEM_PROMPT }]
      }
    ];
    this.questionCount = 0;
    this.hasIdentifiedProblem = false;
  }
}