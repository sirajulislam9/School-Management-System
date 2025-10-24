import { useState, useRef, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { motion } from 'framer-motion';


const AIStudyAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'ai',
      content: 'Hello! I\'m your AI Study Assistant. I can help you with homework, explain concepts, create study plans, and answer questions. What subject would you like help with today?',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const quickTopics = [
    'Math Homework Help',
    'Science Concepts',
    'English Grammar',
    'History Facts',
    'Study Tips',
    'Exam Preparation'
  ];

  const aiResponses = {
    'Math Homework Help': 'I can help you solve math problems! Try asking me something like "Help me solve 2x + 5 = 17" or "Explain quadratic equations". What specific math problem are you working on?',
    'Science Concepts': 'Science is fascinating! I can explain physics, chemistry, biology, and more. For example, ask me about "photosynthesis" or "Newton\'s laws of motion". What science topic interests you?',
    'English Grammar': 'Let\'s improve your English! I can help with grammar rules, vocabulary, writing skills, and literature analysis. Try asking about "subject-verb agreement" or "how to write a thesis statement".',
    'History Facts': 'History comes alive with the right context! I can help you understand historical events, figures, and their impact. Ask me about specific periods, battles, or civilizations.',
    'Study Tips': 'Effective studying is a skill! I can teach you techniques like the Pomodoro method, active recall, spaced repetition, and how to create effective study plans. What study challenge are you facing?',
    'Exam Preparation': 'Exams can be stressful, but preparation is key! I can help you create study schedules, practice questions, review key concepts, and manage test anxiety. What exam are you preparing for?'
  };

  const handleSendMessage = async (message = inputMessage) => {
    if (!message.trim()) return;

    // Add user message
    const userMessage = {
      id: messages.length + 1,
      type: 'user',
      content: message,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    // Simulate AI response with more intelligent answers
    setTimeout(() => {
      let aiResponse = '';

      // Check for specific patterns and provide relevant responses
      if (message.toLowerCase().includes('math') || message.toLowerCase().includes('equation') || message.toLowerCase().includes('solve')) {
        aiResponse = 'Great! I love math problems. Let me help you solve that step by step. For equations like this, we need to isolate the variable. Let me show you the solution:\n\n2x + 5 = 17\n2x = 17 - 5\n2x = 12\nx = 12 ÷ 2\nx = 6\n\nThe answer is x = 6! Would you like me to explain any of these steps in more detail?';
      } else if (message.toLowerCase().includes('science') || message.toLowerCase().includes('physics') || message.toLowerCase().includes('chemistry')) {
        aiResponse = 'Science is amazing! Let me help you understand this concept. Could you be more specific about what you\'re studying? For example, are you learning about forces, chemical reactions, or biological processes? I can break down complex topics into simple, understandable explanations.';
      } else if (message.toLowerCase().includes('english') || message.toLowerCase().includes('grammar') || message.toLowerCase().includes('writing')) {
        aiResponse = 'Writing and grammar are essential skills! I can help you with sentence structure, punctuation, vocabulary building, and essay writing. What specific aspect of English would you like to work on? I can also help you proofread your writing or suggest improvements.';
      } else if (message.toLowerCase().includes('history') || message.toLowerCase().includes('historical')) {
        aiResponse = 'History helps us understand the present! I can help you learn about important events, figures, and their impact on society. What historical period or event are you interested in? I can provide timelines, key facts, and explain the significance of historical developments.';
      } else if (message.toLowerCase().includes('study') || message.toLowerCase().includes('exam') || message.toLowerCase().includes('test')) {
        aiResponse = 'Studying effectively is crucial for success! Here are some proven study techniques:\n\n1. **Active Recall**: Test yourself instead of re-reading\n2. **Spaced Repetition**: Review material at increasing intervals\n3. **Pomodoro Technique**: 25 minutes focused study + 5-minute break\n4. **Feynman Method**: Explain concepts in simple terms\n\nWhat subject are you studying for, and what specific challenges are you facing?';
      } else {
        aiResponse = aiResponses[message] || 'That\'s an interesting question! I\'m here to help you learn and understand any academic topic. Whether it\'s homework help, concept explanations, or study strategies, I\'ve got you covered. Could you tell me more specifically what you\'d like to work on? I can help with Math, Science, English, History, and general study skills.';
      }

      const aiMessage = {
        id: messages.length + 2,
        type: 'ai',
        content: aiResponse,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiMessage]);
      setIsTyping(false);
    }, 1500 + Math.random() * 1000);
  };

  const handleQuickTopic = (topic) => {
    handleSendMessage(topic);
  };

  return (
    <>
      {/* AI Assistant Button */}
      <motion.button
        className="fixed bottom-6 left-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white p-4 rounded-full shadow-2xl hover:shadow-3xl z-50 group"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="relative">
          <span className="text-2xl">🤖</span>
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
        </div>
        <div className="absolute left-full ml-3 bg-gray-800 text-white px-3 py-1 rounded-lg text-sm opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
          AI Study Assistant
        </div>
      </motion.button>

      {/* AI Assistant Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, x: -20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.8, x: -20 }}
            className="fixed bottom-24 left-6 w-96 h-[600px] bg-white rounded-3xl shadow-2xl border border-gray-200 z-40 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white p-6 rounded-t-3xl">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mr-4">
                  <span className="text-2xl">🤖</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg">AI Study Assistant</h3>
                  <p className="text-sm text-purple-100">Your 24/7 learning companion</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="px-3 py-1 bg-white/20 rounded-full text-xs">📚 Homework Help</span>
                <span className="px-3 py-1 bg-white/20 rounded-full text-xs">🧠 Concept Explanations</span>
                <span className="px-3 py-1 bg-white/20 rounded-full text-xs">📝 Study Plans</span>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs px-4 py-3 rounded-2xl shadow-md ${
                      message.type === 'user'
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-100 text-gray-800 border border-gray-200'
                    }`}
                  >
                    {message.type === 'ai' && (
                      <div className="flex items-center mb-2">
                        <span className="text-sm font-semibold text-purple-600">🤖 AI Assistant</span>
                      </div>
                    )}
                    <p className="text-sm leading-relaxed whitespace-pre-line">{message.content}</p>
                    <p className="text-xs opacity-70 mt-2">
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </motion.div>
              ))}

              {/* Typing Indicator */}
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="bg-gray-100 px-4 py-3 rounded-2xl border border-gray-200">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-purple-600 font-semibold">🤖 AI is thinking</span>
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Topics */}
            {messages.length === 1 && (
              <div className="px-6 pb-4">
                <p className="text-sm text-gray-600 mb-3">Quick topics to explore:</p>
                <div className="flex flex-wrap gap-2">
                  {quickTopics.map((topic) => (
                    <button
                      key={topic}
                      onClick={() => handleQuickTopic(topic)}
                      className="px-3 py-2 bg-purple-100 text-purple-700 rounded-xl text-sm hover:bg-purple-200 transition-colors"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="p-6 border-t border-gray-200">
              <div className="flex space-x-3">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Ask me anything about your studies..."
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-gray-50"
                />
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!inputMessage.trim() || isTyping}
                  className="bg-purple-600 text-white p-3 rounded-2xl hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="text-lg">🚀</span>
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center">
                Powered by advanced AI • Available 24/7 for your learning needs
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AIStudyAssistant;