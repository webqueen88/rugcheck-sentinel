// Configuration
const CONFIG = {
  ETHERSCAN_API: 'https://api.etherscan.io/api',
  ETHERSCAN_KEY: 'YourEtherscanAPIKey', // Free tier available
  RPC_URL: 'https://eth-mainnet.g.alchemy.com/v2/demo',
  NETWORK: 'mainnet'
};

// State
let walletConnected = false;
let walletAddress = null;
let currentAnalysis = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  checkWalletConnection();
});

function setupEventListeners() {
  document.getElementById('connectWalletBtn').addEventListener('click', connectWallet);
  document.getElementById('analyzeBtn').addEventListener('click', analyzeToken);
  document.getElementById('contractInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') analyzeToken();
  });
}

// Wallet Connection
async function connectWallet() {
  try {
    if (typeof window.ethereum === 'undefined') {
      showError('MetaMask or Web3 wallet not detected. Please install MetaMask.');
      return;
    }

    const accounts = await window.ethereum.request({
      method: 'eth_requestAccounts'
    });

    walletAddress = accounts[0];
    walletConnected = true;
    updateWalletUI();
    document.getElementById('contractInput').disabled = false;
    document.getElementById('analyzeBtn').disabled = false;

  } catch (error) {
    showError(`Wallet connection failed: ${error.message}`);
  }
}

function checkWalletConnection() {
  if (typeof window.ethereum !== 'undefined') {
    window.ethereum.request({ method: 'eth_accounts' }).then(accounts => {
      if (accounts.length > 0) {
        walletAddress = accounts[0];
        walletConnected = true;
        updateWalletUI();
        document.getElementById('contractInput').disabled = false;
        document.getElementById('analyzeBtn').disabled = false;
      }
    });
  }
}

function updateWalletUI() {
  const status = document.getElementById('walletStatus');
  const btn = document.getElementById('connectWalletBtn');
  const addrDiv = document.getElementById('walletAddress');

  if (walletConnected) {
    status.classList.add('connected');
    status.innerHTML = `<div class="status-dot active"></div><span>Connected</span>`;
    btn.textContent = 'Disconnect';
    btn.onclick = disconnectWallet;
    addrDiv.textContent = `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`;
  }
}

function disconnectWallet() {
  walletConnected = false;
  walletAddress = null;
  updateWalletUI();
  document.getElementById('contractInput').disabled = true;
  document.getElementById('analyzeBtn').disabled = true;
  document.getElementById('contractInput').value = '';
}

// Token Analysis
async function analyzeToken() {
  const contractAddress = document.getElementById('contractInput').value.trim();

  if (!contractAddress) {
    showError('Please enter a contract address');
    return;
  }

  if (!isValidEthereumAddress(contractAddress)) {
    showError('Invalid Ethereum address format');
    return;
  }

  if (!walletConnected) {
    showError('Please connect wallet first');
    return;
  }

  showLoading(true);
  clearError();

  try {
    const analysis = await performTokenAnalysis(contractAddress);
    currentAnalysis = analysis;
    displayResults(analysis);
  } catch (error) {
    showError(`Analysis failed: ${error.message}`);
  } finally {
    showLoading(false);
  }
}

async function performTokenAnalysis(contractAddress) {
  // Fetch token data
  const tokenData = await fetchTokenData(contractAddress);
  const contractCode = await fetchContractCode(contractAddress);
  const holders = await fetchTopHolders(contractAddress);
  const transactions = await fetchContractTransactions(contractAddress);

  // Analyze risks
  const riskAssessment = assessRisks(tokenData, contractCode, holders, transactions);

  return {
    address: contractAddress,
    tokenData,
    contractCode,
    holders,
    transactions,
    risks: riskAssessment
  };
}

