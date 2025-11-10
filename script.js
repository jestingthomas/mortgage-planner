// Default Values - Change these to set different defaults
const DEFAULT_HOME_PRICE = 1300000;
const DEFAULT_DEPOSIT = 130000;
const DEFAULT_INTEREST_RATE = 4.49;
const DEFAULT_LOAN_TERM_YEARS = 30;

// DOM Elements
const homePriceInput = document.getElementById('homePrice');
const depositInput = document.getElementById('deposit');
const homeLoanInput = document.getElementById('homeLoan');
const interestRateInput = document.getElementById('interestRate');
const loanTermInput = document.getElementById('loanTerm');
const loanTermMonthsInput = document.getElementById('loanTermMonths');
const calculateBtn = document.getElementById('calculateBtn');
const scheduleBody = document.getElementById('scheduleBody');
const summaryCard = document.getElementById('summaryCard');
const scheduleCard = document.getElementById('scheduleCard');
const recommendationsCard = document.getElementById('recommendationsCard');
const applyToAllBtn = document.getElementById('applyToAllBtn');
const resetBtn = document.getElementById('resetBtn');
const customApplyBtn = document.getElementById('customApplyBtn');
const customEmiModal = document.getElementById('customEmiModal');
const closeModalBtn = document.querySelector('.close');
const cancelModalBtn = document.getElementById('cancelModalBtn');
const applyCustomEmiBtn = document.getElementById('applyCustomEmiBtn');
const customEmiValue = document.getElementById('customEmiValue');
const rangeInputs = document.getElementById('rangeInputs');
const startMonthInput = document.getElementById('startMonth');
const endMonthInput = document.getElementById('endMonth');

// State
let standardEMI = 0;
let loanData = {};
let scheduleData = [];

// Calculate Home Loan automatically
function updateHomeLoan() {
    const homePrice = parseFloat(homePriceInput.value) || 0;
    const deposit = parseFloat(depositInput.value) || 0;
    const homeLoan = Math.max(0, homePrice - deposit);
    homeLoanInput.value = homeLoan;
}

// Convert years to months
function updateLoanTermMonths() {
    const years = parseFloat(loanTermInput.value) || 0;
    loanTermMonthsInput.value = years * 12;
}

