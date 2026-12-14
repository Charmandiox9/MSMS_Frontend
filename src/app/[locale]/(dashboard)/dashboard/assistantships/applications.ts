export const applicationEndpoint = "/academic/assistantship-applications";

export const applicationStatuses = ["PENDING", "APPROVED", "REJECTED"] as const;
export type ApplicationStatus = (typeof applicationStatuses)[number];

export type ApplicationAssignment = {
  id: string;
  semesterId: string;
  courseName: string;
  nrc: string;
  teacherName: string;
};

export type ApplicationItem = {
  id: string;
  name: string;
  subject: string;
  submittedAt: string;
  status: ApplicationStatus;
  studentId: string | null;
  assistantshipId: string | null;
  semesterId: string | null;
  teachingAssignmentId: string | null;
  selectionTeacherId: string | null;
  assignment: ApplicationAssignment | null;
};

export type ApplicationDetail = ApplicationItem & {
  studentEmail: string;
  rut: string;
  phone: string;
  submittedCareer: string;
  address: string;
  motivation: string;
  ppa: string;
  inductionCertificateStored?: boolean;
  inductionCertificateContentType?: string | null;
  inductionCertificateUrl: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  notification: "NOT_REQUESTED" | "PENDING" | "SENT" | "FAILED";
  student: {
    id: string;
    name: string;
    email: string | null;
    career: { id: string; name: string } | null;
  } | null;
};

export type ApplicationPage = { items: ApplicationItem[]; hasMore: boolean };

export type AssistantshipLoadPreview = {
  state:
    | "PENDING"
    | "NO_APPROVALS"
    | "INCOMPLETE"
    | "READY"
    | "STALE"
    | "CONFIRMED"
    | "SENDING"
    | "FAILED"
    | "SENT"
    | "UNKNOWN";
  semesterName: string;
  revision: string;
  rows: {
    id: string;
    course: string;
    nrc: string;
    startsOn: string;
    endsOn: string;
    months: { month: string; scheduledMinutes: number; amountClp: number }[];
    totalAmountClp: number;
  }[];
  totalAmountClp: number;
  pendingCount: number;
  incompleteCount: number;
  hasRecipient: boolean;
  sentAt: string | null;
};
