import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { FocusPhase, FocusPresetId } from '../types/focus';
import type { PlanTask } from '../types/todo';
import { getTodayDateString } from '../utils/deadlines';
import { getPresetDurations } from '../utils/focus';
import { playFocusCompleteSound } from '../utils/sounds';
import { useAppStore } from './useAppStore';

export interface FocusCompletionPrompt {
  sessionId: string;
  taskId: string | null;
  taskTitle: string | null;
  durationSeconds: number;
  completedEarly: boolean;
  breakMinutes: number;
}

interface FocusTimerValue {
  preset: FocusPresetId;
  customFocusMinutes: number;
  customBreakMinutes: number;
  focusMinutes: number;
  breakMinutes: number;
  phase: FocusPhase;
  isRunning: boolean;
  secondsLeft: number;
  totalPhaseSeconds: number;
  hasElapsedTime: boolean;
  selectedTask: PlanTask | null;
  completionPrompt: FocusCompletionPrompt | null;

  setPreset: (preset: FocusPresetId) => void;
  setCustomDurations: (focusMins: number, breakMins: number) => void;
  selectTask: (taskId: string | null) => void;
  switchPhase: (nextPhase: FocusPhase) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  toggleTimer: () => void;
  resetTimer: () => void;
  finishEarly: () => void;
  resolvePrompt: (options: { markTaskCompleted: boolean; startBreak?: boolean }) => void;
}

const FocusTimerContext = createContext<FocusTimerValue | null>(null);

