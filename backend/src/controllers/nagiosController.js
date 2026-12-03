
const nagiosService = require('../services/nagios.service');

async function getServices(req, res, next) {
  try {
    const data = await nagiosService.getServices();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function getHosts(req, res, next) {
  try {
    const data = await nagiosService.getHosts();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

module.exports = { getServices, getHosts };
