import { Patient, AISummary, DoctorReport, ChatMessage } from './types';
import { GeminiMedicalAI } from './gemini-api';

// Global AI instance for conversation continuity
let currentAIInstance: GeminiMedicalAI | null = null;

export const generatePatientId = (): string => {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substr(2, 5);
  return `CV-${timestamp}-${random}`.toUpperCase();
};

export const savePatient = (patient: Omit<Patient, 'id' | 'createdAt' | 'status'>): Patient => {
  const newPatient: Patient = {
    ...patient,
    id: generatePatientId(),
    createdAt: new Date().toISOString(),
    status: 'registered'
  };
  
  const patients = getPatients();
  patients.push(newPatient);
  localStorage.setItem('patients', JSON.stringify(patients));
  
  return newPatient;
};

export const getPatients = (): Patient[] => {
  const patientsStr = localStorage.getItem('patients');
  return patientsStr ? JSON.parse(patientsStr) : [];
};

export const getPatientById = (id: string): Patient | null => {
  const patients = getPatients();
  return patients.find(p => p.id === id) || null;
};

export const updatePatient = (id: string, updates: Partial<Patient>): void => {
  const patients = getPatients();
  const index = patients.findIndex(p => p.id === id);
  if (index !== -1) {
    patients[index] = { ...patients[index], ...updates };
    localStorage.setItem('patients', JSON.stringify(patients));
  }
};

// Initialize AI conversation for a new patient
export const initializeAIConversation = (): void => {
  currentAIInstance = new GeminiMedicalAI();
};

// Get AI response using real Gemini API
export const getAIResponse = async (userMessage: string): Promise<string> => {
  if (!currentAIInstance) {
    currentAIInstance = new GeminiMedicalAI();
  }

  try {
    const response = await currentAIInstance.getResponse(userMessage);
    return response;
  } catch (error) {
    console.error('AI Response Error:', error);
    
    // Enhanced fallback with more medical context
    if (error.message?.includes('API')) {
      return "I'm having trouble connecting to my medical knowledge base right now. Can you please repeat what you said? I want to make sure I understand your symptoms correctly.";
    } else {
      return "I apologize, but I need you to repeat that. As your medical assistant, I want to make sure I capture all the important details about your condition.";
    }
  }
};

// Generate comprehensive AI summary using real Gemini analysis
export const generateAISummary = async (conversationLog: ChatMessage[]): Promise<AISummary> => {
  if (!currentAIInstance) {
    throw new Error('AI conversation not initialized');
  }

  try {
    // Generate medical summary using real Gemini AI
    const medicalSummary = await currentAIInstance.generateMedicalSummary();
    
    return {
      symptoms: medicalSummary.symptoms,
      conversationLog,
      preliminaryDiagnosis: medicalSummary.preliminaryAssessment,
      generatedAt: new Date().toISOString(),
      identifiedProblem: medicalSummary.identifiedProblem,
      recommendedActions: medicalSummary.recommendedActions
    };
  } catch (error) {
    console.error('Error generating AI summary:', error);
    
    // Enhanced fallback summary generation
    const patientMessages = conversationLog.filter(msg => msg.type === 'patient');
    const symptoms = extractSymptomsFromMessages(patientMessages);
    const identifiedProblem = identifyProblemFromMessages(patientMessages);
    
    return {
      symptoms,
      conversationLog,
      preliminaryDiagnosis: `Patient consultation completed with comprehensive symptom assessment. ${identifiedProblem ? `Likely condition: ${identifiedProblem}.` : ''} Medical evaluation recommended for proper diagnosis and treatment.`,
      generatedAt: new Date().toISOString(),
      identifiedProblem,
      recommendedActions: [
        "Complete physical examination by qualified physician",
        "Review detailed medical history and current medications",
        "Consider diagnostic tests based on clinical presentation",
        "Follow-up appointment for treatment planning"
      ]
    };
  }
};

