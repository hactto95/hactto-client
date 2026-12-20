import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import type { Editor } from '@tiptap/core';
import { Extension, Mark, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import {
  Table,
  TableRow,
  TableHeader,
  TableCell,
} from '@tiptap/extension-table';
import Placeholder from '@tiptap/extension-placeholder';
import './boardEditorTokens.css';
import BoardEmojiPicker from './BoardEmojiPicker';
import BoardLottoSlipModal from './BoardLottoSlipModal';
import BoardFormulaModal from './BoardFormulaModal';
import {
  FormulaCardNode,
  FormulaInlineNode,
  LottoSlipNode,
  RoiSummaryNode,
  type FormulaPayload,
  type LottoSlipPayload,
  type RoiSummaryPayload,
} from './boardWidgetNodes';
import type {
  BoardBgColor,
  BoardTextAlign,
  BoardTextColor,
  BoardTextSize,
} from './boardSanitizer';

export interface BoardRichEditorProps {
  value: string;
  onChange: (html: string) => void;
  onUploadImage: (file: File) => Promise<string | null>;
  placeholder?: string;
  disabled?: boolean;
}

interface ColorOption<T extends string> {
  value: T;
  label: string;
}

const TEXT_COLORS: ColorOption<BoardTextColor>[] = [
  { value: 'red', label: '빨강' },
  { value: 'orange', label: '주황' },
  { value: 'yellow', label: '노랑' },
  { value: 'green', label: '초록' },
  { value: 'blue', label: '파랑' },
  { value: 'purple', label: '보라' },
  { value: 'pink', label: '분홍' },
  { value: 'gray', label: '회색' },
];

const BG_COLORS: ColorOption<BoardBgColor>[] = [
  { value: 'yellow', label: '노랑 형광' },
  { value: 'green', label: '초록 형광' },
  { value: 'blue', label: '파랑 형광' },
  { value: 'purple', label: '보라 형광' },
  { value: 'red', label: '빨강 형광' },
  { value: 'gray', label: '회색 강조' },
];

const TEXT_SIZES: {
  value: BoardTextSize;
  label: string;
  sampleClass: string;
}[] = [
  { value: 'sm', label: '소', sampleClass: 'text-xs' },
  { value: 'md', label: '중 (기본)', sampleClass: 'text-sm' },
  { value: 'lg', label: '대', sampleClass: 'text-base font-semibold' },
  { value: 'xl', label: '특대', sampleClass: 'text-lg font-bold' },
];

const TEXT_ALIGNS: {
  value: BoardTextAlign;
  label: string;
  shortLabel: string;
}[] = [
  { value: 'left', label: '왼쪽 정렬', shortLabel: '좌' },
  { value: 'center', label: '가운데 정렬', shortLabel: '중' },
  { value: 'right', label: '오른쪽 정렬', shortLabel: '우' },
];

const VALID_COLORS = new Set<string>(TEXT_COLORS.map((c) => c.value));
const VALID_BGS = new Set<string>(BG_COLORS.map((c) => c.value));
const VALID_SIZES = new Set<string>(TEXT_SIZES.map((s) => s.value));
const VALID_ALIGNS = new Set<string>(TEXT_ALIGNS.map((a) => a.value));

/**
 * Custom TipTap Mark storing theme-adaptive data-color, data-bg, data-size
 * on <span> elements with ZERO inline `style` attributes.
 */
const BoardTextAttr = Mark.create({
  name: 'boardTextAttr',

  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (el: HTMLElement) => {
          const val = el.getAttribute('data-color');
          return val && VALID_COLORS.has(val) ? val : null;
        },
        renderHTML: (attrs: Record<string, unknown>) =>
          attrs.color ? { 'data-color': String(attrs.color) } : {},
      },
      bg: {
        default: null,
        parseHTML: (el: HTMLElement) => {
          const val = el.getAttribute('data-bg');
          return val && VALID_BGS.has(val) ? val : null;
        },
        renderHTML: (attrs: Record<string, unknown>) =>
          attrs.bg ? { 'data-bg': String(attrs.bg) } : {},
      },
      size: {
        default: null,
        parseHTML: (el: HTMLElement) => {
          const val = el.getAttribute('data-size');
          return val && VALID_SIZES.has(val) ? val : null;
        },
        renderHTML: (attrs: Record<string, unknown>) =>
          attrs.size ? { 'data-size': String(attrs.size) } : {},
      },
    };
  },

  parseHTML() {
    return [
      { tag: 'span[data-color]' },
      { tag: 'span[data-bg]' },
      { tag: 'span[data-size]' },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), 0];
  },
});

/**
 * Custom TipTap Extension adding data-align="left|center|right" to paragraphs & headings.
 */
const BoardAlign = Extension.create({
  name: 'boardAlign',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          align: {
            default: null,
            parseHTML: (el: HTMLElement) => {
              const val = el.getAttribute('data-align');
              return val && VALID_ALIGNS.has(val) ? val : null;
            },
            renderHTML: (attrs: Record<string, unknown>) =>
              attrs.align ? { 'data-align': String(attrs.align) } : {},
          },
        },
      },
    ];
  },
});

/**
 * Strips all inline `style="..."` attributes and `<style>` tags from pasted HTML
 * so external copy-paste (Naver/Word/websites) never breaks dark mode contrast.
 */
