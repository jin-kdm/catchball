import { v4 as uuidv4 } from 'uuid';
import type {
  Profile, Organization, OrgMembership, Project, ProjectMembership,
  Task, TaskEvent, TaskEventType, ChangeRequest, ChangeRequestField,
  ChangeRequestStatus, Notification, NotificationType, TaskStatus,
  HomeTabConfig,
} from './types';

// ========== In-memory Store with localStorage persistence ==========

interface StoreData {
  profiles: Profile[];
  organizations: Organization[];
  org_memberships: OrgMembership[];
  projects: Project[];
  project_memberships: ProjectMembership[];
  tasks: Task[];
  task_events: TaskEvent[];
  change_requests: ChangeRequest[];
  notifications: Notification[];
  // Auth
  current_user_id: string | null;
  // password store (email -> {userId, passwordHash})
  credentials: Record<string, { userId: string; password: string }>;
  // Home tab configs per user
  home_tab_configs: Record<string, HomeTabConfig[]>;
  // Last seen at per user (for "New!" badge)
  last_seen_at: Record<string, string>;
}

const STORAGE_KEY = 'task_manager_store';

function defaultData(): StoreData {
  return {
    profiles: [],
    organizations: [],
    org_memberships: [],
    projects: [],
    project_memberships: [],
    tasks: [],
    task_events: [],
    change_requests: [],
    notifications: [],
    current_user_id: null,
    credentials: {},
    home_tab_configs: {},
    last_seen_at: {},
  };
}

let _data: StoreData | null = null;

function getData(): StoreData {
  if (_data) return _data;
  if (typeof window === 'undefined') return defaultData();
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      _data = JSON.parse(raw);
      return _data!;
    } catch {
      // corrupted
    }
  }
  _data = defaultData();
  return _data;
}

function save() {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(getData()));
}

// ========== Auth ==========

export function register(email: string, password: string, displayName: string): { ok: boolean; error?: string } {
  const data = getData();
  if (data.credentials[email]) {
    return { ok: false, error: 'このメールアドレスは既に登録されています' };
  }
  const userId = uuidv4();
  data.credentials[email] = { userId, password };
  data.profiles.push({
    id: userId,
    display_name: displayName,
    created_at: new Date().toISOString(),
  });
  data.current_user_id = userId;
  save();
  return { ok: true };
}

export function login(email: string, password: string): { ok: boolean; error?: string } {
  const data = getData();
  const cred = data.credentials[email];
  if (!cred || cred.password !== password) {
    return { ok: false, error: 'メールアドレスまたはパスワードが正しくありません' };
  }
  data.current_user_id = cred.userId;
  save();
  return { ok: true };
}

export function logout() {
  const data = getData();
  data.current_user_id = null;
  save();
}

export function getCurrentUserId(): string | null {
  return getData().current_user_id;
}

export function getCurrentUser(): Profile | null {
  const data = getData();
  if (!data.current_user_id) return null;
  return data.profiles.find(p => p.id === data.current_user_id) || null;
}

// ========== Profiles ==========

export function getProfile(userId: string): Profile | undefined {
  return getData().profiles.find(p => p.id === userId);
}

export function getProfileName(userId: string): string {
  return getProfile(userId)?.display_name || '不明';
}

export function updateProfile(userId: string, displayName: string) {
  const data = getData();
  const profile = data.profiles.find(p => p.id === userId);
  if (profile) {
    profile.display_name = displayName;
    save();
  }
}

export function getAllAccounts(): { email: string; userId: string; displayName: string }[] {
  const data = getData();
  return Object.entries(data.credentials).map(([email, cred]) => {
    const profile = data.profiles.find(p => p.id === cred.userId);
    return { email, userId: cred.userId, displayName: profile?.display_name || '不明' };
  });
}

/** Returns only accounts that have an active profile (i.e. logged-in / available for switching). */
export function getLoggedInAccounts(): { email: string; userId: string; displayName: string }[] {
  const data = getData();
  return Object.entries(data.credentials)
    .filter(([, cred]) => data.profiles.some(p => p.id === cred.userId))
    .map(([email, cred]) => {
      const profile = data.profiles.find(p => p.id === cred.userId)!;
      return { email, userId: cred.userId, displayName: profile.display_name };
    });
}

export function switchAccount(userId: string) {
  const data = getData();
  data.current_user_id = userId;
  save();
}

// ========== Organizations ==========

