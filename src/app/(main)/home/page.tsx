'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import {
  getMyBallTasks, getMyProjects, getMyOrganizations,
  getMyNotifications, markNotificationRead, markAllNotificationsRead,
  generateDueSoonNotifications, getProjectTaskCount, getOrgTaskCount,
  getOrganization, getProject, getProfileName, createOrganization,
  getCompletedTaskCount,
} from '@/lib/store';
import type { Task, Notification, Organization, Project } from '@/lib/types';
import {
  formatDate, priorityLabel, priorityColor, statusLabel, statusColor, timeAgo,
  getDueUrgency, dueUrgencyRowClass, dueUrgencyBadge, dueUrgencyBadgeClass,
} from '@/lib/utils';
import Mascot from '@/components/mascot';

type SortKey = 'due_at' | 'priority' | 'updated_at';
type Tab = 'tasks' | 'projects' | 'orgs' | 'notifications';

// Slack-style avatar
function Avatar({ name, size = 'sm' }: { name: string; size?: 'sm' | 'md' }) {
  const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-yellow-500', 'bg-pink-500', 'bg-indigo-500'];
  const color = colors[name.charCodeAt(0) % colors.length];
  const sz = size === 'sm' ? 'w-6 h-6 text-xs' : 'w-8 h-8 text-sm';
  return (
    <div className={`${sz} ${color} rounded-md flex items-center justify-center text-white font-bold shrink-0`}>
      {name.charAt(0)}
    </div>
  );
}

