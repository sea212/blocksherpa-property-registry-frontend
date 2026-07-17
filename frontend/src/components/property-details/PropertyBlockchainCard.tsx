import React, { useState, useEffect } from 'react';
import {
  OnChainProperty,
  RegisterPropertyResult,
  fetchPropertyById,
  registerPropertyOnChain,
  getExplorerTxUrl,
} from '../../services/contractService';

interface PropertyBlockchainCardProps {
  propertyId: string;
  location: string;
  price: number;
}

const PropertyBlockchainCard: React.FC<PropertyBlockchainCardProps> = ({
  propertyId,
  location,
  price,
}) => {
  const numericId = parseInt(propertyId, 10);
  const validNumericId = !isNaN(numericId) && numericId > 0 ? numericId : null;

  const [onChainData, setOnChainData] = useState<OnChainProperty | null>(null);
  const [checking, setChecking] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [txResult, setTxResult] = useState<RegisterPropertyResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const checkOnChain = async () => {
      if (!validNumericId) {
        if (isMounted) setChecking(false);
        return;
      }
      try {
        setChecking(true);
        const res = await fetchPropertyById(validNumericId);
        if (isMounted) setOnChainData(res);
      } catch (err) {
        console.error('Error checking on-chain status:', err);
      } finally {
        if (isMounted) setChecking(false);
      }
    };
    checkOnChain();
    return () => {
      isMounted = false;
    };
  }, [validNumericId]);

  const handleRegister = async () => {
    setError(null);
    try {
      setRegistering(true);
      const res = await registerPropertyOnChain(location, price);
      setTxResult(res);
      if (validNumericId) {
        const updated = await fetchPropertyById(validNumericId);
        if (updated) setOnChainData(updated);
      }
    } catch (err: any) {
      console.error('Failed to register property on blockchain:', err);
      setError(err?.reason || err?.message || 'Transaction failed or rejected by wallet.');
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-[#1F1412] to-[#2D1B17] text-white p-6 rounded-2xl shadow-xl border border-white/10 mb-8 relative overflow-hidden">
      <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="material-icons text-[#D4755B] text-2xl">verified_user</span>
          <h3 className="font-syne font-bold text-lg text-white">Blockchain Registry Status</h3>
        </div>

        {checking ? (
          <span className="bg-white/10 text-white/70 font-manrope text-xs px-3 py-1 rounded-full flex items-center gap-1">
            <span className="material-icons animate-spin text-xs">autorenew</span> Checking...
          </span>
        ) : onChainData ? (
          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-manrope font-semibold text-xs px-3 py-1 rounded-full flex items-center gap-1">
            <span className="material-icons text-xs">check_circle</span> Registered on-chain
          </span>
        ) : (
          <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 font-manrope font-semibold text-xs px-3 py-1 rounded-full flex items-center gap-1">
            <span className="material-icons text-xs">help_outline</span> Not Registered
          </span>
        )}
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/40 rounded-xl p-3 mb-4 flex items-center gap-2 text-red-200 text-xs font-manrope">
          <span className="material-icons text-sm text-red-400">error</span>
          <span>{error}</span>
        </div>
      )}

      {onChainData ? (
        <div className="space-y-3 font-space-mono text-xs">
          <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5">
            <span className="text-white/60">Property ID</span>
            <span className="text-white font-bold">#{onChainData.id}</span>
          </div>

          <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5">
            <span className="text-white/60">On-Chain Owner</span>
            <span className="text-emerald-400 font-medium truncate max-w-[200px]" title={onChainData.owner}>
              {onChainData.owner}
            </span>
          </div>

          <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5">
            <span className="text-white/60">On-Chain Price</span>
            <span className="text-white font-bold">${onChainData.priceFormatted}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="font-manrope text-xs text-white/80 leading-relaxed">
            This property is not currently registered in the smart contract registry on the Polygon Amoy testnet.
          </p>

          <button
            onClick={handleRegister}
            disabled={registering || checking}
            className="w-full bg-[#D4755B] hover:bg-[#B86851] text-white font-manrope font-bold py-3 px-4 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 text-sm cursor-pointer"
          >
            {registering ? (
              <>
                <span className="material-icons animate-spin text-lg">autorenew</span>
                Signing & Registering...
              </>
            ) : (
              <>
                <span className="material-icons text-lg">how_to_reg</span>
                Register on Blockchain
              </>
            )}
          </button>
        </div>
      )}

      {txResult && (
        <div className="mt-4 bg-emerald-900/40 border border-emerald-500/40 rounded-xl p-4 text-xs font-manrope space-y-2">
          <div className="flex items-center gap-2 text-emerald-300 font-bold">
            <span className="material-icons text-sm">task_alt</span>
            Transaction Confirmed!
          </div>
          <p className="font-space-mono text-[11px] text-white/80 break-all select-all">
            Hash: {txResult.txHash}
          </p>
          <a
            href={txResult.explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-[#D4755B] hover:text-[#E88B72] transition-colors"
          >
            View on Polygon Amoy Block Explorer
            <span className="material-icons text-xs">open_in_new</span>
          </a>
        </div>
      )}
    </div>
  );
};

export default PropertyBlockchainCard;
