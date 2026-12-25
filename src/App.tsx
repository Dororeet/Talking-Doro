import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crown,
  Droplets,
  Home,
  Pause,
  Play,
  RotateCcw,
  Send,
  Share2,
  Utensils,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DoroStage, type StageCommand } from './components/DoroStage';
import { MinigameModal, type MinigameId } from './components/MinigameModal';
import { RoomDecorModal } from './components/RoomDecorModal';
import { RpgPanelModal } from './components/RpgPanelModal';
import { ShareModal } from './components/ShareModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  BallIcon,
  ChillIcon,
  CleanIcon,
  CoinIcon,
  EnergyIcon,
  GamesIcon,
  HappyIcon,
  HungerIcon,
  MicIcon,
  MoonIcon,
  MusicIcon,
  StyleBowIcon,
  SwarmIcon,
  TalkingDoroLogo,
} from './components/DoroIcons';
import { AudioEngine } from './game/audioEngine';
import {
  BOW_COLORS,
  DORO_PHRASES,
  FOODS,
  HATS,
  applyAllocateRpgAttribute,
  applyAscension,
  applyBath,
  applyBuyRpgUpgrade,
  applyFeed,
  applyIdleRpgTick,
  applyMinigameReward,
  applyPlayBall,
  applyTalkReward,
  applyTouchInteraction,
  createInitialSaveData,
  getMood,
  getSaveRpgMultipliers,
  getSwarmCount,
  getSwarmLabel,
  loadSaveData,
  nextSwarmMode,
  persistSaveData,
  selectOrUnlockBow,
  selectOrUnlockHat,
  selectOrUnlockRoomTheme,
  selectRoomDecorVariant,
  toggleOrUnlockRoomDecor,
  xpForLevel,
  type BowColorId,
  type DoroPose,
  type DoroReaction,
  type FoodId,
  type GameScreenState,
  type HatId,
  type PetSaveData,
  type SwarmMode,
  type TouchZone,
} from './game/petLogic';
import {
  getDoroRankTitle,
  type RpgAttributeId,
  type RpgUpgradeId,
} from './game/rpgLogic';
import {
  type RoomDecorId,
  type RoomFloorId,
  type RoomRugId,
  type RoomSkyId,
  type RoomWallId,
} from './game/roomDecor';

type DockTray = 'none' | 'talk' | 'feed' | 'style';

type StageCommandPayload =
  | { type: 'reaction'; reaction: DoroReaction; duration?: number }
  | { type: 'feed'; foodId: FoodId; color: string; accent: string }
  | { type: 'bath' }
  | { type: 'play' }
  | { type: 'burst'; kind: 'heart' | 'star' | 'note' | 'bubble'; count: number }
  | { type: 'resetCamera' };

function getInitialScreenState(): GameScreenState {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'playing';
  }
  return 'title';
}