export default function HomePage() {
  const { userId } = useAuth();
  const searchParams = useSearchParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<(Project & { counts: { total: number; myBall: number } })[]>([]);
  const [orgs, setOrgs] = useState<(Organization & { counts: { total: number; myBall: number } })[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [sortKey, setSortKey] = useState<SortKey>('due_at');
  const [filterOrg, setFilterOrg] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [tab, setTab] = useState<Tab>(
    (searchParams.get('tab') as Tab) || 'tasks'
  );
  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');

  const reload = useCallback(() => {
    if (!userId) return;
    generateDueSoonNotifications();

    let t = getMyBallTasks(filterOrg || undefined);
    if (filterStatus) t = t.filter(tk => tk.status === filterStatus);
    t.sort((a, b) => {
      if (sortKey === 'due_at') {
        if (!a.due_at) return 1;
        if (!b.due_at) return -1;
        return a.due_at.localeCompare(b.due_at);
      }
      if (sortKey === 'priority') return a.priority - b.priority;
      return b.updated_at.localeCompare(a.updated_at);
    });
    setTasks(t);

    const p = getMyProjects().map(proj => ({
      ...proj,
      counts: getProjectTaskCount(proj.id, userId),
    }));
    setProjects(p);

    const o = getMyOrganizations().map(org => ({
      ...org,
      counts: getOrgTaskCount(org.id, userId),
    }));
    setOrgs(o);

    setNotifications(getMyNotifications());
  }, [userId, filterOrg, filterStatus, sortKey]);

  useEffect(() => { reload(); }, [reload]);

  const handleCreateOrg = () => {
    if (!newOrgName.trim()) return;
    createOrganization(newOrgName.trim());
    setNewOrgName('');
    setShowCreateOrg(false);
    reload();
  };

  const handleNotifClick = (notif: Notification) => {
    markNotificationRead(notif.id);
    reload();
  };

  const notifLink = (notif: Notification): string => {
    if (notif.link_task_id && notif.link_org_id) {
      return `/org/${notif.link_org_id}/task/${notif.link_task_id}`;
    }
    if (notif.link_org_id) return `/org/${notif.link_org_id}`;
    return '/home';
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const tabItems: { key: Tab; label: string; badge?: number }[] = [
    { key: 'tasks', label: '自分のボール', badge: tasks.length },
    { key: 'projects', label: 'プロジェクト', badge: projects.length },
    { key: 'orgs', label: '組織', badge: orgs.length },
    { key: 'notifications', label: '通知', badge: unreadCount || undefined },
  ];

  return (
    <div className="animate-fade-in">
      {/* Page Header - Slack-style */}
      <div className="flex items-center gap-3 mb-6 pb-3 border-b border-main-border">
        <h1 className="text-xl font-bold text-main-text">ホーム</h1>
      </div>

      {/* Stats Panel */}
      {userId && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
          <div className="bg-white border border-main-border rounded-lg p-3 text-center hover-lift">
            <p className="text-2xl font-bold text-slack-accent animate-count-up">{tasks.filter(t => t.status !== 'WAITING_EXTERNAL').length}</p>
            <p className="text-xs text-main-text-light mt-0.5">ボール数</p>
          </div>
          <div className="bg-white border border-main-border rounded-lg p-3 text-center hover-lift">
            <p className="text-2xl font-bold text-blue-600 animate-count-up">{tasks.filter(t => t.status !== 'WAITING_EXTERNAL').reduce((sum, t) => sum + (t.estimate_minutes ?? 0), 0)}分</p>
            <p className="text-xs text-main-text-light mt-0.5">想定作業時間合計</p>
          </div>
          <div className="bg-white border border-main-border rounded-lg p-3 text-center hover-lift">
            <p className="text-2xl font-bold text-slack-green animate-count-up">{getCompletedTaskCount(userId, 'day')}</p>
            <p className="text-xs text-main-text-light mt-0.5">今日の完了</p>
          </div>
          <div className="bg-white border border-main-border rounded-lg p-3 text-center hover-lift">
            <p className="text-2xl font-bold text-purple-600 animate-count-up">{getCompletedTaskCount(userId, 'week')}</p>
            <p className="text-xs text-main-text-light mt-0.5">今週の完了</p>
          </div>
          <div className="bg-white border border-main-border rounded-lg p-3 text-center hover-lift">
            <p className="text-2xl font-bold text-orange-500 animate-count-up">{getCompletedTaskCount(userId, 'month')}</p>
            <p className="text-xs text-main-text-light mt-0.5">今月の完了</p>
          </div>
        </div>
      )}

      {/* Mascot */}
      <div className="mb-6">
        <Mascot
          taskCount={tasks.filter(t => t.status !== 'WAITING_EXTERNAL').length}
          estimateTotal={tasks.filter(t => t.status !== 'WAITING_EXTERNAL').reduce((sum, t) => sum + (t.estimate_minutes ?? 0), 0)}
        />
      </div>

      {/* Tabs - Slack style with animation */}
      <div className="flex gap-1 mb-5">
        {tabItems.map(({ key, label, badge }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
              tab === key
                ? 'bg-slack-accent text-white shadow-sm scale-105'
                : 'text-main-text-dim hover:bg-gray-100 hover:scale-105'
            }`}
          >
            {label}
            {badge !== undefined && badge > 0 && (
              <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                tab === key ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'
              }`}>
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Quick Add Task */}
      {projects.length > 0 && (
        <div className="flex items-center gap-2 mb-4">
          <span className="text-sm text-main-text-dim">タスクを追加:</span>
          <div className="flex flex-wrap gap-1.5">
            {projects.slice(0, 5).map(proj => (
              <Link
                key={proj.id}
                href={`/org/${proj.org_id}/project/${proj.id}/new-task`}
                className="inline-flex items-center gap-1 text-xs bg-white border border-main-border rounded-full px-3 py-1 text-slack-accent hover:bg-slack-accent hover:text-white transition-all hover:scale-105"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                {proj.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Tasks Tab */}
      {tab === 'tasks' && (
        <div className="animate-fade-in-up">
          <div className="flex flex-wrap gap-2 mb-4">
            <select
              value={filterOrg}
              onChange={e => setFilterOrg(e.target.value)}
              className="border border-main-border rounded-md px-3 py-1.5 text-sm bg-white text-main-text focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent transition-shadow"
            >
              <option value="">全組織</option>
              {orgs.map(o => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="border border-main-border rounded-md px-3 py-1.5 text-sm bg-white text-main-text focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent transition-shadow"
            >
              <option value="">全ステータス</option>
              <option value="OPEN">未着手</option>
              <option value="IN_PROGRESS">進行中</option>
              <option value="WAITING_EXTERNAL">外部待ち</option>
            </select>
            <select
              value={sortKey}
              onChange={e => setSortKey(e.target.value as SortKey)}
              className="border border-main-border rounded-md px-3 py-1.5 text-sm bg-white text-main-text focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent transition-shadow"
            >
              <option value="due_at">締切順</option>
              <option value="priority">優先度順</option>
              <option value="updated_at">更新順</option>
            </select>
          </div>

          {tasks.length === 0 ? (
            <div className="text-center py-12 animate-fade-in">
              <p className="text-4xl mb-3">🎉</p>
              <p className="text-main-text-light text-sm">自分がボールを持っているタスクはありません</p>
              <p className="text-main-text-light text-xs mt-1">タスクが割り当てられるとここに表示されます</p>
            </div>
          ) : (
            <div className="border border-main-border rounded-lg overflow-hidden bg-white divide-y divide-main-border stagger-children">
              {tasks.map(task => {
                // ボール期限があればそちらを優先、なければタスク全体の締切で色分け
                const effectiveDue = task.ball_due_at || task.due_at;
                const urgency = getDueUrgency(effectiveDue);
                const urgencyClass = dueUrgencyRowClass(urgency);
                const badge = dueUrgencyBadge(urgency);
                const badgeClass = dueUrgencyBadgeClass(urgency);
                const ballUrgency = task.ball_due_at ? getDueUrgency(task.ball_due_at) : null;

                return (
                  <Link
                    key={task.id}
                    href={`/org/${task.org_id}/task/${task.id}`}
                    className={`flex items-center gap-3 px-4 py-3 hover:bg-main-hover transition-all duration-200 hover-lift ${urgencyClass}`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium text-main-text truncate">{task.title}</h3>
                        {badge && (
                          <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap ${badgeClass}`}>
                            {badge}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-main-text-light">
                        <span>{getOrganization(task.org_id)?.name}</span>
                        <span>›</span>
                        <span>{getProject(task.project_id)?.name}</span>
                        <span className="mx-1">·</span>
                        {task.ball_due_at && (
                          <>
                            <span className={`font-medium ${
                              ballUrgency === 'overdue' ? 'text-red-600' :
                              ballUrgency === 'today' ? 'text-red-500' :
                              ballUrgency === 'soon' ? 'text-orange-500' :
                              'text-purple-600'
                            }`}>
                              🏐 {formatDate(task.ball_due_at)}
                            </span>
                            <span className="mx-1">·</span>
                          </>
                        )}
                        <span className={getDueUrgency(task.due_at) === 'overdue' ? 'text-red-600 font-semibold' : getDueUrgency(task.due_at) === 'today' ? 'text-red-500 font-medium' : ''}>
                          期限 {formatDate(task.due_at)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${priorityColor(task.priority)}`}>
                        {priorityLabel(task.priority)}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor(task.status)}`}>
                        {statusLabel(task.status)}
                      </span>
                      <span className="text-xs text-main-text-light">{timeAgo(task.updated_at)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Projects Tab */}
      {tab === 'projects' && (
        <div className="animate-fade-in-up">
          {projects.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-4xl mb-3">📂</p>
              <p className="text-main-text-light text-sm">参加中のプロジェクトはありません</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 stagger-children">
              {projects.map(proj => (
                <Link
                  key={proj.id}
                  href={`/org/${proj.org_id}/project/${proj.id}`}
                  className="bg-white border border-main-border rounded-lg p-4 hover:shadow-md transition-all group hover-lift hover-glow"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-main-text group-hover:text-slack-accent transition-colors">
                        # {proj.name}
                      </h3>
                      <p className="text-xs text-main-text-light mt-0.5">{getOrganization(proj.org_id)?.name}</p>
                    </div>
                  </div>
                  <div className="flex gap-4 mt-3 text-xs">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-gray-300" />
                      <span className="text-main-text-dim">未完了 {proj.counts.total}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-slack-accent animate-bounce-subtle" />
                      <span className="text-slack-accent font-medium">自分 {proj.counts.myBall}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Orgs Tab */}
      {tab === 'orgs' && (
        <div className="animate-fade-in-up">
          <div className="mb-4">
            {showCreateOrg ? (
              <div className="flex gap-2 bg-white border border-main-border rounded-lg p-3 animate-scale-in">
                <input
                  value={newOrgName}
                  onChange={e => setNewOrgName(e.target.value)}
                  placeholder="組織名を入力..."
                  className="flex-1 border border-main-border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent transition-shadow"
                  onKeyDown={e => e.key === 'Enter' && handleCreateOrg()}
                  autoFocus
                />
                <button onClick={handleCreateOrg} className="bg-slack-green text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-slack-green-hover transition-all active:scale-95">
                  作成
                </button>
                <button onClick={() => setShowCreateOrg(false)} className="text-main-text-dim text-sm hover:text-main-text px-2 transition-colors">
                  キャンセル
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowCreateOrg(true)}
                className="flex items-center gap-2 text-sm text-slack-accent hover:text-slack-accent-hover font-medium transition-all hover:scale-105"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                組織を作成
              </button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 stagger-children">
            {orgs.map(org => (
              <Link
                key={org.id}
                href={`/org/${org.id}`}
                className="bg-white border border-main-border rounded-lg p-4 hover:shadow-md transition-all group hover-lift hover-glow"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={org.name} size="md" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-main-text group-hover:text-slack-accent transition-colors truncate">
                      {org.name}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-1 text-xs">
                      <div className="w-2 h-2 rounded-full bg-slack-accent" />
                      <span className="text-slack-accent font-medium">自分ボール {org.counts.myBall}</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {tab === 'notifications' && (
        <div className="animate-fade-in-up">
          {notifications.length > 0 && unreadCount > 0 && (
            <button
              onClick={() => { markAllNotificationsRead(); reload(); }}
              className="text-slack-accent text-sm hover:text-slack-accent-hover font-medium mb-3 block transition-all hover:scale-105"
            >
              すべて既読にする
            </button>
          )}
          {notifications.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-4xl mb-3">🔔</p>
              <p className="text-main-text-light text-sm">通知はありません</p>
            </div>
          ) : (
            <div className="border border-main-border rounded-lg overflow-hidden bg-white divide-y divide-main-border stagger-children">
              {notifications.map(notif => (
                <Link
                  key={notif.id}
                  href={notifLink(notif)}
                  onClick={() => handleNotifClick(notif)}
                  className={`flex items-start gap-3 px-4 py-3 transition-all duration-200 hover:bg-main-hover ${
                    !notif.is_read ? 'bg-blue-50/50' : ''
                  }`}
                >
                  {!notif.is_read && (
                    <div className="w-2 h-2 rounded-full bg-slack-accent mt-1.5 shrink-0 animate-bounce-subtle" />
                  )}
                  <div className={`flex-1 min-w-0 ${notif.is_read ? 'ml-5' : ''}`}>
                    <p className={`text-sm ${notif.is_read ? 'text-main-text-dim' : 'text-main-text font-medium'}`}>
                      {notif.title}
                    </p>
                    {notif.body && (
                      <p className="text-xs text-main-text-light mt-0.5">{notif.body}</p>
                    )}
                  </div>
                  <span className="text-xs text-main-text-light shrink-0">{timeAgo(notif.created_at)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
