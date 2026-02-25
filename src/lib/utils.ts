export function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('ja-JP', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('ja-JP', {
    month: '2-digit', day: '2-digit',
  });
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}分`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}時間${m}分` : `${h}時間`;
}

export function timeAgo(dateStr: string): string {
  const now = new Date();
  const d = new Date(dateStr);
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'たった今';
  if (diffMin < 60) return `${diffMin}分前`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}時間前`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD}日前`;
}

export function elapsedTime(createdAt: string): string {
  const now = new Date();
  const d = new Date(createdAt);
  const diffMs = now.getTime() - d.getTime();
  const diffH = Math.floor(diffMs / 3600000);
  if (diffH < 24) return `${diffH}時間`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD}日`;
}

export function priorityLabel(p: number): string {
  switch (p) {
    case 1: return '高';
    case 2: return '中';
    case 3: return '低';
    default: return '中';
  }
}

export function priorityColor(p: number): string {
  switch (p) {
    case 1: return 'text-red-600 bg-red-50';
    case 2: return 'text-yellow-600 bg-yellow-50';
    case 3: return 'text-blue-600 bg-blue-50';
    default: return 'text-gray-600 bg-gray-50';
  }
}

export function statusLabel(s: string): string {
  switch (s) {
    case 'OPEN': return '未着手';
    case 'IN_PROGRESS': return '進行中';
    case 'WAITING_EXTERNAL': return '外部待ち';
    case 'DONE': return '完了';
    default: return s;
  }
}

export function statusColor(s: string): string {
  switch (s) {
    case 'OPEN': return 'text-gray-700 bg-gray-100';
    case 'IN_PROGRESS': return 'text-blue-700 bg-blue-100';
    case 'WAITING_EXTERNAL': return 'text-orange-700 bg-orange-100';
    case 'DONE': return 'text-green-700 bg-green-100';
    default: return 'text-gray-700 bg-gray-100';
  }
}

/**
 * 締切までの残り時間に応じた緊急度クラスを返す
 * - 期限切れ: 赤系 pulse
 * - 24時間以内: 赤系
 * - 3日以内: オレンジ系
 * - 7日以内: 黄色系
 * - それ以外: なし
 */
export type DueUrgency = 'overdue' | 'today' | 'soon' | 'upcoming' | 'normal';

export function getDueUrgency(dueAt: string | undefined | null): DueUrgency {
  if (!dueAt) return 'normal';
  const now = new Date().getTime();
  const due = new Date(dueAt).getTime();
  const diffH = (due - now) / 3600000;

  if (diffH < 0) return 'overdue';
  if (diffH < 24) return 'today';
  if (diffH < 72) return 'soon';
  if (diffH < 168) return 'upcoming';
  return 'normal';
}

export function dueUrgencyRowClass(urgency: DueUrgency): string {
  switch (urgency) {
    case 'overdue': return 'bg-red-50 border-l-4 border-l-red-500 animate-urgency-pulse';
    case 'today':   return 'bg-red-50/60 border-l-4 border-l-red-400';
    case 'soon':    return 'bg-orange-50/60 border-l-4 border-l-orange-400';
    case 'upcoming': return 'bg-yellow-50/40 border-l-4 border-l-yellow-400';
    default: return '';
  }
}

export function dueUrgencyBadge(urgency: DueUrgency): string {
  switch (urgency) {
    case 'overdue': return '🔥 期限切れ';
    case 'today':   return '⚠️ 本日中';
    case 'soon':    return '⏰ 3日以内';
    case 'upcoming': return '📅 1週間以内';
    default: return '';
  }
}

export function dueUrgencyBadgeClass(urgency: DueUrgency): string {
  switch (urgency) {
    case 'overdue': return 'text-red-700 bg-red-100 animate-bounce-subtle';
    case 'today':   return 'text-red-600 bg-red-50';
    case 'soon':    return 'text-orange-600 bg-orange-50';
    case 'upcoming': return 'text-yellow-700 bg-yellow-50';
    default: return '';
  }
}
