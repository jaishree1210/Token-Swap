import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import {
  metaMaskWallet,
  walletConnectWallet,
  coinbaseWallet,
  trustWallet,
  injectedWallet,
} from '@rainbow-me/rainbowkit/wallets';
import { sepolia } from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'Leaf Swap',
  projectId: 'YOUR_WALLETCONNECT_PROJECT_ID', // Replace with your real WalletConnect Project ID
  chains: [sepolia],
  autoConnect: false,
  wallets: [
    {
      groupName: 'Popular',
      wallets: [
        metaMaskWallet,
        walletConnectWallet,
        coinbaseWallet,
        trustWallet,
      ],
    },
    {
      groupName: 'Others',
      wallets: [injectedWallet],
    },
  ],
});
