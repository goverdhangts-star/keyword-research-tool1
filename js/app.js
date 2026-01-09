/**
 * Keyword Research Tool Logic
 * Handles API integration, data processing, and UI interactions
 */

// Configuration
const CONFIG = {
    API_KEY: '7499439948msh6e8d2ed9447419cp166f9ajsn889dfb6057e0',
    API_HOST: 'seo-keyword-research.p.rapidapi.com',
    API_URL: 'https://seo-keyword-research.p.rapidapi.com/keynew.php',
    CACHE_DURATION: 24 * 60 * 60 * 1000, // 24 hours in ms
    COUNTRY: 'in'
};

// DOM Elements
const elements = {
    form: document.getElementById('searchForm'),
    input: document.getElementById('keywordInput'),
    searchBtn: document.getElementById('searchBtn'),
    loading: document.getElementById('loading'),
    resultsArea: document.getElementById('resultsArea'),
    tableBody: document.getElementById('tableBody'),
    errorAlert: document.getElementById('errorAlert'),
    filterIntent: document.getElementById('filterIntent'),
    filterVolume: document.getElementById('filterVolume'),
    emptyState: document.getElementById('emptyState'),
    exportBtn: document.getElementById('exportBtn'),
    copyBtn: document.getElementById('copyBtn'),
    tableHeaders: document.querySelectorAll('th[data-sort]')
};

// State Management
let currentData = [];
let sortDirection = 1; // 1 for asc, -1 for desc

/**
 * Initialize Event Listeners
 */
function init() {
    elements.form.addEventListener('submit', handleSearch);
    elements.filterIntent.addEventListener('change', renderTable);
    elements.filterVolume.addEventListener('change', renderTable);
    elements.exportBtn.addEventListener('click', exportToCSV);
    elements.copyBtn.addEventListener('click', copyKeywords);

    elements.tableHeaders.forEach(th => {
        th.addEventListener('click', () => {
            const sortKey = th.dataset.sort;
            sortData(sortKey);
        });
    });
}

/**
 * Handle Search Form Submission
 */
async function handleSearch(e) {
    e.preventDefault();
    const keyword = elements.input.value.trim().toLowerCase();

    if (!keyword) return;

    // Reset UI
    hideError();
    showLoading(true);
    elements.resultsArea.classList.add('d-none');

    try {
        const data = await fetchKeywordData(keyword);
        currentData = processData(data);
        renderTable();

        if (currentData.length > 0) {
            elements.resultsArea.classList.remove('d-none');
        } else {
            showError('No results found for this keyword.');
        }
    } catch (error) {
        console.error('Search error:', error);
        showError(error.message || 'Failed to fetch data. Please try again.');
    } finally {
        showLoading(false);
    }
}

/**
 * Fetch Data from API or Cache
 */
async function fetchKeywordData(keyword) {
    const cacheKey = `krt_in_${keyword}`;
    const cached = localStorage.getItem(cacheKey);

    // Check Cache
    if (cached) {
        const { timestamp, data } = JSON.parse(cached);
        if (Date.now() - timestamp < CONFIG.CACHE_DURATION) {
            console.log('Using cached data');
            return data;
        }
    }

    // Fetch from API
    const url = `${CONFIG.API_URL}?keyword=${encodeURIComponent(keyword)}&country=${CONFIG.COUNTRY}`;

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'x-rapidapi-key': CONFIG.API_KEY,
                'x-rapidapi-host': CONFIG.API_HOST
            }
        });

        if (!response.ok) {
            if (response.status === 429) throw new Error('API Rate limit exceeded.');
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();

        // Cache result
        localStorage.setItem(cacheKey, JSON.stringify({
            timestamp: Date.now(),
            data: data
        }));

        return data;
    } catch (error) {
        throw error;
    }
}

/**
 * Process Raw API Data
 * Adapts whatever structure the API returns to our internal format
 */
function processData(rawData) {
    if (!rawData) return [];

    // The API structure might differ, handling common formats
    // Assuming array of objects or object with results array
    const list = Array.isArray(rawData) ? rawData : (rawData.results || []);

    return list.map(item => {
        // Safe accessors with defaults
        const keyword = item.keyword || item.text || 'Unknown';

        // Volume: API uses 'vol' or 'v' or 'search_volume'
        const volume = parseInt(item.vol || item.v || item.search_volume || item.volume || 0);

        // CPC: API uses 'cpc' or 'cost_per_click'
        const cpc = parseFloat(item.cpc || item.cost_per_click || 0);

        // Competition: API returns string "Low"/"Medium"/"High" or number
        let competition = 0;
        const compVal = item.competition || item.cmp;

        if (typeof compVal === 'number') {
            competition = compVal;
        } else if (typeof compVal === 'string') {
            const lowerComp = compVal.toLowerCase();
            if (lowerComp === 'low') competition = 0.33;
            else if (lowerComp === 'medium') competition = 0.66;
            else if (lowerComp === 'high') competition = 1.0;
            else competition = parseFloat(compVal) || 0;
        }

        return {
            keyword: keyword,
            volume: volume,
            competition: competition,
            cpc: cpc,
            intent: detectIntent(keyword),
            trend: analyzeTrend(item),
            volumeLabel: getVolumeLabel(volume)
        };
    });
}

/**
 * Detect Keyword Intent
 */
