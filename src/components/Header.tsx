import React from 'react';
import { LogOut, Home, Sparkles } from 'lucide-react';
import { NotificationCenter } from './NotificationCenter';
import { Inquiry } from '../data/mockInquiries';

interface HeaderProps {
  onGoToUserView: () => void;
  onLogout: () => void;
  inquiries: Inquiry[];
  onSelectInquiry: (inquiryId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ onGoToUserView, onLogout, inquiries, onSelectInquiry }) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-6 py-3.5 flex items-center justify-between">
      {/* Left: Go to user view button */}
      <button
        onClick={onGoToUserView}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
      >
        <Home className="w-4 h-4 text-slate-500" />
        <span>사용자 화면으로</span>
      </button>

      {/* Center: Branding */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm shadow-blue-500/20">
          <Sparkles className="w-4 h-4" />
        </div>
        <span className="text-base font-bold text-slate-900 tracking-tight">홈밸런스 대시보드</span>
      </div>

      {/* Right: Notification Center & Logout button */}
      <div className="flex items-center gap-3">
        <NotificationCenter inquiries={inquiries} onSelectInquiry={onSelectInquiry} />
        <button
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>로그아웃</span>
        </button>
      </div>
    </header>
  );
};
