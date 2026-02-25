// ========== Data Types ==========

export interface Profile {
  id: string;
  display_name: string;
  avatar_url?: string;
  animal_type?: string; // 動物キャラクタータイプ
  created_at: string;
}

export interface Organization {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
}

export interface OrgMembership {
  org_id: string;
  user_id: string;
  role: 'admin' | 'member';
  status: 'active' | 'left';
  joined_at: string;
}

export interface Project {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  created_by: string;
  archived: boolean;
  created_at: string;
}

export interface ProjectMembership {
  project_id: string;
  user_id: string;
  role: 'owner' | 'member';
  status: 'active' | 'left';
  joined_at: string;
}

export type TaskStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING_EXTERNAL' | 'DONE';

export interface Task {
  id: string;
  org_id: string;
  project_id: string;
  title: string;
  detail: string;
  due_at: string;
  estimate_minutes: number; // 予定工数（分）
  actual_minutes?: number; // 実作業時間（分）累計
  priority: 1 | 2 | 3;
  status: TaskStatus;
  ball_holder_user_id: string;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  waiting_external_memo?: string;
  waiting_external_since?: string; // 外部待ち開始時刻
  ball_due_at?: string;
  ball_estimate_minutes?: number; // 小タスク（ボール）の想定作業時間
}

export type TaskEventType =
  | 'created'
  | 'handoff'
  | 'comment'
  | 'waiting_external'
  | 'recall'
  | 'complete'
  | 'work_report'
  | 'change_request_created'
  | 'change_request_approved'
  | 'change_request_rejected';

export interface TaskEvent {
  id: string;
  task_id: string;
  type: TaskEventType;
  from_user_id?: string;
  to_user_id?: string;
  work_done?: string;
  next_action?: string;
  memo?: string;
  ball_due_at?: string;
  work_minutes?: number; // 作業報告時の作業時間（分）
  created_at: string;
}

export type ChangeRequestField = 'due_at' | 'estimate_minutes';
export type ChangeRequestStatus = 'pending' | 'approved' | 'rejected';

export interface ChangeRequest {
  id: string;
  task_id: string;
  field: ChangeRequestField;
  before_value: string;
  after_value: string;
  reason: string;
  requested_by: string;
  status: ChangeRequestStatus;
  reviewed_by?: string;
  review_comment?: string;
  created_at: string;
  reviewed_at?: string;
}

export type NotificationType =
  | 'ball_received'
  | 'comment_added'
  | 'due_soon'
  | 'change_request_received'
  | 'change_request_result'
  | 'recall_happened'
  | 'task_completed'
  | 'waiting_external_remind';

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body?: string;
  link_task_id?: string;
  link_org_id?: string;
  link_project_id?: string;
  is_read: boolean;
  created_at: string;
}

export interface HomeTabConfig {
  id: string;
  label: string;
  type: 'my_ball' | 'others' | 'user_ball' | 'done';
  target_user_id?: string;
}
