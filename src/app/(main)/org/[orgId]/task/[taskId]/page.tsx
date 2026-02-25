'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import {
  getTask, getTaskEvents, getTaskRequester, getProfileName,
  getOrganization, getProject, getOrgMembers, isOrgAdmin,
  handoffTask, setWaitingExternal, recallTask, completeTask,
  addComment, updateTaskField, getPendingChangeRequests,
  getTaskChangeRequests, approveChangeRequest, rejectChangeRequest,
  updateTaskEvent, deleteTaskEvent,
  addWorkReport, getUserBallEstimateTotal,
} from '@/lib/store';
import type { Task, TaskEvent, ChangeRequest } from '@/lib/types';
import {
  formatDate, formatMinutes, priorityLabel, priorityColor,
  statusLabel, statusColor, elapsedTime, timeAgo,
  getDueUrgency, dueUrgencyBadge, dueUrgencyBadgeClass,
} from '@/lib/utils';

// Slack-style avatar
function Avatar({ name, size = 'sm' }: { name: string; size?: 'sm' | 'md' }) {
  const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-yellow-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500'];
  const color = colors[name.charCodeAt(0) % colors.length];
  const sz = size === 'sm' ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm';
  return (
    <div className={`${sz} ${color} rounded-md flex items-center justify-center text-white font-bold shrink-0`}>
      {name.charAt(0)}
    </div>
  );
}

