const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const ResponseStatus = require('../models/ResponseStatus');
const AccidentReport = require('../models/AccidentReport');

const router = express.Router();

// Update response status (Police and Ambulance only)
router.put('/:responseId', [
  authenticateToken,
  checkRole(['police', 'ambulance']),
  body('status').isIn(['assigned', 'en_route', 'on_scene', 'transporting', 'completed']).withMessage('Valid status required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const statusModel = new ResponseStatus(req.db);
    const response = await statusModel.findById(req.params.responseId);

    if (!response) {
      return res.status(404).json({ message: 'Response not found' });
    }

    // Check if the user is the responder
    if (response.responder_id !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await statusModel.updateStatus(req.params.responseId, req.body.status, req.body.notes);

    // Update accident report status if completed
    if (req.body.status === 'completed') {
      const reportModel = new AccidentReport(req.db);
      await reportModel.updateStatus(response.report_id, 'resolved');
    }

    // Real-time notification to citizen
    global.io.to(response.report_id.toString()).emit('status_update', {
      reportId: response.report_id,
      status: req.body.status,
      responder: req.user.role
    });

    res.json({ message: 'Status updated successfully' });
  } catch (error) {
    console.error('Status update error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get response status for a report
router.get('/report/:reportId', authenticateToken, async (req, res) => {
  try {
    const statusModel = new ResponseStatus(req.db);
    const statuses = await statusModel.findByReportId(req.params.reportId);
    res.json(statuses);
  } catch (error) {
    console.error('Fetch status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get my response statuses (for responders)
router.get('/my', authenticateToken, checkRole(['police', 'ambulance']), async (req, res) => {
  try {
    const statusModel = new ResponseStatus(req.db);
    const statuses = await statusModel.findByResponderId(req.user.userId);
    res.json(statuses);
  } catch (error) {
    console.error('Fetch my status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