export function createOrganization(name: string): Organization {
  const data = getData();
  const userId = data.current_user_id!;
  const org: Organization = {
    id: uuidv4(),
    name,
    created_by: userId,
    created_at: new Date().toISOString(),
  };
  data.organizations.push(org);
  data.org_memberships.push({
    org_id: org.id,
    user_id: userId,
    role: 'admin',
    status: 'active',
    joined_at: new Date().toISOString(),
  });
  save();
  return org;
}

export function getOrganization(orgId: string): Organization | undefined {
  return getData().organizations.find(o => o.id === orgId);
}

export function updateOrganizationName(orgId: string, newName: string) {
  const data = getData();
  const org = data.organizations.find(o => o.id === orgId);
  if (org) {
    org.name = newName;
    save();
  }
}

export function getMyOrganizations(): Organization[] {
  const data = getData();
  const userId = data.current_user_id;
  if (!userId) return [];
  const orgIds = data.org_memberships
    .filter(m => m.user_id === userId && m.status === 'active')
    .map(m => m.org_id);
  return data.organizations.filter(o => orgIds.includes(o.id));
}

export function getOrgMembers(orgId: string): (OrgMembership & { profile: Profile })[] {
  const data = getData();
  return data.org_memberships
    .filter(m => m.org_id === orgId && m.status === 'active')
    .map(m => ({
      ...m,
      profile: data.profiles.find(p => p.id === m.user_id)!,
    }))
    .filter(m => m.profile);
}

export function getOrgMembership(orgId: string, userId: string): OrgMembership | undefined {
  return getData().org_memberships.find(
    m => m.org_id === orgId && m.user_id === userId && m.status === 'active'
  );
}

export function isOrgAdmin(orgId: string, userId: string): boolean {
  const m = getOrgMembership(orgId, userId);
  return m?.role === 'admin';
}

export function addOrgMember(orgId: string, userId: string, role: 'admin' | 'member' = 'member') {
  const data = getData();
  const existing = data.org_memberships.find(m => m.org_id === orgId && m.user_id === userId);
  if (existing) {
    existing.status = 'active';
    existing.role = role;
  } else {
    data.org_memberships.push({
      org_id: orgId,
      user_id: userId,
      role,
      status: 'active',
      joined_at: new Date().toISOString(),
    });
  }
  save();
}

export function inviteToOrgByEmail(orgId: string, email: string, role: 'admin' | 'member' = 'member'): { ok: boolean; error?: string } {
  const data = getData();
  const cred = data.credentials[email];
  if (!cred) return { ok: false, error: 'そのメールアドレスのユーザーが見つかりません' };
  const existing = data.org_memberships.find(m => m.org_id === orgId && m.user_id === cred.userId && m.status === 'active');
  if (existing) return { ok: false, error: '既にメンバーです' };
  addOrgMember(orgId, cred.userId, role);
  return { ok: true };
}

// ========== Projects ==========

export function createProject(orgId: string, name: string, description?: string): Project {
  const data = getData();
  const userId = data.current_user_id!;
  const project: Project = {
    id: uuidv4(),
    org_id: orgId,
    name,
    description,
    created_by: userId,
    archived: false,
    created_at: new Date().toISOString(),
  };
  data.projects.push(project);
  data.project_memberships.push({
    project_id: project.id,
    user_id: userId,
    role: 'owner',
    status: 'active',
    joined_at: new Date().toISOString(),
  });
  save();
  return project;
}

export function getProject(projectId: string): Project | undefined {
  return getData().projects.find(p => p.id === projectId);
}

export function updateProjectName(projectId: string, newName: string) {
  const data = getData();
  const project = data.projects.find(p => p.id === projectId);
  if (project) {
    project.name = newName;
    save();
  }
}

export function getOrgProjects(orgId: string): Project[] {
  return getData().projects.filter(p => p.org_id === orgId && !p.archived);
}

export function getMyProjects(): Project[] {
  const data = getData();
  const userId = data.current_user_id;
  if (!userId) return [];
  const projectIds = data.project_memberships
    .filter(m => m.user_id === userId && m.status === 'active')
    .map(m => m.project_id);
  return data.projects.filter(p => projectIds.includes(p.id) && !p.archived);
}

