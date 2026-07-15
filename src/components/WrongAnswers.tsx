/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Check, Trash2, ArrowRight, Sparkles, Smile } from 'lucide-react';
import { WrongAnswerRecord } from '../types';
import { soundManager } from '../utils/audio';

interface WrongAnswersProps {
  currentUsername: string;
  onBackToMenu: () => void;
}

export default function WrongAnswers({ currentUsername, onBackToMenu }: WrongAnswersProps) {
  const [wrongRecords, setWrongRecords] = useState<WrongAnswerRecord[]>([]);
  const [activeChallenge, setActiveChallenge] = useState<WrongAnswerRecord | null>(null);
  const [userAnswer, setUserAnswer] = useState<string>('');
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; show: boolean } | null>(null);

  // 컴포넌트가 마운트될 때 로컬 스토리지에서 오답 목록을 가져옵니다.
  useEffect(() => {
    loadRecords();
  }, [currentUsername]);

  const loadRecords = () => {
    const saved = localStorage.getItem('gugudan_wrong_answers');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Record<string, WrongAnswerRecord>;
        // 현재 로그인한 사용자의 오답만 걸러냅니다.
        const filtered = Object.values(parsed).filter((record) => record.username === currentUsername);
        // 틀린 횟수가 높은 순, 그리고 최신순으로 정렬
        const sorted = filtered.sort((a, b) => {
          if (b.wrongCount !== a.wrongCount) {
            return b.wrongCount - a.wrongCount;
          }
          return b.lastAttemptTimestamp - a.lastAttemptTimestamp;
        });
        setWrongRecords(sorted);
      } catch (e) {
        console.error('오답 노트를 불러오는 중 오류 발생:', e);
      }
    }
  };

  // 모든 오답 기록 중 현재 사용자 것만 지우기
  const handleClearAll = () => {
    if (window.confirm('정말 내 오답 노트를 깨끗하게 비울까요? 열심히 공부한 기록이 모두 사라져요.')) {
      soundManager.playClick();
      const saved = localStorage.getItem('gugudan_wrong_answers');
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as Record<string, WrongAnswerRecord>;
          // 현재 사용자 오답이 아닌 것만 필터링해서 남김
          const nextDb: Record<string, WrongAnswerRecord> = {};
          Object.keys(parsed).forEach((k) => {
            if (parsed[k].username !== currentUsername) {
              nextDb[k] = parsed[k];
            }
          });
          localStorage.setItem('gugudan_wrong_answers', JSON.stringify(nextDb));
          setWrongRecords([]);
          setActiveChallenge(null);
        } catch (e) {
          console.error(e);
        }
      }
    }
  };

  // 특정 오답 복습 도전 시작
  const startChallenge = (record: WrongAnswerRecord) => {
    soundManager.playClick();
    setActiveChallenge(record);
    setUserAnswer('');
    setFeedback(null);
  };

  // 오답 복습 퀴즈 정답 제출 처리
  const handleSubmitChallenge = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeChallenge || !userAnswer.trim()) return;

    const answerNum = parseInt(userAnswer, 10);
    const correctAnswer = activeChallenge.num1 * activeChallenge.num2;
    const isCorrect = answerNum === correctAnswer;

    if (isCorrect) {
      soundManager.playCorrect();
      setFeedback({ isCorrect: true, show: true });
      
      // 로컬 스토리지 오답 목록에서 오답 횟수를 차감하거나 완전히 지웁니다.
      const saved = localStorage.getItem('gugudan_wrong_answers');
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as Record<string, WrongAnswerRecord>;
          const key = activeChallenge.key;
          if (parsed[key]) {
            if (parsed[key].wrongCount <= 1) {
              // 1번만 틀렸던 거라면 오답 리스트에서 삭제
              delete parsed[key];
            } else {
              // 누적 횟수가 여러 번이라면 1회 감량
              parsed[key].wrongCount -= 1;
              parsed[key].lastAttemptTimestamp = Date.now();
            }
            localStorage.setItem('gugudan_wrong_answers', JSON.stringify(parsed));
          }
        } catch (e) {
          console.error(e);
        }
      }

      // 잠시 후 다음 화면 업데이트
      setTimeout(() => {
        loadRecords();
        setActiveChallenge(null);
        setUserAnswer('');
        setFeedback(null);
      }, 1500);

    } else {
      soundManager.playIncorrect();
      setFeedback({ isCorrect: false, show: true });
      // 오답인 경우 입력창을 비워줍니다.
      setTimeout(() => {
        setUserAnswer('');
        setFeedback(null);
      }, 1200);
    }
  };

  return (
    <div id="wrong-answers-container" className="w-full max-w-2xl mx-auto bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
      {/* 헤더 */}
      <div className="bg-amber-500 text-white p-6 relative flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-white/20 p-2 rounded-2xl">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight">틀린 문제 복습방</h2>
            <p className="text-xs text-amber-100 mt-1">
              틀린 구구단들을 극복하면 한 단계 높은 수학 영웅이 될 수 있어요!
            </p>
          </div>
        </div>

        {wrongRecords.length > 0 && (
          <button
            id="clear-all-wrong-btn"
            onClick={handleClearAll}
            className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-2 rounded-xl transition-all cursor-pointer shadow-sm hover:scale-105"
          >
            <Trash2 className="w-3.5 h-3.5" />
            전체 비우기
          </button>
        )}
      </div>

      <div className="p-6">
        {/* 활성화된 다시 풀기 도전 팝업/카드 */}
        <AnimatePresence mode="wait">
          {activeChallenge && (
            <motion.div
              id="active-wrong-challenge"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-indigo-50 border border-indigo-100 rounded-2xl p-5 mb-6 shadow-sm overflow-hidden"
            >
              <h3 className="text-sm font-bold text-indigo-800 mb-3 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                이 문제를 맞추고 오답 노트에서 없애볼까요?
              </h3>
              
              <form onSubmit={handleSubmitChallenge} className="flex flex-col sm:flex-row items-center gap-4">
                <div className="text-3xl md:text-4xl font-mono font-bold text-indigo-900 tracking-wider">
                  {activeChallenge.num1} × {activeChallenge.num2} =
                </div>
                
                <div className="relative flex-1 w-full sm:w-auto">
                  <input
                    id="challenge-answer-input"
                    type="number"
                    pattern="[0-9]*"
                    inputMode="numeric"
                    autoFocus
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    placeholder="정답 입력"
                    disabled={feedback?.show}
                    className="w-full bg-white border-2 border-indigo-200 rounded-xl px-4 py-2.5 text-xl font-bold font-mono text-center text-indigo-900 focus:outline-none focus:border-indigo-500"
                  />
                  
                  <AnimatePresence>
                    {feedback && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        className={`absolute inset-0 flex items-center justify-center rounded-xl font-bold text-lg text-white ${
                          feedback.isCorrect ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                      >
                        {feedback.isCorrect ? '정답! 멋져요 🌟' : '아쉬워요, 다시 도전! 🍀'}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  id="submit-challenge-btn"
                  type="submit"
                  disabled={feedback?.show || !userAnswer.trim()}
                  className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  확인 <Check className="w-4 h-4" />
                </button>
              </form>
              <div className="mt-3 flex justify-between items-center text-xs text-indigo-500">
                <span>내 마지막 오답: {activeChallenge.lastWrongAnswer}</span>
                <button
                  type="button"
                  onClick={() => { soundManager.playClick(); setActiveChallenge(null); }}
                  className="underline cursor-pointer hover:text-indigo-700"
                >
                  기권하기
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 오답 리스트 */}
        {wrongRecords.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              className="inline-block text-5xl mb-4"
            >
              🎉
            </motion.div>
            <h3 className="text-lg font-bold text-slate-700">틀린 문제가 없어요!</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
              모든 문제를 완벽하게 통과하고 있군요! 훌륭한 구구단 천재예요.
              앞으로도 계속 만점을 노려보세요!
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            <p className="text-xs text-gray-500 font-semibold mb-2">
              총 {wrongRecords.length}개의 약한 문제가 기록되어 있어요. (틀린 횟수 많은 순)
            </p>
            {wrongRecords.map((record) => (
              <motion.div
                key={`wrong-row-${record.key}`}
                layout
                className="flex items-center justify-between p-3.5 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-100 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="bg-red-50 text-red-600 font-sans text-sm font-black px-2.5 py-1.5 rounded-xl border border-red-100">
                    {record.wrongCount}번 실수
                  </div>
                  <div>
                    <span className="font-mono text-lg font-black text-slate-800 tracking-wider">
                      {record.num1} × {record.num2}
                    </span>
                    <span className="text-xs text-slate-400 ml-3 hidden sm:inline">
                      마지막 오답: {record.lastWrongAnswer}
                    </span>
                  </div>
                </div>

                <button
                  id={`solve-wrong-${record.key}`}
                  onClick={() => startChallenge(record)}
                  className="flex items-center gap-1 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs px-3 py-2 rounded-xl cursor-pointer shadow-sm transition-all hover:scale-105 active:scale-95"
                >
                  <span>다시 풀기</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            ))}
          </div>
        )}

        {/* 하단 메인으로 돌아가기 버튼 */}
        <div className="mt-8 flex justify-center">
          <motion.button
            id="back-to-menu-from-wrong-btn"
            onClick={() => { soundManager.playClick(); onBackToMenu(); }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white font-bold px-6 py-3 rounded-2xl cursor-pointer shadow-md transition-all"
          >
            <Smile className="w-4 h-4" />
            <span>메인 화면으로 돌아가기</span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
