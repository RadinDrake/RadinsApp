export type DiaryMood = 'great' | 'good' | 'okay' | 'low' | 'stressed' | null;

export interface DiaryEntry {
  id: string;
  /** Local calendar date key: "YYYY-MM-DD" */
  date: string;
  /** Optional headline for the day */
  title: string;
  /** Full saved diary text for this day; new additions append here */
  content: string;
  mood: DiaryMood;
  additionsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DiaryData {
  entries: DiaryEntry[];
  includeTimestamps: boolean;
}
