'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import {
  getProject, getOrganization, getMyProjectBallTasks, getProjectFeed,
  getProfileName, getTask, getOrgMembers, addProjectMember, getProjectMembers,
  getProjectTasks, updateProjectName,
} from '@/lib/store';
import type { Task, TaskEvent, Project as ProjectType } from '@/lib/types';
import {
  formatDate, priorityLabel, priorityColor, statusLabel, statusColor, timeAgo,
  getDueUrgency, dueUrgencyRowClass, dueUrgencyBadge, dueUrgencyBadgeClass,
} from '@/lib/utils';

function eventDescription(event: TaskEvent): string {
  const from = event.from_user_id ? getProfileName(event.from_user_id) : '';
  const to = event.to_user_id ? getProfileName(event.to_user_id) : '';
  const task = getTask(event.task_id);
  const taskName = task?.title || 'タスク';

  switch (event.type) {
    case 'created':
      return `${from}が「${taskName}」を作成しました`;
    case 'handoff':
      return `${from}が${to}にボールを渡しました`;
    case 'comment':
      return `${from}がコメント: ${event.memo?.substring(0, 60) || ''}`;
    case 'waiting_external':
      return `${from}が外部待ちにしました`;
    case 'recall':
      return `${to}が「${taskName}」を巻き取りました`;
    case 'complete':
      return `${from}が「${taskName}」を完了しました`;
    case 'work_report':
      return `${from}が作業報告: ${event.memo || ''} (${event.work_minutes ?? 0}分)`;
    case 'change_request_created':
      return `${from}が変更申請: ${event.memo || ''}`;
    case 'change_request_approved':
      return `${from}が変更申請を承認: ${event.memo || ''}`;
    case 'change_request_rejected':
      return `${from}が変更申請を却下: ${event.memo || ''}`;
    default:
      return event.type;
  }
}

function isStaleTask(task: Task): boolean {
  if (task.status === 'DONE') return false;
  const updatedAt = new Date(task.updated_at).getTime();
  const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
  return updatedAt < threeDaysAgo;
}

function isNewTask(task: Task): boolean {
  const createdAt = new Date(task.created_at).getTime();
  const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
  return createdAt > threeDaysAgo;
}

