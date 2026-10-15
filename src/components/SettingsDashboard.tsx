import React, { useState } from 'react';
import { Settings, Shield, Bell, Key, Save } from 'lucide-react';

export const SettingsDashboard: React.FC = () => {
  const [companyName, setCompanyName] = useState('온다클린 (OndaClean)');
  const [csPhone, setCsPhone] = useState('1644-0000');
  const [autoMatching, setAutoMatching] = useState(true);
  const [kakaoAlerts, setKakaoAlerts] = useState(true);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    alert('시스템 환경설정이 성공적으로 저장되었습니다.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 shrink-0 mt-0.5">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">시스템 환경설정</h1>
            <p className="text-sm text-slate-500 mt-0.5">관리자 권한, 알림 톡 연동 및 회사 기본 정보를 설정합니다.</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-100">기본 비즈니스 정보</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">상호명</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full p-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">고객센터 대표번호</label>
              <input
                type="text"
                value={csPhone}
                onChange={(e) => setCsPhone(e.target.value)}
                className="w-full p-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-slate-100">
          <h3 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-100">자동화 및 알림 설정</h3>
          <div className="space-y-3">
            <label className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-slate-800">신규 문의 접수 시 인근 파트너 자동 매칭 제안</div>
                <div className="text-xs text-slate-500 mt-0.5">접수 지역과 파트너 활동 반경을 AI 기반으로 매칭합니다.</div>
              </div>
              <input
                type="checkbox"
                checked={autoMatching}
                onChange={(e) => setAutoMatching(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-slate-800">카카오 알림톡 및 고객 상태 변경 실시간 연동</div>
                <div className="text-xs text-slate-500 mt-0.5">상태 변경 시 고객에게 안내 톡을 자동으로 발송합니다.</div>
              </div>
              <input
                type="checkbox"
                checked={kakaoAlerts}
                onChange={(e) => setKakaoAlerts(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-100">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>설정 변경사항 저장</span>
          </button>
        </div>
      </form>
    </div>
  );
};
