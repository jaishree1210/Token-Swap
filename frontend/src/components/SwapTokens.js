import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { TOKENS, CONTRACTS, DEFAULT_SLIPPAGE } from '../constants';
import {
  calculateSwapOutput,
  calculateMinOutput,
  calculatePriceImpact,
  formatTokenAmount,
  parseTokenAmount,
  isValidAmount
} from '../utils/calculations';
import './SwapTokens.css';

const SwapTokens = ({ signer, account, balances, reserves, contracts }) => {
  const [fromToken, setFromToken] = useState('A');
  const [toToken, setToToken] = useState('B');
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [slippage, setSlippage] = useState(DEFAULT_SLIPPAGE);
  const [priceImpact, setPriceImpact] = useState(0);
  const [isApproved, setIsApproved] = useState(false);
  const [swapMode, setSwapMode] = useState('manual'); // 'manual' or 'auto'
  const [txStatus, setTxStatus] = useState('');
  const [error, setError] = useState('');

  const isAtoB = fromToken === 'A';
  const fromTokenInfo = TOKENS[fromToken];
  const toTokenInfo = TOKENS[toToken];

  // Calculate output amount when input changes
  useEffect(() => {
    if (!fromAmount || !reserves.reserveA || !reserves.reserveB) {
      setToAmount('');
      setPriceImpact(0);
      return;
    }

    const amountInWei = parseTokenAmount(fromAmount, fromTokenInfo.decimals);
    const reserveIn = isAtoB ? reserves.reserveA : reserves.reserveB;
    const reserveOut = isAtoB ? reserves.reserveB : reserves.reserveA;

    const outputWei = calculateSwapOutput(amountInWei, reserveIn, reserveOut);
    const outputFormatted = formatTokenAmount(outputWei, toTokenInfo.decimals, 6);
    
    setToAmount(outputFormatted);

    // Calculate price impact
    const impact = calculatePriceImpact(amountInWei, outputWei, reserveIn, reserveOut);
    setPriceImpact(impact);
  }, [fromAmount, fromToken, reserves, fromTokenInfo.decimals, toTokenInfo.decimals, isAtoB]);

  // Check approval status
  useEffect(() => {
    const checkApproval = async () => {
      if (!account || !signer || !fromAmount) {
        setIsApproved(false);
        return;
      }

      try {
        const tokenAddress = isAtoB ? CONTRACTS.TOKEN_A : CONTRACTS.TOKEN_B;
        const amountWei = parseTokenAmount(fromAmount, fromTokenInfo.decimals);
        const allowance = await contracts.checkAllowance(tokenAddress);
        
        setIsApproved(ethers.BigNumber.from(allowance).gte(amountWei));
      } catch (err) {
        console.error('Error checking approval:', err);
        setIsApproved(false);
      }
    };

    checkApproval();
  }, [account, signer, fromAmount, fromToken, contracts, fromTokenInfo.decimals, isAtoB]);

  // Switch tokens
  const handleSwitchTokens = () => {
    setFromToken(toToken);
    setToToken(fromToken);
    setFromAmount(toAmount);
    setToAmount('');
  };

  // Handle approve
  const handleApprove = async () => {
    setError('');
    setTxStatus('Approving...');

    try {
      const tokenAddress = isAtoB ? CONTRACTS.TOKEN_A : CONTRACTS.TOKEN_B;
      const amountWei = parseTokenAmount(fromAmount, fromTokenInfo.decimals);
      
      const result = await contracts.approveToken(tokenAddress, amountWei);
      
      if (result.success) {
        setTxStatus('Approved successfully!');
        setIsApproved(true);
        setTimeout(() => setTxStatus(''), 3000);
      } else {
        setError(result.error || 'Approval failed');
        setTxStatus('');
      }
    } catch (err) {
      setError(err.message);
      setTxStatus('');
    }
  };

  // Handle swap
  const handleSwap = async () => {
    if (!fromAmount || !toAmount) {
      setError('Please enter an amount');
      return;
    }

    setError('');
    setTxStatus('Swapping...');

    try {
      const amountInWei = parseTokenAmount(fromAmount, fromTokenInfo.decimals);
      const amountOutWei = parseTokenAmount(toAmount, toTokenInfo.decimals);
      const minAmountOut = calculateMinOutput(amountOutWei, slippage);

      if (!isValidAmount(amountInWei)) {
        setError('Invalid amount');
        setTxStatus('');
        return;
      }

      const result = await contracts.swapTokens(isAtoB, amountInWei, minAmountOut);

      if (result.success) {
        setTxStatus(`Swap successful! Hash: ${result.hash.slice(0, 10)}...`);
        setFromAmount('');
        setToAmount('');
        setTimeout(() => setTxStatus(''), 5000);
      } else {
        setError( 'Swap failed Check the log');
        setTxStatus('');
      }
    } catch (err) {
      console.log(err.message);
      setTxStatus('');
    }
  };

  // Auto swap with retry logic
  const handleAutoSwap = async () => {
    setSwapMode('auto');
    setError('');
    setTxStatus('Auto swap mode activated...');

    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      try {
        if (!isApproved) {
          setTxStatus(`Auto-approving (${attempts + 1}/${maxAttempts})...`);
          await handleApprove();
          await new Promise(resolve => setTimeout(resolve, 2000));
        }

        setTxStatus(`Auto-swapping (${attempts + 1}/${maxAttempts})...`);
        await handleSwap();
        
        setTxStatus('Auto swap completed successfully!');
        setTimeout(() => {
          setSwapMode('manual');
          setTxStatus('');
        }, 3000);
        return;
      } catch (err) {
        attempts++;
        if (attempts >= maxAttempts) {
          setError(`Auto swap failed after ${maxAttempts} attempts: ${err.message}`);
          setSwapMode('manual');
          setTxStatus('');
        } else {
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      }
    }
  };

  const fromBalance = formatTokenAmount(
    isAtoB ? balances.tokenA : balances.tokenB,
    fromTokenInfo.decimals,
    4
  );

  const exchangeRate = reserves.reserveA !== '0' && reserves.reserveB !== '0'
    ? (parseFloat(formatTokenAmount(isAtoB ? reserves.reserveB : reserves.reserveA, 18)) /
       parseFloat(formatTokenAmount(isAtoB ? reserves.reserveA : reserves.reserveB, 18))).toFixed(6)
    : '0';

  return (
    <div className="swap-container">
      <div className="swap-header">
        <h2>Swap Tokens</h2>
        <div className="mode-selector">
          <button
            className={swapMode === 'manual' ? 'active' : ''}
            onClick={() => setSwapMode('manual')}
          >
            Manual
          </button>
          <button
            className={swapMode === 'auto' ? 'active' : ''}
            onClick={() => setSwapMode('auto')}
          >
            Auto 
          </button>
        </div>
      </div>

      <div className="swap-form">
        {/* From Token */}
        <div className="token-input-container">
          <div className="input-header">
            <label>From</label>
            <span className="balance">Balance: {fromBalance}</span>
          </div>
          <div className="input-row">
            <input
              type="number"
              placeholder="0.0"
              value={fromAmount}
              onChange={(e) => setFromAmount(e.target.value)}
              disabled={contracts.loading}
            />
            <div className="token-selector">
              <span className="token-symbol">{fromTokenInfo.symbol}</span>
            </div>
          </div>
          <button
            className="max-button"
            onClick={() => setFromAmount(formatTokenAmount(
              isAtoB ? balances.tokenA : balances.tokenB,
              fromTokenInfo.decimals,
              18
            ))}
          >
            MAX
          </button>
        </div>

        {/* Switch Button */}
        <div className="switch-button-container">
          <button
            className="switch-button"
            onClick={handleSwitchTokens}
            disabled={contracts.loading}
          >
            ⇅
          </button>
        </div>

        {/* To Token */}
        <div className="token-input-container">
          <div className="input-header">
            <label>To</label>
          </div>
          <div className="input-row">
            <input
              type="number"
              placeholder="0.0"
              value={toAmount}
              readOnly
              disabled
            />
            <div className="token-selector">
              <span className="token-symbol">{toTokenInfo.symbol}</span>
            </div>
          </div>
        </div>

        {/* Swap Details */}
        {fromAmount && toAmount && (
          <div className="swap-details">
            <div className="detail-row">
              <span>Exchange Rate:</span>
              <span>1 {fromTokenInfo.symbol} = {exchangeRate} {toTokenInfo.symbol}</span>
            </div>
            <div className="detail-row">
              <span>Price Impact:</span>
              <span className={priceImpact > 5 ? 'warning' : ''}>
                {priceImpact.toFixed(2)}%
              </span>
            </div>
            <div className="detail-row">
              <span>Slippage Tolerance:</span>
              <div className="slippage-selector">
                {[0.1, 0.5, 1.0, 3.0].map(value => (
                  <button
                    key={value}
                    className={slippage === value ? 'active' : ''}
                    onClick={() => setSlippage(value)}
                  >
                    {value}%
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="action-buttons">
          {!account ? (
            <button className="connect-button" disabled>
              Connect Wallet First
            </button>
          ) : swapMode === 'auto' ? (
            <button
              className="swap-button auto"
              onClick={handleAutoSwap}
              disabled={contracts.loading || !fromAmount}
            >
              {contracts.loading ? 'Processing...' : 'Auto Swap'}
            </button>
          ) : !isApproved ? (
            <button
              className="approve-button"
              onClick={handleApprove}
              disabled={contracts.loading || !fromAmount}
            >
              {contracts.loading ? 'Approving...' : `SWAP ${fromTokenInfo.symbol}`}
            </button>
          ) : (
            <button
              className="swap-button"
              onClick={handleSwap}
              disabled={contracts.loading || !fromAmount || !toAmount}
            >
              {contracts.loading ? 'Swapping...' : 'Swap'}
            </button>
          )}
        </div>

        {/* Status Messages */}
        {txStatus && <div className="status-message success">{txStatus}</div>}
        {error && <div className="status-message error">{error}</div>}
        {priceImpact > 5 && (
          <div className="status-message warning">
            Warning: High price impact! Consider reducing your swap amount.
          </div>
        )}
      </div>
    </div>
  );
};

export default SwapTokens;




