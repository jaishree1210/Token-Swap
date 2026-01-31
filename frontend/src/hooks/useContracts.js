import { useState, useCallback, useEffect } from 'react';
import { ethers } from 'ethers';
import { CONTRACTS, TOKENS } from '../constants';
import TokenABI from '../abis/TokenA.json';
import LiquidityPoolABI from '../abis/LiquidityPool.json';

export const useContracts = (signer, account) => {
  const [balances, setBalances] = useState({
    tokenA: '0',
    tokenB: '0'
  });
  const [reserves, setReserves] = useState({
    reserveA: '0',
    reserveB: '0'
  });
  const [userLiquidity, setUserLiquidity] = useState('0');
  const [totalLiquidity, setTotalLiquidity] = useState('0');
  const [loading, setLoading] = useState(false);

  // Get contract instances
  const getTokenAContract = useCallback(() => {
    if (!signer) return null;
    return new ethers.Contract(CONTRACTS.TOKEN_A, TokenABI, signer);
  }, [signer]);

  const getTokenBContract = useCallback(() => {
    if (!signer) return null;
    return new ethers.Contract(CONTRACTS.TOKEN_B, TokenABI, signer);
  }, [signer]);

  const getLiquidityPoolContract = useCallback(() => {
    if (!signer) return null;
    return new ethers.Contract(CONTRACTS.LIQUIDITY_POOL, LiquidityPoolABI, signer);
  }, [signer]);

  // Fetch user balances
  const fetchBalances = useCallback(async () => {
    if (!account || !signer) return;

    try {
      const tokenA = getTokenAContract();
      const tokenB = getTokenBContract();

      const [balanceA, balanceB] = await Promise.all([
        tokenA.balanceOf(account),
        tokenB.balanceOf(account)
      ]);

      setBalances({
        tokenA: balanceA.toString(),
        tokenB: balanceB.toString()
      });
    } catch (error) {
      console.error('Error fetching balances:', error);
    }
  }, [account, signer, getTokenAContract, getTokenBContract]);

  // Fetch pool reserves
  const fetchReserves = useCallback(async () => {
    if (!signer) return;

    try {
      const pool = getLiquidityPoolContract();
      
      const [reserveA, reserveB, totalLiq] = await Promise.all([
        pool.reserveA(),
        pool.reserveB(),
        pool.totalLiquidity()
      ]);

      setReserves({
        reserveA: reserveA.toString(),
        reserveB: reserveB.toString()
      });
      setTotalLiquidity(totalLiq.toString());
    } catch (error) {
      console.error('Error fetching reserves:', error);
    }
  }, [signer, getLiquidityPoolContract]);

  // Fetch user liquidity
  const fetchUserLiquidity = useCallback(async () => {
    if (!account || !signer) return;

    try {
      const pool = getLiquidityPoolContract();
      const liquidity = await pool.liquidityBalance(account);
      setUserLiquidity(liquidity.toString());
    } catch (error) {
      console.error('Error fetching user liquidity:', error);
    }
  }, [account, signer, getLiquidityPoolContract]);

  // Approve token spending
  const approveToken = useCallback(async (tokenAddress, amount) => {
    try {
      setLoading(true);
      const tokenContract = new ethers.Contract(tokenAddress, TokenABI, signer);
      
      const tx = await tokenContract.approve(CONTRACTS.LIQUIDITY_POOL, amount);
      await tx.wait();
      
      return { success: true, hash: tx.hash };
    } catch (error) {
      console.error('Error approving token:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  }, [signer]);

  // Check token allowance
  const checkAllowance = useCallback(async (tokenAddress) => {
    if (!account || !signer) return '0';

    try {
      const tokenContract = new ethers.Contract(tokenAddress, TokenABI, signer);
      const allowance = await tokenContract.allowance(account, CONTRACTS.LIQUIDITY_POOL);
      return allowance.toString();
    } catch (error) {
      console.error('Error checking allowance:', error);
      return '0';
    }
  }, [account, signer]);

  // Add liquidity
  const addLiquidity = useCallback(async (amountA, amountB) => {
    try {
      setLoading(true);
      const pool = getLiquidityPoolContract();
      
      const tx = await pool.addLiquidity(amountA, amountB);
      const receipt = await tx.wait();
      
      // Refresh balances and reserves
      await Promise.all([fetchBalances(), fetchReserves(), fetchUserLiquidity()]);
      
      return { success: true, hash: tx.hash, receipt };
    } catch (error) {
      console.error('Error adding liquidity:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  }, [signer, getLiquidityPoolContract, fetchBalances, fetchReserves, fetchUserLiquidity]);

  // Remove liquidity
  const removeLiquidity = useCallback(async (liquidity) => {
    try {
      setLoading(true);
      const pool = getLiquidityPoolContract();
      
      const tx = await pool.removeLiquidity(liquidity);
      const receipt = await tx.wait();
      
      // Refresh balances and reserves
      await Promise.all([fetchBalances(), fetchReserves(), fetchUserLiquidity()]);
      
      return { success: true, hash: tx.hash, receipt };
    } catch (error) {
      console.error('Error removing liquidity:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  }, [signer, getLiquidityPoolContract, fetchBalances, fetchReserves, fetchUserLiquidity]);

  // Swap tokens
  const swapTokens = useCallback(async (isAtoB, amountIn, minAmountOut) => {
    try {
      setLoading(true);
      const pool = getLiquidityPoolContract();
      
      let tx;
      if (isAtoB) {
        tx = await pool.swapAforB(amountIn, minAmountOut);
      } else {
        tx = await pool.swapBforA(amountIn, minAmountOut);
      }
      
      const receipt = await tx.wait();
      
      // Refresh balances and reserves
      await Promise.all([fetchBalances(), fetchReserves()]);
      
      return { success: true, hash: tx.hash, receipt };
    } catch (error) {
      console.error('Error swapping tokens:', error);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  }, [signer, getLiquidityPoolContract, fetchBalances, fetchReserves]);

  // Get amount out estimate
  const getAmountOut = useCallback(async (amountIn, reserveIn, reserveOut) => {
    try {
      const pool = getLiquidityPoolContract();
      const amountOut = await pool.getAmountOut(amountIn, reserveIn, reserveOut);
      return amountOut.toString();
    } catch (error) {
      console.error('Error getting amount out:', error);
      return '0';
    }
  }, [getLiquidityPoolContract]);

  // Initial data fetch
  useEffect(() => {
    if (account && signer) {
      fetchBalances();
      fetchReserves();
      fetchUserLiquidity();
    }
  }, [account, signer, fetchBalances, fetchReserves, fetchUserLiquidity]);

  return {
    balances,
    reserves,
    userLiquidity,
    totalLiquidity,
    loading,
    approveToken,
    checkAllowance,
    addLiquidity,
    removeLiquidity,
    swapTokens,
    getAmountOut,
    fetchBalances,
    fetchReserves,
    fetchUserLiquidity
  };
};