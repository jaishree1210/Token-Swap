// Contract addresses on Sepolia testnet
export const CONTRACTS = {
  TOKEN_A: '0xb40467B675f92B48Ff9C9477Be639DE44AC20FEc',
  TOKEN_B: '0xaB37AC04c4e5FaA278ac1Cd17C2fD05136fc7e3E',
  LIQUIDITY_POOL: '0x54147bE3B271dB8A3203D2BbF58dC453d674846C' // Update this after deployment
};

// Chain configuration
export const CHAIN_CONFIG = {
  chainId: 11155111, // Sepolia
  chainName: 'Sepolia',
  rpcUrl: 'https://sepolia.infura.io/v3/YOUR_INFURA_KEY',
  blockExplorer: 'https://sepolia.etherscan.io'
};

// Token information
export const TOKENS = {
  A: {
    symbol: 'SEP',
    name: 'Sepolia Token',
    decimals: 18,
    address: CONTRACTS.TOKEN_A
  },
  B: {
    symbol: 'USDT',
    name: 'USDC Test',
    decimals: 18,
    address: CONTRACTS.TOKEN_B
  }
};

// Slippage tolerance options
export const SLIPPAGE_OPTIONS = [0.1, 0.5, 1.0, 3.0];

// Default slippage tolerance (in %)
export const DEFAULT_SLIPPAGE = 0.5;




