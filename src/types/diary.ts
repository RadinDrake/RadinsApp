export interface DiaryEntry {
  id: string;
  /** Local calendar date key: "YYYY-MM-DD" */
  date: string;
  /** Full saved diary text for this day; new additions append here */
  content: string;
  /** Daily takeaway / lesson learned for this day */
  lessonOfTheDay: string;
  additionsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DiaryData {
  entries: DiaryEntry[];
  includeTimestamps: boolean;
}
