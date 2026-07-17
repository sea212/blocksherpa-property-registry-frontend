import React, { useState, useEffect, useMemo } from 'react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import FilterSidebar from '../components/properties/FilterSidebar';
import PropertiesHeader from '../components/properties/PropertiesHeader';
import PropertiesGrid from '../components/properties/PropertiesGrid';
import LoadingState from '../components/common/LoadingState';
import AddPropertyModal from '../components/properties/AddPropertyModal';
import { propertiesAPI } from '../services/api';
import { usePropertyContract } from '../hooks/usePropertyContract';
import { OnChainProperty } from '../services/contractService';
import { useSEO } from '../hooks/useSEO';

import glassPavilion from '../images/The Glass Pavilion.jpg';
import skylinePenthouse from '../images/Skyline Penthouse.jpg';
import desertOasis from '../images/Desert Oasis.jpg';
import coastalRetreat from '../images/Coastal Retreat.jpg';

export interface Property {
  _id: string;
  title: string;
  location: string;
  price: number;
  image: string[];
  beds: number;
  baths: number;
  sqm: number;
  type: string;
  availability: string;
  description: string;
  amenities: string[];
  phone: string;
  isOnChain?: boolean;
  onChainOwner?: string;
}

const DEFAULT_IMAGES = [glassPavilion, skylinePenthouse, desertOasis, coastalRetreat];

const mapOnChainToProperty = (item: OnChainProperty): Property => {
  const imgIndex = (item.id - 1) % DEFAULT_IMAGES.length;
  return {
    _id: String(item.id),
    title: item.physicalAddress.split(',')[0] || `Property #${item.id}`,
    location: item.physicalAddress,
    price: item.price,
    image: [DEFAULT_IMAGES[imgIndex]],
    beds: 3,
    baths: 2,
    sqm: 220,
    type: 'Villa',
    availability: 'Buy',
    description: `Blockchain registered property #${item.id}. Owner: ${item.owner}`,
    amenities: ['On-Chain Verified', 'Smart Contract Locked', 'Parking', 'Security'],
    phone: '+1 (555) 123-4567',
    isOnChain: true,
    onChainOwner: item.owner,
  };
};

const PropertiesPage: React.FC = () => {
  useSEO({
    title: 'Properties - Browse Listings',
    description: 'Browse apartments, houses, villas, and more on REChain.',
  });

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [backendProperties, setBackendProperties] = useState<Property[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState('featured');
  const [filters, setFilters] = useState<{
    location?: string;
    propertyType?: string[];
    availability?: string;
    priceRange?: [number, number];
    bedrooms?: number;
    bathrooms?: number;
    amenities?: string[];
  }>({});

  const { onChainProperties, loading: contractLoading, registerProperty } = usePropertyContract();

  useEffect(() => {
    const fetchBackend = async () => {
      try {
        const { data } = await propertiesAPI.getAll();
        if (data.success && data.property) {
          setBackendProperties(data.property);
        }
      } catch (err) {
        console.warn('Backend properties API un-reachable, using smart contract data:', err);
      }
    };
    fetchBackend();
  }, []);

  const allProperties = useMemo(() => {
    const convertedOnChain = onChainProperties.map(mapOnChainToProperty);
    const existingOnChainIds = new Set(convertedOnChain.map((p) => p._id));
    const nonDuplicatedBackend = backendProperties.filter((p) => !existingOnChainIds.has(p._id));
    return [...convertedOnChain, ...nonDuplicatedBackend];
  }, [onChainProperties, backendProperties]);

  const filteredProperties = useMemo(() => {
    let result = [...allProperties];

    if (filters.location) {
      const loc = filters.location.toLowerCase();
      result = result.filter((p) => p.location.toLowerCase().includes(loc));
    }

    if (filters.propertyType && filters.propertyType.length > 0) {
      result = result.filter((p) =>
        filters.propertyType!.some((t) => t.toLowerCase() === p.type.toLowerCase())
      );
    }

    if (filters.availability) {
      const avail = filters.availability.toLowerCase();
      result = result.filter((p) => p.availability.toLowerCase() === avail);
    }

    if (filters.priceRange) {
      const [min, max] = filters.priceRange;
      const minPrice = min * 1000000;
      const maxPrice = max * 1000000;
      result = result.filter((p) => {
        if (p.price < minPrice) return false;
        if (max >= 200) return true;
        return p.price <= maxPrice;
      });
    }

    if (filters.bedrooms && filters.bedrooms > 0) {
      result = result.filter((p) => p.beds >= filters.bedrooms!);
    }

    if (filters.bathrooms && filters.bathrooms > 0) {
      result = result.filter((p) => p.baths >= filters.bathrooms!);
    }

    if (filters.amenities && filters.amenities.length > 0) {
      result = result.filter((p) =>
        filters.amenities!.every((filterAmenity) =>
          p.amenities.some((propAmenity) => propAmenity.toLowerCase() === filterAmenity.toLowerCase())
        )
      );
    }

    switch (sortBy) {
      case 'price-low':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'beds':
        result.sort((a, b) => b.beds - a.beds);
        break;
      case 'newest':
        result.sort((a, b) => b._id.localeCompare(a._id));
        break;
      default:
        break;
    }

    return result;
  }, [allProperties, filters, sortBy]);

  return (
    <div className="bg-white min-h-screen">
      <Navbar />

      <div className="flex">
        <FilterSidebar onFilterChange={setFilters} />

        <div className="flex-1">
          <PropertiesHeader
            totalProperties={filteredProperties.length}
            onSortChange={setSortBy}
            onViewChange={setViewMode}
            onAddProperty={() => setIsAddModalOpen(true)}
          />

          {contractLoading && filteredProperties.length === 0 && (
            <LoadingState message="Loading properties from smart contract..." />
          )}

          {!contractLoading && filteredProperties.length === 0 && (
            <div className="flex items-center justify-center py-24">
              <div className="text-center">
                <span className="material-icons text-4xl text-[#9CA3AF] mb-4">search_off</span>
                <p className="font-manrope text-[#374151] mb-2">No properties found</p>
                <p className="font-manrope font-extralight text-sm text-[#6B7280]">
                  Try adjusting your filters or add a new property on-chain.
                </p>
              </div>
            </div>
          )}

          {filteredProperties.length > 0 && (
            <PropertiesGrid properties={filteredProperties} viewMode={viewMode} />
          )}
        </div>
      </div>

      <AddPropertyModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onRegister={registerProperty}
      />

      <Footer />
    </div>
  );
};

export default PropertiesPage;