function stripPastedStyles(html: string): string {
  if (!html) return html;
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    doc.querySelectorAll('style, script').forEach((node) => node.remove());
    doc.querySelectorAll('*').forEach((el) => {
      el.removeAttribute('style');
      el.removeAttribute('class');
      if (el.tagName.toLowerCase() === 'img') {
        const src = el.getAttribute('src') ?? '';
        if (/^data:/i.test(src.trim())) {
          el.remove();
        }
      }
    });
    return doc.body.innerHTML;
  } catch {
    return html.replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, '');
  }
}

function applyBoardTextAttr(
  editor: Editor,
  patch: Partial<{
    color: BoardTextColor | null;
    bg: BoardBgColor | null;
    size: BoardTextSize | null;
  }>,
) {
  const current = editor.getAttributes('boardTextAttr') as {
    color?: BoardTextColor | null;
    bg?: BoardBgColor | null;
    size?: BoardTextSize | null;
  };
  const next = {
    color: 'color' in patch ? patch.color : (current.color ?? null),
    bg: 'bg' in patch ? patch.bg : (current.bg ?? null),
    size: 'size' in patch ? patch.size : (current.size ?? null),
  };

  if (!next.color && !next.bg && !next.size) {
    editor.chain().focus().unsetMark('boardTextAttr').run();
  } else {
    editor.chain().focus().setMark('boardTextAttr', next).run();
  }
}

function applyBoardAlign(editor: Editor, align: BoardTextAlign) {
  editor
    .chain()
    .focus()
    .command(({ tr, state }) => {
      const { from, to } = state.selection;
      const nextVal = align === 'left' ? null : align;
      state.doc.nodesBetween(from, to, (node, pos) => {
        if (node.type.name === 'paragraph' || node.type.name === 'heading') {
          tr.setNodeMarkup(pos, undefined, {
            ...node.attrs,
            align: nextVal,
          });
        }
      });
      return true;
    })
    .run();
}

function normalizeLinkUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return null; // Reject javascript:, data:, etc.
  return `https://${trimmed}`;
}

function LottoSlipIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8" cy="10" r="1.4" />
      <circle cx="12" cy="10" r="1.4" />
      <circle cx="16" cy="10" r="1.4" />
      <circle cx="8" cy="14.5" r="1.4" />
      <circle cx="12" cy="14.5" r="1.4" />
      <circle cx="16" cy="14.5" r="1.4" />
    </svg>
  );
}

function FormulaFxIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 4.5A2.5 2.5 0 0 0 6.5 7v11" />
      <path d="M4 11h5" />
      <path d="M13 11l6 7" />
      <path d="M19 11l-6 7" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}

function SmileIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2" />
      <line x1="9" y1="9" x2="9.01" y2="9" />
      <line x1="15" y1="9" x2="15.01" y2="9" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

type ActivePopover = 'size' | 'color' | 'bg' | 'emoji' | 'link' | null;

