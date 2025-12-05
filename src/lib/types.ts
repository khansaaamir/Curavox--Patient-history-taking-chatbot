export interface Patient {
  id: string;
  name: string;
  age: number;
  phone: string;
  createdAt: string;
  status: 'registered' | 'consulted' | 'completed';
  aiSummary?: AISummary;
  doctorReport?: DoctorReport;
}

export interface ChatMessage {
  id: string;
  type: 'patient' | 'ai';
  message: string;
  timestamp: string;
}

export interface AISummary {
  symptoms: string[];
  conversationLog: ChatMessage[];
  preliminaryDiagnosis: string;
  generatedAt: string;
  identifiedProblem?: string;
  recommendedActions?: string[];
}

export interface DoctorReport {
  finalDiagnosis: string;
  prescription: string;
  notes: string;
  doctorName: string;
  generatedAt: string;
}

export interface User {
  id: string;
  email: string;
  role: 'receptionist' | 'doctor' | 'admin';
  name: string;
}