async function fetchTokenData(contractAddress) {
  try {
    // Simulate token data fetch (in production, use Etherscan API)
    const response = await fetch(
      `${CONFIG.ETHERSCAN_API}?module=contract&action=getsourcecode&address=${contractAddress}&apikey=${CONFIG.ETHERSCAN_KEY}`
    );
    const data = await response.json();
    
    if (data.status === '1') {
      return {
        name: extractTokenName(data.result[0].SourceCode),
        contractCode: data.result[0].SourceCode,
        verified: true,
        sourceCode: data.result[0].SourceCode
      };
    }
    
    return {
      name: 'Unknown Token',
      verified: false,
      sourceCode: null
    };
  } catch (error) {
    console.warn('Token data fetch error:', error);
    return { name: 'Unknown Token', verified: false };
  }
}

async function fetchContractCode(contractAddress) {
  // Simplified contract analysis
  return {
    hasRenounceFunction: false,
    hasHoneypotDetection: false,
    isMintable: false,
    hasPauseFunction: false,
    ownershipRenounced: false
  };
}

async function fetchTopHolders(contractAddress) {
  // Simulate top holders data
  return [
    { address: 'DEX_LIQUIDITY_POOL', percentage: 35 },
    { address: 'DEV_WALLET', percentage: 15 },
    { address: 'INVESTOR_1', percentage: 8 },
    { address: 'INVESTOR_2', percentage: 5 },
    { address: 'OTHER_HOLDERS', percentage: 37 }
  ];
}

async function fetchContractTransactions(contractAddress) {
  try {
    // Simulate transaction data fetch
    return {
      recentTransactions: [],
      largeTransfers: [],
      devWalletActivity: false
    };
  } catch (error) {
    return { recentTransactions: [], largeTransfers: [], devWalletActivity: false };
  }
}

// Risk Assessment Engine
function assessRisks(tokenData, contractCode, holders, transactions) {
  const risks = {
    lockedLiquidity: assessLiquidityLock(holders),
    devWalletSells: assessDevWalletSells(holders, transactions),
    honeypotRisk: assessHoneypotRisk(tokenData, contractCode),
    ownershipRenounced: assessOwnershipRenounced(contractCode),
    concentratedHoldings: assessConcentratedHoldings(holders),
    contractVerification: assessContractVerification(tokenData),
    mintability: assessMintability(contractCode)
  };

  return {
    ...risks,
    score: calculateRiskScore(risks),
    warnings: generateWarnings(risks)
  };
}

function assessLiquidityLock(holders) {
  // Check if liquidity is locked
  const dexLiquidity = holders.find(h => 
    h.address.toUpperCase().includes('LIQUIDITY') || 
    h.address.toUpperCase().includes('POOL')
  );

  if (!dexLiquidity) {
    return { risk: 'critical', message: 'No liquidity pool detected', percentage: 0 };
  }

  if (dexLiquidity.percentage < 20) {
    return { risk: 'high', message: 'Low liquidity pool percentage', percentage: dexLiquidity.percentage };
  }

  if (dexLiquidity.percentage >= 50) {
    return { risk: 'safe', message: 'Healthy liquidity pool', percentage: dexLiquidity.percentage };
  }

  return { risk: 'warning', message: 'Moderate liquidity pool', percentage: dexLiquidity.percentage };
}

function assessDevWalletSells(holders, transactions) {
  const devWallet = holders.find(h => 
    h.address.toUpperCase().includes('DEV') || 
    h.percentage > 10
  );

  if (!devWallet) {
    return { risk: 'safe', message: 'No concentrated dev wallet' };
  }

  if (devWallet.percentage > 20) {
    return { risk: 'critical', message: 'Dev wallet holds >20% of supply', percentage: devWallet.percentage };
  }

  if (devWallet.percentage > 15) {
    return { risk: 'high', message: 'Dev wallet holds significant supply', percentage: devWallet.percentage };
  }

  if (transactions.devWalletActivity) {
    return { risk: 'warning', message: 'Recent dev wallet activity detected' };
  }

  return { risk: 'safe', message: 'Dev wallet appears controlled' };
}

