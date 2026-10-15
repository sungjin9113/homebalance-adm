import React, { useState } from 'react';
import { Partner, mockPartners as initialPartners } from '../data/mockInquiries';
import { Users, UserPlus, Star, MapPin, Phone, ShieldCheck, CheckCircle, Search } from 'lucide-react';

export const PartnerDashboard: React.FC = () => {
  const [partners, setPartners] = useState<Partner[]>(initialPartners);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRegion, setNewRegion] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const filtered = partners.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.region.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.phone.includes(searchTerm)
  );

  const handleAddPartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newRegion || !newPhone) {
      alert('모든 정보를 입력해 주세요.');
      return;
    }
    const newP: Partner = {
      id: 'p_' + Date.now(),
      name: newName,
      region: newRegion,
      phone: newPhone,
      rating: 5.0,
      completedJobs: 0,
      status: '활동중',
      joinedDate: new Date().toISOString().split('T')[0],
    };
    setPartners([newP, ...partners]);
    setNewName('');
    setNewRegion('');
    setNewPhone('');
    setShowAddModal(false);
    alert('새로운 시공 파트너가 성공적으로 등록되었습니다.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0 mt-0.5">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">시공 파트너 관리</h1>
            <p className="text-sm text-slate-500 mt-0.5">온다클린 전문 클리닝 파트너 및 팀장 배정 현황을 관리합니다.</p>
          </div>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-sm"
        >
          <UserPlus className="w-4 h-4" />
          <span>신규 파트너 등록</span>
        </button>
      </div>

      {/* Search & Stats */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="파트너 이름, 지역, 연락처 검색..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-900 placeholder:text-slate-400"
          />
        </div>
        <div className="text-xs text-slate-500">
          전체 등록 파트너: <span className="font-semibold text-slate-900">{partners.length}명</span> (활성: {partners.filter(p => p.status === '활동중').length}명)
        </div>
      </div>

      {/* Partners Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((partner) => (
          <div key={partner.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 hover:border-slate-300 transition-all">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-base">
                  {partner.name[0]}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{partner.name} 파트너</h3>
                  <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{partner.region}</span>
                  </div>
                </div>
              </div>

              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                partner.status === '활동중' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
              }`}>
                {partner.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-100 text-center">
              <div>
                <span className="text-[11px] text-slate-400 block">평점</span>
                <span className="text-sm font-bold text-slate-800 flex items-center justify-center gap-1 mt-0.5">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {partner.rating}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">완료 시공</span>
                <span className="text-sm font-bold text-slate-800 mt-0.5 block">{partner.completedJobs}건</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">합류일</span>
                <span className="text-xs font-medium text-slate-700 mt-1 block">{partner.joinedDate}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-500 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-mono">{partner.phone}</span>
              </span>
              <button 
                onClick={() => alert(`${partner.name} 파트너 상세 정산 및 시공 내역 페이지로 이동합니다.`)}
                className="text-blue-600 hover:text-blue-700 font-semibold"
              >
                상세보기 →
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Partner Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-slate-900">신규 시공 파트너 등록</h3>
            <form onSubmit={handleAddPartner} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">파트너(팀장) 성명</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="예: 김철수"
                  className="w-full p-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">담당 지역</label>
                <input
                  type="text"
                  value={newRegion}
                  onChange={(e) => setNewRegion(e.target.value)}
                  placeholder="예: 서울 강남/서초"
                  className="w-full p-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">연락처</label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="예: 010-0000-0000"
                  className="w-full p-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-sm"
                >
                  등록 완료
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
