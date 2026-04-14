// store/library.store.ts
import { create } from 'zustand';

// ── Types ─────────────────────────────────────────────────────────────────────

export type BookStatus = 'reading' | 'completed' | 'want';

export interface Book {
  id:        string;
  title:     string;
  author:    string;
  coverUrl:  string | null;
  progress:  number;       // 0-100
  status:    BookStatus;
  startDate: string | null;
  endDate:   string | null;
  rating:    number;       // 1-5
  notes:     string;
  createdAt: number;
}

export interface Course {
  id:        string;
  title:     string;
  platform:  string;
  progress:  number;
  status:    'active' | 'completed' | 'paused';
  createdAt: number;
}

export interface Hobby {
  id:          string;
  name:        string;
  icon:        string;
  weeklyHours: number;
  loggedHours: number;
  createdAt:   number;
}

// ── State ─────────────────────────────────────────────────────────────────────

interface LibraryState {
  activeTab:  'books' | 'courses' | 'hobbies';
  books:      Book[];
  courses:    Course[];
  hobbies:    Hobby[];
  yearlyGoal: number;
  isLoading:  boolean;

  setActiveTab:  (t: 'books' | 'courses' | 'hobbies') => void;
  setBooks:      (b: Book[]) => void;
  addBook:       (b: Book) => void;
  updateBook:    (id: string, patch: Partial<Book>) => void;
  deleteBook:    (id: string) => void;
  setCourses:    (c: Course[]) => void;
  addCourse:     (c: Course) => void;
  updateCourse:  (id: string, patch: Partial<Course>) => void;
  setHobbies:    (h: Hobby[]) => void;
  addHobby:      (h: Hobby) => void;
  updateHobby:   (id: string, patch: Partial<Hobby>) => void;
  setYearlyGoal: (n: number) => void;
  setLoading:    (v: boolean) => void;
  clearAll:      () => void;
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useLibraryStore = create<LibraryState>((set) => ({
  activeTab:  'books',
  books:      [],
  courses:    [],
  hobbies:    [],
  yearlyGoal: 12,
  isLoading:  false,

  setActiveTab:  (activeTab) => set({ activeTab }),
  setBooks:      (books)     => set({ books }),
  addBook:       (b)         => set((s) => ({ books: [b, ...s.books] })),
  updateBook:    (id, patch) => set((s) => ({
    books: s.books.map((b) => (b.id === id ? { ...b, ...patch } : b)),
  })),
  deleteBook:    (id)        => set((s) => ({
    books: s.books.filter((b) => b.id !== id),
  })),
  setCourses:    (courses)   => set({ courses }),
  addCourse:     (c)         => set((s) => ({ courses: [c, ...s.courses] })),
  updateCourse:  (id, patch) => set((s) => ({
    courses: s.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
  })),
  setHobbies:    (hobbies)   => set({ hobbies }),
  addHobby:      (h)         => set((s) => ({ hobbies: [h, ...s.hobbies] })),
  updateHobby:   (id, patch) => set((s) => ({
    hobbies: s.hobbies.map((h) => (h.id === id ? { ...h, ...patch } : h)),
  })),
  setYearlyGoal: (n)         => set({ yearlyGoal: n }),
  setLoading:    (v)         => set({ isLoading: v }),
  clearAll:      ()          => set({ books: [], courses: [], hobbies: [] }),
}));
