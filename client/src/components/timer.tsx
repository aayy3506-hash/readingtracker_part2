import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { type Book } from '@/lib/use-books-api';

interface TimerProps {
  activeBook: Book | null;
  onSaveSession: (duration: number) => void;
  onCancel: () => void;
}

export function Timer({ activeBook, onSaveSession, onCancel }: TimerProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startTimeRef = useRef<number | null>(null);
  const accumulatedRef = useRef<number>(0);

  useEffect(() => {
    let animationFrame: number;

    const updateTimer = () => {
      if (isRunning && startTimeRef.current !== null) {
        const now = Date.now();
        const currentElapsed = accumulatedRef.current + (now - startTimeRef.current);
        setElapsed(currentElapsed);
        animationFrame = requestAnimationFrame(updateTimer);
      }
    };

    if (isRunning) {
      if (startTimeRef.current === null) {
        startTimeRef.current = Date.now();
      }
      animationFrame = requestAnimationFrame(updateTimer);
    }

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [isRunning]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isRunning && startTimeRef.current !== null) {
        const now = Date.now();
        const currentElapsed = accumulatedRef.current + (now - startTimeRef.current);
        setElapsed(currentElapsed);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isRunning]);

  const toggleTimer = () => {
    if (isRunning) {
      if (startTimeRef.current !== null) {
        accumulatedRef.current += Date.now() - startTimeRef.current;
        startTimeRef.current = null;
      }
      setIsRunning(false);
    } else {
      startTimeRef.current = Date.now();
      setIsRunning(true);
    }
  };

  const formatTime = (ms: number) => {
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    const hours = Math.floor((ms / (1000 * 60 * 60)));

    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  };

  const handleCancel = () => {
    setElapsed(0);
    accumulatedRef.current = 0;
    startTimeRef.current = null;
    setIsRunning(false);
    onCancel();
  };

  const handleSave = () => {
    onSaveSession(elapsed);
    setElapsed(0);
    accumulatedRef.current = 0;
    startTimeRef.current = null;
  };

  if (!activeBook) return null;

  return (
    <div className="w-full max-w-md mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Card className="p-8 flex flex-col items-center justify-center bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm border-2 border-primary/10 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
        
        <div className="text-center mb-8 space-y-2">
          <span className="text-xs font-medium tracking-widest text-muted-foreground uppercase">now reading</span>
          <h2 className="text-2xl font-serif font-medium text-foreground">{activeBook.title}</h2>
          <p className="text-sm text-muted-foreground italic">{activeBook.author}</p>
        </div>

        <div className="mb-10 relative">
          <div className="text-7xl font-mono font-light tracking-tighter text-primary tabular-nums">
            {formatTime(elapsed)}
          </div>
        </div>

        <div className="flex items-center gap-4 w-full justify-center">
          {elapsed > 0 && !isRunning ? (
            <Button 
              size="lg" 
              variant="outline"
              className="w-16 h-16 rounded-full border-2 hover:bg-destructive/10 hover:border-destructive/50 hover:text-destructive transition-all"
              onClick={handleCancel}
              title="discard session"
            >
              <Square className="w-6 h-6 fill-current" />
            </Button>
          ) : (
            <Button 
               variant="ghost" 
               className="w-16 h-16 rounded-full hover:bg-muted text-muted-foreground"
               onClick={handleCancel}
            >
              <span className="text-xs">cancel</span>
            </Button>
          )}

          <Button 
            size="lg" 
            className={cn(
              "w-24 h-24 rounded-full shadow-lg transition-all transform hover:scale-105 active:scale-95 text-primary-foreground",
              isRunning ? "bg-primary/90 hover:bg-primary" : "bg-primary hover:bg-primary/90"
            )}
            onClick={toggleTimer}
          >
            {isRunning ? (
              <Pause className="w-10 h-10 fill-current" />
            ) : (
              <Play className="w-10 h-10 fill-current ml-1" />
            )}
          </Button>

          {elapsed > 0 && !isRunning ? (
             <Button 
             size="lg" 
             variant="outline"
             className="w-16 h-16 rounded-full border-2 border-primary/20 hover:bg-primary/10 hover:border-primary text-primary transition-all"
             onClick={handleSave}
             title="save session"
           >
             <Save className="w-6 h-6" />
           </Button>
          ) : (
            <div className="w-16" />
          )}
        </div>
      </Card>
    </div>
  );
}
