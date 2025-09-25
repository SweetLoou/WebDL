// public/script.js - Client-side logic for the Web Archiver GUI

(() => {
  const socket = io();

  // Elements
  const urlInput = document.getElementById('url-input');
  const archiveBtn = document.getElementById('archive-btn');
  const selectAllBtn = document.getElementById('select-all');
  const selectNoneBtn = document.getElementById('select-none');
  const timeoutInput = document.getElementById('timeout');
  const outputFormatSelect = document.getElementById('output-format');

  const progressSection = document.getElementById('progress-section');
  const progressFill = document.getElementById('progress-fill');
  const filesSavedEl = document.getElementById('files-saved');
  const errorsCountEl = document.getElementById('errors-count');
  const cancelBtn = document.getElementById('cancel-btn');

  const resultsSection = document.getElementById('results-section');
  const totalFilesEl = document.getElementById('total-files');
  const outputPathEl = document.getElementById('output-path');
  const durationEl = document.getElementById('duration');
  const startNewBtn = document.getElementById('start-new');
  const openFolderBtn = document.getElementById('open-folder');

  let currentJobId = null;
  let stats = { total: 0, saved: 0, errors: 0 };
  let startTime = null;

  function getSelectedExtensions() {
    const checkboxes = document.querySelectorAll('.file-types input[type="checkbox"]');
    const selected = [];
    checkboxes.forEach(cb => { if (cb.checked) selected.push(cb.value.toLowerCase()); });
    return selected;
  }

  function setAllExtensions(checked) {
    const checkboxes = document.querySelectorAll('.file-types input[type="checkbox"]');
    checkboxes.forEach(cb => cb.checked = checked);
  }

  function resetUI() {
    progressSection.style.display = 'none';
    resultsSection.style.display = 'none';
    progressFill.style.width = '0%';
    filesSavedEl.textContent = '0';
    errorsCountEl.textContent = '0';
  }

  // Quick actions
  selectAllBtn.addEventListener('click', () => setAllExtensions(true));
  selectNoneBtn.addEventListener('click', () => setAllExtensions(false));

  // Start archiving
  archiveBtn.addEventListener('click', () => {
    const url = urlInput.value.trim();
    if (!url) {
      alert('Please enter a URL to archive.');
      return;
    }
    const extensions = getSelectedExtensions();
    const timeoutSec = parseInt(timeoutInput.value, 10) || 60;
    const createZip = outputFormatSelect.value === 'zip';

    stats = { total: 0, saved: 0, errors: 0 };
    startTime = Date.now();

    resetUI();
    progressSection.style.display = 'block';
    archiveBtn.disabled = true;

    socket.emit('start-archive', {
      url,
      extensions,
      createZip,
      options: {
        timeout: timeoutSec * 1000
      }
    });
  });

  // Cancel
  cancelBtn.addEventListener('click', () => {
    if (currentJobId) socket.emit('cancel-archive', { jobId: currentJobId });
  });

  // Start new
  startNewBtn.addEventListener('click', () => {
    resetUI();
    archiveBtn.disabled = false;
  });

  // Socket events
  socket.on('job-started', ({ jobId }) => {
    currentJobId = jobId;
  });

  socket.on('progress', (event) => {
    switch(event.type) {
      case 'request':
        stats.total += 1;
        break;
      case 'saved':
        stats.saved += 1;
        filesSavedEl.textContent = String(stats.saved);
        break;
      case 'error':
        stats.errors += 1;
        errorsCountEl.textContent = String(stats.errors);
        break;
      case 'done':
        {
          const durationSec = Math.round((Date.now() - startTime) / 1000);
          totalFilesEl.textContent = String(event.summary?.totalFiles ?? stats.saved);
          outputPathEl.textContent = event.outputPath || event.archiveDir || '';
          durationEl.textContent = `${durationSec}s`;
          progressFill.style.width = '100%';
          resultsSection.style.display = 'block';
          archiveBtn.disabled = false;
          currentJobId = null;
        }
        break;
    }

    // Simple progress: saved / (processed + errors)
    const denom = Math.max(1, stats.total);
    progressFill.style.width = `${Math.min(100, Math.round((stats.saved / denom) * 100))}%`;
  });

  socket.on('job-error', ({ message }) => {
    archiveBtn.disabled = false;
  });

  // Open folder action
  openFolderBtn.addEventListener('click', () => {
    const target = outputPathEl.textContent.trim();
    if (!target) return;
    socket.emit('open-folder', { path: target });
  });
})();
