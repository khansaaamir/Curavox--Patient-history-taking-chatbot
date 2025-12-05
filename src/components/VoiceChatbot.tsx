import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Mic, MicOff, Volume2, VolumeX, Stethoscope } from 'lucide-react';
import { ChatMessage } from '@/lib/types';
import { getAIResponse, speakText, initializeAIConversation, isConversationComplete } from '@/lib/api';
import { toast } from 'sonner';

interface VoiceChatbotProps {
  onConversationComplete: (messages: ChatMessage[]) => void;
}

export default function VoiceChatbot({ onConversationComplete }: VoiceChatbotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);
  const [conversationComplete, setConversationComplete] = useState(false);
  const [questionCount, setQuestionCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize speech recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognitionInstance = new SpeechRecognition();
      
      recognitionInstance.continuous = false;
      recognitionInstance.interimResults = false;
      recognitionInstance.lang = 'en-US';

      recognitionInstance.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        handleUserMessage(transcript);
      };

      recognitionInstance.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          toast.error('Microphone access denied. Please allow microphone access and try again.');
        } else {
          toast.error('Speech recognition error. Please try again.');
        }
      };

      recognitionInstance.onend = () => {
        setIsListening(false);
      };

      setRecognition(recognitionInstance);
    } else {
      toast.error('Speech recognition not supported in this browser. Please use Chrome, Edge, or Safari.');
    }

    // Initialize AI conversation
    initializeAIConversation();
    startConversation();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const startConversation = async () => {
    const welcomeMessage = "Hello! I'm Dr. AI, your virtual medical assistant. I'm here to help gather information about your symptoms so our doctor can provide you with the best care possible. Let's start - what brings you here today? Please tell me about any symptoms or concerns you're experiencing.";
    
    const aiMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'ai',
      message: welcomeMessage,
      timestamp: new Date().toISOString()
    };

    setMessages([aiMessage]);
    speakMessage(welcomeMessage);
  };

  const handleUserMessage = async (transcript: string) => {
    if (conversationComplete) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'patient',
      message: transcript,
      timestamp: new Date().toISOString()
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setIsAIThinking(true);

    try {
      // Get AI response using Gemini integration
      const aiResponse = await getAIResponse(transcript);
      
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        message: aiResponse,
        timestamp: new Date().toISOString()
      };

      const finalMessages = [...updatedMessages, aiMessage];
      setMessages(finalMessages);
      setQuestionCount(prev => prev + 1);

      // Check if conversation is complete
      if (isConversationComplete(aiResponse)) {
        setConversationComplete(true);
        setTimeout(() => {
          onConversationComplete(finalMessages);
        }, 2000); // Give time for the final message to be read
      }

      speakMessage(aiResponse);
    } catch (error) {
      console.error('Error getting AI response:', error);
      const errorMessage = "I apologize, but I'm having trouble processing your response. Could you please try again?";
      
      const errorAiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        message: errorMessage,
        timestamp: new Date().toISOString()
      };

      setMessages([...updatedMessages, errorAiMessage]);
      speakMessage(errorMessage);
      toast.error('Failed to get AI response. Please try again.');
    } finally {
      setIsAIThinking(false);
    }
  };

  const speakMessage = (text: string) => {
    setIsSpeaking(true);
    speakText(text);
    
    // Estimate speaking duration (more accurate calculation)
    const wordsPerMinute = 150;
    const words = text.split(' ').length;
    const estimatedDuration = (words / wordsPerMinute) * 60 * 1000;
    
    setTimeout(() => {
      setIsSpeaking(false);
    }, Math.max(estimatedDuration, 3000)); // Minimum 3 seconds
  };

  const startListening = () => {
    if (recognition && !isListening && !conversationComplete && !isSpeaking && !isAIThinking) {
      setIsListening(true);
      recognition.start();
    }
  };

  const stopListening = () => {
    if (recognition && isListening) {
      recognition.stop();
      setIsListening(false);
    }
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* AI Doctor Header */}
      <Card className="bg-gradient-to-r from-blue-50 to-green-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center space-x-3">
            <div className="bg-blue-600 p-2 rounded-full">
              <Stethoscope className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-blue-800">Dr. AI - Medical Consultation Assistant</span>
              <p className="text-sm font-normal text-blue-600 mt-1">
                Powered by Advanced AI • Question {questionCount}/8
              </p>
            </div>
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Conversation Area */}
      <Card className="shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <Mic className="h-5 w-5" />
              <span>Voice Medical Consultation</span>
            </CardTitle>
            <div className="flex space-x-2">
              <Badge variant={conversationComplete ? "default" : "secondary"}>
                {conversationComplete ? "Complete" : "In Progress"}
              </Badge>
              {isAIThinking && <Badge variant="outline">AI Thinking...</Badge>}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Messages */}
          <ScrollArea className="h-96 w-full border rounded-lg p-4 bg-gray-50">
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.type === 'patient' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] p-4 rounded-lg shadow-sm ${
                      message.type === 'patient'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-900 border border-gray-200'
                    }`}
                  >
                    <div className="flex items-start space-x-2">
                      {message.type === 'ai' && (
                        <div className="bg-green-100 p-1 rounded-full mt-1">
                          <Stethoscope className="h-3 w-3 text-green-600" />
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="text-sm leading-relaxed">{message.message}</p>
                        <span className={`text-xs mt-2 block ${
                          message.type === 'patient' ? 'text-blue-100' : 'text-gray-500'
                        }`}>
                          {message.type === 'ai' ? 'Dr. AI' : 'You'} • {new Date(message.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {isAIThinking && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-200 p-4 rounded-lg shadow-sm max-w-[85%]">
                    <div className="flex items-center space-x-2">
                      <div className="bg-green-100 p-1 rounded-full">
                        <Stethoscope className="h-3 w-3 text-green-600" />
                      </div>
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      </div>
                      <span className="text-sm text-gray-600">Dr. AI is analyzing your response...</span>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Controls */}
          <div className="flex justify-center space-x-4">
            {!conversationComplete && (
              <>
                <Button
                  onClick={isListening ? stopListening : startListening}
                  disabled={isSpeaking || isAIThinking}
                  size="lg"
                  className={`${
                    isListening 
                      ? 'bg-red-600 hover:bg-red-700 animate-pulse' 
                      : 'bg-green-600 hover:bg-green-700'
                  } px-8 py-3`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="h-5 w-5 mr-2" />
                      Stop Recording
                    </>
                  ) : (
                    <>
                      <Mic className="h-5 w-5 mr-2" />
                      Start Speaking
                    </>
                  )}
                </Button>

                <Button
                  onClick={isSpeaking ? stopSpeaking : () => {}}
                  disabled={!isSpeaking}
                  variant="outline"
                  size="lg"
                  className="px-8 py-3"
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="h-5 w-5 mr-2" />
                      Stop AI Voice
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-5 w-5 mr-2" />
                      AI Speaking
                    </>
                  )}
                </Button>
              </>
            )}
          </div>

          {/* Status */}
          <div className="text-center">
            {conversationComplete ? (
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <p className="text-green-800 font-medium mb-2">
                  ✅ Medical consultation completed successfully!
                </p>
                <p className="text-green-700 text-sm">
                  Dr. AI has gathered comprehensive information about your symptoms. 
                  Your detailed summary is being prepared for the doctor's review.
                </p>
              </div>
            ) : isAIThinking ? (
              <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                <p className="text-blue-800 font-medium">
                  🤔 Dr. AI is carefully analyzing your response and preparing the next question...
                </p>
              </div>
            ) : isListening ? (
              <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                <p className="text-red-800 font-medium">
                  🎤 Listening... Please speak clearly about your symptoms
                </p>
              </div>
            ) : isSpeaking ? (
              <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
                <p className="text-purple-800 font-medium">
                  🔊 Dr. AI is speaking... Please listen carefully
                </p>
              </div>
            ) : (
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                <p className="text-gray-700">
                  💡 Click "Start Speaking" to answer Dr. AI's questions about your health
                </p>
              </div>
            )}
          </div>

          {!conversationComplete && (
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h4 className="font-medium text-blue-900 mb-2">💡 Tips for Better Consultation:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Speak clearly and describe your symptoms in detail</li>
                <li>• Mention when symptoms started and how severe they are</li>
                <li>• Include any triggers or patterns you've noticed</li>
                <li>• Be honest about your medical history and current medications</li>
                <li>• Wait for Dr. AI to finish speaking before responding</li>
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}