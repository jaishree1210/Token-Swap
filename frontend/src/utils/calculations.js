import { ethers } from 'ethers';

/**
 * Calculate output amount for a swap using constant product formula
 * @param {string} amountIn - Input amount in wei
 * @param {string} reserveIn - Input token reserve
 * @param {string} reserveOut - Output token reserve
 * @returns {string} Output amount in wei
 */
export const calculateSwapOutput = (amountIn, reserveIn, reserveOut) => {
  try {
    if (!amountIn || !reserveIn || !reserveOut) return '0';
    
    const amountInBN = ethers.BigNumber.from(amountIn);
    const reserveInBN = ethers.BigNumber.from(reserveIn);
    const reserveOutBN = ethers.BigNumber.from(reserveOut);
    
    if (reserveInBN.isZero() || reserveOutBN.isZero()) return '0';
    
    // amountInWithFee = amountIn * 997
    const amountInWithFee = amountInBN.mul(997);
    
    // numerator = amountInWithFee * reserveOut
    const numerator = amountInWithFee.mul(reserveOutBN);
    
    // denominator = (reserveIn * 1000) + amountInWithFee
    const denominator = reserveInBN.mul(1000).add(amountInWithFee);
    
    // amountOut = numerator / denominator
    const amountOut = numerator.div(denominator);
    
    return amountOut.toString();
  } catch (error) {
    console.error('Error calculating swap output:', error);
    return '0';
  }
};

/**
 * Calculate minimum output with slippage tolerance
 * @param {string} amount - Expected output amount
 * @param {number} slippage - Slippage tolerance in percentage (0-100)
 * @returns {string} Minimum output amount
 */
export const calculateMinOutput = (amount, slippage) => {
  try {
    if (!amount || slippage < 0) return '0';
    
    const amountBN = ethers.BigNumber.from(amount);
    const slippageBN = ethers.BigNumber.from(Math.floor(slippage * 100));
    
    // minAmount = amount * (10000 - slippage * 100) / 10000
    const minAmount = amountBN.mul(10000 - slippageBN.toNumber()).div(10000);
    
    return minAmount.toString();
  } catch (error) {
    console.error('Error calculating min output:', error);
    return '0';
  }
};

/**
 * Calculate price impact of a swap
 * @param {string} amountIn - Input amount
 * @param {string} amountOut - Output amount
 * @param {string} reserveIn - Input token reserve
 * @param {string} reserveOut - Output token reserve
 * @returns {number} Price impact percentage
 */
export const calculatePriceImpact = (amountIn, amountOut, reserveIn, reserveOut) => {
  try {
    if (!amountIn || !amountOut || !reserveIn || !reserveOut) return 0;
    
    const amountInBN = ethers.BigNumber.from(amountIn);
    const amountOutBN = ethers.BigNumber.from(amountOut);
    const reserveInBN = ethers.BigNumber.from(reserveIn);
    const reserveOutBN = ethers.BigNumber.from(reserveOut);
    
    if (reserveInBN.isZero() || reserveOutBN.isZero()) return 0;
    
    // Current price: reserveOut / reserveIn
    const currentPrice = reserveOutBN.mul(ethers.constants.WeiPerEther).div(reserveInBN);
    
    // Execution price: amountOut / amountIn
    const executionPrice = amountOutBN.mul(ethers.constants.WeiPerEther).div(amountInBN);
    
    // Price impact = (currentPrice - executionPrice) / currentPrice * 100
    const priceDiff = currentPrice.sub(executionPrice);
    const priceImpact = priceDiff.mul(10000).div(currentPrice);
    
    return parseFloat(ethers.utils.formatUnits(priceImpact, 2));
  } catch (error) {
    console.error('Error calculating price impact:', error);
    return 0;
  }
};

/**
 * Calculate exchange rate between two tokens
 * @param {string} reserveA - Reserve of token A
 * @param {string} reserveB - Reserve of token B
 * @returns {string} Exchange rate
 */
export const calculateExchangeRate = (reserveA, reserveB) => {
  try {
    if (!reserveA || !reserveB) return '0';
    
    const reserveABN = ethers.BigNumber.from(reserveA);
    const reserveBBN = ethers.BigNumber.from(reserveB);
    
    if (reserveABN.isZero()) return '0';
    
    // rate = reserveB / reserveA
    const rate = reserveBBN.mul(ethers.constants.WeiPerEther).div(reserveABN);
    
    return ethers.utils.formatEther(rate);
  } catch (error) {
    console.error('Error calculating exchange rate:', error);
    return '0';
  }
};

/**
 * Format token amount for display
 * @param {string} amount - Amount in wei
 * @param {number} decimals - Token decimals
 * @param {number} precision - Display precision
 * @returns {string} Formatted amount
 */
export const formatTokenAmount = (amount, decimals = 18, precision = 4) => {
  try {
    if (!amount) return '0';
    const formatted = ethers.utils.formatUnits(amount, decimals);
    const num = parseFloat(formatted);
    
    if (num === 0) return '0';
    if (num < 0.0001) return '< 0.0001';
    
    return num.toFixed(precision);
  } catch (error) {
    console.error('Error formatting token amount:', error);
    return '0';
  }
};

/**
 * Parse user input to wei
 * @param {string} amount - User input amount
 * @param {number} decimals - Token decimals
 * @returns {string} Amount in wei
 */
export const parseTokenAmount = (amount, decimals = 18) => {
  try {
    if (!amount || amount === '') return '0';
    return ethers.utils.parseUnits(amount, decimals).toString();
  } catch (error) {
    console.error('Error parsing token amount:', error);
    return '0';
  }
};

/**
 * Validate if amount is greater than zero
 * @param {string} amount - Amount to validate
 * @returns {boolean} Is valid
 */
export const isValidAmount = (amount) => {
  try {
    if (!amount || amount === '') return false;
    const amountBN = ethers.BigNumber.from(amount);
    return amountBN.gt(0);
  } catch (error) {
    return false;
  }
};

/**
 * Calculate liquidity share percentage
 * @param {string} userLiquidity - User's liquidity balance
 * @param {string} totalLiquidity - Total pool liquidity
 * @returns {string} Share percentage
 */
export const calculateLiquidityShare = (userLiquidity, totalLiquidity) => {
  try {
    if (!userLiquidity || !totalLiquidity) return '0';
    
    const userLiquidityBN = ethers.BigNumber.from(userLiquidity);
    const totalLiquidityBN = ethers.BigNumber.from(totalLiquidity);
    
    if (totalLiquidityBN.isZero()) return '0';
    
    // share = (userLiquidity / totalLiquidity) * 100
    const share = userLiquidityBN.mul(10000).div(totalLiquidityBN);
    
    return (share.toNumber() / 100).toFixed(2);
  } catch (error) {
    console.error('Error calculating liquidity share:', error);
    return '0';
  }
};