export function FocusTimerProvider({ children }: { children: React.ReactNode }) {
  const {
    data,
    isLoaded,
    updateFocusSettings,
    recordFocusSession,
    markFocusSessionTaskCompleted,
    toggleTaskComplete,
    showToast,
  } = useAppStore();

  const { preset, customFocusMinutes, customBreakMinutes, selectedTaskId } = data.focus;
  const { focusMinutes, breakMinutes } = useMemo(
    () => getPresetDurations(preset, customFocusMinutes, customBreakMinutes),
    [preset, customFocusMinutes, customBreakMinutes],
  );

  const [phase, setPhase] = useState<FocusPhase>('focus');
  const [isRunning, setIsRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(() => focusMinutes * 60);
  const [totalPhaseSeconds, setTotalPhaseSeconds] = useState(() => focusMinutes * 60);
  const [completionPrompt, setCompletionPrompt] = useState<FocusCompletionPrompt | null>(null);

  const endTimeRef = useRef<number | null>(null);
  const sessionStartedAtRef = useRef<string | null>(null);
  const initializedRef = useRef(false);
  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;

  const selectedTask = useMemo(
    () => data.todo.tasks.find((t) => t.id === selectedTaskId && !t.completed) ?? null,
    [data.todo.tasks, selectedTaskId],
  );

  // Sync initial timer length once persisted focus settings load
  useEffect(() => {
    if (!isLoaded || initializedRef.current) return;
    initializedRef.current = true;
    const secs = focusMinutes * 60;
    setSecondsLeft(secs);
    setTotalPhaseSeconds(secs);
  }, [isLoaded, focusMinutes]);

  const completeFocusBlock = useCallback(
    (completedEarly: boolean) => {
      const liveRemaining = endTimeRef.current
        ? Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000))
        : secondsLeftRef.current;

      setIsRunning(false);
      endTimeRef.current = null;

      const endedAt = new Date().toISOString();
      const startedAt = sessionStartedAtRef.current ?? endedAt;
      sessionStartedAtRef.current = null;

      const elapsedSeconds = completedEarly
        ? Math.max(1, totalPhaseSeconds - liveRemaining)
        : totalPhaseSeconds;

      const recorded = recordFocusSession({
        taskId: selectedTask?.id ?? null,
        taskTitle: selectedTask?.title ?? null,
        preset,
        plannedMinutes: focusMinutes,
        durationSeconds: elapsedSeconds,
        completedEarly,
        taskCompleted: false,
        date: getTodayDateString(),
        startedAt,
        endedAt,
      });

      playFocusCompleteSound();

      if (!completedEarly) {
        void window.radinApi?.showNotification(
          "Focus Session Complete — Radin's App",
          selectedTask
            ? `Finished ${focusMinutes}m focusing on "${selectedTask.title}".`
            : `Finished your ${focusMinutes}m focus session!`,
        );
      }

      setCompletionPrompt({
        sessionId: recorded.id,
        taskId: selectedTask?.id ?? null,
        taskTitle: selectedTask?.title ?? null,
        durationSeconds: elapsedSeconds,
        completedEarly,
        breakMinutes,
      });

      // Reset timer back to full focus duration (or break once user chooses)
      const nextSecs = focusMinutes * 60;
      setSecondsLeft(nextSecs);
      setTotalPhaseSeconds(nextSecs);
    },
    [
      breakMinutes,
      focusMinutes,
      preset,
      recordFocusSession,
      selectedTask,
      totalPhaseSeconds,
    ],
  );

  // Accurate wall-clock countdown loop
  useEffect(() => {
    if (!isRunning) return;

    if (!endTimeRef.current) {
      endTimeRef.current = Date.now() + secondsLeftRef.current * 1000;
    }

    const tick = () => {
      if (!endTimeRef.current) return;
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining <= 0) {
        endTimeRef.current = null;
        if (phase === 'focus') {
          completeFocusBlock(false);
        } else {
          setIsRunning(false);
          playFocusCompleteSound();
          void window.radinApi?.showNotification(
            "Break Finished — Radin's App",
            'Ready for your next focus session!',
          );
          setPhase('focus');
          const nextFocusSecs = focusMinutes * 60;
          setSecondsLeft(nextFocusSecs);
          setTotalPhaseSeconds(nextFocusSecs);
          showToast('Break finished — ready for your next focus session');
        }
      }
    };

    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [completeFocusBlock, focusMinutes, isRunning, phase, showToast]);

  const applyPhaseDuration = useCallback((nextPhase: FocusPhase, fMins: number, bMins: number) => {
    setIsRunning(false);
    endTimeRef.current = null;
    sessionStartedAtRef.current = null;
    setPhase(nextPhase);
    const secs = (nextPhase === 'focus' ? fMins : bMins) * 60;
    setSecondsLeft(secs);
    setTotalPhaseSeconds(secs);
  }, []);

  const setPreset = useCallback(
    (nextPreset: FocusPresetId) => {
      updateFocusSettings({ preset: nextPreset });
      const durations = getPresetDurations(nextPreset, customFocusMinutes, customBreakMinutes);
      applyPhaseDuration('focus', durations.focusMinutes, durations.breakMinutes);
    },
    [applyPhaseDuration, customBreakMinutes, customFocusMinutes, updateFocusSettings],
  );

  const setCustomDurations = useCallback(
    (nextFocusMins: number, nextBreakMins: number) => {
      const clampedFocus = Math.max(1, Math.min(180, Math.round(nextFocusMins || 1)));
      const clampedBreak = Math.max(1, Math.min(60, Math.round(nextBreakMins || 1)));
      updateFocusSettings({
        preset: 'custom',
        customFocusMinutes: clampedFocus,
        customBreakMinutes: clampedBreak,
      });
      if (!isRunning) {
        const secs = (phase === 'focus' ? clampedFocus : clampedBreak) * 60;
        setSecondsLeft(secs);
        setTotalPhaseSeconds(secs);
      }
    },
    [isRunning, phase, updateFocusSettings],
  );

  const selectTask = useCallback(
    (taskId: string | null) => {
      updateFocusSettings({ selectedTaskId: taskId });
    },
    [updateFocusSettings],
  );

  const switchPhase = useCallback(
    (nextPhase: FocusPhase) => {
      applyPhaseDuration(nextPhase, focusMinutes, breakMinutes);
    },
    [applyPhaseDuration, breakMinutes, focusMinutes],
  );

  const startTimer = useCallback(() => {
    if (isRunning) return;
    if (phase === 'focus' && !sessionStartedAtRef.current) {
      sessionStartedAtRef.current = new Date().toISOString();
    }
    endTimeRef.current = Date.now() + secondsLeft * 1000;
    setIsRunning(true);
  }, [isRunning, phase, secondsLeft]);

  const pauseTimer = useCallback(() => {
    if (!isRunning) return;
    if (endTimeRef.current) {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
    }
    endTimeRef.current = null;
    setIsRunning(false);
  }, [isRunning]);

  const toggleTimer = useCallback(() => {
    if (isRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
  }, [isRunning, pauseTimer, startTimer]);

  const resetTimer = useCallback(() => {
    applyPhaseDuration(phase, focusMinutes, breakMinutes);
  }, [applyPhaseDuration, breakMinutes, focusMinutes, phase]);

  const finishEarly = useCallback(() => {
    if (phase !== 'focus') return;
    completeFocusBlock(true);
  }, [completeFocusBlock, phase]);

  const resolvePrompt = useCallback(
    (options: { markTaskCompleted: boolean; startBreak?: boolean }) => {
      const currentPrompt = completionPrompt;
      if (!currentPrompt) return;

      if (options.markTaskCompleted && currentPrompt.taskId) {
        const taskStillOpen = data.todo.tasks.some(
          (t) => t.id === currentPrompt.taskId && !t.completed,
        );
        if (taskStillOpen) {
          toggleTaskComplete(currentPrompt.taskId);
        }
        markFocusSessionTaskCompleted(currentPrompt.sessionId);
        updateFocusSettings({ selectedTaskId: null });
        showToast(`Marked "${currentPrompt.taskTitle}" completed in Plans!`);
      } else {
        showToast('Focus session recorded');
      }

      setCompletionPrompt(null);

      if (options.startBreak) {
        const breakSecs = currentPrompt.breakMinutes * 60;
        setPhase('break');
        setSecondsLeft(breakSecs);
        setTotalPhaseSeconds(breakSecs);
        sessionStartedAtRef.current = null;
        endTimeRef.current = Date.now() + breakSecs * 1000;
        setIsRunning(true);
      }
    },
    [
      completionPrompt,
      data.todo.tasks,
      markFocusSessionTaskCompleted,
      showToast,
      toggleTaskComplete,
      updateFocusSettings,
    ],
  );

  const hasElapsedTime = secondsLeft < totalPhaseSeconds;

  const value = useMemo<FocusTimerValue>(
    () => ({
      preset,
      customFocusMinutes,
      customBreakMinutes,
      focusMinutes,
      breakMinutes,
      phase,
      isRunning,
      secondsLeft,
      totalPhaseSeconds,
      hasElapsedTime,
      selectedTask,
      completionPrompt,
      setPreset,
      setCustomDurations,
      selectTask,
      switchPhase,
      startTimer,
      pauseTimer,
      toggleTimer,
      resetTimer,
      finishEarly,
      resolvePrompt,
    }),
    [
      preset,
      customFocusMinutes,
      customBreakMinutes,
      focusMinutes,
      breakMinutes,
      phase,
      isRunning,
      secondsLeft,
      totalPhaseSeconds,
      hasElapsedTime,
      selectedTask,
      completionPrompt,
      setPreset,
      setCustomDurations,
      selectTask,
      switchPhase,
      startTimer,
      pauseTimer,
      toggleTimer,
      resetTimer,
      finishEarly,
      resolvePrompt,
    ],
  );

  return <FocusTimerContext.Provider value={value}>{children}</FocusTimerContext.Provider>;
}

export function useFocusTimer(): FocusTimerValue {
  const ctx = useContext(FocusTimerContext);
  if (!ctx) {
    throw new Error('useFocusTimer must be used inside FocusTimerProvider');
  }
  return ctx;
}
