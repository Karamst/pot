

export enum Priority {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  dueDate?: string; // ISO String
  priority: Priority;
  completed: boolean;
  subtasks: Subtask[];
  tags: string[];
  color?: string; // Hex code
}

export interface ClassSession {
  id: string;
  courseName: string;
  instructor: string;
  dayOfWeek: number; // 0 (Sun) - 6 (Sat)
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  room?: string;
  color: string;
}

export interface UserStats {
  points: number;
  level: number;
  completedTasks: number;
  streakDays: number;
}

// --- New Types for Updates ---

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  mastered: boolean;
}

export interface FlashcardSet {
  id: string;
  topic: string;
  cards: Flashcard[];
  color: string;
}

export interface GradeCourse {
  id: string;
  name: string;
  credits: number;
  grade: string; // A, A-, B+, etc.
}

export type Language = 'en' | 'ar';

export type ViewState = 'dashboard' | 'tasks' | 'focus' | 'analytics' | 'groups' | 'calendar' | 'schedule' | 'grades' | 'study';

export interface Translation {
  dashboard: string;
  tasks: string;
  focusMode: string;
  analytics: string;
  groups: string;
  calendar: string;
  schedule: string;
  grades: string;
  studyTools: string;
  smartAdd: string;
  smartAddDesc: string;
  points: string;
  level: string;
  upcoming: string;
  priority: string;
  completed: string;
  addTask: string;
  analyzing: string;
  generateSubtasks: string;
  startFocus: string;
  pause: string;
  reset: string;
  focusSession: string;
  breakTime: string;
  weeklyProgress: string;
  completionRate: string;
  totalTasks: string;
  focusHours: string;
  welcome: string;
  extractTasks: string;
  inputPlaceholder: string;
  cancel: string;
  save: string;
  high: string;
  medium: string;
  low: string;
  noTasksOnDate: string;
  editTask: string;
  createTask: string;
  titleLabel: string;
  descLabel: string;
  dateLabel: string;
  timeLabel: string;
  priorityLabel: string;
  colorLabel: string;
  addTaskForDate: string;
  courseName: string;
  instructor: string;
  room: string;
  day: string;
  startTime: string;
  endTime: string;
  addClass: string;
  editClass: string;
  enableNotifications: string;
  notificationsEnabled: string;
  classStarting: string;
  in: string;
  minutes: string;
  // GPA
  gpaCalculator: string;
  semesterGPA: string;
  cumulativeGPA: string;
  credits: string;
  grade: string;
  addCourse: string;
  calculate: string;
  // Flashcards
  flashcards: string;
  createFlashcards: string;
  topicLabel: string;
  generateWithAI: string;
  flip: string;
  mastered: string;
  practice: string;
  cardsCount: string;
  // Flashcards Study Mode
  studySession: string;
  needsPractice: string;
  gotIt: string;
  sessionComplete: string;
  youMastered: string;
  cardsOf: string;
  reviewAgain: string;
  backToSets: string;
  deleteSet: string;
  mastery: string;
  startStudying: string;
  flipCard: string;
}