// Enhanced symptom extraction with medical context
const extractSymptomsFromMessages = (messages: ChatMessage[]): string[] => {
  const allText = messages.map(msg => msg.message).join(' ').toLowerCase();
  
  // Comprehensive medical symptom list
  const medicalSymptoms = [
    'headache', 'migraine', 'tension headache', 'cluster headache',
    'chest pain', 'abdominal pain', 'back pain', 'joint pain', 'muscle pain',
    'fever', 'chills', 'night sweats', 'weight loss', 'weight gain',
    'nausea', 'vomiting', 'diarrhea', 'constipation', 'bloating',
    'cough', 'shortness of breath', 'wheezing', 'sore throat',
    'fatigue', 'weakness', 'dizziness', 'lightheadedness',
    'palpitations', 'irregular heartbeat', 'high blood pressure',
    'rash', 'itching', 'swelling', 'bruising',
    'insomnia', 'sleep problems', 'anxiety', 'depression',
    'loss of appetite', 'increased appetite', 'thirst',
    'frequent urination', 'painful urination', 'blood in urine'
  ];

  const foundSymptoms = medicalSymptoms.filter(symptom => 
    allText.includes(symptom)
  );

  return foundSymptoms.length > 0 ? foundSymptoms : ['Patient reported symptoms requiring evaluation'];
};

// Enhanced problem identification
const identifyProblemFromMessages = (messages: ChatMessage[]): string => {
  const allText = messages.map(msg => msg.message).join(' ').toLowerCase();
  
  // Medical condition patterns
  const conditions = [
    { keywords: ['headache', 'migraine', 'head pain'], condition: 'Headache disorder (tension-type or migraine)' },
    { keywords: ['stomach', 'abdominal', 'nausea', 'vomiting'], condition: 'Gastrointestinal disorder' },
    { keywords: ['chest pain', 'heart', 'palpitations'], condition: 'Cardiovascular symptoms requiring evaluation' },
    { keywords: ['cough', 'fever', 'sore throat', 'cold'], condition: 'Upper respiratory tract infection' },
    { keywords: ['back pain', 'spine', 'lower back'], condition: 'Musculoskeletal back pain' },
    { keywords: ['anxiety', 'stress', 'worry', 'panic'], condition: 'Anxiety-related symptoms' },
    { keywords: ['fatigue', 'tired', 'exhausted', 'weakness'], condition: 'Fatigue syndrome requiring evaluation' },
    { keywords: ['sleep', 'insomnia', 'can\'t sleep'], condition: 'Sleep disorder' },
    { keywords: ['joint', 'arthritis', 'stiff'], condition: 'Joint-related symptoms' },
    { keywords: ['skin', 'rash', 'itching'], condition: 'Dermatological condition' }
  ];

  for (const { keywords, condition } of conditions) {
    if (keywords.some(keyword => allText.includes(keyword))) {
      return condition;
    }
  }

  return 'Multi-system symptoms requiring comprehensive medical evaluation';
};

export const saveDoctorReport = (patientId: string, report: DoctorReport): void => {
  updatePatient(patientId, { 
    doctorReport: report, 
    status: 'completed' 
  });
};

// Enhanced speech synthesis with medical context
export const speakText = (text: string): void => {
  if ('speechSynthesis' in window) {
    // Cancel any ongoing speech
    speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.85; // Slightly slower for medical context
    utterance.pitch = 1;
    utterance.volume = 0.8;
    
    // Use a professional, clear voice if available
    const voices = speechSynthesis.getVoices();
    const preferredVoice = voices.find(voice => 
      voice.name.includes('Google') || 
      voice.name.includes('Microsoft') ||
      (voice.lang.includes('en') && voice.name.includes('Female'))
    );
    
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }
    
    speechSynthesis.speak(utterance);
  }
};

// Reset conversation for new patient
export const resetConversation = (): void => {
  if (currentAIInstance) {
    currentAIInstance.reset();
  }
  currentAIInstance = null;
};

// Enhanced conversation completion check
export const isConversationComplete = (lastAIMessage: string): boolean => {
  const completionPhrases = [
    'comprehensive understanding of your condition',
    'detailed summary of your medical history',
    'prepare your consultation summary',
    'enough information to identify',
    'comprehensive summary for the doctor'
  ];
  
  const message = lastAIMessage.toLowerCase();
  return completionPhrases.some(phrase => message.includes(phrase));
};

// Check if AI has identified the medical problem
export const hasIdentifiedProblem = (): boolean => {
  return currentAIInstance ? currentAIInstance.hasIdentifiedMedicalProblem() : false;
};