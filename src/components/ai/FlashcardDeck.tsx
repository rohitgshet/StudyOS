import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Flashcard } from '../../types';
import { Button } from '../common/Button';
import { useStudyData } from '../../context/StudyDataContext';
import { useToast } from '../common/Toast';
import { RotateCw, ArrowRight, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';

interface FlashcardDeckProps {
  cards: Flashcard[];
}

export const FlashcardDeck: React.FC<FlashcardDeckProps> = ({ cards }) => {
  const { updateFlashcardMastery } = useStudyData();
  const toast = useToast();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  if (cards.length === 0) {
    return (
      <div className="p-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-[20px]">
        No flashcards generated yet. Use the AI Assistant to generate a flashcard deck from your subjects or notes.
      </div>
    );
  }

  const currentCard = cards[currentIndex] || cards[0];

  const handleNext = () => {
    setIsFlipped(false);
    setCurrentIndex(prev => (prev + 1) % cards.length);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setCurrentIndex(prev => (prev - 1 + cards.length) % cards.length);
  };

  const handleRate = (mastery: Flashcard['mastery']) => {
    updateFlashcardMastery(currentCard.id, mastery);
    if (mastery === 'easy' || mastery === 'good') {
      try {
        confetti({ particleCount: 30, spread: 40, origin: { y: 0.7 } });
      } catch {}
    }
    toast.info(`Marked as ${mastery.toUpperCase()}`);
    handleNext();
  };

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Card {currentIndex + 1} of {cards.length}</span>
        <span className="font-mono">Reviews: {currentCard.reviewCount}</span>
      </div>
      <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
        <div
          className="bg-gradient-to-r from-primary to-accent h-full rounded-full transition-all duration-150"
          style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
        />
      </div>

      {/* True 3D Flip Card with Spring Physics */}
      <div
        onClick={() => setIsFlipped(!isFlipped)}
        className="perspective-1000 cursor-pointer select-none"
      >
        <motion.div
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 26 }}
          className="relative min-h-[280px] w-full preserve-3d"
        >
          {/* Front Face */}
          <div className="absolute inset-0 backface-hidden apple-glass-card rounded-[24px] p-8 flex flex-col justify-between hover:border-primary/40">
            <div className="flex justify-between items-center text-[10px] text-muted-foreground uppercase font-mono tracking-wider">
              <span className="px-2.5 py-0.5 rounded-full bg-muted">QUESTION / FRONT</span>
              <span className="flex items-center gap-1 text-foreground font-medium">
                <RotateCw className="w-3 h-3" /> Flip Card
              </span>
            </div>
            <div className="my-auto py-6 text-center">
              <p className="font-heading text-base sm:text-xl font-medium text-foreground leading-relaxed">
                {currentCard.front}
              </p>
            </div>
            <div className="text-center text-[11px] text-muted-foreground/70 font-mono">
              Click to reveal answer
            </div>
          </div>

          {/* Back Face */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 apple-glass-card rounded-[24px] p-8 flex flex-col justify-between border-primary/40">
            <div className="flex justify-between items-center text-[10px] text-muted-foreground uppercase font-mono tracking-wider">
              <span className="px-2.5 py-0.5 rounded-full bg-primary/15 text-foreground">ANSWER / BACK</span>
              <span className="flex items-center gap-1 text-foreground font-medium">
                <RotateCw className="w-3 h-3" /> Flip Back
              </span>
            </div>
            <div className="my-auto py-6 text-center">
              <p className="font-heading text-base sm:text-xl font-medium text-foreground leading-relaxed">
                {currentCard.back}
              </p>
            </div>
            <div className="text-center text-[11px] text-muted-foreground/70 font-mono">
              Rate your recall below
            </div>
          </div>
        </motion.div>
      </div>

      {isFlipped ? (
        <div className="grid grid-cols-4 gap-2 pt-2 animate-pop-in">
          <button
            onClick={() => handleRate('again')}
            className="p-3 rounded-2xl border border-danger/30 bg-danger/10 text-danger text-xs font-semibold hover:bg-danger/20 transition-colors"
          >
            Again
          </button>
          <button
            onClick={() => handleRate('hard')}
            className="p-3 rounded-2xl border border-accent/35 bg-accent/15 text-[#7A4F2B] dark:text-[#EBC8A6] text-xs font-semibold hover:bg-accent/25 transition-colors"
          >
            Hard
          </button>
          <button
            onClick={() => handleRate('good')}
            className="p-3 rounded-2xl border border-primary/35 bg-primary/15 text-foreground text-xs font-semibold hover:bg-primary/25 transition-colors"
          >
            Good
          </button>
          <button
            onClick={() => handleRate('easy')}
            className="p-3 rounded-2xl border border-success/35 bg-success/15 text-[#45664B] dark:text-[#9BC4A2] text-xs font-semibold hover:bg-success/25 transition-colors"
          >
            Easy
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between pt-2">
          <Button variant="outline" size="sm" icon={<ArrowLeft className="w-3.5 h-3.5" />} onClick={handlePrev}>
            Previous
          </Button>
          <Button variant="outline" size="sm" icon={<ArrowRight className="w-3.5 h-3.5" />} onClick={handleNext}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
};
