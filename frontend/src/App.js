

import React, { useState } from 'react';
import { useWeb3 } from './hooks/useWeb3';
import { useContracts } from './hooks/useContracts';
import SwapTokens from './components/SwapTokens';
import AddLiquidity from './components/AddLiquidity';
import RemoveLiquidity from './components/RemoveLiquidity';
import { CHAIN_CONFIG } from './constants';
import './App.css';


function App() {
  const [activeTab, setActiveTab] = useState('swap');
  const { 
    account, 
    signer, 
    isConnected, 
    isConnecting, 
    isCorrectNetwork,
    connect, 
    disconnect,
    switchNetwork 
  } = useWeb3();
  const contracts = useContracts(signer, account);

  return (
    <div className="App">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <h1>🍃 Leaf Swap</h1>
            <p>Decentralized Token Exchange</p>
          </div>
          <div className="header-actions">
            {!isConnected ? (
              <button 
                className="connect-wallet-button" 
                onClick={connect}
                disabled={isConnecting}
              >
                {isConnecting ? 'Connecting...' : 'Connect Wallet'}
              </button>
            ) : !isCorrectNetwork ? (
              <button 
                className="wrong-network-button" 
                onClick={switchNetwork}
              >
                Switch to {CHAIN_CONFIG.chainName}
              </button>
            ) : (
              <div className="wallet-info">
                <div className="wallet-address" onClick={disconnect}>
                  {account && `${account.slice(0, 6)}...${account.slice(-4)}`}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="app-main">
        {!isCorrectNetwork ? (
          <div className="wrong-network-screen">
            <h2>Wrong Network</h2>
            <p>Please switch to {CHAIN_CONFIG.chainName} network</p>
            <button className="switch-network-button" onClick={switchNetwork}>
              Switch Network
            </button>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="nav-tabs">
              <button
                className={activeTab === 'swap' ? 'tab-button active' : 'tab-button'}
                onClick={() => setActiveTab('swap')}
              >
                Swap
              </button>
              <button
                className={activeTab === 'liquidity' ? 'tab-button active' : 'tab-button'}
                onClick={() => setActiveTab('liquidity')}
              >
                Add Liquidity
              </button>
              <button
                className={activeTab === 'remove' ? 'tab-button active' : 'tab-button'}
                onClick={() => setActiveTab('remove')}
              >
                Remove Liquidity
              </button>
            </div>

            {/* Tab Content */}
            <div className="tab-content">
              {activeTab === 'swap' && (
                <SwapTokens
                  signer={signer}
                  account={account}
                  balances={contracts.balances}
                  reserves={contracts.reserves}
                  contracts={contracts}
                />
              )}
              {activeTab === 'liquidity' && isConnected && (
                <AddLiquidity
                  signer={signer}
                  account={account}
                  balances={contracts.balances}
                  reserves={contracts.reserves}
                  userLiquidity={contracts.userLiquidity}
                  totalLiquidity={contracts.totalLiquidity}
                  contracts={contracts}
                />
              )}
              {activeTab === 'remove' && isConnected && (
                <RemoveLiquidity
                  account={account}
                  reserves={contracts.reserves}
                  userLiquidity={contracts.userLiquidity}
                  totalLiquidity={contracts.totalLiquidity}
                  contracts={contracts}
                />
              )}
            </div>

            {/* Pool Stats */}
            <div className="pool-stats">
              <div className="stat-card">
                <span className="stat-label">Total Liquidity</span>
                <span className="stat-value">
                  {parseFloat(contracts.totalLiquidity || '0') / 1e18 > 0
                    ? (parseFloat(contracts.totalLiquidity) / 1e18).toFixed(4)
                    : '0'}
                </span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Reserve A</span>
                <span className="stat-value">
                  {(parseFloat(contracts.reserves.reserveA || '0') / 1e18).toFixed(4)}
                </span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Reserve B</span>
                <span className="stat-value">
                  {(parseFloat(contracts.reserves.reserveB || '0') / 1e18).toFixed(4)}
                </span>
              </div>
            </div>
          </>
        )}
      </main>

    </div>
  );
}

export default App;




