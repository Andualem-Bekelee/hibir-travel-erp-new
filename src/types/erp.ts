export interface CommunicationEntry {
  id: string;
  date: string;
  channel: 'Call' | 'Email' | 'WhatsApp' | 'In-Person';
  summary: string;
  author: string;
}

export interface Customer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  nationality: string;
  passportNumber: string;
  idDocumentImageUrl?: string;
  customerType: 'Individual' | 'Corporate' | 'Group';
  leadSource: 'Website' | 'Referral' | 'Walk-In' | 'Agency Partner' | 'Corporate';
  leadStatus: 'New' | 'Contacted' | 'Qualified' | 'Proposal Sent' | 'Won' | 'Lost';
  opportunityTitle: string;
  opportunityValue: number;
  probability: number;
  followUpDate: string;
  assignedAgent: string;
  notes: string;
  communications: CommunicationEntry[];
  createdAt: string;
}

export interface ItineraryDay {
  day: number;
  title: string;
  destination: string;
  activities: string;
  meals: string;
}

export interface TourPackage {
  id: string;
  code: string;
  name: string;
  category: 'Domestic' | 'International';
  tourType: 'Group' | 'Individual';
  durationDays: number;
  destinations: string[];
  priceUsd: number;
  groupDiscountPct: number;
  maxGroupSize: number;
  active: boolean;
  highlights: string;
  itinerary: ItineraryDay[];
}

export interface FlightBooking {
  id: string;
  pnr: string;
  ticketNumber: string;
  passengerName: string;
  passportNumber: string;
  idDocumentImageUrl?: string;
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureDate: string;
  arrivalDate: string;
  cabinClass: 'Economy' | 'Business' | 'First';
  fareUsd: number;
  status: 'Reserved' | 'Ticketed' | 'Cancelled' | 'Refunded';
  issuedDate: string;
  refundAmountUsd: number;
  cancellationReason?: string;
}

export interface Hotel {
  id: string;
  name: string;
  city: string;
  country: string;
  stars: number;
  totalRooms: number;
  availableRooms: number;
  standardRateUsd: number;
  contactPhone: string;
  contactEmail: string;
  imageUrl?: string;
}

export interface HotelReservation {
  id: string;
  reservationCode: string;
  hotelId: string;
  hotelName: string;
  guestName: string;
  roomType: 'Standard' | 'Deluxe' | 'Suite' | 'Twin';
  roomsCount: number;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  nightlyRateUsd: number;
  totalUsd: number;
  paidUsd: number;
  checkStatus: 'Confirmed' | 'Checked In' | 'Checked Out' | 'Cancelled';
  paymentStatus: 'Unpaid' | 'Partial' | 'Paid';
  roomImageUrl?: string;
}

export interface Vehicle {
  id: string;
  plateNumber: string;
  model: string;
  vehicleType: '4x4 Land Cruiser' | 'Coaster Bus' | 'Minivan' | 'Sedan';
  capacity: number;
  driverName: string;
  driverPhone: string;
  driverLicense: string;
  assignedTour: string;
  status: 'Available' | 'On Trip' | 'Maintenance';
  odometerKm: number;
  nextServiceKm: number;
}

export interface FleetLog {
  id: string;
  vehicleId: string;
  plateNumber: string;
  logType: 'Trip' | 'Fuel' | 'Maintenance' | 'Expense';
  date: string;
  routeOrDetail: string;
  driverName: string;
  fuelLiters: number;
  costUsd: number;
  status: 'Completed' | 'Scheduled' | 'In Progress';
}

export interface TourActivity {
  id: string;
  day: number;
  time: string;
  title: string;
  location: string;
  completed: boolean;
}

export interface MemberArrival {
  name: string;
  arrivalDate: string;
  departureDate: string;
  flightNumber: string;
  notes?: string;
}

export interface TourOperation {
  id: string;
  tourCode: string;
  packageName: string;
  groupName: string;
  leaderName: string;
  destinations: string[];
  startDate: string;
  endDate: string;
  assignedGuide: string;
  assignedVehicle: string;
  branch: string;
  paxCount: number;
  travelers: string[];
  memberArrivals?: MemberArrival[];
  specialRequirements: string;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
  cancellationReason?: string;
  cancelledAt?: string;
  completionReport: string;
  activities: TourActivity[];
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  reference: string;
  issueDate: string;
  dueDate: string;
  subtotalUsd: number;
  taxRatePct: number;
  taxUsd: number;
  totalUsd: number;
  paidUsd: number;
  status: 'Paid' | 'Partial' | 'Unpaid' | 'Overdue';
}

