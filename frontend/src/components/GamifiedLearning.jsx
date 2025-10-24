import { useState } from 'react';
import { motion } from 'framer-motion';

const GamifiedLearning = () => {
  const [currentSubject, setCurrentSubject] = useState('math');
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [streak, setStreak] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isCorrect, setIsCorrect] = useState(false);

  const subjects = {
    math: {
      name: 'Mathematics',
      icon: '🔢',
      color: 'from-blue-500 to-cyan-500',
      questions: [
        {
          question: 'What is 15 × 12?',
          options: ['180', '170', '160', '190'],
          correct: 0,
          explanation: '15 × 12 = 15 × (10 + 2) = 150 + 30 = 180'
        },
        {
          question: 'Solve: 2x + 5 = 17',
          options: ['x = 6', 'x = 7', 'x = 5', 'x = 8'],
          correct: 0,
          explanation: '2x + 5 = 17 → 2x = 12 → x = 6'
        },
        {
          question: 'What is the area of a circle with radius 5?',
          options: ['25π', '10π', '5π', '20π'],
          correct: 0,
          explanation: 'Area = πr² = π × 5² = 25π'
        }
      ]
    },
    science: {
      name: 'Science',
      icon: '🧪',
      color: 'from-green-500 to-emerald-500',
      questions: [
        {
          question: 'What is the chemical symbol for gold?',
          options: ['Au', 'Ag', 'Fe', 'Cu'],
          correct: 0,
          explanation: 'Gold\'s chemical symbol is Au (from Latin "aurum")'
        },
        {
          question: 'Which planet is known as the Red Planet?',
          options: ['Mars', 'Venus', 'Jupiter', 'Saturn'],
          correct: 0,
          explanation: 'Mars is called the Red Planet due to iron oxide on its surface'
        },
        {
          question: 'What is the powerhouse of the cell?',
          options: ['Mitochondria', 'Nucleus', 'Ribosome', 'Endoplasmic Reticulum'],
          correct: 0,
          explanation: 'Mitochondria produce energy for the cell through cellular respiration'
        }
      ]
    },
    english: {
      name: 'English',
      icon: '📚',
      color: 'from-purple-500 to-pink-500',
      questions: [
        {
          question: 'What is the synonym of "benevolent"?',
          options: ['Kind', 'Angry', 'Sad', 'Tired'],
          correct: 0,
          explanation: 'Benevolent means well-meaning and kind'
        },
        {
          question: 'Identify the correct sentence structure:',
          options: ['Subject-Verb-Object', 'Object-Subject-Verb', 'Verb-Subject-Object', 'Subject-Object-Verb'],
          correct: 0,
          explanation: 'Standard English sentence structure is Subject-Verb-Object'
        },
        {
          question: 'What type of word is "quickly"?',
          options: ['Adverb', 'Adjective', 'Noun', 'Verb'],
          correct: 0,
          explanation: 'Quickly describes how an action is performed, making it an adverb'
        }
      ]
    }
  };

  const currentSubjectData = subjects[currentSubject];
  const questions = currentSubjectData.questions;

  const handleAnswerSelect = (answerIndex) => {
    setSelectedAnswer(answerIndex);
    const correct = answerIndex === questions[currentQuestion].correct;
    setIsCorrect(correct);

    if (correct) {
      setScore(score + 10);
      setStreak(streak + 1);
      if (streak + 1 >= 3) {
        setLevel(level + 1);
      }
    } else {
      setStreak(0);
    }

    setShowResult(true);

    setTimeout(() => {
      setShowResult(false);
      setSelectedAnswer(null);
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
      } else {
        // Quiz completed
        setCurrentQuestion(0);
      }
    }, 2000);
  };

  const resetQuiz = () => {
    setScore(0);
    setLevel(1);
    setStreak(0);
    setCurrentQuestion(0);
    setShowResult(false);
    setSelectedAnswer(null);
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden">
      {/* Header */}
      <div className={`bg-gradient-to-r ${currentSubjectData.color} p-8 text-white`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <span className="text-4xl mr-4">{currentSubjectData.icon}</span>
            <div>
              <h2 className="text-3xl font-bold">{currentSubjectData.name} Challenge</h2>
              <p className="text-white/80">Test your knowledge and earn points!</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{score} pts</div>
            <div className="text-sm text-white/80">Level {level}</div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-6">
          <div className="flex justify-between text-sm mb-2">
            <span>Question {currentQuestion + 1} of {questions.length}</span>
            <span>🔥 Streak: {streak}</span>
          </div>
          <div className="w-full bg-white/20 rounded-full h-3">
            <div
              className="bg-white h-3 rounded-full transition-all duration-500"
              style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Subject Selector */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex justify-center space-x-4">
          {Object.entries(subjects).map(([key, subject]) => (
            <button
              key={key}
              onClick={() => {
                setCurrentSubject(key);
                resetQuiz();
              }}
              className={`px-6 py-3 rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 ${
                currentSubject === key
                  ? `bg-gradient-to-r ${subject.color} text-white shadow-lg`
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <span className="text-2xl mr-2">{subject.icon}</span>
              {subject.name}
            </button>
          ))}
        </div>
      </div>

      {/* Quiz Content */}
      <div className="p-8">
        <div className="text-center mb-8">
          <h3 className="text-2xl font-bold text-gray-800 mb-4">
            {questions[currentQuestion].question}
          </h3>
        </div>

        {/* Answer Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {questions[currentQuestion].options.map((option, index) => (
            <motion.button
              key={index}
              onClick={() => handleAnswerSelect(index)}
              disabled={showResult}
              className={`p-6 rounded-2xl text-left font-semibold transition-all duration-300 transform hover:scale-105 ${
                showResult
                  ? index === questions[currentQuestion].correct
                    ? 'bg-green-500 text-white shadow-lg'
                    : index === selectedAnswer
                    ? 'bg-red-500 text-white shadow-lg'
                    : 'bg-gray-100 text-gray-600'
                  : 'bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 text-gray-800 shadow-md hover:shadow-lg'
              }`}
              whileHover={!showResult ? { scale: 1.02 } : {}}
              whileTap={!showResult ? { scale: 0.98 } : {}}
            >
              <div className="flex items-center">
                <span className="text-2xl mr-3">
                  {index === questions[currentQuestion].correct && showResult ? '✅' :
                   index === selectedAnswer && showResult && !isCorrect ? '❌' :
                   '🔘'}
                </span>
                <span>{option}</span>
              </div>
            </motion.button>
          ))}
        </div>

        {/* Result Feedback */}
        {showResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-6 rounded-2xl text-center ${
              isCorrect
                ? 'bg-green-100 border border-green-200'
                : 'bg-red-100 border border-red-200'
            }`}
          >
            <div className="text-4xl mb-4">
              {isCorrect ? '🎉' : '😅'}
            </div>
            <h4 className={`text-xl font-bold mb-2 ${
              isCorrect ? 'text-green-800' : 'text-red-800'
            }`}>
              {isCorrect ? 'Correct!' : 'Not quite right'}
            </h4>
            <p className="text-gray-700 mb-4">
              {questions[currentQuestion].explanation}
            </p>
            {isCorrect && (
              <div className="text-green-600 font-semibold">
                +10 points earned! {streak >= 3 && '🔥 Hot streak!'}
              </div>
            )}
          </motion.div>
        )}

        {/* Achievement Badges */}
        <div className="mt-8 text-center">
          <div className="flex justify-center space-x-4">
            {level >= 1 && (
              <div className="bg-yellow-100 text-yellow-800 px-4 py-2 rounded-full text-sm font-semibold">
                🏆 Level {level}
              </div>
            )}
            {streak >= 3 && (
              <div className="bg-orange-100 text-orange-800 px-4 py-2 rounded-full text-sm font-semibold">
                🔥 {streak} Streak
              </div>
            )}
            {score >= 50 && (
              <div className="bg-purple-100 text-purple-800 px-4 py-2 rounded-full text-sm font-semibold">
                💎 High Scorer
              </div>
            )}
          </div>
        </div>

        {/* Reset Button */}
        <div className="text-center mt-8">
          <button
            onClick={resetQuiz}
            className="px-6 py-3 bg-gray-600 text-white rounded-xl hover:bg-gray-700 transition-colors duration-300"
          >
            🔄 Start Over
          </button>
        </div>
      </div>
    </div>
  );
};

export default GamifiedLearning;