import { useEffect } from 'react';

export const useDocumentTitle = (title) => {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} · Cricmind` : 'Cricmind';
    return () => {
      document.title = previous;
    };
  }, [title]);
};
