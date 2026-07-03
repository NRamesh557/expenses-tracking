// SmartSpend AI Expense Tracker // Core Logic & Interactive Engine

document.addEventListener('DOMContentLoaded', () => {
  // --- STATE ---
  let state = {
    expenses: JSON.parse(localStorage.getItem('ss_expenses')) || [],
    budgets: JSON.parse(localStorage.getItem('ss_budgets')) || {
      Food: 300,
      Shopping: 200,
      Transport: 150,
      Utilities: 250,
      Entertainment: 100,
      Others: 100
    },
    apiKey: localStorage.getItem('ss_api_key') || '',
    model: localStorage.getItem('ss_model') || 'gemini-2.5-flash',
    currency: localStorage.getItem('ss_currency') || '$',
    tips: JSON.parse(localStorage.getItem('ss_tips')) || []
  };

  // --- CATEGORIES DEFINITION & STYLE CONFIG ---
  const CATEGORY_META = {
    Food: { color: 'hsl(142, 70%, 50%)', class: 'badge-food' },
    Shopping: { color: 'hsl(265, 88%, 64%)', class: 'badge-shopping' },
    Transport: { color: 'hsl(190, 90%, 50%)', class: 'badge-transport' },
    Utilities: { color: 'hsl(40, 95%, 55%)', class: 'badge-utilities' },
    Entertainment: { color: 'hsl(327, 85%, 60%)', class: 'badge-entertainment' },
    Others: { color: 'hsl(215, 16%, 60%)', class: 'badge-others' }
  };

  // --- UI ELEMENTS ---
  const el = {
    plainTextInput: document.getElementById('plain-text-input'),
    processBtn: document.getElementById('process-btn'),
    loadingIndicator: document.getElementById('loading-indicator'),
    apiStatus: document.getElementById('api-status'),
    settingsBtn: document.getElementById('settings-btn'),
    settingsModal: document.getElementById('settings-modal'),
    closeSettingsBtn: document.getElementById('close-settings-btn'),
    saveSettingsBtn: document.getElementById('save-settings-btn'),
    testApiBtn: document.getElementById('test-api-btn'),
    geminiApiKeyInput: document.getElementById('gemini-api-key'),
    toggleKeyVisBtn: document.getElementById('toggle-key-visibility'),
    geminiModelSelect: document.getElementById('gemini-model'),
    currencyInput: document.getElementById('monthly-currency'),
    
    // Stats
    statTotalSpent: document.getElementById('stat-total-spent'),
    statActiveBudgets: document.getElementById('stat-active-budgets'),
    statBudgetIcon: document.getElementById('stat-budget-icon'),
    statBudgetSub: document.getElementById('stat-budget-sub'),
    statLoggedItems: document.getElementById('stat-logged-items'),
    
    // Tips
    tipsContainer: document.getElementById('tips-container'),
    
    // Budgets
    addBudgetBtn: document.getElementById('add-budget-btn'),
    budgetsContainer: document.getElementById('budgets-progress-container'),
    budgetModal: document.getElementById('budget-modal'),
    closeBudgetBtn: document.getElementById('close-budget-btn'),
    cancelBudgetBtn: document.getElementById('cancel-budget-btn'),
    saveBudgetBtn: document.getElementById('save-budget-btn'),
    deleteBudgetBtn: document.getElementById('delete-budget-btn'),
    budgetCategorySelect: document.getElementById('budget-category'),
    budgetLimitInput: document.getElementById('budget-limit'),
    
    // Ledger
    ledgerItems: document.getElementById('ledger-items'),
    emptyLedger: document.getElementById('empty-ledger'),
    searchLedger: document.getElementById('search-ledger'),
    filterCategory: document.getElementById('filter-category'),
    exportCsvBtn: document.getElementById('export-csv-btn'),
    clearAllBtn: document.getElementById('clear-all-btn'),
    
    // Charts
    categoryDonutChart: document.getElementById('category-donut-chart'),
    donutTotalVal: document.getElementById('donut-total-val'),
    chartLegend: document.getElementById('chart-legend'),
    spendingTrendChart: document.getElementById('spending-trend-chart'),
    lineChartLabels: document.getElementById('line-chart-labels')
  };

  // --- INITIALIZATION ---
  function init() {
    updateApiBadge();
    populateCategorySelectors();
    renderAll();
    setupEventListeners();
  }

  // --- STORAGE SAVERS ---
  function saveExpenses() {
    localStorage.setItem('ss_expenses', JSON.stringify(state.expenses));
  }

  function saveBudgets() {
    localStorage.setItem('ss_budgets', JSON.stringify(state.budgets));
  }

  function saveTips() {
    localStorage.setItem('ss_tips', JSON.stringify(state.tips));
  }

  // --- RENDERING ENGINE ---
  function renderAll() {
    renderStats();
    renderTips();
    renderBudgets();
    renderLedger();
    renderDonutChart();
    renderLineChart();
  }

  // 1. Stats Rendering
  function renderStats() {
    const total = state.expenses.reduce((sum, item) => sum + item.amount, 0);
    el.statTotalSpent.innerText = formatMoney(total);
    el.statLoggedItems.innerText = state.expenses.length;

    // Budget compliance stats
    const categoriesWithBudgets = Object.keys(state.budgets);
    let exceededCount = 0;
    let totalActive = categoriesWithBudgets.length;

    categoriesWithBudgets.forEach(cat => {
      const spent = state.expenses
        .filter(item => item.category.toLowerCase() === cat.toLowerCase())
        .reduce((sum, item) => sum + item.amount, 0);
      if (spent > state.budgets[cat]) {
        exceededCount++;
      }
    });

    el.statActiveBudgets.innerText = `${totalActive - exceededCount}/${totalActive}`;
    if (exceededCount > 0) {
      el.statBudgetIcon.innerText = '⚠️';
      el.statBudgetIcon.className = 'stat-icon-wrapper text-warning';
      el.statBudgetSub.innerText = `${exceededCount} budget${exceededCount > 1 ? 's' : ''} exceeded`;
      el.statBudgetSub.className = 'stat-sub text-dang';
    } else {
      el.statBudgetIcon.innerText = '🛡️';
      el.statBudgetIcon.className = 'stat-icon-wrapper text-success';
      el.statBudgetSub.innerText = 'All limits safe';
      el.statBudgetSub.className = 'stat-sub';
    }
  }

  // 2. Budget Bars Rendering
  function renderBudgets() {
    el.budgetsContainer.innerHTML = '';
    
    Object.keys(state.budgets).forEach(category => {
      const limit = state.budgets[category];
      const spent = state.expenses
        .filter(item => item.category.toLowerCase() === category.toLowerCase())
        .reduce((sum, item) => sum + item.amount, 0);
      
      const percent = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
      const displayPercent = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      
      let fillClass = 'fill-safe';
      let textClass = 'text-safe';
      if (percent >= 100) {
        fillClass = 'fill-danger';
        textClass = 'text-dang';
      } else if (percent >= 75) {
        fillClass = 'fill-warning';
        textClass = 'text-warn';
      }

      const barHtml = `
        <div class="budget-bar-wrapper" data-category="${category}">
          <div class="budget-info">
            <span class="budget-cat">${category}</span>
            <span class="budget-amount"><strong>${formatMoney(spent)}</strong> of ${formatMoney(limit)}</span>
          </div>
          <div class="budget-progress-track">
            <div class="budget-progress-fill ${fillClass}" style="width: ${percent}%"></div>
          </div>
          <span class="budget-percentage ${textClass}">${displayPercent}% Used</span>
        </div>
      `;
      el.budgetsContainer.insertAdjacentHTML('beforeend', barHtml);
    });

    // Add click handler to budget bars for quick editing
    document.querySelectorAll('.budget-bar-wrapper').forEach(bar => {
      bar.addEventListener('click', () => {
        const cat = bar.dataset.category;
        openBudgetModal(cat, state.budgets[cat]);
      });
    });
  }

  // 3. AI Tips Rendering
  function renderTips() {
    if (state.tips.length === 0) {
      el.tipsContainer.innerHTML = `
        <div class="empty-tips">
          <p>No tips available yet. Add some expenses in plain text above, and the AI agent will analyze them to provide smart savings advice here!</p>
        </div>
      `;
      return;
    }

    let tipsHtml = '<div class="tips-list">';
    state.tips.forEach(tipItem => {
      const cleanCat = tipItem.category.charAt(0).toUpperCase() + tipItem.category.slice(1).toLowerCase();
      tipsHtml += `
        <div class="tip-item">
          <span class="tip-bullet">💡</span>
          <div>
            <p class="tip-text">${escapeHtml(tipItem.tip)}</p>
            <span class="tip-category-badge">${escapeHtml(cleanCat)}</span>
          </div>
        </div>
      `;
    });
    tipsHtml += '</div>';
    el.tipsContainer.innerHTML = tipsHtml;
  }

  // 4. Ledger Ledger Items List
  function renderLedger() {
    const searchText = el.searchLedger.value.toLowerCase().trim();
    const filterCat = el.filterCategory.value;
    
    // Sort chronological descending
    let filtered = [...state.expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filterCat !== 'all') {
      filtered = filtered.filter(item => item.category.toLowerCase() === filterCat.toLowerCase());
    }

    if (searchText !== '') {
      filtered = filtered.filter(item => item.description.toLowerCase().includes(searchText));
    }

    el.ledgerItems.innerHTML = '';

    if (filtered.length === 0) {
      el.emptyLedger.style.display = 'block';
      return;
    }

    el.emptyLedger.style.display = 'none';

    filtered.forEach(item => {
      const row = document.createElement('tr');
      const catMeta = CATEGORY_META[item.category] || CATEGORY_META['Others'];
      
      row.innerHTML = `
        <td class="date-col">${formatDate(item.date)}</td>
        <td>${escapeHtml(item.description)}</td>
        <td><span class="badge ${catMeta.class}">${item.category}</span></td>
        <td class="amount-col">${formatMoney(item.amount)}</td>
        <td style="text-align: center;">
          <button class="btn-delete-row" data-id="${item.id}" title="Delete expense">&times;</button>
        </td>
      `;
      el.ledgerItems.appendChild(row);
    });

    // Delete handlers
    document.querySelectorAll('.btn-delete-row').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.target.dataset.id;
        deleteExpense(id);
      });
    });
  }

  // 5. SVG Doughnut Chart Renderer
  function renderDonutChart() {
    // Clear chart
    el.categoryDonutChart.innerHTML = '';
    el.chartLegend.innerHTML = '';
    
    const totals = {};
    let grandTotal = 0;
    
    state.expenses.forEach(item => {
      const cat = item.category || 'Others';
      totals[cat] = (totals[cat] || 0) + item.amount;
      grandTotal += item.amount;
    });

    el.donutTotalVal.innerText = formatMoney(grandTotal);

    if (grandTotal === 0) {
      // Empty grey circle
      const placeholder = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      placeholder.setAttribute('class', 'donut-slice');
      placeholder.setAttribute('cx', '100');
      placeholder.setAttribute('cy', '100');
      placeholder.setAttribute('r', '70');
      placeholder.setAttribute('stroke', 'rgba(255,255,255,0.05)');
      placeholder.setAttribute('stroke-dasharray', '439.8');
      placeholder.setAttribute('stroke-dashoffset', '0');
      el.categoryDonutChart.appendChild(placeholder);
      
      el.chartLegend.innerHTML = '<div class="empty-tips">No expense details</div>';
      return;
    }

    // SVG parameters
    const r = 70;
    const c = 2 * Math.PI * r; // Circumference = 439.82
    let accumulatedPercent = 0;

    Object.keys(CATEGORY_META).forEach(cat => {
      const amount = totals[cat] || 0;
      if (amount === 0) return;

      const percent = amount / grandTotal;
      const strokeLength = percent * c;
      const strokeOffset = c - strokeLength + (accumulatedPercent * c);
      
      const slice = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      slice.setAttribute('class', 'donut-slice');
      slice.setAttribute('cx', '100');
      slice.setAttribute('cy', '100');
      slice.setAttribute('r', r.toString());
      slice.setAttribute('stroke', CATEGORY_META[cat].color);
      slice.setAttribute('stroke-dasharray', c.toFixed(2));
      slice.setAttribute('stroke-dashoffset', strokeOffset.toFixed(2));
      slice.setAttribute('title', `${cat}: ${formatMoney(amount)}`);
      
      // Simple tooltip overlay simulation
      slice.addEventListener('mouseover', () => {
        el.donutTotalVal.innerText = formatMoney(amount);
        el.donutTotalVal.style.color = CATEGORY_META[cat].color;
        document.querySelector('.donut-title').innerText = cat;
      });

      slice.addEventListener('mouseout', () => {
        el.donutTotalVal.innerText = formatMoney(grandTotal);
        el.donutTotalVal.style.color = 'var(--text-primary)';
        document.querySelector('.donut-title').innerText = 'Total';
      });

      el.categoryDonutChart.appendChild(slice);
      
      // Legend Item
      const displayPercent = Math.round(percent * 100);
      const legendItem = document.createElement('div');
      legendItem.className = 'legend-item';
      legendItem.innerHTML = `
        <span class="legend-color" style="background-color: ${CATEGORY_META[cat].color}"></span>
        <span>${cat}</span>
        <span class="legend-percent">${displayPercent}%</span>
      `;
      
      legendItem.addEventListener('mouseenter', () => {
        slice.dispatchEvent(new Event('mouseover'));
      });
      legendItem.addEventListener('mouseleave', () => {
        slice.dispatchEvent(new Event('mouseout'));
      });

      el.chartLegend.appendChild(legendItem);

      accumulatedPercent -= percent; // Rotates backwards (CW drawing)
    });
  }

  // 6. SVG Line Chart Renderer (Daily trends)
  function renderLineChart() {
    el.spendingTrendChart.innerHTML = '';
    el.lineChartLabels.innerHTML = '';

    if (state.expenses.length === 0) {
      // Empty grid
      el.spendingTrendChart.innerHTML = `
        <line class="trend-grid-line" x1="0" y1="100" x2="500" y2="100"></line>
        <text x="250" y="100" fill="var(--text-muted)" text-anchor="middle" font-size="12">No data recorded</text>
      `;
      return;
    }

    // Group costs by date
    const dateMap = {};
    state.expenses.forEach(item => {
      const dateStr = item.date;
      dateMap[dateStr] = (dateMap[dateStr] || 0) + item.amount;
    });

    // Sort active dates
    const sortedDates = Object.keys(dateMap).sort((a, b) => new Date(a) - new Date(b));
    
    // We display up to 7 distinct days of expenditure. If fewer than 2 days, pad with mock dates for visual lines.
    let chartData = sortedDates.map(date => ({
      date: date,
      amount: dateMap[date]
    }));

    if (chartData.length === 1) {
      // Pad to the left with zero for rendering line
      const prevDate = new Date(chartData[0].date);
      prevDate.setDate(prevDate.getDate() - 1);
      chartData.unshift({
        date: prevDate.toISOString().split('T')[0],
        amount: 0
      });
    }

    // Limit to latest 7 points for design spacing
    if (chartData.length > 7) {
      chartData = chartData.slice(-7);
    }

    const maxVal = Math.max(...chartData.map(d => d.amount)) * 1.15 || 100; // 15% headroom

    // Render SVG grid lines & gradient definition
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <linearGradient id="trend-gradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.25"></stop>
        <stop offset="100%" stop-color="var(--primary)" stop-opacity="0.0"></stop>
      </linearGradient>
    `;
    el.spendingTrendChart.appendChild(defs);

    // Draw horizontal grid lines (Y-axis intervals)
    for (let i = 0.25; i <= 1; i += 0.25) {
      const yPos = 200 - (i * 170); // leaves padding top/bottom
      const grid = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      grid.setAttribute('class', 'trend-grid-line');
      grid.setAttribute('x1', '0');
      grid.setAttribute('y1', yPos.toString());
      grid.setAttribute('x2', '500');
      grid.setAttribute('y2', yPos.toString());
      el.spendingTrendChart.appendChild(grid);
    }

    // Map data values to SVG viewport points (Width: 500, Height: 200)
    // Left edge: x=10, Right edge: x=490. Top margin: y=20, Bottom margin: y=180.
    const pointsCount = chartData.length;
    const paddingX = 20;
    const paddingY = 20;
    const graphWidth = 500 - (paddingX * 2);
    const graphHeight = 200 - (paddingY * 2);

    const coords = chartData.map((d, index) => {
      const x = paddingX + (index * (graphWidth / (pointsCount - 1)));
      // SVG Y coordinates start at 0 (top), so invert
      const y = 200 - paddingY - ((d.amount / maxVal) * graphHeight);
      return { x, y, val: d.amount, date: d.date };
    });

    // Build polyline points string
    const polylinePoints = coords.map(c => `${c.x},${c.y}`).join(' ');

    // Build closed path for gradient fill
    const areaPoints = `${coords[0].x},180 ${polylinePoints} ${coords[pointsCount-1].x},180`;

    // Append Area SVG
    const areaPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    areaPath.setAttribute('class', 'trend-area');
    areaPath.setAttribute('d', `M ${areaPoints} Z`);
    el.spendingTrendChart.appendChild(areaPath);

    // Append Polyline Line SVG
    const trendLine = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    trendLine.setAttribute('class', 'trend-line');
    trendLine.setAttribute('points', polylinePoints);
    el.spendingTrendChart.appendChild(trendLine);

    // Append data points (circles) & tooltips
    coords.forEach(pt => {
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('class', 'trend-point');
      circle.setAttribute('cx', pt.x.toString());
      circle.setAttribute('cy', pt.y.toString());
      
      const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      title.textContent = `${formatDate(pt.date)}: ${formatMoney(pt.val)}`;
      circle.appendChild(title);
      
      el.spendingTrendChart.appendChild(circle);
    });

    // Append labels in the container beneath SVG
    chartData.forEach(d => {
      const label = document.createElement('span');
      label.innerText = formatDateShort(d.date);
      el.lineChartLabels.appendChild(label);
    });
  }

  // --- ACTIONS & UTILS ---

  function deleteExpense(id) {
    state.expenses = state.expenses.filter(item => item.id !== id);
    saveExpenses();
    renderAll();
  }

  function exportCSV() {
    if (state.expenses.length === 0) {
      alert('No data to export!');
      return;
    }

    const headers = ['Date', 'Description', 'Category', 'Amount'];
    const rows = state.expenses.map(item => [
      item.date,
      // Wrap description in quotes if it contains commas
      item.description.includes(',') ? `"${item.description}"` : item.description,
      item.category,
      item.amount.toFixed(2)
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `smartspend_ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // --- API AGENT CALLER ---

  async function processPlainTextInput() {
    const text = el.plainTextInput.value.trim();
    if (text === '') return;

    if (!state.apiKey) {
      alert('Missing API Key! Click the "Configure" button to enter your Google Gemini API key first.');
      openSettingsModal();
      return;
    }

    // Toggle loading
    el.processBtn.disabled = true;
    el.loadingIndicator.style.display = 'flex';

    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const categoriesList = Object.keys(CATEGORY_META).join(', ');

      const systemPrompt = `You are a financial AI agent. Parse this text log of daily transactions. Extract all items purchased.
Today's date is: ${todayStr}.

Return STRICTLY a JSON object representing the parsed transactions. Do not include markdown code block syntax (like \`\`\`json). Return raw JSON.

JSON Structure:
{
  "expenses": [
    {
      "description": "Short name of item/service bought",
      "amount": 12.50, // Floating point value
      "category": "Exactly one of: ${categoriesList}",
      "date": "YYYY-MM-DD" // Extract date context if present, otherwise default to: ${todayStr}
    }
  ],
  "savingsTips": [
    {
      "category": "One of: ${categoriesList}",
      "tip": "A short, clever saving observation or tip tailored directly to this log"
    }
  ]
}

Ensure all category fields strictly match: Food, Shopping, Transport, Utilities, Entertainment, or Others. Default to 'Others' if completely unclear. Always represent costs as floats.`;

      // API request to Gemini
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${state.model}:generateContent?key=${state.apiKey}`;
      const payload = {
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nUser Input Text:\n"${text}"` }]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json"
        }
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const resData = await response.json();
      
      // Parse output
      const jsonText = resData.candidates[0].content.parts[0].text;
      const parsed = JSON.parse(jsonText.trim());

      if (parsed.expenses && Array.isArray(parsed.expenses)) {
        // Hydrate expenses with unique IDs
        const newExpenses = parsed.expenses.map(e => ({
          id: Math.random().toString(36).substring(2, 11),
          description: e.description || 'Expense Item',
          amount: parseFloat(e.amount) || 0,
          category: validateCategory(e.category),
          date: e.date || todayStr
        }));

        state.expenses = [...state.expenses, ...newExpenses];
        saveExpenses();
      }

      if (parsed.savingsTips && Array.isArray(parsed.savingsTips)) {
        // Overwrite or append tips (we will keep up to 4 latest tips)
        const validatedTips = parsed.savingsTips.map(t => ({
          category: validateCategory(t.category),
          tip: t.tip || ''
        })).filter(t => t.tip !== '');

        state.tips = [...validatedTips, ...state.tips].slice(0, 4);
        saveTips();
      }

      // Reset text input
      el.plainTextInput.value = '';
      
      // Success feedback animation on parsing orb
      const orb = document.querySelector('.agent-orb');
      orb.style.boxShadow = '0 0 30px var(--success)';
      setTimeout(() => { orb.style.boxShadow = 'none'; }, 1000);

      renderAll();

    } catch (err) {
      console.error(err);
      alert(`AI Parsing failed: ${err.message}. Please double check your API key, connection, or text format.`);
    } finally {
      el.processBtn.disabled = false;
      el.loadingIndicator.style.display = 'none';
    }
  }

  // Test API key viability
  async function testApiKeyConnection() {
    const key = el.geminiApiKeyInput.value.trim();
    const model = el.geminiModelSelect.value;
    
    if (!key) {
      alert('Please type in a key first.');
      return;
    }

    el.testApiBtn.disabled = true;
    el.testApiBtn.innerText = 'Connecting...';

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
      const payload = {
        contents: [{ parts: [{ text: "Respond with the word OK." }] }]
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        alert('Connection Successful! Your Gemini API key is valid.');
      } else {
        const errData = await res.json();
        throw new Error(errData.error?.message || 'Verification failed');
      }
    } catch (err) {
      alert(`Connection failed: ${err.message}`);
    } finally {
      el.testApiBtn.disabled = false;
      el.testApiBtn.innerText = 'Test Connection';
    }
  }

  // --- MODAL UTILS & CONFIGS ---

  function openSettingsModal() {
    el.geminiApiKeyInput.value = state.apiKey;
    el.geminiModelSelect.value = state.model;
    el.currencyInput.value = state.currency;
    el.settingsModal.classList.add('active');
  }

  function closeSettingsModal() {
    el.settingsModal.classList.remove('active');
  }

  function saveSettings() {
    state.apiKey = el.geminiApiKeyInput.value.trim();
    state.model = el.geminiModelSelect.value;
    state.currency = el.currencyInput.value.trim() || '$';

    localStorage.setItem('ss_api_key', state.apiKey);
    localStorage.setItem('ss_model', state.model);
    localStorage.setItem('ss_currency', state.currency);

    updateApiBadge();
    closeSettingsModal();
    renderAll();
  }

  function updateApiBadge() {
    if (state.apiKey) {
      el.apiStatus.className = 'api-status-badge status-connected';
      el.apiStatus.querySelector('.status-label').innerText = 'API Connected';
    } else {
      el.apiStatus.className = 'api-status-badge status-missing';
      el.apiStatus.querySelector('.status-label').innerText = 'API Key Missing';
    }
  }

  // Budget configuration modal editing
  let activeBudgetCategory = null;

  function openBudgetModal(category = 'Food', currentLimit = 0) {
    activeBudgetCategory = category;
    el.budgetCategorySelect.value = category;
    el.budgetCategorySelect.disabled = false;
    
    el.budgetLimitInput.value = currentLimit || '';
    el.deleteBudgetBtn.style.display = currentLimit > 0 ? 'inline-flex' : 'none';
    
    el.budgetModal.classList.add('active');
  }

  function closeBudgetModal() {
    el.budgetModal.classList.remove('active');
    activeBudgetCategory = null;
  }

  function saveBudget() {
    const category = el.budgetCategorySelect.value;
    const limit = parseFloat(el.budgetLimitInput.value) || 0;

    if (limit <= 0) {
      alert('Limit must be greater than zero.');
      return;
    }

    state.budgets[category] = limit;
    saveBudgets();
    closeBudgetModal();
    renderAll();
  }

  function deleteBudget() {
    if (activeBudgetCategory) {
      delete state.budgets[activeBudgetCategory];
      saveBudgets();
    }
    closeBudgetModal();
    renderAll();
  }

  // --- EVENT LISTENERS ---
  function setupEventListeners() {
    // Settings events
    el.settingsBtn.addEventListener('click', openSettingsModal);
    el.closeSettingsBtn.addEventListener('click', closeSettingsModal);
    el.saveSettingsBtn.addEventListener('click', saveSettings);
    el.testApiBtn.addEventListener('click', testApiKeyConnection);
    el.settingsModal.addEventListener('click', (e) => {
      if (e.target === el.settingsModal) closeSettingsModal();
    });

    el.toggleKeyVisBtn.addEventListener('click', () => {
      const type = el.geminiApiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
      el.geminiApiKeyInput.setAttribute('type', type);
      el.toggleKeyVisBtn.innerText = type === 'password' ? '👁️' : '🔒';
    });

    // Budget events
    el.addBudgetBtn.addEventListener('click', () => openBudgetModal('Food', 0));
    el.closeBudgetBtn.addEventListener('click', closeBudgetModal);
    el.cancelBudgetBtn.addEventListener('click', closeBudgetModal);
    el.saveBudgetBtn.addEventListener('click', saveBudget);
    el.deleteBudgetBtn.addEventListener('click', deleteBudget);
    el.budgetModal.addEventListener('click', (e) => {
      if (e.target === el.budgetModal) closeBudgetModal();
    });

    // Parse events
    el.processBtn.addEventListener('click', processPlainTextInput);
    el.plainTextInput.addEventListener('keypress', (e) => {
      // Cmd/Ctrl + Enter triggers processing
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        processPlainTextInput();
      }
    });

    // Chips examples
    document.querySelectorAll('.btn-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        el.plainTextInput.value = chip.dataset.text;
        el.plainTextInput.focus();
      });
    });

    // Ledger filters
    el.searchLedger.addEventListener('input', renderLedger);
    el.filterCategory.addEventListener('change', renderLedger);
    el.exportCsvBtn.addEventListener('click', exportCSV);
    el.clearAllBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to permanently clear all transaction logs?')) {
        state.expenses = [];
        state.tips = [];
        saveExpenses();
        saveTips();
        renderAll();
      }
    });
  }

  // --- HELPERS ---

  function validateCategory(catName) {
    if (!catName) return 'Others';
    const clean = catName.trim().charAt(0).toUpperCase() + catName.trim().slice(1).toLowerCase();
    return Object.keys(CATEGORY_META).includes(clean) ? clean : 'Others';
  }

  function populateCategorySelectors() {
    // Filter Ledger Select
    el.filterCategory.innerHTML = '<option value="all">All Categories</option>';
    Object.keys(CATEGORY_META).forEach(cat => {
      el.filterCategory.insertAdjacentHTML('beforeend', `<option value="${cat}">${cat}</option>`);
    });

    // Set Budget Select
    el.budgetCategorySelect.innerHTML = '';
    Object.keys(CATEGORY_META).forEach(cat => {
      el.budgetCategorySelect.insertAdjacentHTML('beforeend', `<option value="${cat}">${cat}</option>`);
    });
  }

  function formatMoney(amount) {
    return `${state.currency}${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  }

  function formatDateShort(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    const month = date.toLocaleString('en', { month: 'short' });
    const day = date.getDate();
    return `${month} ${day}`;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // --- START APP ---
  init();
});