const BoardRichEditor: React.FC<BoardRichEditorProps> = ({
  value,
  onChange,
  onUploadImage,
  placeholder = '내용을 입력해 주세요. 사진 붙여넣기·드래그, 표, 강조 서식을 자유롭게 사용할 수 있어요.',
  disabled = false,
}) => {
  const [showMoreDesktop, setShowMoreDesktop] = useState(false);
  const [showMobileSheet, setShowMobileSheet] = useState(false);
  const [activePopover, setActivePopover] = useState<ActivePopover>(null);
  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [lottoModalState, setLottoModalState] = useState<{
    open: boolean;
    editPos?: number;
    initial?: LottoSlipPayload | null;
  }>({ open: false });
  const [formulaModalState, setFormulaModalState] = useState<{
    open: boolean;
    editPos?: number;
    initialTab?: 'math' | 'roi';
    initialFormula?: FormulaPayload | null;
    initialRoi?: RoiSummaryPayload | null;
  }>({ open: false });
  const [, setSelectionTick] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const onUploadImageRef = useRef(onUploadImage);
  const onChangeRef = useRef(onChange);
  const editorInstanceRef = useRef<Editor | null>(null);

  useEffect(() => {
    onUploadImageRef.current = onUploadImage;
  }, [onUploadImage]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const handleImageFileUpload = useCallback(async (file: File) => {
    const ed = editorInstanceRef.current;
    if (!ed || ed.isDestroyed || !file.type.startsWith('image/')) return;
    setUploadingImage(true);
    try {
      const uploadedUrl = await onUploadImageRef.current(file);
      if (
        uploadedUrl &&
        editorInstanceRef.current &&
        !editorInstanceRef.current.isDestroyed
      ) {
        editorInstanceRef.current
          .chain()
          .focus()
          .setImage({ src: uploadedUrl, alt: file.name || '첨부 이미지' })
          .run();
      }
    } finally {
      setUploadingImage(false);
    }
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    content: value || '',
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        underline: {},
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
          protocols: ['http', 'https'],
          HTMLAttributes: {
            rel: 'noopener noreferrer',
            target: '_blank',
          },
        },
      }),
      BoardTextAttr,
      BoardAlign,
      Image.configure({
        inline: false,
        allowBase64: false,
      }),
      Table.configure({
        resizable: false,
      }),
      TableRow,
      TableHeader,
      TableCell,
      LottoSlipNode,
      FormulaInlineNode,
      FormulaCardNode,
      RoiSummaryNode,
      Placeholder.configure({
        placeholder,
      }),
    ],
    editorProps: {
      attributes: {
        class:
          'board-rich-content min-h-[240px] sm:min-h-[300px] px-4 py-3.5 text-base sm:text-[1.05rem] text-main focus:outline-none',
      },
      handleClickOn: (_view, _pos, node, nodePos) => {
        if (node.type.name === 'lottoSlip') {
          setLottoModalState({
            open: true,
            editPos: nodePos,
            initial: (node.attrs.payload as LottoSlipPayload | null) ?? null,
          });
          return true;
        }
        if (
          node.type.name === 'formulaInline' ||
          node.type.name === 'formulaCard'
        ) {
          setFormulaModalState({
            open: true,
            editPos: nodePos,
            initialTab: 'math',
            initialFormula:
              (node.attrs.payload as FormulaPayload | null) ?? null,
            initialRoi: null,
          });
          return true;
        }
        if (node.type.name === 'roiSummary') {
          setFormulaModalState({
            open: true,
            editPos: nodePos,
            initialTab: 'roi',
            initialFormula: null,
            initialRoi:
              (node.attrs.payload as RoiSummaryPayload | null) ?? null,
          });
          return true;
        }
        return false;
      },
      transformPastedHTML: stripPastedStyles,
      handlePaste: (_view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        const imageFiles: File[] = [];
        for (let i = 0; i < items.length; i += 1) {
          const item = items[i];
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) imageFiles.push(file);
          }
        }
        if (imageFiles.length === 0) return false;
        event.preventDefault();
        void (async () => {
          for (const file of imageFiles) {
            await handleImageFileUpload(file);
          }
        })();
        return true;
      },
      handleDrop: (_view, event, _slice, moved) => {
        if (moved) return false;
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0) return false;
        const imageFiles = Array.from(files).filter((f) =>
          f.type.startsWith('image/'),
        );
        if (imageFiles.length === 0) return false;
        event.preventDefault();
        void (async () => {
          for (const file of imageFiles) {
            await handleImageFileUpload(file);
          }
        })();
        return true;
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (ed.isDestroyed || !ed.schema) return;
      onChangeRef.current(ed.getHTML());
    },
    onSelectionUpdate: () => {
      setSelectionTick((t) => t + 1);
    },
    onTransaction: () => {
      setSelectionTick((t) => t + 1);
    },
  });

  useEffect(() => {
    editorInstanceRef.current = editor ?? null;
  }, [editor]);

  // Sync external value changes (e.g., resetting form or opening edit mode)
  useEffect(() => {
    if (!editor || editor.isDestroyed || !editor.schema) return;
    const currentHtml = editor.getHTML();
    const normalizedIncoming = value || '';
    if (normalizedIncoming !== currentHtml) {
      editor.commands.setContent(normalizedIncoming, { emitUpdate: false });
    }
  }, [editor, value]);

  // Sync disabled state
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  // Close desktop popovers on outside click
  useEffect(() => {
    if (!activePopover) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        toolbarRef.current &&
        !toolbarRef.current.contains(e.target as Node)
      ) {
        setActivePopover(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [activePopover]);

  const handleFileInputChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      await handleImageFileUpload(file);
    }
    e.target.value = '';
  };

  const openLinkPopover = () => {
    if (!editor) return;
    const currentHref =
      (editor.getAttributes('link').href as string | undefined) ?? '';
    setLinkInput(currentHref);
    setLinkError('');
    setActivePopover((prev) => (prev === 'link' ? null : 'link'));
  };

  const handleApplyLink = (closeSheet = false) => {
    if (!editor) return;
    const normalized = normalizeLinkUrl(linkInput);
    if (!normalized) {
      setLinkError('올바른 웹 주소(https://...)를 입력해 주세요.');
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({ href: normalized })
      .run();
    setLinkError('');
    setActivePopover(null);
    if (closeSheet) setShowMobileSheet(false);
  };

  const handleUnsetLink = (closeSheet = false) => {
    if (!editor) return;
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkInput('');
    setLinkError('');
    setActivePopover(null);
    if (closeSheet) setShowMobileSheet(false);
  };

  const replaceOrInsertNode = (
    nodeType: 'lottoSlip' | 'formulaInline' | 'formulaCard' | 'roiSummary',
    payload: LottoSlipPayload | FormulaPayload | RoiSummaryPayload,
    editPos?: number,
  ) => {
    if (!editor) return;
    if (typeof editPos === 'number') {
      editor
        .chain()
        .focus()
        .command(({ tr, state }) => {
          const existing = state.doc.nodeAt(editPos);
          if (!existing) return false;
          const schemaNode = state.schema.nodes[nodeType]?.create({ payload });
          if (!schemaNode) return false;
          tr.replaceWith(editPos, editPos + existing.nodeSize, schemaNode);
          return true;
        })
        .run();
      return;
    }
    editor
      .chain()
      .focus()
      .insertContent({ type: nodeType, attrs: { payload } })
      .run();
  };

  const deleteNodeAtPos = (editPos?: number) => {
    if (!editor || typeof editPos !== 'number') return;
    editor
      .chain()
      .focus()
      .command(({ tr, state }) => {
        const existing = state.doc.nodeAt(editPos);
        if (!existing) return false;
        tr.delete(editPos, editPos + existing.nodeSize);
        return true;
      })
      .run();
  };

  if (!editor || editor.isDestroyed || !editor.schema) {
    return (
      <div className="min-h-[300px] rounded-2xl border border-glass-border bg-input/50 p-4 text-sm text-muted">
        에디터를 준비하는 중...
      </div>
    );
  }

  const textAttrs = editor.getAttributes('boardTextAttr') as {
    color?: BoardTextColor | null;
    bg?: BoardBgColor | null;
    size?: BoardTextSize | null;
  };
  const currentSize: BoardTextSize = textAttrs.size ?? 'md';
  const currentSizeLabel =
    TEXT_SIZES.find((s) => s.value === currentSize)?.label.split(' ')[0] ??
    '중';

  const currentAlign: BoardTextAlign =
    ((editor.getAttributes('paragraph').align ??
      editor.getAttributes('heading').align) as BoardTextAlign | null) ??
    'left';

  const isInTable = editor.isActive('table');
  const isLinkActive = editor.isActive('link');

  const btnBase =
    'inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
  const btnIdle =
    'bg-transparent border-transparent text-main hover:bg-surface-hover hover:border-glass-border';
  const btnActive =
    'bg-primary-cyan/15 border-primary-cyan/40 text-primary-cyan';

  const togglePopover = (name: ActivePopover) => {
    setActivePopover((prev) => (prev === name ? null : name));
  };

  return (
    <div
      className={`rounded-2xl border border-glass-border-strong bg-card transition-colors focus-within:border-primary-cyan/60 ${
        disabled ? 'pointer-events-none opacity-60' : ''
      }`}
    >
      {/* Hidden image file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* ==================== TOOLBAR CONTAINER ==================== */}
      <div
        ref={toolbarRef}
        onMouseDown={(e) => {
          const tag = (e.target as HTMLElement).tagName;
          if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
            e.preventDefault();
          }
        }}
        className="relative border-b border-glass-border bg-surface/70 rounded-t-2xl"
      >
        {/* ---------- DESKTOP TOOLBAR (>= sm) ---------- */}
        <div className="hidden sm:block px-2.5 py-2">
          {/* Primary Row */}
          <div className="flex flex-wrap items-center gap-1">
            {/* Font Size */}
            <div className="relative">
              <button
                type="button"
                onClick={() => togglePopover('size')}
                title="글자 크기"
                aria-label="글자 크기 선택"
                className={`${btnBase} ${activePopover === 'size' || currentSize !== 'md' ? btnActive : btnIdle}`}
              >
                <span>크기</span>
                <span className="text-xs opacity-80">({currentSizeLabel})</span>
              </button>
              {activePopover === 'size' && (
                <div className="absolute left-0 top-full z-40 mt-1.5 w-36 rounded-xl border border-glass-border-strong bg-modal p-1.5 shadow-xl">
                  {TEXT_SIZES.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        applyBoardTextAttr(editor, {
                          size: item.value === 'md' ? null : item.value,
                        });
                        setActivePopover(null);
                      }}
                      className={`flex w-full min-h-[38px] items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                        currentSize === item.value
                          ? 'bg-primary-cyan/15 text-primary-cyan'
                          : 'text-main hover:bg-surface-hover'
                      }`}
                    >
                      <span className={item.sampleClass}>{item.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <span
              className="mx-0.5 h-5 w-px bg-glass-border-strong"
              aria-hidden="true"
            />

            {/* Bold / Italic / Underline / Strike */}
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBold().run()}
              title="굵게 (Ctrl+B)"
              aria-label="굵게"
              className={`${btnBase} ${editor.isActive('bold') ? btnActive : btnIdle}`}
            >
              <span className="font-extrabold">B</span>
              <span className="text-xs">굵게</span>
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              title="기울임 (Ctrl+I)"
              aria-label="기울임"
              className={`${btnBase} ${editor.isActive('italic') ? btnActive : btnIdle}`}
            >
              <span className="italic font-serif">I</span>
              <span className="text-xs">기울임</span>
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              title="밑줄 (Ctrl+U)"
              aria-label="밑줄"
              className={`${btnBase} ${editor.isActive('underline') ? btnActive : btnIdle}`}
            >
              <span className="underline">U</span>
              <span className="text-xs">밑줄</span>
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleStrike().run()}
              title="취소선"
              aria-label="취소선"
              className={`${btnBase} ${editor.isActive('strike') ? btnActive : btnIdle}`}
            >
              <span className="line-through">S</span>
              <span className="text-xs">취소선</span>
            </button>

            <span
              className="mx-0.5 h-5 w-px bg-glass-border-strong"
              aria-hidden="true"
            />

            {/* Text Color */}
            <div className="relative">
              <button
                type="button"
                onClick={() => togglePopover('color')}
                title="글자색"
                aria-label="글자색 선택"
                className={`${btnBase} ${activePopover === 'color' || textAttrs.color ? btnActive : btnIdle}`}
              >
                <span>글자색</span>
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full border border-glass-border-strong ${
                    textAttrs.color ? 'board-swatch-color' : 'bg-main'
                  }`}
                  data-swatch={textAttrs.color ?? undefined}
                />
              </button>
              {activePopover === 'color' && (
                <div className="absolute left-0 top-full z-40 mt-1.5 w-60 rounded-xl border border-glass-border-strong bg-modal p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted">
                    <span>글자색 (다크모드 자동 최적화)</span>
                    <button
                      type="button"
                      onClick={() => {
                        applyBoardTextAttr(editor, { color: null });
                        setActivePopover(null);
                      }}
                      className="rounded-md px-1.5 py-0.5 text-primary-cyan hover:bg-surface-hover"
                    >
                      기본색
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {TEXT_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => {
                          applyBoardTextAttr(editor, { color: c.value });
                          setActivePopover(null);
                        }}
                        title={c.label}
                        className={`flex min-h-[38px] flex-col items-center justify-center gap-1 rounded-lg border p-1.5 text-[11px] font-medium transition-colors ${
                          textAttrs.color === c.value
                            ? 'border-primary-cyan bg-primary-cyan/10 text-primary-cyan'
                            : 'border-glass-border text-main hover:bg-surface-hover'
                        }`}
                      >
                        <span
                          className="board-swatch-color h-4 w-4 rounded-full border border-black/10"
                          data-swatch={c.value}
                        />
                        <span>{c.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Background Highlight Color */}
            <div className="relative">
              <button
                type="button"
                onClick={() => togglePopover('bg')}
                title="배경 강조색"
                aria-label="배경색 선택"
                className={`${btnBase} ${activePopover === 'bg' || textAttrs.bg ? btnActive : btnIdle}`}
              >
                <span>배경색</span>
                <span
                  className={`inline-block h-3.5 w-3.5 rounded border border-glass-border-strong ${
                    textAttrs.bg ? 'board-swatch-bg' : 'bg-transparent'
                  }`}
                  data-swatch={textAttrs.bg ?? undefined}
                />
              </button>
              {activePopover === 'bg' && (
                <div className="absolute left-0 top-full z-40 mt-1.5 w-60 rounded-xl border border-glass-border-strong bg-modal p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted">
                    <span>배경 강조색</span>
                    <button
                      type="button"
                      onClick={() => {
                        applyBoardTextAttr(editor, { bg: null });
                        setActivePopover(null);
                      }}
                      className="rounded-md px-1.5 py-0.5 text-primary-cyan hover:bg-surface-hover"
                    >
                      없음
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {BG_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => {
                          applyBoardTextAttr(editor, { bg: c.value });
                          setActivePopover(null);
                        }}
                        className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium transition-colors ${
                          textAttrs.bg === c.value
                            ? 'border-primary-cyan bg-primary-cyan/10 text-primary-cyan'
                            : 'border-glass-border text-main hover:bg-surface-hover'
                        }`}
                      >
                        <span
                          className="board-swatch-bg h-4 w-4 shrink-0 rounded border border-black/10"
                          data-swatch={c.value}
                        />
                        <span>{c.label.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <span
              className="mx-0.5 h-5 w-px bg-glass-border-strong"
              aria-hidden="true"
            />

            {/* Alignment */}
            <div className="inline-flex items-center gap-0.5">
              {TEXT_ALIGNS.map((al) => (
                <button
                  key={al.value}
                  type="button"
                  onClick={() => applyBoardAlign(editor, al.value)}
                  title={al.label}
                  aria-label={al.label}
                  className={`${btnBase} px-2 ${currentAlign === al.value ? btnActive : btnIdle}`}
                >
                  <span className="text-xs">{al.shortLabel}정렬</span>
                </button>
              ))}
            </div>

            <span
              className="mx-0.5 h-5 w-px bg-glass-border-strong"
              aria-hidden="true"
            />

            {/* Image Upload */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingImage}
              title="사진 첨부"
              aria-label="사진 첨부"
              className={`${btnBase} ${btnIdle}`}
            >
              <ImageIcon />
              <span className="text-xs">
                {uploadingImage ? '업로드 중...' : '사진'}
              </span>
            </button>

            {/* Emoji Picker */}
            <div className="relative">
              <button
                type="button"
                onClick={() => togglePopover('emoji')}
                title="이모지 삽입"
                aria-label="이모지 삽입"
                className={`${btnBase} ${activePopover === 'emoji' ? btnActive : btnIdle}`}
              >
                <SmileIcon />
                <span className="text-xs">이모지</span>
              </button>
              {activePopover === 'emoji' && (
                <div className="absolute right-0 top-full z-40 mt-1.5">
                  <BoardEmojiPicker
                    onSelect={(emoji) => {
                      editor.chain().focus().insertContent(emoji).run();
                    }}
                    onClose={() => setActivePopover(null)}
                  />
                </div>
              )}
            </div>

            <span
              className="mx-0.5 h-5 w-px bg-glass-border-strong"
              aria-hidden="true"
            />

            {/* Lotto Slip Widget */}
            <button
              type="button"
              onClick={() => {
                setActivePopover(null);
                setLottoModalState({ open: true, initial: null });
              }}
              title="로또 용지 번호 첨부"
              aria-label="로또 용지 번호 첨부"
              className={`${btnBase} ${btnIdle}`}
            >
              <LottoSlipIcon />
              <span className="text-xs">로또 용지</span>
            </button>

            {/* Formula / ROI Calculator Widget */}
            <button
              type="button"
              onClick={() => {
                setActivePopover(null);
                setFormulaModalState({
                  open: true,
                  initialTab: 'roi',
                  initialFormula: null,
                  initialRoi: null,
                });
              }}
              title="함수 · 수익률 계산기 (fx)"
              aria-label="함수 및 수익률 계산기"
              className={`${btnBase} ${btnIdle}`}
            >
              <FormulaFxIcon />
              <span className="text-xs">함수·ROI</span>
            </button>

            {/* Expand More Formatting */}
            <button
              type="button"
              onClick={() => setShowMoreDesktop((prev) => !prev)}
              aria-expanded={showMoreDesktop}
              className={`${btnBase} ml-auto ${showMoreDesktop ? btnActive : 'border-glass-border bg-card text-main hover:bg-surface-hover'}`}
            >
              <span className="text-xs">서식 더보기</span>
              <span className="text-[11px]">{showMoreDesktop ? '▲' : '▼'}</span>
            </button>
          </div>

          {/* Expandable Secondary Row */}
          {showMoreDesktop && (
            <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-glass-border pt-2">
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                title="글머리 목록"
                className={`${btnBase} ${editor.isActive('bulletList') ? btnActive : btnIdle}`}
              >
                <span className="text-xs">• 글머리목록</span>
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                title="번호 목록"
                className={`${btnBase} ${editor.isActive('orderedList') ? btnActive : btnIdle}`}
              >
                <span className="text-xs">1. 번호목록</span>
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                title="인용구"
                className={`${btnBase} ${editor.isActive('blockquote') ? btnActive : btnIdle}`}
              >
                <span className="text-xs">❝ 인용구</span>
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().setHorizontalRule().run()}
                title="구분선 삽입"
                className={`${btnBase} ${btnIdle}`}
              >
                <span className="text-xs">― 구분선</span>
              </button>

              <span
                className="mx-0.5 h-5 w-px bg-glass-border-strong"
                aria-hidden="true"
              />

              {/* Table Insert & Edit Controls */}
              <button
                type="button"
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                    .run()
                }
                title="3×3 표 삽입"
                className={`${btnBase} ${isInTable ? btnActive : btnIdle}`}
              >
                <span className="text-xs">▦ 표 삽입 (3×3)</span>
              </button>

              {isInTable && (
                <>
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().addRowAfter().run()}
                    className={`${btnBase} ${btnIdle}`}
                  >
                    <span className="text-xs">+행</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().deleteRow().run()}
                    className={`${btnBase} ${btnIdle}`}
                  >
                    <span className="text-xs">-행</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      editor.chain().focus().addColumnAfter().run()
                    }
                    className={`${btnBase} ${btnIdle}`}
                  >
                    <span className="text-xs">+열</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().deleteColumn().run()}
                    className={`${btnBase} ${btnIdle}`}
                  >
                    <span className="text-xs">-열</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().deleteTable().run()}
                    className={`${btnBase} text-error hover:bg-error/10 border-transparent`}
                  >
                    <span className="text-xs">표 삭제</span>
                  </button>
                </>
              )}

              <span
                className="mx-0.5 h-5 w-px bg-glass-border-strong"
                aria-hidden="true"
              />

              {/* Link */}
              <div className="relative">
                <button
                  type="button"
                  onClick={openLinkPopover}
                  title="링크 삽입/수정"
                  className={`${btnBase} ${activePopover === 'link' || isLinkActive ? btnActive : btnIdle}`}
                >
                  <LinkIcon />
                  <span className="text-xs">링크</span>
                </button>
                {activePopover === 'link' && (
                  <div className="absolute left-0 top-full z-40 mt-1.5 w-72 rounded-xl border border-glass-border-strong bg-modal p-3 shadow-xl">
                    <label className="mb-1.5 block text-xs font-semibold text-muted">
                      링크 주소 (URL)
                    </label>
                    <input
                      type="url"
                      value={linkInput}
                      onChange={(e) => {
                        setLinkInput(e.target.value);
                        setLinkError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyLink(false);
                        }
                      }}
                      placeholder="https://example.com"
                      className="input-glow mb-2 py-2 text-sm"
                      autoFocus
                    />
                    {linkError && (
                      <p className="mb-2 text-xs font-medium text-error">
                        {linkError}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-1.5">
                      {isLinkActive && (
                        <button
                          type="button"
                          onClick={() => handleUnsetLink(false)}
                          className="min-h-[34px] rounded-lg px-2.5 text-xs font-semibold text-error hover:bg-error/10"
                        >
                          링크 해제
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setActivePopover(null)}
                        className="min-h-[34px] rounded-lg px-2.5 text-xs font-semibold text-muted hover:bg-surface-hover"
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyLink(false)}
                        className="min-h-[34px] rounded-lg bg-primary-cyan px-3 text-xs font-semibold text-white hover:brightness-105"
                      >
                        적용
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <span
                className="mx-0.5 h-5 w-px bg-glass-border-strong"
                aria-hidden="true"
              />

              {/* Undo / Redo */}
              <button
                type="button"
                onClick={() => editor.chain().focus().undo().run()}
                disabled={!editor.can().undo()}
                title="실행 취소 (Ctrl+Z)"
                className={`${btnBase} ${btnIdle}`}
              >
                <span className="text-xs">↩ 실행취소</span>
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().redo().run()}
                disabled={!editor.can().redo()}
                title="다시 실행 (Ctrl+Y)"
                className={`${btnBase} ${btnIdle}`}
              >
                <span className="text-xs">↪ 다시실행</span>
              </button>
            </div>
          )}
        </div>

        {/* ---------- MOBILE TOOLBAR (< sm, 360px-430px) ---------- */}
        <div className="flex sm:hidden items-center gap-1 overflow-x-auto flex-nowrap px-2 py-1.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            aria-label="굵게"
            className={`${btnBase} px-2.5 ${editor.isActive('bold') ? btnActive : btnIdle}`}
          >
            <span className="font-extrabold">B</span>
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            aria-label="기울임"
            className={`${btnBase} px-2.5 ${editor.isActive('italic') ? btnActive : btnIdle}`}
          >
            <span className="italic font-serif">I</span>
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            aria-label="밑줄"
            className={`${btnBase} px-2.5 ${editor.isActive('underline') ? btnActive : btnIdle}`}
          >
            <span className="underline">U</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingImage}
            aria-label="사진 첨부"
            className={`${btnBase} px-2.5 ${btnIdle}`}
          >
            <ImageIcon />
            <span className="text-xs">
              {uploadingImage ? '업로드' : '사진'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setLottoModalState({ open: true, initial: null })}
            aria-label="로또 용지 첨부"
            className={`${btnBase} px-2.5 ${btnIdle}`}
          >
            <LottoSlipIcon />
            <span className="text-xs">용지</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setFormulaModalState({
                open: true,
                initialTab: 'roi',
                initialFormula: null,
                initialRoi: null,
              })
            }
            aria-label="함수 및 수익률 계산기"
            className={`${btnBase} px-2.5 ${btnIdle}`}
          >
            <FormulaFxIcon />
            <span className="text-xs">fx</span>
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            aria-label="실행취소"
            className={`${btnBase} px-2 ${btnIdle}`}
          >
            <span>↩</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setLinkInput(
                (editor.getAttributes('link').href as string | undefined) ?? '',
              );
              setLinkError('');
              setShowMobileSheet(true);
            }}
            className={`${btnBase} ml-auto border-primary-cyan/40 bg-primary-cyan/10 text-primary-cyan px-3`}
          >
            <span className="text-xs">서식 더보기</span>
          </button>
        </div>
      </div>

      {/* ==================== EDITOR CONTENT AREA ==================== */}
      <EditorContent editor={editor} />

      {/* ==================== MOBILE BOTTOM SHEET MODAL (< sm) ==================== */}
      {showMobileSheet && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:hidden"
          onClick={() => setShowMobileSheet(false)}
          role="dialog"
          aria-modal="true"
          aria-label="서식 더보기"
        >
          <div
            className="max-h-[82vh] w-full overflow-y-auto rounded-t-2xl border-t border-glass-border-strong bg-modal p-4 pb-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-glass-border pb-2.5">
              <h3 className="text-base font-bold text-main">
                서식 · 삽입 도구
              </h3>
              <button
                type="button"
                onClick={() => setShowMobileSheet(false)}
                className="min-h-[36px] rounded-xl bg-surface px-3 text-sm font-semibold text-main"
              >
                닫기
              </button>
            </div>

            <div className="space-y-4">
              {/* Size */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-muted">
                  글자 크기
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {TEXT_SIZES.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        applyBoardTextAttr(editor, {
                          size: item.value === 'md' ? null : item.value,
                        });
                        setShowMobileSheet(false);
                      }}
                      className={`min-h-[40px] rounded-xl border text-sm font-semibold ${
                        currentSize === item.value
                          ? btnActive
                          : 'border-glass-border bg-surface text-main'
                      }`}
                    >
                      {item.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Text Style & Align */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-muted">
                  강조 및 정렬
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                    className={`${btnBase} border-glass-border ${editor.isActive('strike') ? btnActive : 'bg-surface text-main'}`}
                  >
                    <span className="line-through">취소선</span>
                  </button>
                  {TEXT_ALIGNS.map((al) => (
                    <button
                      key={al.value}
                      type="button"
                      onClick={() => {
                        applyBoardAlign(editor, al.value);
                        setShowMobileSheet(false);
                      }}
                      className={`${btnBase} border-glass-border ${currentAlign === al.value ? btnActive : 'bg-surface text-main'}`}
                    >
                      <span className="text-xs">{al.label}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().redo().run()}
                    disabled={!editor.can().redo()}
                    className={`${btnBase} border-glass-border bg-surface text-main`}
                  >
                    <span className="text-xs">↪ 다시실행</span>
                  </button>
                </div>
              </div>

              {/* Text Color */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-xs font-semibold text-muted">글자색</p>
                  <button
                    type="button"
                    onClick={() => {
                      applyBoardTextAttr(editor, { color: null });
                      setShowMobileSheet(false);
                    }}
                    className="text-xs font-semibold text-primary-cyan"
                  >
                    기본색 복원
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => {
                        applyBoardTextAttr(editor, { color: c.value });
                        setShowMobileSheet(false);
                      }}
                      className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold ${
                        textAttrs.color === c.value
                          ? btnActive
                          : 'border-glass-border bg-surface text-main'
                      }`}
                    >
                      <span
                        className="board-swatch-color h-3.5 w-3.5 rounded-full border border-black/10"
                        data-swatch={c.value}
                      />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Highlight */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-xs font-semibold text-muted">
                    배경 강조색
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      applyBoardTextAttr(editor, { bg: null });
                      setShowMobileSheet(false);
                    }}
                    className="text-xs font-semibold text-primary-cyan"
                  >
                    강조 해제
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {BG_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => {
                        applyBoardTextAttr(editor, { bg: c.value });
                        setShowMobileSheet(false);
                      }}
                      className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold ${
                        textAttrs.bg === c.value
                          ? btnActive
                          : 'border-glass-border bg-surface text-main'
                      }`}
                    >
                      <span
                        className="board-swatch-bg h-3.5 w-3.5 rounded border border-black/10"
                        data-swatch={c.value}
                      />
                      <span>{c.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Lists, Quote, Divider, Table */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-muted">
                  목록 · 인용 · 표
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      editor.chain().focus().toggleBulletList().run();
                      setShowMobileSheet(false);
                    }}
                    className={`${btnBase} border-glass-border ${editor.isActive('bulletList') ? btnActive : 'bg-surface text-main'}`}
                  >
                    <span className="text-xs">• 글머리목록</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      editor.chain().focus().toggleOrderedList().run();
                      setShowMobileSheet(false);
                    }}
                    className={`${btnBase} border-glass-border ${editor.isActive('orderedList') ? btnActive : 'bg-surface text-main'}`}
                  >
                    <span className="text-xs">1. 번호목록</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      editor.chain().focus().toggleBlockquote().run();
                      setShowMobileSheet(false);
                    }}
                    className={`${btnBase} border-glass-border ${editor.isActive('blockquote') ? btnActive : 'bg-surface text-main'}`}
                  >
                    <span className="text-xs">❝ 인용구</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      editor.chain().focus().setHorizontalRule().run();
                      setShowMobileSheet(false);
                    }}
                    className={`${btnBase} border-glass-border bg-surface text-main`}
                  >
                    <span className="text-xs">― 구분선</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      editor
                        .chain()
                        .focus()
                        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                        .run();
                      setShowMobileSheet(false);
                    }}
                    className={`${btnBase} border-glass-border ${isInTable ? btnActive : 'bg-surface text-main'}`}
                  >
                    <span className="text-xs">▦ 표 삽입 (3×3)</span>
                  </button>
                </div>

                {isInTable && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => editor.chain().focus().addRowAfter().run()}
                      className={`${btnBase} border-glass-border bg-surface text-main`}
                    >
                      <span className="text-xs">+행 추가</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => editor.chain().focus().deleteRow().run()}
                      className={`${btnBase} border-glass-border bg-surface text-main`}
                    >
                      <span className="text-xs">-행 삭제</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        editor.chain().focus().addColumnAfter().run()
                      }
                      className={`${btnBase} border-glass-border bg-surface text-main`}
                    >
                      <span className="text-xs">+열 추가</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        editor.chain().focus().deleteColumn().run()
                      }
                      className={`${btnBase} border-glass-border bg-surface text-main`}
                    >
                      <span className="text-xs">-열 삭제</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        editor.chain().focus().deleteTable().run();
                        setShowMobileSheet(false);
                      }}
                      className={`${btnBase} border-error/30 bg-error/10 text-error`}
                    >
                      <span className="text-xs">표 삭제</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Link Input */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-muted">
                  링크 삽입
                </p>
                <div className="flex items-center gap-1.5">
                  <input
                    type="url"
                    value={linkInput}
                    onChange={(e) => {
                      setLinkInput(e.target.value);
                      setLinkError('');
                    }}
                    placeholder="https://example.com"
                    className="input-glow min-w-0 flex-1 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyLink(true)}
                    className="min-h-[40px] shrink-0 rounded-xl bg-primary-cyan px-3.5 text-xs font-semibold text-white"
                  >
                    적용
                  </button>
                  {isLinkActive && (
                    <button
                      type="button"
                      onClick={() => handleUnsetLink(true)}
                      className="min-h-[40px] shrink-0 rounded-xl bg-error/10 px-3 text-xs font-semibold text-error"
                    >
                      해제
                    </button>
                  )}
                </div>
                {linkError && (
                  <p className="mt-1 text-xs font-medium text-error">
                    {linkError}
                  </p>
                )}
              </div>

              {/* Emoji Picker */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-muted">
                  이모지
                </p>
                <BoardEmojiPicker
                  embedded
                  onSelect={(emoji) => {
                    editor.chain().focus().insertContent(emoji).run();
                    setShowMobileSheet(false);
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== LOTTO SLIP MODAL ==================== */}
      {lottoModalState.open && (
        <BoardLottoSlipModal
          initialPayload={lottoModalState.initial}
          onSubmit={(payload) => {
            replaceOrInsertNode('lottoSlip', payload, lottoModalState.editPos);
            setLottoModalState({ open: false });
          }}
          onDelete={
            typeof lottoModalState.editPos === 'number'
              ? () => {
                  deleteNodeAtPos(lottoModalState.editPos);
                  setLottoModalState({ open: false });
                }
              : undefined
          }
          onClose={() => setLottoModalState({ open: false })}
        />
      )}

      {/* ==================== FORMULA / ROI MODAL ==================== */}
      {formulaModalState.open && (
        <BoardFormulaModal
          initialTab={formulaModalState.initialTab}
          initialFormula={formulaModalState.initialFormula}
          initialRoi={formulaModalState.initialRoi}
          onSubmitFormula={(payload) => {
            replaceOrInsertNode(
              payload.display === 'inline' ? 'formulaInline' : 'formulaCard',
              payload,
              formulaModalState.editPos,
            );
            setFormulaModalState({ open: false });
          }}
          onSubmitRoi={(payload) => {
            replaceOrInsertNode(
              'roiSummary',
              payload,
              formulaModalState.editPos,
            );
            setFormulaModalState({ open: false });
          }}
          onDelete={
            typeof formulaModalState.editPos === 'number'
              ? () => {
                  deleteNodeAtPos(formulaModalState.editPos);
                  setFormulaModalState({ open: false });
                }
              : undefined
          }
          onClose={() => setFormulaModalState({ open: false })}
        />
      )}
    </div>
  );
};

export default BoardRichEditor;
