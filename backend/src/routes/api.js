const express = require('express');
const router = express.Router();

const { requireAuth, requireRoles } = require('../middleware/auth');

// Controllers
const authCtrl = require('../controllers/authController');
const cropCtrl = require('../controllers/cropController');
const centreCtrl = require('../controllers/centreController');
const bookingCtrl = require('../controllers/bookingController');
const queueCtrl = require('../controllers/queueController');
const procCtrl = require('../controllers/procurementController');
const aiCtrl = require('../controllers/aiController');
const adminCtrl = require('../controllers/adminController');
const notifCtrl = require('../controllers/notificationController');
const nagiosCtrl = require('../controllers/nagiosController');

// 1. Auth & Profile
router.post('/auth/register', authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.get('/users/me', requireAuth, authCtrl.getMe);
router.patch('/users/me', requireAuth, authCtrl.updateProfile);

// 2. Crops & Crop Registrations
router.get('/crops', cropCtrl.getCrops);
router.post('/crops', requireAuth, requireRoles('ADMIN'), cropCtrl.createCrop);
router.post('/crop-registrations', requireAuth, requireRoles('FARMER'), cropCtrl.registerCrop);
router.get('/crop-registrations', requireAuth, cropCtrl.getCropRegistrations);

// 3. Centres & Schedules
router.get('/centres', centreCtrl.getCentres);
router.get('/centres/:id', centreCtrl.getCentreById);
router.get('/centres/:id/schedule', centreCtrl.getCentreSchedule);
router.post('/officer/slots', requireAuth, requireRoles('OFFICER', 'ADMIN'), centreCtrl.createSlot);
router.patch('/officer/slots/:id', requireAuth, requireRoles('OFFICER', 'ADMIN'), centreCtrl.updateSlot);
router.post('/admin/centres', requireAuth, requireRoles('ADMIN'), centreCtrl.createCentre);

// 4. Bookings & Queue
router.post('/bookings', requireAuth, bookingCtrl.bookSlot);
router.get('/bookings', requireAuth, bookingCtrl.getBookings);
router.get('/bookings/:id', requireAuth, bookingCtrl.getBookingById);
router.post('/bookings/:id/cancel', requireAuth, bookingCtrl.cancelBookingHandler);

router.get('/centres/:id/queue', queueCtrl.getQueue);
router.post('/officer/bookings/:id/check-in', requireAuth, requireRoles('OFFICER', 'ADMIN'), queueCtrl.checkInFarmer);
router.post('/officer/bookings/:id/start-service', requireAuth, requireRoles('OFFICER', 'ADMIN'), queueCtrl.startService);
router.post('/officer/bookings/:id/no-show', requireAuth, requireRoles('OFFICER', 'ADMIN'), bookingCtrl.markNoShowHandler);

// 5. Procurement & Payments
router.post('/officer/bookings/:id/finalize', requireAuth, requireRoles('OFFICER', 'ADMIN'), procCtrl.finalizeProcurement);
router.patch('/officer/procurement-records/:id/amend', requireAuth, requireRoles('OFFICER', 'ADMIN'), procCtrl.amendProcurementRecord);
router.get('/procurement-records/:id', requireAuth, procCtrl.getProcurementRecord);
router.get('/payments', requireAuth, procCtrl.getPayments);
router.get('/payments/:id/ledger', requireAuth, procCtrl.getPaymentLedgerHandler);
router.post('/officer/payments/:id/process', requireAuth, requireRoles('OFFICER', 'ADMIN'), procCtrl.processPayment);
router.post('/officer/payments/:id/fail', requireAuth, requireRoles('OFFICER', 'ADMIN'), procCtrl.failPaymentHandler);
router.post('/officer/payments/:id/retry', requireAuth, requireRoles('OFFICER', 'ADMIN'), procCtrl.retryPaymentHandler);
router.get('/admin/ledger-reconciliation', requireAuth, requireRoles('ADMIN'), procCtrl.getLedgerReconciliationHandler);

// 6. Notifications
router.get('/notifications', requireAuth, notifCtrl.getMyNotifications);
router.patch('/notifications/:id/read', requireAuth, notifCtrl.markAsRead);
router.post('/notifications/read-all', requireAuth, notifCtrl.markAllAsRead);

// 7. AI & Intelligence Features
router.get('/ai/wait-estimate', aiCtrl.getWaitEstimate);
router.get('/ai/recommend-centres', aiCtrl.getRecommendations);
router.post('/ai/assistant', requireAuth, aiCtrl.queryAssistant);
router.get('/admin/forecast', requireAuth, requireRoles('OFFICER', 'ADMIN'), aiCtrl.getForecast);

// 8. Admin Oversight & Analytics
router.get('/admin/analytics', requireAuth, requireRoles('ADMIN'), adminCtrl.getAnalytics);
router.get('/admin/audit-logs', requireAuth, requireRoles('ADMIN'), adminCtrl.getAuditLogs);

// 9. Nagios Monitoring (Admin only)
router.get(
  '/admin/nagios/services',
  requireAuth,
  requireRoles('ADMIN'),
  nagiosCtrl.getServices
);

router.get(
  '/admin/nagios/hosts',
  requireAuth,
  requireRoles('ADMIN'),
  nagiosCtrl.getHosts
);

module.exports = router;