function assessHoneypotRisk(tokenData, contractCode) {
  // Simulate honeypot detection
  const codeStr = tokenData.sourceCode ? tokenData.sourceCode.toLowerCase() : '';
  
  const honeypotFlags = {
    hasBuyTax: codeStr.includes('_taxbuy') || codeStr.includes('buytax'),
    hasSellTax: codeStr.includes('_taxsell') || codeStr.includes('selltax'),
    hasPauseTransfer: codeStr.includes('_paused') || codeStr.includes('pausetransfer'),
    hasBlacklist: codeStr.includes('blacklist') || codeStr.includes('_blacklist')
  };

  let riskLevel = 'safe';
  let flagCount = Object.values(honeypotFlags).filter(v => v).length;

  if (honeypotFlags.hasPauseTransfer) {
    riskLevel = 'critical';
  } else if (flagCount >= 3) {
    riskLevel = 'high';
  } else if (flagCount >= 1) {
    riskLevel = 'warning';
  }

  return {
    risk: riskLevel,
    message: flagCount > 0 ? `Detected ${flagCount} honeypot flags` : 'No obvious honeypot detected',
    flags: honeypotFlags
  };
}

function assessOwnershipRenounced(contractCode) {
  // Check if ownership is renounced
  const hasRenounceCall = contractCode.sourceCode ? 
    contractCode.sourceCode.toLowerCase().includes('renounceownership') : false;

  return {
    renounced: hasRenounceCall,
    risk: hasRenounceCall ? 'safe' : 'warning',
    message: hasRenounceCall ? 'Ownership renounced' : 'Ownership not renounced'
  };
}

function assessConcentratedHoldings(holders) {
  const top3Total = holders.slice(0, 3).reduce((sum, h) => sum + h.percentage, 0);

  if (top3Total > 70) {
    return { risk: 'critical', message: 'Highly concentrated holdings', percentage: top3Total };
  }

  if (top3Total > 50) {
    return { risk: 'high', message: 'Concentrated holdings detected', percentage: top3Total };
  }

  return { risk: 'safe', message: 'Holdings well distributed', percentage: top3Total };
}

function assessContractVerification(tokenData) {
  return {
    verified: tokenData.verified || false,
    risk: tokenData.verified ? 'safe' : 'warning',
    message: tokenData.verified ? 'Contract verified on Etherscan' : 'Contract not verified'
  };
}

function assessMintability(contractCode) {
  return {
    isMintable: contractCode.isMintable || false,
    risk: contractCode.isMintable ? 'warning' : 'safe',
    message: contractCode.isMintable ? 'Token can be minted' : 'Token cannot be minted'
  };
}

function calculateRiskScore(risks) {
  const weights = {
    lockedLiquidity: 0.25,
    devWalletSells: 0.20,
    honeypotRisk: 0.20,
    concentratedHoldings: 0.15,
    contractVerification: 0.10,
    mintability: 0.10
  };

  const riskValues = {
    safe: 20,
    warning: 50,
    high: 75,
    critical: 95
  };

  let score = 0;
  let totalWeight = 0;

  for (const [key, weight] of Object.entries(weights)) {
    if (risks[key]) {
      score += riskValues[risks[key].risk || 'warning'] * weight;
      totalWeight += weight;
    }
  }

  const finalScore = Math.round(score / totalWeight);

  return {
    score: finalScore,
    level: finalScore < 35 ? 'safe' : finalScore < 65 ? 'warning' : 'critical'
  };
}

