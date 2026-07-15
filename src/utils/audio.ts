/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// 오디오 효과음을 재생하는 헬퍼 클래스입니다.
// 브라우저의 Web Audio API를 활용하여 별도의 외부 MP3 파일 로드 없이 즉석에서 맑은 소리를 합성합니다.
class GameSoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  constructor() {
    // 로컬 스토리지에서 음소거 설정을 불러옵니다. 기본값은 소리 켜짐(false)입니다.
    if (typeof window !== 'undefined') {
      const savedMute = localStorage.getItem('gugudan_mute');
      this.isMuted = savedMute === 'true';
    }
  }

  // 브라우저 보안 정책에 따라 사용자 클릭 인터랙션 시 최초로 AudioContext를 활성화합니다.
  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      // 표준 AudioContext 또는 웹킷 계열 지원
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    // 상태가 suspended(브라우저 자동재생 금지로 일시 중지된 상태)이면 재개(resume)합니다.
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // 음소거 상태를 확인하고 변경하는 함수들
  public getMuteState(): boolean {
    return this.isMuted;
  }

  public setMuteState(mute: boolean) {
    this.isMuted = mute;
    if (typeof window !== 'undefined') {
      localStorage.setItem('gugudan_mute', String(mute));
    }
  }

  // 1. 정답 효과음 (맑고 가벼운 딩동댕 실로폰 3화음)
  public playCorrect() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    
    // 도(C5), 미(E5), 솔(G5) 주파수를 0.08초 간격으로 스타카토 연주
    const notes = [
      { freq: 523.25, delay: 0.0 }, // C5
      { freq: 659.25, delay: 0.08 }, // E5
      { freq: 783.99, delay: 0.16 }, // G5
      { freq: 1046.50, delay: 0.24 }, // C6 (최고음으로 상쾌한 마무리)
    ];

    notes.forEach((note) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // 실로폰과 유사한 부드러운 사인(sine)파형 사용
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.delay);

      // 음이 탁 튀는 현상을 막기 위해 Envelope(볼륨 곡선) 제어
      gain.gain.setValueAtTime(0, now + note.delay);
      gain.gain.linearRampToValueAtTime(0.15, now + note.delay + 0.02); // 빠른 어택
      gain.gain.exponentialRampToValueAtTime(0.001, now + note.delay + 0.4); // 자연스러운 감쇠

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + note.delay);
      osc.stop(now + note.delay + 0.4);
    });
  }

  // 2. 오답 효과음 (둔탁하고 가라앉는 저음 "땡~")
  public playIncorrect() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 약간 거친 톱니(sawtooth)파와 사인파를 혼합하여 익숙한 "삐-이" 또는 "땡" 소리를 구현
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle'; // 너무 거칠지 않은 삼각파 사용
    osc.frequency.setValueAtTime(180, now); // 낮은 기음 (180Hz)
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.3); // 피치가 낮아지는 효과

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.03); // 빠른 어택
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4); // 부드러운 감쇠

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.45);
  }

  // 3. 콤보 달성 시 짜릿한 상승 효과음 (점점 고음으로 올라가는 효과)
  public playCombo(comboCount: number) {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    
    // 콤보 횟수가 높을수록 기본 주파수가 조금씩 상승함 (최대 10콤보 기준)
    const baseFreq = 440 + Math.min(comboCount, 10) * 40; 
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.25); // 상승음 효과

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.25);
  }

  // 4. 게임 클리어 / 미션 완료 축하 팡파레 효과음
  public playVictory() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    
    // 도-미-솔-도 화음이 연속으로 통통 튀며 축하함
    const notes = [
      { freq: 261.63, time: 0.0 }, // C4
      { freq: 329.63, time: 0.1 }, // E4
      { freq: 392.00, time: 0.2 }, // G4
      { freq: 523.25, time: 0.3 }, // C5
      { freq: 523.25, time: 0.45 }, // C5 다시 한번 길게
      { freq: 659.25, time: 0.55 }, // E5
      { freq: 783.99, time: 0.65 }, // G5
      { freq: 1046.50, time: 0.75 }, // C6 웅장하게 강조!
    ];

    notes.forEach((note) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.time);

      gain.gain.setValueAtTime(0, now + note.time);
      gain.gain.linearRampToValueAtTime(0.12, now + note.time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + note.time + (note.time > 0.6 ? 0.6 : 0.3));

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + note.time);
      osc.stop(now + note.time + 0.8);
    });
  }

  // 5. 일반 버튼 클릭음 (가볍고 짤막한 틱 소리)
  public playClick() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.05);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.07);
  }
}

export const soundManager = new GameSoundManager();
