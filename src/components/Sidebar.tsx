import React from 'react';
import { MessageSquareText, Users, Star, BarChart3, Settings, ShieldCheck, Building2 } from 'lucide-react';

export type DashboardTab = 'inquiries' | 'commercial' | 'analytics';

interface SidebarProps {
  currentTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  counts: {
    inquiries: number;
    commercial: number;
  };
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onTabChange, counts }) => {
  const menuItems = [
    {
      id: 'inquiries' as DashboardTab,
      label: '입주/이사/거주',
      icon: MessageSquareText,
      count: counts.inquiries,
      badgeColor: 'bg-blue-100 text-blue-700',
    },
    {
      id: 'commercial' as DashboardTab,
      label: '상가/사무실',
      icon: Building2,
      count: counts.commercial,
      badgeColor: 'bg-purple-100 text-purple-700',
    },
    {
      id: 'analytics' as DashboardTab,
      label: '통계 분석',
      icon: BarChart3,
      count: null,
      badgeColor: '',
    },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 min-h-[calc(100vh-61px)]">
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <ShieldCheck className="w-4 h-4 text-blue-400" />
          <span>통합 관리 시스템</span>
        </div>
        <div className="text-sm font-medium text-white mt-1">Onda Clean Admin v2.4</div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.count !== null && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                    isActive ? 'bg-blue-700 text-white' : item.badgeColor
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800 text-xs text-slate-400">
        <div className="font-medium text-slate-300">관리자 접속 계정</div>
        <div className="text-slate-400 truncate mt-0.5">ondaclean91@gmail.com</div>
        <div className="mt-2 text-[10px] text-slate-400">© 2026 OndaClean Inc.</div>
      </div>
    </aside>
  );
};
