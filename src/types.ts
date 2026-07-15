/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// 게임 모드 타입 정의
// - 'practice': 시간 제한 없이 선택한 단수를 차근차근 푸는 연습 모드
// - 'timeattack': 30초 동안 최대한 많은 문제를 푸는 도전 모드
// - 'mission10': 10문제를 가장 빠르게 풀어내는 기록 경쟁 모드
export type GameMode = 'practice' | 'timeattack' | 'mission10';

// 하나의 구구단 문제 구조 정의
export interface Question {
  id: string;          // 문제 고유 식별자
  num1: number;        // 곱해지는 수 (예: 7)
  num2: number;        // 곱하는 수 (예: 8)
  correctAnswer: number; // 실제 정답 (예: 56)
  userAnswer?: number;  // 사용자가 입력한 답안
  isCorrect?: boolean;  // 정답 여부
  timestamp: number;    // 출제 시간
}

// 게임의 실시간 진행 상태 정의
export interface GameState {
  mode: GameMode;
  selectedTable: number | 'random'; // 학습할 구구단 단수 (2~9단 혹은 'random')
  questions: Question[];           // 이번 게임에서 생성된 문제 리스트
  currentQuestionIndex: number;    // 현재 풀고 있는 문제의 인덱스
  score: number;                   // 획득 점수
  combo: number;                   // 연속 정답 횟수 (콤보)
  maxCombo: number;                // 최고 연속 정답 횟수
  timeLeft: number;                // 타임어택 제한시간 (초 단위)
  elapsedTime: number;             // 미션10에서 소요된 시간 (밀리초 단위)
  isActive: boolean;               // 게임이 진행 중인지 여부
  isFinished: boolean;             // 게임이 완료되었는지 여부
}

// 명예의 전당(리더보드)에 저장될 게임 기록 구조
export interface GameRecord {
  id: string;
  username: string;                // 기록 소유자의 이름
  mode: GameMode;
  selectedTable: number | 'random';
  score: number;
  correctCount: number;
  totalCount: number;
  elapsedTime?: number;            // 미션10용 소요 시간
  date: string;                    // 기록 일자 (YYYY-MM-DD HH:MM)
}

// 오답 노트에 누적 저장될 정보
export interface WrongAnswerRecord {
  key: string;                     // "username-num1-num2" 형태의 고유 키 (예: "철수-7-8")
  username: string;                // 틀린 사람의 이름
  num1: number;
  num2: number;
  wrongCount: number;              // 틀린 횟수 누적
  lastWrongAnswer: number;         // 마지막으로 제출한 오답
  lastAttemptTimestamp: number;    // 최근 틀린 시점
}

// 사용자 계정 구조 정의
export interface User {
  username: string;                // 로그인 이름 (ID 역할)
  passwordHash: string;            // 가입 비밀번호
}