function generateWarnings(risks) {
  const warnings = [];

  // Add risk-specific warnings
  if (risks.lockedLiquidity.risk === 'critical') {
    warnings.push({
      severity: 'critical',
      message: `No liquidity detected. Extremely high rug pull risk.`
    });
  } else if (risks.lockedLiquidity.risk === 'high') {
    warnings.push({
      severity: 'warning',
      message: `Low liquidity (${risks.lockedLiquidity.percentage}%). Limited trading ability.`
    });
  }

  if (risks.devWalletSells.risk === 'critical') {
    warnings.push({
      severity: 'critical',
      message: `Dev wallet holds ${risks.devWalletSells.percentage}% of supply. High dump risk.`
    });
  } else if (risks.devWalletSells.risk === 'high') {
    warnings.push({
      severity: 'warning',
      message: `Dev wallet holds ${risks.devWalletSells.percentage}% of supply.`
    });
  }

  if (risks.honeypotRisk.risk === 'critical') {
    warnings.push({
      severity: 'critical',
      message: 'Likely honeypot contract. Trading may fail.'
    });
  } else if (risks.honeypotRisk.risk === 'high') {
    warnings.push({
      severity: 'critical',
      message: `Multiple honeypot flags detected: ${Object.keys(risks.honeypotRisk.flags)
        .filter(k => risks.honeypotRisk.flags[k]).join(', ')}`
    });
  } else if (risks.honeypotRisk.risk === 'warning') {
    warnings.push({
      severity: 'warning',
      message: `Potential honeypot indicators detected.`
    });
  }

  if (risks.concentratedHoldings.risk === 'critical') {
    warnings.push({
      severity: 'critical',
      message: `Top 3 holders own ${risks.concentratedHoldings.percentage}% of supply. Dump risk.`
    });
  } else if (risks.concentratedHoldings.risk === 'high') {
    warnings.push({
      severity: 'warning',
      message: `Top 3 holders own ${risks.concentratedHoldings.percentage}% of supply.`
    });
  }

  if (!risks.ownershipRenounced.renounced) {
    warnings.push({
      severity: 'warning',
      message: 'Ownership not renounced. Project maintainers have control.'
    });
  }

  if (!risks.contractVerification.verified) {
    warnings.push({
      severity: 'warning',
      message: 'Contract not verified on Etherscan. Unable to review source code.'
    });
  }

  if (risks.mintability.isMintable) {
    warnings.push({
      severity: 'warning',
      message: 'Token has minting capability. Supply can be increased.'
    });
  }

  return warnings;
}

