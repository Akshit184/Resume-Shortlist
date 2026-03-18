// DOM Elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const browseBtn = document.getElementById('browseBtn');
const filePreview = document.getElementById('filePreview');
const fileName = document.getElementById('fileName');
const removeFileBtn = document.getElementById('removeFileBtn');
const keywordInput = document.getElementById('keywordInput');
const addKeywordBtn = document.getElementById('addKeywordBtn');
const keywordTags = document.getElementById('keywordTags');
const analyzeBtn = document.getElementById('analyzeBtn');
const resultsSection = document.getElementById('resultsSection');
const resultStatus = document.getElementById('resultStatus');
const matchScore = document.getElementById('matchScore');
const scoreValue = document.getElementById('scoreValue');
const matchedKeywords = document.getElementById('matchedKeywords');
const missingKeywords = document.getElementById('missingKeywords');
const resumeContent = document.getElementById('resumeContent');
const newAnalysisBtn = document.getElementById('newAnalysisBtn');
const downloadReportBtn = document.getElementById('downloadReportBtn');
const chips = document.querySelectorAll('.chip');

// State
let currentFile = null;
let keywords = [];
let resumeText = '';

// Initialize
function init() {
    setupEventListeners();
    setupChipClicks();
}

// Event Listeners
function setupEventListeners() {
    // File upload
    browseBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileSelect);

    // Drag and drop
    dropZone.addEventListener('dragover', handleDragOver);
    dropZone.addEventListener('dragleave', handleDragLeave);
    dropZone.addEventListener('drop', handleDrop);
    dropZone.addEventListener('click', () => fileInput.click());

    // Remove file
    removeFileBtn.addEventListener('click', removeFile);

    // Keywords
    keywordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addKeyword();
        }
    });
    addKeywordBtn.addEventListener('click', addKeyword);

    // Analyze
    analyzeBtn.addEventListener('click', analyzeResume);

    // New analysis
    newAnalysisBtn.addEventListener('click', resetAnalysis);

    // Download report
    downloadReportBtn.addEventListener('click', downloadReport);
}

// Chip clicks
function setupChipClicks() {
    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            const keyword = chip.dataset.keyword;
            if (!keywords.includes(keyword)) {
                keywords.push(keyword);
                renderKeywords();
            }
            chip.style.background = 'var(--success)';
            chip.style.color = 'white';
            setTimeout(() => {
                chip.style.background = '';
                chip.style.color = '';
            }, 300);
        });
    });
}

// File handling
function handleDragOver(e) {
    e.preventDefault();
    dropZone.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    dropZone.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        processFile(files[0]);
    }
}

function handleFileSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
        processFile(files[0]);
    }
}

async function processFile(file) {
    currentFile = file;
    fileName.textContent = file.name;
    filePreview.style.display = 'flex';
    analyzeBtn.disabled = false;

    // Show loading indicator on file preview
    fileName.textContent = 'Reading ' + file.name + '...';

    // Read file content
    await readFileContent(file);

    // Restore filename
    fileName.textContent = file.name;
}

async function readFileContent(file) {
    if (file.type === 'application/pdf') {
        // Use PDF.js for PDF files
        try {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let fullText = '';

            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                const pageText = textContent.items.map(item => item.str).join(' ');
                fullText += pageText + '\n';
            }
            resumeText = fullText.trim();
        } catch (error) {
            console.error('PDF parsing error:', error);
            resumeText = 'Error parsing PDF';
        }
    } else if (file.type === 'text/plain') {
        const reader = new FileReader();
        reader.onload = (e) => {
            resumeText = e.target.result;
        };
        reader.readAsText(file);
    } else {
        // For DOC/DOCX, read as text (limited support)
        const reader = new FileReader();
        reader.onload = (e) => {
            resumeText = e.target.result;
        };
        reader.readAsText(file);
    }
}

function removeFile() {
    currentFile = null;
    resumeText = '';
    fileInput.value = '';
    filePreview.style.display = 'none';
    analyzeBtn.disabled = true;
}

// Keyword handling
function addKeyword() {
    const keyword = keywordInput.value.trim();
    if (keyword && !keywords.includes(keyword)) {
        keywords.push(keyword);
        renderKeywords();
        keywordInput.value = '';
    }
}

function removeKeyword(index) {
    keywords.splice(index, 1);
    renderKeywords();
}

function renderKeywords() {
    keywordTags.innerHTML = keywords.map((keyword, index) => `
        <span class="keyword-tag">
            ${keyword}
            <span class="remove-tag" onclick="removeKeyword(${index})">×</span>
        </span>
    `).join('');
}

