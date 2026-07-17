import { ethers } from 'ethers';
import PropertyRegistryArtifact from '../abi/PropertyRegistry.json';

export interface OnChainProperty {
  id: number;
  physicalAddress: string;
  owner: string;
  price: number;
  priceFormatted: string;
  priceWei: string;
}

export interface RegisterPropertyResult {
  txHash: string;
  explorerUrl: string;
  propertyId?: number;
}

const DEFAULT_RPC_URL = 'http://127.0.0.1:8545';
const DEFAULT_CONTRACT_ADDRESS = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
const AMOY_EXPLORER_BASE_URL = 'https://amoy.polygonscan.com/tx';

export const getRpcUrl = (): string => {
  const url = import.meta.env.VITE_RPC_URL || DEFAULT_RPC_URL;
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return `http://${url}`;
  }
  return url;
};

export const getContractAddress = (): string => {
  return import.meta.env.VITE_PROPERTY_REGISTRY_ADDRESS || DEFAULT_CONTRACT_ADDRESS;
};

export const getExplorerTxUrl = (txHash: string): string => {
  return `${AMOY_EXPLORER_BASE_URL}/${txHash}`;
};

let cachedProvider: ethers.JsonRpcProvider | null = null;
let cachedProviderUrl = '';

export const getReadOnlyProvider = (): ethers.JsonRpcProvider => {
  const currentUrl = getRpcUrl();
  if (!cachedProvider || cachedProviderUrl !== currentUrl) {
    cachedProvider = new ethers.JsonRpcProvider(currentUrl);
    cachedProviderUrl = currentUrl;
  }
  return cachedProvider;
};

export const getReadOnlyContract = (): ethers.Contract => {
  const provider = getReadOnlyProvider();
  return new ethers.Contract(getContractAddress(), PropertyRegistryArtifact.abi, provider);
};

export const fetchNextPropertyId = async (): Promise<number> => {
  try {
    const contract = getReadOnlyContract();
    const nextId: bigint = await contract._nextPropertyId();
    return Number(nextId);
  } catch (error) {
    console.error('Failed to fetch _nextPropertyId:', error);
    return 1;
  }
};

export const fetchPropertyById = async (id: number): Promise<OnChainProperty | null> => {
  try {
    const contract = getReadOnlyContract();
    const [physicalAddress, owner, priceWei]: [string, string, bigint] = await contract.getProperty(id);
    if (!physicalAddress || owner === ethers.ZeroAddress) {
      return null;
    }
    const priceEthStr = ethers.formatUnits(priceWei, 18);
    const priceNum = parseFloat(priceEthStr);
    return {
      id,
      physicalAddress,
      owner,
      price: priceNum,
      priceFormatted: priceNum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      priceWei: priceWei.toString(),
    };
  } catch (error) {
    console.error(`Failed to fetch property ${id}:`, error);
    return null;
  }
};

export const fetchAllOnChainProperties = async (): Promise<OnChainProperty[]> => {
  const nextId = await fetchNextPropertyId();
  if (nextId <= 1) return [];

  const propertyPromises: Promise<OnChainProperty | null>[] = [];
  for (let i = 1; i < nextId; i++) {
    propertyPromises.push(fetchPropertyById(i));
  }

  const results = await Promise.all(propertyPromises);
  return results.filter((p): p is OnChainProperty => p !== null);
};

export const ensureMatchingNetwork = async (provider: ethers.BrowserProvider): Promise<void> => {
  const rpcUrl = getRpcUrl();
  const isLocal = rpcUrl.includes('127.0.0.1') || rpcUrl.includes('localhost');

  if (isLocal) {
    const localChainIdHex = '0x7a69'; // 31337 (Anvil default)
    try {
      await provider.send('wallet_switchEthereumChain', [{ chainId: localChainIdHex }]);
    } catch (switchError: any) {
      if (switchError.code === 4902 || switchError?.info?.error?.code === 4902) {
        await provider.send('wallet_addEthereumChain', [{
          chainId: localChainIdHex,
          chainName: 'Anvil Localhost',
          rpcUrls: [rpcUrl],
          nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
        }]);
      }
    }
  } else if (rpcUrl.includes('amoy')) {
    const amoyChainIdHex = '0x13882'; // 80002
    try {
      await provider.send('wallet_switchEthereumChain', [{ chainId: amoyChainIdHex }]);
    } catch (switchError: any) {
      if (switchError.code === 4902 || switchError?.info?.error?.code === 4902) {
        await provider.send('wallet_addEthereumChain', [{
          chainId: amoyChainIdHex,
          chainName: 'Polygon Amoy Testnet',
          rpcUrls: ['https://rpc-amoy.polygon.technology'],
          nativeCurrency: { name: 'POL', symbol: 'POL', decimals: 18 },
          blockExplorerUrls: ['https://amoy.polygonscan.com'],
        }]);
      }
    }
  }
};

export const registerPropertyOnChain = async (
  physicalAddress: string,
  priceNumber: number
): Promise<RegisterPropertyResult> => {
  if (!window.ethereum) {
    throw new Error('MetaMask or a Web3 wallet is required to sign transactions.');
  }

  const provider = new ethers.BrowserProvider(window.ethereum as any);
  await provider.send('eth_requestAccounts', []);
  await ensureMatchingNetwork(provider);
  const signer = await provider.getSigner();

  const contract = new ethers.Contract(
    getContractAddress(),
    PropertyRegistryArtifact.abi,
    signer
  );

  const priceStr = priceNumber.toFixed(2);
  const priceWei = ethers.parseUnits(priceStr, 18);

  const tx = await contract.registerProperty(physicalAddress, priceWei);
  const receipt = await tx.wait();

  return {
    txHash: receipt.hash || tx.hash,
    explorerUrl: getExplorerTxUrl(receipt.hash || tx.hash),
  };
};
