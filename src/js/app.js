document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const fileList = document.getElementById('fileList');
    const downloadAllBtn = document.getElementById('downloadAllBtn');

    // Tools
    const qualitySlider = document.getElementById('qualitySlider');
    const qualityValue = document.getElementById('qualityValue');
    const openSignatureModalBtn = document.getElementById('openSignatureModalBtn');
    const signatureModal = document.getElementById('signatureModal');
    const closeModalBtn = document.getElementById('closeModalBtn');

    // Modal Inputs
    const modalSignatureInput = document.getElementById('modalSignatureInput');
    const modalSubSignatureInput = document.getElementById('modalSubSignatureInput');
    const modalColorInput = document.getElementById('modalColorInput');
    const fontPreviewsGrid = document.getElementById('fontPreviewsGrid');
    const activeSignatureLabel = document.getElementById('activeSignatureLabel');

    // Hidden State Inputs
    const signatureText = document.getElementById('signatureText');
    const signatureSubText = document.getElementById('signatureSubText');
    const signatureColor = document.getElementById('signatureColor');
    const signatureFont = document.getElementById('signatureFont');

    const availableFonts = [
        'Inter', 'Caveat', 'Pacifico', 'Dancing Script', 'Great Vibes', 'Satisfy',
        'Amatic SC', 'Shadows Into Light', 'Homemade Apple', 'Parisienne'
    ];

    // State
    const processedImages = new Map();
    const downloadUrls = new Map();

    initEventListeners();
    initFontPreviews();

    function initEventListeners() {
        // Toolbar Events
        qualitySlider.addEventListener('input', (e) => {
            qualityValue.textContent = `${e.target.value}%`;
        });

        qualitySlider.addEventListener('change', reprocessAll);

        openSignatureModalBtn.addEventListener('click', openModal);
        closeModalBtn.addEventListener('click', closeModal);

        // Modal Events
        modalSignatureInput.addEventListener('input', () => {
            updatePreviews();
            // Pulse logic for validation
            if (openSignatureModalBtn.classList.contains('pulse-attention') && (modalSignatureInput.value.trim() !== '' || modalSubSignatureInput.value.trim() !== '')) {
                openSignatureModalBtn.classList.remove('pulse-attention');
            }
        });

        modalSubSignatureInput.addEventListener('input', () => {
            updatePreviews();
            if (openSignatureModalBtn.classList.contains('pulse-attention') && (modalSignatureInput.value.trim() !== '' || modalSubSignatureInput.value.trim() !== '')) {
                openSignatureModalBtn.classList.remove('pulse-attention');
            }
        });

        modalColorInput.addEventListener('input', (e) => {
            updatePreviews();
            const swatchIcon = document.querySelector('.color-picker-sleek svg');
            if (swatchIcon) swatchIcon.style.color = e.target.value;
        });

        // Close modal on outside click
        signatureModal.addEventListener('click', (e) => {
            if (e.target === signatureModal) closeModal();
        });

        signatureText.addEventListener('input', () => {
            signatureText.classList.remove('pulse-attention');
            reprocessAll();
        });

        signatureSubText.addEventListener('input', reprocessAll);
        signatureColor.addEventListener('input', reprocessAll);
        signatureFont.addEventListener('change', reprocessAll);

        // Download All Event
        downloadAllBtn.addEventListener('click', handleDownloadAll);

        // Drag and Drop Events
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, preventDefaults, false);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
        });

        dropZone.addEventListener('drop', (e) => handleFiles(e.dataTransfer.files));

        // Click to Browse Event
        fileInput.addEventListener('change', function () {
            if (this.files.length > 0) handleFiles(this.files);
            this.value = ''; // Reset input to allow re-selection
        });
    }

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    function handleFiles(files) {
        // Filter out non-image files initially
        const imageFiles = [...files].filter(file => file.type.startsWith('image/') || file.name.match(/\.(tiff|raw|cr2|nef|dng)$/i));

        if (imageFiles.length === 0) {
            alert('Please drop valid image files.');
            return;
        }

        imageFiles.forEach(processFile);
    }

    function processFile(file) {
        // Inform user to add a signature if they haven't yet
        if (signatureText.value.trim() === '' && signatureSubText.value.trim() === '') {
            openSignatureModalBtn.classList.add('pulse-attention');
        }

        const fileId = 'file-' + Math.random().toString(36).substr(2, 9);
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.id = fileId;

        fileItem.innerHTML = `
            <div class="file-info">
                <div class="file-icon" id="icon-${fileId}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                </div>
                <div class="file-details">
                    <span class="file-name"></span>
                    <span class="file-status" id="status-${fileId}">Converting...</span>
                </div>
            </div>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="spinner" id="spinner-${fileId}" style="width:18px;height:18px;"><line x1="12" y1="2" x2="12" y2="6"></line><line x1="12" y1="18" x2="12" y2="22"></line><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line><line x1="2" y1="12" x2="6" y2="12"></line><line x1="18" y1="12" x2="22" y2="12"></line><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line></svg>
            <button class="download-btn hidden" id="download-${fileId}" title="Download Source">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            </button>
        `;

        // Apply file properties via textContent to prevent DOM XSS vulnerabilities
        const fileNameEl = fileItem.querySelector('.file-name');
        fileNameEl.textContent = file.name;
        fileNameEl.title = file.name;

        // Add to the top of the list
        fileList.prepend(fileItem);

        convertImage(file, fileId);
    }

    function convertImage(file, fileId) {
        const reader = new FileReader();

        reader.onload = function (event) {
            const img = new Image();

            img.onload = function () {
                // Store original file and image data for reprocessing
                processedImages.set(fileId, { file, img });
                performConversion(img, file, fileId);
            };

            img.onerror = function () {
                updateUIForError(fileId, 'Unsupported format');
            };

            img.src = event.target.result;
        };

        reader.onerror = function () {
            updateUIForError(fileId, 'Failed to read file');
        };

        reader.readAsDataURL(file);
    }

    function reprocessAll() {
        processedImages.forEach((data, fileId) => {
            const statusEl = document.getElementById(`status-${fileId}`);
            const iconEl = document.getElementById(`icon-${fileId}`);
            const spinnerEl = document.getElementById(`spinner-${fileId}`);
            let downloadBtn = document.getElementById(`download-${fileId}`);

            if (statusEl && data.img) {
                // Reset UI to converting state
                statusEl.textContent = 'Converting...';
                statusEl.style.color = 'var(--text-secondary)';

                iconEl.className = 'file-icon';
                if (iconEl && !iconEl.classList.contains('success') && !iconEl.classList.contains('error')) {
                    iconEl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`;
                }
                iconEl.style.color = "";

                spinnerEl.style.display = '';
                downloadBtn.classList.add('hidden');

                // Clone button to remove old event listeners
                const newBtn = downloadBtn.cloneNode(true);
                downloadBtn.parentNode.replaceChild(newBtn, downloadBtn);

                updateDownloadAllVisibility();
                performConversion(data.img, data.file, fileId);
            }
        });
    }

    function performConversion(img, file, fileId) {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        // Apply Signature if provided
        const sigText = signatureText.value.trim();
        const sigSubText = signatureSubText.value.trim();

        if (sigText || sigSubText) {
            const sigColor = signatureColor.value;
            const sigFont = signatureFont.value;

            ctx.save();
            const minDim = Math.min(canvas.width, canvas.height);
            let fontSizePx = 0.05 * minDim; // 5% of the shortest side by default
            const padding = fontSizePx * 0.5;
            const maxTextWidth = canvas.width - (padding * 2);

            ctx.textAlign = 'right';
            ctx.textBaseline = 'bottom';

            // Subtle drop shadow for readability
            ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
            ctx.shadowBlur = Math.max(2, fontSizePx * 0.05);
            ctx.shadowOffsetX = Math.max(1, fontSizePx * 0.02);
            ctx.shadowOffsetY = Math.max(1, fontSizePx * 0.02);

            // Calculate font sizes and measure text widths
            ctx.font = `${fontSizePx}px "${sigFont}"`;
            let mainTextWidth = sigText ? ctx.measureText(sigText).width : 0;

            let subFontSizePx = fontSizePx * 0.3;
            ctx.font = `500 ${subFontSizePx}px "Inter"`;
            let subTextWidth = sigSubText ? ctx.measureText(sigSubText).width : 0;

            const maxLineWidth = Math.max(mainTextWidth, subTextWidth);

            // Dynamically scale down font if the grouped text block is too wide
            if (maxLineWidth > maxTextWidth) {
                const scaleRatio = maxTextWidth / maxLineWidth;
                fontSizePx = Math.floor(fontSizePx * scaleRatio);
                subFontSizePx = Math.floor(subFontSizePx * scaleRatio);
            }

            let currentY = canvas.height - padding;

            if (sigSubText) {
                // Draw sub-signature first (bottom text)
                ctx.font = `500 ${subFontSizePx}px "Inter"`;
                ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.letterSpacing = `${Math.floor(subFontSizePx * 0.2)}px`;
                ctx.fillText(sigSubText, canvas.width - padding, currentY);
                currentY -= (subFontSizePx * 1.5); // Move up for main signature
            }

            if (sigText) {
                // Draw main signature (above sub-signature or at bottom if no sub-signature)
                ctx.font = `${fontSizePx}px "${sigFont}"`;
                ctx.fillStyle = sigColor;
                ctx.letterSpacing = "0px"; // Reset letter spacing for main signature
                ctx.fillText(sigText, canvas.width - padding, currentY);
            }

            ctx.restore();
        }

        const quality = parseInt(qualitySlider.value) / 100;

        // Perform WebP conversion via browser native encoding
        canvas.toBlob((blob) => {
            if (blob) {
                updateUIForCompleted(fileId, file.name, blob, img.width, img.height);
            } else {
                updateUIForError(fileId, 'Conversion failed');
            }
        }, 'image/webp', quality);
    }

    function updateUIForCompleted(fileId, originalName, blob, width, height) {
        const statusEl = document.getElementById(`status-${fileId}`);
        const iconEl = document.getElementById(`icon-${fileId}`);
        const spinnerEl = document.getElementById(`spinner-${fileId}`);

        // Update Text
        const megabytes = (blob.size / (1024 * 1024)).toFixed(2);
        statusEl.textContent = `${megabytes} MB • ${width}x${height} • WEBP`;
        statusEl.style.color = 'var(--text-secondary)';

        // Update Icon
        iconEl.classList.remove('error');
        iconEl.classList.add('success');
        iconEl.innerHTML = "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"width:16px;height:16px;\"><polyline points=\"20 6 9 17 4 12\"></polyline></svg>";
        iconEl.style.color = "var(--success)";

        // Update Action Elements
        spinnerEl.style.display = 'none';

        // Re-grab downloadBtn in case it was replaced by cloneNode
        const activeDownloadBtn = document.getElementById(`download-${fileId}`);
        activeDownloadBtn.classList.remove('hidden');

        // Create download url
        const finalName = originalName.replace(/\.[^/.]+$/, "") + ".webp";
        const url = URL.createObjectURL(blob);

        // Store for "Download All" button
        downloadUrls.set(fileId, { url, filename: finalName });
        updateDownloadAllVisibility();

        activeDownloadBtn.addEventListener('click', () => {
            triggerFileDownload(url, finalName);
        });
    }

    function updateUIForError(fileId, errorMsg) {
        const statusEl = document.getElementById(`status-${fileId}`);
        const iconEl = document.getElementById(`icon-${fileId}`);
        const spinnerEl = document.getElementById(`spinner-${fileId}`);

        statusEl.textContent = errorMsg;
        statusEl.style.color = 'var(--error)';

        iconEl.classList.add('error');
        iconEl.style.color = "var(--error)";
        iconEl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;

        spinnerEl.style.display = 'none';

        // Remove from download cache if failed on re-process
        downloadUrls.delete(fileId);
        updateDownloadAllVisibility();
    }

    function handleDownloadAll() {
        downloadUrls.forEach((data) => {
            triggerFileDownload(data.url, data.filename);
        });
    }

    function triggerFileDownload(url, filename) {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    function updateDownloadAllVisibility() {
        if (downloadUrls.size > 1) {
            downloadAllBtn.classList.remove('hidden');
        } else {
            downloadAllBtn.classList.add('hidden');
        }
    }

    // --- Modal Logic ---

    function openModal() {
        signatureModal.classList.remove('hidden');
        modalSignatureInput.focus();
        const swatchIcon = document.querySelector('.color-picker-sleek svg');
        if (swatchIcon) swatchIcon.style.color = modalColorInput.value;
    }

    function closeModal() {
        signatureModal.classList.add('hidden');

        const text = modalSignatureInput.value.trim();
        const subtext = modalSubSignatureInput.value.trim();

        // If they typed something, but didn't click a specific font card, default to current selection
        if ((text || subtext) && signatureText.value === '' && signatureSubText.value === '') {
            selectSignature(text, subtext, modalColorInput.value, availableFonts[0]);
        } else if (!text && !subtext) {
            clearSignature();
        }
    }

    function initFontPreviews() {
        fontPreviewsGrid.innerHTML = '';
        availableFonts.forEach((font, index) => {
            const card = document.createElement('div');
            card.className = 'font-card';
            if (index === 0 && signatureFont.value === font) card.classList.add('active'); // Default active

            card.innerHTML = `
                <span class="font-card-preview" style="font-family: '${font}';">Signature</span>
                <span class="font-card-subpreview"></span>
            `;

            card.addEventListener('click', () => {
                const text = modalSignatureInput.value.trim();
                const subtext = modalSubSignatureInput.value.trim();
                // We only allow selection if there is actual text in either field
                if (text || subtext) {
                    selectSignature(text, subtext, modalColorInput.value, font);
                    closeModal();
                } else {
                    modalSignatureInput.focus();
                }
            });

            fontPreviewsGrid.appendChild(card);
        });
    }

    function updatePreviews() {
        const text = modalSignatureInput.value.trim() || 'Signature';
        const subtext = modalSubSignatureInput.value.trim();
        const color = modalColorInput.value;

        const previews = document.querySelectorAll('.font-card-preview');
        const subPreviews = document.querySelectorAll('.font-card-subpreview');

        previews.forEach(preview => {
            preview.textContent = text;
            preview.style.color = color;
        });

        subPreviews.forEach(subPreview => {
            subPreview.textContent = subtext;
            subPreview.style.display = subtext ? 'block' : 'none';
        });
    }

    function selectSignature(text, subtext, color, font) {
        // Update hidden state
        signatureText.value = text;
        signatureSubText.value = subtext;
        signatureColor.value = color;
        signatureFont.value = font;

        // Update Toolbar UI
        activeSignatureLabel.textContent = `Using: ${font}`;
        activeSignatureLabel.style.fontFamily = font;

        openSignatureModalBtn.classList.remove('pulse-attention');

        // Reprocess images to apply the new watermark
        reprocessAll();
    }

    function clearSignature() {
        signatureText.value = '';
        signatureSubText.value = '';
        activeSignatureLabel.textContent = 'Create Signature';
        activeSignatureLabel.style.fontFamily = 'inherit';
        reprocessAll();
    }
});
