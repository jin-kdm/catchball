'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  getOrganization, getProject, getOrgMembers, createTask, addProjectMember,
} from '@/lib/store';

const inputCls = "w-full border border-main-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent bg-white";

export default function NewTaskPage() {
  const { orgId, projectId } = useParams<{ orgId: string; projectId: string }>();
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [estimateMinutes, setEstimateMinutes] = useState(60);
  const [priority, setPriority] = useState<1 | 2 | 3>(2);
  const [ballHolder, setBallHolder] = useState('');
  const [error, setError] = useState('');

  const org = getOrganization(orgId);
  const project = getProject(projectId);
  const orgMembers = getOrgMembers(orgId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !detail.trim() || !dueAt || !ballHolder) {
      setError('全ての必須項目を入力してください');
      return;
    }

    addProjectMember(projectId, ballHolder);

    const task = createTask({
      org_id: orgId,
      project_id: projectId,
      title: title.trim(),
      detail: detail.trim(),
      due_at: new Date(dueAt).toISOString(),
      estimate_minutes: estimateMinutes,
      priority,
      ball_holder_user_id: ballHolder,
    });

    router.push(`/org/${orgId}/task/${task.id}`);
  };

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-2 text-xs text-main-text-light mb-1">
        <Link href={`/org/${orgId}`} className="hover:text-slack-accent transition-colors">{org?.name}</Link>
        <span>›</span>
        <Link href={`/org/${orgId}/project/${projectId}`} className="hover:text-slack-accent transition-colors"># {project?.name}</Link>
      </div>
      <div className="pb-4 mb-5 border-b border-main-border">
        <h1 className="text-xl font-bold text-main-text">タスク作成</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 bg-white border border-main-border rounded-lg p-6">
        <div>
          <label className="block text-sm font-semibold text-main-text mb-1.5">タスク名 <span className="text-slack-red">*</span></label>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            className={inputCls}
            placeholder="タスク名を入力"
            autoFocus
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-main-text mb-1.5">タスク詳細 <span className="text-slack-red">*</span></label>
          <textarea
            value={detail}
            onChange={e => setDetail(e.target.value)}
            rows={4}
            className={inputCls}
            placeholder="タスクの詳細を入力"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-main-text mb-1.5">締切 <span className="text-slack-red">*</span></label>
            <input
              type="datetime-local"
              value={dueAt}
              onChange={e => setDueAt(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-main-text mb-1.5">想定作業時間（分）<span className="text-slack-red">*</span></label>
            <input
              type="number"
              value={estimateMinutes}
              onChange={e => setEstimateMinutes(parseInt(e.target.value) || 0)}
              min={1}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-main-text mb-1.5">優先度</label>
            <select
              value={priority}
              onChange={e => setPriority(parseInt(e.target.value) as 1 | 2 | 3)}
              className={inputCls}
            >
              <option value={1}>高</option>
              <option value={2}>中</option>
              <option value={3}>低</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-main-text mb-1.5">初回担当者 <span className="text-slack-red">*</span></label>
            <select
              value={ballHolder}
              onChange={e => setBallHolder(e.target.value)}
              className={inputCls}
            >
              <option value="">選択...</option>
              {orgMembers.map(m => (
                <option key={m.user_id} value={m.user_id}>{m.profile.display_name}</option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md px-3 py-2">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            className="bg-slack-green text-white px-6 py-2 rounded-md font-medium text-sm hover:bg-slack-green-hover transition-colors"
          >
            作成
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="text-main-text-dim px-4 py-2 text-sm hover:text-main-text transition-colors"
          >
            キャンセル
          </button>
        </div>
      </form>
    </div>
  );
}
