const {
  recommendCentres,
  getDemandForecast,
  handleAssistantQuery
} = require('../services/aiService');
const { calculateWaitTimeEstimate } = require('../services/queueService');

const getWaitEstimate = async (req, res, next) => {
  try {
    const { centreId, bookingId } = req.query;
    if (!centreId) {
      return res.status(400).json({
        error: { code: 'INVALID_INPUT', message: 'centreId is required.' }
      });
    }

    const waitData = await calculateWaitTimeEstimate(centreId, bookingId);
    res.status(200).json({ data: waitData });
  } catch (error) {
    next(error);
  }
};

const getRecommendations = async (req, res, next) => {
  try {
    const { cropId, lat, lng, district } = req.query;
    const recommendations = await recommendCentres({
      cropId,
      userLat: lat ? Number(lat) : null,
      userLng: lng ? Number(lng) : null,
      userDistrict: district
    });

    res.status(200).json({ data: recommendations });
  } catch (error) {
    next(error);
  }
};

const queryAssistant = async (req, res, next) => {
  try {
    const { query, language } = req.body;
    if (!query) {
      return res.status(400).json({
        error: { code: 'INVALID_INPUT', message: 'Query string is required.' }
      });
    }

    const result = await handleAssistantQuery({
      query,
      language: language || req.user?.preferredLanguage || 'en',
      user: req.user
    });

    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

const getForecast = async (req, res, next) => {
  try {
    const { centreId } = req.query;
    const forecast = await getDemandForecast({ centreId });
    res.status(200).json({ data: forecast });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWaitEstimate,
  getRecommendations,
  queryAssistant,
  getForecast
};
