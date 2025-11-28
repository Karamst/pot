import React, { useState, useCallback, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  CheckSquare, 
  Timer, 
  BarChart2, 
  Users, 
  Plus, 
  Languages, 
  Sparkles, 
  Calendar as CalendarIcon,
  Wand2,
  Trophy,
  Calendar,
  BookOpen,
  Bell,
  Menu,
  X,
  GraduationCap,
  Brain
} from 'lucide-react';
import { 
  Task, 
  UserStats, 
  Language, 
  ViewState, 
  Subtask,
  ClassSession,
  FlashcardSet
} from './types';
import { TRANSLATIONS, INITIAL_TASKS, TASK_COLORS, INITIAL_SCHEDULE, INITIAL_FLASHCARDS } from './constants';
import { extractTasksFromText, generateSubtasks } from './services/geminiService';
import { FocusTimer } from './components/FocusTimer';
import { WeeklyProgressChart } from './components/Charts';
import { TaskCard } from './components/TaskCard';
import { CalendarView } from './components/CalendarView';
import { ScheduleView } from './components/ScheduleView';
import { TaskModal } from './components/TaskModal';
import { ClassModal } from './components/ClassModal';
import { GPACalculator } from './components/GPACalculator';
import { FlashcardsView } from './components/FlashcardsView';

// --- Main App Component ---

