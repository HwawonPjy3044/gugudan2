/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Zap,
  Timer,
  Award,
  BookOpen,
  Trophy,
  Play,
  RotateCcw,
  ArrowRight,
  Smile,
  X,
  Volume2,
  Lightbulb,
  Check,
  AlertCircle,
  UserPlus,
  LogIn,
  LogOut,
  Lock,
  User as UserIcon,
  Flame
} from 'lucide-react';

import { GameMode, Question, GameRecord, WrongAnswerRecord, User } from './types';
import { soundManager } from './utils/audio';
import SoundToggle from './components/SoundToggle';
import VisualHint from './components/VisualHint';
import Keypad from './components/Keypad';
import WrongAnswers from './components/WrongAnswers';
import Leaderboard from './components/Leaderboard';

export default function App() {
  // --- [사용자 계정 상태 및 가입/로그인 정의] ---
  const [currentUser, setCurrentUser] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('gugudan_current_user');
    }
    return null;
  });

  const [authMode, setAuthMode] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');
  const [authUsername, setAuthUsername] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');

  // 회원가입 처리 함수
  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const username = authUsername.trim();
    const password = authPassword.trim();

    if (!username || !password) {
      setAuthError('이름과 비밀번호를 모두 입력해 주세요!');
      soundManager.playIncorrect();
      return;
    }

    if (username.length < 2) {
      setAuthError('이름은 2글자 이상이어야 해요!');
      soundManager.playIncorrect();
      return;
    }

    // 기존 가입 유저 로드
    const savedUsers = localStorage.getItem('gugudan_users');
    let users: User[] = [];
    if (savedUsers) {
      try {
        users = JSON.parse(savedUsers) as User[];
      } catch (err) {
        console.error(err);
      }
    }

    // 아이디 중복 체크
    if (users.some((u) => u.username === username)) {
      setAuthError('이미 가입된 이름이에요! 다른 이름을 입력해 주세요.');
      soundManager.playIncorrect();
      return;
    }

    // 신규 유저 저장
    const newUser: User = {
      username,
      passwordHash: password, // 데모 목적의 비밀번호 평문 비교 (암호화가 필요한 실제 운영 환경에서는 해싱 필수)
    };
    users.push(newUser);
    localStorage.setItem('gugudan_users', JSON.stringify(users));

    soundManager.playVictory();
    // 가입 성공 즉시 자동 로그인
    setCurrentUser(username);
    localStorage.setItem('gugudan_current_user', username);
    setAuthUsername('');
    setAuthPassword('');
  };

  // 로그인 처리 함수
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const username = authUsername.trim();
    const password = authPassword.trim();

    if (!username || !password) {
      setAuthError('이름과 비밀번호를 모두 입력해 주세요!');
      soundManager.playIncorrect();
      return;
    }

    // 기존 가입 유저 로드
    const savedUsers = localStorage.getItem('gugudan_users');
    let users: User[] = [];
    if (savedUsers) {
      try {
        users = JSON.parse(savedUsers) as User[];
      } catch (err) {
        console.error(err);
      }
    }

    const found = users.find((u) => u.username === username);
    if (!found || found.passwordHash !== password) {
      setAuthError('이름 혹은 비밀번호가 틀렸어요. 다시 한 번 확인해 보세요!');
      soundManager.playIncorrect();
      return;
    }

    soundManager.playCorrect();
    setCurrentUser(username);
    localStorage.setItem('gugudan_current_user', username);
    setAuthUsername('');
    setAuthPassword('');
  };

  // 로그아웃 처리 함수
  const handleLogout = () => {
    if (window.confirm('정말 로그아웃하고 회원 가입/로그인 화면으로 갈까요?')) {
      soundManager.playClick();
      setCurrentUser(null);
      localStorage.removeItem('gugudan_current_user');
      setScreen('MENU');
    }
  };

  // --- [상태 관리 정의] ---
  
  // 앱 화면 흐름 제어 ('MENU' | 'PLAYING' | 'RESULT' | 'LEADERBOARD' | 'WRONG_ANSWERS')
  const [screen, setScreen] = useState<'MENU' | 'PLAYING' | 'RESULT' | 'LEADERBOARD' | 'WRONG_ANSWERS'>('MENU');

  // 모드 및 구구단 단수 설정
  const [mode, setMode] = useState<GameMode>('timeattack');
  const [selectedTable, setSelectedTable] = useState<number | 'random'>(2); // 기본 2단

  // 진행 중인 게임 데이터
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [inputValue, setInputValue] = useState<string>('');
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  
  // 힌트 켜짐/꺼짐 설정
  const [showHint, setShowHint] = useState<boolean>(false);

  // 실시간 타이머 관련 상태
  const [timeLeft, setTimeLeft] = useState<number>(30); // 타임어택용 (30초)
  const [elapsedTime, setElapsedTime] = useState<number>(0); // 미션10용 (밀리초)

  // 정답 제출 직후 빠른 피드백을 보여주기 위한 단기 상태
  const [answerFeedback, setAnswerFeedback] = useState<{
    show: boolean;
    isCorrect: boolean;
    correctAnswer: number;
  } | null>(null);

  // 최고 점수 갱신 축하용 플래그
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);

  // 타이머 작동을 위한 레퍼런스
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  // --- [1. 구구단 문제 동적 생성기] ---
  
  // 지정된 조건에 맞춰 무작위 곱셈 문제를 하나 만듭니다.
  const generateSingleQuestion = (table: number | 'random'): Question => {
    // 단수가 'random'이면 2단 ~ 9단 중 무작위 선택
    const num1 = table === 'random' ? Math.floor(Math.random() * 8) + 2 : table;
    // 곱하는 수는 1 ~ 9 사이 무작위
    const num2 = Math.floor(Math.random() * 9) + 1;
    
    return {
      id: Math.random().toString(36).substring(2, 9),
      num1,
      num2,
      correctAnswer: num1 * num2,
      timestamp: Date.now(),
    };
  };

  // 게임 시작 시 초기 문제 세트 준비
  const initializeQuestions = (gameMode: GameMode, table: number | 'random'): Question[] => {
    const list: Question[] = [];
    // 미션 10문제 모드나 연습 모드는 처음에 10문제를 미리 구성합니다.
    // 타임어택은 풀 때마다 무한 공급할 수 있게 넉넉히 세팅하거나 동적으로 추가합니다.
    const count = gameMode === 'timeattack' ? 50 : 10;
    
    for (let i = 0; i < count; i++) {
      list.push(generateSingleQuestion(table));
    }
    return list;
  };

  // --- [2. 게임 제어 로직 (시작, 종료, 기록 저장)] ---

  // 게임 시작하기
  const handleStartGame = () => {
    soundManager.playClick();
    
    const initialQs = initializeQuestions(mode, selectedTable);
    setQuestions(initialQs);
    setCurrentIdx(0);
    setInputValue('');
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setAnswerFeedback(null);
    setIsNewRecord(false);
    setShowHint(false);

    // 모드별 타이머 기동 설정
    if (mode === 'timeattack') {
      setTimeLeft(30);
      setScreen('PLAYING');
      startTimeRef.current = Date.now();
      
      // 1초 단위 타이머 기동
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            handleFinishGame();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

    } else if (mode === 'mission10') {
      setElapsedTime(0);
      setScreen('PLAYING');
      startTimeRef.current = Date.now();
      
      // 밀리초 단위 정밀 타이머 기동 (100ms마다 화면 갱신)
      timerRef.current = setInterval(() => {
        setElapsedTime(Date.now() - startTimeRef.current);
      }, 100);

    } else {
      // 연습 모드 (타이머 없음)
      setScreen('PLAYING');
    }
  };

  // 게임 종료 처리 (결과 정산 및 로컬 저장)
  const handleFinishGame = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    soundManager.playVictory();
    
    // 점수 및 랭킹 정산 진행
    const totalQuestionsSolved = mode === 'timeattack' 
      ? questions.filter(q => q.userAnswer !== undefined).length
      : 10; // 연습/미션은 10문제 고정
    
    const correctCount = questions
      .slice(0, totalQuestionsSolved)
      .filter((q) => q.isCorrect).length;

    // 최종 소요 시간 계산
    const finalElapsedTime = mode === 'mission10' ? Date.now() - startTimeRef.current : undefined;

    // 새 기록 구성
    const newRecord: GameRecord = {
      id: Math.random().toString(36).substring(2, 9),
      username: currentUser || '익명',
      mode,
      selectedTable,
      score,
      correctCount,
      totalCount: totalQuestionsSolved,
      elapsedTime: finalElapsedTime,
      date: new Date().toLocaleString('ko-KR', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    // 로컬 스토리지의 기존 리더보드 불러와서 새 기록 합치기
    const savedLeaderboard = localStorage.getItem('gugudan_leaderboard');
    let currentLeaderboard: GameRecord[] = [];
    if (savedLeaderboard) {
      try {
        currentLeaderboard = JSON.parse(savedLeaderboard) as GameRecord[];
      } catch (e) {
        console.error(e);
      }
    }

    // 신기록 기준 판별 (최고 기록 경신 여부)
    let isRecordBroken = false;
    const sameModeRecords = currentLeaderboard.filter((r) => r.mode === mode);
    
    if (sameModeRecords.length === 0) {
      // 해당 모드 최초 플레이 시 신기록으로 인정
      if (score > 0 || (mode === 'mission10' && correctCount > 0)) {
        isRecordBroken = true;
      }
    } else {
      if (mode === 'mission10') {
        // 미션 10은 시간(오름차순)이 가장 짧은 것이 최고 기록
        const bestTime = Math.min(...sameModeRecords.map((r) => r.elapsedTime || 9999999));
        if (finalElapsedTime && finalElapsedTime < bestTime) {
          isRecordBroken = true;
        }
      } else {
        // 타임어택/연습은 점수(내림차순)가 가장 높은 것이 최고 기록
        const maxScore = Math.max(...sameModeRecords.map((r) => r.score));
        if (score > maxScore) {
          isRecordBroken = true;
        }
      }
    }

    setIsNewRecord(isRecordBroken);

    // 기록 저장
    currentLeaderboard.push(newRecord);
    localStorage.setItem('gugudan_leaderboard', JSON.stringify(currentLeaderboard));

    // 화면 전환
    setScreen('RESULT');
  };

  // 게임 도중 중단하고 나가기
  const handleExitGame = () => {
    if (window.confirm('정말 게임을 중단하고 메인 화면으로 나갈까요?')) {
      soundManager.playClick();
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      setScreen('MENU');
    }
  };

  // --- [3. 정답 제출 및 채점 로직] ---

  const handleAnswerSubmit = () => {
    if (!inputValue.trim() || answerFeedback) return;

    const currentQ = questions[currentIdx];
    const userAnswerInt = parseInt(inputValue, 10);
    const isCorrect = userAnswerInt === currentQ.correctAnswer;

    // 이번 문제의 응답을 업데이트
    const updatedQuestions = [...questions];
    updatedQuestions[currentIdx] = {
      ...currentQ,
      userAnswer: userAnswerInt,
      isCorrect,
    };
    setQuestions(updatedQuestions);

    let nextCombo = combo;
    let nextScore = score;

    if (isCorrect) {
      soundManager.playCorrect();
      nextCombo += 1;
      // 점수 계산: 기본 10점 + 콤보 보너스 (연속 정답에 가산점 제공하여 흥미진진하게 구성)
      nextScore += 10 + (nextCombo - 1) * 2;
      
      // 콤보가 높으면 (예: 5콤보, 10콤보 등) 콤보 상승 효과음 재생
      if (nextCombo > 0 && nextCombo % 5 === 0) {
        soundManager.playCombo(nextCombo);
      }
    } else {
      soundManager.playIncorrect();
      nextCombo = 0; // 실수 시 콤보 리셋

      // 틀린 문항을 오답 노트용 로컬 스토리지 데이터베이스에 자동 누적 기록합니다.
      saveToWrongAnswers(currentQ.num1, currentQ.num2, userAnswerInt);
    }

    // 최고 콤보 갱신 여부 확인
    const nextMaxCombo = Math.max(maxCombo, nextCombo);
    setCombo(nextCombo);
    setMaxCombo(nextMaxCombo);
    setScore(nextScore);

    // 정답 피드백 팝업 연출을 가동합니다. (O / X 대형 표시)
    setAnswerFeedback({
      show: true,
      isCorrect,
      correctAnswer: currentQ.correctAnswer,
    });

    // 0.8초 후 피드백을 지우고 다음 단계로 이동시킵니다.
    setTimeout(() => {
      setAnswerFeedback(null);
      setInputValue('');

      // 다음 문제 이동 판정
      const isLastOfTen = currentIdx >= 9;
      
      if (mode === 'timeattack') {
        // 타임어택: 제한시간 내에 무한 진행
        // 혹시 준비된 50문제를 다 풀 정도로 빠른 친구라면 추가로 공급
        if (currentIdx === questions.length - 1) {
          setQuestions((prev) => [...prev, generateSingleQuestion(selectedTable)]);
        }
        setCurrentIdx((prev) => prev + 1);

      } else {
        // 미션 10문제 및 연습 모드: 10문제 완수 시 종료
        if (isLastOfTen) {
          handleFinishGame();
        } else {
          setCurrentIdx((prev) => prev + 1);
        }
      }
    }, 850);
  };

  // 틀린 문제를 로컬 스토리지에 세밀하게 관리/축적하는 오답 저장 로직
  const saveToWrongAnswers = (num1: number, num2: number, wrongAnswer: number) => {
    const activeUser = currentUser || '익명';
    const key = `${activeUser}-${num1}-${num2}`;
    const saved = localStorage.getItem('gugudan_wrong_answers');
    let db: Record<string, WrongAnswerRecord> = {};

    if (saved) {
      try {
        db = JSON.parse(saved) as Record<string, WrongAnswerRecord>;
      } catch (e) {
        console.error(e);
      }
    }

    if (db[key]) {
      // 이미 한 번 이상 틀린 적이 있다면 횟수 가산 및 정보 업데이트
      db[key].wrongCount += 1;
      db[key].lastWrongAnswer = wrongAnswer;
      db[key].lastAttemptTimestamp = Date.now();
    } else {
      // 최초로 틀린 새로운 문제 등록
      db[key] = {
        key,
        username: activeUser,
        num1,
        num2,
        wrongCount: 1,
        lastWrongAnswer: wrongAnswer,
        lastAttemptTimestamp: Date.now(),
      };
    }

    localStorage.setItem('gugudan_wrong_answers', JSON.stringify(db));
  };

  // --- [4. 키보드 입력 및 제어 핸들링] ---

  // 사용자가 가상 키패드 외에도 컴퓨터 키보드로 숫자를 칠 수 있도록 돕는 리스너 연동
  useEffect(() => {
    if (screen !== 'PLAYING' || answerFeedback) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key;

      if (key >= '0' && key <= '9') {
        setInputValue((prev) => prev + key);
      } else if (key === 'Backspace') {
        setInputValue((prev) => prev.slice(0, -1));
      } else if (key === 'Escape') {
        handleExitGame();
      } else if (key === 'Enter') {
        handleAnswerSubmit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [screen, currentIdx, inputValue, answerFeedback, questions]);

  // 안전성 조치: 컴포넌트가 언마운트되면 타이머를 확실히 해제합니다.
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // --- [5. 화면 렌더링 세분화] ---

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col items-center justify-center p-4">
      {/* 로그인하지 않은 경우 로그인/회원가입 화면을 보여줍니다. */}
      {!currentUser ? (
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border-4 border-indigo-100 overflow-hidden relative p-6 md:p-8 space-y-6">
          <div className="text-center space-y-2">
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              className="inline-block bg-indigo-100 text-indigo-700 font-bold px-4 py-1.5 rounded-full text-xs"
            >
              🎒 수학 나라 구구단 놀이터!
            </motion.div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">
              {authMode === 'LOGIN' ? '구구단 게임 로그인' : '구구단 모험 회원 가입'}
            </h1>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              {authMode === 'LOGIN' 
                ? '구구단 모험을 하려면 등록한 이름과 비번으로 로그인해 주세요!'
                : '이름(아이디)과 비밀번호를 만들고 구구단 고수가 되어 볼까요?'}
            </p>
          </div>

          <form onSubmit={authMode === 'LOGIN' ? handleLogin : handleSignUp} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-indigo-500" />
                모험가 이름 (아이디)
              </label>
              <input
                id="auth-username-input"
                type="text"
                required
                value={authUsername}
                onChange={(e) => setAuthUsername(e.target.value)}
                placeholder="멋진 이름을 적어주세요 (예: 철수)"
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-indigo-500" />
                비밀번호
              </label>
              <input
                id="auth-password-input"
                type="password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="비밀번호를 입력해 주세요"
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {authError && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-red-50 border border-red-150 text-red-700 text-xs font-bold rounded-xl flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{authError}</span>
              </motion.div>
            )}

            <button
              id="auth-submit-btn"
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3.5 rounded-2xl shadow-md cursor-pointer flex items-center justify-center gap-2 transition-colors"
            >
              {authMode === 'LOGIN' ? (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>로그인하고 게임 시작하기</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>회원 가입 완료하고 모험 시작!</span>
                </>
              )}
            </button>
          </form>

          <div className="text-center pt-2 border-t border-slate-100">
            <button
              id="auth-toggle-btn"
              type="button"
              onClick={() => {
                soundManager.playClick();
                setAuthMode(authMode === 'LOGIN' ? 'SIGNUP' : 'LOGIN');
                setAuthError('');
                setAuthUsername('');
                setAuthPassword('');
              }}
              className="text-xs font-extrabold text-indigo-600 hover:underline"
            >
              {authMode === 'LOGIN' 
                ? '처음 왔나요? 여기서 회원 가입해 보세요!'
                : '이미 아이디가 있나요? 여기서 로그인하세요!'}
            </button>
          </div>
        </div>
      ) : (
        /* 윈도우 중앙의 입체적이고 예쁜 게임 보드 프레임 */
        <div className="w-full max-w-xl bg-white/95 backdrop-blur rounded-3xl shadow-2xl border-4 border-indigo-100 overflow-hidden relative">
          
          {/* 상단 통합 제어 바 */}
          <div className="bg-indigo-50 border-b border-indigo-100 px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-2xl">🎒</span>
              <span className="font-extrabold text-lg text-indigo-900 tracking-tight">수학 나라 구구단</span>
              <span className="text-xs bg-indigo-200/60 text-indigo-850 font-extrabold px-2.5 py-1 rounded-full flex items-center gap-1">
                👤 {currentUser}님
              </span>
            </div>
            <div className="flex items-center gap-3">
              <SoundToggle />
              <button
                id="logout-btn"
                onClick={handleLogout}
                className="flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-red-600 border border-slate-200 hover:border-red-200 bg-white px-2 py-1.5 rounded-lg transition-all shadow-sm cursor-pointer"
                title="로그아웃"
              >
                <LogOut className="w-3 h-3" />
                <span>로그아웃</span>
              </button>
            </div>
          </div>

        {/* --- [A. 메인 메뉴 화면] --- */}
        {screen === 'MENU' && (
          <div id="screen-menu" className="p-6 md:p-8 space-y-6">
            {/* 귀여운 일러스트 느낌의 타이틀 배너 */}
            <div className="text-center space-y-2">
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                className="inline-block bg-indigo-100 text-indigo-700 font-bold px-4 py-1.5 rounded-full text-xs"
              >
                🎮 퐁퐁 튀는 구구단 놀이터!
              </motion.div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-800 tracking-tight leading-none">
                구구단 게임기
              </h1>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                재미있게 문제를 풀고 랭킹에 도전하며 나만의 수학 자신감을 쑥쑥 키워 보아요!
              </p>
            </div>

            {/* 1단계: 게임 모드 정하기 */}
            <div className="space-y-2.5">
              <label className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                1단계: 원하는 게임 모드를 골라보세요!
              </label>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 모드 1: 타임어택 */}
                <button
                  id="mode-btn-timeattack"
                  onClick={() => { soundManager.playClick(); setMode('timeattack'); }}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden ${
                    mode === 'timeattack'
                      ? 'border-rose-500 bg-rose-50/50 shadow-md scale-102'
                      : 'border-slate-100 bg-slate-50 hover:bg-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`p-1.5 rounded-xl ${mode === 'timeattack' ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-600'}`}>
                      <Zap className="w-4 h-4" />
                    </div>
                    <span className="font-extrabold text-sm text-slate-800">⏱️ 타임어택</span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-tight">
                    30초 안에 최대한 많이 맞추는 고난도 도전!
                  </p>
                </button>

                {/* 모드 2: 미션 10문제 */}
                <button
                  id="mode-btn-mission10"
                  onClick={() => { soundManager.playClick(); setMode('mission10'); }}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden ${
                    mode === 'mission10'
                      ? 'border-indigo-500 bg-indigo-50/50 shadow-md scale-102'
                      : 'border-slate-100 bg-slate-50 hover:bg-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`p-1.5 rounded-xl ${mode === 'mission10' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-600'}`}>
                      <Timer className="w-4 h-4" />
                    </div>
                    <span className="font-extrabold text-sm text-slate-800">⚡ 미션 10문제</span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-tight">
                    10문제를 가장 빠르게 돌파하는 스피드 전!
                  </p>
                </button>

                {/* 모드 3: 연습 모드 */}
                <button
                  id="mode-btn-practice"
                  onClick={() => { soundManager.playClick(); setMode('practice'); }}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden ${
                    mode === 'practice'
                      ? 'border-emerald-500 bg-emerald-50/50 shadow-md scale-102'
                      : 'border-slate-100 bg-slate-50 hover:bg-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`p-1.5 rounded-xl ${mode === 'practice' ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-600'}`}>
                      <Award className="w-4 h-4" />
                    </div>
                    <span className="font-extrabold text-sm text-slate-800">📖 연습 모드</span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-tight">
                    시간제한 없이 힌트를 보며 천천히 배워요!
                  </p>
                </button>
              </div>
            </div>

            {/* 2단계: 구구단 단수 고르기 */}
            <div className="space-y-2.5">
              <label className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center justify-between">
                <span>🔢 2단계: 공부할 구구단 단수를 선택하세요!</span>
                <span className="text-[10px] text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-full">
                  {selectedTable === 'random' ? '전체 섞어서 학습' : `${selectedTable}단 집중 학습`}
                </span>
              </label>

              {/* 2단부터 9단 + 전체섞어서 버튼 그리드 */}
              <div className="grid grid-cols-4 gap-2">
                {[2, 3, 4, 5, 6, 7, 8, 9].map((tbl) => (
                  <button
                    key={`table-select-${tbl}`}
                    id={`table-select-btn-${tbl}`}
                    onClick={() => { soundManager.playClick(); setSelectedTable(tbl); }}
                    className={`h-11 rounded-xl text-sm font-extrabold transition-all cursor-pointer border ${
                      selectedTable === tbl
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-md'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {tbl}단
                  </button>
                ))}
                
                {/* 전체 무작위 섞기 버튼 */}
                <button
                  id="table-select-btn-random"
                  onClick={() => { soundManager.playClick(); setSelectedTable('random'); }}
                  className={`col-span-4 h-11 rounded-xl text-xs font-black tracking-wide transition-all cursor-pointer border ${
                    selectedTable === 'random'
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 border-indigo-600 text-white shadow-md'
                      : 'bg-indigo-50 border-indigo-100 text-indigo-800 hover:bg-indigo-100'
                  }`}
                >
                  🎲 모든 단 섞어서 풀기 (종합 문제집)
                </button>
              </div>
            </div>

            {/* 시작 버튼 및 보조 바로가기 */}
            <div className="pt-2 space-y-3">
              <motion.button
                id="start-game-btn"
                onClick={handleStartGame}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-lg py-4 rounded-2xl shadow-lg cursor-pointer flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>재미있는 구구단 시작하기!</span>
              </motion.button>

              <div className="grid grid-cols-2 gap-3 pt-1">
                {/* 오답방 바로가기 */}
                <button
                  id="goto-wrong-btn"
                  onClick={() => { soundManager.playClick(); setScreen('WRONG_ANSWERS'); }}
                  className="flex items-center justify-center gap-1.5 py-3 border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold rounded-xl cursor-pointer transition-all"
                >
                  <BookOpen className="w-4 h-4" />
                  오답 노트 보러가기
                </button>

                {/* 명예의 전당 바로가기 */}
                <button
                  id="goto-leaderboard-btn"
                  onClick={() => { soundManager.playClick(); setScreen('LEADERBOARD'); }}
                  className="flex items-center justify-center gap-1.5 py-3 border border-yellow-300 bg-yellow-50 hover:bg-yellow-100 text-yellow-800 text-xs font-bold rounded-xl cursor-pointer transition-all"
                >
                  <Trophy className="w-4 h-4" />
                  명예의 전당 (순위)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- [B. 게임 플레이 화면] --- */}
        {screen === 'PLAYING' && (
          <div id="screen-playing" className="p-5 md:p-6 space-y-4">
            
            {/* 상단 상태 라인 (타이머 / 진행 상황 / 점수 / 콤보) */}
            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-100">
              
              {/* 좌측: 타이머 혹은 문제 인덱스 정보 */}
              <div className="flex items-center gap-2">
                {mode === 'timeattack' ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl animate-bounce">⏱️</span>
                    <span className="font-mono text-xl font-black text-rose-600">
                      {timeLeft}초 남음
                    </span>
                  </div>
                ) : mode === 'mission10' ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl">⚡</span>
                    <span className="font-mono text-base font-black text-indigo-700">
                      {(elapsedTime / 1000).toFixed(1)}초
                    </span>
                  </div>
                ) : (
                  <div className="bg-emerald-100 text-emerald-800 text-xs font-extrabold px-3 py-1 rounded-full">
                    📖 연습 모드
                  </div>
                )}

                {/* 문제 진행률 배지 (연습, 미션10용) */}
                {mode !== 'timeattack' && (
                  <span className="text-xs font-extrabold text-slate-500 ml-1">
                    ({currentIdx + 1}/10)
                  </span>
                )}
              </div>

              {/* 우측: 콤보 및 스코어 */}
              <div className="flex items-center gap-3">
                <AnimatePresence mode="wait">
                  {combo > 0 && (
                    <motion.div
                      key={`combo-${combo}`}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: [1.2, 1], opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-0.5 bg-amber-500 text-white px-2.5 py-1 rounded-full text-xs font-black shadow-sm"
                    >
                      <Flame className="w-3.5 h-3.5 fill-white animate-pulse" />
                      <span>{combo} 콤보!</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="text-right">
                  <p className="text-[9px] text-slate-400 font-bold uppercase leading-none">SCORE</p>
                  <p className="font-mono text-lg font-black text-slate-800 leading-none mt-1">
                    {score}
                  </p>
                </div>
              </div>
            </div>

            {/* 타임어택 모드 전용 시간 게이지 바 */}
            {mode === 'timeattack' && (
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-rose-500 to-amber-500"
                  animate={{ width: `${(timeLeft / 30) * 100}%` }}
                  transition={{ duration: 1, ease: 'linear' }}
                />
              </div>
            )}

            {/* 메인 수학 퀴즈 칠판 카드 */}
            <div className="bg-slate-900 text-white p-6 md:p-8 rounded-3xl text-center relative shadow-inner overflow-hidden border-4 border-indigo-200">
              
              {/* 칠판 분필 분위기 격자 배경 데코 */}
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />

              {/* 출제 문제 텍스트 */}
              <div className="relative z-10 flex flex-col items-center space-y-4">
                <p className="text-xs text-indigo-300 font-black tracking-widest uppercase">
                  {selectedTable === 'random' ? '종합 랜덤 수학 퀴즈' : `${selectedTable}단을 완벽하게!`}
                </p>
                
                <div className="flex items-center justify-center gap-4 text-4xl md:text-5xl font-mono font-black tracking-wider text-yellow-300 select-none">
                  <span>{questions[currentIdx]?.num1}</span>
                  <span className="text-slate-400 text-3xl">×</span>
                  <span>{questions[currentIdx]?.num2}</span>
                  <span className="text-slate-400 text-3xl">=</span>
                  <span className="bg-slate-800 border-2 border-dashed border-indigo-400/50 rounded-2xl px-5 py-2 inline-block min-w-24 text-white shadow-inner">
                    {inputValue || '?'}
                  </span>
                </div>

                {/* 연습모드용 실시간 힌트 보기 토글 버튼 */}
                {mode === 'practice' && (
                  <button
                    id="toggle-hint-btn"
                    onClick={() => { soundManager.playClick(); setShowHint(!showHint); }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      showHint 
                        ? 'bg-amber-400 text-amber-950 shadow-inner' 
                        : 'bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-750'
                    }`}
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>{showHint ? '힌트 접기' : '동글동글 힌트 보기'}</span>
                  </button>
                )}
              </div>

              {/* 정답 제출 직후 강렬한 대형 채점 마크 팝업 (O, X) */}
              <AnimatePresence>
                {answerFeedback && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.3 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="absolute inset-0 bg-slate-900/95 flex flex-col items-center justify-center z-20"
                  >
                    {answerFeedback.isCorrect ? (
                      <div className="text-center space-y-2">
                        <motion.span
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ duration: 0.4 }}
                          className="text-7xl block"
                        >
                          ⭕
                        </motion.span>
                        <p className="text-emerald-400 font-extrabold text-2xl tracking-tight">정답입니다!</p>
                        {combo > 1 && <p className="text-amber-400 text-xs font-bold">{combo}문제 연속 정답 행진 중! 🔥</p>}
                      </div>
                    ) : (
                      <div className="text-center space-y-2 px-6">
                        <motion.span
                          animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
                          transition={{ duration: 0.5 }}
                          className="text-7xl block"
                        >
                          ❌
                        </motion.span>
                        <p className="text-rose-400 font-extrabold text-2xl tracking-tight">아쉬워요!</p>
                        <p className="text-slate-300 text-sm">
                          {questions[currentIdx]?.num1} × {questions[currentIdx]?.num2} = <span className="text-yellow-300 font-bold font-mono">{answerFeedback.correctAnswer}</span> 입니다.
                        </p>
                        <p className="text-slate-400 text-xs">틀린 문제는 오답 노트에 자동 등록되었어요 🍀</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 연습 모드 전용: 활성화 시 하단에 별 그리드 개념 힌트 컴포넌트 렌더링 */}
            {mode === 'practice' && showHint && questions[currentIdx] && (
              <VisualHint 
                num1={questions[currentIdx].num1} 
                num2={questions[currentIdx].num2} 
              />
            )}

            {/* 아동 친화적 둥근 모양 키패드 탑재 */}
            <Keypad
              onNumberClick={(num) => setInputValue((prev) => prev + num)}
              onDeleteClick={() => setInputValue((prev) => prev.slice(0, -1))}
              onClearClick={() => setInputValue('')}
              onSubmitClick={handleAnswerSubmit}
              disabled={!!answerFeedback}
            />

            {/* 나가기 버튼 */}
            <div className="flex justify-center">
              <button
                id="quit-game-btn"
                onClick={handleExitGame}
                className="text-xs text-slate-400 font-bold underline hover:text-slate-600 transition-colors flex items-center gap-1 py-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>그만 풀고 메인으로 돌아갈래요</span>
              </button>
            </div>
          </div>
        )}

        {/* --- [C. 게임 완료 결과 화면] --- */}
        {screen === 'RESULT' && (
          <div id="screen-result" className="p-6 md:p-8 space-y-6 text-center">
            
            {/* 최고 신기록 시 폭죽 터지는 연출의 헤더 */}
            <div className="space-y-2">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-block text-5xl mb-1"
              >
                {isNewRecord ? '👑🏆🌟' : '🎉🎊'}
              </motion.div>
              
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-800">
                {isNewRecord ? '축하합니다! 신기록 달성!' : '참 잘했어요! 미션 완료!'}
              </h2>
              
              <p className="text-xs text-slate-500">
                {mode === 'timeattack' 
                  ? '30초 동안 맹렬히 달린 당신의 멋진 기록입니다.' 
                  : mode === 'mission10' 
                  ? '정교하고 빠른 구구단 돌파에 성공했습니다!'
                  : '집중해서 구구단을 차근차근 잘 마스터했어요!'}
              </p>
            </div>

            {/* 결과 종합 보드 */}
            <div className="bg-slate-50 border border-slate-100 rounded-3xl p-5 grid grid-cols-2 gap-4 max-w-sm mx-auto">
              
              <div className="bg-white p-3.5 rounded-2xl border border-slate-100 flex flex-col justify-center items-center">
                <span className="text-[10px] text-slate-400 font-bold uppercase">최종 획득 점수</span>
                <span className="text-2xl font-black text-rose-600 font-mono mt-1">
                  {score}점
                </span>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-slate-100 flex flex-col justify-center items-center">
                <span className="text-[10px] text-slate-400 font-bold uppercase">정답 개수</span>
                <span className="text-lg font-extrabold text-slate-800 mt-1">
                  {questions.filter(q => q.userAnswer !== undefined && q.isCorrect).length} / {questions.filter(q => q.userAnswer !== undefined).length}개
                </span>
              </div>

              {mode === 'mission10' && (
                <div className="col-span-2 bg-indigo-50 border border-indigo-100 p-3 rounded-2xl flex flex-col justify-center items-center">
                  <span className="text-[10px] text-indigo-500 font-black uppercase">소요 시간 (스피드)</span>
                  <span className="text-xl font-black text-indigo-900 font-mono mt-0.5">
                    {(elapsedTime / 1000).toFixed(2)}초
                  </span>
                </div>
              )}

              <div className="col-span-2 bg-amber-50 border border-amber-100 p-3 rounded-2xl flex flex-col justify-center items-center">
                <span className="text-[10px] text-amber-600 font-black uppercase">최고 연속 정답 콤보</span>
                <span className="text-sm font-bold text-amber-900 flex items-center gap-1 mt-0.5">
                  <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
                  {maxCombo} 콤보 달성!
                </span>
              </div>
            </div>

            {/* 이번 판에 틀렸던 오답 간략 요약 노출 */}
            {questions.filter(q => q.userAnswer !== undefined && !q.isCorrect).length > 0 && (
              <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 max-w-sm mx-auto text-left space-y-2">
                <h4 className="text-xs font-extrabold text-rose-800 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  이번에 실수한 문제 복습 (오답방에 저장됨):
                </h4>
                <div className="flex flex-wrap gap-2">
                  {questions
                    .filter(q => q.userAnswer !== undefined && !q.isCorrect)
                    .map((q) => (
                      <span
                        key={`wrong-summary-${q.id}`}
                        className="bg-white border border-rose-200 text-rose-700 text-xs font-extrabold font-mono px-2 py-1 rounded-lg"
                      >
                        {q.num1} × {q.num2} = {q.correctAnswer}
                      </span>
                    ))}
                </div>
              </div>
            )}

            {/* 작동 액션 버튼 그룹 */}
            <div className="space-y-3 pt-2 max-w-sm mx-auto">
              <motion.button
                id="replay-game-btn"
                onClick={handleStartGame}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-base py-3.5 rounded-2xl shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>이 설정으로 한 번 더 하기!</span>
              </motion.button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  id="goto-wrong-from-result-btn"
                  onClick={() => { soundManager.playClick(); setScreen('WRONG_ANSWERS'); }}
                  className="flex items-center justify-center gap-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-3.5 rounded-xl cursor-pointer shadow-sm transition-all"
                >
                  <BookOpen className="w-4 h-4" />
                  오답 공부방
                </button>

                <button
                  id="goto-leaderboard-from-result-btn"
                  onClick={() => { soundManager.playClick(); setScreen('LEADERBOARD'); }}
                  className="flex items-center justify-center gap-1 bg-yellow-500 hover:bg-yellow-600 text-white text-xs font-bold py-3.5 rounded-xl cursor-pointer shadow-sm transition-all"
                >
                  <Trophy className="w-4 h-4" />
                  순위 명예의 전당
                </button>
              </div>

              <button
                id="go-menu-from-result-btn"
                onClick={() => { soundManager.playClick(); setScreen('MENU'); }}
                className="w-full text-xs text-slate-500 font-extrabold underline hover:text-slate-700 py-1 transition-colors cursor-pointer"
              >
                처음 메뉴로 돌아가기
              </button>
            </div>
          </div>
        )}

        {/* --- [D. 명예의 전당 화면] --- */}
        {screen === 'LEADERBOARD' && (
          <Leaderboard onBackToMenu={() => setScreen('MENU')} />
        )}

        {/* --- [E. 오답 노트 복습방 화면] --- */}
        {screen === 'WRONG_ANSWERS' && (
          <WrongAnswers currentUsername={currentUser || ''} onBackToMenu={() => setScreen('MENU')} />
        )}

      </div>
      )}
    </div>
  );
}
