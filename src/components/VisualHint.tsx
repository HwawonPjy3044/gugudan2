/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import { motion } from 'motion/react';
import { HelpCircle } from 'lucide-react';

interface VisualHintProps {
  num1: number; // 단수 (예: 5)
  num2: number; // 곱하는 수 (예: 3)
}

// 구구단 힌트용 이모지 배열
const FRUITS_AND_ICONS = ['🍎', '🍊', '🍋', '🍒', '🍓', '🍬', '⭐', '🎈', '🍀', '🦊'];

export default function VisualHint({ num1, num2 }: VisualHintProps) {
  // 문제 조합에 따라 다른 이모지가 선택되도록 캐싱
  const emoji = useMemo(() => {
    const index = (num1 * 7 + num2 * 13) % FRUITS_AND_ICONS.length;
    return FRUITS_AND_ICONS[index];
  }, [num1, num2]);

  // 누적 덧셈식 텍스트 생성 (예: "5 + 5 + 5")
  const additionFormula = useMemo(() => {
    return Array(num2).fill(num1).join(' + ');
  }, [num1, num2]);

  return (
    <div id="visual-hint-container" className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 md:p-5 shadow-inner mt-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="bg-amber-100 text-amber-700 p-1 rounded-lg">
          <HelpCircle className="w-4 h-4" />
        </div>
        <h4 className="text-sm font-bold text-amber-800">
          개념 쏙쏙! 시각 힌트 ({num1}씩 {num2}묶음)
        </h4>
      </div>

      {/* 이모지 묶음 렌더링 영역 */}
      <div className="flex flex-wrap gap-3 justify-center items-center my-3">
        {Array.from({ length: num2 }).map((_, groupIdx) => (
          <motion.div
            key={`group-${groupIdx}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: groupIdx * 0.05 }}
            className="flex items-center justify-center gap-1 bg-white border-2 border-amber-300 rounded-xl px-2.5 py-1.5 shadow-sm relative"
          >
            {/* 묶음 번호 배지 */}
            <span className="absolute -top-2 -left-2 bg-amber-400 text-amber-950 font-bold text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow-sm">
              {groupIdx + 1}
            </span>
            
            {/* 묶음 내 개별 아이템 렌더링 */}
            <div className="flex gap-1">
              {Array.from({ length: num1 }).map((_, itemIdx) => (
                <span
                  key={`item-${groupIdx}-${itemIdx}`}
                  className="text-lg md:text-xl transform hover:scale-125 transition-transform cursor-pointer"
                  title={`${num1}개 중 ${itemIdx + 1}번째`}
                >
                  {emoji}
                </span>
              ))}
            </div>
            
            {/* 묶음 아래 작은 개수 안내 */}
            <span className="text-[10px] font-bold text-amber-700 ml-1 bg-amber-50 px-1 rounded">
              {num1}
            </span>
          </motion.div>
        ))}
      </div>

      {/* 동수누가 덧셈 수식 설명 */}
      <div className="text-center mt-3 bg-white/60 py-2 px-3 rounded-lg border border-amber-100">
        <p className="text-xs text-gray-500 mb-1">
          {num1}을 {num2}번 더한 것과 같아:
        </p>
        <p className="font-mono text-sm md:text-base font-bold text-amber-900 tracking-wide">
          {additionFormula} = <span className="text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">{num1 * num2}</span>
        </p>
      </div>
    </div>
  );
}
