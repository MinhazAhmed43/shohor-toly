import { TransportVehicle } from '../models/index.js';
import { hashSecret, parseDeviceKey, verifyDeviceSecret } from '../utils/trackingHelpers.js';

// Used when the vehicle does not exist, so that a wrong vehicle id and a wrong secret
// take the same time and give the same answer.
const DUMMY_HASH = hashSecret('no-such-vehicle');

// A GPS device identifies itself with the header:  X-Device-Key: <vehicleId>.<secret>
// The key belongs to ONE vehicle, so a device can never send positions for another vehicle.
export async function authenticateDevice(req, res, next) {
  try {
    const parsed = parseDeviceKey(req.headers['x-device-key']);
    const denied = () =>
      res.status(401).json({ success: false, message: 'Invalid or missing device credentials.' });

    if (!parsed) return denied();

    const vehicle = await TransportVehicle.findById(parsed.vehicleId).select('+deviceKeyHash');
    const storedHash = vehicle ? vehicle.deviceKeyHash : DUMMY_HASH;
    const secretMatches = verifyDeviceSecret(parsed.secret, storedHash);

    if (!vehicle || !vehicle.deviceKeyHash || !secretMatches) return denied();

    req.vehicle = vehicle;
    return next();
  } catch (error) {
    return next(error);
  }
}