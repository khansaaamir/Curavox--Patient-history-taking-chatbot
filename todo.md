# CuraVox Healthcare Assistant - Development Plan

## MVP Implementation Strategy
Building a simplified but functional version focusing on core workflow:

### Core Files to Create (8 files max):

1. **src/pages/Landing.tsx** - Main landing page with role navigation
2. **src/pages/ReceptionistDashboard.tsx** - Patient registration and ID generation
3. **src/pages/PatientDashboard.tsx** - Voice chatbot interface with AI interaction
4. **src/pages/DoctorDashboard.tsx** - Review reports and add prescriptions
5. **src/pages/AdminDashboard.tsx** - Basic user management
6. **src/components/VoiceChatbot.tsx** - Voice interaction component
7. **src/lib/api.ts** - API service functions and mock data
8. **src/lib/auth.ts** - Authentication utilities

### Simplified MVP Features:
- **Authentication**: Simple localStorage-based auth (no Firebase for MVP)
- **Database**: localStorage for patient data persistence
- **AI Integration**: Mock AI responses (no actual OpenAI for MVP)
- **Voice**: Web Speech API for basic voice recognition
- **Languages**: English only for MVP
- **Reports**: Simple structured text reports

### Workflow Implementation:
1. Landing page with 4 role buttons
2. Receptionist: Add patient → Generate ID → Print slip
3. Patient: Enter ID → Voice chat → Generate summary
4. Doctor: Review summary → Add prescription → Generate final report
5. Admin: View all patients and basic management

### Technical Stack:
- React + TypeScript + Tailwind CSS
- React Router for navigation
- Web Speech API for voice
- localStorage for data persistence
- Framer Motion for animations
- shadcn/ui components for UI

This approach ensures a working demo that demonstrates the complete workflow while keeping complexity manageable.