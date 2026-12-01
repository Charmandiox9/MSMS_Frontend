import type { UserRole } from "@/components/dashboard/users/PreloadedUsersPanel";

export type Role = UserRole;
export type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  isActive: boolean;
  roles: Role[];
};
export type UserPage = {
  items: User[];
  roles: Role[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

const ROLE_PRIORITY: Record<string, number> = {
  SYSTEM_ADMIN: 1,
  ACADEMIC_SECRETARY: 2,
  TEACHING_SUPPORT_COORDINATOR: 3,
  ACADEMIC_PROCESS_ANALYST: 4,
};

export function sortRoles(roles: Role[]): Role[] {
  return [...roles].sort((a, b) => {
    const prioA = ROLE_PRIORITY[a.code] ?? 99;
    const prioB = ROLE_PRIORITY[b.code] ?? 99;
    if (prioA !== prioB) return prioA - prioB;
    return a.name.localeCompare(b.name);
  });
}

export function getRoleBadgeStyle(roleCode: string): string {
  switch (roleCode) {
    case "SYSTEM_ADMIN":
    case "ACADEMIC_SECRETARY":
      return "border-primary/30 bg-primary/10 text-primary";
    case "TEACHING_SUPPORT_COORDINATOR":
    case "ACADEMIC_PROCESS_ANALYST":
      return "border-primary/20 bg-selection text-primary";
    default:
      return "border-border bg-muted/60 text-foreground";
  }
}