// Slack-style message timeline
function SlackTimeline({ events, currentUserId, onReload }: { events: TaskEvent[]; currentUserId: string; onReload: () => void }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const handleEdit = (eventId: string) => {
    if (!editText.trim()) return;
    updateTaskEvent(eventId, editText.trim());
    setEditingId(null);
    setEditText('');
    onReload();
  };

  const handleDelete = (eventId: string) => {
    deleteTaskEvent(eventId);
    setMenuOpenId(null);
    onReload();
  };

  return (
    <div className="space-y-0.5">
      {events.map(event => {
        const userName = event.from_user_id ? getProfileName(event.from_user_id) : 'システム';
        const isOwnComment = event.type === 'comment' && event.from_user_id === currentUserId;
        let content: React.ReactNode;
        let isSystem = false;

        switch (event.type) {
          case 'created':
            content = <span>タスクを作成しました</span>;
            isSystem = true;
            break;
          case 'handoff':
            content = (
              <div>
                <p><strong>{getProfileName(event.to_user_id || '')}</strong> にボールを渡しました</p>
                {event.ball_due_at && (
                  <div className="mt-1.5 pl-3 border-l-2 border-slack-red/30 text-main-text-dim">
                    <p className="text-xs font-medium text-main-text-light mb-0.5">ボール期限</p>
                    <p className="text-sm">{formatDate(event.ball_due_at)}</p>
                  </div>
                )}
                {event.work_done && (
                  <div className="mt-1.5 pl-3 border-l-2 border-slack-accent/30 text-main-text-dim">
                    <p className="text-xs font-medium text-main-text-light mb-0.5">やったこと</p>
                    <p className="text-sm">{event.work_done}</p>
                  </div>
                )}
                {event.next_action && (
                  <div className="mt-1.5 pl-3 border-l-2 border-slack-green/30 text-main-text-dim">
                    <p className="text-xs font-medium text-main-text-light mb-0.5">次やること</p>
                    <p className="text-sm">{event.next_action}</p>
                  </div>
                )}
              </div>
            );
            break;
          case 'comment':
            if (editingId === event.id) {
              content = (
                <div className="mt-1">
                  <textarea
                    value={editText}
                    onChange={e => setEditText(e.target.value)}
                    className="w-full border border-main-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent"
                    rows={2}
                    autoFocus
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleEdit(event.id); }
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                  />
                  <div className="flex gap-2 mt-1.5">
                    <button onClick={() => handleEdit(event.id)} className="bg-slack-green text-white px-3 py-1 rounded text-xs font-medium hover:bg-slack-green-hover">保存</button>
                    <button onClick={() => setEditingId(null)} className="text-main-text-dim text-xs hover:text-main-text">キャンセル</button>
                  </div>
                </div>
              );
            } else {
              content = <p className="text-sm">{event.memo}</p>;
            }
            break;
          case 'work_report':
            content = (
              <div>
                <p className="text-blue-600 font-medium">作業報告</p>
                {event.work_done && (
                  <div className="mt-1.5 pl-3 border-l-2 border-blue-300 text-main-text-dim">
                    <p className="text-xs font-medium text-main-text-light mb-0.5">作業内容</p>
                    <p className="text-sm">{event.work_done}</p>
                  </div>
                )}
                {event.work_minutes != null && (
                  <div className="mt-1.5 pl-3 border-l-2 border-blue-300 text-main-text-dim">
                    <p className="text-xs font-medium text-main-text-light mb-0.5">作業時間</p>
                    <p className="text-sm">{event.work_minutes}分</p>
                  </div>
                )}
              </div>
            );
            isSystem = true;
            break;
          case 'waiting_external':
            content = (
              <div>
                <p className="text-slack-yellow font-medium">外部待ちに設定しました</p>
                {event.memo && <p className="text-sm text-main-text-dim mt-0.5">{event.memo}</p>}
              </div>
            );
            isSystem = true;
            break;
          case 'recall':
            content = (
              <div>
                <p className="text-purple-600 font-medium">{getProfileName(event.to_user_id || '')}がタスクを巻き取りました</p>
                {event.memo && <p className="text-sm text-main-text-dim mt-0.5">{event.memo}</p>}
              </div>
            );
            isSystem = true;
            break;
          case 'complete':
            content = (
              <p className="text-slack-green font-medium">✓ タスクを完了しました</p>
            );
            isSystem = true;
            break;
          case 'change_request_created':
          case 'change_request_approved':
          case 'change_request_rejected':
            content = <p className="text-sm text-main-text-dim">{event.memo}</p>;
            isSystem = true;
            break;
          default:
            content = <p className="text-sm">{event.type}</p>;
        }

        const actionMenu = isOwnComment && editingId !== event.id ? (
          <div className="relative ml-auto shrink-0">
            <button
              onClick={e => { e.stopPropagation(); setMenuOpenId(menuOpenId === event.id ? null : event.id); }}
              className="opacity-0 group-hover:opacity-100 text-main-text-light hover:text-main-text p-0.5 rounded transition-all"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01" />
              </svg>
            </button>
            {menuOpenId === event.id && (
              <div className="absolute right-0 top-6 bg-white border border-gray-200 rounded-lg shadow-lg z-10 py-1 min-w-[100px] animate-scale-in">
                <button
                  onClick={() => { setEditingId(event.id); setEditText(event.memo || ''); setMenuOpenId(null); }}
                  className="w-full text-left px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  編集
                </button>
                <button
                  onClick={() => handleDelete(event.id)}
                  className="w-full text-left px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  削除
                </button>
              </div>
            )}
          </div>
        ) : null;

        if (isSystem && event.type !== 'comment') {
          return (
            <div key={event.id} className="group flex items-start gap-3 px-4 py-2 hover:bg-main-hover rounded-lg transition-colors">
              <Avatar name={userName} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-main-text">{userName}</span>
                  <span className="text-xs text-main-text-light">{timeAgo(event.created_at)}</span>
                </div>
                <div className="mt-0.5 text-sm">{content}</div>
              </div>
            </div>
          );
        }

        return (
          <div key={event.id} className="group flex items-start gap-3 px-4 py-2 hover:bg-main-hover rounded-lg transition-colors">
            <Avatar name={userName} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-main-text">{userName}</span>
                <span className="text-xs text-main-text-light">{timeAgo(event.created_at)}</span>
              </div>
              <div className="mt-0.5">{content}</div>
            </div>
            {actionMenu}
          </div>
        );
      })}
    </div>
  );
}

// Shared form input style
const inputCls = "w-full border border-main-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent";
const btnPrimary = "bg-slack-green text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-slack-green-hover transition-colors";
const btnSecondary = "text-main-text-dim text-sm hover:text-main-text transition-colors";

// Helper: compute elapsed time since a given ISO date string
function waitingElapsed(since: string): string {
  const diff = Date.now() - new Date(since).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}分`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}時間`;
  const days = Math.floor(hours / 24);
  return `${days}日`;
}

function waitingDays(since: string): number {
  return (Date.now() - new Date(since).getTime()) / (1000 * 60 * 60 * 24);
}

