document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    
    // Sections
    const uploadSection = document.getElementById('upload-section');
    const previewSection = document.getElementById('preview-section');
    const loadingSection = document.getElementById('loading-section');
    const resultsSection = document.getElementById('results-section');

    // Buttons
    const cancelBtn = document.getElementById('cancel-btn');
    const confirmBtn = document.getElementById('confirm-btn');
    const newImportBtn = document.getElementById('new-import-btn');
    const downloadJsonBtn = document.getElementById('download-json-btn');
    const downloadCsvBtn = document.getElementById('download-csv-btn');

    // Tables
    const previewHead = document.getElementById('preview-head');
    const previewBody = document.getElementById('preview-body');
    const resultsBody = document.getElementById('results-body');

    // Stats
    const statImported = document.getElementById('stat-imported');
    const statQuality = document.getElementById('stat-quality');
    const statCompleteness = document.getElementById('stat-completeness');

    let currentFile = null;
    let finalExtractedData = []; // Store the extracted data for downloading
    const CRM_FIELDS = ['name', 'email', 'mobile_without_country_code', 'crm_status', 'data_source', 'city'];

    // --- Drag and Drop Handlers ---
    dropZone.addEventListener('click', () => fileInput.click());
    
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    
    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });
    
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            handleFileSelection(e.dataTransfer.files[0]);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileSelection(e.target.files[0]);
        }
    });

    function showSection(section) {
        [uploadSection, previewSection, loadingSection, resultsSection].forEach(sec => {
            sec.classList.add('hidden');
            sec.classList.remove('active');
        });
        section.classList.remove('hidden');
        section.classList.add('active');
    }

    // --- File Handling & Preview ---
    function handleFileSelection(file) {
        if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
            alert('Please upload a valid CSV file.');
            return;
        }
        currentFile = file;

        // Parse frontend preview with PapaParse
        Papa.parse(file, {
            header: true,
            preview: 10,
            complete: function(results) {
                renderPreviewTable(results.meta.fields, results.data);
                showSection(previewSection);
            },
            error: function(err) {
                alert('Error parsing CSV for preview: ' + err.message);
            }
        });
    }

    function renderPreviewTable(headers, data) {
        previewHead.innerHTML = '';
        previewBody.innerHTML = '';
        if (!headers || headers.length === 0) return;

        const headerRow = document.createElement('tr');
        headers.forEach(header => {
            const th = document.createElement('th');
            th.textContent = header;
            headerRow.appendChild(th);
        });
        previewHead.appendChild(headerRow);

        data.forEach(row => {
            const tr = document.createElement('tr');
            headers.forEach(header => {
                const td = document.createElement('td');
                td.textContent = row[header] || '';
                tr.appendChild(td);
            });
            previewBody.appendChild(tr);
        });
    }

    // --- Actions ---
    cancelBtn.addEventListener('click', () => {
        currentFile = null;
        fileInput.value = '';
        showSection(uploadSection);
    });

    newImportBtn.addEventListener('click', () => {
        currentFile = null;
        fileInput.value = '';
        finalExtractedData = [];
        showSection(uploadSection);
    });

    confirmBtn.addEventListener('click', async () => {
        if (!currentFile) return;
        showSection(loadingSection);

        const formData = new FormData();
        formData.append('file', currentFile);

        try {
            const response = await fetch('/api/upload', { method: 'POST', body: formData });
            const result = await response.json();

            if (result.success) {
                finalExtractedData = result.data.successRecords.concat(result.data.skippedRecords);
                renderResults(finalExtractedData);
                calculateMetrics(finalExtractedData);
                showSection(resultsSection);
                triggerConfetti();
            } else {
                alert('Error: ' + result.error);
                showSection(previewSection);
            }
        } catch (err) {
            console.error(err);
            alert('An error occurred during upload or extraction.');
            showSection(previewSection);
        }
    });

    function renderResults(records) {
        resultsBody.innerHTML = '';
        
        records.forEach((record, rowIndex) => {
            const tr = document.createElement('tr');
            
            CRM_FIELDS.forEach(field => {
                const td = document.createElement('td');
                const div = document.createElement('div');
                div.textContent = record[field] || '';
                div.classList.add('editable-cell');
                div.contentEditable = true;
                
                // Update finalExtractedData on blur (when user clicks away)
                div.addEventListener('blur', (e) => {
                    const newValue = e.target.textContent.trim();
                    finalExtractedData[rowIndex][field] = newValue;
                });

                td.appendChild(div);
                tr.appendChild(td);
            });
            
            resultsBody.appendChild(tr);
        });
    }

    function calculateMetrics(records) {
        if (records.length === 0) return;
        
        statImported.textContent = records.length;

        // High Quality: GOOD_LEAD_FOLLOW_UP or SALE_DONE
        let highQualityCount = 0;
        let filledFieldsCount = 0;
        const totalExpectedFields = records.length * CRM_FIELDS.length;

        records.forEach(r => {
            if (r.crm_status === 'GOOD_LEAD_FOLLOW_UP' || r.crm_status === 'SALE_DONE') {
                highQualityCount++;
            }
            CRM_FIELDS.forEach(f => {
                if (r[f] && r[f].trim() !== '') filledFieldsCount++;
            });
        });

        const qualityPct = Math.round((highQualityCount / records.length) * 100);
        const completenessPct = Math.round((filledFieldsCount / totalExpectedFields) * 100);

        statQuality.textContent = `${qualityPct}%`;
        statCompleteness.textContent = `${completenessPct}%`;
    }

    function triggerConfetti() {
        if (typeof confetti === 'function') {
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#3b82f6', '#10b981', '#a78bfa']
            });
        }
    }

    // --- Download Handlers ---
    downloadJsonBtn.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(finalExtractedData, null, 2));
        downloadFile(dataStr, "groweasy_extracted_leads.json");
    });

    downloadCsvBtn.addEventListener('click', () => {
        const csv = Papa.unparse(finalExtractedData);
        const dataStr = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
        downloadFile(dataStr, "groweasy_extracted_leads.csv");
    });

    function downloadFile(dataStr, filename) {
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", filename);
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    }
});
