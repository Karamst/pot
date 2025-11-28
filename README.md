# TaskCampus - AI Student Companion 🎓

**TaskCampus** is a smart, bilingual (Arabic/English) task management and study platform designed specifically for students. It leverages Google's Gemini AI to automate task extraction, generate study materials, and help students stay organized.

![TaskCampus Hero](https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&q=80&w=1200&h=400)

## ✨ Key Features

- **🤖 AI Smart Add**: Paste your course syllabus or messy notes, and Gemini AI extracts actionable tasks with priorities automatically.
- **🧠 AI Flashcards**: Generate study flashcards instantly for any topic using AI. Features a "Spaced Repetition" style study mode.
- **📊 GPA Calculator**: Track your semester and cumulative GPA with support for credit hours and customizable grading scales.
- **🍅 Focus Mode**: Built-in Pomodoro timer to manage study sessions and breaks effectively.
- **📅 Smart Scheduling**: Manage class schedules and view tasks in a calendar or list view.
- **📈 Analytics**: Visual charts to track weekly progress and completion rates.
- **🌍 Bilingual**: Full support for **Arabic (RTL)** and **English (LTR)** interfaces.

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript
- **Styling**: Tailwind CSS (with Glassmorphism UI)
- **AI**: Google Gemini API (`@google/genai`)
- **Icons**: Lucide React
- **Charts**: Recharts

## 🚀 Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/TaskCampus-AI.git
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up API Key**
   - Create a `.env` file in the root directory.
   - Add your Gemini API key:
     ```env
     API_KEY=your_google_genai_api_key
     ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

## 📱 Screenshots

| Dashboard | Dark Mode |
|-----------|-----------|
| ![Dashboard](https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=400) | ![Dark](https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=400) |

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