export function getMyOrgProjects(orgId: string): Project[] {
  const data = getData();
  const userId = data.current_user_id;
  if (!userId) return [];
  const projectIds = data.project_memberships
    .filter(m => m.user_id === userId && m.status === 'active')
    .map(m => m.project_id);
  return data.projects.filter(p => p.org_id === orgId && projectIds.includes(p.id) && !p.archived);
}

export function addProjectMember(projectId: string, userId: string) {
  const data = getData();
  const existing = data.project_memberships.find(m => m.project_id === projectId && m.user_id === userId);
  if (existing) {
    existing.status = 'active';
  } else {
    data.project_memberships.push({
      project_id: projectId,
      user_id: userId,
      role: 'member',
      status: 'active',
      joined_at: new Date().toISOString(),
    });
  }
  save();
}

export function getProjectMembers(projectId: string): (ProjectMembership & { profile: Profile })[] {
  const data = getData();
  return data.project_memberships
    .filter(m => m.project_id === projectId && m.status === 'active')
    .map(m => ({
      ...m,
      profile: data.profiles.find(p => p.id === m.user_id)!,
    }))
    .filter(m => m.profile);
}

export function isProjectMember(projectId: string, userId: string): boolean {
  return getData().project_memberships.some(
    m => m.project_id === projectId && m.user_id === userId && m.status === 'active'
  );
}

// ========== Tasks ==========

export function createTask(params: {
  org_id: string;
  project_id: string;
  title: string;
  detail: string;
  due_at: string;
  estimate_minutes: number;
  priority: 1 | 2 | 3;
  ball_holder_user_id: string;
}): Task {
  const data = getData();
  const userId = data.current_user_id!;
  const now = new Date().toISOString();
  const task: Task = {
    id: uuidv4(),
    ...params,
    status: 'OPEN',
    created_by: userId,
    updated_by: userId,
    created_at: now,
    updated_at: now,
  };
  data.tasks.push(task);

  // task_event: created
  data.task_events.push({
    id: uuidv4(),
    task_id: task.id,
    type: 'created',
    from_user_id: userId,
    to_user_id: params.ball_holder_user_id,
    created_at: now,
  });

  // notification to ball holder
  if (params.ball_holder_user_id !== userId) {
    addNotification(params.ball_holder_user_id, 'ball_received',
      `新しいタスク「${task.title}」が割り当てられました`,
      undefined, task.id, params.org_id, params.project_id);
  }

  save();
  return task;
}

export function getTask(taskId: string): Task | undefined {
  return getData().tasks.find(t => t.id === taskId);
}

export function getMyBallTasks(orgId?: string): Task[] {
  const data = getData();
  const userId = data.current_user_id;
  if (!userId) return [];
  return data.tasks.filter(t =>
    t.ball_holder_user_id === userId &&
    t.status !== 'DONE' &&
    (!orgId || t.org_id === orgId)
  );
}

export function getProjectTasks(projectId: string): Task[] {
  return getData().tasks.filter(t => t.project_id === projectId);
}

export function getMyProjectBallTasks(projectId: string): Task[] {
  const data = getData();
  const userId = data.current_user_id;
  if (!userId) return [];
  return data.tasks.filter(t =>
    t.project_id === projectId &&
    t.ball_holder_user_id === userId &&
    t.status !== 'DONE'
  );
}

// Handoff
export function handoffTask(taskId: string, toUserId: string, workDone: string, nextAction: string, ballDueAt?: string, ballEstimateMinutes?: number) {
  const data = getData();
  const userId = data.current_user_id!;
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return;
  const now = new Date().toISOString();

  task.ball_holder_user_id = toUserId;
  task.status = 'IN_PROGRESS';
  task.updated_by = userId;
  task.updated_at = now;
  task.ball_due_at = ballDueAt || undefined;
  task.ball_estimate_minutes = ballEstimateMinutes || undefined;

  data.task_events.push({
    id: uuidv4(),
    task_id: taskId,
    type: 'handoff',
    from_user_id: userId,
    to_user_id: toUserId,
    work_done: workDone,
    next_action: nextAction,
    ball_due_at: ballDueAt || undefined,
    created_at: now,
  });

  const ballDueMsg = ballDueAt
    ? `\nボール期限: ${new Date(ballDueAt).toLocaleString('ja-JP')}`
    : '';
  addNotification(toUserId, 'ball_received',
    `「${task.title}」のボールが渡されました`,
    `${getProfileName(userId)}から${ballDueMsg}`, task.id, task.org_id, task.project_id);

  save();
}

