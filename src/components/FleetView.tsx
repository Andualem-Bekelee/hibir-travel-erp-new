import { useState, type FormEvent } from 'react';
import { Car, Plus } from 'lucide-react';
import type { FleetLog, Vehicle } from '../types/erp';
import { apiPatch, apiPost, formatCurrency } from '../lib/api';
import { Modal } from './ui/Modal';
import { StatusText } from './ui/StatusText';

interface FleetViewProps {
  vehicles: Vehicle[];
  logs: FleetLog[];
  onReload: () => void;
}

export function FleetView({ vehicles, logs, onReload }: FleetViewProps) {
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Vehicle form
  const [plateNumber, setPlateNumber] = useState('');
  const [model, setModel] = useState('Toyota Land Cruiser V8');
  const [vehicleType, setVehicleType] = useState<Vehicle['vehicleType']>('4x4 Land Cruiser');
  const [capacity, setCapacity] = useState('6');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [driverLicense, setDriverLicense] = useState('');
  const [assignedTour, setAssignedTour] = useState('Standby');

  // Log form
  const [selectedVehicleId, setSelectedVehicleId] = useState(vehicles[0]?.id ?? '');
  const [logType, setLogType] = useState<FleetLog['logType']>('Fuel');
  const [routeOrDetail, setRouteOrDetail] = useState('');
  const [fuelLiters, setFuelLiters] = useState('80');
  const [costUsd, setCostUsd] = useState('110');
  const [logDate, setLogDate] = useState('2026-11-30');

  const totalTransportCost = logs.reduce((sum, l) => sum + l.costUsd, 0);
  const totalFuelLiters = logs.reduce((sum, l) => sum + l.fuelLiters, 0);

  const handleRegisterVehicle = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/api/fleet/vehicles', {
        plateNumber,
        model,
        vehicleType,
        capacity: Number(capacity) || 6,
        driverName: driverName || 'Unassigned',
        driverPhone,
        driverLicense,
        assignedTour,
        status: 'Available',
        odometerKm: 12000,
        nextServiceKm: 15000,
      });
      setVehicleModalOpen(false);
      setPlateNumber('');
      setDriverName('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateLog = async (e: FormEvent) => {
    e.preventDefault();
    const veh = vehicles.find((v) => v.id === (selectedVehicleId || vehicles[0]?.id));
    setSaving(true);
    try {
      await apiPost('/api/fleet/logs', {
        vehicleId: veh?.id ?? '',
        plateNumber: veh?.plateNumber ?? 'ET-3-FLEET',
        logType,
        date: logDate,
        routeOrDetail,
        driverName: veh?.driverName ?? 'Driver',
        fuelLiters: logType === 'Fuel' || logType === 'Trip' ? Number(fuelLiters) || 0 : 0,
        costUsd: Number(costUsd) || 0,
        status: logType === 'Trip' ? 'Scheduled' : 'Completed',
      });
      setLogModalOpen(false);
      setRouteOrDetail('');
      onReload();
    } finally {
      setSaving(false);
    }
  };

  const handleVehicleStatus = async (vehicle: Vehicle, status: Vehicle['status']) => {
    await apiPatch(`/api/fleet/vehicles/${vehicle.id}`, { status });
    onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Fleet & Transportation Management</h1>
          <p className="mt-0.5 text-sm text-muted">
            Vehicle registry · Driver assignments · Trip scheduling · Fuel, maintenance & transport expenses
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVehicleModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-xs font-medium text-ink-2 hover:bg-surface-hover whitespace-nowrap shrink-0"
          >
            <Car className="h-3.5 w-3.5" />
            Register Vehicle
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedVehicleId(vehicles[0]?.id ?? '');
              setLogModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Trip / Fuel / Service
          </button>
        </div>
      </div>

      {/* Fleet Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Registered Fleet</p>
          <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
            {vehicles.length} vehicles
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {vehicles.filter((v) => v.status === 'Available').length} available ·{' '}
            {vehicles.filter((v) => v.status === 'On Trip').length} on trip
          </p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Fuel Consumed</p>
          <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
            {totalFuelLiters} L
          </p>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Transportation Expenses</p>
          <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
            {formatCurrency(totalTransportCost)}
          </p>
        </div>
      </div>

      {/* Vehicle & Driver Assignment Table */}
      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-semibold text-ink">Vehicles & Driver Assignment</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Plate & Model</th>
                <th className="px-4 py-2.5">Driver & License</th>
                <th className="px-4 py-2.5">Assigned Tour / Route</th>
                <th className="px-4 py-2.5 text-right">Odometer / Service</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {vehicles.map((veh) => (
                <tr key={veh.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-semibold text-ink">{veh.plateNumber}</div>
                    <div className="text-xs text-muted">
                      {veh.model} · {veh.capacity} seats
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{veh.driverName}</div>
                    <div className="font-mono text-xs text-muted">
                      {veh.driverLicense || 'N/A'} · {veh.driverPhone}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-3">{veh.assignedTour}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-ink-3 tabular-nums">
                    <div>{veh.odometerKm.toLocaleString()} km</div>
                    <div className="text-[11px] text-subtle">
                      Next service: {veh.nextServiceKm.toLocaleString()} km
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusText status={veh.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <select
                      value={veh.status}
                      aria-label={`Vehicle status for ${veh.plateNumber}`}
                      onChange={(e) =>
                        handleVehicleStatus(veh, e.target.value as Vehicle['status'])
                      }
                      className="rounded border border-line-strong bg-surface-alt px-2 py-1 text-xs font-medium text-ink-2 focus:border-accent focus:outline-none"
                    >
                      <option value="Available">Available</option>
                      <option value="On Trip">On Trip</option>
                      <option value="Maintenance">Maintenance</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Trip, Fuel & Maintenance Logs */}
      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-semibold text-ink">Trip, Fuel & Maintenance Ledger</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-alt text-xs font-medium text-muted">
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Vehicle</th>
                <th className="px-4 py-2.5">Route / Maintenance Detail</th>
                <th className="px-4 py-2.5 text-right">Fuel (L)</th>
                <th className="px-4 py-2.5 text-right">Expense</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-surface-elevated/70">
                  <td className="px-4 py-2.5 font-mono text-xs text-muted tabular-nums">{log.date}</td>
                  <td className="px-4 py-2.5 text-xs font-medium text-ink-2">{log.logType}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-ink-3">{log.plateNumber}</td>
                  <td className="px-4 py-2.5 text-xs text-ink-3">
                    {log.routeOrDetail} <span className="text-subtle">· {log.driverName}</span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs text-muted tabular-nums">
                    {log.fuelLiters > 0 ? `${log.fuelLiters} L` : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs font-medium text-ink tabular-nums">
                    {formatCurrency(log.costUsd)}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusText status={log.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Register Vehicle Modal */}
      <Modal
        open={vehicleModalOpen}
        onClose={() => setVehicleModalOpen(false)}
        title="Register Fleet Vehicle & Driver"
      >
        <form onSubmit={handleRegisterVehicle} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink-3">Plate Number *</label>
              <input
                required
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                placeholder="e.g. ET-3-B88102"
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Vehicle Type</label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as Vehicle['vehicleType'])}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="4x4 Land Cruiser">4x4 Land Cruiser</option>
                <option value="Coaster Bus">Coaster Bus</option>
                <option value="Minivan">Minivan</option>
                <option value="Sedan">Sedan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Model</label>
              <input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Passenger Capacity</label>
              <input
                type="number"
                min="1"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Assigned Driver</label>
              <input
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Driver License #</label>
              <input
                value={driverLicense}
                onChange={(e) => setDriverLicense(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Driver Phone</label>
              <input
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Tour Assignment</label>
              <input
                value={assignedTour}
                onChange={(e) => setAssignedTour(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVehicleModalOpen(false)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
            >
              Register Vehicle
            </button>
          </div>
        </form>
      </Modal>

      {/* Log Fleet Expense / Trip Modal */}
      <Modal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        title="Log Trip, Fuel, Maintenance, or Transport Expense"
      >
        <form onSubmit={handleCreateLog} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink-3">Vehicle</label>
              <select
                value={selectedVehicleId}
                onChange={(e) => setSelectedVehicleId(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plateNumber} — {v.driverName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Log Type</label>
              <select
                value={logType}
                onChange={(e) => setLogType(e.target.value as FleetLog['logType'])}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Trip">Trip Schedule</option>
                <option value="Fuel">Fuel Consumption</option>
                <option value="Maintenance">Vehicle Maintenance</option>
                <option value="Expense">Transportation Expense</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink-3">Route or Work Detail *</label>
              <input
                required
                value={routeOrDetail}
                onChange={(e) => setRouteOrDetail(e.target.value)}
                placeholder="e.g. Addis — Hawassa highway transfer & fuel stop"
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Date</label>
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Fuel (Liters)</label>
              <input
                type="number"
                min="0"
                value={fuelLiters}
                onChange={(e) => setFuelLiters(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-3">Cost (USD)</label>
              <input
                type="number"
                min="0"
                value={costUsd}
                onChange={(e) => setCostUsd(e.target.value)}
                className="mt-1 w-full rounded-md border border-line-strong bg-surface-alt px-3 py-2 text-sm font-mono text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLogModalOpen(false)}
              className="rounded-md border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-3 hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-accent px-4 py-2 text-xs font-medium text-accent-contrast hover:bg-accent-hover"
            >
              Save Log
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
