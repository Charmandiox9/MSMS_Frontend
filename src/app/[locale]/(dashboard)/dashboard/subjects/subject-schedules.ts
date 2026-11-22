import { apiFetch } from "@/lib/api";
import { fetchAllTeachers } from "@/lib/teachers";

export type Instructor = { id: string; name: string; email: string };
type CareerTag = { id: string; code: string; name: string };

export type ScheduleRow = {
  id: string;
  nrc: string;
  day: string;
  block: string;
  course: {
    code: string | null;
    name: string;
    curriculumCourses?: { curriculumVersion: { career: CareerTag } }[];
  };
  semester: { name: string };
  teachers: Instructor[];
  kind?: "COURSE" | "ASSISTANTSHIP";
  assistantshipNrc?: string | null;
  assistant?: { name: string; email: string };
  location?: string | null;
  startsOn?: string;
  endsOn?: string | null;
  startsAtMinute?: number;
  endsAtMinute?: number;
};

export type Subject = {
  nrc: string;
  name: string;
  entries: ScheduleRow[];
  semester: string;
  teachers: Instructor[];
  careers: CareerTag[];
};

export const SCHEDULE_DAYS = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
] as const;

export const SCHEDULE_BLOCKS = ["A", "B", "C", "C2", "D", "E", "F", "G", "H"] as const;

export async function fetchSchedules(): Promise<ScheduleRow[]> {
  const [schedules, teachers] = await Promise.all([
    apiFetch<Omit<ScheduleRow, "teachers">[]>("/academic/courses"),
    fetchAllTeachers(),
  ]);
  const instructorsByNrc = new Map<string, Instructor[]>();
  for (const teacher of teachers) {
    for (const assignment of teacher.assignments) {
      const instructors = instructorsByNrc.get(assignment.nrc) ?? [];
      if (!instructors.some((instructor) => instructor.id === teacher.id)) {
        instructors.push({ id: teacher.id, name: teacher.name, email: teacher.email });
      }
      instructorsByNrc.set(assignment.nrc, instructors);
    }
  }
  return schedules.map((schedule) => ({
    ...schedule,
    teachers: instructorsByNrc.get(schedule.nrc) ?? [],
  }));
}

export function groupSubjects(rows: ScheduleRow[]): Subject[] {
  const grouped = new Map<string, Subject>();
  for (const row of rows) {
    const subject = grouped.get(row.nrc) ?? {
      nrc: row.nrc,
      name: row.course.name,
      entries: [],
      semester: row.semester.name,
      teachers: row.teachers,
      careers: [],
    };
    subject.entries.push(row);
    for (const { curriculumVersion: { career } } of row.course.curriculumCourses ?? []) {
      if (!subject.careers.some((tag) => tag.id === career.id)) subject.careers.push(career);
    }
    grouped.set(row.nrc, subject);
  }
  return [...grouped.values()].sort((a, b) => a.name.localeCompare(b.name));
}