// Calculate standard EMI using the formula
function calculateEMI(principal, annualRate, months) {
    if (principal <= 0 || months <= 0) return 0;
    
    const monthlyRate = annualRate / 12 / 100;
    
    if (monthlyRate === 0) {
        return principal / months;
    }
    
    const emi = principal * monthlyRate * Math.pow(1 + monthlyRate, months) / 
                (Math.pow(1 + monthlyRate, months) - 1);
    
    return emi;
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

// Format months to years and months
function formatMonthsToYearsAndMonths(totalMonths) {
    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;
    
    if (years === 0) {
        return `${months} month${months !== 1 ? 's' : ''}`;
    } else if (months === 0) {
        return `${years} year${years !== 1 ? 's' : ''}`;
    } else {
        return `${years} year${years !== 1 ? 's' : ''} ${months} month${months !== 1 ? 's' : ''}`;
    }
}

// Generate payment schedule
function generateSchedule() {
    const principal = parseFloat(homeLoanInput.value) || 0;
    const annualRate = parseFloat(interestRateInput.value) || 0;
    const months = parseInt(loanTermMonthsInput.value) || 0;
    
    if (principal <= 0 || months <= 0) {
        alert('Please enter valid loan details');
        return;
    }
    
    standardEMI = calculateEMI(principal, annualRate, months);
    const monthlyRate = annualRate / 12 / 100;
    
    loanData = {
        principal,
        annualRate,
        monthlyRate,
        months,
        standardEMI
    };
    
    scheduleData = [];
    let remainingBalance = principal;
    
    for (let month = 1; month <= months; month++) {
        const interest = remainingBalance * monthlyRate;
        const principalPaid = standardEMI - interest;
        remainingBalance = Math.max(0, remainingBalance - principalPaid);
        
        scheduleData.push({
            month,
            pendingPrincipal: month === 1 ? principal : scheduleData[month - 2].remainingBalance,
            emi: standardEMI,
            interest,
            principalPaid,
            remainingBalance
        });
        
        if (remainingBalance === 0) break;
    }
    
    renderSchedule();
    updateSummary();
    generateRecommendations();
    
    summaryCard.style.display = 'block';
    scheduleCard.style.display = 'block';
    recommendationsCard.style.display = 'block';
}

// Render schedule table
function renderSchedule() {
    scheduleBody.innerHTML = '';
    
    scheduleData.forEach((row, index) => {
        const tr = document.createElement('tr');
        if (row.remainingBalance === 0 && index < scheduleData.length - 1) {
            tr.classList.add('paid-off');
        }
        
        // Check if this EMI is modified
        const isModified = Math.abs(row.emi - standardEMI) > 0.01;
        const modifiedClass = isModified ? ' modified' : '';
        
        tr.innerHTML = `
            <td>${row.month}</td>
            <td>${formatCurrency(row.pendingPrincipal)}</td>
            <td>
                <input type="number" 
                       class="emi-input${modifiedClass}" 
                       data-month="${row.month}" 
                       value="${row.emi.toFixed(2)}" 
                       min="0" 
                       step="100">
            </td>
            <td>${formatCurrency(row.interest)}</td>
            <td>${formatCurrency(row.principalPaid)}</td>
            <td>${formatCurrency(row.remainingBalance)}</td>
        `;
        
        scheduleBody.appendChild(tr);
    });
    
    // Add event listeners to EMI inputs
    document.querySelectorAll('.emi-input').forEach(input => {
        input.addEventListener('change', handleEMIChange);
        input.addEventListener('blur', handleEMIChange);
    });
}

// Handle EMI changes
function handleEMIChange(event) {
    const input = event.target;
    const month = parseInt(input.dataset.month);
    const newEMI = parseFloat(input.value) || 0;
    
    // Mark as modified
    if (Math.abs(newEMI - standardEMI) > 0.01) {
        input.classList.add('modified');
    } else {
        input.classList.remove('modified');
    }
    
    recalculateFromMonth(month, newEMI);
}

// Recalculate schedule from a specific month
function recalculateFromMonth(startMonth, newEMI) {
    const monthlyRate = loanData.monthlyRate;
    
    // Update the EMI for the start month
    scheduleData[startMonth - 1].emi = newEMI;
    
    // Recalculate from this month onwards
    for (let i = startMonth - 1; i < scheduleData.length; i++) {
        const row = scheduleData[i];
        const interest = row.pendingPrincipal * monthlyRate;
        const principalPaid = Math.min(row.emi - interest, row.pendingPrincipal);
        const remainingBalance = Math.max(0, row.pendingPrincipal - principalPaid);
        
        row.interest = interest;
        row.principalPaid = principalPaid;
        row.remainingBalance = remainingBalance;
        
        // Update next month's pending principal
        if (i < scheduleData.length - 1) {
            scheduleData[i + 1].pendingPrincipal = remainingBalance;
        }
        
        // If loan is paid off, remove remaining months
        if (remainingBalance === 0) {
            scheduleData = scheduleData.slice(0, i + 1);
            break;
        }
    }
    
    // If loan is not fully paid off, add more months
    let lastRow = scheduleData[scheduleData.length - 1];
    let month = lastRow.month;
    
    while (lastRow.remainingBalance > 0 && month < 1200) { // Safety limit
        month++;
        const pendingPrincipal = lastRow.remainingBalance;
        const interest = pendingPrincipal * monthlyRate;
        const emi = newEMI;
        const principalPaid = Math.min(emi - interest, pendingPrincipal);
        const remainingBalance = Math.max(0, pendingPrincipal - principalPaid);
        
        const newRow = {
            month,
            pendingPrincipal,
            emi,
            interest,
            principalPaid,
            remainingBalance
        };
        
        scheduleData.push(newRow);
        lastRow = newRow;
    }
    
    renderSchedule();
    updateSummary();
}

// Update summary
function updateSummary() {
    const totalInterestStandard = (standardEMI * loanData.months) - loanData.principal;
    const totalPaymentStandard = loanData.principal + totalInterestStandard;
    
    const actualPayoffMonth = scheduleData.length;
    const totalInterestActual = scheduleData.reduce((sum, row) => sum + row.interest, 0);
    const interestSaved = totalInterestStandard - totalInterestActual;
    
    document.getElementById('standardEMI').textContent = formatCurrency(standardEMI);
    document.getElementById('totalInterest').textContent = formatCurrency(totalInterestStandard);
    document.getElementById('totalPayment').textContent = formatCurrency(totalPaymentStandard);
    document.getElementById('actualPayoff').textContent = `${actualPayoffMonth} months (${formatMonthsToYearsAndMonths(actualPayoffMonth)})`;
    document.getElementById('actualInterest').textContent = formatCurrency(totalInterestActual);
    document.getElementById('interestSaved').textContent = formatCurrency(interestSaved);
}

// Generate expert recommendations
function generateRecommendations() {
    const principal = loanData.principal;
    const monthlyRate = loanData.monthlyRate;
    const annualRate = loanData.annualRate;
    
    // Calculate various scenarios
    const extra100 = calculateEMI(principal, annualRate, loanData.months) + 100;
    const extra200 = calculateEMI(principal, annualRate, loanData.months) + 200;
    const extra500 = calculateEMI(principal, annualRate, loanData.months) + 500;
    
    const scenario100 = calculatePayoffMonths(principal, monthlyRate, extra100);
    const scenario200 = calculatePayoffMonths(principal, monthlyRate, extra200);
    const scenario500 = calculatePayoffMonths(principal, monthlyRate, extra500);
    
    const recommendations = [
        {
            icon: '🎯',
            title: 'Increase Your Monthly Payment',
            content: `Even small increases make a big difference:<br>
                     • Extra $100/month: Pay off in ${scenario100.months} months (${formatMonthsToYearsAndMonths(scenario100.months)}), save ${formatCurrency(scenario100.saved)}<br>
                     • Extra $200/month: Pay off in ${scenario200.months} months (${formatMonthsToYearsAndMonths(scenario200.months)}), save ${formatCurrency(scenario200.saved)}<br>
                     • Extra $500/month: Pay off in ${scenario500.months} months (${formatMonthsToYearsAndMonths(scenario500.months)}), save ${formatCurrency(scenario500.saved)}`
        },
        {
            icon: '💡',
            title: 'Make Bi-Weekly Payments',
            content: `Instead of monthly payments, pay half your EMI every two weeks. You'll make 26 half-payments (13 full payments) per year instead of 12, shaving years off your loan.`
        },
        {
            icon: '🎁',
            title: 'Use Windfalls Wisely',
            content: `Apply bonuses, tax refunds, or unexpected income directly to your principal. Even one-time payments can significantly reduce your interest burden.`
        },
        {
            icon: '📊',
            title: 'Refinance When Rates Drop',
            content: `If interest rates drop by 1% or more, consider refinancing. At your current rate of ${annualRate.toFixed(2)}%, even a 0.5% reduction could save thousands.`
        },
        {
            icon: '🔄',
            title: 'Round Up Your Payments',
            content: `Round your EMI up to the nearest $100 or $500. This painless strategy can cut years off your mortgage without straining your budget.`
        },
        {
            icon: '⚖️',
            title: 'Balance Investments vs. Prepayment',
            content: `If your mortgage rate is ${annualRate.toFixed(2)}%, compare this to potential investment returns. Generally, paying off high-interest debt (>5-6%) is a guaranteed return.`
        }
    ];
    
    const recommendationsList = document.getElementById('recommendationsList');
    recommendationsList.innerHTML = recommendations.map(rec => `
        <div class="recommendation-item">
            <h3>${rec.icon} ${rec.title}</h3>
            <p>${rec.content}</p>
        </div>
    `).join('');
}

// Calculate payoff months for a given EMI
function calculatePayoffMonths(principal, monthlyRate, emi) {
    let balance = principal;
    let months = 0;
    let totalInterest = 0;
    
    while (balance > 0 && months < 1200) {
        const interest = balance * monthlyRate;
        const principalPaid = Math.min(emi - interest, balance);
        balance -= principalPaid;
        totalInterest += interest;
        months++;
    }
    
    const standardTotal = (standardEMI * loanData.months) - loanData.principal;
    const saved = standardTotal - totalInterest;
    
    return {
        months,
        saved
    };
}

// Apply current EMI to all remaining months
function applyToAll() {
    // Find the first modified input, or use the first input if none are modified
    let targetInput = document.querySelector('.emi-input.modified');
    if (!targetInput) {
        targetInput = document.querySelector('.emi-input');
    }
    if (!targetInput) return;
    
    const currentEMI = parseFloat(targetInput.value) || standardEMI;
    
    // Apply to all EMI inputs
    document.querySelectorAll('.emi-input').forEach(input => {
        input.value = currentEMI.toFixed(2);
        // Mark as modified if different from standard
        if (Math.abs(currentEMI - standardEMI) > 0.01) {
            input.classList.add('modified');
        } else {
            input.classList.remove('modified');
        }
    });
    
    recalculateFromMonth(1, currentEMI);
}

// Reset to standard EMI
function resetSchedule() {
    generateSchedule();
}

// Initialize default values
function initializeDefaults() {
    homePriceInput.value = DEFAULT_HOME_PRICE;
    depositInput.value = DEFAULT_DEPOSIT;
    interestRateInput.value = DEFAULT_INTEREST_RATE;
    loanTermInput.value = DEFAULT_LOAN_TERM_YEARS;
    updateHomeLoan();
    updateLoanTermMonths();
}

// Modal Functions
function openCustomEmiModal() {
    // Set default EMI value to standard EMI
    customEmiValue.value = standardEMI.toFixed(2);
    
    // Set max values for range inputs
    endMonthInput.max = scheduleData.length;
    startMonthInput.max = scheduleData.length;
    endMonthInput.value = scheduleData.length;
    
    customEmiModal.classList.add('show');
}

function closeCustomEmiModal() {
    customEmiModal.classList.remove('show');
}

function toggleRangeInputs() {
    const rangeRadio = document.querySelector('input[name="applyRange"][value="range"]');
    if (rangeRadio.checked) {
        rangeInputs.style.display = 'grid';
    } else {
        rangeInputs.style.display = 'none';
    }
}

function applyCustomEmi() {
    const emiValue = parseFloat(customEmiValue.value);
    
    if (!emiValue || emiValue <= 0) {
        alert('Please enter a valid EMI amount');
        return;
    }
    
    const applyToAll = document.querySelector('input[name="applyRange"][value="all"]').checked;
    
    if (applyToAll) {
        // Apply to all months
        scheduleData.forEach(row => {
            row.emi = emiValue;
        });
        recalculateFromMonth(1, emiValue);
    } else {
        // Apply to range
        const startMonth = parseInt(startMonthInput.value);
        const endMonth = parseInt(endMonthInput.value);
        
        if (startMonth < 1 || endMonth > scheduleData.length || startMonth > endMonth) {
            alert(`Please enter a valid range (1 to ${scheduleData.length})`);
            return;
        }
        
        // Apply EMI to the specified range
        for (let i = startMonth - 1; i < endMonth && i < scheduleData.length; i++) {
            scheduleData[i].emi = emiValue;
        }
        
        recalculateFromMonth(startMonth, emiValue);
    }
    
    closeCustomEmiModal();
}

// Event Listeners
homePriceInput.addEventListener('input', updateHomeLoan);
depositInput.addEventListener('input', updateHomeLoan);
loanTermInput.addEventListener('input', updateLoanTermMonths);
calculateBtn.addEventListener('click', generateSchedule);
applyToAllBtn.addEventListener('click', applyToAll);
resetBtn.addEventListener('click', resetSchedule);
customApplyBtn.addEventListener('click', openCustomEmiModal);
closeModalBtn.addEventListener('click', closeCustomEmiModal);
cancelModalBtn.addEventListener('click', closeCustomEmiModal);
applyCustomEmiBtn.addEventListener('click', applyCustomEmi);

// Toggle range inputs when radio changes
document.querySelectorAll('input[name="applyRange"]').forEach(radio => {
    radio.addEventListener('change', toggleRangeInputs);
});

// Close modal when clicking outside
customEmiModal.addEventListener('click', (e) => {
    if (e.target === customEmiModal) {
        closeCustomEmiModal();
    }
});

// Initialize
initializeDefaults();
