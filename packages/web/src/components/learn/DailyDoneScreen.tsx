'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface DailyDoneScreenProps {
  activeMinutesToday: number;
  dailyLimitMinutes: number;
  onGoToDashboard: () => void;
}

export default function DailyDoneScreen({ activeMinutesToday, dailyLimitMinutes, onGoToDashboard }: DailyDoneScreenProps) {
  const [report, setReport] = useState<any>(null);

  useEffect(() => {
    api.getAttentionReport().then(setReport).catch(() => {});
  }, []);

  const hours = Math.floor(activeMinutesToday / 60);
  const mins = activeMinutesToday % 60;

  return (
    <div className="fixed inset-0 z-[100] bg-sf-bg flex items-center justify-center">
      <div className="text-center max-w-md px-6">
        {/* Celebration icon */}
        <div className="relative w-24 h-24 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20 animate-pulse" />
          <div className="absolute inset-2 rounded-full bg-gradient-to-br from-emerald-500/10 to-teal-500/10 flex items-center justify-center">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-emerald-500">
              <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z" />
            </svg>
          </div>
        </div>

        {/* Message */}
        <h2 className="text-2xl font-bold text-sf-text mb-2">Great Work Today!</h2>
        <p className="text-[14px] text-sf-secondary leading-relaxed mb-1">
          You've reached your daily study goal of <span className="text-emerald-500 font-semibold">{dailyLimitMinutes} minutes</span>.
        </p>
        <p className="text-[13px] text-sf-muted/60 mb-8">
          Rest is essential for learning. Your brain will consolidate today's knowledge while you relax.
        </p>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-8">
          <div className="bg-sf-elevated border border-sf-border rounded-xl p-4">
            <p className="text-2xl font-bold text-sf-text">
              {hours > 0 ? `${hours}h ${mins}m` : `${mins}m`}
            </p>
            <p className="text-[11px] text-sf-muted mt-0.5">Time studied today</p>
          </div>
          {report?.weekSummary && (
            <div className="bg-sf-elevated border border-sf-border rounded-xl p-4">
              <p className="text-2xl font-bold text-sf-text">
                {Math.floor(report.weekSummary.totalMinutes / 60) > 0
                  ? `${Math.floor(report.weekSummary.totalMinutes / 60)}h ${report.weekSummary.totalMinutes % 60}m`
                  : `${report.weekSummary.totalMinutes}m`}
              </p>
              <p className="text-[11px] text-sf-muted mt-0.5">This week</p>
            </div>
          )}
          {report?.weekSummary && (
            <>
              <div className="bg-sf-elevated border border-sf-border rounded-xl p-4">
                <p className="text-2xl font-bold text-sf-text">{report.weekSummary.totalSessions}</p>
                <p className="text-[11px] text-sf-muted mt-0.5">Sessions this week</p>
              </div>
              <div className="bg-sf-elevated border border-sf-border rounded-xl p-4">
                <p className="text-2xl font-bold text-sf-text">{report.weekSummary.totalBreaks}</p>
                <p className="text-[11px] text-sf-muted mt-0.5">Breaks taken</p>
              </div>
            </>
          )}
        </div>

        {/* Motivational */}
        <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl px-4 py-3 mb-8">
          <p className="text-[12px] text-emerald-500/80 leading-relaxed">
            Research shows that spaced learning with rest periods leads to better long-term retention
            than marathon study sessions. See you tomorrow!
          </p>
        </div>

        {/* Action */}
        <button
          onClick={onGoToDashboard}
          className="px-8 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[14px] font-semibold rounded-xl hover:from-emerald-500 hover:to-teal-500 transition-all shadow-lg shadow-emerald-900/30"
        >
          Go to Dashboard
        </button>
      </div>
    </div>
  );
}
