export type TimeOfDay = "morning" | "evening";

export type Run = {
  id: string;
  location: string;
  distance: number;
  time_of_day: TimeOfDay;
  run_date: string;
  image_url: string | null;
  created_at?: string;
};

export type RunInsert = Omit<Run, "id" | "created_at">;
