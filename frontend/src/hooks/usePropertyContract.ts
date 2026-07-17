import { useState, useEffect, useCallback } from 'react';
import {
  OnChainProperty,
  RegisterPropertyResult,
  fetchAllOnChainProperties,
  registerPropertyOnChain,
} from '../services/contractService';

const POLLING_INTERVAL_MS = 10000;

export interface UsePropertyContractReturn {
  onChainProperties: OnChainProperty[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  registerProperty: (address: string, price: number) => Promise<RegisterPropertyResult>;
}

export const usePropertyContract = (): UsePropertyContractReturn => {
  const [onChainProperties, setOnChainProperties] = useState<OnChainProperty[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProperties = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      setError(null);
      const data = await fetchAllOnChainProperties();
      setOnChainProperties(data);
    } catch (err: any) {
      console.error('Failed to load on-chain properties:', err);
      setError(err.message || 'Failed to sync with blockchain registry');
    } finally {
      if (isInitial) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProperties(true);
    const intervalId = setInterval(() => {
      fetchProperties(false);
    }, POLLING_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [fetchProperties]);

  const handleRegisterProperty = async (
    address: string,
    price: number
  ): Promise<RegisterPropertyResult> => {
    const result = await registerPropertyOnChain(address, price);
    await fetchProperties(false);
    return result;
  };

  return {
    onChainProperties,
    loading,
    error,
    refresh: () => fetchProperties(true),
    registerProperty: handleRegisterProperty,
  };
};