export interface VendorBill {
  id: string;
  billNumber: string;
  vendorName: string;
  category: 'Airline' | 'Hotel' | 'Transport' | 'Tour Partner' | 'Operations';
  billDate: string;
  dueDate: string;
  amountUsd: number;
  paidUsd: number;
  status: 'Paid' | 'Unpaid' | 'Partial';
}

export interface FinanceTransaction {
  id: string;
  date: string;
  type: 'Income' | 'Expense';
  category: string;
  description: string;
  amountUsd: number;
  branch: string;
}

export type ModuleId =
  | 'dashboard'
  | 'crm'
  | 'packages'
  | 'flights'
  | 'hotels'
  | 'fleet'
  | 'operations'
  | 'finance'
  | 'hrm'
  | 'extensions';

export type StaffRole =
  | 'System Admin'
  | 'Operations Manager'
  | 'Branch Manager'
  | 'Travel Consultant'
  | 'Accountant'
  | 'Tour Guide'
  | 'Driver';

export interface ModulePermission {
  view: boolean;
  manage: boolean;
}

export interface StaffPermissions {
  modules: Record<ModuleId, ModulePermission>;
  canDeleteRecords: boolean;
  canApproveLeavesAndPayroll: boolean;
  canManageRoles: boolean;
  canExportReports: boolean;
}

export interface RolePermissionTemplate {
  id: string;
  role: StaffRole;
  description: string;
  permissions: StaffPermissions;
}

export interface StaffSessionUser {
  id: string;
  employeeCode: string;
  fullName: string;
  role: StaffRole;
  branch: string;
  email: string;
  accessStatus: 'Active' | 'Suspended';
  permissions: StaffPermissions;
}

export interface StaffSwitcherEntry {
  id: string;
  employeeCode: string;
  fullName: string;
  role: StaffRole;
  branch: string;
  accessStatus: 'Active' | 'Suspended';
}

export interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  role: StaffRole;
  department: string;
  branch: string;
  email: string;
  phone: string;
  baseSalaryUsd: number;
  assignedTour: string;
  attendanceToday: 'Present' | 'On Tour' | 'Leave' | 'Absent';
  joinDate: string;
  accessStatus?: 'Active' | 'Suspended';
  permissions?: StaffPermissions;
  customPermissions?: boolean;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveType: 'Annual' | 'Sick' | 'Field Rest' | 'Emergency';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  role: string;
  month: string;
  baseSalaryUsd: number;
  allowanceUsd: number;
  taxDeductionUsd: number;
  netPayUsd: number;
  status: 'Paid' | 'Pending';
}

export interface VisaApplication {
  id: string;
  applicantName: string;
  passportNumber: string;
  destinationCountry: string;
  visaType: 'Tourist' | 'Business' | 'e-Visa' | 'Transit';
  submittedDate: string;
  appointmentDate: string;
  requirementsMet: string;
  feeUsd: number;
  status: 'Submitted' | 'Processing' | 'Approved' | 'Rejected';
}

export interface TravelDocument {
  id: string;
  ownerName: string;
  docType: 'Passport' | 'Visa' | 'E-Ticket' | 'Hotel Voucher' | 'Insurance' | 'Permit';
  documentNumber: string;
  referenceTour: string;
  expiryDate: string;
  verified: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  category: 'Airline' | 'Hotel' | 'Transport Provider' | 'Tour Partner';
  city: string;
  contactPerson: string;
  phone: string;
  email: string;
  contractTerms: string;
  status: 'Active' | 'Inactive';
}

export interface ProcurementOrder {
  id: string;
  poNumber: string;
  supplierName: string;
  itemDescription: string;
  requestedBy: string;
  requestDate: string;
  amountUsd: number;
  status: 'Requested' | 'Approved' | 'Ordered' | 'Received';
}

export interface CommissionRule {
  id: string;
  agentName: string;
  channel: 'Internal Sales' | 'Sub-Agent' | 'Corporate Partner';
  bookingReference: string;
  bookingTotalUsd: number;
  ratePct: number;
  commissionUsd: number;
  payoutStatus: 'Pending' | 'Paid';
}

export interface OnlineBookingRequest {
  id: string;
  requestCode: string;
  customerName: string;
  email: string;
  phone: string;
  packageId: string;
  packageName: string;
  preferredDate: string;
  travelersCount: number;
  estimatedTotalUsd: number;
  notes: string;
  status: 'Pending Review' | 'Converted' | 'Declined';
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  country?: string;
  branchType?: 'Domestic' | 'Foreign';
  managerName: string;
  phone: string;
  staffCount: number;
  monthlyRevenueUsd: number;
  status: 'Active' | 'Seasonal';
}

