'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getTask, getOrganization, getProject, createChangeRequest } from '@/lib/store';
import type { ChangeRequestField } from '@/lib/types';
import { formatDate, formatMinutes } from '@/lib/utils';

const inputCls = "w-full border border-main-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent bg-white";

export default function ChangeRequestPage() {
  const { orgId, taskId } = useParams<{ orgId: string; taskId: string }>();
  const router = useRouter();
  const [field, setField] = useState<ChangeRequestField>('due_at');
  const [afterValue, setAfterValue] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const task = getTask(taskId);
  const org = getOrganization(orgId);
  const project = task ? getProject(task.project_id) : null;

  if (!task) return <p className="text-main-text-light">タスクが見つかりません</p>;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!afterValue || !reason.trim()) {
      setError('全ての項目を入力してください');
      return;
    }

    const val = field === 'due_at' ? new Date(afterValue).toISOString() : afterValue;
    const result = createChangeRequest(taskId, field, val, reason.trim());
    if (!result.ok) {
      setError(result.error || 'エラーが発生しました');
      return;
    }

    router.push(`/org/${orgId}/task/${taskId}`);
  };

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-2 text-xs text-main-text-light mb-1">
        <Link href={`/org/${orgId}`} className="hover:text-slack-accent transition-colors">{org?.name}</Link>
        <span>›</span>
        <Link href={`/org/${orgId}/project/${project?.id}`} className="hover:text-slack-accent transition-colors"># {project?.name}</Link>
        <span>›</span>
        <Link href={`/org/${orgId}/task/${taskId}`} className="hover:text-slack-accent transition-colors">{task.title}</Link>
      </div>
      <div className="pb-4 mb-5 border-b border-main-border">
        <h1 className="text-xl font-bold text-main-text">変更申請</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 bg-white border border-main-border rounded-lg p-6">
        <div>
          <label className="block text-sm font-semibold text-main-text mb-1.5">変更項目</label>
          <select
            value={field}
            onChange={e => { setField(e.target.value as ChangeRequestField); setAfterValue(''); }}
            className={inputCls}
          >
            <option value="due_at">締切</option>
            <option value="estimate_minutes">想定作業時間</option>
          </select>
          <p className="text-xs text-main-text-light mt-1.5">
            現在の値: {field === 'due_at' ? formatDate(task.due_at) : formatMinutes(task.estimate_minutes)}
          </p>
        </div>

        <div>
          <label className="block text-sm font-semibold text-main-text mb-1.5">希望値 <span className="text-slack-red">*</span></label>
          {field === 'due_at' ? (
            <input
              type="datetime-local"
              value={afterValue}
              onChange={e => setAfterValue(e.target.value)}
              className={inputCls}
            />
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={afterValue}
                onChange={e => setAfterValue(e.target.value)}
                min={1}
                className={inputCls}
                placeholder="分"
              />
              <span className="text-sm text-main-text-light shrink-0">分</span>
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-main-text mb-1.5">理由 <span className="text-slack-red">*</span></label>
          <textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            rows={3}
            className={inputCls}
            placeholder="変更の理由を記入してください"
          />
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
            申請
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
