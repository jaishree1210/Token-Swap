import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { TOKENS, CONTRACTS } from '../constants';
import {
  formatTokenAmount,
  parseTokenAmount,
  isValidAmount,
  calculateLiquidityShare
} from '../utils/calculations';
import './AddLiquidity.css';

const AddLiquidity = ({ signer, account, balances, reserves, userLiquidity, totalLiquidity, contracts }) => {
  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const [isApprovedA, setIsApprovedA] = useState(false);
  const [isApprovedB, setIsApprovedB] = useState(false);
  const [txStatus, setTxStatus] = useState('');
  const [error, setError] = useState('');

  // Calculate proportional amount B when amount A changes
  useEffect(() => {
    if (!amountA || !reserves.reserveA || !reserves.reserveB) {
      return;
    }

    const reserveABN = ethers.BigNumber.from(reserves.reserveA);
    const reserveBBN = ethers.BigNumber.from(reserves.reserveB);

    if (reserveABN.isZero() || reserveBBN.isZero()) {
      return;
    }

    try {
      const amountAWei = parseTokenAmount(amountA, TOKENS.A.decimals);
      const amountABN = ethers.BigNumber.from(amountAWei);
      
      // amountB = (amountA * reserveB) / reserveA
      const amountBWei = amountABN.mul(reserveBBN).div(reserveABN);
      const amountBFormatted = formatTokenAmount(amountBWei.toString(), TOKENS.B.decimals, 6);
      
      setAmountB(amountBFormatted);
    } catch (err) {
      console.error('Error calculating amount B:', err);
    }
  }, [amountA, reserves]);

  // Check approval status for both tokens
  useEffect(() => {
    const checkApprovals = async () => {
      if (!account || !signer || !amountA || !amountB) {
        setIsApprovedA(false);
        setIsApprovedB(false);
        return;
      }

      try {
        const amountAWei = parseTokenAmount(amountA, TOKENS.A.decimals);
        const amountBWei = parseTokenAmount(amountB, TOKENS.B.decimals);

        const [allowanceA, allowanceB] = await Promise.all([
          contracts.checkAllowance(CONTRACTS.TOKEN_A),
          contracts.checkAllowance(CONTRACTS.TOKEN_B)
        ]);

        setIsApprovedA(ethers.BigNumber.from(allowanceA).gte(amountAWei));
        setIsApprovedB(ethers.BigNumber.from(allowanceB).gte(amountBWei));
      } catch (err) {
        console.error('Error checking approvals:', err);
        setIsApprovedA(false);
        setIsApprovedB(false);
      }
    };

    checkApprovals();
  }, [account, signer, amountA, amountB, contracts]);

  // Handle approve token A
  const handleApproveA = async () => {
    setError('');
    setTxStatus('Approving Token A...');

    try {
      const amountWei = parseTokenAmount(amountA, TOKENS.A.decimals);
      const result = await contracts.approveToken(CONTRACTS.TOKEN_A, amountWei);

      if (result.success) {
        setTxStatus('Token A approved successfully!');
        setIsApprovedA(true);
        setTimeout(() => setTxStatus(''), 3000);
      } else {
        setError(result.error || 'Token A approval failed');
        setTxStatus('');
      }
    } catch (err) {
      setError(err.message);
      setTxStatus('');
    }
  };

  // Handle approve token B
  const handleApproveB = async () => {
    setError('');
    setTxStatus('Approving Token B...');

    try {
      const amountWei = parseTokenAmount(amountB, TOKENS.B.decimals);
      const result = await contracts.approveToken(CONTRACTS.TOKEN_B, amountWei);

      if (result.success) {
        setTxStatus('Token B approved successfully!');
        setIsApprovedB(true);
        setTimeout(() => setTxStatus(''), 3000);
      } else {
        setError(result.error || 'Token B approval failed');
        setTxStatus('');
      }
    } catch (err) {
      setError(err.message);
      setTxStatus('');
    }
  };

  // Handle add liquidity
  const handleAddLiquidity = async () => {
    if (!amountA || !amountB) {
      setError('Please enter amounts');
      return;
    }

    setError('');
    setTxStatus('Adding liquidity...');

    try {
      const amountAWei = parseTokenAmount(amountA, TOKENS.A.decimals);
      const amountBWei = parseTokenAmount(amountB, TOKENS.B.decimals);

      if (!isValidAmount(amountAWei) || !isValidAmount(amountBWei)) {
        setError('Invalid amounts');
        setTxStatus('');
        return;
      }

      const result = await contracts.addLiquidity(amountAWei, amountBWei);

      if (result.success) {
        setTxStatus(`Liquidity added! Hash: ${result.hash.slice(0, 10)}...`);
        setAmountA('');
        setAmountB('');
        setTimeout(() => setTxStatus(''), 5000);
      } else {
        setError(result.error || 'Adding liquidity failed');
        setTxStatus('');
      }
    } catch (err) {
      setError(err.message);
      setTxStatus('');
    }
  };

  const balanceA = formatTokenAmount(balances.tokenA, TOKENS.A.decimals, 4);
  const balanceB = formatTokenAmount(balances.tokenB, TOKENS.B.decimals, 4);
  const liquidityShare = calculateLiquidityShare(userLiquidity, totalLiquidity);

  const currentRatio = reserves.reserveA !== '0' && reserves.reserveB !== '0'
    ? (parseFloat(formatTokenAmount(reserves.reserveB, 18)) /
       parseFloat(formatTokenAmount(reserves.reserveA, 18))).toFixed(6)
    : 'N/A';

  return (
    <div className="liquidity-container">
      <div className="liquidity-header">
        <h2>Add Liquidity</h2>
      </div>

      <div className="liquidity-form">
        {/* Token A Input */}
        <div className="token-input-container">
          <div className="input-header">
            <label>Token A ({TOKENS.A.symbol})</label>
            <span className="balance">Balance: {balanceA}</span>
          </div>
          <div className="input-row">
            <input
              type="number"
              placeholder="0.0"
              value={amountA}
              onChange={(e) => setAmountA(e.target.value)}
              disabled={contracts.loading}
            />
            <button
              className="max-button"
              onClick={() => setAmountA(formatTokenAmount(balances.tokenA, TOKENS.A.decimals, 18))}
            >
              MAX
            </button>
          </div>
        </div>

        <div className="plus-divider">+</div>

        {/* Token B Input */}
        <div className="token-input-container">
          <div className="input-header">
            <label>Token B ({TOKENS.B.symbol})</label>
            <span className="balance">Balance: {balanceB}</span>
          </div>
          <div className="input-row">
            <input
              type="number"
              placeholder="0.0"
              value={amountB}
              onChange={(e) => setAmountB(e.target.value)}
              disabled={contracts.loading || (reserves.reserveA !== '0')}
            />
            {reserves.reserveA === '0' && (
              <button
                className="max-button"
                onClick={() => setAmountB(formatTokenAmount(balances.tokenB, TOKENS.B.decimals, 18))}
              >
                MAX
              </button>
            )}
          </div>
          {reserves.reserveA !== '0' && (
            <small className="info-text">Amount calculated based on current pool ratio</small>
          )}
        </div>

        {/* Pool Info */}
        <div className="pool-info">
          <div className="info-row">
            <span>Current Pool Ratio:</span>
            <span>1 {TOKENS.A.symbol} = {currentRatio} {TOKENS.B.symbol}</span>
          </div>
          <div className="info-row">
            <span>Your Pool Share:</span>
            <span>{liquidityShare}%</span>
          </div>
          <div className="info-row">
            <span>Your Liquidity:</span>
            <span>{formatTokenAmount(userLiquidity, 18, 4)}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="action-buttons">
          {!account ? (
            <button className="connect-button" disabled>
              Connect Wallet First
            </button>
          ) : (
            <div className="multi-step-buttons">
              {!isApprovedA && (
                <button
                  className="approve-button"
                  onClick={handleApproveA}
                  disabled={contracts.loading || !amountA}
                >
                  {contracts.loading ? 'Approving...' : `Approve ${TOKENS.A.symbol}`}
                </button>
              )}
              {!isApprovedB && (
                <button
                  className="approve-button"
                  onClick={handleApproveB}
                  disabled={contracts.loading || !amountB}
                >
                  {contracts.loading ? 'Approving...' : `Approve ${TOKENS.B.symbol}`}
                </button>
              )}
              {isApprovedA && isApprovedB && (
                <button
                  className="add-button"
                  onClick={handleAddLiquidity}
                  disabled={contracts.loading || !amountA || !amountB}
                >
                  {contracts.loading ? 'Adding...' : 'Add Liquidity'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Status Messages */}
        {txStatus && <div className="status-message success">{txStatus}</div>}
        {error && <div className="status-message error">{error}</div>}
      </div>
    </div>
  );
};

export default AddLiquidity;