function TaskRow({ task, orgId, showHolder }: { task: Task; orgId: string; showHolder?: boolean }) {
  const effectiveDue = task.status !== 'DONE' ? (task.ball_due_at || task.due_at) : task.due_at;
  const urgency = task.status !== 'DONE' ? getDueUrgency(effectiveDue) : 'normal' as const;
  const urgencyClass = dueUrgencyRowClass(urgency);
  const badge = dueUrgencyBadge(urgency);
  const badgeClass = dueUrgencyBadgeClass(urgency);
  const ballUrgency = task.ball_due_at && task.status !== 'DONE' ? getDueUrgency(task.ball_due_at) : null;
  const stale = isStaleTask(task);
  const isNew = isNewTask(task);

  return (
    <Link
      href={`/org/${orgId}/task/${task.id}`}
      className={`flex items-center gap-3 px-4 py-3 hover:bg-main-hover transition-all duration-200 hover-lift ${urgencyClass}`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className={`text-sm font-medium truncate ${task.status === 'DONE' ? 'line-through text-main-text-light' : 'text-main-text'}`}>
            {task.title}
          </h3>
          {isNew && (
            <span className="text-xs px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap bg-blue-100 text-blue-700">
              New!
            </span>
          )}
          {stale && (
            <span className="text-xs px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap bg-yellow-100 text-yellow-700">
              ! 3日以上更新なし
            </span>
          )}
          {badge && (
            <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap ${badgeClass}`}>
              {badge}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5 text-xs text-main-text-light">
          {showHolder && <span>担当: {getProfileName(task.ball_holder_user_id)}</span>}
          {showHolder && <span>&middot;</span>}
          {task.estimate_minutes > 0 && (
            <>
              <span>予定工数: {task.estimate_minutes}分</span>
              <span>&middot;</span>
            </>
          )}
          {task.ball_estimate_minutes != null && task.ball_estimate_minutes > 0 && (
            <>
              <span>ボール工数: {task.ball_estimate_minutes}分</span>
              <span>&middot;</span>
            </>
          )}
          {task.status === 'DONE' && task.completed_at ? (
            <span>完了 {formatDate(task.completed_at)}</span>
          ) : (
            <>
              {task.ball_due_at && (
                <>
                  <span className={`font-medium ${
                    ballUrgency === 'overdue' ? 'text-red-600' :
                    ballUrgency === 'today' ? 'text-red-500' :
                    ballUrgency === 'soon' ? 'text-orange-500' :
                    'text-purple-600'
                  }`}>
                    {formatDate(task.ball_due_at)}
                  </span>
                  <span>&middot;</span>
                </>
              )}
              <span className={getDueUrgency(task.due_at) === 'overdue' ? 'text-red-600 font-semibold' : getDueUrgency(task.due_at) === 'today' ? 'text-red-500 font-medium' : ''}>
                期限 {formatDate(task.due_at)}
              </span>
            </>
          )}
          <span>&middot;</span>
          <span>{timeAgo(task.updated_at)}</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${priorityColor(task.priority)}`}>
          {priorityLabel(task.priority)}
        </span>
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor(task.status)}`}>
          {statusLabel(task.status)}
        </span>
      </div>
    </Link>
  );
}

export default function ProjectHomePage() {
  const { orgId, projectId } = useParams<{ orgId: string; projectId: string }>();
  const { userId } = useAuth();
  const [project, setProject] = useState<ProjectType | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allActiveTasks, setAllActiveTasks] = useState<Task[]>([]);
  const [othersTasks, setOthersTasks] = useState<Task[]>([]);
  const [doneTasks, setDoneTasks] = useState<Task[]>([]);
  const [feed, setFeed] = useState<TaskEvent[]>([]);
  const [feedOffset, setFeedOffset] = useState(0);
  const [showAddMember, setShowAddMember] = useState(false);
  const [selectedMember, setSelectedMember] = useState('');
  const [taskTab, setTaskTab] = useState<'all' | 'mine' | 'others' | 'done'>('mine');
  const [editingName, setEditingName] = useState(false);
  const [editName, setEditName] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  const reload = useCallback(() => {
    if (!userId) return;
    const p = getProject(projectId);
    setProject(p || null);

    const allTasks = getProjectTasks(projectId);
    const dueSorter = (a: Task, b: Task) => {
      if (!a.due_at) return 1;
      if (!b.due_at) return -1;
      return a.due_at.localeCompare(b.due_at);
    };

    const active = allTasks.filter(tk => tk.status !== 'DONE');
    active.sort(dueSorter);
    setAllActiveTasks(active);

    const t = allTasks.filter(tk => tk.ball_holder_user_id === userId && tk.status !== 'DONE');
    t.sort(dueSorter);
    setTasks(t);

    const ot = allTasks.filter(tk => tk.ball_holder_user_id !== userId && tk.status !== 'DONE');
    ot.sort(dueSorter);
    setOthersTasks(ot);

    const dt = allTasks.filter(tk => tk.status === 'DONE');
    dt.sort((a, b) => (b.completed_at || b.updated_at).localeCompare(a.completed_at || a.updated_at));
    setDoneTasks(dt);

    setFeed(getProjectFeed(projectId, 20, 0));
    setFeedOffset(0);
  }, [projectId, userId]);

  useEffect(() => { reload(); }, [reload]);

  useEffect(() => {
    if (editingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [editingName]);

  const loadMoreFeed = () => {
    const newOffset = feedOffset + 20;
    const more = getProjectFeed(projectId, 20, newOffset);
    setFeed(prev => [...prev, ...more]);
    setFeedOffset(newOffset);
  };

  const handleAddMember = () => {
    if (!selectedMember) return;
    addProjectMember(projectId, selectedMember);
    setSelectedMember('');
    setShowAddMember(false);
    reload();
  };

  const handleStartEditName = () => {
    if (project) {
      setEditName(project.name);
      setEditingName(true);
    }
  };

  const handleSaveName = () => {
    const trimmed = editName.trim();
    if (trimmed && trimmed !== project?.name) {
      updateProjectName(projectId, trimmed);
      reload();
    }
    setEditingName(false);
  };

  const handleNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveName();
    } else if (e.key === 'Escape') {
      setEditingName(false);
    }
  };

  if (!project) return <p className="text-main-text-light">プロジェクトが見つかりません</p>;

  const orgMembers = getOrgMembers(orgId);
  const projectMembers = getProjectMembers(projectId);

  const tabItems = [
    { key: 'all' as const, label: '全タスク', count: allActiveTasks.length },
    { key: 'mine' as const, label: '自分のボール', count: tasks.length },
    { key: 'others' as const, label: '他のメンバー', count: othersTasks.length },
    { key: 'done' as const, label: '完了済み', count: doneTasks.length },
  ];

  const currentTasks = taskTab === 'all' ? allActiveTasks
    : taskTab === 'mine' ? tasks
    : taskTab === 'others' ? othersTasks
    : doneTasks;
  const emptyMessage = taskTab === 'all' ? '進行中のタスクはありません'
    : taskTab === 'mine' ? '自分がボールを持っているタスクはありません'
    : taskTab === 'others' ? '他のメンバーが持っているタスクはありません'
    : '完了したタスクはありません';
  const emptyEmoji = taskTab === 'all' ? '📋'
    : taskTab === 'mine' ? '🎉'
    : taskTab === 'others' ? '👥'
    : '📋';

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-2 text-xs text-main-text-light mb-1">
        <Link href={`/org/${orgId}`} className="hover:text-slack-accent transition-colors">
          {getOrganization(orgId)?.name}
        </Link>
        <span>&rsaquo;</span>
      </div>
      <div className="flex items-center justify-between pb-4 mb-5 border-b border-main-border">
        <div>
          <h1 className="text-xl font-bold text-main-text flex items-center gap-2">
            <span className="text-main-text-light">#</span>
            {editingName ? (
              <input
                ref={nameInputRef}
                type="text"
                value={editName}
                onChange={e => setEditName(e.target.value)}
                onBlur={handleSaveName}
                onKeyDown={handleNameKeyDown}
                className="border border-slack-accent rounded px-2 py-0.5 text-xl font-bold text-main-text focus:outline-none focus:ring-2 focus:ring-slack-accent"
              />
            ) : (
              <span
                onClick={handleStartEditName}
                className="cursor-pointer hover:bg-main-hover rounded px-1 -mx-1 transition-colors"
                title="クリックして編集"
              >
                {project.name}
              </span>
            )}
          </h1>
          {project.description && (
            <p className="text-sm text-main-text-dim mt-0.5">{project.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAddMember(!showAddMember)}
            className="text-sm bg-white border border-main-border px-3 py-1.5 rounded-md hover:bg-main-hover transition-all text-main-text font-medium active:scale-95"
          >
            + メンバー
          </button>
          <Link
            href={`/org/${orgId}/project/${projectId}/new-task`}
            className="text-sm bg-slack-green text-white px-4 py-1.5 rounded-md hover:bg-slack-green-hover font-medium transition-all active:scale-95"
          >
            + タスク作成
          </Link>
        </div>
      </div>

      {showAddMember && (
        <div className="bg-white border border-main-border rounded-lg p-4 mb-5 animate-scale-in">
          <h3 className="font-semibold text-sm mb-2 text-main-text">メンバーを追加</h3>
          <div className="flex gap-2">
            <select
              value={selectedMember}
              onChange={e => setSelectedMember(e.target.value)}
              className="flex-1 border border-main-border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent transition-shadow"
            >
              <option value="">選択...</option>
              {orgMembers
                .filter(m => !projectMembers.some(pm => pm.user_id === m.user_id))
                .map(m => (
                  <option key={m.user_id} value={m.user_id}>{m.profile.display_name}</option>
                ))}
            </select>
            <button onClick={handleAddMember} className="bg-slack-green text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-slack-green-hover transition-all active:scale-95">
              追加
            </button>
          </div>
        </div>
      )}

      {/* Task Tabs - Slack pill style */}
      <section className="mb-8">
        <div className="flex gap-1 mb-4">
          {tabItems.map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setTaskTab(key)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
                taskTab === key
                  ? 'bg-slack-accent text-white shadow-sm scale-105'
                  : 'text-main-text-dim hover:bg-gray-100 hover:scale-105'
              }`}
            >
              {label}
              <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                taskTab === key ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'
              }`}>
                {count}
              </span>
            </button>
          ))}
        </div>

        {currentTasks.length === 0 ? (
          <div className="text-center py-8 animate-fade-in">
            <p className="text-3xl mb-2">{emptyEmoji}</p>
            <p className="text-main-text-light text-sm">{emptyMessage}</p>
          </div>
        ) : (
          <div className="border border-main-border rounded-lg overflow-hidden bg-white divide-y divide-main-border stagger-children">
            {currentTasks.map(task => (
              <TaskRow
                key={task.id}
                task={task}
                orgId={orgId}
                showHolder={taskTab === 'all' || taskTab === 'others' || taskTab === 'mine'}
              />
            ))}
          </div>
        )}
      </section>

      {/* Project Feed - Slack message style */}
      <section>
        <h2 className="text-sm font-semibold text-main-text-dim uppercase tracking-wider mb-3">
          更新履歴
        </h2>
        {feed.length === 0 ? (
          <div className="text-center py-6 animate-fade-in">
            <p className="text-3xl mb-2">📝</p>
            <p className="text-main-text-light text-sm">まだ更新がありません</p>
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            <div className="space-y-1 stagger-children">
              {feed.map(event => (
                <Link
                  key={event.id}
                  href={`/org/${orgId}/task/${event.task_id}`}
                  className="flex items-start gap-3 px-4 py-2.5 rounded-lg hover:bg-main-hover transition-all duration-200"
                >
                  <div className="w-7 h-7 rounded-md bg-gray-300 flex items-center justify-center text-white text-xs font-bold shrink-0 mt-0.5">
                    {(event.from_user_id ? getProfileName(event.from_user_id) : '?').charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-main-text">
                        {event.from_user_id ? getProfileName(event.from_user_id) : ''}
                      </span>
                      <span className="text-xs text-main-text-light">{timeAgo(event.created_at)}</span>
                    </div>
                    <p className="text-sm text-main-text-dim mt-0.5">{eventDescription(event)}</p>
                    {event.work_done && (
                      <div className="mt-1 pl-3 border-l-2 border-main-border text-xs text-main-text-light">
                        <p>やったこと: {event.work_done}</p>
                        {event.next_action && <p>次やること: {event.next_action}</p>}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
              {feed.length >= 20 && (
                <button
                  onClick={loadMoreFeed}
                  className="text-slack-accent text-sm hover:text-slack-accent-hover font-medium block mx-auto py-2 transition-all hover:scale-105"
                >
                  もっと読み込む
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