// Resume analysis
async function analyzeResume() {
    if (!resumeText || keywords.length === 0) {
        if (!resumeText) {
            showNotification('Please wait for the resume to load or upload a valid file', 'error');
        } else {
            showNotification('Please add keywords', 'error');
        }
        return;
    }

    // Show loading state
    document.body.classList.add('loading');
    analyzeBtn.innerHTML = `
        <span class="spinner"></span>
        Analyzing...
    `;

    // Simulate analysis delay for UX
    await new Promise(resolve => setTimeout(resolve, 1500));

    performAnalysis();
    document.body.classList.remove('loading');
    analyzeBtn.innerHTML = `
        <span class="btn-icon">🔍</span>
        Analyze Resume
    `;
}

function performAnalysis() {
    const lowerText = resumeText.toLowerCase();
    const matched = [];
    const missing = [];

    keywords.forEach(keyword => {
        const lowerKeyword = keyword.toLowerCase();
        if (lowerText.includes(lowerKeyword)) {
            matched.push(keyword);
        } else {
            missing.push(keyword);
        }
    });

    const matchPercentage = keywords.length > 0
        ? Math.round((matched.length / keywords.length) * 100)
        : 0;

    displayResults(matched, missing, matchPercentage);
}

function displayResults(matched, missing, percentage) {
    resultsSection.style.display = 'block';

    // Status
    const isShortlisted = matched.length >= keywords.length * 0.5;
    resultStatus.className = 'result-status ' + (isShortlisted ? 'shortlisted' : 'rejected');
    resultStatus.innerHTML = `
        <span class="status-icon">${isShortlisted ? '✅' : '❌'}</span>
        <span class="status-text">${isShortlisted ? 'Shortlisted' : 'Not Shortlisted'}</span>
    `;

    // Score animation
    animateScore(percentage);

    // Matched keywords
    matchedKeywords.innerHTML = matched.length > 0
        ? matched.map(kw => `
            <div class="keyword-item matched">
                <span>✅</span>
                <span>${kw}</span>
            </div>
        `).join('')
        : '<p style="color: var(--text-muted)">No keywords matched</p>';

    // Missing keywords
    missingKeywords.innerHTML = missing.length > 0
        ? missing.map(kw => `
            <div class="keyword-item missing">
                <span>❌</span>
                <span>${kw}</span>
            </div>
        `).join('')
        : '<p style="color: var(--text-muted)">All keywords found!</p>';

    // Resume content with highlights
    highlightContent();

    // Scroll to results
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function animateScore(targetPercentage) {
    let current = 0;
    const increment = targetPercentage / 50;
    const interval = setInterval(() => {
        current += increment;
        if (current >= targetPercentage) {
            current = targetPercentage;
            clearInterval(interval);
        }
        scoreValue.textContent = Math.round(current) + '%';

        // Color based on score
        if (current < 30) {
            scoreValue.style.color = 'var(--error-light)';
        } else if (current < 60) {
            scoreValue.style.color = 'var(--warning)';
        } else {
            scoreValue.style.color = 'var(--success-light)';
        }
    }, 20);
}

function highlightContent() {
    let highlightedText = resumeText;

    keywords.forEach(keyword => {
        const regex = new RegExp(escapeRegex(keyword), 'gi');
        highlightedText = highlightedText.replace(regex, match =>
            `<span class="highlight">${match}</span>`
        );
    });

    resumeContent.innerHTML = highlightedText || 'No content extracted';
}

function escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resetAnalysis() {
    resultsSection.style.display = 'none';
    keywords = [];
    keywordInput.value = '';
    renderKeywords();
    removeFile();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function downloadReport() {
    const isShortlisted = resultStatus.classList.contains('shortlisted');
    const percentage = parseInt(scoreValue.textContent);

    const report = `
RESUME ANALYSIS REPORT
======================
Generated: ${new Date().toLocaleString()}

Candidate File: ${currentFile?.name || 'Unknown'}
Keywords Analyzed: ${keywords.length}

RESULT: ${isShortlisted ? 'SHORTLISTED ✅' : 'NOT SHORTLISTED ❌'}
Match Score: ${percentage}%

MATCHED KEYWORDS:
${matchedKeywords.querySelectorAll('.keyword-item').length ?
    Array.from(matchedKeywords.querySelectorAll('.keyword-item')).map(el => el.textContent.trim()).join('\n')
    : 'None'}

MISSING KEYWORDS:
${missingKeywords.querySelectorAll('.keyword-item').length ?
    Array.from(missingKeywords.querySelectorAll('.keyword-item')).map(el => el.textContent.trim()).join('\n')
    : 'None'}

======================
Generated by Resume Shortlist Portal
    `.trim();

    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resume-report-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
}

function showNotification(message, type) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 16px 24px;
        border-radius: 8px;
        background: ${type === 'error' ? 'var(--error)' : 'var(--success)'};
        color: white;
        font-weight: 600;
        z-index: 1000;
        animation: slideIn 0.3s ease;
        box-shadow: 0 10px 20px rgba(0,0,0,0.3);
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100px)';
        notification.style.transition = 'all 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Initialize on load
init();
