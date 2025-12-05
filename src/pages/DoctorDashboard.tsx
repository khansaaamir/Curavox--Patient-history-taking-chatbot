import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { LogOut, UserCheck, Plus, Trash2, FileText, Printer } from 'lucide-react';
import { getCurrentUser, logout, hasRole } from '@/lib/auth';
import { getPatientById, saveDoctorReport, getPatients } from '@/lib/api';
import { Patient, DoctorReport, Prescription } from '@/lib/types';
import { toast } from 'sonner';

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'patient-list' | 'patient-search' | 'review'>('patient-list');
  const [patientId, setPatientId] = useState('');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [finalDiagnosis, setFinalDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([
    { medicine: '', dosage: '', duration: '', instructions: '' }
  ]);

  const user = getCurrentUser();

  useEffect(() => {
    if (!hasRole('doctor')) {
      navigate('/');
      return;
    }
    loadPatients();
  }, [navigate]);

  const loadPatients = () => {
    const allPatients = getPatients();
    // Show patients with AI summaries (ready for doctor review)
    const patientsWithSummaries = allPatients.filter(p => p.aiSummary && p.status !== 'completed');
    setPatients(patientsWithSummaries);
  };

  const handlePatientSearch = (e: React.FormEvent) => {
    e.preventDefault();
    
    const foundPatient = getPatientById(patientId.trim());
    if (foundPatient) {
      if (!foundPatient.aiSummary) {
        toast.error('This patient has not completed their AI consultation yet.');
        return;
      }
      if (foundPatient.status === 'completed') {
        toast.info('This patient has already been reviewed. Showing previous report.');
      }
      
      setPatient(foundPatient);
      
      // Pre-fill form if already completed
      if (foundPatient.doctorReport) {
        setFinalDiagnosis(foundPatient.doctorReport.finalDiagnosis);
        setNotes(foundPatient.doctorReport.notes);
        setPrescriptions(foundPatient.doctorReport.prescriptions);
      }
      
      setStep('review');
    } else {
      toast.error('Patient ID not found. Please check and try again.');
    }
  };

  const selectPatient = (selectedPatient: Patient) => {
    setPatient(selectedPatient);
    setPatientId(selectedPatient.id);
    
    // Pre-fill form if already completed
    if (selectedPatient.doctorReport) {
      setFinalDiagnosis(selectedPatient.doctorReport.finalDiagnosis);
      setNotes(selectedPatient.doctorReport.notes);
      setPrescriptions(selectedPatient.doctorReport.prescriptions);
    }
    
    setStep('review');
  };

  const addPrescription = () => {
    setPrescriptions([...prescriptions, { medicine: '', dosage: '', duration: '', instructions: '' }]);
  };

  const removePrescription = (index: number) => {
    if (prescriptions.length > 1) {
      setPrescriptions(prescriptions.filter((_, i) => i !== index));
    }
  };

  const updatePrescription = (index: number, field: keyof Prescription, value: string) => {
    const updated = [...prescriptions];
    updated[index][field] = value;
    setPrescriptions(updated);
  };

  const handleSaveReport = () => {
    if (!patient || !finalDiagnosis.trim()) {
      toast.error('Please provide a final diagnosis.');
      return;
    }

    // Filter out empty prescriptions
    const validPrescriptions = prescriptions.filter(p => p.medicine.trim() !== '');

    const doctorReport: DoctorReport = {
      finalDiagnosis: finalDiagnosis.trim(),
      prescriptions: validPrescriptions,
      notes: notes.trim(),
      doctorName: user?.name || 'Dr. Unknown',
      generatedAt: new Date().toISOString()
    };

    saveDoctorReport(patient.id, doctorReport);
    
    toast.success('Report saved successfully! Patient consultation completed.');
    
    // Reset form
    resetForm();
    setStep('patient-list');
    loadPatients();
  };

  const resetForm = () => {
    setPatient(null);
    setPatientId('');
    setFinalDiagnosis('');
    setNotes('');
    setPrescriptions([{ medicine: '', dosage: '', duration: '', instructions: '' }]);
  };

  const printReport = () => {
    if (!patient || !patient.doctorReport) return;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Medical Report - ${patient.name}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; line-height: 1.6; }
              .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 20px; margin-bottom: 20px; }
              .section { margin: 20px 0; }
              .prescription { border: 1px solid #ccc; padding: 10px; margin: 10px 0; }
              table { width: 100%; border-collapse: collapse; }
              th, td { border: 1px solid #ccc; padding: 8px; text-left; }
              th { background-color: #f5f5f5; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>CuraVox Healthcare</h1>
              <h2>Medical Report</h2>
            </div>
            
            <div class="section">
              <h3>Patient Information</h3>
              <p><strong>Patient ID:</strong> ${patient.id}</p>
              <p><strong>Name:</strong> ${patient.name}</p>
              <p><strong>Age:</strong> ${patient.age} years</p>
              <p><strong>Gender:</strong> ${patient.gender}</p>
              <p><strong>Contact:</strong> ${patient.contact}</p>
              <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>

            <div class="section">
              <h3>AI Summary</h3>
              <p><strong>Reported Symptoms:</strong> ${patient.aiSummary?.symptoms.join(', ')}</p>
              <p><strong>Preliminary Diagnosis:</strong> ${patient.aiSummary?.preliminaryDiagnosis}</p>
            </div>

            <div class="section">
              <h3>Doctor's Assessment</h3>
              <p><strong>Final Diagnosis:</strong> ${patient.doctorReport.finalDiagnosis}</p>
              <p><strong>Doctor:</strong> ${patient.doctorReport.doctorName}</p>
              ${patient.doctorReport.notes ? `<p><strong>Notes:</strong> ${patient.doctorReport.notes}</p>` : ''}
            </div>

            <div class="section">
              <h3>Prescriptions</h3>
              ${patient.doctorReport.prescriptions.length > 0 ? `
                <table>
                  <tr>
                    <th>Medicine</th>
                    <th>Dosage</th>
                    <th>Duration</th>
                    <th>Instructions</th>
                  </tr>
                  ${patient.doctorReport.prescriptions.map(p => `
                    <tr>
                      <td>${p.medicine}</td>
                      <td>${p.dosage}</td>
                      <td>${p.duration}</td>
                      <td>${p.instructions}</td>
                    </tr>
                  `).join('')}
                </table>
              ` : '<p>No prescriptions provided.</p>'}
            </div>

            <div class="section" style="margin-top: 40px;">
              <p><strong>Generated on:</strong> ${new Date().toLocaleString()}</p>
              <p style="font-size: 12px; color: #666;">This report was generated by CuraVox AI-powered healthcare system.</p>
            </div>

            <script>window.print(); window.close();</script>
          </body>
        </html>
      `);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <UserCheck className="h-8 w-8 text-purple-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Doctor Dashboard</h1>
                <p className="text-sm text-gray-600">Welcome back, {user.name}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {step !== 'patient-list' && (
                <Button onClick={() => { resetForm(); setStep('patient-list'); }} variant="outline" size="sm">
                  Back to List
                </Button>
              )}
              <Button onClick={() => setStep('patient-search')} variant="outline" size="sm">
                Search Patient
              </Button>
              <Button onClick={handleLogout} variant="outline" size="sm">
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Patient List */}
        {step === 'patient-list' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-3xl font-bold text-gray-900">Patients Ready for Review</h2>
              <Badge variant="secondary">{patients.length} pending</Badge>
            </div>

            {patients.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <UserCheck className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-medium text-gray-900 mb-2">No Patients Pending</h3>
                  <p className="text-gray-600 mb-4">
                    All patients have been reviewed or no consultations are ready yet.
                  </p>
                  <Button onClick={() => setStep('patient-search')} variant="outline">
                    Search Specific Patient
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {patients.map((patient) => (
                  <Card key={patient.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => selectPatient(patient)}>
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start">
                        <div className="space-y-2">
                          <div className="flex items-center space-x-3">
                            <h3 className="text-xl font-semibold text-gray-900">{patient.name}</h3>
                            <Badge variant="outline">Age {patient.age}</Badge>
                            <Badge variant="secondary">{patient.gender}</Badge>
                          </div>
                          <p className="text-sm font-mono text-gray-600">ID: {patient.id}</p>
                          <p className="text-gray-700">{patient.reasonForVisit}</p>
                          <p className="text-sm text-gray-500">
                            Consultation completed: {new Date(patient.aiSummary?.generatedAt || '').toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge variant="default">Ready for Review</Badge>
                          <p className="text-sm text-gray-500 mt-2">
                            {patient.aiSummary?.symptoms.length || 0} symptoms reported
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Patient Search */}
        {step === 'patient-search' && (
          <div className="max-w-md mx-auto">
            <Card>
              <CardHeader>
                <CardTitle>Search Patient</CardTitle>
                <CardDescription>
                  Enter a Patient ID to review their consultation summary.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePatientSearch} className="space-y-4">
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
                  <Button type="submit" className="w-full">
                    Search Patient
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Patient Review */}
        {step === 'review' && patient && patient.aiSummary && (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Patient Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Patient Information</span>
                  {patient.doctorReport && (
                    <Button onClick={printReport} variant="outline" size="sm">
                      <Printer className="h-4 w-4 mr-2" />
                      Print Report
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Patient ID</Label>
                    <p className="font-mono">{patient.id}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Name</Label>
                    <p className="font-medium">{patient.name}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Age & Gender</Label>
                    <p>{patient.age} years, {patient.gender}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* AI Summary */}
            <Card>
              <CardHeader>
                <CardTitle>AI Consultation Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Reported Symptoms</Label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {patient.aiSummary.symptoms.map((symptom, index) => (
                      <Badge key={index} variant="secondary">{symptom}</Badge>
                    ))}
                  </div>
                </div>
                
                <div>
                  <Label className="text-sm font-medium text-gray-600">AI Preliminary Diagnosis</Label>
                  <p className="mt-1 p-3 bg-blue-50 rounded-lg text-blue-900">{patient.aiSummary.preliminaryDiagnosis}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">Conversation Log</Label>
                  <ScrollArea className="h-40 w-full border rounded-lg p-3 mt-1">
                    <div className="space-y-2">
                      {patient.aiSummary.conversationLog.map((message) => (
                        <div key={message.id} className={`text-sm ${message.type === 'ai' ? 'text-blue-700' : 'text-gray-900'}`}>
                          <strong>{message.type === 'ai' ? 'AI:' : 'Patient:'}</strong> {message.message}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </CardContent>
            </Card>

            {/* Doctor's Assessment */}
            <Card>
              <CardHeader>
                <CardTitle>Doctor's Assessment</CardTitle>
                <CardDescription>
                  Provide your final diagnosis and treatment plan.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <Label htmlFor="diagnosis">Final Diagnosis *</Label>
                  <Textarea
                    id="diagnosis"
                    value={finalDiagnosis}
                    onChange={(e) => setFinalDiagnosis(e.target.value)}
                    placeholder="Enter your final diagnosis based on the AI summary and your medical expertise..."
                    className="min-h-[100px]"
                    required
                  />
                </div>

                <Separator />

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <Label>Prescriptions</Label>
                    <Button onClick={addPrescription} variant="outline" size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Medicine
                    </Button>
                  </div>
                  
                  <div className="space-y-4">
                    {prescriptions.map((prescription, index) => (
                      <Card key={index} className="p-4">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          <div>
                            <Label htmlFor={`medicine-${index}`}>Medicine</Label>
                            <Input
                              id={`medicine-${index}`}
                              value={prescription.medicine}
                              onChange={(e) => updatePrescription(index, 'medicine', e.target.value)}
                              placeholder="Medicine name"
                            />
                          </div>
                          <div>
                            <Label htmlFor={`dosage-${index}`}>Dosage</Label>
                            <Input
                              id={`dosage-${index}`}
                              value={prescription.dosage}
                              onChange={(e) => updatePrescription(index, 'dosage', e.target.value)}
                              placeholder="e.g., 500mg"
                            />
                          </div>
                          <div>
                            <Label htmlFor={`duration-${index}`}>Duration</Label>
                            <Input
                              id={`duration-${index}`}
                              value={prescription.duration}
                              onChange={(e) => updatePrescription(index, 'duration', e.target.value)}
                              placeholder="e.g., 7 days"
                            />
                          </div>
                          <div className="flex items-end">
                            <Button
                              onClick={() => removePrescription(index)}
                              variant="outline"
                              size="sm"
                              disabled={prescriptions.length === 1}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="mt-4">
                          <Label htmlFor={`instructions-${index}`}>Instructions</Label>
                          <Input
                            id={`instructions-${index}`}
                            value={prescription.instructions}
                            onChange={(e) => updatePrescription(index, 'instructions', e.target.value)}
                            placeholder="e.g., Take after meals, twice daily"
                          />
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>

                <div>
                  <Label htmlFor="notes">Additional Notes</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any additional notes, recommendations, or follow-up instructions..."
                    className="min-h-[80px]"
                  />
                </div>

                <Button onClick={handleSaveReport} className="w-full bg-purple-600 hover:bg-purple-700">
                  <FileText className="h-4 w-4 mr-2" />
                  Save Report & Complete Consultation
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}