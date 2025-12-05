import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Stethoscope, Users, UserCheck, Shield, Mic } from 'lucide-react';
import { login } from '@/lib/auth';
import { toast } from 'sonner';

export default function Landing() {
  const navigate = useNavigate();
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [loginRole, setLoginRole] = useState<'receptionist' | 'doctor' | 'admin'>('receptionist');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = login(loginData.email, loginData.password);
    
    if (user && user.role === loginRole) {
      toast.success(`Welcome back, ${user.name}!`);
      setIsLoginOpen(false);
      navigate(`/${loginRole}`);
    } else {
      toast.error('Invalid credentials or wrong role selected');
    }
  };

  const openLogin = (role: 'receptionist' | 'doctor' | 'admin') => {
    setLoginRole(role);
    setIsLoginOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-blue-100 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-blue-600 to-green-600 p-2 rounded-xl">
                <Stethoscope className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
                  CuraVox
                </h1>
                <p className="text-sm text-gray-600">AI-Powered Healthcare Assistant</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Welcome to CuraVox
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Experience the future of healthcare with our AI-powered voice assistant that streamlines patient care from registration to prescription.
          </p>
        </div>

        {/* Role Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {/* Patient Card */}
          <Card className="hover:shadow-lg transition-all duration-300 border-green-200 hover:border-green-400">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto bg-green-100 p-3 rounded-full w-fit mb-3">
                <Mic className="h-8 w-8 text-green-600" />
              </div>
              <CardTitle className="text-green-700">Patient Portal</CardTitle>
              <CardDescription>
                No login required. Use your Patient ID to start voice consultation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => navigate('/patient')} 
                className="w-full bg-green-600 hover:bg-green-700"
              >
                Start Consultation
              </Button>
            </CardContent>
          </Card>

          {/* Receptionist Card */}
          <Card className="hover:shadow-lg transition-all duration-300 border-blue-200 hover:border-blue-400">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto bg-blue-100 p-3 rounded-full w-fit mb-3">
                <Users className="h-8 w-8 text-blue-600" />
              </div>
              <CardTitle className="text-blue-700">Receptionist</CardTitle>
              <CardDescription>
                Register new patients and manage appointments.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => openLogin('receptionist')} 
                variant="outline" 
                className="w-full border-blue-600 text-blue-600 hover:bg-blue-50"
              >
                Login
              </Button>
            </CardContent>
          </Card>

          {/* Doctor Card */}
          <Card className="hover:shadow-lg transition-all duration-300 border-purple-200 hover:border-purple-400">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto bg-purple-100 p-3 rounded-full w-fit mb-3">
                <UserCheck className="h-8 w-8 text-purple-600" />
              </div>
              <CardTitle className="text-purple-700">Doctor</CardTitle>
              <CardDescription>
                Review AI summaries and create prescriptions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => openLogin('doctor')} 
                variant="outline" 
                className="w-full border-purple-600 text-purple-600 hover:bg-purple-50"
              >
                Login
              </Button>
            </CardContent>
          </Card>

          {/* Admin Card */}
          <Card className="hover:shadow-lg transition-all duration-300 border-orange-200 hover:border-orange-400">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto bg-orange-100 p-3 rounded-full w-fit mb-3">
                <Shield className="h-8 w-8 text-orange-600" />
              </div>
              <CardTitle className="text-orange-700">Admin</CardTitle>
              <CardDescription>
                Manage system users and view analytics.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => openLogin('admin')} 
                variant="outline" 
                className="w-full border-orange-600 text-orange-600 hover:bg-orange-50"
              >
                Login
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Demo Credentials */}
        <div className="mt-12 max-w-2xl mx-auto">
          <Card className="bg-gray-50 border-gray-200">
            <CardHeader>
              <CardTitle className="text-center text-gray-700">Demo Credentials</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-gray-600">
              <p><strong>Receptionist:</strong> receptionist@curavox.com</p>
              <p><strong>Doctor:</strong> doctor@curavox.com</p>
              <p><strong>Admin:</strong> admin@curavox.com</p>
              <p><strong>Password for all:</strong> demo123</p>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Login Dialog */}
      <Dialog open={isLoginOpen} onOpenChange={setIsLoginOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="capitalize">{loginRole} Login</DialogTitle>
            <DialogDescription>
              Enter your credentials to access the {loginRole} dashboard.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={loginData.email}
                onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                placeholder={`${loginRole}@curavox.com`}
                required
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={loginData.password}
                onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                placeholder="demo123"
                required
              />
            </div>
            <Button type="submit" className="w-full">
              Login
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}