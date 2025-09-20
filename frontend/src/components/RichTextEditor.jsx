import { useRef, useState, useEffect } from 'react';

const RichTextEditor = ({ value, onChange, placeholder = "Start writing..." }) => {
  const editorRef = useRef(null);
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const [isActive, setIsActive] = useState({});
  const [isUploading, setIsUploading] = useState(false);

  // Set initial content when value changes
  useEffect(() => {
    if (editorRef.current && value !== undefined) {
      // Only set content if it's different from current content to avoid cursor issues
      if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value || '';
        // Set placeholder class based on content
        if (!value || value === '<br>' || value === '<div><br></div>' || value === '') {
          editorRef.current.classList.add('empty-editor');
        } else {
          editorRef.current.classList.remove('empty-editor');
        }
      }
    }
  }, [value]);

  const execCommand = (command, value = null) => {
    document.execCommand(command, false, value);
    editorRef.current.focus();

    // Update active states
    setIsActive({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      strikethrough: document.queryCommandState('strikethrough'),
      justifyLeft: document.queryCommandState('justifyLeft'),
      justifyCenter: document.queryCommandState('justifyCenter'),
      justifyRight: document.queryCommandState('justifyRight'),
      insertUnorderedList: document.queryCommandState('insertUnorderedList'),
      insertOrderedList: document.queryCommandState('insertOrderedList'),
    });
  };

  const handleInput = () => {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      // Remove placeholder styling if content exists
      if (html && html !== '<br>' && html !== '<div><br></div>' && html !== '') {
        editorRef.current.classList.remove('empty-editor');
      } else {
        editorRef.current.classList.add('empty-editor');
      }
      onChange(html);
    }
  };

  const handleKeyDown = (e) => {
    // Only handle Enter key if we want to prevent default behavior
    // Let natural typing behavior work normally
    if (e.key === 'Enter' && !e.shiftKey) {
      // Allow natural line breaks
      return;
    }
  };

  const handleFocus = () => {
    if (editorRef.current) {
      // Remove placeholder when focused
      editorRef.current.classList.remove('empty-editor');
    }
  };

  const handleBlur = () => {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      // Add placeholder styling if empty
      if (!html || html === '<br>' || html === '<div><br></div>' || html === '') {
        editorRef.current.classList.add('empty-editor');
      }
    }
  };

  const insertLink = () => {
    const url = prompt('Enter URL:');
    if (url) {
      execCommand('createLink', url);
    }
  };

  const insertImage = () => {
    const url = prompt('Enter image URL:');
    if (url) {
      execCommand('insertImage', url);
    }
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('media', file);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/news/upload-media', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        execCommand('insertImage', data.url);
      } else {
        alert('Failed to upload image');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload image');
    } finally {
      setIsUploading(false);
      event.target.value = ''; // Reset input
    }
  };

  const handleVideoUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('media', file);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/news/upload-media', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        // Insert video element
        const videoHtml = `<video controls style="max-width: 100%; height: auto;"><source src="${data.url}" type="${data.mimetype}"></video>`;
        document.execCommand('insertHTML', false, videoHtml);
      } else {
        alert('Failed to upload video');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload video');
    } finally {
      setIsUploading(false);
      event.target.value = ''; // Reset input
    }
  };

  const openImageUpload = () => {
    imageInputRef.current.click();
  };

  const openVideoUpload = () => {
    videoInputRef.current.click();
  };

  const formatButtons = [
    { command: 'bold', icon: 'B', title: 'Bold' },
    { command: 'italic', icon: 'I', title: 'Italic' },
    { command: 'underline', icon: 'U', title: 'Underline' },
    { command: 'strikethrough', icon: 'S', title: 'Strikethrough' },
  ];

  const alignmentButtons = [
    { command: 'justifyLeft', icon: '⬅', title: 'Align Left' },
    { command: 'justifyCenter', icon: '⬌', title: 'Align Center' },
    { command: 'justifyRight', icon: '➡', title: 'Align Right' },
  ];

  const listButtons = [
    { command: 'insertUnorderedList', icon: '•', title: 'Bullet List' },
    { command: 'insertOrderedList', icon: '1.', title: 'Numbered List' },
  ];

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="bg-gray-50 border-b border-gray-300 p-2 flex flex-wrap gap-1">
        {/* Format buttons */}
        {formatButtons.map(button => (
          <button
            key={button.command}
            type="button"
            onClick={() => execCommand(button.command)}
            className={`px-3 py-1 rounded text-sm font-bold transition duration-200 ${
              isActive[button.command]
                ? 'bg-blue-600 text-white'
                : 'bg-white hover:bg-gray-200 text-gray-700'
            }`}
            title={button.title}
          >
            {button.icon}
          </button>
        ))}

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        {/* Alignment buttons */}
        {alignmentButtons.map(button => (
          <button
            key={button.command}
            type="button"
            onClick={() => execCommand(button.command)}
            className={`px-3 py-1 rounded text-sm transition duration-200 ${
              isActive[button.command]
                ? 'bg-blue-600 text-white'
                : 'bg-white hover:bg-gray-200 text-gray-700'
            }`}
            title={button.title}
          >
            {button.icon}
          </button>
        ))}

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        {/* List buttons */}
        {listButtons.map(button => (
          <button
            key={button.command}
            type="button"
            onClick={() => execCommand(button.command)}
            className={`px-3 py-1 rounded text-sm transition duration-200 ${
              isActive[button.command]
                ? 'bg-blue-600 text-white'
                : 'bg-white hover:bg-gray-200 text-gray-700'
            }`}
            title={button.title}
          >
            {button.icon}
          </button>
        ))}

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        {/* Link and Image buttons */}
        <button
          type="button"
          onClick={insertLink}
          className="px-3 py-1 rounded text-sm bg-white hover:bg-gray-200 text-gray-700 transition duration-200"
          title="Insert Link"
        >
          🔗
        </button>
        <button
          type="button"
          onClick={insertImage}
          className="px-3 py-1 rounded text-sm bg-white hover:bg-gray-200 text-gray-700 transition duration-200"
          title="Insert Image by URL"
        >
          🖼️
        </button>
        <button
          type="button"
          onClick={openImageUpload}
          disabled={isUploading}
          className="px-3 py-1 rounded text-sm bg-white hover:bg-gray-200 text-gray-700 transition duration-200 disabled:opacity-50"
          title="Upload Image"
        >
          📤️
        </button>
        <button
          type="button"
          onClick={openVideoUpload}
          disabled={isUploading}
          className="px-3 py-1 rounded text-sm bg-white hover:bg-gray-200 text-gray-700 transition duration-200 disabled:opacity-50"
          title="Upload Video"
        >
          📤🎥
        </button>

        <div className="w-px h-6 bg-gray-300 mx-1"></div>

        {/* Heading buttons */}
        <select
          onChange={(e) => {
            execCommand('formatBlock', e.target.value);
            e.target.value = '';
          }}
          className="px-2 py-1 rounded text-sm bg-white border border-gray-300 text-gray-700"
          defaultValue=""
        >
          <option value="" disabled>Format</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="p">Paragraph</option>
        </select>
      </div>

      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable
        className={`min-h-64 p-4 focus:outline-none prose prose-sm max-w-none ${!value || value === '<br>' || value === '<div><br></div>' ? 'empty-editor' : ''}`}
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        data-placeholder={placeholder}
        style={{
          minHeight: '256px',
          outline: 'none',
          direction: 'ltr' // Ensure left-to-right text direction
        }}
      />

      {/* Hidden file inputs */}
      <input
        type="file"
        ref={imageInputRef}
        onChange={handleImageUpload}
        accept="image/*"
        style={{ display: 'none' }}
      />
      <input
        type="file"
        ref={videoInputRef}
        onChange={handleVideoUpload}
        accept="video/*"
        style={{ display: 'none' }}
      />
    </div>
  );
};

export default RichTextEditor;