const App: React.FC = () => {
  // State
  const [lang, setLang] = useState<Language>('ar'); // Default to Arabic
  const [view, setView] = useState<ViewState>('dashboard');
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [schedule, setSchedule] = useState<ClassSession[]>(INITIAL_SCHEDULE);
  const [flashcardSets, setFlashcardSets] = useState<FlashcardSet[]>(INITIAL_FLASHCARDS);

  const [stats, setStats] = useState<UserStats>({
    points: 1250,
    level: 5,
    completedTasks: 12,
    streakDays: 3,
  });
  
  // UI State
  const [isSmartAddOpen, setIsSmartAddOpen] = useState(false);
  const [smartInputText, setSmartInputText] = useState('');
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [processingSubtaskId, setProcessingSubtaskId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modal State for Manual Task Add/Edit
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [newTaskDate, setNewTaskDate] = useState<Date | undefined>(undefined);

  // Modal State for Classes
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassSession | null>(null);

  // Notifications
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const t = TRANSLATIONS[lang];
  const isRTL = lang === 'ar';

  // Toggle Language
  const toggleLang = () => {
    setLang(prev => prev === 'en' ? 'ar' : 'en');
  };

  // Notification Logic
  const requestNotificationPermission = async () => {
    if (!("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setNotificationsEnabled(true);
      // Play a silent sound to unlock audio context on iOS/Android if possible
      playNotificationSound(true); 
    }
  };

  const playNotificationSound = (silent = false) => {
    if (!audioRef.current) {
        // Simple beep sound (base64)
        const audio = new Audio("data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU"); 
        audioRef.current = audio;
    }
    if (!silent && audioRef.current) {
        audioRef.current.play().catch(e => console.log("Audio play failed", e));
        // Vibrate
        if (navigator.vibrate) {
            navigator.vibrate([200, 100, 200]);
        }
    }
  };

  useEffect(() => {
    // Check for classes every minute
    const interval = setInterval(() => {
        if (!notificationsEnabled) return;

        const now = new Date();
        const day = now.getDay(); // 0-6
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const currentTimeInMinutes = hours * 60 + minutes;

        schedule.forEach(session => {
            if (session.dayOfWeek !== day) return;
            
            const [sh, sm] = session.startTime.split(':').map(Number);
            const sessionStartInMinutes = sh * 60 + sm;
            
            // Notify 10 minutes before
            const diff = sessionStartInMinutes - currentTimeInMinutes;
            
            if (diff === 10) {
                 new Notification(t.classStarting, {
                     body: `${session.courseName} ${t.in} 10 ${t.minutes}. ${session.room ? `@ ${session.room}` : ''}`,
                     icon: '/icon.png' // Placeholder
                 });
                 playNotificationSound();
            }
        });

    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [schedule, notificationsEnabled, t]);


  // Task Management
  const toggleTask = useCallback((id: string) => {
    setTasks(prev => prev.map(task => {
      if (task.id === id) {
        const isCompleting = !task.completed;
        if (isCompleting) {
          // Add Points
          setStats(s => ({ ...s, points: s.points + 100, completedTasks: s.completedTasks + 1 }));
        } else {
          setStats(s => ({ ...s, points: s.points - 100, completedTasks: s.completedTasks - 1 }));
        }
        return { ...task, completed: isCompleting };
      }
      return task;
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  }, []);

  // Class Management
  const handleSaveClass = (session: Partial<ClassSession>) => {
    if (editingClass) {
        setSchedule(prev => prev.map(s => s.id === editingClass.id ? { ...s, ...session } as ClassSession : s));
    } else {
        const newClass: ClassSession = {
            id: Date.now().toString(),
            courseName: session.courseName || 'New Course',
            instructor: session.instructor || '',
            dayOfWeek: session.dayOfWeek || 0,
            startTime: session.startTime || '09:00',
            endTime: session.endTime || '10:00',
            room: session.room,
            color: session.color || TASK_COLORS[0]
        };
        setSchedule(prev => [...prev, newClass]);
    }
  };

  const deleteClass = (id: string) => {
      setSchedule(prev => prev.filter(c => c.id !== id));
  };

  // Handle Edit Request
  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setNewTaskDate(undefined);
    setIsTaskModalOpen(true);
  };

  // Handle Create Request for Date
  const handleAddTaskForDate = (date: Date) => {
    setEditingTask(null);
    setNewTaskDate(date);
    setIsTaskModalOpen(true);
  };

  // Handle Save (Create or Update)
  const handleSaveTask = (taskData: Partial<Task>) => {
    if (editingTask) {
      // Update existing
      setTasks(prev => prev.map(t => 
        t.id === editingTask.id ? { ...t, ...taskData } as Task : t
      ));
    } else {
      // Create new
      const newTask: Task = {
        id: Date.now().toString(),
        title: taskData.title || 'New Task',
        description: taskData.description || '',
        priority: taskData.priority!,
        dueDate: taskData.dueDate,
        completed: false,
        subtasks: [],
        tags: [],
        color: taskData.color || TASK_COLORS[0]
      };
      setTasks(prev => [...prev, newTask]);
    }
    setIsTaskModalOpen(false);
  };

  // Flashcard Set Management
  const handleUpdateSet = (updatedSet: FlashcardSet) => {
    setFlashcardSets(prev => prev.map(s => s.id === updatedSet.id ? updatedSet : s));
  };

  const handleDeleteSet = (setId: string) => {
    setFlashcardSets(prev => prev.filter(s => s.id !== setId));
  };

  // AI Actions
  const handleSmartAdd = async () => {
    if (!smartInputText.trim()) return;
    setIsProcessingAI(true);
    
    const extracted = await extractTasksFromText(smartInputText);
    
    const newTasks: Task[] = extracted.map(item => ({
      id: Date.now().toString() + Math.random().toString(),
      title: item.title,
      description: item.description,
      priority: item.priority,
      completed: false,
      dueDate: new Date().toISOString(),
      subtasks: [],
      tags: [],
      color: TASK_COLORS[0] // Default color for AI extracted tasks
    }));

    setTasks(prev => [...newTasks, ...prev]);
    setIsProcessingAI(false);
    setSmartInputText('');
    setIsSmartAddOpen(false);
  };

  const handleGenerateSubtasks = async (taskId: string, title: string) => {
    setProcessingSubtaskId(taskId);
    const subs = await generateSubtasks(title);
    
    const newSubtasks: Subtask[] = subs.map((s, i) => ({
      id: `${taskId}-sub-${i}`,
      title: s,
      completed: false
    }));

    setTasks(prev => prev.map(t => 
      t.id === taskId ? { ...t, subtasks: newSubtasks } : t
    ));
    setProcessingSubtaskId(null);
  };

  // Views
  const SidebarItem = ({ id, icon: Icon, label }: { id: ViewState, icon: any, label: string }) => (
    <button
      onClick={() => { setView(id); setMobileMenuOpen(false); }}
      className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group ${
        view === id 
          ? 'bg-brand-50 text-brand-700 font-bold shadow-sm' 
          : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
      }`}
    >
      <Icon size={22} className={`transition-colors ${view === id ? 'text-brand-600' : 'text-gray-400 group-hover:text-gray-600'}`} strokeWidth={view === id ? 2.5 : 2} />
      <span className="text-sm tracking-wide">{label}</span>
      {view === id && <div className={`ml-auto w-1.5 h-1.5 rounded-full bg-brand-500 ${isRTL ? 'mr-auto ml-0' : 'ml-auto'}`}></div>}
    </button>
  );

  const StatCard = ({ label, value, icon: Icon, colorClass, iconColorClass }: any) => (
    <div className={`p-5 rounded-2xl shadow-soft border border-white/50 relative overflow-hidden transition-transform hover:-translate-y-1 ${colorClass}`}>
      <div className="flex justify-between items-start z-10 relative">
        <div>
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 opacity-80">{label}</p>
          <p className="text-3xl font-extrabold text-gray-800">{value}</p>
        </div>
        <div className={`p-3 rounded-xl ${iconColorClass} bg-opacity-15 backdrop-blur-sm`}>
          <Icon size={24} className={iconColorClass.replace('bg-', 'text-')} />
        </div>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen bg-gray-50 flex font-sans ${isRTL ? 'font-cairo' : 'font-sans'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      
      {/* Sidebar - Desktop */}
      <aside className={`w-72 bg-white border-r border-gray-100 fixed h-full z-40 flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.02)] transition-transform duration-300 lg:translate-x-0 ${mobileMenuOpen ? 'translate-x-0' : (isRTL ? 'translate-x-full' : '-translate-x-full')}`}>
        <div className="h-24 flex items-center px-8 relative">
          <div className="w-10 h-10 bg-gradient-to-br from-brand-600 to-brand-700 rounded-xl flex items-center justify-center mr-3 rtl:ml-3 rtl:mr-0 shadow-glow shadow-brand-500/30">
            <CheckSquare className="text-white" size={22} strokeWidth={2.5} />
          </div>
          <div>
             <span className="text-2xl font-extrabold text-gray-900 tracking-tight block leading-none">TaskCampus</span>
             <span className="text-[10px] font-bold text-brand-600 uppercase tracking-widest">Student Pro</span>
          </div>
          <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden absolute right-4 rtl:left-4 top-8 text-gray-400">
             <X size={24} />
          </button>
        </div>

        <nav className="px-4 py-2 space-y-1.5 flex-1 overflow-y-auto custom-scrollbar">
          <div className="px-4 pb-2 text-xs font-bold text-gray-400 uppercase tracking-wider">Menu</div>
          <SidebarItem id="dashboard" icon={LayoutDashboard} label={t.dashboard} />
          <SidebarItem id="schedule" icon={BookOpen} label={t.schedule} />
          <SidebarItem id="tasks" icon={CheckSquare} label={t.tasks} />
          <SidebarItem id="calendar" icon={CalendarIcon} label={t.calendar} />
          
          <div className="mt-6 px-4 pb-2 text-xs font-bold text-gray-400 uppercase tracking-wider">Tools</div>
          <SidebarItem id="study" icon={Brain} label={t.studyTools} />
          <SidebarItem id="grades" icon={GraduationCap} label={t.grades} />
          <SidebarItem id="focus" icon={Timer} label={t.focusMode} />
          <SidebarItem id="analytics" icon={BarChart2} label={t.analytics} />
        </nav>

        {/* Gamification Widget */}
        <div className="p-6 mt-auto">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-5 text-white shadow-lg relative overflow-hidden group cursor-pointer">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
               <Trophy size={80} />
            </div>
            <div className="flex items-center gap-3 mb-3 relative z-10">
              <div className="p-2 bg-yellow-400/20 rounded-lg backdrop-blur-sm border border-yellow-400/30">
                <Trophy size={20} className="text-yellow-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-300">{t.level} {stats.level}</p>
                <p className="text-lg font-bold">{stats.points} XP</p>
              </div>
            </div>
            <div className="w-full bg-gray-700/50 rounded-full h-2 relative z-10 overflow-hidden">
              <div className="bg-brand-400 h-2 rounded-full transition-all duration-1000 ease-out" style={{ width: '65%' }}></div>
            </div>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-gray-900/50 z-30 lg:hidden backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}></div>
      )}

      {/* Mobile Nav - Floating Glass Dock */}
      <div className="lg:hidden fixed bottom-6 left-4 right-4 h-16 glass rounded-2xl z-50 flex justify-evenly items-center shadow-lg shadow-gray-200/50 px-2 pb-safe">
        <button onClick={() => setView('dashboard')} className={`p-2 rounded-xl transition-all ${view === 'dashboard' ? 'text-brand-600 bg-brand-50' : 'text-gray-400'}`}>
          <LayoutDashboard size={24} strokeWidth={view === 'dashboard' ? 2.5 : 2} />
        </button>
        <button onClick={() => setView('schedule')} className={`p-2 rounded-xl transition-all ${view === 'schedule' ? 'text-brand-600 bg-brand-50' : 'text-gray-400'}`}>
          <BookOpen size={24} strokeWidth={view === 'schedule' ? 2.5 : 2} />
        </button>
        
        <div className="relative -top-8">
          <button 
            onClick={() => setIsSmartAddOpen(true)}
            className="w-14 h-14 bg-gradient-to-tr from-brand-600 to-brand-500 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-brand-500/40 transform transition-transform hover:scale-105 active:scale-95 border-4 border-gray-50"
          >
            <Sparkles size={24} fill="white" />
          </button>
        </div>

        <button onClick={() => setView('tasks')} className={`p-2 rounded-xl transition-all ${view === 'tasks' ? 'text-brand-600 bg-brand-50' : 'text-gray-400'}`}>
          <CheckSquare size={24} strokeWidth={view === 'tasks' ? 2.5 : 2} />
        </button>
        <button onClick={() => setView('study')} className={`p-2 rounded-xl transition-all ${view === 'study' ? 'text-brand-600 bg-brand-50' : 'text-gray-400'}`}>
          <Brain size={24} strokeWidth={view === 'study' ? 2.5 : 2} />
        </button>
      </div>

      {/* Main Content */}
      <main className={`flex-1 transition-all duration-300 lg:ms-72 p-4 md:p-8 pb-32`}>
        {/* Header */}
        <header className="flex justify-between items-center mb-8 sticky top-0 bg-gray-50/90 backdrop-blur-sm z-20 py-2">
          <div className="flex items-center gap-3">
             <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden w-10 h-10 bg-white border border-gray-200 rounded-xl flex items-center justify-center text-gray-600">
                <Menu size={20} />
             </button>
             <div>
               <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">{t[view] || view}</h1>
               {view === 'dashboard' && <p className="text-gray-500 text-sm font-medium">{t.welcome}</p>}
             </div>
          </div>
          <div className="flex items-center gap-3">
             {/* Notification Toggle */}
             <button 
                onClick={requestNotificationPermission}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                    notificationsEnabled 
                    ? 'bg-brand-100 text-brand-600' 
                    : 'bg-white border border-gray-200 text-gray-400 hover:text-gray-600'
                }`}
                title={notificationsEnabled ? t.notificationsEnabled : t.enableNotifications}
             >
                 <Bell size={20} className={notificationsEnabled ? 'fill-current' : ''} />
             </button>

            <button onClick={toggleLang} className="h-10 px-4 bg-white border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-all flex items-center gap-2 font-bold text-xs shadow-sm">
              <Languages size={16} />
              <span>{lang.toUpperCase()}</span>
            </button>
            <button 
              onClick={() => setIsSmartAddOpen(true)}
              className="hidden md:flex items-center gap-2 h-10 px-5 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors shadow-lg shadow-gray-900/20 font-medium text-sm"
            >
              <Sparkles size={16} className="text-brand-300" />
              {t.smartAdd}
            </button>
          </div>
        </header>

        {/* View Switcher */}
        <div className="max-w-7xl mx-auto">
          {view === 'dashboard' && (
            <div className="space-y-6">
              {/* Stats Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                <StatCard 
                  label={t.completed} 
                  value={stats.completedTasks} 
                  icon={CheckSquare} 
                  colorClass="bg-white"
                  iconColorClass="text-emerald-500 bg-emerald-500" 
                />
                <StatCard 
                  label={t.points} 
                  value={stats.points} 
                  icon={Trophy} 
                  colorClass="bg-white"
                  iconColorClass="text-amber-500 bg-amber-500" 
                />
                <StatCard 
                  label={t.totalTasks} 
                  value={tasks.length} 
                  icon={Calendar} 
                  colorClass="bg-white"
                  iconColorClass="text-blue-500 bg-blue-500" 
                />
                <StatCard 
                  label={t.focusHours} 
                  value="14.2" 
                  icon={Timer} 
                  colorClass="bg-white"
                  iconColorClass="text-brand-500 bg-brand-500" 
                />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 space-y-6">
                   <WeeklyProgressChart lang={lang} t={t} />
                   
                   <div>
                    <div className="flex justify-between items-end mb-4 px-1">
                      <h2 className="text-lg font-bold text-gray-900">{t.upcoming}</h2>
                      <button onClick={() => setView('tasks')} className="text-sm text-brand-600 font-semibold hover:text-brand-700">View All</button>
                    </div>
                    <div className="space-y-4">
                      {tasks.filter(t => !t.completed).slice(0, 3).map(task => (
                        <TaskCard 
                          key={task.id} 
                          task={task} 
                          onToggle={toggleTask} 
                          onDelete={deleteTask}
                          onAddSubtasks={handleGenerateSubtasks}
                          onEdit={handleEditTask}
                          t={t}
                          isProcessingSubtasks={processingSubtaskId === task.id}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Smart Add Promo */}
                  <div className="bg-gradient-to-br from-brand-600 to-brand-700 rounded-3xl p-8 text-white shadow-xl shadow-brand-500/20 relative overflow-hidden">
                    <div className="absolute -top-10 -right-10 p-4 opacity-10 rotate-12">
                      <Sparkles size={150} />
                    </div>
                    <div className="relative z-10">
                      <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mb-4 border border-white/20">
                         <Wand2 size={24} className="text-white" />
                      </div>
                      <h3 className="text-2xl font-bold mb-2">{t.smartAdd}</h3>
                      <p className="text-brand-100 text-sm mb-6 leading-relaxed">{t.smartAddDesc}</p>
                      <button 
                        onClick={() => setIsSmartAddOpen(true)}
                        className="w-full py-3.5 bg-white text-brand-700 font-bold rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95"
                      >
                        {t.extractTasks}
                      </button>
                    </div>
                  </div>

                  {/* Study Tools Promo */}
                   <div 
                     onClick={() => setView('study')}
                     className="bg-white rounded-3xl p-6 border border-gray-100 shadow-soft cursor-pointer hover:shadow-md transition-all group"
                   >
                     <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-purple-100 rounded-lg text-purple-600">
                           <Brain size={20} />
                        </div>
                        <h3 className="font-bold text-gray-900">{t.studyTools}</h3>
                     </div>
                     <p className="text-sm text-gray-500 mb-4">Master your subjects with AI Flashcards.</p>
                     <div className="flex items-center text-sm font-bold text-purple-600 group-hover:underline">
                        Start Learning <span className={`mx-1 ${isRTL ? 'rotate-180' : ''}`}>→</span>
                     </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {view === 'tasks' && (
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                 <h2 className="font-bold text-gray-700">All Tasks ({tasks.length})</h2>
                 <button 
                    onClick={() => handleAddTaskForDate(new Date())}
                    className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 text-white rounded-xl hover:bg-brand-700 shadow-lg shadow-brand-500/30 transition-all active:scale-95 font-medium text-sm"
                 >
                   <Plus size={18} />
                   {t.createTask}
                 </button>
              </div>
               
               {tasks.length === 0 ? (
                 <div className="text-center py-20">
                   <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                      <CheckSquare size={40} className="text-gray-300" />
                   </div>
                   <h3 className="text-lg font-bold text-gray-700">No tasks found</h3>
                   <p className="text-gray-500 mt-2">Try using Smart Add to import from your syllabus!</p>
                 </div>
               ) : (
                  <div className="space-y-4">
                    {tasks.map(task => (
                      <TaskCard 
                        key={task.id} 
                        task={task} 
                        onToggle={toggleTask} 
                        onDelete={deleteTask}
                        onAddSubtasks={handleGenerateSubtasks}
                        onEdit={handleEditTask}
                        t={t}
                        isProcessingSubtasks={processingSubtaskId === task.id}
                      />
                    ))}
                  </div>
               )}
            </div>
          )}

          {view === 'calendar' && (
            <div className="max-w-5xl mx-auto">
              <CalendarView 
                tasks={tasks} 
                lang={lang} 
                t={t}
                onToggle={toggleTask}
                onDelete={deleteTask}
                onAddSubtasks={handleGenerateSubtasks}
                onEdit={handleEditTask}
                onAddTaskForDate={handleAddTaskForDate}
                processingSubtaskId={processingSubtaskId}
              />
            </div>
          )}

          {view === 'schedule' && (
            <div className="max-w-6xl mx-auto">
               <ScheduleView
                 schedule={schedule}
                 lang={lang}
                 t={t}
                 onAddClass={() => { setEditingClass(null); setIsClassModalOpen(true); }}
                 onEditClass={(session) => { setEditingClass(session); setIsClassModalOpen(true); }}
               />
            </div>
          )}

          {view === 'grades' && (
            <GPACalculator t={t} lang={lang} />
          )}

          {view === 'study' && (
            <FlashcardsView 
               t={t} 
               lang={lang} 
               sets={flashcardSets} 
               onAddSet={(newSet) => setFlashcardSets([...flashcardSets, newSet])}
               onUpdateSet={handleUpdateSet}
               onDeleteSet={handleDeleteSet}
            />
          )}

          {view === 'focus' && (
            <div className="flex justify-center pt-8">
              <FocusTimer t={t} />
            </div>
          )}

          {view === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {/* Removed redundant wrapping card since WeeklyProgressChart is already a card */}
                 <WeeklyProgressChart lang={lang} t={t} />
              </div>
            </div>
          )}
          
          {view === 'groups' && (
             <div className="text-center py-32 bg-white rounded-3xl border border-dashed border-gray-200 shadow-soft">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Users size={32} className="text-gray-300" />
                </div>
                <h3 className="text-xl font-bold text-gray-800">{t.groups}</h3>
                <p className="text-gray-500 mt-2">Study Groups feature coming in v2.0</p>
             </div>
          )}
        </div>
      </main>

      {/* Smart Add Modal */}
      {isSmartAddOpen && (
        <div className="fixed inset-0 bg-gray-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-md transition-opacity">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl p-8 transform transition-all scale-100 relative overflow-hidden">
             {/* Decorative background */}
             <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-brand-400 to-brand-600"></div>
            
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-brand-100 rounded-xl">
                  <Sparkles size={20} className="text-brand-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">{t.smartAdd}</h3>
              </div>
              <button onClick={() => setIsSmartAddOpen(false)} className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <p className="text-gray-500 mb-6 leading-relaxed">{t.smartAddDesc}</p>
            
            <div className="relative">
              <textarea
                value={smartInputText}
                onChange={(e) => setSmartInputText(e.target.value)}
                className="w-full h-48 p-5 border border-gray-200 rounded-2xl bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none resize-none text-base leading-relaxed transition-all placeholder:text-gray-400"
                placeholder={t.inputPlaceholder}
                disabled={isProcessingAI}
              />
              <div className="absolute bottom-4 right-4 text-xs text-gray-400 font-medium">
                 AI-Powered
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-8">
              <button 
                onClick={() => setIsSmartAddOpen(false)}
                className="px-6 py-3 text-gray-600 font-semibold hover:bg-gray-50 rounded-xl transition-colors"
                disabled={isProcessingAI}
              >
                {t.cancel}
              </button>
              <button 
                onClick={handleSmartAdd}
                disabled={isProcessingAI || !smartInputText.trim()}
                className="px-8 py-3 bg-brand-600 text-white font-bold rounded-xl hover:bg-brand-700 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-brand-500/30 active:scale-95"
              >
                {isProcessingAI ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {t.analyzing}
                  </>
                ) : (
                  <>
                    <Wand2 size={18} />
                    {t.extractTasks}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Task Modal */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSave={handleSaveTask}
        initialTask={editingTask}
        initialDate={newTaskDate}
        t={t}
        isRTL={isRTL}
      />

      {/* Class Schedule Modal */}
      <ClassModal 
        isOpen={isClassModalOpen}
        onClose={() => setIsClassModalOpen(false)}
        onSave={handleSaveClass}
        onDelete={deleteClass}
        initialClass={editingClass}
        t={t}
        lang={lang}
      />
    </div>
  );
};

export default App;