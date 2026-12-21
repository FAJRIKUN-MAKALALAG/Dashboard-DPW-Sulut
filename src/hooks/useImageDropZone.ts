import React, { useCallback, useRef, useState } from 'react';
import { extractDroppedImageFile } from '../utils/imageUtils';

/**
 * Hook ringan untuk menangani Drag & Drop gambar tanpa kedip saat kursor melewati elemen anak.
 */
export function useImageDropZone(onFileDropped: (file: File) => void) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dragDepthRef = useRef(0);

  const onDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    if (e.dataTransfer?.types?.includes('Files')) {
      setIsDraggingOver(true);
    }
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy';
    }
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingOver(false);
    }
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragDepthRef.current = 0;
      setIsDraggingOver(false);
      const imageFile = extractDroppedImageFile(e.dataTransfer);
      if (imageFile) {
        onFileDropped(imageFile);
      }
    },
    [onFileDropped]
  );

  return {
    isDraggingOver,
    dropZoneProps: {
      onDragEnter,
      onDragOver,
      onDragLeave,
      onDrop,
    },
  };
}
