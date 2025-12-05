import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { LogOut, Plus, Printer, Users } from 'lucide-react';
import { getCurrentUser, logout, hasRole } from '@/lib/auth';
import { savePatient, getPatients } from '@/lib/api';
import { Patient } from '@/lib/types';
import { toast } from 'sonner';

export default function ReceptionistDashboard() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: '',
    contact: '',
    reasonForVisit: ''
  });

  const user = getCurrentUser();

  useEffect(() => {
    if (!hasRole('receptionist')) {
      navigate('/');
      return;
    }
    loadPatients();
  }, [navigate]);

  const loadPatients = () => {
    setPatients(getPatients());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newPatient = savePatient({
      name: formData.name,
      age: parseInt(formData.age),
      gender: formData.gender as 'Male' | 'Female' | 'Other',
      contact: formData.contact,
      reasonForVisit: formData.reasonForVisit
    });

    toast.success(`Patient registered successfully! ID: ${newPatient.id}`);
    
    // Reset form
    setFormData({
      name: '',
      age: '',
      gender: '',
      contact: '',
      reasonForVisit: ''
    });
    setShowForm(false);
    loadPatients();

    // Show printable slip
    printPatientSlip(newPatient);
  };

  const printPatientSlip = (patient: Patient) => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Patient Slip - ${patient.id}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              .slip { border: 2px solid #000; padding: 20px; max-width: 400px; }
              .header { text-align: center; margin-bottom: 20px; }
              .info { margin: 10px 0; }
              .patient-id { font-size: 24px; font-weight: bold; text-align: center; margin: 20px 0; }
            </style>
          </head>
          <body>
            <div class="slip">
              <div class="header">
                <h2>CuraVox Healthcare</h2>
                <p>Patient Registration Slip</p>
              </div>
              <div class="patient-id">ID: ${patient.id}</div>
              <div class="info"><strong>Name:</strong> ${patient.name}</div>
              <div class="info"><strong>Date:</strong> ${new Date().toLocaleDateString()}</div>
              <div class="info"><strong>Time:</strong> ${new Date().toLocaleTimeString()}</div>
              <div class="info"><strong>Reason:</strong> ${patient.reasonForVisit}</div>
              <hr>
              <p style="text-align: center; font-size: 12px;">
                Please keep this slip and use the Patient ID for your consultation.
              </p>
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'registered':
        return <Badge variant="secondary">Registered</Badge>;
      case 'in_consultation':
        return <Badge variant="default">In Consultation</Badge>;
      case 'completed':
        return <Badge variant="outline" className="border-green-500 text-green-700">Completed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Users className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Receptionist Dashboard</h1>
                <p className="text-sm text-gray-600">Welcome back, {user.name}</p>
              </div>
            </div>
            <Button onClick={handleLogout} variant="outline" size="sm">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-gray-900">Patient Management</h2>
          <Button onClick={() => setShowForm(!showForm)} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            {showForm ? 'Cancel' : 'Add New Patient'}
          </Button>
        </div>

        {showForm && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Register New Patient</CardTitle>
              <CardDescription>
                Fill in the patient details to generate a unique ID and registration slip.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="age">Age *</Label>
                  <Input
                    id="age"
                    type="number"
                    min="1"
                    max="120"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="gender">Gender *</Label>
                  <Select value={formData.gender} onValueChange={(value) => setFormData({ ...formData, gender: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="contact">Contact Number *</Label>
                  <Input
                    id="contact"
                    type="tel"
                    value={formData.contact}
                    onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="reason">Reason for Visit *</Label>
                  <Textarea
                    id="reason"
                    value={formData.reasonForVisit}
                    onChange={(e) => setFormData({ ...formData, reasonForVisit: e.target.value })}
                    placeholder="Brief description of the patient's concern..."
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700">
                    Register Patient & Generate Slip
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Patients Table */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Patients</CardTitle>
            <CardDescription>
              View and manage patient registrations for today.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                      No patients registered yet. Click "Add New Patient" to get started.
                    </TableCell>
                  </TableRow>
                ) : (
                  patients.map((patient) => (
                    <TableRow key={patient.id}>
                      <TableCell className="font-mono text-sm">{patient.id}</TableCell>
                      <TableCell className="font-medium">{patient.name}</TableCell>
                      <TableCell>{patient.age}</TableCell>
                      <TableCell>{patient.contact}</TableCell>
                      <TableCell>{getStatusBadge(patient.status)}</TableCell>
                      <TableCell>{new Date(patient.createdAt).toLocaleString()}</TableCell>
                      <TableCell>
                        <Button
                          onClick={() => printPatientSlip(patient)}
                          variant="outline"
                          size="sm"
                        >
                          <Printer className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}