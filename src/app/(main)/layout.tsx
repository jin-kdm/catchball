'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import {
  getCurrentUserId, getMyOrganizations, getMyOrgProjects,
  getUnreadNotificationCount, getOrgTaskCount,
  updateProfile, getLoggedInAccounts, switchAccount,
} from '@/lib/store';

// ===== Icons (inline SVGs) =====
const HomeIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0h4" />
  </svg>
);
const BellIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0a3 3 0 11-6 0m6 0H9" />
  </svg>
);
const HashIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
  </svg>
);
const ChevronIcon = ({ open }: { open: boolean }) => (
  <svg className={`w-3 h-3 transition-transform ${open ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
  </svg>
);
const BuildingIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);

function Sidebar() {
  const { user, signOut, refresh } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [orgs, setOrgs] = useState<{ id: string; name: string; myBall: number }[]>([]);
  const [orgProjects, setOrgProjects] = useState<Record<string, { id: string; name: string }[]>>({});
  const [expandedOrgs, setExpandedOrgs] = useState<Record<string, boolean>>({});
  const [unreadCount, setUnreadCount] = useState(0);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState('');

  const reload = useCallback(() => {
    const userId = getCurrentUserId();
    if (!userId) return;
    const myOrgs = getMyOrganizations();
    setOrgs(myOrgs.map(o => {
      const counts = getOrgTaskCount(o.id, userId);
      return { id: o.id, name: o.name, myBall: counts.myBall };
    }));

    const projMap: Record<string, { id: string; name: string }[]> = {};
    myOrgs.forEach(o => {
      projMap[o.id] = getMyOrgProjects(o.id).map(p => ({ id: p.id, name: p.name }));
    });
    setOrgProjects(projMap);
    setUnreadCount(getUnreadNotificationCount());

    // Auto-expand first org or current org
    if (myOrgs.length > 0) {
      const currentOrgMatch = pathname.match(/\/org\/([^/]+)/);
      const expandId = currentOrgMatch?.[1] || myOrgs[0].id;
      setExpandedOrgs(prev => ({ ...prev, [expandId]: true }));
    }
  }, [pathname]);

  useEffect(() => { reload(); }, [reload]);

  const toggleOrg = (orgId: string) => {
    setExpandedOrgs(prev => ({ ...prev, [orgId]: !prev[orgId] }));
  };

  const isActive = (path: string) => pathname === path;

  const isNotificationsActive = pathname === '/home' && searchParams.get('tab') === 'notifications';

  return (
    <aside className="w-64 bg-slack-sidebar flex flex-col h-screen shrink-0">
      {/* Workspace header */}
      <div className="px-4 h-12 flex items-center border-b border-slack-border shrink-0">
        <h1 className="text-slack-text-bright font-bold text-lg tracking-tight flex items-center gap-2">
          <span className="text-xl animate-float">&#x26BE;</span>
          CatchBall
        </h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
        {/* Home */}
        <Link
          href="/home"
          className={`flex items-center gap-2.5 px-3 py-1.5 rounded-md text-sm transition-colors ${
            isActive('/home') && !isNotificationsActive
              ? 'bg-slack-sidebar-active text-slack-text-bright'
              : 'text-slack-channel hover:bg-slack-sidebar-hover'
          }`}
        >
          <HomeIcon />
          <span>ホーム</span>
        </Link>

        {/* Notifications */}
        <button
          onClick={() => router.push('/home?tab=notifications')}
          className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md text-sm transition-colors ${
            isNotificationsActive
              ? 'bg-slack-sidebar-active text-slack-text-bright'
              : 'text-slack-channel hover:bg-slack-sidebar-hover'
          }`}
        >
          <BellIcon />
          <span>通知</span>
          {unreadCount > 0 && (
            <span className="ml-auto bg-slack-red text-white text-xs font-bold rounded-full px-1.5 py-0.5 min-w-[20px] text-center animate-bounce-subtle">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {/* Guide */}
        <Link
          href="/guide"
          className={`flex items-center gap-2.5 px-3 py-1.5 rounded-md text-sm transition-colors ${
            isActive('/guide')
              ? 'bg-slack-sidebar-active text-slack-text-bright'
              : 'text-slack-channel hover:bg-slack-sidebar-hover'
          }`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <span>使い方</span>
        </Link>

        {/* Divider */}
        <div className="h-px bg-slack-border my-2 mx-1" />

        {/* Organizations & Projects */}
        {orgs.map(org => (
          <div key={org.id}>
            <button
              onClick={() => toggleOrg(org.id)}
              className="w-full flex items-center gap-1.5 px-2 py-1 rounded-md text-sm text-slack-channel hover:bg-slack-sidebar-hover transition-colors"
            >
              <ChevronIcon open={!!expandedOrgs[org.id]} />
              <BuildingIcon />
              <span className="flex-1 text-left truncate font-medium">{org.name}</span>
              {org.myBall > 0 && (
                <span className="bg-slack-red text-white text-xs font-bold rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                  {org.myBall}
                </span>
              )}
            </button>

            {expandedOrgs[org.id] && (
              <div className="ml-3 mt-0.5 space-y-0.5">
                <Link
                  href={`/org/${org.id}`}
                  className={`flex items-center gap-2 px-3 py-1 rounded-md text-sm transition-colors ${
                    isActive(`/org/${org.id}`)
                      ? 'bg-slack-sidebar-active text-slack-text-bright'
                      : 'text-slack-text-dim hover:bg-slack-sidebar-hover'
                  }`}
                >
                  <span className="text-xs">📋</span>
                  <span>概要</span>
                </Link>
                {(orgProjects[org.id] || []).map(proj => (
                  <Link
                    key={proj.id}
                    href={`/org/${org.id}/project/${proj.id}`}
                    className={`flex items-center gap-2 px-3 py-1 rounded-md text-sm transition-colors ${
                      pathname.includes(proj.id)
                        ? 'bg-slack-sidebar-active text-slack-text-bright'
                        : 'text-slack-text-dim hover:bg-slack-sidebar-hover'
                    }`}
                  >
                    <HashIcon />
                    <span className="truncate">{proj.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}

        {orgs.length === 0 && (
          <p className="px-3 py-2 text-xs text-slack-text-dim">
            組織がありません。ホームから作成できます。
          </p>
        )}
      </nav>

      {/* User footer with account menu */}
      <div className="relative px-3 py-3 border-t border-slack-border shrink-0">
        {showAccountMenu && (
          <div className="absolute bottom-full left-2 right-2 mb-1 bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden animate-scale-in z-50">
            {/* Profile Edit */}
            <div className="px-4 py-3 border-b border-gray-100">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">プロフィール</p>
              {editingName ? (
                <div className="flex gap-1.5">
                  <input
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    className="flex-1 border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-slack-accent focus:border-transparent"
                    placeholder="表示名"
                    autoFocus
                    onKeyDown={e => {
                      if (e.key === 'Enter' && newName.trim()) {
                        updateProfile(getCurrentUserId()!, newName.trim());
                        setEditingName(false);
                        refresh();
                        reload();
                      }
                      if (e.key === 'Escape') setEditingName(false);
                    }}
                  />
                  <button
                    onClick={() => {
                      if (newName.trim()) {
                        updateProfile(getCurrentUserId()!, newName.trim());
                        setEditingName(false);
                        refresh();
                        reload();
                      }
                    }}
                    className="bg-slack-green text-white px-2 py-1 rounded text-xs font-medium hover:bg-slack-green-hover"
                  >
                    保存
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => { setNewName(user?.display_name || ''); setEditingName(true); }}
                  className="w-full text-left text-sm text-gray-700 hover:bg-gray-50 rounded px-2 py-1.5 transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                  表示名を変更
                </button>
              )}
            </div>

            {/* Account Switch */}
            {(() => {
              const accounts = getLoggedInAccounts();
              const currentId = getCurrentUserId();
              const others = accounts.filter(a => a.userId !== currentId);
              if (others.length === 0) return null;
              return (
                <div className="px-4 py-3 border-b border-gray-100">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">アカウント切替</p>
                  <div className="space-y-1">
                    {others.map(acc => (
                      <button
                        key={acc.userId}
                        onClick={() => {
                          switchAccount(acc.userId);
                          refresh();
                          setShowAccountMenu(false);
                          reload();
                          router.push('/home');
                        }}
                        className="w-full text-left text-sm text-gray-700 hover:bg-gray-50 rounded px-2 py-1.5 transition-colors flex items-center gap-2"
                      >
                        <div className="w-6 h-6 rounded bg-purple-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {acc.displayName.charAt(0)}
                        </div>
                        <span className="truncate">{acc.displayName}</span>
                        <span className="text-xs text-gray-400 truncate ml-auto">{acc.email}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Logout */}
            <div className="px-4 py-2">
              <button
                onClick={() => { signOut(); router.push('/login'); }}
                className="w-full text-left text-sm text-red-600 hover:bg-red-50 rounded px-2 py-1.5 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                ログアウト
              </button>
            </div>
          </div>
        )}

        <button
          onClick={() => { setShowAccountMenu(!showAccountMenu); setEditingName(false); }}
          className="w-full flex items-center gap-2.5 hover:bg-slack-sidebar-hover rounded-md px-1 py-1 transition-colors"
        >
          <div className="w-8 h-8 rounded-md bg-slack-accent flex items-center justify-center text-white text-sm font-bold shrink-0">
            {user?.display_name?.charAt(0) || '?'}
          </div>
          <div className="flex-1 min-w-0 text-left">
            <p className="text-sm text-slack-text-bright font-medium truncate">{user?.display_name}</p>
            <p className="text-xs text-slack-text-dim">メニュー</p>
          </div>
          <svg className={`w-4 h-4 text-slack-text-dim transition-transform ${showAccountMenu ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
          </svg>
        </button>
      </div>
    </aside>
  );
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (!getCurrentUserId()) {
      router.replace('/login');
    } else {
      setOk(true);
    }
  }, [router]);

  if (!ok) return null;
  return <>{children}</>;
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AuthGuard>
        <div className="flex h-screen overflow-hidden">
          <Sidebar />
          <main className="flex-1 overflow-y-auto bg-main-bg">
            <div className="max-w-5xl mx-auto px-6 py-6">
              {children}
            </div>
          </main>
        </div>
      </AuthGuard>
    </AuthProvider>
  );
}