export interface NotificationLog {
  id: string;
  recipient: string;
  channel: 'Email' | 'SMS';
  subject: string;
  triggerType: 'Booking Reminder' | 'Flight Alert' | 'Payment Due' | 'Visa Update';
  scheduledFor: string;
  status: 'Queued' | 'Sent';
}

export interface DashboardSummary {
  totalBookings: number;
  totalRevenueUsd: number;
  totalExpensesUsd: number;
  netProfitUsd: number;
  outstandingPaymentsUsd: number;
  taxLiabilityUsd: number;
  activeToursCount: number;
  customersStats: {
    total: number;
    qualifiedLeads: number;
    individual: number;
    corporate: number;
    group: number;
  };
  flightStats: {
    total: number;
    ticketed: number;
    reserved: number;
    cancelledOrRefunded: number;
    totalFareUsd: number;
  };
  hotelStats: {
    totalReservations: number;
    checkedIn: number;
    availableRooms: number;
    totalRooms: number;
    outstandingHotelUsd: number;
  };
  expenseBreakdown: {
    supplierBillsUsd: number;
    fleetUsd: number;
    payrollUsd: number;
    operatingUsd: number;
  };
  tourProfitability: Array<{
    packageName: string;
    category: string;
    bookings: number;
    revenueUsd: number;
    estimatedCostUsd: number;
    profitUsd: number;
    marginPct: number;
  }>;
  groupInformations: Array<{
    id: string;
    tourCode: string;
    groupName: string;
    leaderName: string;
    packageName: string;
    paxCount: number;
    startDate: string;
    endDate: string;
    assignedGuide: string;
    travelers: string[];
    memberArrivals: MemberArrival[];
    specialRequirements: string;
    status: string;
    cancellationReason?: string;
    cancelledAt?: string;
  }>;
}

export interface PortalCustomerUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  nationality: string;
  createdAt: string;
}

export interface CustomerAccount extends PortalCustomerUser {
  passwordHash: string;
}

export interface PortalBooking {
  id: string;
  bookingCode: string;
  customerAccountId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  serviceType: 'tour' | 'hotel' | 'flight' | 'car';
  itemId: string;
  title: string;
  subtitle: string;
  startDate: string;
  endDate?: string;
  quantity: number;
  unitLabel: string;
  totalEtb: number;
  notes?: string;
  status: 'Confirmed' | 'Pending Confirmation' | 'Cancelled';
  createdAt: string;
}

export interface SupportInquiry {
  id: string;
  ticketCode: string;
  name: string;
  email: string;
  phone?: string;
  topic: 'General Inquiry' | 'Tour Customization' | 'Booking Support' | 'Group & Corporate' | 'Feedback';
  message: string;
  status: 'Open' | 'Responded';
  createdAt: string;
}

export interface PortalTourPackage extends TourPackage {
  priceEtb: number;
}

export interface PortalHotelSummary {
  id: string;
  name: string;
  city: string;
  country: string;
  stars: number;
  availableRooms: number;
  standardRateEtb: number;
  imageUrl?: string;
}

export interface PortalVehicleSummary {
  id: string;
  model: string;
  vehicleType: Vehicle['vehicleType'];
  capacity: number;
  status: Vehicle['status'];
  dailyRateEtb: number;
  transmission: string;
  withDriver: boolean;
}

export interface PortalFlightSchedule {
  id: string;
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  economyEtb: number;
  businessEtb: number;
  frequency: string;
}

export interface PortalCatalogResponse {
  usdToEtbRate: number;
  packages: PortalTourPackage[];
  hotels: PortalHotelSummary[];
  vehicles: PortalVehicleSummary[];
  flightsCatalog: PortalFlightSchedule[];
}

export interface ForeignBranchTravelerSnapshot {
  customerId: string;
  fullName: string;
  email: string;
  phone: string;
  nationality: string;
  passportNumber: string;
}

export interface ForeignBranchDispatch {
  id: string;
  dispatchCode: string;
  branchId: string;
  branchCode: string;
  branchName: string;
  dispatchType: 'Group' | 'Individual';
  groupName: string;
  leaderName: string;
  travelerCount: number;
  customers: ForeignBranchTravelerSnapshot[];
  packageId: string;
  packageName: string;
  arrivalDate: string;
  departureDate: string;
  flightNumber: string;
  notes: string;
  status: 'Sent to HQ' | 'Received by HQ' | 'Scheduled' | 'Cancelled';
  linkedTourCode?: string;
  createdAt: string;
}

