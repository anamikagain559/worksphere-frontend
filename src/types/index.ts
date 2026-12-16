export type TenantRole =
  | "WORKSPACE_OWNER"
  | "WORKSPACE_ADMIN"
  | "PROJECT_MANAGER"
  | "MEMBER"
  | "GUEST";

export type SubscriptionTier = "FREE" | "GROWTH" | "ENTERPRISE";

export type TaskType = "EPIC" | "STORY" | "TASK" | "SUBTASK";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface IUser {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  jobTitle?: string;
  timezone?: string;
  role: "SUPER_ADMIN" | "USER";
}

export interface ITenant {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  ownerId: string;
  branding: {
    logoUrl?: string;
    primaryColor: string;
    accentColor: string;
  };
  settings: {
    timezone: string;
    locale: string;
    dateFormat: string;
    currency: string;
    allowGuestPortals: boolean;
  };
  subscriptionTier: SubscriptionTier;
  subscriptionStatus: string;
  quotas: {
    maxMembers: number;
    maxActiveProjects: number;
    maxStorageMB: number;
    usedStorageMB: number;
  };
}

export interface IWorkspaceMembership {
  membershipId: string;
  role: TenantRole;
  tenant: ITenant;
}

export interface IBoardColumn {
  key: string;
  label: string;
  order: number;
  wipLimit: number;
  color: string;
  isLocked?: boolean;
}

export interface IProject {
  _id: string;
  tenantId: string;
  name: string;
  key: string;
  description?: string;
  status: "ACTIVE" | "ON_HOLD" | "COMPLETED" | "ARCHIVED";
  columns: IBoardColumn[];
  taskCounter: number;
  startDate?: string;
  targetEndDate?: string;
  isClientVisible: boolean;
  leadId?: IUser;
  createdAt?: string;
}

export interface ISprint {
  _id: string;
  tenantId: string;
  projectId: string;
  name: string;
  goal?: string;
  status: "PLANNED" | "ACTIVE" | "COMPLETED";
  startDate?: string;
  endDate?: string;
  committedPoints: number;
  completedPoints: number;
  taskCount?: number;
  completedTaskCount?: number;
  totalPoints?: number;
  donePoints?: number;
}

export interface ITaskComment {
  _id: string;
  authorId: string;
  authorName: string;
  body: string;
  mentions: string[];
  isClientComment?: boolean;
  createdAt: string;
}

export interface ITask {
  _id: string;
  tenantId: string;
  projectId: string;
  sprintId?: string;
  parentId?: { _id: string; issueKey: string; title: string; type: TaskType } | string;
  issueKey: string;
  title: string;
  description?: string;
  type: TaskType;
  status: string;
  priority: TaskPriority;
  storyPoints: number;
  order: number;
  assigneeId?: IUser;
  reporterId?: IUser;
  labels: string[];
  blocks?: Array<{ _id: string; issueKey: string; title: string; status: string }>;
  isBlockedBy?: Array<{ _id: string; issueKey: string; title: string; status: string }>;
  dueDate?: string;
  estimatedHours?: number;
  isClientVisible: boolean;
  comments: ITaskComment[];
  createdAt?: string;
}

export interface ITimeLog {
  _id: string;
  projectId: { _id: string; name: string; key: string } | string;
  taskId: { _id: string; issueKey: string; title: string } | string;
  userId: IUser;
  description?: string;
  startTime: string;
  endTime?: string;
  durationMinutes: number;
  isRunning: boolean;
  isBillable: boolean;
  hourlyRate: number;
  billableAmount: number;
}

export interface IAuditLog {
  _id: string;
  actorName: string;
  actorEmail: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  summary: string;
  createdAt: string;
}

export interface IGuestPortal {
  _id: string;
  projectId: { _id: string; name: string; key: string; status: string };
  title: string;
  clientName: string;
  clientEmail?: string;
  token: string;
  accessMode: "READ_ONLY" | "COMMENT_ONLY";
  isActive: boolean;
  expiresAt?: string;
  createdAt: string;
}

export interface IWebhook {
  _id: string;
  name: string;
  targetUrl: string;
  secret: string;
  events: string[];
  isActive: boolean;
  lastDeliveredAt?: string;
  lastStatusCode?: number;
}

export interface INotification {
  _id: string;
  eventType: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface PresenceUser {
  userId: string;
  name: string;
  email: string;
  socketId: string;
  activeTaskId?: string;
}
