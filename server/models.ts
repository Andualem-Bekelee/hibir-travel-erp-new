import mongoose from 'mongoose';

const { Schema } = mongoose;

const CustomerSchema = new Schema({
  id: { type: String, required: true, unique: true },
  fullName: { type: String, required: true },
  email: String,
  phone: String,
  nationality: String,
  passportNumber: String,
  idDocumentImageUrl: String,
  customerType: String,
  leadSource: String,
  leadStatus: String,
  opportunityTitle: String,
  opportunityValue: Number,
  probability: Number,
  followUpDate: String,
  assignedAgent: String,
  notes: String,
  communications: [
    {
      id: String,
      date: String,
      channel: String,
      summary: String,
      author: String,
    },
  ],
  createdAt: String,
});

const PackageSchema = new Schema({
  id: { type: String, required: true, unique: true },
  code: String,
  name: { type: String, required: true },
  category: String,
  tourType: String,
  durationDays: Number,
  destinations: [String],
  priceUsd: Number,
  groupDiscountPct: Number,
  maxGroupSize: Number,
  active: Boolean,
  highlights: String,
  itinerary: [
    {
      day: Number,
      title: String,
      destination: String,
      activities: String,
      meals: String,
    },
  ],
});

const FlightSchema = new Schema({
  id: { type: String, required: true, unique: true },
  pnr: String,
  ticketNumber: String,
  passengerName: String,
  passportNumber: String,
  idDocumentImageUrl: String,
  airline: String,
  flightNumber: String,
  origin: String,
  destination: String,
  departureDate: String,
  arrivalDate: String,
  cabinClass: String,
  fareUsd: Number,
  status: String,
  issuedDate: String,
  refundAmountUsd: Number,
  cancellationReason: String,
});

const HotelSchema = new Schema({
  id: { type: String, required: true, unique: true },
  name: String,
  city: String,
  country: String,
  stars: Number,
  totalRooms: Number,
  availableRooms: Number,
  standardRateUsd: Number,
  contactPhone: String,
  contactEmail: String,
  imageUrl: String,
});

const HotelReservationSchema = new Schema({
  id: { type: String, required: true, unique: true },
  reservationCode: String,
  hotelId: String,
  hotelName: String,
  guestName: String,
  roomType: String,
  roomsCount: Number,
  checkInDate: String,
  checkOutDate: String,
  nights: Number,
  nightlyRateUsd: Number,
  totalUsd: Number,
  paidUsd: Number,
  checkStatus: String,
  paymentStatus: String,
  roomImageUrl: String,
});

const VehicleSchema = new Schema({
  id: { type: String, required: true, unique: true },
  plateNumber: String,
  model: String,
  vehicleType: String,
  capacity: Number,
  driverName: String,
  driverPhone: String,
  driverLicense: String,
  assignedTour: String,
  status: String,
  odometerKm: Number,
  nextServiceKm: Number,
});

const FleetLogSchema = new Schema({
  id: { type: String, required: true, unique: true },
  vehicleId: String,
  plateNumber: String,
  logType: String,
  date: String,
  routeOrDetail: String,
  driverName: String,
  fuelLiters: Number,
  costUsd: Number,
  status: String,
});

const TourOperationSchema = new Schema({
  id: { type: String, required: true, unique: true },
  tourCode: String,
  packageName: String,
  groupName: String,
  leaderName: String,
  destinations: [String],
  startDate: String,
  endDate: String,
  assignedGuide: String,
  assignedVehicle: String,
  branch: String,
  paxCount: Number,
  travelers: [String],
  memberArrivals: [
    {
      name: String,
      arrivalDate: String,
      departureDate: String,
      flightNumber: String,
      notes: String,
    },
  ],
  specialRequirements: String,
  status: String,
  cancellationReason: String,
  cancelledAt: String,
  completionReport: String,
  activities: [
    {
      id: String,
      day: Number,
      time: String,
      title: String,
      location: String,
      completed: Boolean,
    },
  ],
});

const InvoiceSchema = new Schema({
  id: { type: String, required: true, unique: true },
  invoiceNumber: String,
  customerName: String,
  reference: String,
  issueDate: String,
  dueDate: String,
  subtotalUsd: Number,
  taxRatePct: Number,
  taxUsd: Number,
  totalUsd: Number,
  paidUsd: Number,
  status: String,
});

const VendorBillSchema = new Schema({
  id: { type: String, required: true, unique: true },
  billNumber: String,
  vendorName: String,
  category: String,
  billDate: String,
  dueDate: String,
  amountUsd: Number,
  paidUsd: Number,
  status: String,
});

const FinanceTransactionSchema = new Schema({
  id: { type: String, required: true, unique: true },
  date: String,
  type: String,
  category: String,
  description: String,
  amountUsd: Number,
  branch: String,
});

const EmployeeSchema = new Schema({
  id: { type: String, required: true, unique: true },
  employeeCode: String,
  fullName: String,
  role: String,
  department: String,
  branch: String,
  email: String,
  phone: String,
  baseSalaryUsd: Number,
  assignedTour: String,
  attendanceToday: String,
  joinDate: String,
  accessStatus: { type: String, default: 'Active' },
  permissions: Schema.Types.Mixed,
  customPermissions: { type: Boolean, default: false },
});

const LeaveRequestSchema = new Schema({
  id: { type: String, required: true, unique: true },
  employeeId: String,
  employeeName: String,
  leaveType: String,
  startDate: String,
  endDate: String,
  days: Number,
  reason: String,
  status: String,
});

const PayrollRecordSchema = new Schema({
  id: { type: String, required: true, unique: true },
  employeeId: String,
  employeeName: String,
  role: String,
  month: String,
  baseSalaryUsd: Number,
  allowanceUsd: Number,
  taxDeductionUsd: { type: Number, default: 0 },
  netPayUsd: Number,
  status: String,
});

const GenericExtensionSchema = new Schema({
  id: { type: String, required: true, unique: true },
  extensionType: { type: String, required: true, index: true },
  payload: Schema.Types.Mixed,
});

export const Models = {
  customers: mongoose.models.Customer || mongoose.model('Customer', CustomerSchema),
  packages: mongoose.models.Package || mongoose.model('Package', PackageSchema),
  flights: mongoose.models.Flight || mongoose.model('Flight', FlightSchema),
  hotels: mongoose.models.Hotel || mongoose.model('Hotel', HotelSchema),
  hotelReservations:
    mongoose.models.HotelReservation || mongoose.model('HotelReservation', HotelReservationSchema),
  vehicles: mongoose.models.Vehicle || mongoose.model('Vehicle', VehicleSchema),
  fleetLogs: mongoose.models.FleetLog || mongoose.model('FleetLog', FleetLogSchema),
  operations: mongoose.models.TourOperation || mongoose.model('TourOperation', TourOperationSchema),
  invoices: mongoose.models.Invoice || mongoose.model('Invoice', InvoiceSchema),
  vendorBills: mongoose.models.VendorBill || mongoose.model('VendorBill', VendorBillSchema),
  transactions:
    mongoose.models.FinanceTransaction ||
    mongoose.model('FinanceTransaction', FinanceTransactionSchema),
  employees: mongoose.models.Employee || mongoose.model('Employee', EmployeeSchema),
  leaves: mongoose.models.LeaveRequest || mongoose.model('LeaveRequest', LeaveRequestSchema),
  payroll: mongoose.models.PayrollRecord || mongoose.model('PayrollRecord', PayrollRecordSchema),
  extensions:
    mongoose.models.GenericExtension || mongoose.model('GenericExtension', GenericExtensionSchema),
};