export default function App() {
  const [screenState, setScreenState] = useState<GameScreenState>(getInitialScreenState);
  const [save, setSave] = useState<PetSaveData>(() => loadSaveData());
  const [pose, setPose] = useState<DoroPose>('chill');
  const [swarmMode, setSwarmMode] = useState<SwarmMode>(0);
  const [activeMinigame, setActiveMinigame] = useState<MinigameId | null>(null);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [rpgModalOpen, setRpgModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [activeTray, setActiveTray] = useState<DockTray>('none');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [talkInput, setTalkInput] = useState('');
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [bubblePos, setBubblePos] = useState({ x: 720, y: 200, visible: true });
  const [stageCommand, setStageCommand] = useState<StageCommand | null>(null);

  const audioRef = useRef<AudioEngine | null>(null);
  const commandSeqRef = useRef(1);
  const bubbleTimerRef = useRef<number | null>(null);
  const moodStreakRef = useRef(0);
  const saveRef = useRef(save);
  const poseRef = useRef(pose);
  const swarmModeRef = useRef(swarmMode);
  const screenRef = useRef(screenState);

  saveRef.current = save;
  poseRef.current = pose;
  swarmModeRef.current = swarmMode;
  screenRef.current = screenState;

  if (!audioRef.current) {
    audioRef.current = new AudioEngine();
  }

  const mood = useMemo(() => getMood(save.stats, pose), [save.stats, pose]);
  const levelTargetXp = useMemo(() => xpForLevel(save.level), [save.level]);
  const xpPct = Math.min(100, Math.round((save.xp / levelTargetXp) * 100));
  const activeSwarmCount = getSwarmCount(swarmMode);
  const rpgMults = useMemo(
    () => getSaveRpgMultipliers(save, activeSwarmCount, pose),
    [save, activeSwarmCount, pose]
  );
  const rankTitle = useMemo(
    () => getDoroRankTitle(save.level, save.rpg.ascensions),
    [save.level, save.rpg.ascensions]
  );

  const dispatchStage = useCallback((cmd: StageCommandPayload) => {
    commandSeqRef.current += 1;
    setStageCommand({ ...cmd, id: commandSeqRef.current } as StageCommand);
  }, []);

  const showBubble = useCallback((text: string, ms = 2500) => {
    setBubbleText(text);
    if (bubbleTimerRef.current !== null) {
      window.clearTimeout(bubbleTimerRef.current);
    }
    bubbleTimerRef.current = window.setTimeout(() => {
      setBubbleText(null);
      bubbleTimerRef.current = null;
    }, ms);
  }, []);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  // Persist save state gently on discrete changes
  useEffect(() => {
    persistSaveData(save);
  }, [save]);

  // Cleanup audio & timers on unmount
  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
      audioRef.current?.dispose();
    };
  }, []);

  // Keep dance music synchronized with pose and pause/mute state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.setMuted(muted);
    if (screenState === 'playing' && pose === 'dance' && !muted) {
      audio.startDanceMusic();
    } else {
      audio.stopDanceMusic();
    }
  }, [pose, screenState, muted]);

  // Gentle 1Hz incremental RPG ticker (idle coins/sec, XP/sec, mood streak & decay)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (screenRef.current !== 'playing') return;
      const curPose = poseRef.current;
      const curSwarm = getSwarmCount(swarmModeRef.current);
      setSave((prev) => {
        const res = applyIdleRpgTick(prev, 1.0, curPose, curSwarm);
        const curMood = getMood(res.next.stats, curPose);
        if (curMood === 'happy' || curMood === 'ecstatic' || curMood === 'chill') {
          moodStreakRef.current += 1;
        } else {
          moodStreakRef.current = 0;
        }
        return {
          ...res.next,
          bestMoodStreakSec: Math.max(res.next.bestMoodStreakSec, moodStreakRef.current),
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleStartGame = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    audioRef.current?.unlock();
    audioRef.current?.playStartChime();
    setScreenState('playing');
    setPose('chill');
    showBubble('Do-ro~! ♪', 2400);
    audioRef.current?.speakDoro('happy');
    dispatchStage({ type: 'burst', kind: 'heart', count: 6 });
  }, [dispatchStage, showBubble]);

  const handleTogglePause = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setScreenState((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  }, []);

  const handleToggleMute = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setMuted((m) => !m);
  }, []);

  const handleResetPet = useCallback(() => {
    const fresh = createInitialSaveData();
    moodStreakRef.current = 0;
    setSave(fresh);
    persistSaveData(fresh);
    setPose('chill');
    setSwarmMode(0);
    setActiveTray('none');
    setScreenState('playing');
    showBubble('Hi again! Let us chill :3', 2200);
    dispatchStage({ type: 'resetCamera' });
  }, [dispatchStage, showBubble]);

  const handleReturnTitle = useCallback(() => {
    setActiveTray('none');
    setPose('chill');
    setScreenState('title');
  }, []);

  // Direct 3D Doro touch interaction (pet, rub, boop, tickle, hop)
  const handleTouchDoro = useCallback(
    (zone: TouchZone, isRub: boolean) => {
      if (screenRef.current !== 'playing') return;
      audioRef.current?.unlock();
      if (poseRef.current === 'sleep') {
        setPose('idle');
      }
      const res = applyTouchInteraction(saveRef.current, zone, isRub);
      setSave(res.next);
      showBubble(res.message, 1900);
      if (res.leveledUp) {
        audioRef.current?.playLevelUp();
        dispatchStage({ type: 'burst', kind: 'star', count: 14 });
      } else if (zone === 'head') {
        audioRef.current?.playPet();
      } else if (zone === 'face') {
        audioRef.current?.playBoop();
      } else if (zone === 'tummy') {
        audioRef.current?.playGiggle();
      } else {
        audioRef.current?.playHop();
      }
    },
    [dispatchStage, showBubble]
  );

  // Feed snack
  const handleFeed = useCallback(
    (foodId: FoodId) => {
      audioRef.current?.unlock();
      const food = FOODS.find((f) => f.id === foodId);
      if (!food) return;
      const res = applyFeed(saveRef.current, foodId);
      showBubble(res.message, 2200);
      if (!res.ok) {
        audioRef.current?.playBoop();
        return;
      }
      if (poseRef.current === 'sleep') setPose('idle');
      setSave(res.next);
      dispatchStage({ type: 'feed', foodId, color: food.color, accent: food.accent });
      if (res.leveledUp) {
        audioRef.current?.playLevelUp();
      } else {
        audioRef.current?.playEat();
      }
    },
    [dispatchStage, showBubble]
  );

  // Bath bubbles
  const handleBath = useCallback(() => {
    audioRef.current?.unlock();
    if (poseRef.current === 'sleep') setPose('idle');
    const res = applyBath(saveRef.current);
    setSave(res.next);
    showBubble(res.message, 2200);
    dispatchStage({ type: 'bath' });
    if (res.leveledUp) audioRef.current?.playLevelUp();
    else audioRef.current?.playBath();
  }, [dispatchStage, showBubble]);

  // Toy ball play
  const handlePlayBall = useCallback(() => {
    audioRef.current?.unlock();
    if (poseRef.current === 'sleep') setPose('idle');
    const res = applyPlayBall(saveRef.current);
    setSave(res.next);
    showBubble(res.message, 2200);
    dispatchStage({ type: 'play' });
    if (res.leveledUp) audioRef.current?.playLevelUp();
    else audioRef.current?.playBounce();
  }, [dispatchStage, showBubble]);

  // Toggle Dance Party
  const handleToggleDance = useCallback(() => {
    audioRef.current?.unlock();
    setActiveTray('none');
    setPose((prev) => {
      const next = prev === 'dance' ? 'idle' : 'dance';
      if (next === 'dance') {
        showBubble('Do-do-doro! ♪', 2000);
        audioRef.current?.speakDoro('excited');
        dispatchStage({ type: 'burst', kind: 'note', count: 10 });
      } else {
        showBubble('Do-ro~!', 1800);
        audioRef.current?.speakDoro('happy');
      }
      return next;
    });
  }, [dispatchStage, showBubble]);

  // Toggle Sleep / Lamp
  const handleToggleSleep = useCallback(() => {
    audioRef.current?.unlock();
    setActiveTray('none');
    setPose((prev) => {
      const next = prev === 'sleep' ? 'chill' : 'sleep';
      showBubble(next === 'sleep' ? 'Doro... zzz' : 'Do-ro!! ★', 2000);
      if (next === 'sleep') audioRef.current?.playLullaby();
      else audioRef.current?.speakDoro('happy');
      return next;
    });
  }, [showBubble]);

  // Toggle Chill Pose vs Standing Idle
  const handleToggleChill = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    audioRef.current?.unlock();
    audioRef.current?.playUiPop(1.1);
    setPose((prev) => {
      const next = prev === 'chill' ? 'idle' : 'chill';
      showBubble(next === 'chill' ? 'Do-ro~ :3' : 'Do-ro!', 1800);
      audioRef.current?.speakDoro(next === 'chill' ? 'happy' : 'proud');
      return next;
    });
  }, [showBubble]);

  // Cycle Mini-Doro Swarm Mode (Off -> Swarm 16 -> Mega 48 -> MEGA 96!)
  const handleCycleSwarm = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    audioRef.current?.unlock();
    setActiveTray('none');
    setSwarmMode((prev) => {
      const next = nextSwarmMode(prev);
      if (next === 0) {
        showBubble('Solo chilling~', 1800);
        audioRef.current?.playBoop();
      } else if (next === 1) {
        showBubble('Doro swarm (16)!', 2000);
        audioRef.current?.playHop();
        dispatchStage({ type: 'burst', kind: 'star', count: 10 });
      } else if (next === 2) {
        showBubble('MEGA SWARM (48)!!', 2200);
        audioRef.current?.playFeverFanfare();
        dispatchStage({ type: 'burst', kind: 'heart', count: 14 });
      } else {
        showBubble('MEGA DORO SWARM (96)!!', 2600);
        audioRef.current?.playLevelUp();
        dispatchStage({ type: 'burst', kind: 'star', count: 22 });
      }
      return next;
    });
  }, [dispatchStage, showBubble]);

  const handleOpenGames = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    audioRef.current?.unlock();
    audioRef.current?.playUiPop(1.22);
    setActiveTray('none');
    setActiveMinigame('flappy');
  }, []);

  const handleFinishMinigame = useCallback(
    (game: MinigameId, score: number, bonusCoins: number) => {
      const res = applyMinigameReward(saveRef.current, game, score, bonusCoins);
      setSave(res.next);
      showBubble(res.message, 2600);
      dispatchStage({ type: 'burst', kind: 'star', count: 12 });
    },
    [dispatchStage, showBubble]
  );

  // Say typed phrase or preset phrase in Doro's cute high-pitch voice
  const handleSpeakPhrase = useCallback(
    (phrase: string) => {
      const clean = phrase.trim();
      if (!clean) return;
      audioRef.current?.unlock();
      if (poseRef.current === 'sleep') setPose('idle');
      const res = applyTalkReward(saveRef.current, clean);
      setSave(res.next);
      showBubble(clean, Math.max(2200, Math.min(4000, clean.length * 95)));
      audioRef.current?.speakCutePhrase(clean);
      dispatchStage({
        type: 'reaction',
        reaction: 'talk',
        duration: Math.max(1.0, Math.min(3.2, clean.length * 0.085)),
      });
      dispatchStage({ type: 'burst', kind: 'note', count: 5 });
      if (res.leveledUp) audioRef.current?.playLevelUp();
      setTalkInput('');
    },
    [dispatchStage, showBubble]
  );

  // Real Microphone Voice-Repeat toggle
  const handleMicToggle = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.unlock();
    if (poseRef.current === 'sleep') setPose('idle');

    if (isListening) {
      setIsListening(false);
      const repeated = await audio.stopMicAndRepeat();
      if (repeated) {
        const res = applyTalkReward(saveRef.current, 'Repeating you!');
        setSave(res.next);
        showBubble('Hehe! My turn!', 2600);
        dispatchStage({ type: 'reaction', reaction: 'talk', duration: 2.2 });
        dispatchStage({ type: 'burst', kind: 'note', count: 6 });
        if (res.leveledUp) audio.playLevelUp();
      } else {
        showBubble('Say something louder~', 1800);
      }
      return;
    }

    setIsListening(true);
    dispatchStage({ type: 'reaction', reaction: 'listen', duration: 5.5 });
    showBubble('Listening... talk to me!', 5500);
    const ok = await audio.startMicRecording(() => {
      void handleMicToggle();
    });
    if (!ok) {
      setIsListening(false);
      showBubble('No mic found — type below!', 2400);
      dispatchStage({ type: 'reaction', reaction: 'none', duration: 0.1 });
    }
  }, [dispatchStage, isListening, showBubble]);

  // Style swaps (Bow color & Hats)
  const handleBowSelect = useCallback(
    (id: BowColorId) => {
      audioRef.current?.unlock();
      const res = selectOrUnlockBow(saveRef.current, id);
      const isFestive = id === 'holly' || id === 'pine' || id === 'frost';
      showBubble(res.ok ? (isFestive ? 'Doro-ho-ho! ♪' : 'Do-ro~!') : res.message, 1900);
      if (res.ok) {
        saveRef.current = res.next;
        setSave(res.next);
        if (isFestive) audioRef.current?.speakDoro('festive');
        else audioRef.current?.playPet();
        dispatchStage({ type: 'burst', kind: 'star', count: isFestive ? 10 : 6 });
      } else {
        audioRef.current?.playBoop();
      }
    },
    [dispatchStage, showBubble]
  );

  const handleHatSelect = useCallback(
    (id: HatId) => {
      audioRef.current?.unlock();
      const res = selectOrUnlockHat(saveRef.current, id);
      const isFestive = id === 'santa' || id === 'antlers' || id === 'elf' || id === 'wreath';
      showBubble(res.ok ? (isFestive ? 'Doro-ho-ho! ★' : id === 'halo' ? 'Do-ro~! ♪' : 'Do-ro!') : res.message, 1900);
      if (res.ok) {
        saveRef.current = res.next;
        setSave(res.next);
        if (isFestive) audioRef.current?.speakDoro('festive');
        else if (id === 'halo') {
          audioRef.current?.playJingle();
          audioRef.current?.speakDoro('proud');
        } else {
          audioRef.current?.playHop();
        }
        dispatchStage({ type: 'burst', kind: 'star', count: isFestive ? 12 : 6 });
      } else {
        audioRef.current?.playBoop();
      }
    },
    [dispatchStage, showBubble]
  );

  // Room theme & 24 decor accessory handlers
  const handleSelectRoomTheme = useCallback(
    (category: 'wall' | 'floor' | 'rug' | 'sky', id: RoomWallId | RoomFloorId | RoomRugId | RoomSkyId) => {
      audioRef.current?.unlock();
      const res = selectOrUnlockRoomTheme(saveRef.current, category, id);
      showBubble(res.message, 1700);
      if (res.ok) {
        saveRef.current = res.next;
        setSave(res.next);
        audioRef.current?.playUiPop(1.15);
      } else {
        audioRef.current?.playBoop();
      }
    },
    [showBubble]
  );

  const handleToggleRoomDecor = useCallback(
    (id: RoomDecorId) => {
      audioRef.current?.unlock();
      const res = toggleOrUnlockRoomDecor(saveRef.current, id);
      showBubble(res.message, 1700);
      if (res.ok) {
        saveRef.current = res.next;
        setSave(res.next);
        audioRef.current?.playUiPop(1.22);
        dispatchStage({ type: 'burst', kind: 'star', count: 6 });
      } else {
        audioRef.current?.playBoop();
      }
    },
    [dispatchStage, showBubble]
  );

  const handleSelectDecorVariant = useCallback((id: RoomDecorId, variantIdx: number) => {
    audioRef.current?.unlock();
    const next = selectRoomDecorVariant(saveRef.current, id, variantIdx);
    saveRef.current = next;
    setSave(next);
    audioRef.current?.playUiPop(1.08);
  }, []);

  // RPG progression handlers
  const handleAllocateAttr = useCallback((attr: RpgAttributeId) => {
    audioRef.current?.unlock();
    const res = applyAllocateRpgAttribute(saveRef.current, attr);
    if (res.ok) {
      saveRef.current = res.next;
      setSave(res.next);
      audioRef.current?.playUiPop(1.3);
    }
  }, []);

  const handleBuyUpgrade = useCallback(
    (id: RpgUpgradeId) => {
      audioRef.current?.unlock();
      const res = applyBuyRpgUpgrade(saveRef.current, id);
      showBubble(res.message, 1700);
      if (res.ok) {
        saveRef.current = res.next;
        setSave(res.next);
        audioRef.current?.playJingle();
      } else {
        audioRef.current?.playBoop();
      }
    },
    [showBubble]
  );

  const handleAscend = useCallback(() => {
    audioRef.current?.unlock();
    const res = applyAscension(saveRef.current);
    showBubble(res.message, 2800);
    if (res.ok) {
      saveRef.current = res.next;
      setSave(res.next);
      audioRef.current?.playLevelUp();
      dispatchStage({ type: 'burst', kind: 'star', count: 24 });
    }
  }, [dispatchStage, showBubble]);

  // Global keyboard shortcuts (Title Enter/Space, Pause Esc/P, Mute M, Dock H, Talk T)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (screenRef.current === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (activeMinigame) {
          setActiveMinigame(null);
        } else if (shareModalOpen) {
          setShareModalOpen(false);
        } else if (roomModalOpen) {
          setRoomModalOpen(false);
        } else if (rpgModalOpen) {
          setRpgModalOpen(false);
        } else if (activeTray !== 'none') {
          setActiveTray('none');
        } else {
          handleTogglePause();
        }
        return;
      }

      if (isTyping || activeMinigame || roomModalOpen || rpgModalOpen || shareModalOpen) return;

      const lower = e.key.toLowerCase();
      if (lower === 'p') {
        handleTogglePause();
      } else if (lower === 'm') {
        handleToggleMute();
      } else if (lower === 'h') {
        setDockCollapsed((prev) => !prev);
      } else if (lower === 't' && screenRef.current === 'playing') {
        setActiveTray((prev) => (prev === 'talk' ? 'none' : 'talk'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMinigame, activeTray, handleStartGame, handleToggleMute, handleTogglePause, roomModalOpen, rpgModalOpen, shareModalOpen]);

  const getMouthAmplitude = useCallback(() => {
    return audioRef.current ? audioRef.current.getMouthAmplitude(performance.now()) : 0;
  }, []);

  const moodLabel: Record<string, string> = {
    ecstatic: 'Ecstatic',
    happy: 'Happy',
    chill: 'Chilling',
    hungry: 'Hungry',
    sleepy: 'Sleepy',
    grumpy: 'Needs Care',
  };

  const toggleTray = (tray: DockTray) => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    audioRef.current?.unlock();
    audioRef.current?.playUiPop(1.0);
    setActiveTray((prev) => (prev === tray ? 'none' : tray));
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#f6edf3]">
      {/* Full-bleed isolated Three.js Canvas */}
      <DoroStage
        screenState={screenState}
        pose={pose}
        mood={mood}
        bowColor={save.style.bowColor}
        hat={save.style.hat}
        room={save.room}
        swarmCount={activeSwarmCount}
        command={stageCommand}
        getMouthAmplitude={getMouthAmplitude}
        onTouchDoro={handleTouchDoro}
        onBubbleScreenPos={setBubblePos}
      />

      {/* ================================================================= */}
      {/* TITLE SCREEN OVERLAY                                              */}
      {/* ================================================================= */}
      {screenState === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 md:p-14">
          <div className="mt-4 max-w-md sm:mt-10 md:mt-16">
            <TalkingDoroLogo className="w-[260px] sm:w-[340px] md:w-[375px] drop-shadow-[0_4px_0_rgba(43,27,46,0.18)]" />
            <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleStartGame}
                className="doro-btn font-display flex min-h-[52px] items-center gap-2.5 rounded-2xl border-[2.5px] border-[#2b1b2e] bg-[#f7b3d6] px-8 py-3 text-xl font-bold text-[#2b1b2e] shadow-[0_5px_0_#2b1b2e] hover:bg-[#ffc4e2] cursor-pointer"
              >
                <Play className="h-5 w-5 fill-[#2b1b2e]" />
                <span>Play</span>
              </button>
              <PWAInstallButton variant="title" />
            </div>
          </div>

          <p
            className="text-sm font-extrabold text-[#2b1b2e]"
            style={{ textShadow: '0 1px 0 rgba(255,255,255,0.9), 0 0 12px rgba(255,250,253,0.95)' }}
          >
            Click Doro to interact · Drag to orbit · T to talk · Esc to pause
          </p>
        </div>
      )}

      {/* ================================================================= */}
      {/* PLAYING HUD                                                       */}
      {/* ================================================================= */}
      {screenState === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
          {/* Top Bar Row (Perimeter Corner Clusters — Center viewport 100% clear) */}
          <div className="flex items-start justify-between gap-3">
            {/* Top-Left Status Cluster */}
            <div className="doro-card-soft pointer-events-auto flex flex-col gap-2 rounded-2xl px-3.5 py-2.5">
              <div className="flex items-center gap-3.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-display whitespace-nowrap text-lg font-bold leading-none text-[#2b1b2e] tabular-nums">
                    Lv {save.level}
                  </span>
                  <div
                    className="h-2 w-12 overflow-hidden rounded-full border border-[#2b1b2e] bg-[#efe5f2]"
                    title={`XP ${save.xp}/${levelTargetXp}`}
                  >
                    <div
                      className="h-full bg-[#9b8ee0] transition-all duration-300"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                </div>
                <span className="h-4 w-px bg-[#2b1b2e]/20" aria-hidden="true" />
                <div className="flex items-center gap-1" aria-label={`Coins ${save.coins}`}>
                  <CoinIcon className="h-4 w-4 shrink-0" />
                  <span className="font-display text-base font-bold leading-none text-[#2b1b2e] tabular-nums">
                    {Math.round(save.coins)}
                  </span>
                </div>
                <span className="hidden h-4 w-px bg-[#2b1b2e]/20 sm:block" aria-hidden="true" />
                <span className="hidden text-xs font-extrabold text-[#6b5075] sm:inline">
                  {rankTitle} · +{rpgMults.idleCoinsPerSec.toFixed(1)}c/s
                </span>
              </div>

              {/* 4 Live Need Meters */}
              <div className="grid grid-cols-4 gap-2.5">
                {[
                  { label: 'Hunger', val: save.stats.hunger, color: '#ff9c42', icon: <HungerIcon className="h-4 w-4" /> },
                  { label: 'Happy', val: save.stats.happiness, color: '#f274a4', icon: <HappyIcon className="h-4 w-4" /> },
                  { label: 'Clean', val: save.stats.cleanliness, color: '#7ccdf5', icon: <CleanIcon className="h-4 w-4" /> },
                  { label: 'Energy', val: save.stats.energy, color: '#f7d147', icon: <EnergyIcon className="h-4 w-4" /> },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="flex flex-col items-center gap-1"
                    title={`${stat.label}: ${Math.round(stat.val)}%`}
                  >
                    <div className="flex items-center gap-1">
                      {stat.icon}
                      <span className="text-[11px] font-extrabold leading-none text-[#2b1b2e] tabular-nums">
                        {Math.round(stat.val)}
                      </span>
                    </div>
                    <div className="h-1.5 w-11 overflow-hidden rounded-full border border-[#2b1b2e] bg-[#efe5f2]">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${Math.round(stat.val)}%`,
                          backgroundColor: stat.val < 28 ? '#e85d75' : stat.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top-Right Compact Utility Buttons */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                data-testid="share-open"
                onClick={() => {
                  (document.activeElement as HTMLElement | null)?.blur?.();
                  audioRef.current?.unlock();
                  audioRef.current?.playUiPop(1.18);
                  setActiveTray('none');
                  setShareModalOpen(true);
                }}
                aria-label="Share Doro passport"
                title="Share Doro Passport"
                className="doro-btn flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-[#fff0f7] text-[#b53d73] shadow-[0_3px_0_#2b1b2e] cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleToggleChill}
                aria-label={pose === 'chill' ? 'Stand Doro up' : 'Switch to chill pose'}
                title={pose === 'chill' ? 'Stand Up' : 'Chill Pose'}
                className={`doro-btn flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#2b1b2e] shadow-[0_3px_0_#2b1b2e] cursor-pointer ${
                  pose === 'chill' ? 'bg-[#f7b3d6]' : 'bg-[#fffafd]'
                }`}
              >
                <ChillIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  (document.activeElement as HTMLElement | null)?.blur?.();
                  dispatchStage({ type: 'resetCamera' });
                }}
                aria-label="Reset camera view"
                title="Reset Camera"
                className="doro-btn flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-[#fffafd] text-[#2b1b2e] shadow-[0_3px_0_#2b1b2e] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                title="Mute [M]"
                className="doro-btn flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-[#fffafd] text-[#2b1b2e] shadow-[0_3px_0_#2b1b2e] cursor-pointer"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleTogglePause}
                aria-label="Pause game"
                title="Pause [P]"
                className="doro-btn flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-[#fffafd] text-[#2b1b2e] shadow-[0_3px_0_#2b1b2e] cursor-pointer"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Floating Speech Bubble over 3D Doro's Head */}
          {bubbleText && bubblePos.visible && (
            <div
              className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-full"
              style={{
                left: `${Math.max(120, Math.min(window.innerWidth - 120, bubblePos.x))}px`,
                top: `${Math.max(96, Math.min(window.innerHeight - 160, bubblePos.y))}px`,
              }}
              role="status"
              aria-live="polite"
            >
              <div className="doro-card relative max-w-[260px] rounded-2xl px-4 py-2 text-center">
                <p className="font-display text-sm font-bold leading-snug text-[#2b1b2e]">
                  {bubbleText}
                </p>
              </div>
            </div>
          )}

          {/* Collapsible Unified Bottom Action Dock */}
          <div className="pointer-events-none flex flex-col items-center gap-2">
            {/* Active Contextual Sub-Tray (Talk / Feed / Style) */}
            {!dockCollapsed && activeTray === 'talk' && (
              <div className="doro-card pointer-events-auto flex w-full max-w-[540px] flex-col gap-2.5 rounded-2xl p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleMicToggle()}
                    className={`doro-btn font-display flex items-center gap-2 rounded-xl border-2 border-[#2b1b2e] px-4 py-2 text-sm font-bold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 ${
                      isListening
                        ? 'bg-[#ff94b8] text-[#2b1b2e]'
                        : 'bg-[#d8d0ff] text-[#2b1b2e]'
                    }`}
                  >
                    <MicIcon className="h-4 w-4 text-[#ffffff]" />
                    <span>{isListening ? 'Stop & Repeat' : 'Talk (Mic)'}</span>
                  </button>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSpeakPhrase(talkInput);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={talkInput}
                      onChange={(e) => setTalkInput(e.target.value)}
                      placeholder="Type something for Doro..."
                      aria-label="Message for Doro to speak"
                      maxLength={64}
                      className="min-w-0 flex-1 rounded-xl border-2 border-[#2b1b2e] bg-white px-3 py-2 text-sm font-semibold text-[#2b1b2e] placeholder:text-[#8c7a94] focus:border-[#7d73c9] focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Speak message"
                      className="doro-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-[#f7b3d6] text-[#2b1b2e] shadow-[0_3px_0_#2b1b2e] cursor-pointer"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DORO_PHRASES.slice(0, 4).map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => handleSpeakPhrase(phrase)}
                      className="rounded-lg border border-[#2b1b2e]/40 bg-[#f6edf5] px-2.5 py-1 text-xs font-bold text-[#2b1b2e] hover:bg-[#fbd5e8] cursor-pointer"
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!dockCollapsed && activeTray === 'feed' && (
              <div className="doro-card pointer-events-auto flex w-full max-w-[460px] items-center justify-between gap-2 rounded-2xl p-2.5">
                {FOODS.map((food) => {
                  const canAfford = save.coins >= food.cost;
                  return (
                    <button
                      key={food.id}
                      type="button"
                      onClick={() => handleFeed(food.id)}
                      className={`doro-btn flex flex-1 flex-col items-center gap-1 rounded-xl border-2 border-[#2b1b2e] px-2 py-2 shadow-[0_3px_0_#2b1b2e] cursor-pointer ${
                        canAfford ? 'bg-white hover:bg-[#fff2f8]' : 'bg-[#ede6ec] opacity-65'
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded-full border-2 border-[#2b1b2e]"
                        style={{ backgroundColor: food.color }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-extrabold leading-none text-[#2b1b2e] whitespace-nowrap">
                        {food.label}
                      </span>
                      <span className="text-[11px] font-bold leading-none text-[#6e5478] tabular-nums">
                        {food.cost === 0 ? 'Free' : `${food.cost}c`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {!dockCollapsed && activeTray === 'style' && (
              <div className="doro-card pointer-events-auto flex max-h-[24vh] w-full max-w-[740px] flex-col gap-1.5 overflow-y-auto rounded-2xl p-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <span className="mr-0.5 shrink-0 text-[11px] font-extrabold text-[#5c4566]">Bow</span>
                  {BOW_COLORS.map((bow) => {
                    const owned = save.unlockedBows.includes(bow.id);
                    const active = save.style.bowColor === bow.id;
                    return (
                      <button
                        key={bow.id}
                        type="button"
                        onClick={() => handleBowSelect(bow.id)}
                        className={`doro-btn flex shrink-0 items-center gap-1 rounded-lg border-2 px-2 py-0.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                          active
                            ? 'border-[#2b1b2e] bg-[#f7d9eb] shadow-[0_2px_0_#2b1b2e]'
                            : 'border-[#2b1b2e]/40 bg-white'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-[#2b1b2e]"
                          style={{ backgroundColor: bow.hex }}
                          aria-hidden="true"
                        />
                        <span>{owned ? bow.label : `${bow.label} ${bow.cost}c`}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <span className="mr-0.5 shrink-0 text-[11px] font-extrabold text-[#5c4566]">Hat</span>
                  {HATS.map((h) => {
                    const owned = save.unlockedHats.includes(h.id);
                    const active = save.style.hat === h.id;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => handleHatSelect(h.id)}
                        className={`doro-btn shrink-0 rounded-lg border-2 px-2 py-0.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                          active
                            ? 'border-[#2b1b2e] bg-[#d9d2fa] shadow-[0_2px_0_#2b1b2e]'
                            : 'border-[#2b1b2e]/40 bg-white'
                        }`}
                      >
                        {owned ? h.label : `${h.label} ${h.cost}c`}
                      </button>
                    );
                  })}
                </div>
                <div className="text-center text-[10px] font-bold text-[#6e5478]">
                  Tip: Wearing a hat + non-default bow gives +10% ALL rewards · Each unlock adds +3% Coins
                </div>
              </div>
            )}

            {/* Collapse/Expand Handle */}
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setDockCollapsed((c) => !c)}
              aria-label={dockCollapsed ? 'Show controls' : 'Hide controls'}
              className="pointer-events-auto flex items-center gap-1 rounded-t-xl border-x-2 border-t-2 border-[#2b1b2e] bg-[#fffafd]/95 px-3 py-0.5 text-xs font-extrabold text-[#2b1b2e] cursor-pointer"
            >
              {dockCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              <span>{dockCollapsed ? 'Show Controls' : 'Hide'}</span>
            </button>

            {/* Primary Action Dock Row */}
            {!dockCollapsed && (
              <div className="doro-card pointer-events-auto flex max-w-[96vw] items-center gap-1.5 overflow-x-auto rounded-2xl p-1.5 sm:gap-2 sm:p-2">
                <button
                  type="button"
                  onClick={() => toggleTray('talk')}
                  className={`doro-btn flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl border-2 border-[#2b1b2e] px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 sm:min-w-[66px] sm:flex-row sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm ${
                    activeTray === 'talk' || isListening ? 'bg-[#d8d0ff]' : 'bg-[#fffafd]'
                  }`}
                >
                  <MicIcon className="h-4 w-4 shrink-0 text-[#8d86d1]" />
                  <span>Talk</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleTray('feed')}
                  className={`doro-btn flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl border-2 border-[#2b1b2e] px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 sm:min-w-[66px] sm:flex-row sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm ${
                    activeTray === 'feed' ? 'bg-[#ffd8b3]' : 'bg-[#fffafd]'
                  }`}
                >
                  <Utensils className="h-4 w-4 shrink-0 text-[#e07b28]" />
                  <span>Feed</span>
                </button>

                <button
                  type="button"
                  onClick={handlePlayBall}
                  className="doro-btn flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl border-2 border-[#2b1b2e] bg-[#fffafd] px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 sm:min-w-[66px] sm:flex-row sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm"
                >
                  <BallIcon className="h-4 w-4 shrink-0" />
                  <span>Play</span>
                </button>

                <button
                  type="button"
                  onClick={handleBath}
                  className="doro-btn flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl border-2 border-[#2b1b2e] bg-[#fffafd] px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 sm:min-w-[66px] sm:flex-row sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm"
                >
                  <Droplets className="h-4 w-4 shrink-0 text-[#4daee8]" />
                  <span>Bath</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleDance}
                  className={`doro-btn flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl border-2 border-[#2b1b2e] px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 sm:min-w-[66px] sm:flex-row sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm ${
                    pose === 'dance' ? 'bg-[#f7b3d6]' : 'bg-[#fffafd]'
                  }`}
                >
                  <MusicIcon className="h-4 w-4 shrink-0" />
                  <span>Dance</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleSleep}
                  className={`doro-btn flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl border-2 border-[#2b1b2e] px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 sm:min-w-[66px] sm:flex-row sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm ${
                    pose === 'sleep' ? 'bg-[#c9c2fa]' : 'bg-[#fffafd]'
                  }`}
                >
                  <MoonIcon className="h-4 w-4 shrink-0" />
                  <span>{pose === 'sleep' ? 'Wake' : 'Sleep'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleTray('style')}
                  className={`doro-btn flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl border-2 border-[#2b1b2e] px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 sm:min-w-[66px] sm:flex-row sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm ${
                    activeTray === 'style' ? 'bg-[#fbd2e7]' : 'bg-[#fffafd]'
                  }`}
                >
                  <StyleBowIcon className="h-4 w-4 shrink-0" />
                  <span>Style</span>
                </button>

                <button
                  type="button"
                  data-testid="room-toggle"
                  onClick={() => {
                    (document.activeElement as HTMLElement | null)?.blur?.();
                    audioRef.current?.unlock();
                    audioRef.current?.playUiPop(1.1);
                    setActiveTray('none');
                    setRoomModalOpen(true);
                  }}
                  className="doro-btn flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl border-2 border-[#2b1b2e] bg-[#ffe7f2] px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 sm:min-w-[66px] sm:flex-row sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm"
                >
                  <Home className="h-4 w-4 shrink-0 text-[#c44583]" />
                  <span>Room</span>
                </button>

                <button
                  type="button"
                  data-testid="rpg-toggle"
                  onClick={() => {
                    (document.activeElement as HTMLElement | null)?.blur?.();
                    audioRef.current?.unlock();
                    audioRef.current?.playUiPop(1.18);
                    setActiveTray('none');
                    setRpgModalOpen(true);
                  }}
                  className={`doro-btn flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl border-2 border-[#2b1b2e] px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 sm:min-w-[66px] sm:flex-row sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm ${
                    save.rpg.skillPoints > 0 ? 'bg-[#ffe48a]' : 'bg-[#ede8ff]'
                  }`}
                >
                  <Crown className="h-4 w-4 shrink-0 text-[#7d5a12]" />
                  <span>{save.rpg.skillPoints > 0 ? `RPG (${save.rpg.skillPoints})` : 'RPG'}</span>
                </button>

                <button
                  type="button"
                  data-testid="games-toggle"
                  onClick={handleOpenGames}
                  className="doro-btn flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl border-2 border-[#2b1b2e] bg-[#fff4cf] px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 sm:min-w-[70px] sm:flex-row sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm"
                >
                  <GamesIcon className="h-4 w-4 shrink-0" />
                  <span>Games</span>
                </button>

                <button
                  type="button"
                  data-testid="swarm-toggle"
                  onClick={handleCycleSwarm}
                  className={`doro-btn flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl border-2 border-[#2b1b2e] px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#2b1b2e] cursor-pointer whitespace-nowrap shrink-0 sm:min-w-[82px] sm:flex-row sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm ${
                    swarmMode === 3
                      ? 'bg-[#e393f7]'
                      : swarmMode === 2
                      ? 'bg-[#f79ccb]'
                      : swarmMode === 1
                      ? 'bg-[#fbd2e7]'
                      : 'bg-[#fffafd]'
                  }`}
                >
                  <SwarmIcon className="h-4 w-4 shrink-0" />
                  <span>{getSwarmLabel(swarmMode)}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ROOM DECOR STUDIO MODAL (28 Accessories + 4 Live Themes!) */}
      {roomModalOpen && (
        <RoomDecorModal
          room={save.room}
          coins={save.coins}
          decorSynergyRank={save.rpg.upgrades.decorSynergy}
          onSelectTheme={handleSelectRoomTheme}
          onToggleDecor={handleToggleRoomDecor}
          onSelectVariant={handleSelectDecorVariant}
          onClose={() => setRoomModalOpen(false)}
        />
      )}

      {/* RPG PROGRESSION MODAL (Attributes, Upgrades, Achievements, Ascension) */}
      {rpgModalOpen && (
        <RpgPanelModal
          save={save}
          activeSwarmCount={activeSwarmCount}
          pose={pose}
          onAllocateAttr={handleAllocateAttr}
          onBuyUpgrade={handleBuyUpgrade}
          onAscend={handleAscend}
          onClose={() => setRpgModalOpen(false)}
        />
      )}

      {/* SHAREABLE DORO PASSPORT MODAL */}
      {shareModalOpen && (
        <ShareModal save={save} onClose={() => setShareModalOpen(false)} />
      )}

      {/* MINIGAME ARCADE MODAL (Dead Cells-Inspired Flappy Doro & Doro Catch!) */}
      {activeMinigame && audioRef.current && (
        <MinigameModal
          game={activeMinigame}
          bestFlappy={save.flappyBest}
          bestCatch={save.catchBest}
          equippedHat={save.style.hat}
          rewardMult={rpgMults.minigameMult}
          audio={audioRef.current}
          onSelectGame={setActiveMinigame}
          onFinishRun={handleFinishMinigame}
          onClose={() => setActiveMinigame(null)}
        />
      )}

      {/* ================================================================= */}
      {/* PAUSE MODAL                                                       */}
      {/* ================================================================= */}
      {screenState === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#2b1b2e]/45 p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
        >
          <div className="doro-card w-full max-w-sm rounded-3xl p-6 text-center">
            <h2 id="pause-title" className="font-display text-3xl font-bold text-[#2b1b2e]">
              Paused
            </h2>
            <p className="mt-1 text-sm font-bold text-[#6e5478]">
              Doro is waiting right here :3
            </p>

            <div className="my-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border-2 border-[#2b1b2e]/20 bg-[#faf1f6] px-2 py-2.5">
                <div className="font-display text-xl font-bold tabular-nums">{save.level}</div>
                <div className="text-[11px] font-bold text-[#6e5478]">Level</div>
              </div>
              <div className="rounded-xl border-2 border-[#2b1b2e]/20 bg-[#faf1f6] px-2 py-2.5">
                <div className="font-display text-xl font-bold tabular-nums">{save.totalPets}</div>
                <div className="text-[11px] font-bold text-[#6e5478]">Pets</div>
              </div>
              <div className="rounded-xl border-2 border-[#2b1b2e]/20 bg-[#faf1f6] px-2 py-2.5">
                <div className="font-display text-xl font-bold tabular-nums">{save.coins}</div>
                <div className="text-[11px] font-bold text-[#6e5478]">Coins</div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="doro-btn font-display rounded-xl border-2 border-[#2b1b2e] bg-[#f7b3d6] py-3 text-base font-bold text-[#2b1b2e] shadow-[0_4px_0_#2b1b2e] cursor-pointer"
              >
                Resume
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleResetPet}
                  className="doro-btn rounded-xl border-2 border-[#2b1b2e] bg-white py-2.5 text-sm font-extrabold text-[#2b1b2e] shadow-[0_3px_0_#2b1b2e] cursor-pointer"
                >
                  Reset Pet
                </button>
                <button
                  type="button"
                  onClick={handleReturnTitle}
                  className="doro-btn rounded-xl border-2 border-[#2b1b2e] bg-[#ede8fa] py-2.5 text-sm font-extrabold text-[#2b1b2e] shadow-[0_3px_0_#2b1b2e] cursor-pointer"
                >
                  Title
                </button>
              </div>
              <PWAInstallButton variant="compact" />
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
