'use client';

import Link from 'next/link';

const sections = [
  {
    icon: '🏢',
    title: '組織をつくる',
    body: 'ホーム画面の「組織」タブから新しい組織を作成できます。組織はチームや部門など、メンバーをまとめる単位です。',
    steps: [
      'ホーム → 「組織」タブを開く',
      '「組織を作成」をクリック',
      '組織名を入力して作成',
    ],
  },
  {
    icon: '👥',
    title: 'メンバーを招待する',
    body: '組織ページでメールアドレスを入力し、メンバーを招待できます。招待されたメンバーはアカウント登録後、自動的に組織に参加します。',
    steps: [
      '組織ページを開く',
      '「メンバーを招待」にメールアドレスを入力',
      '「招待」をクリック',
    ],
  },
  {
    icon: '#',
    title: 'プロジェクトをつくる',
    body: '組織の中にプロジェクトを作成します。プロジェクトはタスクをまとめる場所です。ホーム画面からも直接作成できます。',
    steps: [
      '組織ページの「プロジェクト」セクションへ',
      'プロジェクト名と説明を入力',
      '「作成」をクリック',
    ],
  },
  {
    icon: '📝',
    title: 'タスクを作成する',
    body: 'プロジェクトページまたはホーム画面から新しいタスクを作成できます。タイトル・詳細・締切・優先度・予定工数・最初のボールを持つ人を設定します。',
    steps: [
      'プロジェクトページで「+ タスク作成」をクリック、またはホーム画面上部のフォームから',
      '必要事項を入力（ホームからの場合はプロジェクトも選択）',
      '「タスクを作成」をクリック',
    ],
  },
  {
    icon: '⚾',
    title: 'ボールを投げる（ハンドオフ）',
    body: 'CatchBallの核心機能です。タスクの「ボール」は、今そのタスクの対応責任を持っている人を表します。作業が終わったら次の担当者にボールを投げましょう。渡すときは「やったこと」と「次やってほしいこと」を記録します。「ボール期限」と「ボールの想定作業時間」も設定できます。渡す相手のタスクが多い場合は警告が表示されます。',
    steps: [
      'タスク詳細ページで「⚾ ボールを投げる」をクリック',
      '渡す相手を選択',
      '「やったこと」「次やってほしいこと」を入力',
      'ボール期限・想定作業時間を設定（任意）',
      '「投げる」をクリック（相手がタスク過多の場合は確認ダイアログ表示）',
    ],
  },
  {
    icon: '📊',
    title: '作業報告をする',
    body: 'ボールを持っている間の作業進捗を報告できます。作業内容とかかった時間を記録することで、実作業時間が自動集計されます。',
    steps: [
      'タスク詳細ページで「📊 作業報告」をクリック',
      '作業内容を入力',
      '作業時間（分）を入力',
      '「報告」をクリック',
    ],
  },
  {
    icon: '⏳',
    title: '外部待ちにする',
    body: '外部の返答やリソースを待っている場合、タスクを「外部待ち」状態にできます。3日以上解消されない場合は「要催促」アラートが表示されます。',
    steps: [
      'タスク詳細ページで「⏳ 外部待ち」をクリック',
      'メモを入力（任意）',
      '「設定」をクリック',
    ],
  },
  {
    icon: '✅',
    title: 'タスクを完了する',
    body: 'ボールを持っている人がタスクを完了にできます。完了後はステータスが「完了」に変わります。',
    steps: [
      'タスク詳細ページで「✓ 完了」をクリック',
      'メモを入力（任意）',
      '「完了にする」をクリック',
    ],
  },
  {
    icon: '↩',
    title: 'タスクを巻き取る（管理者）',
    body: '組織の管理者は、他のメンバーが持っているタスクを自分に引き取ることができます。対応が滞っている場合などに使います。',
    steps: [
      'タスク詳細ページで「↩ 巻き取る」をクリック（管理者のみ表示）',
      'メモを入力（任意）',
      '「巻き取る」をクリック',
    ],
  },
  {
    icon: '📋',
    title: '変更申請を出す',
    body: 'タスクの作成者以外が締切や予定工数を変更したい場合、変更申請を出せます。作成者が承認すると反映されます。',
    steps: [
      'タスク詳細ページの締切 or 予定工数の横にある「申請」をクリック',
      '希望値と理由を入力',
      '「申請」をクリック',
      '作成者が承認 / 却下',
    ],
  },
  {
    icon: '🔔',
    title: '通知を確認する',
    body: 'ボールが投げられたとき、締切が近づいたとき、外部待ちが3日以上続いたときなどに通知が届きます。',
    steps: [
      'サイドバーの🔔アイコン、またはホーム→「通知」タブ',
      '通知をクリックして該当タスクへ移動',
      '「すべて既読にする」で一括既読',
    ],
  },
  {
    icon: '🔥',
    title: '締切の色分けについて',
    body: 'タスク一覧では、締切の近さに応じて行の色が変わります。3日以上更新のないタスクには「!」マークが表示されます。',
    steps: [
      '🔥 期限切れ … 赤の点滅表示',
      '⚠️ 本日中（24h以内）… 赤の背景',
      '⏰ 3日以内 … オレンジの背景',
      '📅 1週間以内 … 黄色の背景',
      '❗ 3日以上未更新 … 警告マーク',
    ],
  },
  {
    icon: '🎯',
    title: 'ホーム画面のカスタマイズ',
    body: 'ホーム画面のタスクタブは自由に編集できます。自分のボール以外に、特定のメンバーのタスク状況を追跡するタブを追加できます。',
    steps: [
      'ホーム画面で「タブを編集」をクリック',
      '「タブを追加」で新しいタブを作成',
      'タイプを選択（自分のボール / 他のメンバー / 特定ユーザー / 完了済み）',
      '不要なタブは「×」で削除',
    ],
  },
  {
    icon: '🐾',
    title: 'マスコットキャラクター',
    body: 'ユーザーごとにユニークな動物キャラクターが自動で割り当てられます。タスクの状況に応じてキャラクターの色やアニメーションが変化します。ボールが0個で予定工数も0分なら緑（ハッピー）、適度なら青（頑張ってる）、タスク過多なら赤（ストレス）になります。',
    steps: [
      '緑: ボール0個 かつ 予定工数0分',
      '青: ボール1〜5個 かつ 予定工数1〜400分',
      '赤: ボール6個以上 または 予定工数401分以上',
    ],
  },
];

