// Predefined subject lists for different class types

const subjectLists = {
  // Classes I-X: Limited subjects
  'I': [
    { name: 'Bangla', type: 'main', applicableClassLevels: ['I'] },
    { name: 'English', type: 'main', applicableClassLevels: ['I'] },
    { name: 'Mathematics', type: 'main', applicableClassLevels: ['I'] },
    { name: 'Science', type: 'main', applicableClassLevels: ['I'] },
    { name: 'Social Studies', type: 'main', applicableClassLevels: ['I'] },
    { name: 'Religion', type: 'main', applicableClassLevels: ['I'] },
    { name: 'Arts', type: 'optional', applicableClassLevels: ['I'] },
    { name: 'Physical Education', type: 'optional', applicableClassLevels: ['I'] }
  ],
  'II': [
    { name: 'Bangla', type: 'main', applicableClassLevels: ['II'] },
    { name: 'English', type: 'main', applicableClassLevels: ['II'] },
    { name: 'Mathematics', type: 'main', applicableClassLevels: ['II'] },
    { name: 'Science', type: 'main', applicableClassLevels: ['II'] },
    { name: 'Social Studies', type: 'main', applicableClassLevels: ['II'] },
    { name: 'Religion', type: 'main', applicableClassLevels: ['II'] },
    { name: 'Arts', type: 'optional', applicableClassLevels: ['II'] },
    { name: 'Physical Education', type: 'optional', applicableClassLevels: ['II'] }
  ],
  'III': [
    { name: 'Bangla', type: 'main', applicableClassLevels: ['III'] },
    { name: 'English', type: 'main', applicableClassLevels: ['III'] },
    { name: 'Mathematics', type: 'main', applicableClassLevels: ['III'] },
    { name: 'Science', type: 'main', applicableClassLevels: ['III'] },
    { name: 'Social Studies', type: 'main', applicableClassLevels: ['III'] },
    { name: 'Religion', type: 'main', applicableClassLevels: ['III'] },
    { name: 'Arts', type: 'optional', applicableClassLevels: ['III'] },
    { name: 'Physical Education', type: 'optional', applicableClassLevels: ['III'] }
  ],
  'IV': [
    { name: 'Bangla', type: 'main', applicableClassLevels: ['IV'] },
    { name: 'English', type: 'main', applicableClassLevels: ['IV'] },
    { name: 'Mathematics', type: 'main', applicableClassLevels: ['IV'] },
    { name: 'Science', type: 'main', applicableClassLevels: ['IV'] },
    { name: 'Social Studies', type: 'main', applicableClassLevels: ['IV'] },
    { name: 'Religion', type: 'main', applicableClassLevels: ['IV'] },
    { name: 'Arts', type: 'optional', applicableClassLevels: ['IV'] },
    { name: 'Physical Education', type: 'optional', applicableClassLevels: ['IV'] }
  ],
  'V': [
    { name: 'Bangla', type: 'main', applicableClassLevels: ['V'] },
    { name: 'English', type: 'main', applicableClassLevels: ['V'] },
    { name: 'Mathematics', type: 'main', applicableClassLevels: ['V'] },
    { name: 'Science', type: 'main', applicableClassLevels: ['V'] },
    { name: 'Social Studies', type: 'main', applicableClassLevels: ['V'] },
    { name: 'Religion', type: 'main', applicableClassLevels: ['V'] },
    { name: 'Arts', type: 'optional', applicableClassLevels: ['V'] },
    { name: 'Physical Education', type: 'optional', applicableClassLevels: ['V'] }
  ],
  'VI': [
    { name: 'Bangla', type: 'main', applicableClassLevels: ['VI'] },
    { name: 'English', type: 'main', applicableClassLevels: ['VI'] },
    { name: 'Mathematics', type: 'main', applicableClassLevels: ['VI'] },
    { name: 'Science', type: 'main', applicableClassLevels: ['VI'] },
    { name: 'Social Studies', type: 'main', applicableClassLevels: ['VI'] },
    { name: 'Religion', type: 'main', applicableClassLevels: ['VI'] },
    { name: 'Arts', type: 'optional', applicableClassLevels: ['VI'] },
    { name: 'Physical Education', type: 'optional', applicableClassLevels: ['VI'] }
  ],
  'VII': [
    { name: 'Bangla', type: 'main', applicableClassLevels: ['VII'] },
    { name: 'English', type: 'main', applicableClassLevels: ['VII'] },
    { name: 'Mathematics', type: 'main', applicableClassLevels: ['VII'] },
    { name: 'Science', type: 'main', applicableClassLevels: ['VII'] },
    { name: 'Social Studies', type: 'main', applicableClassLevels: ['VII'] },
    { name: 'Religion', type: 'main', applicableClassLevels: ['VII'] },
    { name: 'Arts', type: 'optional', applicableClassLevels: ['VII'] },
    { name: 'Physical Education', type: 'optional', applicableClassLevels: ['VII'] }
  ],
  'VIII': [
    { name: 'Bangla', type: 'main', applicableClassLevels: ['VIII'] },
    { name: 'English', type: 'main', applicableClassLevels: ['VIII'] },
    { name: 'Mathematics', type: 'main', applicableClassLevels: ['VIII'] },
    { name: 'Science', type: 'main', applicableClassLevels: ['VIII'] },
    { name: 'Social Studies', type: 'main', applicableClassLevels: ['VIII'] },
    { name: 'Religion', type: 'main', applicableClassLevels: ['VIII'] },
    { name: 'Arts', type: 'optional', applicableClassLevels: ['VIII'] },
    { name: 'Physical Education', type: 'optional', applicableClassLevels: ['VIII'] }
  ],
  'IX': [
    { name: 'Bangla', type: 'main', applicableClassLevels: ['IX'] },
    { name: 'English', type: 'main', applicableClassLevels: ['IX'] },
    { name: 'Mathematics', type: 'main', applicableClassLevels: ['IX'] },
    { name: 'Science', type: 'main', applicableClassLevels: ['IX'] },
    { name: 'Social Studies', type: 'main', applicableClassLevels: ['IX'] },
    { name: 'Religion', type: 'main', applicableClassLevels: ['IX'] },
    { name: 'Arts', type: 'optional', applicableClassLevels: ['IX'] },
    { name: 'Physical Education', type: 'optional', applicableClassLevels: ['IX'] }
  ],
  'X': [
    { name: 'Bangla', type: 'main', applicableClassLevels: ['X'] },
    { name: 'English', type: 'main', applicableClassLevels: ['X'] },
    { name: 'Mathematics', type: 'main', applicableClassLevels: ['X'] },
    { name: 'Science', type: 'main', applicableClassLevels: ['X'] },
    { name: 'Social Studies', type: 'main', applicableClassLevels: ['X'] },
    { name: 'Religion', type: 'main', applicableClassLevels: ['X'] },
    { name: 'Arts', type: 'optional', applicableClassLevels: ['X'] },
    { name: 'Physical Education', type: 'optional', applicableClassLevels: ['X'] }
  ],
  // HSC: All subjects with papers
  'HSC': [
    { name: 'Bangla 1st Paper', type: 'main', papers: '1st', applicableClassLevels: ['HSC'] },
    { name: 'Bangla 2nd Paper', type: 'main', papers: '2nd', applicableClassLevels: ['HSC'] },
    { name: 'English 1st Paper', type: 'main', papers: '1st', applicableClassLevels: ['HSC'] },
    { name: 'English 2nd Paper', type: 'main', papers: '2nd', applicableClassLevels: ['HSC'] },
    { name: 'Mathematics', type: 'main', applicableClassLevels: ['HSC'] },
    { name: 'Physics', type: 'main', applicableClassLevels: ['HSC'] },
    { name: 'Chemistry', type: 'main', applicableClassLevels: ['HSC'] },
    { name: 'Biology', type: 'main', applicableClassLevels: ['HSC'] },
    { name: 'Social Studies', type: 'main', applicableClassLevels: ['HSC'] },
    { name: 'Religion', type: 'main', applicableClassLevels: ['HSC'] },
    { name: 'ICT', type: 'optional', applicableClassLevels: ['HSC'] },
    { name: 'Physical Education', type: 'optional', applicableClassLevels: ['HSC'] },
    { name: 'Economics', type: 'optional', applicableClassLevels: ['HSC'] },
    { name: 'Statistics', type: 'optional', applicableClassLevels: ['HSC'] }
  ]
};

module.exports = subjectLists;