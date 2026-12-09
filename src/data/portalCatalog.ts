import type { PortalHotelSummary, PortalTourPackage } from '../types/erp';

export const HERO_IMAGE = '/src/assets/images/hero_ethiopia_panorama_1796114380560.jpg';

export const PORTAL_IMAGES = {
  simien: '/src/assets/images/hero_ethiopia_simien_1796110578928.jpg',
  lalibela: '/src/assets/images/dest_lalibela_churches_1796110580017.jpg',
  danakil: '/src/assets/images/dest_danakil_dallol_1796110579071.jpg',
  bahirdar: '/src/assets/images/dest_bahirdar_tisissat_1796110581556.jpg',
  bale: '/src/assets/images/dest_bale_mountains_1796110581270.jpg',
  resort: '/src/assets/images/hotel_addis_resort_1796110582467.jpg',
} as const;

export interface DestinationShowcase {
  id: string;
  name: string;
  region: string;
  tagline: string;
  bestSeason: string;
  startingEtb: number;
  image: string;
  searchQuery: string;
}

export const ETHIOPIAN_DESTINATIONS: DestinationShowcase[] = [
  {
    id: 'dest-lalibela',
    name: 'Lalibela',
    region: 'Amhara Highlands',
    tagline: 'Twelfth-century monolithic rock-hewn churches carved from living volcanic tuff.',
    bestSeason: 'Oct – Mar',
    startingEtb: 145000,
    image: PORTAL_IMAGES.lalibela,
    searchQuery: 'Lalibela',
  },
  {
    id: 'dest-simien',
    name: 'Simien Mountains',
    region: 'Northern Escarpment',
    tagline: 'Dramatic basalt cliffs above 4,000m, home to Gelada baboons and Walia ibex.',
    bestSeason: 'Oct – Apr',
    startingEtb: 138000,
    image: PORTAL_IMAGES.simien,
    searchQuery: 'Simien',
  },
  {
    id: 'dest-danakil',
    name: 'Danakil & Dallol',
    region: 'Afar Rift Valley',
    tagline: 'Electric mineral salt terraces, geothermal springs, and the Erta Ale lava lake.',
    bestSeason: 'Nov – Feb',
    startingEtb: 185000,
    image: PORTAL_IMAGES.danakil,
    searchQuery: 'Danakil',
  },
  {
    id: 'dest-bahirdar',
    name: 'Bahir Dar & Lake Tana',
    region: 'Blue Nile Basin',
    tagline: 'Thundering Tis Issat waterfalls and forested island monasteries rich in frescoes.',
    bestSeason: 'Sep – Mar',
    startingEtb: 77500,
    image: PORTAL_IMAGES.bahirdar,
    searchQuery: 'Bahir Dar',
  },
  {
    id: 'dest-bale',
    name: 'Bale Mountains',
    region: 'Oromia Alpine Plateau',
    tagline: 'Afro-alpine Sanetti moorlands, endemic Ethiopian wolves, and Harenna cloud forest.',
    bestSeason: 'Nov – Mar',
    startingEtb: 131250,
    image: PORTAL_IMAGES.bale,
    searchQuery: 'Bale',
  },
  {
    id: 'dest-bishoftu',
    name: 'Bishoftu & Addis Ababa',
    region: 'Crater Lakes & Capital',
    tagline: 'Volcanic lakeside spa resorts, Entoto viewpoints, and historic coffee culture.',
    bestSeason: 'Year-Round',
    startingEtb: 23125,
    image: PORTAL_IMAGES.resort,
    searchQuery: 'Addis',
  },
];

export function getPackageImage(pkg: Pick<PortalTourPackage, 'id' | 'name' | 'destinations'>): string {
  const hay = `${pkg.id} ${pkg.name} ${pkg.destinations.join(' ')}`.toLowerCase();
  if (hay.includes('danakil') || hay.includes('dallol') || hay.includes('erta')) {
    return PORTAL_IMAGES.danakil;
  }
  if (hay.includes('bale') || hay.includes('sanetti') || hay.includes('rift')) {
    return PORTAL_IMAGES.bale;
  }
  if (hay.includes('tana') || hay.includes('bahir dar') || hay.includes('nile')) {
    return PORTAL_IMAGES.bahirdar;
  }
  if (hay.includes('lalibela') || hay.includes('gondar')) {
    return PORTAL_IMAGES.lalibela;
  }
  if (hay.includes('simien')) {
    return PORTAL_IMAGES.simien;
  }
  return PORTAL_IMAGES.resort;
}

export function getHotelImage(hotel: Pick<PortalHotelSummary, 'id' | 'name' | 'city' | 'imageUrl'>): string {
  if (hotel.imageUrl) return hotel.imageUrl;
  const hay = `${hotel.id} ${hotel.name} ${hotel.city}`.toLowerCase();
  if (hay.includes('lalibela')) return PORTAL_IMAGES.lalibela;
  if (hay.includes('bahir dar')) return PORTAL_IMAGES.bahirdar;
  if (hay.includes('bale') || hay.includes('dinsho')) return PORTAL_IMAGES.bale;
  return PORTAL_IMAGES.resort;
}

export function getHotelAmenities(hotel: Pick<PortalHotelSummary, 'city' | 'stars'>): string[] {
  const base = ['Complimentary Breakfast', 'Airport Shuttle', 'High-Speed Wi-Fi'];
  if (hotel.stars >= 5) {
    return [...base, 'Spa & Heated Pool', '24h Concierge'];
  }
  if (hotel.city.toLowerCase().includes('bale') || hotel.city.toLowerCase().includes('lalibela')) {
    return [...base, 'Panoramic Terrace', 'Guided Trail Desk'];
  }
  return [...base, 'Lakeside Dining'];
}
