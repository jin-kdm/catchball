'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import {
  getOrganization, getMyBallTasks, getMyOrgProjects, getOrgMembers,
  getProjectTaskCount, getProject, isOrgAdmin, createProject,
  addProjectMember, inviteToOrgByEmail, updateOrganizationName,
} from '@/lib/store';
import type { Task, Organization, Project } from '@/lib/types';
import { formatDate, priorityLabel, priorityColor, statusLabel, statusColor, timeAgo } from '@/lib/utils';

/** Returns true if the given ISO date string is older than 3 days from now. */
function isStale(dateStr: string): boolean {
  const diff = Date.now() - new Date(dateStr).getTime();
  return diff > 3 * 24 * 60 * 60 * 1000;
}

/** Returns true if the given ISO date string is within the last 24 hours. */
function isNew(dateStr: string): boolean {
  const diff = Date.now() - new Date(dateStr).getTime();
  return diff < 24 * 60 * 60 * 1000;
}

/** Format elapsed time from a given ISO date string to now, in hours / days. */
function formatElapsed(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffH = Math.floor(diffMs / 3600000);
  if (diffH < 24) return `${diffH}時間経過`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD}日経過`;
}

export default function OrgHomePage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { userId } = useAuth();
  const [org, setOrg] = useState<Organization | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<(Project & { counts: { total: number; myBall: number } })[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState('');

  // Org name editing state
  const [isEditingOrgName, setIsEditingOrgName] = useState(false);
  const [editOrgName, setEditOrgName] = useState('');
  const orgNameInputRef = useRef<HTMLInputElement>(null);

  const reload = useCallback(() => {
    if (!userId) return;
    const o = getOrganization(orgId);
    setOrg(o || null);
    setIsAdmin(isOrgAdmin(orgId, userId));

    const t = getMyBallTasks(orgId);
    t.sort((a, b) => {
      if (!a.due_at) return 1;
      if (!b.due_at) return -1;
      return a.due_at.localeCompare(b.due_at);
    });
    setTasks(t);

    const p = getMyOrgProjects(orgId).map(proj => ({
      ...proj,
      counts: getProjectTaskCount(proj.id, userId),
    }));
    setProjects(p);
  }, [orgId, userId]);

  useEffect(() => { reload(); }, [reload]);

  // Focus the org name input when editing starts
  useEffect(() => {
    if (isEditingOrgName && orgNameInputRef.current) {
      orgNameInputRef.current.focus();
      orgNameInputRef.current.select();
    }
  }, [isEditingOrgName]);

  const handleCreateProject = () => {
    if (!newProjectName.trim()) return;
    createProject(orgId, newProjectName.trim(), newProjectDesc.trim() || undefined);
    setNewProjectName('');
    setNewProjectDesc('');
    setShowCreateProject(false);
    reload();
  };

  const handleInvite = () => {
    setInviteError('');
    setInviteSuccess('');
    const result = inviteToOrgByEmail(orgId, inviteEmail.trim());
    if (!result.ok) {
      setInviteError(result.error || 'エラー');
    } else {
      setInviteSuccess('招待しました');
      setInviteEmail('');
    }
  };

  const startEditingOrgName = () => {
    if (!org) return;
    setEditOrgName(org.name);
    setIsEditingOrgName(true);
  };

  const saveOrgName = () => {
    const trimmed = editOrgName.trim();
    if (trimmed && trimmed !== org?.name) {
      updateOrganizationName(orgId, trimmed);
    }
    setIsEditingOrgName(false);
    reload();
  };

  const cancelEditOrgName = () => {
    setIsEditingOrgName(false);
  };

  const handleOrgNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      saveOrgName();
    } else if (e.key === 'Escape') {
      cancelEditOrgName();
    }
  };

  if (!org) return <p className="text-main-text-light">組織が見つかりません</p>;

  const members = getOrgMembers(orgId);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between pb-4 mb-6 border-b border-main-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slack-accent flex items-center justify-center text-white text-lg font-bold">
            {org.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              {isEditingOrgName ? (
                <input
                  ref={orgNameInputRef}
                  value={editOrgName}
                  onChange={e => setEditOrgName(e.target.value)}
                  onBlur={saveOrgName}
                  onKeyDown={handleOrgNameKeyDown}
                  className="text-xl font-bold text-main-text border border-slack-accent rounded px-1.5 py-0.5 focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent"
                />
              ) : (
                <>
                  <h1 className="text-xl font-bold text-main-text">{org.name}</h1>
                  {isAdmin && (
                    <button
                      onClick={startEditingOrgName}
                      className="text-main-text-light hover:text-main-text transition-colors p-0.5"
                      title="組織名を編集"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                  )}
                </>
              )}
            </div>
            <p className="text-xs text-main-text-light">{members.length}人のメンバー</p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowInvite(!showInvite)}
            className="text-sm bg-white border border-main-border px-3 py-1.5 rounded-md hover:bg-main-hover transition-colors text-main-text font-medium"
          >
            + メンバー招待
          </button>
        )}
      </div>

      {showInvite && (
        <div className="bg-white border border-main-border rounded-lg p-4 mb-5">
          <h3 className="font-semibold text-sm mb-2 text-main-text">メンバーを招待</h3>
          <div className="flex gap-2">
            <input
              value={inviteEmail}
              onChange={e => setInviteEmail(e.target.value)}
              placeholder="メールアドレスを入力..."
              className="flex-1 border border-main-border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent"
            />
            <button onClick={handleInvite} className="bg-slack-green text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-slack-green-hover transition-colors">
              招待
            </button>
          </div>
          {inviteError && <p className="text-red-600 text-xs mt-2">{inviteError}</p>}
          {inviteSuccess && <p className="text-green-600 text-xs mt-2">{inviteSuccess}</p>}
        </div>
      )}

      {/* My Ball Tasks */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-main-text-dim uppercase tracking-wider mb-3">
          自分のボール · {tasks.length}
        </h2>
        {tasks.length === 0 ? (
          <p className="text-main-text-light text-sm py-4">自分がボールを持っているタスクはありません</p>
        ) : (
          <div className="border border-main-border rounded-lg overflow-hidden bg-white divide-y divide-main-border">
            {tasks.map(task => {
              const stale = isStale(task.updated_at);
              const brandNew = isNew(task.created_at);
              const isWaitingExternal = task.status === 'WAITING_EXTERNAL';

              return (
                <Link
                  key={task.id}
                  href={`/org/${orgId}/task/${task.id}`}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-main-hover transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      {stale && (
                        <span className="text-red-600 font-bold text-sm" title="3日以上更新なし">!</span>
                      )}
                      <h3 className="text-sm font-medium text-main-text truncate">{task.title}</h3>
                      {brandNew && (
                        <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-700">
                          New!
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <p className="text-xs text-main-text-light">
                        # {getProject(task.project_id)?.name} · 期限 {formatDate(task.due_at)}
                        {task.estimate_minutes > 0 && (
                          <> · 予定工数 {task.estimate_minutes}分</>
                        )}
                      </p>
                    </div>
                    {isWaitingExternal && task.waiting_external_since && (
                      <p className="text-xs text-orange-600 mt-0.5">
                        外部待ち: {formatElapsed(task.waiting_external_since)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${priorityColor(task.priority)}`}>
                      {priorityLabel(task.priority)}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor(task.status)}`}>
                      {statusLabel(task.status)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Projects */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-main-text-dim uppercase tracking-wider">
            プロジェクト · {projects.length}
          </h2>
          <button
            onClick={() => setShowCreateProject(!showCreateProject)}
            className="flex items-center gap-1 text-sm text-slack-accent hover:text-slack-accent-hover font-medium transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            新規
          </button>
        </div>

        {showCreateProject && (
          <div className="bg-white border border-main-border rounded-lg p-4 mb-3 space-y-2">
            <input
              value={newProjectName}
              onChange={e => setNewProjectName(e.target.value)}
              placeholder="プロジェクト名"
              className="w-full border border-main-border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent"
              autoFocus
            />
            <input
              value={newProjectDesc}
              onChange={e => setNewProjectDesc(e.target.value)}
              placeholder="説明（任意）"
              className="w-full border border-main-border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent"
            />
            <div className="flex gap-2">
              <button onClick={handleCreateProject} className="bg-slack-green text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-slack-green-hover transition-colors">
                作成
              </button>
              <button onClick={() => setShowCreateProject(false)} className="text-main-text-dim text-sm hover:text-main-text">
                キャンセル
              </button>
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {projects.map(proj => (
            <Link
              key={proj.id}
              href={`/org/${orgId}/project/${proj.id}`}
              className="bg-white border border-main-border rounded-lg p-4 hover:shadow-md transition-all group"
            >
              <h3 className="font-semibold text-main-text group-hover:text-slack-accent transition-colors">
                # {proj.name}
              </h3>
              {proj.description && <p className="text-xs text-main-text-light mt-0.5">{proj.description}</p>}
              <div className="flex gap-4 mt-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-gray-300" />
                  <span className="text-main-text-dim">未完了 {proj.counts.total}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-slack-accent" />
                  <span className="text-slack-accent font-medium">自分 {proj.counts.myBall}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Members List */}
      <section>
        <h2 className="text-sm font-semibold text-main-text-dim uppercase tracking-wider mb-3">
          メンバー · {members.length}
        </h2>
        <div className="border border-main-border rounded-lg overflow-hidden bg-white divide-y divide-main-border">
          {members.map(m => (
            <div key={m.user_id} className="px-4 py-2.5 flex items-center gap-3">
              <div className="w-7 h-7 rounded-md bg-gray-400 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {m.profile.display_name.charAt(0)}
              </div>
              <span className="text-sm text-main-text flex-1">{m.profile.display_name}</span>
              <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                m.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-main-text-dim'
              }`}>
                {m.role === 'admin' ? '管理者' : 'メンバー'}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