function detectIntent(keyword) {
    const k = keyword.toLowerCase();

    if (k.match(/\b(buy|price|cost|cheap|deal|discount|sale|shop)\b/)) return 'transactional';
    if (k.match(/\b(best|top|review|comparison|vs|review|reviews)\b/)) return 'commercial';
    if (k.match(/\b(how|what|why|when|where|guide|tutorial|tips|definition|meaning)\b/)) return 'informational';
    if (k.match(/\b(login|sign up|official|website|app|download)\b/)) return 'navigational';

    return 'informational'; // Default fallback
}

/**
 * Get Volume Label Info
 */
function getVolumeLabel(vol) {
    if (vol >= 50000) return { label: 'Very High', class: 'vol-very-high', icon: '🔥' };
    if (vol >= 10000) return { label: 'High', class: 'vol-high', icon: '⚡' };
    if (vol >= 1000) return { label: 'Medium', class: 'vol-medium', icon: '📊' };
    if (vol >= 100) return { label: 'Low', class: 'vol-low', icon: '🌱' };
    return { label: 'Very Low', class: 'vol-very-low', icon: '📉' };
}

/**
 * Analyze Trend (Mock logic if real data missing)
 */
function analyzeTrend(item) {
    // If API has trend data, use it. Otherwise, assume neutral/stable for now.
    // Some APIs give array of monthly searches key:value
    return '➖';
}

/**
 * Render Table Rows
 */
function renderTable() {
    elements.tableBody.innerHTML = '';

    const intentFilter = elements.filterIntent.value;
    const volumeFilter = elements.filterVolume.value;

    const filteredData = currentData.filter(item => {
        const matchIntent = intentFilter === 'all' || item.intent === intentFilter;
        let matchVolume = true;
        if (volumeFilter === 'high') matchVolume = item.volume >= 1000;
        if (volumeFilter === 'low') matchVolume = item.volume < 1000;

        return matchIntent && matchVolume;
    });

    if (filteredData.length === 0) {
        elements.emptyState.classList.remove('d-none');
        return;
    } else {
        elements.emptyState.classList.add('d-none');
    }

    const html = filteredData.map(item => `
        <tr>
            <td class="ps-4 fw-medium text-dark">${escapeHtml(item.keyword)}</td>
            <td>
                <span class="volume-badge ${item.volumeLabel.class}">
                    ${item.volumeLabel.icon} ${formatNumber(item.volume)}
                </span>
            </td>
            <td>
                <div class="d-flex align-items-center">
                    <span class="me-2">${item.competition.toFixed(2)}</span>
                    <div class="progress" style="width: 50px; height: 6px;">
                        <div class="progress-bar bg-info" role="progressbar" style="width: ${item.competition * 100}%"></div>
                    </div>
                </div>
            </td>
            <td>$${item.cpc.toFixed(2)}</td>
            <td>
                <span class="badge rounded-pill intent-badge bg-${getIntentColor(item.intent)}">
                    ${item.intent}
                </span>
            </td>
            <td class="text-center">${item.trend}</td>
        </tr>
    `).join('');

    elements.tableBody.innerHTML = html;
}

/**
 * Utility Helpers
 */
function sortData(key) {
    sortDirection *= -1;
    currentData.sort((a, b) => {
        if (typeof a[key] === 'string') {
            return sortDirection * a[key].localeCompare(b[key]);
        }
        return sortDirection * (a[key] - b[key]);
    });
    renderTable();
    updateSortIcons(key);
}

function updateSortIcons(activeKey) {
    elements.tableHeaders.forEach(th => {
        const key = th.dataset.sort;
        let icon = '↕';
        if (key === activeKey) {
            icon = sortDirection === 1 ? '↑' : '↓';
        }
        th.textContent = th.textContent.replace(/[↕↑↓]/, icon);
    });
}

function exportToCSV() {
    if (!currentData.length) return;
    const headers = ['Keyword', 'Search Volume', 'Competition', 'CPC', 'Intent'];
    const rows = currentData.map(d => [d.keyword, d.volume, d.competition, d.cpc, d.intent]);

    let csvContent = "data:text/csv;charset=utf-8,"
        + headers.join(",") + "\n"
        + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "keyword_research_data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function copyKeywords() {
    if (!currentData.length) return;
    const text = currentData.map(d => d.keyword).join('\n');
    navigator.clipboard.writeText(text).then(() => {
        const originalText = elements.copyBtn.textContent;
        elements.copyBtn.textContent = '✅ Copied!';
        setTimeout(() => elements.copyBtn.textContent = originalText, 2000);
    });
}

function getIntentColor(intent) {
    const map = {
        'informational': 'info',
        'commercial': 'warning',
        'transactional': 'success',
        'navigational': 'secondary'
    };
    return map[intent] || 'primary';
}

function formatNumber(num) {
    return new Intl.NumberFormat('en-IN').format(num);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showLoading(show) {
    if (show) {
        elements.loading.classList.remove('d-none');
        elements.searchBtn.disabled = true;
    } else {
        elements.loading.classList.add('d-none');
        elements.searchBtn.disabled = false;
    }
}

function showError(msg) {
    elements.errorAlert.textContent = msg;
    elements.errorAlert.classList.remove('d-none');
    elements.loading.classList.add('d-none');
}

function hideError() {
    elements.errorAlert.classList.add('d-none');
}

// Start
init();