export default function TaskDetailPage() {
  const { orgId, taskId } = useParams<{ orgId: string; taskId: string }>();
  const { userId } = useAuth();
  const [task, setTask] = useState<Task | null>(null);
  const [events, setEvents] = useState<TaskEvent[]>([]);
  const [requester, setRequester] = useState<string | undefined>();
  const [, setCrs] = useState<ChangeRequest[]>([]);
  const [pendingCrs, setPendingCrs] = useState<ChangeRequest[]>([]);

  const [showHandoff, setShowHandoff] = useState(false);
  const [handoffTo, setHandoffTo] = useState('');
  const [workDone, setWorkDone] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [ballDueAt, setBallDueAt] = useState('');
  const [ballEstimateMinutes, setBallEstimateMinutes] = useState<number>(0);
  const [showOverloadConfirm, setShowOverloadConfirm] = useState(false);
  const [overloadTotal, setOverloadTotal] = useState(0);
  const [showWaiting, setShowWaiting] = useState(false);
  const [waitingMemo, setWaitingMemo] = useState('');
  const [showRecall, setShowRecall] = useState(false);
  const [recallMemo, setRecallMemo] = useState('');
  const [showComplete, setShowComplete] = useState(false);
  const [completeMemo, setCompleteMemo] = useState('');
  const [showWorkReport, setShowWorkReport] = useState(false);
  const [reportWorkDone, setReportWorkDone] = useState('');
  const [reportWorkMinutes, setReportWorkMinutes] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [editDue, setEditDue] = useState(false);
  const [newDue, setNewDue] = useState('');
  const [editEstimate, setEditEstimate] = useState(false);
  const [newEstimate, setNewEstimate] = useState(0);
  const [reviewCrId, setReviewCrId] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState('');

  const reload = useCallback(() => {
    const t = getTask(taskId);
    setTask(t || null);
    setEvents(getTaskEvents(taskId));
    setRequester(getTaskRequester(taskId));
    setCrs(getTaskChangeRequests(taskId));
    setPendingCrs(getPendingChangeRequests(taskId));
  }, [taskId]);

  useEffect(() => { reload(); }, [reload]);

  if (!task || !userId) return <p className="text-main-text-light">タスクが見つかりません</p>;

  const isBallHolder = task.ball_holder_user_id === userId;
  const isCreator = task.created_by === userId;
  const isAdmin = isOrgAdmin(orgId, userId);
  const org = getOrganization(orgId);
  const project = getProject(task.project_id);
  const orgMembers = getOrgMembers(orgId);

  const executeHandoff = () => {
    if (!handoffTo || !workDone.trim() || !nextAction.trim()) return;
    const ballDue = ballDueAt ? new Date(ballDueAt).toISOString() : undefined;
    const estimate = ballEstimateMinutes > 0 ? ballEstimateMinutes : undefined;
    handoffTask(taskId, handoffTo, workDone.trim(), nextAction.trim(), ballDue, estimate);
    setShowHandoff(false); setHandoffTo(''); setWorkDone(''); setNextAction(''); setBallDueAt(''); setBallEstimateMinutes(0);
    setShowOverloadConfirm(false);
    reload();
  };

  const handleHandoff = () => {
    if (!handoffTo || !workDone.trim() || !nextAction.trim()) return;
    // Check overload
    const currentTotal = getUserBallEstimateTotal(handoffTo);
    const newEstimateVal = ballEstimateMinutes > 0 ? ballEstimateMinutes : 0;
    const combined = currentTotal + newEstimateVal;
    if (combined > 400) {
      setOverloadTotal(combined);
      setShowOverloadConfirm(true);
      return;
    }
    executeHandoff();
  };

  const handleWaiting = () => { setWaitingExternal(taskId, waitingMemo.trim()); setShowWaiting(false); setWaitingMemo(''); reload(); };
  const handleRecall = () => { recallTask(taskId, recallMemo.trim()); setShowRecall(false); setRecallMemo(''); reload(); };
  const handleComplete = () => { completeTask(taskId, completeMemo.trim()); setShowComplete(false); setCompleteMemo(''); reload(); };

  const handleWorkReport = () => {
    if (!reportWorkDone.trim() || reportWorkMinutes <= 0) return;
    addWorkReport(taskId, reportWorkDone.trim(), reportWorkMinutes);
    setShowWorkReport(false); setReportWorkDone(''); setReportWorkMinutes(0);
    reload();
  };

  const handleComment = () => {
    if (!comment.trim()) return;
    addComment(taskId, comment.trim());
    reload();
    setComment('');
  };

  const handleUpdateDue = () => { if (!newDue) return; updateTaskField(taskId, 'due_at', new Date(newDue).toISOString()); setEditDue(false); reload(); };
  const handleUpdateEstimate = () => { if (!newEstimate) return; updateTaskField(taskId, 'estimate_minutes', newEstimate); setEditEstimate(false); reload(); };
  const handleApproveCr = (crId: string) => { approveChangeRequest(crId); setReviewCrId(null); reload(); };
  const handleRejectCr = (crId: string) => { if (!rejectComment.trim()) return; rejectChangeRequest(crId, rejectComment.trim()); setReviewCrId(null); setRejectComment(''); reload(); };

  const urgency = task.status !== 'DONE' ? getDueUrgency(task.due_at) : 'normal' as const;
  const urgencyBadge = dueUrgencyBadge(urgency);
  const urgencyBadgeCls = dueUrgencyBadgeClass(urgency);

  return (
    <div className="max-w-3xl animate-fade-in">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-main-text-light mb-1">
        <Link href={`/org/${orgId}`} className="hover:text-slack-accent transition-colors">{org?.name}</Link>
        <span>›</span>
        <Link href={`/org/${orgId}/project/${task.project_id}`} className="hover:text-slack-accent transition-colors"># {project?.name}</Link>
      </div>

      {/* Task Header - Slack channel header style */}
      <div className="pb-4 mb-4 border-b border-main-border">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-main-text">{task.title}</h1>
            {urgencyBadge && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${urgencyBadgeCls}`}>
                {urgencyBadge}
              </span>
            )}
          </div>
          <span className={`px-3 py-1 rounded-md text-sm font-medium shrink-0 ${statusColor(task.status)}`}>
            {statusLabel(task.status)}
          </span>
        </div>
      </div>

      {/* Info Panel - Slack sidebar style */}
      <div className="bg-white border border-main-border rounded-lg p-5 mb-4">
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-main-text-light w-24 shrink-0">作成者</span>
            <div className="flex items-center gap-1.5">
              <Avatar name={getProfileName(task.created_by)} />
              <span className="text-main-text font-medium">{getProfileName(task.created_by)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-main-text-light w-24 shrink-0">依頼者</span>
            {requester ? (
              <div className="flex items-center gap-1.5">
                <Avatar name={getProfileName(requester)} />
                <span className="text-main-text">{getProfileName(requester)}</span>
              </div>
            ) : <span className="text-main-text-light">-</span>}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-main-text-light w-24 shrink-0">ボール</span>
            <div className="flex items-center gap-1.5">
              <Avatar name={getProfileName(task.ball_holder_user_id)} />
              <span className="text-slack-accent font-semibold">{getProfileName(task.ball_holder_user_id)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-main-text-light w-24 shrink-0">優先度</span>
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${priorityColor(task.priority)}`}>
              {priorityLabel(task.priority)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-main-text-light w-24 shrink-0">締切</span>
            <span className="text-main-text">{formatDate(task.due_at)}</span>
            {isCreator && task.status !== 'DONE' && (
              <button onClick={() => { setEditDue(true); setNewDue(''); }} className="text-slack-accent text-xs hover:underline ml-1">変更</button>
            )}
            {!isCreator && task.status !== 'DONE' && (
              <Link href={`/org/${orgId}/task/${taskId}/change-request`} className="text-slack-accent text-xs hover:underline ml-1">申請</Link>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-main-text-light w-24 shrink-0">予定工数</span>
            <span className="text-main-text">{formatMinutes(task.estimate_minutes)}</span>
            {isCreator && task.status !== 'DONE' && (
              <button onClick={() => { setEditEstimate(true); setNewEstimate(task.estimate_minutes); }} className="text-slack-accent text-xs hover:underline ml-1">変更</button>
            )}
            {!isCreator && task.status !== 'DONE' && (
              <Link href={`/org/${orgId}/task/${taskId}/change-request`} className="text-slack-accent text-xs hover:underline ml-1">申請</Link>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-main-text-light w-24 shrink-0">実作業時間</span>
            <span className="text-main-text">{task.actual_minutes || 0}分</span>
          </div>
          {task.ball_estimate_minutes != null && task.ball_estimate_minutes > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-main-text-light w-24 shrink-0">ボールの想定作業時間</span>
              <span className="text-main-text">{task.ball_estimate_minutes}分</span>
            </div>
          )}
          {task.ball_due_at && task.status !== 'DONE' && (
            <div className="flex items-center gap-2">
              <span className="text-main-text-light w-24 shrink-0">ボール期限</span>
              <span className={`font-medium ${
                getDueUrgency(task.ball_due_at) === 'overdue' ? 'text-red-600' :
                getDueUrgency(task.ball_due_at) === 'today' ? 'text-red-500' :
                getDueUrgency(task.ball_due_at) === 'soon' ? 'text-orange-500' :
                'text-main-text'
              }`}>
                {formatDate(task.ball_due_at)}
              </span>
              {dueUrgencyBadge(getDueUrgency(task.ball_due_at)) && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${dueUrgencyBadgeClass(getDueUrgency(task.ball_due_at))}`}>
                  {dueUrgencyBadge(getDueUrgency(task.ball_due_at))}
                </span>
              )}
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className="text-main-text-light w-24 shrink-0">経過</span>
            <span className="text-main-text">{elapsedTime(task.created_at)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-main-text-light w-24 shrink-0">作成日</span>
            <span className="text-main-text">{formatDate(task.created_at)}</span>
          </div>
          {/* Waiting external elapsed time */}
          {task.status === 'WAITING_EXTERNAL' && task.waiting_external_since && (
            <div className="flex items-center gap-2">
              <span className="text-main-text-light w-24 shrink-0">外部待ち経過</span>
              <span className="text-orange-600 font-medium">{waitingElapsed(task.waiting_external_since)}</span>
              {waitingDays(task.waiting_external_since) > 3 && (
                <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-red-100 text-red-700 border border-red-300">要催促</span>
              )}
            </div>
          )}
        </div>

        {/* Edit inline */}
        {editDue && (
          <div className="mt-3 flex gap-2 items-center pt-3 border-t border-main-border">
            <input type="datetime-local" value={newDue} onChange={e => setNewDue(e.target.value)} className={inputCls + ' w-auto'} />
            <button onClick={handleUpdateDue} className={btnPrimary}>更新</button>
            <button onClick={() => setEditDue(false)} className={btnSecondary}>キャンセル</button>
          </div>
        )}
        {editEstimate && (
          <div className="mt-3 flex gap-2 items-center pt-3 border-t border-main-border">
            <input type="number" value={newEstimate} onChange={e => setNewEstimate(parseInt(e.target.value) || 0)} min={1} className={inputCls + ' w-32'} />
            <span className="text-sm text-main-text-light">分</span>
            <button onClick={handleUpdateEstimate} className={btnPrimary}>更新</button>
            <button onClick={() => setEditEstimate(false)} className={btnSecondary}>キャンセル</button>
          </div>
        )}

        {/* External waiting */}
        {task.waiting_external_memo && task.status === 'WAITING_EXTERNAL' && (
          <div className="mt-3 pt-3 border-t border-main-border">
            <div className="flex items-start gap-2 bg-orange-50 rounded-md p-3">
              <span className="text-orange-500 text-lg">⏳</span>
              <div>
                <p className="text-sm font-medium text-orange-700">外部待ち</p>
                <p className="text-sm text-orange-600">{task.waiting_external_memo}</p>
              </div>
            </div>
          </div>
        )}

        {/* Detail */}
        <div className="mt-4 pt-3 border-t border-main-border">
          <p className="text-xs font-semibold text-main-text-light uppercase tracking-wider mb-1.5">詳細</p>
          <p className="text-sm text-main-text whitespace-pre-wrap leading-relaxed">{task.detail}</p>
        </div>
      </div>

      {/* Pending CRs */}
      {isCreator && pendingCrs.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
          <h3 className="font-semibold text-yellow-800 text-sm mb-3">📋 変更申請 ({pendingCrs.length}件)</h3>
          {pendingCrs.map(cr => (
            <div key={cr.id} className="bg-white rounded-md p-3 mb-2 border border-yellow-200">
              <div className="text-sm space-y-0.5">
                <p><span className="text-main-text-light">申請者:</span> {getProfileName(cr.requested_by)}</p>
                <p><span className="text-main-text-light">項目:</span> {cr.field === 'due_at' ? '締切' : '想定作業時間'}</p>
                <p><span className="text-main-text-light">変更:</span> {cr.field === 'due_at' ? formatDate(cr.before_value) : `${cr.before_value}分`} → {cr.field === 'due_at' ? formatDate(cr.after_value) : `${cr.after_value}分`}</p>
                <p><span className="text-main-text-light">理由:</span> {cr.reason}</p>
              </div>
              {reviewCrId === cr.id ? (
                <div className="mt-2 space-y-2">
                  <textarea value={rejectComment} onChange={e => setRejectComment(e.target.value)} placeholder="却下理由" rows={2} className={inputCls} />
                  <div className="flex gap-2">
                    <button onClick={() => handleRejectCr(cr.id)} className="bg-slack-red text-white px-3 py-1 rounded-md text-sm font-medium">却下</button>
                    <button onClick={() => setReviewCrId(null)} className={btnSecondary}>キャンセル</button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2 mt-2">
                  <button onClick={() => handleApproveCr(cr.id)} className={btnPrimary}>承認</button>
                  <button onClick={() => { setReviewCrId(cr.id); setRejectComment(''); }} className="bg-red-50 text-slack-red px-3 py-1 rounded-md text-sm font-medium hover:bg-red-100 transition-colors">却下</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Action Buttons - Slack toolbar style */}
      {task.status !== 'DONE' && (
        <div className="flex flex-wrap gap-2 mb-4">
          {isBallHolder && (
            <>
              <button onClick={() => setShowHandoff(!showHandoff)} className="bg-slack-accent text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-slack-accent-hover transition-all active:scale-95 hover:shadow-md">
                ⚾ ボールを渡す
              </button>
              <button onClick={() => setShowWorkReport(!showWorkReport)} className="bg-blue-500 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-600 transition-all active:scale-95 hover:shadow-md">
                📝 作業報告
              </button>
              <button onClick={() => setShowWaiting(!showWaiting)} className="bg-slack-yellow text-white px-4 py-2 rounded-md text-sm font-medium hover:opacity-90 transition-all active:scale-95 hover:shadow-md">
                ⏳ 外部待ち
              </button>
              <button onClick={() => setShowComplete(!showComplete)} className="bg-slack-green text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-slack-green-hover transition-all active:scale-95 hover:shadow-md">
                ✓ 完了
              </button>
            </>
          )}
          {isAdmin && !isBallHolder && (
            <button onClick={() => setShowRecall(!showRecall)} className="bg-purple-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-purple-700 transition-all active:scale-95 hover:shadow-md">
              ↩ 巻き取る
            </button>
          )}
        </div>
      )}

      {/* Overload Confirmation Dialog */}
      {showOverloadConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md mx-4 animate-scale-in">
            <h3 className="text-lg font-bold text-red-600 mb-2">⚠ タスク過多の警告</h3>
            <p className="text-sm text-main-text mb-4">
              この人は現在タスク過多の可能性があります（予定工数合計: {overloadTotal}分）。渡しますか？
            </p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowOverloadConfirm(false)} className={btnSecondary}>キャンセル</button>
              <button onClick={executeHandoff} className="bg-red-500 text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-red-600 transition-colors">
                渡す
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action Forms */}
      {showHandoff && (
        <div className="bg-white border border-main-border rounded-lg p-4 mb-4 space-y-3 animate-scale-in">
          <h3 className="font-semibold text-sm text-main-text">⚾ ボールを渡す</h3>
          <select value={handoffTo} onChange={e => setHandoffTo(e.target.value)} className={inputCls}>
            <option value="">渡す相手を選択...</option>
            {orgMembers.filter(m => m.user_id !== userId).map(m => (
              <option key={m.user_id} value={m.user_id}>{m.profile.display_name}</option>
            ))}
          </select>
          <textarea value={workDone} onChange={e => setWorkDone(e.target.value)} placeholder="やったこと（必須）" rows={2} className={inputCls} />
          <textarea value={nextAction} onChange={e => setNextAction(e.target.value)} placeholder="次やってほしいこと（必須）" rows={2} className={inputCls} />
          <div>
            <label className="block text-xs font-medium text-main-text-light mb-1">ボール期限（いつまでにボールを手放してほしいか）</label>
            <input type="datetime-local" value={ballDueAt} onChange={e => setBallDueAt(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-main-text-light mb-1">ボールの想定作業時間（分）</label>
            <input
              type="number"
              value={ballEstimateMinutes || ''}
              onChange={e => setBallEstimateMinutes(parseInt(e.target.value) || 0)}
              min={0}
              placeholder="0"
              className={inputCls + ' w-32'}
            />
          </div>
          <div className="flex gap-2">
            <button onClick={handleHandoff} className={btnPrimary}>渡す</button>
            <button onClick={() => setShowHandoff(false)} className={btnSecondary}>キャンセル</button>
          </div>
        </div>
      )}
      {showWorkReport && (
        <div className="bg-white border border-main-border rounded-lg p-4 mb-4 space-y-3 animate-scale-in">
          <h3 className="font-semibold text-sm text-main-text">📝 作業報告</h3>
          <textarea value={reportWorkDone} onChange={e => setReportWorkDone(e.target.value)} placeholder="作業内容（必須）" rows={3} className={inputCls} />
          <div>
            <label className="block text-xs font-medium text-main-text-light mb-1">作業時間（分）</label>
            <input
              type="number"
              value={reportWorkMinutes || ''}
              onChange={e => setReportWorkMinutes(parseInt(e.target.value) || 0)}
              min={1}
              placeholder="0"
              className={inputCls + ' w-32'}
            />
          </div>
          <div className="flex gap-2">
            <button onClick={handleWorkReport} className="bg-blue-500 text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-blue-600 transition-colors">報告する</button>
            <button onClick={() => setShowWorkReport(false)} className={btnSecondary}>キャンセル</button>
          </div>
        </div>
      )}
      {showWaiting && (
        <div className="bg-white border border-main-border rounded-lg p-4 mb-4 space-y-3">
          <h3 className="font-semibold text-sm text-main-text">外部待ち設定</h3>
          <textarea value={waitingMemo} onChange={e => setWaitingMemo(e.target.value)} placeholder="メモ（任意）" rows={2} className={inputCls} />
          <div className="flex gap-2">
            <button onClick={handleWaiting} className="bg-slack-yellow text-white px-4 py-1.5 rounded-md text-sm font-medium">設定</button>
            <button onClick={() => setShowWaiting(false)} className={btnSecondary}>キャンセル</button>
          </div>
        </div>
      )}
      {showRecall && (
        <div className="bg-white border border-main-border rounded-lg p-4 mb-4 space-y-3">
          <h3 className="font-semibold text-sm text-main-text">タスクを巻き取る</h3>
          <textarea value={recallMemo} onChange={e => setRecallMemo(e.target.value)} placeholder="メモ（任意）" rows={2} className={inputCls} />
          <div className="flex gap-2">
            <button onClick={handleRecall} className="bg-purple-600 text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-purple-700">巻き取る</button>
            <button onClick={() => setShowRecall(false)} className={btnSecondary}>キャンセル</button>
          </div>
        </div>
      )}
      {showComplete && (
        <div className="bg-white border border-main-border rounded-lg p-4 mb-4 space-y-3">
          <h3 className="font-semibold text-sm text-main-text">タスクを完了</h3>
          <textarea value={completeMemo} onChange={e => setCompleteMemo(e.target.value)} placeholder="メモ（任意）" rows={2} className={inputCls} />
          <div className="flex gap-2">
            <button onClick={handleComplete} className={btnPrimary}>完了にする</button>
            <button onClick={() => setShowComplete(false)} className={btnSecondary}>キャンセル</button>
          </div>
        </div>
      )}

      {/* Thread / Timeline - Slack thread style */}
      <div className="bg-white border border-main-border rounded-lg overflow-hidden mb-4">
        <div className="px-4 py-3 border-b border-main-border bg-main-hover">
          <h3 className="text-sm font-semibold text-main-text">スレッド · {events.length}件</h3>
        </div>
        <SlackTimeline events={events} currentUserId={userId} onReload={reload} />
      </div>

      {/* Composer - Slack message input style */}
      <div className="bg-white border border-main-border rounded-lg p-3">
        <div className="flex gap-2 items-end">
          <input
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder="メッセージを入力..."
            className="flex-1 border border-main-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent"
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleComment(); } }}
          />
          <button
            onClick={handleComment}
            disabled={!comment.trim()}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              comment.trim()
                ? 'bg-slack-green text-white hover:bg-slack-green-hover'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            送信
          </button>
        </div>
      </div>
    </div>
  );
}
