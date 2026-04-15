const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const AccidentReport = require('../models/AccidentReport');
const User = require('../models/User');
const ResponseStatus = require('../models/ResponseStatus');

const router = express.Router();

// Submit accident report (Citizens only)
router.post('/', [
  authenticateToken,
  checkRole(['citizen']),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  body('accident_type').notEmpty().withMessage('Accident type is required'),
  body('date_time').isISO8601().withMessage('Valid date and time required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const reportModel = new AccidentReport(req.db);
    const reportId = await reportModel.create({
      citizen_id: req.user.userId,
      ...req.body
    });

    // Auto-notify responders within 5km radius
    await notifyRespondersWithinRadius(req.db, req.body.latitude, req.body.longitude, reportId, 5);

    res.status(201).json({ message: 'Accident reported successfully', reportId });
  } catch (error) {
    console.error('Report submission error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get accident reports for the current user (Citizens get their own, responders get all with their status)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const reportModel = new AccidentReport(req.db);

    let reports;
    if (req.user.role === 'citizen') {
      // Citizens can only see their own reports
      reports = await reportModel.findByCitizenId(req.user.userId);
    } else {
      // Police and ambulance can only see reports assigned to them and within 5km of current location.
      const userModel = new User(req.db);
      const responder = await userModel.findById(req.user.userId);
      const responderLat = Number(responder?.location_lat);
      const responderLng = Number(responder?.location_lng);

      if (!Number.isFinite(responderLat) || !Number.isFinite(responderLng)) {
        reports = [];
      } else {
        reports = await reportModel.findAssignedToResponderWithinRadius(
          req.user.userId,
          responderLat,
          responderLng,
          5
        );
      }
    }

    res.json(reports);
  } catch (error) {
    console.error('Fetch reports error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get specific accident report
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const reportModel = new AccidentReport(req.db);
    const report = await reportModel.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    // Citizens can only view their own reports
    if (req.user.role === 'citizen' && report.citizen_id !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(report);
  } catch (error) {
    console.error('Fetch report error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper function to notify responders within a radius
async function notifyRespondersWithinRadius(db, lat, lng, reportId, radiusKm) {
  const userModel = new User(db);
  const reportModel = new AccidentReport(db);
  const statusModel = new ResponseStatus(db);
  const report = await reportModel.findById(reportId);
  const reporterPhone = report?.citizen_phone || null;
  const accidentType = report?.accident_type || null;

  // Find all police and ambulance with locations
  const police = await userModel.findByRole('police');
  const ambulances = await userModel.findByRole('ambulance');

  // Find all police and ambulances within radius
  const nearbyPolice = findWithinRadius(police, lat, lng, radiusKm);
  const nearbyAmbulances = findWithinRadius(ambulances, lat, lng, radiusKm);

  // Assign and notify all nearby police
  for (const responder of nearbyPolice) {
    await statusModel.create({
      report_id: reportId,
      responder_id: responder.user_id,
      responder_role: 'police',
      current_status: 'assigned',
      notes: null
    });
      // Real-time notification via Socket.IO
      global.io.to(responder.user_id.toString()).emit('new_report', {
        reportId,
        message: 'New accident report assigned to you',
        phone: reporterPhone,
        accidentType,
        location: { lat, lng }
      });
    }

  // Assign and notify all nearby ambulances
  for (const responder of nearbyAmbulances) {
    await statusModel.create({
      report_id: reportId,
      responder_id: responder.user_id,
      responder_role: 'ambulance',
      current_status: 'assigned',
      notes: null
    });
      // Real-time notification via Socket.IO
      global.io.to(responder.user_id.toString()).emit('new_report', {
        reportId,
        message: 'New accident report assigned to you',
        phone: reporterPhone,
        accidentType,
        location: { lat, lng }
      });
    }

  if (nearbyPolice.length > 0) {
    await reportModel.updateStatus(reportId, 'police_assigned');
  } else if (nearbyAmbulances.length > 0) {
    await reportModel.updateStatus(reportId, 'ambulance_assigned');
  }
}

// Helper function to find all users within a radius
function findWithinRadius(users, lat, lng, radiusKm) {
  const reportLat = Number(lat);
  const reportLng = Number(lng);
  if (!Number.isFinite(reportLat) || !Number.isFinite(reportLng)) {
    return [];
  }

  return users.filter((user) => {
    if (user.location_lat === null || user.location_lng === null) {
      return false;
    }

    const responderLat = Number(user.location_lat);
    const responderLng = Number(user.location_lng);
    if (!Number.isFinite(responderLat) || !Number.isFinite(responderLng)) {
      return false;
    }

    const distance = getDistance(reportLat, reportLng, responderLat, responderLng);
    return distance <= radiusKm;
  });
}

// Haversine formula for distance calculation
function getDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

module.exports = router;