// Display Results
function displayResults(analysis) {
  const resultsSection = document.getElementById('resultsSection');
  resultsSection.style.display = 'block';

  // Clear previous results
  document.getElementById('riskScoreContainer').innerHTML = '';
  document.getElementById('metricsGrid').innerHTML = '';
  document.getElementById('warningsList').innerHTML = '';
  document.getElementById('holdersList').innerHTML = '';

  // Display risk score
  displayRiskScore(analysis.risks.score);

  // Display warnings
  displayWarnings(analysis.risks.warnings);

  // Display metrics
  displayMetrics(analysis.risks);

  // Display holders
  displayHolders(analysis.holders);

  // Scroll to results
  setTimeout(() => {
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 100);
}

function displayRiskScore(scoreData) {
  const container = document.getElementById('riskScoreContainer');
  const { score, level } = scoreData;

  const riskClass = level === 'safe' ? 'green' : level === 'warning' ? 'yellow' : 'red';
  const riskText = level === 'safe' ? '✓ SAFE' : level === 'warning' ? '⚠ WARNING' : '✗ CRITICAL';

  container.innerHTML = `
    <div class="risk-score ${riskClass}">
      <div class="score-label">${riskText}</div>
      <div class="score-value">${score}</div>
      <div class="score-subtitle">Risk Score (0-100)</div>
    </div>
  `;
}

function displayWarnings(warnings) {
  if (warnings.length === 0) return;

  const container = document.getElementById('warningsContainer');
  const list = document.getElementById('warningsList');

  container.style.display = 'block';
  list.innerHTML = warnings.map(w => `
    <li class="warning-item ${w.severity}">
      <span class="warning-icon">${w.severity === 'critical' ? '🚨' : '⚠️'}</span>
      <div class="warning-text">${w.message}</div>
    </li>
  `).join('');
}

function displayMetrics(risks) {
  const grid = document.getElementById('metricsGrid');

  const metrics = [
    {
      label: 'Liquidity Status',
      value: `${risks.lockedLiquidity.percentage}%`,
      badge: risks.lockedLiquidity.risk === 'safe' ? 'safe' : risks.lockedLiquidity.risk === 'high' ? 'danger' : 'warning',
      subtext: risks.lockedLiquidity.message
    },
    {
      label: 'Dev Wallet Hold',
      value: risks.devWalletSells.percentage ? `${risks.devWalletSells.percentage}%` : 'N/A',
      badge: risks.devWalletSells.risk === 'safe' ? 'safe' : risks.devWalletSells.risk === 'high' ? 'danger' : 'warning',
      subtext: risks.devWalletSells.message
    },
    {
      label: 'Honeypot Risk',
      value: risks.honeypotRisk.risk === 'safe' ? 'SAFE' : 'DETECTED',
      badge: risks.honeypotRisk.risk === 'safe' ? 'safe' : 'danger',
      subtext: risks.honeypotRisk.message
    },
    {
      label: 'Ownership',
      value: risks.ownershipRenounced.renounced ? 'Renounced' : 'Active',
      badge: risks.ownershipRenounced.renounced ? 'safe' : 'warning',
      subtext: risks.ownershipRenounced.message
    },
    {
      label: 'Contract Verified',
      value: risks.contractVerification.verified ? 'Yes' : 'No',
      badge: risks.contractVerification.verified ? 'safe' : 'warning',
      subtext: risks.contractVerification.message
    },
    {
      label: 'Mintable',
      value: risks.mintability.isMintable ? 'Yes' : 'No',
      badge: risks.mintability.isMintable ? 'warning' : 'safe',
      subtext: risks.mintability.message
    }
  ];

  grid.innerHTML = metrics.map(m => `
    <div class="metric-card">
      <div class="metric-header">
        <span class="metric-label">${m.label}</span>
        <span class="metric-badge badge-${m.badge}">${m.badge}</span>
      </div>
      <div class="metric-value">${m.value}</div>
      <div class="metric-subtext">${m.subtext}</div>
    </div>
  `).join('');
}

function displayHolders(holders) {
  const container = document.getElementById('holdersContainer');
  const list = document.getElementById('holdersList');

  if (holders.length === 0) {
    container.style.display = 'none';
    return;
  }

  container.style.display = 'block';

  list.innerHTML = holders.slice(0, 5).map(holder => {
    const displayName = holder.address.length > 20 
      ? `${holder.address.slice(0, 8)}...${holder.address.slice(-4)}`
      : holder.address;

    return `
      <div class="holder-row">
        <div class="holder-label">${displayName}</div>
        <div class="holder-bar-container">
          <div class="holder-bar" style="width: ${holder.percentage}%;">
            <span class="holder-bar-text">${holder.percentage}%</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// UI Helpers
function showLoading(show) {
  document.getElementById('loadingState').style.display = show ? 'block' : 'none';
}

function showError(message) {
  const container = document.getElementById('errorContainer');
  container.style.display = 'block';
  container.innerHTML = `
    <div class="error-message">
      <span>❌</span>
      <span>${message}</span>
    </div>
  `;
}

function clearError() {
  document.getElementById('errorContainer').style.display = 'none';
}

// Validation
function isValidEthereumAddress(address) {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

function extractTokenName(sourceCode) {
  const match = sourceCode.match(/string public name = "(.+?)"/);
  return match ? match[1] : 'Unknown Token';
}

// Simulate real-time updates
function updateAnalysisWithRealData(contractAddress) {
  // This would be replaced with real API calls in production
  console.log('Would fetch real data for:', contractAddress);
}