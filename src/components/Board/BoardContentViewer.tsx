import React, { useMemo } from 'react';
import './boardEditorTokens.css';
import { sanitizeBoardHtml, wrapBoardTables } from './boardSanitizer';

export interface BoardContentViewerProps {
  content: string;
  contentFormat?: 'PLAIN' | 'HTML';
  isAiQuant?: boolean;
  renderLegacyContent: (text: string) => React.ReactNode;
}

const BoardContentViewer: React.FC<BoardContentViewerProps> = ({
  content,
  contentFormat,
  renderLegacyContent,
}) => {
  const isHtml = contentFormat === 'HTML';

  const safeHtml = useMemo(() => {
    if (!isHtml) return '';
    return wrapBoardTables(sanitizeBoardHtml(content));
  }, [content, isHtml]);

  if (!isHtml) {
    return <>{renderLegacyContent(content)}</>;
  }

  return (
    <div
      className="board-rich-content text-main text-base sm:text-[1.05rem] leading-[1.8] break-words"
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
};

export default BoardContentViewer;