export default function GuidePage() {
  return (
    <div className="animate-fade-in">
      <div className="flex items-center gap-3 mb-6 pb-3 border-b border-main-border">
        <h1 className="text-xl font-bold text-main-text">使い方ガイド</h1>
      </div>

      <p className="text-sm text-main-text-dim mb-6">
        CatchBall は「ボール（対応責任）」を投げ合うことでタスクを進めるチーム向けタスク管理ツールです。ボールは抱え込まず、どんどん投げ返しましょう！
      </p>

      <div className="space-y-4 stagger-children">
        {sections.map((sec, i) => (
          <details
            key={i}
            className="bg-white border border-main-border rounded-lg overflow-hidden group hover-glow"
          >
            <summary className="flex items-center gap-3 px-5 py-4 cursor-pointer select-none hover:bg-main-hover transition-colors list-none">
              <span className="text-2xl shrink-0">{sec.icon}</span>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-semibold text-main-text">{sec.title}</span>
              </div>
              <svg
                className="w-4 h-4 text-main-text-light transition-transform group-open:rotate-90"
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </summary>
            <div className="px-5 pb-4 pt-0 border-t border-main-border">
              <p className="text-sm text-main-text-dim mt-3 mb-3 leading-relaxed">{sec.body}</p>
              <ol className="space-y-1.5">
                {sec.steps.map((step, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm text-main-text">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-slack-accent text-white text-xs flex items-center justify-center font-bold mt-0.5">
                      {j + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </details>
        ))}
      </div>

      <div className="mt-8 text-center">
        <Link
          href="/home"
          className="inline-flex items-center gap-2 bg-slack-green text-white px-6 py-2.5 rounded-md font-medium text-sm hover:bg-slack-green-hover transition-all active:scale-95"
        >
          ホームに戻る →
        </Link>
      </div>
    </div>
  );
}