// Waiting External
export function setWaitingExternal(taskId: string, memo?: string) {
  const data = getData();
  const userId = data.current_user_id!;
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return;
  const now = new Date().toISOString();

  task.status = 'WAITING_EXTERNAL';
  task.waiting_external_memo = memo || '';
  task.updated_by = userId;
  task.updated_at = now;

  data.task_events.push({
    id: uuidv4(),
    task_id: taskId,
    type: 'waiting_external',
    from_user_id: userId,
    memo,
    created_at: now,
  });

  save();
}

// Recall (admin only)
export function recallTask(taskId: string, memo?: string) {
  const data = getData();
  const userId = data.current_user_id!;
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return;
  const now = new Date().toISOString();
  const oldHolder = task.ball_holder_user_id;

  task.ball_holder_user_id = userId;
  task.updated_by = userId;
  task.updated_at = now;
  task.ball_due_at = undefined;

  data.task_events.push({
    id: uuidv4(),
    task_id: taskId,
    type: 'recall',
    from_user_id: oldHolder,
    to_user_id: userId,
    memo,
    created_at: now,
  });

  if (oldHolder !== userId) {
    addNotification(oldHolder, 'recall_happened',
      `「${task.title}」が管理者に巻き取られました`,
      undefined, task.id, task.org_id, task.project_id);
  }

  save();
}

// Complete
export function completeTask(taskId: string, memo?: string) {
  const data = getData();
  const userId = data.current_user_id!;
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return;
  const now = new Date().toISOString();

  task.status = 'DONE';
  task.completed_at = now;
  task.updated_by = userId;
  task.updated_at = now;
  task.ball_due_at = undefined;

  data.task_events.push({
    id: uuidv4(),
    task_id: taskId,
    type: 'complete',
    from_user_id: userId,
    memo,
    created_at: now,
  });

  if (task.created_by !== userId) {
    addNotification(task.created_by, 'task_completed',
      `「${task.title}」が完了しました`,
      `${getProfileName(userId)}が完了`, task.id, task.org_id, task.project_id);
  }

  save();
}

// Comment
export function addComment(taskId: string, memo: string) {
  const data = getData();
  const userId = data.current_user_id!;
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return;
  const now = new Date().toISOString();

  task.updated_by = userId;
  task.updated_at = now;

  data.task_events.push({
    id: uuidv4(),
    task_id: taskId,
    type: 'comment',
    from_user_id: userId,
    memo,
    created_at: now,
  });

  // notify creator and ball holder
  const notifyUsers = new Set<string>();
  if (task.created_by !== userId) notifyUsers.add(task.created_by);
  if (task.ball_holder_user_id !== userId) notifyUsers.add(task.ball_holder_user_id);
  notifyUsers.forEach(uid => {
    addNotification(uid, 'comment_added',
      `「${task.title}」にコメントがありました`,
      memo.substring(0, 50), task.id, task.org_id, task.project_id);
  });

  save();
}

// Update task field directly (creator only)
export function updateTaskField(taskId: string, field: 'due_at' | 'estimate_minutes', value: string | number) {
  const data = getData();
  const userId = data.current_user_id!;
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return;
  const now = new Date().toISOString();

  const before = String(field === 'due_at' ? task.due_at : task.estimate_minutes);

  if (field === 'due_at') {
    task.due_at = value as string;
  } else {
    task.estimate_minutes = value as number;
  }
  task.updated_by = userId;
  task.updated_at = now;

  data.task_events.push({
    id: uuidv4(),
    task_id: taskId,
    type: 'comment',
    from_user_id: userId,
    memo: `${field === 'due_at' ? '締切' : '想定作業時間'}を変更: ${before} → ${String(value)}`,
    created_at: now,
  });

  save();
}

// Get task requester (from of the latest handoff)
export function getTaskRequester(taskId: string): string | undefined {
  const data = getData();
  const handoffs = data.task_events
    .filter(e => e.task_id === taskId && e.type === 'handoff')
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return handoffs[0]?.from_user_id;
}

// ========== Task Events ==========

