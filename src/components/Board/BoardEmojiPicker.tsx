import React, { useState } from 'react';

interface EmojiCategory {
  id: string;
  label: string;
  emojis: string[];
}

const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: 'frequent',
    label: '자주 쓰는',
    emojis: [
      '😊',
      '😂',
      '😍',
      '🙏',
      '👍',
      '🔥',
      '✨',
      '🎉',
      '❤️',
      '💯',
      '🍀',
      '💰',
    ],
  },
  {
    id: 'faces',
    label: '표정',
    emojis: [
      '😀',
      '😁',
      '😆',
      '😅',
      '🤣',
      '😊',
      '🥰',
      '😎',
      '🤔',
      '😮',
      '😢',
      '😭',
      '😤',
      '🥳',
      '🤩',
      '😴',
    ],
  },
  {
    id: 'lotto',
    label: '로또·행운',
    emojis: [
      '🍀',
      '🎯',
      '🎰',
      '💰',
      '🏆',
      '✨',
      '🔥',
      '🎉',
      '🎊',
      '💎',
      '🌟',
      '🌈',
      '🧧',
      '🪙',
      '👑',
      '🤞',
    ],
  },
  {
    id: 'hands',
    label: '손·응원',
    emojis: [
      '👍',
      '👎',
      '👏',
      '🙏',
      '💪',
      '❤️',
      '🧡',
      '💛',
      '💚',
      '💙',
      '💜',
      '🙌',
      '🤝',
      '✌️',
      '🫡',
      '🫶',
    ],
  },
];

export interface BoardEmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose?: () => void;
  embedded?: boolean;
}

const BoardEmojiPicker: React.FC<BoardEmojiPickerProps> = ({
  onSelect,
  onClose,
  embedded = false,
}) => {
  const [activeTab, setActiveTab] = useState<string>(EMOJI_CATEGORIES[0].id);

  const currentCategory =
    EMOJI_CATEGORIES.find((cat) => cat.id === activeTab) ?? EMOJI_CATEGORIES[0];

  const handlePick = (emoji: string) => {
    onSelect(emoji);
    if (!embedded && onClose) {
      onClose();
    }
  };

  return (
    <div
      className={
        embedded
          ? 'w-full'
          : 'w-[304px] max-w-[calc(100vw-2rem)] rounded-2xl border border-glass-border-strong bg-modal p-3 shadow-xl'
      }
      role="dialog"
      aria-label="이모지 선택"
    >
      <div className="mb-2.5 flex items-center justify-between gap-1 border-b border-glass-border pb-2">
        <div className="flex flex-wrap items-center gap-1">
          {EMOJI_CATEGORIES.map((category) => {
            const isActive = category.id === currentCategory.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveTab(category.id)}
                className={`min-h-[34px] whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-primary-cyan/15 text-primary-cyan'
                    : 'text-muted hover:bg-surface-hover hover:text-main'
                }`}
              >
                {category.label}
              </button>
            );
          })}
        </div>
        {!embedded && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="이모지 창 닫기"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm text-muted hover:bg-surface-hover hover:text-main"
          >
            ✕
          </button>
        )}
      </div>

      <div className="grid grid-cols-6 gap-1 sm:grid-cols-6">
        {currentCategory.emojis.map((emoji) => (
          <button
            key={`${currentCategory.id}-${emoji}`}
            type="button"
            onClick={() => handlePick(emoji)}
            aria-label={`${emoji} 이모지 삽입`}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-xl transition-transform hover:bg-surface-hover active:scale-95"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
};

export default BoardEmojiPicker;
