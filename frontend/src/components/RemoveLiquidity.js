import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { TOKENS } from '../constants';
import {
  formatTokenAmount,
  parseTokenAmount,
  calculateLiquidityShare
} from '../utils/calculations';
import './RemoveLiquidity.css';

const RemoveLiquidity = ({ account, reserves, userLiquidity, totalLiquidity, contracts }) => {
  const [percentage, setPercentage] = useState(25);
  const [estimatedA, setEstimatedA] = useState('0');
  const [estimatedB, setEstimatedB] = useState('0');
  const [txStatus, setTxStatus] = useState('');
  const [error, setError] = useState('');

  // Calculate estimated amounts when percentage changes
  useEffect(() => {
    if (!userLiquidity || !totalLiquidity || !reserves.reserveA || !reserves.reserveB) {
      setEstimatedA('0');
      setEstimatedB('0');
      return;
    }

    try {
      const userLiquidityBN = ethers.BigNumber.from(userLiquidity);
      const totalLiquidityBN = ethers.BigNumber.from(totalLiquidity);
      const reserveABN = ethers.BigNumber.from(reserves.reserveA);
      const reserveBBN = ethers.BigNumber.from(reserves.reserveB);

      if (userLiquidityBN.isZero() || totalLiquidityBN.isZero()) {
        return;
      }

      // Calculate liquidity to remove based on percentage
      const liquidityToRemove = userLiquidityBN.mul(percentage).div(100);

      // Calculate amounts: amount = (liquidity * reserve) / totalLiquidity
      const amountA = liquidityToRemove.mul(reserveABN).div(totalLiquidityBN);
      const amountB = liquidityToRemove.mul(reserveBBN).div(totalLiquidityBN);

      setEstimatedA(formatTokenAmount(amountA.toString(), TOKENS.A.decimals, 6));
      setEstimatedB(formatTokenAmount(amountB.toString(), TOKENS.B.decimals, 6));
    } catch (err) {
      console.error('Error calculating estimated amounts:', err);
    }
  }, [percentage, userLiquidity, totalLiquidity, reserves]);

  // Handle remove liquidity
  const handleRemoveLiquidity = async () => {
    if (!userLiquidity || ethers.BigNumber.from(userLiquidity).isZero()) {
      setError('No liquidity to remove');
      return;
    }

    setError('');
    setTxStatus('Removing liquidity...');

    try {
      const userLiquidityBN = ethers.BigNumber.from(userLiquidity);
      const liquidityToRemove = userLiquidityBN.mul(percentage).div(100);

      if (liquidityToRemove.isZero()) {
        setError('Amount too small');
        setTxStatus('');
        return;
      }

      const result = await contracts.removeLiquidity(liquidityToRemove.toString());

      if (result.success) {
        setTxStatus(`Liquidity removed! Hash: ${result.hash.slice(0, 10)}...`);
        setPercentage(25);
        setTimeout(() => setTxStatus(''), 5000);
      } else {
        setError(result.error || 'Removing liquidity failed');
        setTxStatus('');
      }
    } catch (err) {
      setError(err.message);
      setTxStatus('');
    }
  };

  const liquidityShare = calculateLiquidityShare(userLiquidity, totalLiquidity);
  const hasLiquidity = userLiquidity !== '0' && !ethers.BigNumber.from(userLiquidity).isZero();

  return (
    <div className="remove-liquidity-container">
      <div className="remove-header">
        <h2>Remove Liquidity</h2>
      </div>

      <div className="remove-form">
        {/* Liquidity Info */}
        <div className="liquidity-info">
          <div className="info-row">
            <span>Your Liquidity:</span>
            <span>{formatTokenAmount(userLiquidity, 18, 4)}</span>
          </div>
          <div className="info-row">
            <span>Your Pool Share:</span>
            <span>{liquidityShare}%</span>
          </div>
        </div>

        {hasLiquidity ? (
          <>
            {/* Percentage Selector */}
            <div className="percentage-selector">
              <label>Amount to Remove</label>
              <div className="percentage-display">{percentage}%</div>
              <input
                type="range"
                min="1"
                max="100"
                value={percentage}
                onChange={(e) => setPercentage(parseInt(e.target.value))}
                className="percentage-slider"
              />
              <div className="percentage-buttons">
                {[25, 50, 75, 100].map(value => (
                  <button
                    key={value}
                    className={percentage === value ? 'active' : ''}
                    onClick={() => setPercentage(value)}
                  >
                    {value}%
                  </button>
                ))}
              </div>
            </div>

            {/* Estimated Amounts */}
            <div className="estimated-amounts">
              <h3>You will receive:</h3>
              <div className="amount-card">
                <div className="amount-row">
                  <span className="token-symbol">{TOKENS.A.symbol}</span>
                  <span className="amount-value">{estimatedA}</span>
                </div>
                <div className="amount-row">
                  <span className="token-symbol">{TOKENS.B.symbol}</span>
                  <span className="amount-value">{estimatedB}</span>
                </div>
              </div>
            </div>

            {/* Action Button */}
            <div className="action-buttons">
              <button
                className="remove-button"
                onClick={handleRemoveLiquidity}
                disabled={contracts.loading || !hasLiquidity}
              >
                {contracts.loading ? 'Removing...' : 'Remove Liquidity'}
              </button>
            </div>
          </>
        ) : (
          <div className="no-liquidity-message">
            <p>You don't have any liquidity in this pool.</p>
            <p>Add liquidity first to start earning fees!</p>
          </div>
        )}

        {/* Status Messages */}
        {txStatus && <div className="status-message success">{txStatus}</div>}
        {error && <div className="status-message error">{error}</div>}
      </div>
    </div>
  );
};

export default RemoveLiquidity;




