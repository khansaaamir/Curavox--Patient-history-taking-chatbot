import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, User, Calendar, Clock } from 'lucide-react';
import { getPatientById, updatePatient, generateAISummary, resetConversation } from '@/lib/api';
import { Patient, ChatMessage, AISummary } from '@/lib/types';
import { toast } from 'sonner';
import VoiceChatbot from '@/components/VoiceChatbot';

export default function PatientDashboard() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'id-entry' | 'patient-info' | 'consultation' | 'complete'>('id-entry');
  const [patientId, setPatientId] = useState('');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  useEffect(() => {
    // Reset conversation when component mounts
    resetConversation();
  }, []);

  const handlePatientIdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const foundPatient = getPatientById(patientId.trim());
    if (foundPatient) {
      if (foundPatient.status === 'completed') {
        toast.error('This patient has already completed their consultation.');
        return;
      }
      
      setPatient(foundPatient);
      setStep('patient-info');
      
      // Update patient status to in_consultation
      updatePatient(foundPatient.id, { status: 'in_consultation' });
    } else {
      toast.error('Patient ID not found. Please check and try again.');
    }
  };

  const startConsultation = () => {
    setStep('consultation');
  };

  const handleConversationComplete = async (messages: ChatMessage[]) => {
    if (!patient) return;

    setIsGeneratingSummary(true);
    
    try {
      const aiSummary: AISummary = await generateAISummary(messages);
      
      // Update patient with AI summary
      updatePatient(patient.id, { aiSummary });
      
      setStep('complete');
      toast.success('Your consultation summary has been generated and sent to the doctor.');
    } catch (error) {
      console.error('Error generating summary:', error);
      toast.error('Failed to generate summary. Please try again.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const goBack = () => {
    if (step === 'patient-info') {
      setStep('id-entry');
      setPatient(null);
      setPatientId('');
    } else if (step === 'consultation') {
      setStep('patient-info');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-green-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <User className="h-8 w-8 text-green-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Patient Portal</h1>
                <p className="text-sm text-gray-600">AI-Powered Voice Consultation</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {step !== 'id-entry' && (
                <Button onClick={goBack} variant="outline" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
              )}
              <Button onClick={() => navigate('/')} variant="outline" size="sm">
                Home
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Step 1: Patient ID Entry */}
        {step === 'id-entry' && (
          <div className="max-w-md mx-auto">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-green-700">Enter Patient ID</CardTitle>
                <CardDescription>
                  Please enter the Patient ID from your registration slip to begin your consultation.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePatientIdSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="patientId">Patient ID</Label>
                    <Input
                      id="patientId"
                      value={patientId}
                      onChange={(e) => setPatientId(e.target.value)}
                      placeholder="CV-XXXXXXXXX-XXXXX"
                      className="font-mono"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full bg-green-600 hover:bg-green-700">
                    Continue
                  </Button>
                </form>
                
                <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Don't have a Patient ID?</strong><br />
                    Please visit the reception desk to register first and get your Patient ID slip.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 2: Patient Information Confirmation */}
        {step === 'patient-info' && patient && (
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="text-green-700">Confirm Your Information</CardTitle>
                <CardDescription>
                  Please verify your details before starting the consultation.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-600">Patient ID</Label>
                    <p className="font-mono text-lg">{patient.id}</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-600">Name</Label>
                    <p className="text-lg font-medium">{patient.name}</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-600">Age</Label>
                    <p className="text-lg">{patient.age} years</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-600">Gender</Label>
                    <p className="text-lg">{patient.gender}</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-600">Registration Time</Label>
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4 text-gray-500" />
                      <span>{new Date(patient.createdAt).toLocaleDateString()}</span>
                      <Clock className="h-4 w-4 text-gray-500" />
                      <span>{new Date(patient.createdAt).toLocaleTimeString()}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-600">Status</Label>
                    <Badge variant="default">In Consultation</Badge>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-600">Reason for Visit</Label>
                  <p className="text-lg bg-gray-50 p-3 rounded-lg">{patient.reasonForVisit}</p>
                </div>

                <div className="bg-green-50 p-4 rounded-lg">
                  <h3 className="font-medium text-green-800 mb-2">What happens next?</h3>
                  <ul className="text-sm text-green-700 space-y-1">
                    <li>• Our AI assistant will ask you questions about your symptoms</li>
                    <li>• Speak clearly when prompted - the system uses voice recognition</li>
                    <li>• Answer all questions honestly for the best care</li>
                    <li>• Your responses will be summarized for the doctor</li>
                  </ul>
                </div>

                <Button onClick={startConsultation} className="w-full bg-green-600 hover:bg-green-700 text-lg py-6">
                  Start Voice Consultation
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 3: Voice Consultation */}
        {step === 'consultation' && (
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-6">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Voice Consultation</h2>
              <p className="text-gray-600">
                Our AI assistant will guide you through a series of questions about your symptoms.
              </p>
            </div>

            {isGeneratingSummary ? (
              <Card className="text-center py-12">
                <CardContent>
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
                  <h3 className="text-xl font-medium text-gray-900 mb-2">Generating Your Summary</h3>
                  <p className="text-gray-600">
                    Please wait while our AI processes your consultation and creates a summary for the doctor...
                  </p>
                </CardContent>
              </Card>
            ) : (
              <VoiceChatbot onConversationComplete={handleConversationComplete} />
            )}
          </div>
        )}

        {/* Step 4: Consultation Complete */}
        {step === 'complete' && (
          <div className="max-w-2xl mx-auto">
            <Card className="text-center">
              <CardHeader>
                <div className="mx-auto bg-green-100 p-3 rounded-full w-fit mb-4">
                  <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <CardTitle className="text-green-700">Consultation Complete!</CardTitle>
                <CardDescription>
                  Your consultation has been successfully completed and your summary has been sent to the doctor.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="bg-green-50 p-4 rounded-lg">
                  <h3 className="font-medium text-green-800 mb-2">What happens next?</h3>
                  <ul className="text-sm text-green-700 space-y-1 text-left">
                    <li>• Your AI-generated summary is now with the doctor</li>
                    <li>• The doctor will review your case and add their diagnosis</li>
                    <li>• You will receive your final report with prescriptions</li>
                    <li>• Please wait to be called for your final consultation</li>
                  </ul>
                </div>

                <div className="text-sm text-gray-600">
                  <p><strong>Patient ID:</strong> {patient?.id}</p>
                  <p><strong>Consultation Time:</strong> {new Date().toLocaleString()}</p>
                </div>

                <Button onClick={() => navigate('/')} className="w-full bg-green-600 hover:bg-green-700">
                  Return to Home
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}