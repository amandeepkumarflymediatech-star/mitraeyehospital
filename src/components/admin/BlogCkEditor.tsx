'use client';

import { useEffect, useRef } from 'react';
import 'ckeditor5/ckeditor5.css';

interface BlogCkEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}

export default function BlogCkEditor({
  value,
  onChange,
  placeholder = 'Write your medical article content here...',
  minHeight = 240,
}: BlogCkEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<any>(null);
  const onChangeRef = useRef(onChange);
  const latestValueRef = useRef(value);
  const isInternalChangeRef = useRef(false);

  onChangeRef.current = onChange;
  latestValueRef.current = value;

  useEffect(() => {
    let destroyed = false;

    async function mountEditor() {
      if (!hostRef.current) return;
      const ck = await import('ckeditor5');
      if (destroyed || !hostRef.current) return;

      const editor = await ck.ClassicEditor.create(hostRef.current, {
        licenseKey: 'GPL',
        placeholder,
        plugins: [
          ck.Essentials,
          ck.Paragraph,
          ck.Heading,
          ck.Bold,
          ck.Italic,
          ck.Underline,
          ck.Link,
          ck.List,
          ck.BlockQuote,
          ck.Alignment,
          ck.Table,
          ck.TableToolbar,
          ck.GeneralHtmlSupport,
          ck.SourceEditing,
          ck.Undo,
        ],
        toolbar: [
          'undo',
          'redo',
          '|',
          'heading',
          '|',
          'bold',
          'italic',
          'underline',
          '|',
          'link',
          'bulletedList',
          'numberedList',
          'blockQuote',
          'alignment',
          '|',
          'insertTable',
          'sourceEditing',
        ],
        table: {
          contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'],
        },
        htmlSupport: {
          allow: [
            {
              name: /.*/,
              attributes: true,
              classes: true,
              styles: true,
            },
          ],
        },
      });

      if (destroyed) {
        await editor.destroy();
        return;
      }

      if (latestValueRef.current) {
        editor.setData(latestValueRef.current);
      }

      editor.model.document.on('change:data', () => {
        isInternalChangeRef.current = true;
        const data = editor.getData();
        latestValueRef.current = data;
        onChangeRef.current(data);
        queueMicrotask(() => {
          isInternalChangeRef.current = false;
        });
      });

      editorRef.current = editor;
    }

    mountEditor().catch((err) => {
      console.error('[BlogCkEditor] Failed to initialize CKEditor 5:', err);
    });

    return () => {
      destroyed = true;
      const ed = editorRef.current;
      editorRef.current = null;
      if (ed) {
        ed.destroy().catch(() => undefined);
      }
    };
  }, [placeholder]);

  // Sync external prop updates (e.g. switching between pages/blogs)
  useEffect(() => {
    const ed = editorRef.current;
    if (!ed || isInternalChangeRef.current) return;
    if (ed.getData() !== value) {
      ed.setData(value || '');
    }
  }, [value]);

  return (
    <div className="adm-ck-wrap" style={{ ['--ck-min-h' as string]: `${minHeight}px` }}>
      <div ref={hostRef} />
    </div>
  );
}