export function getTaskEvents(taskId: string): TaskEvent[] {
  return getData().task_events
    .filter(e => e.task_id === taskId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export function updateTaskEvent(eventId: string, memo: string) {
  const data = getData();
  const event = data.task_events.find(e => e.id === eventId);
  if (event) {
    event.memo = memo;
    save();
  }
}

export function deleteTaskEvent(eventId: string) {
  const data = getData();
  const idx = data.task_events.findIndex(e => e.id === eventId);
  if (idx !== -1) {
    data.task_events.splice(idx, 1);
    save();
  }
}

export function getProjectFeed(projectId: string, limit = 20, offset = 0): TaskEvent[] {
  const data = getData();
  const taskIds = data.tasks.filter(t => t.project_id === projectId).map(t => t.id);
  return data.task_events
    .filter(e => taskIds.includes(e.task_id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(offset, offset + limit);
}

// ========== Change Requests ==========

export function createChangeRequest(taskId: string, field: ChangeRequestField, afterValue: string, reason: string): { ok: boolean; error?: string } {
  const data = getData();
  const userId = data.current_user_id!;
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return { ok: false, error: 'タスクが見つかりません' };

  // Check no pending request for same field
  const existing = data.change_requests.find(
    cr => cr.task_id === taskId && cr.field === field && cr.status === 'pending'
  );
  if (existing) return { ok: false, error: '同じ項目の申請が保留中です' };

  const now = new Date().toISOString();
  const beforeValue = String(field === 'due_at' ? task.due_at : task.estimate_minutes);

  const cr: ChangeRequest = {
    id: uuidv4(),
    task_id: taskId,
    field,
    before_value: beforeValue,
    after_value: afterValue,
    reason,
    requested_by: userId,
    status: 'pending',
    created_at: now,
  };
  data.change_requests.push(cr);

  data.task_events.push({
    id: uuidv4(),
    task_id: taskId,
    type: 'change_request_created',
    from_user_id: userId,
    memo: `${field === 'due_at' ? '締切' : '想定作業時間'}の変更申請: ${beforeValue} → ${afterValue}`,
    created_at: now,
  });

  // notify task creator
  addNotification(task.created_by, 'change_request_received',
    `「${task.title}」の変更申請があります`,
    reason.substring(0, 50), task.id, task.org_id, task.project_id);

  save();
  return { ok: true };
}

export function getPendingChangeRequests(taskId: string): ChangeRequest[] {
  return getData().change_requests.filter(
    cr => cr.task_id === taskId && cr.status === 'pending'
  );
}

export function getChangeRequest(crId: string): ChangeRequest | undefined {
  return getData().change_requests.find(cr => cr.id === crId);
}

export function getTaskChangeRequests(taskId: string): ChangeRequest[] {
  return getData().change_requests.filter(cr => cr.task_id === taskId);
}

export function approveChangeRequest(crId: string) {
  const data = getData();
  const userId = data.current_user_id!;
  const cr = data.change_requests.find(c => c.id === crId);
  if (!cr) return;
  const task = data.tasks.find(t => t.id === cr.task_id);
  if (!task) return;
  const now = new Date().toISOString();

  cr.status = 'approved';
  cr.reviewed_by = userId;
  cr.reviewed_at = now;

  if (cr.field === 'due_at') {
    task.due_at = cr.after_value;
  } else {
    task.estimate_minutes = parseInt(cr.after_value);
  }
  task.updated_by = userId;
  task.updated_at = now;

  data.task_events.push({
    id: uuidv4(),
    task_id: task.id,
    type: 'change_request_approved',
    from_user_id: userId,
    memo: `${cr.field === 'due_at' ? '締切' : '想定作業時間'}変更承認: ${cr.after_value}`,
    created_at: now,
  });

  addNotification(cr.requested_by, 'change_request_result',
    `「${task.title}」の変更申請が承認されました`,
    undefined, task.id, task.org_id, task.project_id);

  save();
}

export function rejectChangeRequest(crId: string, reviewComment: string) {
  const data = getData();
  const userId = data.current_user_id!;
  const cr = data.change_requests.find(c => c.id === crId);
  if (!cr) return;
  const task = data.tasks.find(t => t.id === cr.task_id);
  if (!task) return;
  const now = new Date().toISOString();

  cr.status = 'rejected';
  cr.reviewed_by = userId;
  cr.review_comment = reviewComment;
  cr.reviewed_at = now;

  data.task_events.push({
    id: uuidv4(),
    task_id: task.id,
    type: 'change_request_rejected',
    from_user_id: userId,
    memo: `変更申請却下: ${reviewComment}`,
    created_at: now,
  });

  addNotification(cr.requested_by, 'change_request_result',
    `「${task.title}」の変更申請が却下されました`,
    reviewComment.substring(0, 50), task.id, task.org_id, task.project_id);

  save();
}

// ========== Notifications ==========

function addNotification(
  userId: string, type: NotificationType, title: string,
  body?: string, linkTaskId?: string, linkOrgId?: string, linkProjectId?: string
) {
  const data = getData();
  data.notifications.push({
    id: uuidv4(),
    user_id: userId,
    type,
    title,
    body,
    link_task_id: linkTaskId,
    link_org_id: linkOrgId,
    link_project_id: linkProjectId,
    is_read: false,
    created_at: new Date().toISOString(),
  });
}

export function getMyNotifications(): Notification[] {
  const data = getData();
  const userId = data.current_user_id;
  if (!userId) return [];
  return data.notifications
    .filter(n => n.user_id === userId)
    .sort((a, b) => {
      if (a.is_read !== b.is_read) return a.is_read ? 1 : -1;
      return b.created_at.localeCompare(a.created_at);
    });
}

export function getUnreadNotificationCount(): number {
  const data = getData();
  const userId = data.current_user_id;
  if (!userId) return 0;
  return data.notifications.filter(n => n.user_id === userId && !n.is_read).length;
}

export function markNotificationRead(notifId: string) {
  const data = getData();
  const n = data.notifications.find(n => n.id === notifId);
  if (n) {
    n.is_read = true;
    save();
  }
}

export function markAllNotificationsRead() {
  const data = getData();
  const userId = data.current_user_id;
  if (!userId) return;
  data.notifications
    .filter(n => n.user_id === userId && !n.is_read)
    .forEach(n => { n.is_read = true; });
  save();
}

// ========== Due Soon Check (at Home load) ==========

export function generateDueSoonNotifications() {
  const data = getData();
  const userId = data.current_user_id;
  if (!userId) return;
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const myTasks = data.tasks.filter(
    t => t.ball_holder_user_id === userId && t.status !== 'DONE' && t.due_at
  );

  for (const task of myTasks) {
    // タスク全体の締切チェック
    const dueDate = new Date(task.due_at);
    if (dueDate <= in24h) {
      const recentDueSoon = data.notifications.find(
        n => n.user_id === userId &&
          n.type === 'due_soon' &&
          n.link_task_id === task.id &&
          !n.body?.includes('ボール期限') &&
          new Date(n.created_at).getTime() > now.getTime() - 24 * 60 * 60 * 1000
      );
      if (!recentDueSoon) {
        addNotification(userId, 'due_soon',
          `「${task.title}」の期限が迫っています`,
          `期限: ${new Date(task.due_at).toLocaleString('ja-JP')}`,
          task.id, task.org_id, task.project_id);
      }
    }

    // ボール期限チェック
    if (task.ball_due_at) {
      const ballDueDate = new Date(task.ball_due_at);
      if (ballDueDate <= in24h) {
        const recentBallDueSoon = data.notifications.find(
          n => n.user_id === userId &&
            n.type === 'due_soon' &&
            n.link_task_id === task.id &&
            n.body?.includes('ボール期限') &&
            new Date(n.created_at).getTime() > now.getTime() - 24 * 60 * 60 * 1000
        );
        if (!recentBallDueSoon) {
          addNotification(userId, 'due_soon',
            `「${task.title}」のボール期限が迫っています`,
            `ボール期限: ${new Date(task.ball_due_at).toLocaleString('ja-JP')}`,
            task.id, task.org_id, task.project_id);
        }
      }
    }
  }
  save();
}

// ========== Utility ==========

export function getOrgTaskCount(orgId: string, userId: string): { total: number; myBall: number } {
  const data = getData();
  const orgTasks = data.tasks.filter(t => t.org_id === orgId && t.status !== 'DONE');
  return {
    total: orgTasks.length,
    myBall: orgTasks.filter(t => t.ball_holder_user_id === userId).length,
  };
}

export function getProjectTaskCount(projectId: string, userId: string): { total: number; myBall: number } {
  const data = getData();
  const projectTasks = data.tasks.filter(t => t.project_id === projectId && t.status !== 'DONE');
  return {
    total: projectTasks.length,
    myBall: projectTasks.filter(t => t.ball_holder_user_id === userId).length,
  };
}

export function getAllProfiles(): Profile[] {
  return getData().profiles;
}

// Work Report
export function addWorkReport(taskId: string, workDone: string, workMinutes: number) {
  const data = getData();
  const userId = data.current_user_id!;
  const task = data.tasks.find(t => t.id === taskId);
  if (!task) return;
  const now = new Date().toISOString();

  // Accumulate actual minutes
  task.actual_minutes = (task.actual_minutes || 0) + workMinutes;
  task.updated_by = userId;
  task.updated_at = now;

  data.task_events.push({
    id: uuidv4(),
    task_id: taskId,
    type: 'work_report',
    from_user_id: userId,
    work_done: workDone,
    work_minutes: workMinutes,
    created_at: now,
  });

  save();
}

// Get total ball_estimate_minutes for all active tasks held by a user (excludes WAITING_EXTERNAL)
export function getUserBallEstimateTotal(userId: string): number {
  const data = getData();
  return data.tasks
    .filter(t =>
      t.ball_holder_user_id === userId &&
      t.status !== 'DONE' &&
      t.status !== 'WAITING_EXTERNAL'
    )
    .reduce((sum, t) => sum + (t.ball_estimate_minutes || t.estimate_minutes || 0), 0);
}

// ========== User Ball Tasks ==========

export function getUserBallTasks(userId: string, orgId?: string): Task[] {
  const data = getData();
  return data.tasks.filter(t =>
    t.ball_holder_user_id === userId &&
    t.status !== 'DONE' &&
    (!orgId || t.org_id === orgId)
  );
}

// ========== Completed Task Count ==========

export function getCompletedTaskCount(userId: string, range: 'day' | 'week' | 'month'): number {
  const data = getData();
  const now = new Date();
  let start: Date;
  if (range === 'day') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (range === 'week') {
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1;
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff);
  } else {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  }
  return data.tasks.filter(t =>
    t.status === 'DONE' &&
    t.completed_at &&
    (t.created_by === userId || t.ball_holder_user_id === userId) &&
    new Date(t.completed_at) >= start
  ).length;
}

// ========== Last Seen At ==========

export function getLastSeenAt(userId: string): string | null {
  const data = getData();
  if (!data.last_seen_at) data.last_seen_at = {};
  return data.last_seen_at[userId] || null;
}

export function updateLastSeenAt(userId: string) {
  const data = getData();
  if (!data.last_seen_at) data.last_seen_at = {};
  data.last_seen_at[userId] = new Date().toISOString();
  save();
}

// ========== Home Tab Configs ==========

export function getHomeTabConfigs(userId: string): HomeTabConfig[] {
  const data = getData();
  if (!data.home_tab_configs) data.home_tab_configs = {};
  const configs = data.home_tab_configs[userId];
  if (!configs || configs.length === 0) {
    return [{ id: 'default_my_ball', label: '自分のボール', type: 'my_ball' }];
  }
  return configs;
}

export function saveHomeTabConfigs(userId: string, configs: HomeTabConfig[]) {
  const data = getData();
  if (!data.home_tab_configs) data.home_tab_configs = {};
  data.home_tab_configs[userId] = configs;
  save();
}

// ========== Waiting External Reminders ==========

export function generateWaitingExternalReminders() {
  const data = getData();
  const userId = data.current_user_id;
  if (!userId) return;
  const now = new Date();
  const threshold = 3 * 24 * 60 * 60 * 1000;

  const waitingTasks = data.tasks.filter(
    t => t.ball_holder_user_id === userId &&
      t.status === 'WAITING_EXTERNAL' &&
      t.waiting_external_since
  );

  for (const task of waitingTasks) {
    const since = new Date(task.waiting_external_since!).getTime();
    if (now.getTime() - since > threshold) {
      const recent = data.notifications.find(
        n => n.user_id === userId &&
          n.type === 'waiting_external_remind' &&
          n.link_task_id === task.id &&
          new Date(n.created_at).getTime() > now.getTime() - 24 * 60 * 60 * 1000
      );
      if (!recent) {
        data.notifications.push({
          id: uuidv4(),
          user_id: userId,
          type: 'waiting_external_remind',
          title: `「${task.title}」が外部待ちのまま3日以上経過しています`,
          body: task.waiting_external_memo,
          link_task_id: task.id,
          link_org_id: task.org_id,
          link_project_id: task.project_id,
          is_read: false,
          created_at: now.toISOString(),
        });
      }
    }
  }
  save();
}

export function resetStore() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
  _data = null;
}
