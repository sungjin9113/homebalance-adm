import React, { useState } from 'react';
import { Review, mockReviews as initialReviews } from '../data/mockInquiries';
import { Star, MessageSquare, ShieldCheck, CheckCircle2, Eye, EyeOff } from 'lucide-react';

export const ReviewDashboard: React.FC = () => {
  const [reviews, setReviews] = useState<Review[]>(initialReviews);

  const toggleStatus = (id: string) => {
    setReviews(reviews.map(r => r.id === id ? { ...r, status: r.status === '게시중' ? '숨김처리' : '게시중' } : r));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 shrink-0 mt-0.5">
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">고객 리뷰 관리</h1>
            <p className="text-sm text-slate-500 mt-0.5">클린 서비스 이용 고객의 생생한 리뷰와 평점을 확인하고 관리합니다.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {reviews.map((rev) => (
          <div key={rev.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span className="font-bold text-slate-900 text-sm">{rev.customerName} 고객님</span>
                <span className="text-slate-300">·</span>
                <span className="text-xs text-slate-500">{rev.service}</span>
                <span className="text-slate-300">·</span>
                <span className="text-xs text-blue-600 font-medium">담당: {rev.partnerName}</span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                  <span className="text-xs font-bold text-slate-700 ml-1">{rev.rating}.0</span>
                </div>

                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  rev.status === '게시중' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                }`}>
                  {rev.status}
                </span>

                <button
                  onClick={() => toggleStatus(rev.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                >
                  {rev.status === '게시중' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{rev.status === '게시중' ? '숨기기' : '게시하기'}</span>
                </button>
              </div>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-lg border border-slate-100">
              "{rev.content}"
            </p>

            <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
              <span>작성일: {rev.date}</span>
              <span className="text-emerald-600 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> 검증된 실제 이용 고객
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
