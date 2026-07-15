/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Trophy, Trash2, Calendar, Zap, Timer, Flame, Award } from 'lucide-react';
import { GameRecord, GameMode } from '../types';
import { soundManager } from '../utils/audio';

interface LeaderboardProps {
  onBackToMenu: () => void;
}

export default function Leaderboard({ onBackToMenu }: LeaderboardProps) {
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [activeTab, setActiveTab] = useState<GameMode>('timeattack');

  // 컴포넌트 마운트 시 기록을 로컬 스토리지에서 로드합니다.
  useEffect(() => {
    loadRecords();
  }, []);

  const loadRecords = () => {
    const saved = localStorage.getItem('gugudan_leaderboard');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as GameRecord[];
        setRecords(parsed);
      } catch (e) {
        console.error('기록을 로드하지 못했습니다:', e);
      }
    }
  };

  // 모든 명예의 전당 기록 지우기
  const handleClearRecords = () => {
    if (window.confirm('모든 명예의 전당 기록을 삭제하시겠습니까? 한 번 지우면 다시 복구할 수 없어요!')) {
      soundManager.playClick();
      localStorage.removeItem('gugudan_leaderboard');
      setRecords([]);
    }
  };

  // 활성 탭(게임 모드)에 맞는 기록들을 필터링하고 우선순위대로 정렬합니다.
  const filteredRecords = records
    .filter((r) => r.mode === activeTab)
    .sort((a, b) => {
      if (activeTab === 'mission10') {
        // 미션 10은 시간(오름차순)이 가장 짧은 기록이 1위입니다.
        const timeA = a.elapsedTime || 9999999;
        const timeB = b.elapsedTime || 9999999;
        return timeA - timeB;
      } else if (activeTab === 'timeattack') {
        // 타임어택은 점수(내림차순)가 우선이며, 점수가 같으면 맞춘 개수 순입니다.
        if (b.score !== a.score) return b.score - a.score;
        return b.correctCount - a.correctCount;
      } else {
        // 연습 모드는 점수 순
        return b.score - a.score;
      }
    })
    // 최대 10개 기록만 노출합니다.
    .slice(0, 10);

  // 밀리초 형태의 소요 시간을 "초" 포맷으로 변환하는 헬퍼 함수
  const formatTime = (ms?: number) => {
    if (ms === undefined) return '-';
    return `${(ms / 1000).toFixed(2)}초`;
  };

  return (
    <div id="leaderboard-container" className="w-full max-w-2xl mx-auto bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
      {/* 헤더 */}
      <div className="bg-gradient-to-r from-amber-400 to-yellow-500 text-white p-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-white/20 p-2.5 rounded-2xl">
            <Trophy className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight">영광의 명예의 전당</h2>
            <p className="text-xs text-amber-50 mt-1">우리 반에서 구구단 왕은 누구일까요? 친구들과 겨루어 보세요!</p>
          </div>
        </div>

        {records.length > 0 && (
          <button
            id="clear-records-btn"
            onClick={handleClearRecords}
            className="flex items-center gap-1 bg-red-600/80 hover:bg-red-700 text-white text-xs font-bold px-3 py-2 rounded-xl transition-all cursor-pointer shadow-sm hover:scale-105"
          >
            <Trash2 className="w-3.5 h-3.5" />
            순위 비우기
          </button>
        )}
      </div>

      {/* 모드 선택 탭 */}
      <div className="flex border-b border-slate-100 bg-slate-50 p-2">
        {(['timeattack', 'mission10', 'practice'] as const).map((mode) => {
          let label = '';
          let Icon = Zap;
          let activeStyles = '';

          if (mode === 'timeattack') {
            label = '⏱️ 타임어택';
            Icon = Zap;
            activeStyles = 'bg-rose-500 text-white shadow-md';
          } else if (mode === 'mission10') {
            label = '⚡ 미션 10문제';
            Icon = Timer;
            activeStyles = 'bg-indigo-600 text-white shadow-md';
          } else {
            label = '📖 연습 모드';
            Icon = Award;
            activeStyles = 'bg-emerald-600 text-white shadow-md';
          }

          const isActive = activeTab === mode;

          return (
            <button
              key={`tab-${mode}`}
              id={`tab-btn-${mode}`}
              onClick={() => { soundManager.playClick(); setActiveTab(mode); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs md:text-sm font-bold transition-all cursor-pointer ${
                isActive ? activeStyles : 'text-slate-500 hover:bg-slate-200 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-6">
        {filteredRecords.length === 0 ? (
          <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <Trophy className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-600">아직 등록된 기록이 없어요!</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
              지금 구구단 게임을 끝마치고 최초로 영광의 명예의 전당 첫 자리를 차지해보세요!
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredRecords.map((record, idx) => {
              // 1, 2, 3위에 따라 다른 메달이나 배지 스타일 지정
              let medalIcon = <span className="text-sm font-bold text-slate-500">{idx + 1}</span>;
              let rowStyle = 'bg-slate-50 border-slate-100 hover:bg-slate-100';

              if (idx === 0) {
                medalIcon = <span className="text-2xl" role="img" aria-label="금메달">🥇</span>;
                rowStyle = 'bg-yellow-50/70 border-yellow-200 hover:bg-yellow-50';
              } else if (idx === 1) {
                medalIcon = <span className="text-2xl" role="img" aria-label="은메달">🥈</span>;
                rowStyle = 'bg-slate-100/70 border-slate-200 hover:bg-slate-100';
              } else if (idx === 2) {
                medalIcon = <span className="text-2xl" role="img" aria-label="동메달">🥉</span>;
                rowStyle = 'bg-orange-50/70 border-orange-200 hover:bg-orange-100';
              }

              return (
                <motion.div
                  key={`record-${record.id}`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className={`flex items-center justify-between p-3.5 border rounded-2xl transition-all ${rowStyle}`}
                >
                  <div className="flex items-center gap-3">
                    {/* 순위 마커 */}
                    <div className="w-8 h-8 flex items-center justify-center">
                      {medalIcon}
                    </div>

                    {/* 기록 상세 정보 */}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-xs text-indigo-900 bg-indigo-50 border border-indigo-150 px-2 py-0.5 rounded-md">
                          👤 {record.username || '익명'}
                        </span>
                        <span className="font-bold text-sm text-slate-800">
                          {record.selectedTable === 'random' ? '전체 섞어서(랜덤)' : `${record.selectedTable}단 학습`}
                        </span>
                        <span className="text-[10px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded-full font-semibold">
                          정확도 {Math.round((record.correctCount / (record.totalCount || 1)) * 100)}%
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1">
                        <Calendar className="w-3 h-3" />
                        <span>{record.date}</span>
                      </div>
                    </div>
                  </div>

                  {/* 수치적 기록 */}
                  <div className="text-right">
                    {activeTab === 'mission10' ? (
                      <div className="flex flex-col items-end">
                        <span className="text-sm font-black text-indigo-700 font-mono">
                          {formatTime(record.elapsedTime)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {record.correctCount}/{record.totalCount} 맞춤
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-end">
                        <span className="text-sm font-black text-rose-600 font-mono flex items-center gap-0.5">
                          {record.score}점
                        </span>
                        <span className="text-[10px] text-slate-400">
                          정답수 {record.correctCount}개
                        </span>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* 돌아가기 */}
        <div className="mt-8 flex justify-center">
          <motion.button
            id="back-to-menu-from-leaderboard-btn"
            onClick={() => { soundManager.playClick(); onBackToMenu(); }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white font-bold px-6 py-3 rounded-2xl cursor-pointer shadow-md transition-all"
          >
            <span>메인 화면으로 돌아가기</span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
