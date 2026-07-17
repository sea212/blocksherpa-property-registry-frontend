import React, { useState } from 'react';
import { RegisterPropertyResult } from '../../services/contractService';

interface AddPropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegister: (address: string, price: number) => Promise<RegisterPropertyResult>;
}

const AddPropertyModal: React.FC<AddPropertyModalProps> = ({ isOpen, onClose, onRegister }) => {
  const [address, setAddress] = useState('');
  const [price, setPrice] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RegisterPropertyResult | null>(null);

  if (!isOpen) return null;

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) {
      setPrice(val);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!address.trim()) {
      setError('Please enter a valid property address.');
      return;
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      setError('Please enter a valid positive price with up to 2 decimal places.');
      return;
    }

    try {
      setLoading(true);
      const res = await onRegister(address.trim(), priceNum);
      setResult(res);
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err?.reason || err?.message || 'Transaction failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setAddress('');
    setPrice('');
    setError(null);
    setResult(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-8 shadow-2xl border border-[#E6E0DA] relative animate-fade-in">
        <button
          onClick={handleClose}
          className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <span className="material-icons text-2xl">close</span>
        </button>

        <h2 className="font-fraunces text-2xl font-bold text-[#111827] mb-2">
          Add Property on Blockchain
        </h2>
        <p className="font-manrope text-sm text-[#6B7280] mb-6">
          Register a new property smart contract entry on the Polygon Amoy testnet.
        </p>

        {result ? (
          <div className="space-y-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
              <span className="material-icons text-emerald-600 text-2xl">check_circle</span>
              <div>
                <h4 className="font-manrope font-bold text-emerald-900 text-sm">
                  Property Successfully Registered!
                </h4>
                <p className="font-manrope text-xs text-emerald-700 mt-1">
                  Transaction confirmed on blockchain.
                </p>
              </div>
            </div>

            <div className="bg-[#F8F6F6] rounded-xl p-4 border border-[#E6E0DA]">
              <span className="font-space-mono text-xs text-[#6B7280] block mb-1 uppercase tracking-wider">
                Transaction Hash
              </span>
              <p className="font-space-mono text-xs text-[#221410] break-all font-semibold select-all">
                {result.txHash}
              </p>
              <a
                href={result.explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-manrope font-bold text-xs text-[#D4755B] hover:text-[#B86851] mt-3 transition-colors"
              >
                View in Polygon Amoy Explorer
                <span className="material-icons text-sm">open_in_new</span>
              </a>
            </div>

            <button
              onClick={handleClose}
              className="w-full bg-[#D4755B] text-white font-manrope font-bold py-3 rounded-xl hover:bg-[#B86851] transition-all"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-red-700 font-manrope text-xs">
                <span className="material-icons text-base text-red-500">error_outline</span>
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block font-manrope text-xs font-semibold text-[#374151] mb-1.5 uppercase tracking-wider">
                Property Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. 742 Evergreen Terrace, Springfield"
                className="w-full bg-[#F8F6F6] border border-[#E6E0DA] rounded-xl px-4 py-3 font-manrope text-sm text-[#221410] focus:outline-none focus:border-[#D4755B] transition-colors"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block font-manrope text-xs font-semibold text-[#374151] mb-1.5 uppercase tracking-wider">
                Property Price (2 decimal places)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-space-mono text-sm">
                  $
                </span>
                <input
                  type="text"
                  value={price}
                  onChange={handlePriceChange}
                  placeholder="250000.00"
                  className="w-full bg-[#F8F6F6] border border-[#E6E0DA] rounded-xl pl-9 pr-4 py-3 font-space-mono text-sm text-[#221410] focus:outline-none focus:border-[#D4755B] transition-colors"
                  disabled={loading}
                />
              </div>
              <p className="font-manrope text-xs text-[#6B7280] mt-1">
                Will be converted to uint256 with 18 decimals on-chain.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="flex-1 border border-[#E6E0DA] text-[#374151] font-manrope font-bold py-3 rounded-xl hover:bg-gray-50 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-[#D4755B] text-white font-manrope font-bold py-3 rounded-xl hover:bg-[#B86851] transition-all shadow-md hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="material-icons animate-spin text-lg">autorenew</span>
                    Signing...
                  </>
                ) : (
                  'Register Property'
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddPropertyModal;
