/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { Delete, CheckCircle2, RotateCcw } from 'lucide-react';
import { soundManager } from '../utils/audio';

interface KeypadProps {
  onNumberClick: (num: string) => void; // 숫자가 클릭되었을 때의 핸들러
  onDeleteClick: () => void;           // 한 글자 지우기 핸들러
  onClearClick: () => void;            // 전체 지우기 핸들러
  onSubmitClick: () => void;           // 입력 완료/제출 핸들러
  disabled?: boolean;
}

export default function Keypad({
  onNumberClick,
  onDeleteClick,
  onClearClick,
  onSubmitClick,
  disabled = false,
}: KeypadProps) {
  
  // 가상 키 클릭 시 효과음을 재생하고 상위 컴포넌트로 이벤트를 전달합니다.
  const handleNumClick = (num: string) => {
    if (disabled) return;
    soundManager.playClick();
    onNumberClick(num);
  };

  const handleDelete = () => {
    if (disabled) return;
    soundManager.playClick();
    onDeleteClick();
  };

  const handleClear = () => {
    if (disabled) return;
    soundManager.playClick();
    onClearClick();
  };

  const handleSubmit = () => {
    if (disabled) return;
    onSubmitClick(); // 제출 시에는 App.tsx에서 정답 여부에 따라 정답음/오답음을 재생하므로 클릭음은 내지 않습니다.
  };

  return (
    <div id="virtual-keypad" className="w-full max-w-xs mx-auto p-3 bg-slate-100 rounded-2xl border border-slate-200 shadow-sm">
      <div className="grid grid-cols-3 gap-2">
        {/* 1 ~ 9 숫자 패드 */}
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
          <motion.button
            key={`key-${num}`}
            disabled={disabled}
            whileHover={disabled ? {} : { scale: 1.05, backgroundColor: '#f8fafc' }}
            whileTap={disabled ? {} : { scale: 0.95 }}
            onClick={() => handleNumClick(num)}
            className="h-14 rounded-xl bg-white border border-slate-200 font-sans text-xl font-bold text-slate-700 shadow-sm cursor-pointer hover:border-indigo-300 hover:text-indigo-600 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {num}
          </motion.button>
        ))}

        {/* 특수 기능 키: 전체 지우기(C) */}
        <motion.button
          disabled={disabled}
          whileHover={disabled ? {} : { scale: 1.05, backgroundColor: '#fee2e2' }}
          whileTap={disabled ? {} : { scale: 0.95 }}
          onClick={handleClear}
          className="h-14 rounded-xl bg-red-50 border border-red-100 font-bold text-red-500 shadow-sm cursor-pointer hover:border-red-200 focus:outline-none flex items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
          title="모두 지우기"
        >
          <RotateCcw className="w-4 h-4" />
          <span className="text-sm font-bold">비우기</span>
        </motion.button>

        {/* 0 숫자 패드 */}
        <motion.button
          disabled={disabled}
          whileHover={disabled ? {} : { scale: 1.05, backgroundColor: '#f8fafc' }}
          whileTap={disabled ? {} : { scale: 0.95 }}
          onClick={() => handleNumClick('0')}
          className="h-14 rounded-xl bg-white border border-slate-200 font-sans text-xl font-bold text-slate-700 shadow-sm cursor-pointer hover:border-indigo-300 hover:text-indigo-600 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
        >
          0
        </motion.button>

        {/* 특수 기능 키: 한 자 지우기(Back) */}
        <motion.button
          disabled={disabled}
          whileHover={disabled ? {} : { scale: 1.05, backgroundColor: '#fef3c7' }}
          whileTap={disabled ? {} : { scale: 0.95 }}
          onClick={handleDelete}
          className="h-14 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 shadow-sm cursor-pointer hover:border-amber-200 focus:outline-none flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          title="한 글자 지우기"
        >
          <Delete className="w-5 h-5" />
        </motion.button>

        {/* 최하단에 강조 표시된 정답 확인(Enter) 패드 - 가로 전체 폭 사용 */}
        <motion.button
          disabled={disabled}
          whileHover={disabled ? {} : { scale: 1.02 }}
          whileTap={disabled ? {} : { scale: 0.98 }}
          onClick={handleSubmit}
          className="col-span-3 h-14 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-md cursor-pointer focus:outline-none flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <CheckCircle2 className="w-5 h-5" />
          <span>정답 확인하기 (엔터)</span>
        </motion.button>
      </div>
    </div>
  );
}
