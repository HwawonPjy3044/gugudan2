/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { motion } from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';
import { soundManager } from '../utils/audio';

// 소리 On/Off를 직관적으로 제어할 수 있는 컴포넌트입니다.
export default function SoundToggle() {
  const [isMuted, setIsMuted] = useState(() => soundManager.getMuteState());

  // 음소거 상태를 전환하고 로컬 매니저에 알린 뒤 짧은 확인음을 재생합니다.
  const handleToggle = () => {
    const nextMute = !isMuted;
    soundManager.setMuteState(nextMute);
    setIsMuted(nextMute);
    
    // 소리가 켜진 경우에만 클릭음을 재생하여 정상 작동을 확인시킵니다.
    if (!nextMute) {
      setTimeout(() => {
        soundManager.playClick();
      }, 50);
    }
  };

  return (
    <motion.button
      id="sound-toggle-btn"
      onClick={handleToggle}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      className={`flex items-center gap-2 px-3 py-2 rounded-full border transition-colors shadow-sm cursor-pointer ${
        isMuted
          ? 'bg-red-50 text-red-500 border-red-200 hover:bg-red-100'
          : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
      }`}
      title={isMuted ? "소리 켜기" : "소리 끄기"}
      aria-label={isMuted ? "소리 켜기" : "소리 끄기"}
    >
      {isMuted ? (
        <>
          <VolumeX className="w-4 h-4" />
          <span className="text-xs font-semibold">소리 꺼짐</span>
        </>
      ) : (
        <>
          <Volume2 className="w-4 h-4" />
          <span className="text-xs font-semibold">소리 켜짐</span>
        </>
      )}
    </motion.button>
  );
}
